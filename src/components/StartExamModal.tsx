import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Clock,
  Headphones,
  BookOpen,
  Lock,
  Play,
  ShieldCheck,
  Sparkles,
  Square,
  Timer,
  X,
} from 'lucide-react';
import type { ExamSet, ToeicPart } from '../types/toeic';
import {
  calculateSuggestedDurationMinutes,
  isListeningPart,
  PART_PACING_RULES,
} from '../utils/etsScoring';
import { PART_TACTICS } from '../data/toeicTactics';

interface StartExamModalProps {
  exam: ExamSet;
  onClose: () => void;
  onStart: (config: {
    exam: ExamSet;
    mode: 'practice' | 'exam';
    selectedParts: ToeicPart[];
    durationMinutes: number;
    strictListeningExam?: boolean;
  }) => void;
}

export const StartExamModal: React.FC<StartExamModalProps> = ({
  exam,
  onClose,
  onStart,
}) => {
  const [mode, setMode] = useState<'practice' | 'exam'>(
    exam.category === 'practice' ? 'practice' : 'exam'
  );
  const [strictListeningExam, setStrictListeningExam] = useState<boolean>(
    exam.category !== 'practice' && Boolean(exam.audioBlobId)
  );
  const [selectedParts, setSelectedParts] = useState<ToeicPart[]>([...exam.parts]);
  const [customMinutes, setCustomMinutes] = useState<number | null>(null);

  const partCounts = useMemo(() => {
    const counts: Partial<Record<ToeicPart, number>> = {};
    for (const g of exam.groups) {
      counts[g.part] = (counts[g.part] ?? 0) + g.questions.length;
    }
    return counts;
  }, [exam]);

  const suggestedMinutes = useMemo(
    () => calculateSuggestedDurationMinutes(exam, selectedParts),
    [exam, selectedParts]
  );

  const effectiveMinutes = customMinutes ?? suggestedMinutes;

  const selectedQuestionCount = useMemo(() => {
    return exam.groups
      .filter((g) => selectedParts.includes(g.part))
      .reduce((sum, g) => sum + g.questions.length, 0);
  }, [exam, selectedParts]);

  const togglePart = (part: ToeicPart) => {
    setCustomMinutes(null);
    setSelectedParts((prev) => {
      if (prev.includes(part)) {
        if (prev.length === 1) return prev; // Keep at least 1 part selected
        return prev.filter((p) => p !== part);
      }
      return [...prev, part].sort((a, b) => a - b);
    });
  };

  const selectPreset = (preset: 'all' | 'listening' | 'reading') => {
    setCustomMinutes(null);
    if (preset === 'all') {
      setSelectedParts([...exam.parts]);
      return;
    }
    const filtered = exam.parts.filter((p) =>
      preset === 'listening' ? isListeningPart(p) : !isListeningPart(p)
    );
    if (filtered.length > 0) {
      setSelectedParts(filtered);
    }
  };

  const hasListening = exam.parts.some(isListeningPart);
  const hasReading = exam.parts.some((p) => !isListeningPart(p));
  const firstPart = selectedParts[0] ?? exam.parts[0];
  const briefingPreview = PART_TACTICS[firstPart];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto ios-scroll rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl safe-pb">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              Cấu hình vào phòng thi
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white">
              {exam.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          {/* Mode selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              1. Chọn chế độ làm bài
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setMode('practice')}
                className={`text-left rounded-xl border p-3.5 transition-all ${
                  mode === 'practice'
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                  <Sparkles className="h-4 w-4 text-indigo-500" />
                  Practice Mode (Luyện tập)
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Chấm & hiện giải thích ngay sau mỗi câu chọn. Có nút <b>Tạm dừng (Pause)</b>. Cực hợp cho Giai đoạn 1 & Speed Drill.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setMode('exam')}
                className={`text-left rounded-xl border p-3.5 transition-all ${
                  mode === 'exam'
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  Exam Mode (Thi thật chuẩn ETS)
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Bấm giờ liên tục, ẩn đáp án đến lúc nộp bài. Ẩn text câu hỏi/đáp án Part 1 & 2 chuẩn phòng thi thật.
                </p>
              </button>
            </div>
          </div>

          {/* Part subset selection */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                2. Chọn Part muốn luyện ({selectedQuestionCount} câu được chọn)
              </label>
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => selectPreset('all')}
                  className="rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Tất cả
                </button>
                {hasListening && (
                  <button
                    type="button"
                    onClick={() => selectPreset('listening')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-medium text-sky-700 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                  >
                    <Headphones className="h-3 w-3" />
                    Listening
                  </button>
                )}
                {hasReading && (
                  <button
                    type="button"
                    onClick={() => selectPreset('reading')}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/40"
                  >
                    <BookOpen className="h-3 w-3" />
                    Reading
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {exam.parts.map((part) => {
                const active = selectedParts.includes(part);
                const count = partCounts[part] ?? 0;
                const rule = PART_PACING_RULES[part];
                return (
                  <button
                    key={part}
                    type="button"
                    onClick={() => togglePart(part)}
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all ${
                      active
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-100'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold">Part {part}</div>
                      <div className="text-[11px] opacity-80">
                        {count} câu • ≤{rule.targetSeconds}s
                      </div>
                    </div>
                    {active ? (
                      <CheckSquare className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    ) : (
                      <Square className="h-4 w-4 opacity-40 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Timer budget */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Timer className="h-5 w-5 text-indigo-500" />
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Thời gian làm bài (phút)
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Đề xuất theo chuẩn 800+: {suggestedMinutes} phút
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={180}
                value={effectiveMinutes}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(180, Number(e.target.value) || 1));
                  setCustomMinutes(val);
                }}
                className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-center text-sm font-bold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
              />
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                phút
              </span>
            </div>
          </div>

          {/* Strict Listening Exam Mode toggle (Feature D) */}
          {mode === 'exam' && selectedParts.some(isListeningPart) && exam.audioBlobId && (
            <button
              type="button"
              onClick={() => setStrictListeningExam((v) => !v)}
              className={`w-full flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all ${
                strictListeningExam
                  ? 'border-rose-400 bg-rose-50/70 dark:border-rose-700 dark:bg-rose-950/35'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Lock
                  className={`h-4 w-4 mt-0.5 shrink-0 ${
                    strictListeningExam ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'
                  }`}
                />
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    Chế độ Nghe thi thật chuẩn ETS (Khóa tua &amp; Tạm dừng MP3)
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    File MP3 chạy liền một mạch tốc độ 1.0x không thể tạm dừng hay tua lùi — rèn áp lực phòng thi thật.
                  </div>
                </div>
              </div>
              {strictListeningExam ? (
                <CheckSquare className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              )}
            </button>
          )}

          {/* Quick Pre-Part Briefing Preview */}
          <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 text-xs text-amber-950 dark:text-amber-200">
            <div className="flex items-center gap-1.5 font-semibold mb-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Mốc cảnh báo tốc độ — {briefingPreview.title} ({briefingPreview.targetSpeedLabel})
            </div>
            <p className="leading-relaxed opacity-90">{briefingPreview.briefingBullets[0]}</p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={() =>
              onStart({
                exam,
                mode,
                selectedParts,
                durationMinutes: effectiveMinutes,
                strictListeningExam:
                  mode === 'exam' && selectedParts.some(isListeningPart) && Boolean(exam.audioBlobId)
                    ? strictListeningExam
                    : false,
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Play className="h-4 w-4 fill-current" />
            Bắt đầu ngay ({selectedQuestionCount} câu)
          </button>
        </div>
      </div>
    </div>
  );
};
