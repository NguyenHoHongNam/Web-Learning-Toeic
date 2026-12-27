import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Clock, EyeOff, Lightbulb, Sparkles, X, Zap } from 'lucide-react';
import type { ToeicPart } from '../types/toeic';
import { PART_TACTICS } from '../data/toeicTactics';
import { PART_COMBAT_PLAYBOOK } from '../data/examPlaybook';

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
  const combat = PART_COMBAT_PLAYBOOK[part];
  const [showAllTriggers, setShowAllTriggers] = useState(false);

  const visibleTriggers = showAllTriggers
    ? combat.instantTriggers
    : combat.instantTriggers.slice(0, 3);

  return (
    <div className="mb-4 rounded-xl border border-indigo-200 dark:border-indigo-800/70 bg-gradient-to-br from-indigo-50/90 via-white to-sky-50/70 dark:from-indigo-950/50 dark:via-slate-900 dark:to-slate-900 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Lightbulb className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Nhắc chiến thuật 800+ — {guide.title}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-900/60 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                <Clock className="h-3 w-3" />
                {guide.targetSpeedLabel}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
              🎯 KPI 800+: {combat.target800ScoreGoal} • {combat.questionRange}
            </p>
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

      {/* Mindset line */}
      <div className="mt-2.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-indigo-100 dark:border-indigo-900/50 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" />
        <span>{combat.mindsetMantra}</span>
      </div>

      {/* Top Instant-Trigger Rules right inside the exam room */}
      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
            Phản xạ “Thấy là khoanh ngay” (Part {part})
          </span>
          {combat.instantTriggers.length > 3 && (
            <button
              type="button"
              onClick={() => setShowAllTriggers((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              {showAllTriggers ? (
                <>
                  Thu gọn <ChevronUp className="h-3 w-3" />
                </>
              ) : (
                <>
                  Xem đủ {combat.instantTriggers.length} quy tắc <ChevronDown className="h-3 w-3" />
                </>
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-1.5">
          {visibleTriggers.map((rule) => (
            <div
              key={rule.id}
              className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                rule.badge === 'loai_ngay'
                  ? 'border-rose-200/80 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/25'
                  : rule.badge === 'chot_ngay'
                    ? 'border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/25'
                    : 'border-indigo-200/80 dark:border-indigo-900/60 bg-indigo-50/50 dark:bg-indigo-950/25'
              }`}
            >
              <div className="font-bold text-slate-900 dark:text-white">
                <span className="mr-1.5">{rule.badgeLabel}:</span>
                {rule.signal}
              </div>
              <div className="mt-0.5 text-slate-700 dark:text-slate-300">
                👉 {rule.action.split('\n')[0]}
              </div>
            </div>
          ))}
        </div>
      </div>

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
