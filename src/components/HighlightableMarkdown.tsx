import React, { useCallback, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Highlighter, Trash2 } from 'lucide-react';
import type { HighlightEntry } from '../types/toeic';

interface HighlightableMarkdownProps {
  content: string;
  groupId: string;
  passageIndex: number;
  highlights: HighlightEntry[];
  onAddHighlights: (entries: Omit<HighlightEntry, 'id'>[]) => void;
  onRemoveHighlight: (id: string) => void;
  onClearPassageHighlights: (groupId: string, passageIndex: number) => void;
  readOnly?: boolean;
}

interface PendingSlice {
  quote: string;
  occurrence: number;
}

/**
 * Counts occurrences of `needle` inside `haystack` (non-overlapping).
 */
function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let pos = 0;
  while (pos <= haystack.length - needle.length) {
    const idx = haystack.indexOf(needle, pos);
    if (idx === -1) break;
    count += 1;
    pos = idx + needle.length;
  }
  return count;
}

/**
 * Splits a rendered string child around matching HighlightEntry items while
 * advancing shared occurrence counters so identical text across bold/italic/lines
 * maps deterministically to React nodes without ever mutating the DOM directly.
 */
function renderHighlightedString(
  text: string,
  highlights: HighlightEntry[],
  seenCounts: Map<string, number>,
  onRemoveHighlight: (id: string) => void,
  readOnly?: boolean
): React.ReactNode {
  if (!text || !text.trim() || highlights.length === 0) {
    return text;
  }

  // Group highlights by unique quote text
  const byQuote = new Map<string, HighlightEntry[]>();
  for (const h of highlights) {
    const list = byQuote.get(h.quote);
    if (list) list.push(h);
    else byQuote.set(h.quote, [h]);
  }

  interface MatchSpan {
    start: number;
    end: number;
    entry: HighlightEntry;
  }

  const matches: MatchSpan[] = [];

  for (const [quote, entries] of byQuote.entries()) {
    if (!quote) continue;
    let running = seenCounts.get(quote) ?? 0;
    let pos = 0;

    while (pos <= text.length - quote.length) {
      const idx = text.indexOf(quote, pos);
      if (idx === -1) break;

      const matchedEntry = entries.find((e) => e.occurrence === running);
      if (matchedEntry) {
        matches.push({
          start: idx,
          end: idx + quote.length,
          entry: matchedEntry,
        });
      }

      running += 1;
      pos = idx + quote.length;
    }

    seenCounts.set(quote, running);
  }

  if (matches.length === 0) {
    return text;
  }

  // Sort by start offset, prefer longer span on tie, and discard overlaps safely
  matches.sort((a, b) => a.start - b.start || b.end - a.end);
  const nonOverlapping: MatchSpan[] = [];
  let cursor = 0;
  for (const m of matches) {
    if (m.start >= cursor) {
      nonOverlapping.push(m);
      cursor = m.end;
    }
  }

  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;

  for (const m of nonOverlapping) {
    if (m.start > lastIdx) {
      nodes.push(text.slice(lastIdx, m.start));
    }
    nodes.push(
      <mark
        key={`${m.entry.id}_${m.start}`}
        className="toeic-highlight"
        title={readOnly ? 'Highlight đã lưu' : 'Bấm để xóa highlight này'}
        onClick={(e) => {
          if (readOnly) return;
          e.stopPropagation();
          onRemoveHighlight(m.entry.id);
        }}
      >
        {text.slice(m.start, m.end)}
      </mark>
    );
    lastIdx = m.end;
  }

  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }

  return nodes;
}

/**
 * Recursively transforms React children of Markdown blocks to inject <mark>
 * strictly inside text nodes without disturbing tables, bold, italic, or code blocks.
 */
function transformChildren(
  children: React.ReactNode,
  highlights: HighlightEntry[],
  seenCounts: Map<string, number>,
  onRemoveHighlight: (id: string) => void,
  readOnly?: boolean
): React.ReactNode {
  return React.Children.map(children, (child) => {
    if (typeof child === 'string') {
      return renderHighlightedString(
        child,
        highlights,
        seenCounts,
        onRemoveHighlight,
        readOnly
      );
    }
    if (React.isValidElement<{ children?: React.ReactNode }>(child)) {
      // Never recurse into existing mark elements
      if (child.type === 'mark') return child;
      if (child.props && child.props.children !== undefined) {
        return React.cloneElement(child, {
          children: transformChildren(
            child.props.children,
            highlights,
            seenCounts,
            onRemoveHighlight,
            readOnly
          ),
        });
      }
    }
    return child;
  });
}

export const HighlightableMarkdown: React.FC<HighlightableMarkdownProps> = ({
  content,
  groupId,
  passageIndex,
  highlights,
  onAddHighlights,
  onRemoveHighlight,
  onClearPassageHighlights,
  readOnly = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectionPopup, setSelectionPopup] = useState<{
    top: number;
    left: number;
    slices: PendingSlice[];
  } | null>(null);

  const passageHighlights = useMemo(
    () =>
      highlights.filter(
        (h) => h.groupId === groupId && h.passageIndex === passageIndex
      ),
    [highlights, groupId, passageIndex]
  );

  /**
   * Captures current browser selection inside containerRef.
   * Crucially handles selections spanning across **bold**, *italic*, multiple <p> blocks,
   * or <td> cells by walking every intersecting Text node via TreeWalker and slicing per node!
   */
  const inspectSelection = useCallback(() => {
    if (readOnly) return;
    const container = containerRef.current;
    const selection = window.getSelection();
    if (!container || !selection || selection.isCollapsed || selection.rangeCount === 0) {
      setSelectionPopup(null);
      return;
    }

    const range = selection.getRangeAt(0);
    if (!container.contains(range.commonAncestorContainer)) {
      setSelectionPopup(null);
      return;
    }

    // Collect all meaningful text nodes in DOM order inside container
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
    const allTextNodes: Text[] = [];
    let currentNode = walker.nextNode();
    while (currentNode) {
      const txt = currentNode.textContent ?? '';
      if (txt.trim().length > 0) {
        allTextNodes.push(currentNode as Text);
      }
      currentNode = walker.nextNode();
    }

    const slices: PendingSlice[] = [];
    for (let i = 0; i < allTextNodes.length; i++) {
      const textNode = allTextNodes[i];
      if (!range.intersectsNode(textNode)) continue;

      const nodeText = textNode.textContent ?? '';
      const start = textNode === range.startContainer ? range.startOffset : 0;
      const end = textNode === range.endContainer ? range.endOffset : nodeText.length;

      if (end <= start) continue;
      const sliceText = nodeText.slice(start, end);
      if (sliceText.trim().length === 0) continue;

      // Skip if this text node is already inside a <mark> tag
      if (textNode.parentElement?.closest('mark.toeic-highlight')) continue;

      // Compute exact occurrence index of sliceText across all preceding text + current prefix
      let occ = 0;
      for (let prev = 0; prev < i; prev++) {
        occ += countOccurrences(allTextNodes[prev].textContent ?? '', sliceText);
      }
      occ += countOccurrences(nodeText.slice(0, start), sliceText);

      slices.push({ quote: sliceText, occurrence: occ });
    }

    if (slices.length === 0) {
      setSelectionPopup(null);
      return;
    }

    const rect = range.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();

    setSelectionPopup({
      top: Math.max(8, rect.top - containerRect.top - 42),
      left: Math.min(
        Math.max(12, rect.left - containerRect.left + rect.width / 2 - 64),
        Math.max(12, containerRect.width - 140)
      ),
      slices,
    });
  }, [readOnly]);

  const applyPendingHighlight = useCallback(() => {
    if (!selectionPopup || selectionPopup.slices.length === 0) return;

    const newEntries: Omit<HighlightEntry, 'id'>[] = [];
    for (const s of selectionPopup.slices) {
      const alreadyExists = passageHighlights.some(
        (h) => h.quote === s.quote && h.occurrence === s.occurrence
      );
      if (!alreadyExists) {
        newEntries.push({
          groupId,
          passageIndex,
          quote: s.quote,
          occurrence: s.occurrence,
        });
      }
    }

    if (newEntries.length > 0) {
      onAddHighlights(newEntries);
    }

    window.getSelection()?.removeAllRanges();
    setSelectionPopup(null);
  }, [selectionPopup, passageHighlights, groupId, passageIndex, onAddHighlights]);

  // Create fresh occurrence counter map on every render so order stays deterministic
  const seenCounts = new Map<string, number>();

  const wrapBlock =
    <T extends keyof JSX.IntrinsicElements>(Tag: T) =>
    ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => {
      const Element = Tag as React.ElementType;
      return (
        <Element {...props}>
          {transformChildren(
            children,
            passageHighlights,
            seenCounts,
            onRemoveHighlight,
            readOnly
          )}
        </Element>
      );
    };

  return (
    <div className="relative">
      {!readOnly && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Highlighter className="h-3.5 w-3.5 text-amber-500" />
            Quét chọn bất kỳ chữ nào (kể cả qua chữ đậm/bảng) để bôi vàng bằng chứng
          </span>
          {passageHighlights.length > 0 && (
            <button
              type="button"
              onClick={() => onClearPassageHighlights(groupId, passageIndex)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 transition-colors"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa highlight ({passageHighlights.length})
            </button>
          )}
        </div>
      )}

      <div
        ref={containerRef}
        onMouseUp={inspectSelection}
        onKeyUp={inspectSelection}
        onMouseDown={() => {
          if (selectionPopup) setSelectionPopup(null);
        }}
        className="toeic-markdown relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 shadow-sm"
      >
        {selectionPopup && !readOnly && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onClick={(e) => {
              e.stopPropagation();
              applyPendingHighlight();
            }}
            style={{ top: selectionPopup.top, left: selectionPopup.left }}
            className="absolute z-30 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-amber-400 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950 shadow-lg ring-1 ring-black/10 hover:scale-[1.02] transition-transform"
          >
            <Highlighter className="h-3.5 w-3.5 text-amber-400 dark:text-slate-950" />
            Bôi vàng
          </button>
        )}

        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            p: wrapBlock('p'),
            li: wrapBlock('li'),
            td: wrapBlock('td'),
            th: wrapBlock('th'),
            h1: wrapBlock('h1'),
            h2: wrapBlock('h2'),
            h3: wrapBlock('h3'),
            h4: wrapBlock('h4'),
            blockquote: wrapBlock('blockquote'),
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    </div>
  );
};
