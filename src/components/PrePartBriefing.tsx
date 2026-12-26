import React from 'react';
import { Clock, EyeOff, Lightbulb, Sparkles, X } from 'lucide-react';
import type { ToeicPart } from '../types/toeic';
import { PART_TACTICS } from '../data/toeicTactics';

interface PrePartBriefingProps {
  part: ToeicPart;
  onDismiss: () => void;
  onHidePermanently: (part: ToeicPart) => void;
}

export const PrePartBriefing: React.FC<PrePartBriefingProps> = ({
  part,
  onDismiss,
  onHidePermanently,
}) => {
  const guide = PART_TACTICS[part];

  return (
    <div className="mb-4 rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-gradient-to-br from-indigo-50/90 via-white to-sky-50/70 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Nhắc chiến thuật 800+ — {guide.title}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                <Clock className="h-3 w-3" />
                Mục tiêu: {guide.targetSpeedLabel}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
          title="Đóng thẻ nhắc"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <ul className="mt-3 space-y-1.5 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300">
        {guide.briefingBullets.map((bullet, i) => (
          <li key={i} className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
            <span>{bullet}</span>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-100 dark:border-indigo-900/50 pt-2.5">
        <button
          type="button"
          onClick={() => onHidePermanently(part)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <EyeOff className="h-3.5 w-3.5" />
          Đã thuộc — không hiện lại cho Part {part}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 transition-colors"
        >
          Đã hiểu, làm bài ngay
        </button>
      </div>
    </div>
  );
};
