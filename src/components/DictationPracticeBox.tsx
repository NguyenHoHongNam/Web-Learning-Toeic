import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  HelpCircle,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import type { AudioScriptLine } from '../types/toeic';
import { speakSingleText, stopTts } from '../utils/ttsEngine';

interface DictationPracticeBoxProps {
  lines: AudioScriptLine[];
  defaultRate?: number;
  onClose?: () => void;
}

interface DiffToken {
  type: 'match' | 'missing' | 'extra';
  word: string;
}

function tokenizeWords(input: string): string[] {
  return input
    .trim()
    .split(/\s+/)
    .map((w) => w.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, ''))
    .filter(Boolean);
}

function normalizeToken(word: string): string {
  return word.toLowerCase().replace(/[^a-z0-9']/g, '');
}

/**
 * Word-level Longest Common Subsequence diff between expected transcript and user input.
 * Accurately highlights matched words, missed words (not heard), and extra/wrong words.
 */
function computeWordDiff(
  expectedRaw: string,
  typedRaw: string
): { tokens: DiffToken[]; matched: number; totalExpected: number; accuracy: number } {
  const expected = tokenizeWords(expectedRaw);
  const typed = tokenizeWords(typedRaw);
  const m = expected.length;
  const n = typed.length;

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (normalizeToken(expected[i - 1]) === normalizeToken(typed[j - 1])) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const tokens: DiffToken[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (
      i > 0 &&
      j > 0 &&
      normalizeToken(expected[i - 1]) === normalizeToken(typed[j - 1])
    ) {
      tokens.push({ type: 'match', word: expected[i - 1] });
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dp[i - 1][j] >= dp[i][j - 1])) {
      tokens.push({ type: 'missing', word: expected[i - 1] });
      i--;
    } else {
      tokens.push({ type: 'extra', word: typed[j - 1] });
      j--;
    }
  }
  tokens.reverse();

  const matched = dp[m][n];
  const accuracy = m > 0 ? Math.round((matched / m) * 100) : 100;
  return { tokens, matched, totalExpected: m, accuracy };
}

function buildFirstLetterHint(text: string): string {
  return tokenizeWords(text)
    .map((w) => (w.length <= 1 ? w : `${w[0]}${'_'.repeat(Math.min(5, w.length - 1))}`))
    .join(' ');
}

export const DictationPracticeBox: React.FC<DictationPracticeBoxProps> = ({
  lines,
  defaultRate = 0.9,
  onClose,
}) => {
  const [lineIdx, setLineIdx] = useState(0);
  const [rate, setRate] = useState(defaultRate);
  const [typedMap, setTypedMap] = useState<Record<number, string>>({});
  const [checkedMap, setCheckedMap] = useState<Record<number, boolean>>({});
  const [scoreMap, setScoreMap] = useState<Record<number, number>>({});
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  const safeIdx = Math.min(lineIdx, Math.max(0, lines.length - 1));
  const currentLine = lines[safeIdx];
  const typedText = typedMap[safeIdx] ?? '';
  const isChecked = Boolean(checkedMap[safeIdx]);

  const diffResult = useMemo(() => {
    if (!currentLine || !isChecked) return null;
    return computeWordDiff(currentLine.text, typedText);
  }, [currentLine, isChecked, typedText]);

  const wordCount = useMemo(
    () => (currentLine ? tokenizeWords(currentLine.text).length : 0),
    [currentLine]
  );

  if (!currentLine) return null;

  const playCurrentLine = () => {
    speakSingleText(currentLine.text, {
      rate,
      accent: currentLine.accent ?? 'US',
      gender: currentLine.gender,
    });
  };

  const handleCheck = () => {
    const res = computeWordDiff(currentLine.text, typedText);
    setCheckedMap((prev) => ({ ...prev, [safeIdx]: true }));
    setScoreMap((prev) => ({
      ...prev,
      [safeIdx]: Math.max(prev[safeIdx] ?? 0, res.accuracy),
    }));
  };

  const handleResetLine = () => {
    setTypedMap((prev) => ({ ...prev, [safeIdx]: '' }));
    setCheckedMap((prev) => ({ ...prev, [safeIdx]: false }));
    setShowAnswer(false);
  };

  const goToLine = (next: number) => {
    stopTts();
    setLineIdx(Math.max(0, Math.min(lines.length - 1, next)));
    setShowHint(false);
    setShowAnswer(false);
  };

  const completedLines = Object.keys(scoreMap).length;
  const avgScore =
    completedLines > 0
      ? Math.round(
          Object.values(scoreMap).reduce((a, b) => a + b, 0) / completedLines
        )
      : null;

  return (
    <div className="rounded-2xl border-2 border-violet-200 dark:border-violet-800/70 bg-gradient-to-br from-violet-50/80 to-white dark:from-violet-950/30 dark:to-slate-900 p-4 space-y-3 shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-600 text-white">
            <Headphones className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-violet-900 dark:text-violet-200">
              Nghe chép chính tả (Dictation Mode)
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Câu {safeIdx + 1}/{lines.length} • {currentLine.speaker} (
              {currentLine.accent ?? 'US'})
              {avgScore !== null && ` • Điểm TB: ${avgScore}%`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Speed */}
          <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-0.5 text-[11px]">
            {[0.75, 0.9, 1.0, 1.15].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRate(r)}
                className={`rounded-md px-1.5 py-0.5 font-mono font-semibold ${
                  rate === r
                    ? 'bg-violet-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {r}x
              </button>
            ))}
          </div>

          {onClose && (
            <button
              type="button"
              onClick={() => {
                stopTts();
                onClose();
              }}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
              title="Đóng chế độ Dictation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Controls Row */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={playCurrentLine}
          className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700 transition-colors"
        >
          <Volume2 className="h-3.5 w-3.5" />
          Nghe câu #{safeIdx + 1} ({wordCount} từ)
        </button>

        <button
          type="button"
          onClick={() => setShowHint((h) => !h)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
        >
          <HelpCircle className="h-3.5 w-3.5 text-amber-500" />
          {showHint ? 'Ẩn gợi ý' : 'Gợi ý chữ đầu'}
        </button>

        <button
          type="button"
          onClick={() => setShowAnswer((s) => !s)}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100"
        >
          {showAnswer ? (
            <>
              <EyeOff className="h-3.5 w-3.5" /> Ẩn đáp án gốc
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" /> Xem đáp án gốc
            </>
          )}
        </button>
      </div>

      {showHint && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-3 py-2 font-mono text-xs text-amber-900 dark:text-amber-200">
          Gợi ý: {buildFirstLetterHint(currentLine.text)}
        </div>
      )}

      {showAnswer && (
        <div className="rounded-xl bg-slate-100 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-800 dark:text-slate-200">
          <b className="text-violet-700 dark:text-violet-300">Câu gốc: </b>
          {currentLine.text}
        </div>
      )}

      {/* Input Area */}
      <div className="space-y-2">
        <textarea
          rows={2}
          value={typedText}
          onChange={(e) => {
            setTypedMap((prev) => ({ ...prev, [safeIdx]: e.target.value }));
            if (isChecked) {
              setCheckedMap((prev) => ({ ...prev, [safeIdx]: false }));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleCheck();
            }
          }}
          placeholder="Gõ lại chính xác câu tiếng Anh bạn vừa nghe (Enter để chấm)..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-violet-500 focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCheck}
              disabled={!typedText.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Chấm chính tả
            </button>
            <button
              type="button"
              onClick={handleResetLine}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3 w-3" />
              Gõ lại
            </button>
          </div>

          {/* Prev / Next Line */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => goToLine(safeIdx - 1)}
              className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Trước
            </button>
            <button
              type="button"
              disabled={safeIdx >= lines.length - 1}
              onClick={() => goToLine(safeIdx + 1)}
              className="inline-flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 disabled:opacity-40"
            >
              Tiếp <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Word-by-Word Diff Result */}
      {diffResult && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-800 dark:text-slate-200">
              Kết quả đối chiếu:{' '}
              <span
                className={
                  diffResult.accuracy >= 85
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : diffResult.accuracy >= 60
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                }
              >
                {diffResult.accuracy}% ({diffResult.matched}/{diffResult.totalExpected} từ đúng)
              </span>
            </span>
            <div className="flex items-center gap-2 text-[10px]">
              <span className="rounded bg-emerald-100 dark:bg-emerald-950/70 px-1.5 py-0.5 text-emerald-700 dark:text-emerald-300 font-semibold">
                Đúng
              </span>
              <span className="rounded bg-amber-100 dark:bg-amber-950/70 px-1.5 py-0.5 text-amber-800 dark:text-amber-300 font-semibold">
                Nghe thiếu
              </span>
              <span className="rounded bg-rose-100 dark:bg-rose-950/70 px-1.5 py-0.5 text-rose-700 dark:text-rose-300 font-semibold line-through">
                Gõ sai/dư
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 leading-relaxed">
            {diffResult.tokens.map((tok, idx) => {
              if (tok.type === 'match') {
                return (
                  <span
                    key={idx}
                    className="rounded-md bg-emerald-100/90 dark:bg-emerald-950/60 px-1.5 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200"
                  >
                    {tok.word}
                  </span>
                );
              }
              if (tok.type === 'missing') {
                return (
                  <span
                    key={idx}
                    className="rounded-md border border-dashed border-amber-400 bg-amber-50 dark:bg-amber-950/50 px-1.5 py-0.5 text-xs font-bold text-amber-800 dark:text-amber-200 underline decoration-amber-500"
                    title="Từ bị nghe thiếu"
                  >
                    {tok.word}
                  </span>
                );
              }
              return (
                <span
                  key={idx}
                  className="rounded-md bg-rose-100 dark:bg-rose-950/60 px-1.5 py-0.5 text-xs text-rose-700 dark:text-rose-300 line-through"
                  title="Từ gõ sai hoặc thừa"
                >
                  {tok.word}
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
