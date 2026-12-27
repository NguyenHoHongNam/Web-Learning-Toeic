import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileAudio,
  Headphones,
  History,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import type { ActiveSession, CoreVocabItem, ExamAttempt, ExamSet } from '../types/toeic';
import { getMediaBlob } from '../db/storage';
import { formatDurationClock, isListeningPart } from '../utils/etsScoring';
import {
  generateOfflineVocabPart5Exam,
  generateOfflineWordFamilyExam,
} from '../utils/offlineDrillGenerator';
import type { StudioMode } from './ExamImportStudio';

interface ExamHubViewProps {
  exams: ExamSet[];
  activeSession: ActiveSession | null;
  attempts: ExamAttempt[];
  allVocab: CoreVocabItem[];
  masteredVocabIds: string[];
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onSelectExamToStart: (exam: ExamSet) => void;
  onStartOfflineDrill: (exam: ExamSet) => Promise<void>;
  onOpenImportStudio: (initialMode?: StudioMode) => void;
  onDeleteExam: (examId: string) => void;
  onAttachAudioToExam: (exam: ExamSet, audioFile: File) => Promise<void>;
  onOpenTactics: () => void;
}

export const ExamHubView: React.FC<ExamHubViewProps> = ({
  exams,
  activeSession,
  attempts,
  allVocab,
  masteredVocabIds,
  onResumeSession,
  onDiscardSession,
  onSelectExamToStart,
  onStartOfflineDrill,
  onOpenImportStudio,
  onDeleteExam,
  onAttachAudioToExam,
  onOpenTactics,
}) => {
  const audioTargetExamRef = useRef<ExamSet | null>(null);
  const audioPickerRef = useRef<HTMLInputElement>(null);
  const [missingAudioExamIds, setMissingAudioExamIds] = useState<Set<string>>(new Set());

  // Check if any restored exam references an audioBlobId not present in this device's IndexedDB
  useEffect(() => {
    let active = true;
    async function verifyBlobs() {
      const missing = new Set<string>();
      for (const ex of exams) {
        if (ex.audioBlobId) {
          const rec = await getMediaBlob(ex.audioBlobId);
          if (!rec?.blob) missing.add(ex.id);
        }
      }
      if (active) setMissingAudioExamIds(missing);
    }
    void verifyBlobs();
    return () => {
      active = false;
    };
  }, [exams]);

  const countQuestions = (exam: ExamSet) =>
    exam.groups.reduce((sum, g) => sum + g.questions.length, 0);

  const sourceLabel = (s: ExamSet['sourceType']) => {
    switch (s) {
      case 'ai':
        return 'AI Gemini';
      case 'file':
        return 'PDF / Ảnh';
      case 'url':
        return 'Link URL';
      case 'text':
        return 'Văn bản';
      default:
        return 'Offline Mẫu';
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <input
        ref={audioPickerRef}
        type="file"
        accept="audio/mpeg,audio/wav,.mp3,.wav"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f && audioTargetExamRef.current) {
            void onAttachAudioToExam(audioTargetExamRef.current, f);
          }
          e.target.value = '';
        }}
      />

      {/* Hero Banner */}
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-5 sm:p-6 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Full 800+ Suite • MP3 A–B Loop &amp; Dictation • AI Giải thích tuần tự • PDF / Ảnh / URL
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight">
              Phòng luyện thi &amp; Ngân hàng đề cá nhân
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-indigo-100 leading-relaxed">
              Tự sinh đề TOEIC 800+ bằng AI, upload PDF/Ảnh chụp đề ETS thật kèm MP3, hoặc chọn đề có sẵn bên dưới để luyện theo từng Part ở <b>Practice Mode</b> / <b>Exam Mode</b>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenImportStudio('answer_sheet')}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-400 text-slate-950 hover:bg-emerald-300 px-4 py-2.5 text-xs font-black shadow-sm transition-colors"
            >
              <ClipboardCheck className="h-4 w-4" />
              Mở sách ETS/YBM PDF+MP3 (0 Token)
            </button>
            <button
              type="button"
              onClick={() => onOpenImportStudio('ai')}
              className="inline-flex items-center gap-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 px-4 py-2.5 text-xs font-extrabold shadow-sm transition-colors"
            >
              <Plus className="h-4 w-4" />
              Tạo đề AI / Nhập Ảnh, URL
            </button>
            <button
              type="button"
              onClick={onOpenTactics}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm px-4 py-2.5 text-xs font-bold text-white transition-colors"
            >
              <BookOpen className="h-4 w-4" />
              Cẩm nang 800+
            </button>
          </div>
        </div>
      </div>

      {/* Feature B: Unlimited 0-Token Offline Drills Bar */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-gradient-to-r from-emerald-50/80 via-white to-violet-50/70 dark:from-emerald-950/25 dark:via-slate-900 dark:to-violet-950/25 p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
              Luyện Part 5 không giới hạn — 100% Offline (0 Token AI)
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Tự động trộn câu đục lỗ từ kho <b>{allVocab.length} từ vựng ETS</b> và <b>50 họ từ (Danh/Động/Tính/Trạng)</b> kèm giải thích chi tiết sẵn.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              void onStartOfflineDrill(
                generateOfflineVocabPart5Exam({
                  allVocab,
                  onlyUnmastered: true,
                  masteredIds: masteredVocabIds,
                  count: 20,
                })
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Part 5 Từ vựng (20 câu)
          </button>
          <button
            type="button"
            onClick={() => void onStartOfflineDrill(generateOfflineWordFamilyExam(20))}
            className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm"
          >
            <Layers className="h-3.5 w-3.5" />
            Part 5 Họ từ Word Form (20 câu)
          </button>
        </div>
      </div>

      {/* Auto-save Resume Banner */}
      {activeSession && (
        <div className="rounded-2xl border-2 border-amber-400/80 dark:border-amber-600/80 bg-amber-50/90 dark:bg-amber-950/35 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
              <RotateCcw className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Phát hiện bài đang làm dở (Auto-save)
                </span>
                <span className="rounded-md bg-amber-200/80 dark:bg-amber-900/70 px-2 py-0.5 text-[11px] font-bold text-amber-950 dark:text-amber-200">
                  {activeSession.mode === 'practice' ? 'Practice Mode' : 'Exam Mode'}
                </span>
              </div>
              <h2 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                {activeSession.examTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Part đã chọn: <b>{activeSession.selectedParts.map((p) => `P${p}`).join(', ')}</b> • Đã khoanh{' '}
                <b>{Object.keys(activeSession.answers).length}</b> câu • Thời gian còn lại:{' '}
                <b className="font-mono">{formatDurationClock(activeSession.remainingSeconds)}</b>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onDiscardSession}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-white/80 dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa nháp
            </button>
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700 transition-colors"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Tiếp tục làm bài
            </button>
          </div>
        </div>
      )}

      {/* Exam Bank Grid */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Ngân hàng đề cá nhân ({exams.length})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lưu cục bộ trong IndexedDB — hỗ trợ làm toàn bộ đề hoặc chọn lẻ từng Part.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenImportStudio('answer_sheet')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
          >
            <Plus className="h-3.5 w-3.5" />
            Thêm đề mới (Phiếu PDF / AI / Ảnh / URL)
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map((exam) => {
            const totalQ = countQuestions(exam);
            const hasL = exam.parts.some(isListeningPart);
            const hasR = exam.parts.some((p) => !isListeningPart(p));

            return (
              <div
                key={exam.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 transition-all"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-md bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 text-[11px] font-bold uppercase text-indigo-700 dark:text-indigo-300">
                        {sourceLabel(exam.sourceType)}
                      </span>
                      <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        {exam.category === 'full_test'
                          ? 'Full Test'
                          : exam.category === 'mini_test'
                            ? 'Mini Test (ETS)'
                            : 'Practice Drill'}
                      </span>
                      {exam.isAnswerSheetMode && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 dark:bg-emerald-950/70 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          <ClipboardCheck className="h-3 w-3" /> Phiếu PDF 0-Token
                        </span>
                      )}
                      {exam.audioBlobId && !missingAudioExamIds.has(exam.id) && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                          <FileAudio className="h-3 w-3" /> Có MP3
                        </span>
                      )}
                      {missingAudioExamIds.has(exam.id) && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-950/70 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                          <AlertTriangle className="h-3 w-3" /> Thiếu MP3 (Cần gắn lại)
                        </span>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      {exam.durationMinutes} phút
                    </span>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
                    {exam.title}
                  </h3>
                  {exam.description && (
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {exam.description}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {hasL && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                        <Headphones className="h-3 w-3" /> Listening
                      </span>
                    )}
                    {hasR && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 dark:bg-violet-950/50 px-2.5 py-0.5 text-[11px] font-semibold text-violet-700 dark:text-violet-300">
                        <BookOpen className="h-3 w-3" /> Reading
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                      <Layers className="h-3 w-3" /> {totalQ} câu • Part {exam.parts.join(', ')}
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {hasL && (
                      <button
                        type="button"
                        onClick={() => {
                          audioTargetExamRef.current = exam;
                          audioPickerRef.current?.click();
                        }}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                          missingAudioExamIds.has(exam.id)
                            ? 'border-amber-400 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 hover:bg-amber-100'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title="Gắn hoặc thay file Audio MP3 cục bộ cho đề này"
                      >
                        <FileAudio className="h-3.5 w-3.5 text-sky-500" />
                        {missingAudioExamIds.has(exam.id)
                          ? 'Gắn lại MP3'
                          : exam.audioBlobId
                            ? 'Đổi MP3'
                            : 'Gắn MP3'}
                      </button>
                    )}
                    {exam.sourceType !== 'offline' && (
                      <button
                        type="button"
                        onClick={() => onDeleteExam(exam.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        title="Xóa đề này khỏi ngân hàng đề"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectExamToStart(exam)}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Vào phòng thi
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Attempts History */}
      {attempts.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-indigo-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Lịch sử làm bài gần đây ({attempts.length})
            </h2>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {attempts.slice(0, 6).map((att) => {
              const totals = Object.values(att.partStats).reduce(
                (acc, s) => ({
                  correct: acc.correct + (s?.correct ?? 0),
                  total: acc.total + (s?.total ?? 0),
                }),
                { correct: 0, total: 0 }
              );
              const pct =
                totals.total > 0 ? Math.round((totals.correct / totals.total) * 100) : 0;

              return (
                <div
                  key={att.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {att.examTitle}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {new Date(att.completedAt).toLocaleString('vi-VN')} •{' '}
                      {att.mode === 'practice' ? 'Practice' : 'Exam'} • Part{' '}
                      {att.selectedParts.join(', ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {att.etsScore && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-3 py-1 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                        <Award className="h-3.5 w-3.5" />
                        ETS {att.etsScore.total}/990 (L:{att.etsScore.listening} / R:
                        {att.etsScore.reading})
                      </span>
                    )}
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      {totals.correct}/{totals.total} ({pct}%)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
