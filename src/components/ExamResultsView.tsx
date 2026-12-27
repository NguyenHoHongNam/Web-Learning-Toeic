import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Headphones,
  KeyRound,
  Loader2,
  Mic,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  StickyNote,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  AIExplanation,
  AnswerOption,
  ExamAttempt,
  ExamSet,
  Flashcard,
  QuestionGroup,
  ToeicPart,
} from '../types/toeic';
import {
  formatDurationClock,
  isListeningPart,
  PART_PACING_RULES,
} from '../utils/etsScoring';
import { speakSingleText } from '../utils/ttsEngine';
import {
  getAllMistakes,
  getCachedExplanation,
  getMediaBlob,
  updateMistake,
  upsertMistake,
} from '../db/storage';
import { explainQuestionWithAI } from '../services/geminiService';
import { DictationPracticeBox } from './DictationPracticeBox';
import { HighlightableMarkdown } from './HighlightableMarkdown';
import { LocalAudioPlayer } from './LocalAudioPlayer';
import { ShadowingLab } from './ShadowingLab';

interface ExamResultsViewProps {
  exam: ExamSet;
  attempt: ExamAttempt;
  activeGroups: QuestionGroup[];
  apiKey: string;
  savedFlashcards: Flashcard[];
  onSaveParaphraseToSrs: (entry: {
    sourcePhrase: string;
    targetPhrase: string;
    meaning: string;
    contextSentence?: string;
  }) => Promise<void>;
  onOpenApiKeyModal: () => void;
  onAttachAudioToExam?: (exam: ExamSet, file: File) => Promise<void>;
  onBackToList: () => void;
  onRetake: () => void;
}

type ReviewFilter = 'all' | 'wrong' | 'flagged';

export const ExamResultsView: React.FC<ExamResultsViewProps> = ({
  exam,
  attempt,
  activeGroups,
  apiKey,
  savedFlashcards,
  onSaveParaphraseToSrs,
  onOpenApiKeyModal,
  onAttachAudioToExam,
  onBackToList,
  onRetake,
}) => {
  const [filter, setFilter] = useState<ReviewFilter>('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [savedNoteIds, setSavedNoteIds] = useState<Record<string, boolean>>({});
  const [explanations, setExplanations] = useState<Record<string, AIExplanation>>({});
  const [explainingIds, setExplainingIds] = useState<Record<string, boolean>>({});
  const [questionErrors, setQuestionErrors] = useState<Record<string, string>>({});
  const [dictationOpenGroupIds, setDictationOpenGroupIds] = useState<Record<string, boolean>>({});
  const [shadowingOpenIds, setShadowingOpenIds] = useState<Record<string, boolean>>({});
  const [blobImageUrls, setBlobImageUrls] = useState<Record<string, string>>({});

  // Sequential AI batch explain state (1.8s delay + Stop button per SPEC!)
  const [batchProgress, setBatchProgress] = useState<{
    running: boolean;
    current: number;
    total: number;
    statusText: string;
  }>({ running: false, current: 0, total: 0, statusText: '' });
  const [batchError, setBatchError] = useState<string | null>(null);
  const abortBatchRef = useRef(false);

  const savedSourceSet = useMemo(
    () => new Set(savedFlashcards.map((f) => f.sourcePhrase.toLowerCase())),
    [savedFlashcards]
  );

  const flatRows = useMemo(() => {
    const rows: {
      group: QuestionGroup;
      question: QuestionGroup['questions'][number];
      userAnswer?: AnswerOption;
      isCorrect: boolean;
      isFlagged: boolean;
      seconds: number;
    }[] = [];

    for (const g of activeGroups) {
      for (const q of g.questions) {
        const userAnswer = attempt.answers[q.id];
        rows.push({
          group: g,
          question: q,
          userAnswer,
          isCorrect: userAnswer === q.correctAnswer,
          isFlagged: attempt.flaggedIds.includes(q.id),
          seconds: attempt.timeSpentPerQuestion[q.id] ?? 0,
        });
      }
    }
    return rows;
  }, [activeGroups, attempt]);

  // Hydrate cached AI explanations, existing personal notes, and image blobs on mount
  useEffect(() => {
    let active = true;
    const createdUrls: string[] = [];

    async function hydrate() {
      const initExp: Record<string, AIExplanation> = {};
      for (const row of flatRows) {
        if (row.question.explanation) {
          initExp[row.question.id] = row.question.explanation;
        } else {
          const cached = await getCachedExplanation(row.question.id);
          if (cached) {
            initExp[row.question.id] = cached;
          }
        }
      }

      const allMistakes = await getAllMistakes();
      const initNotes: Record<string, string> = {};
      for (const m of allMistakes) {
        if (m.examId === attempt.examId && m.personalNote) {
          initNotes[m.questionId] = m.personalNote;
        }
      }

      const imgUrls: Record<string, string> = {};
      for (const g of activeGroups) {
        if (g.imageBlobId && !imgUrls[g.imageBlobId]) {
          const rec = await getMediaBlob(g.imageBlobId);
          if (rec?.blob) {
            const url = URL.createObjectURL(rec.blob);
            createdUrls.push(url);
            imgUrls[g.imageBlobId] = url;
          }
        }
      }

      if (active) {
        setExplanations(initExp);
        setNotes(initNotes);
        setBlobImageUrls(imgUrls);
      }
    }

    void hydrate();
    return () => {
      active = false;
      abortBatchRef.current = true;
      for (const u of createdUrls) URL.revokeObjectURL(u);
    };
  }, [flatRows, activeGroups, attempt.examId]);

  const totalQuestions = flatRows.length;
  const totalCorrect = flatRows.filter((r) => r.isCorrect).length;
  const accuracyPct =
    totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
  const totalSeconds = Math.max(
    1,
    Math.round((attempt.completedAt - attempt.startedAt) / 1000)
  );
  const avgSecPerQ =
    totalQuestions > 0
      ? Math.round(
          (Object.values(attempt.timeSpentPerQuestion).reduce((a, b) => a + b, 0) /
            totalQuestions) *
            10
        ) / 10
      : 0;

  const wrongRowsNeedingAi = useMemo(
    () => flatRows.filter((r) => !r.isCorrect && !explanations[r.question.id]),
    [flatRows, explanations]
  );

  const filteredRows = useMemo(() => {
    return flatRows.filter((r) => {
      if (filter === 'wrong') return !r.isCorrect;
      if (filter === 'flagged') return r.isFlagged;
      return true;
    });
  }, [flatRows, filter]);

  const syncExplanationIntoMistake = async (
    row: (typeof flatRows)[number],
    explanation: AIExplanation
  ) => {
    const mistakes = await getAllMistakes();
    const match = mistakes.find(
      (m) => m.questionId === row.question.id && m.examId === attempt.examId
    );
    if (match) {
      await updateMistake({
        ...match,
        errorTag: explanation.errorTag,
        explanation,
      });
    } else if (!row.isCorrect && row.userAnswer) {
      await upsertMistake({
        id: `m_${attempt.examId}_${row.question.id}`,
        questionId: row.question.id,
        examId: attempt.examId,
        part: row.group.part,
        questionSnapshot: { ...row.question, explanation },
        groupContextSnapshot: {
          passageTitle: row.group.passageTitle,
          passages: row.group.passages,
          audioScript: row.group.audioScript,
          imageUrl: row.group.imageUrl,
          imageBlobId: row.group.imageBlobId,
          audioStartTime: row.group.audioStartTime,
          audioEndTime: row.group.audioEndTime,
        },
        userWrongAnswer: row.userAnswer,
        errorTag: explanation.errorTag,
        explanation,
        resolved: false,
        wrongCount: 1,
        lastWrongAt: Date.now(),
      });
    }
  };

  const handleExplainSingle = async (
    row: (typeof flatRows)[number],
    forceRefresh = false
  ) => {
    if (!apiKey.trim()) {
      setQuestionErrors((prev) => ({
        ...prev,
        [row.question.id]: 'Chưa có Gemini API Key. Bấm nút API Key ở góc trên để cấu hình.',
      }));
      return;
    }

    setQuestionErrors((prev) => {
      const next = { ...prev };
      delete next[row.question.id];
      return next;
    });
    setExplainingIds((prev) => ({ ...prev, [row.question.id]: true }));

    try {
      const { explanation } = await explainQuestionWithAI(apiKey, {
        part: row.group.part,
        question: row.question,
        userWrongAnswer: row.userAnswer,
        passageTitle: row.group.passageTitle,
        passages: row.group.passages,
        audioScript: row.group.audioScript,
        forceRefresh,
      });
      setExplanations((prev) => ({ ...prev, [row.question.id]: explanation }));
      await syncExplanationIntoMistake(row, explanation);
    } catch (err) {
      setQuestionErrors((prev) => ({
        ...prev,
        [row.question.id]:
          err instanceof Error ? err.message : 'Lỗi gọi Gemini AI giải thích.',
      }));
    } finally {
      setExplainingIds((prev) => ({ ...prev, [row.question.id]: false }));
    }
  };

  /**
   * Sequential batch AI explanation for wrong answers (1.8s delay between requests + Stop button per SPEC!)
   */
  const handleRunSequentialBatchExplain = async () => {
    const queue = wrongRowsNeedingAi;
    if (queue.length === 0) return;

    if (!apiKey.trim()) {
      setBatchError(
        'Bạn cần nhập Gemini API Key để chạy AI Giải thích lần lượt các câu sai.'
      );
      return;
    }

    abortBatchRef.current = false;
    setBatchError(null);
    setFilter('wrong');

    for (let i = 0; i < queue.length; i++) {
      if (abortBatchRef.current) break;
      const row = queue[i];

      setBatchProgress({
        running: true,
        current: i + 1,
        total: queue.length,
        statusText: `Đang phân tích câu #${row.question.number} (Part ${row.group.part})...`,
      });
      setExplainingIds((prev) => ({ ...prev, [row.question.id]: true }));

      try {
        const { explanation, fromCache } = await explainQuestionWithAI(apiKey, {
          part: row.group.part,
          question: row.question,
          userWrongAnswer: row.userAnswer,
          passageTitle: row.group.passageTitle,
          passages: row.group.passages,
          audioScript: row.group.audioScript,
        });
        setExplanations((prev) => ({ ...prev, [row.question.id]: explanation }));
        await syncExplanationIntoMistake(row, explanation);

        setExplainingIds((prev) => ({ ...prev, [row.question.id]: false }));

        // Throttle 1.8s between real API calls to prevent HTTP 429 rate limits
        if (!fromCache && i < queue.length - 1 && !abortBatchRef.current) {
          setBatchProgress({
            running: true,
            current: i + 1,
            total: queue.length,
            statusText: `Đã xong câu #${row.question.number} — đợi 1.8s chống lỗi 429 trước khi sang câu tiếp...`,
          });
          await new Promise((resolve) => setTimeout(resolve, 1800));
        }
      } catch (err) {
        setExplainingIds((prev) => ({ ...prev, [row.question.id]: false }));
        const msg = err instanceof Error ? err.message : 'Lỗi gọi AI.';
        setBatchError(`Tạm dừng tại câu #${row.question.number}: ${msg}`);
        break;
      }
    }

    setBatchProgress({ running: false, current: 0, total: 0, statusText: '' });
  };

  const handleStopBatch = () => {
    abortBatchRef.current = true;
    setBatchProgress((prev) => ({
      ...prev,
      statusText: 'Đang dừng sau câu hiện tại...',
    }));
  };

  const handleSaveNote = async (row: (typeof flatRows)[number]) => {
    const noteText = (notes[row.question.id] ?? '').trim();
    const mistakes = await getAllMistakes();
    const match = mistakes.find(
      (m) => m.questionId === row.question.id && m.examId === attempt.examId
    );
    if (match) {
      await updateMistake({ ...match, personalNote: noteText });
    } else if (row.userAnswer) {
      await upsertMistake({
        id: `m_${attempt.examId}_${row.question.id}`,
        questionId: row.question.id,
        examId: attempt.examId,
        part: row.group.part,
        questionSnapshot: row.question,
        groupContextSnapshot: {
          passageTitle: row.group.passageTitle,
          passages: row.group.passages,
          audioScript: row.group.audioScript,
          imageUrl: row.group.imageUrl,
          imageBlobId: row.group.imageBlobId,
          audioStartTime: row.group.audioStartTime,
          audioEndTime: row.group.audioEndTime,
        },
        userWrongAnswer: row.userAnswer,
        errorTag: explanations[row.question.id]?.errorTag,
        explanation: explanations[row.question.id],
        personalNote: noteText,
        resolved: false,
        wrongCount: 1,
        lastWrongAt: Date.now(),
      });
    }
    setSavedNoteIds((prev) => ({ ...prev, [row.question.id]: true }));
    setTimeout(() => {
      setSavedNoteIds((prev) => ({ ...prev, [row.question.id]: false }));
    }, 1500);
  };

  const partKeys = Object.keys(attempt.partStats)
    .map((k) => Number(k) as ToeicPart)
    .sort((a, b) => a - b);

  return (
    <div className="space-y-6 pb-10">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToList}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Về danh sách đề
        </button>

        <button
          type="button"
          onClick={onRetake}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Làm lại bài này
        </button>
      </div>

      {/* Summary Hero */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            Kết quả bài làm • {attempt.mode === 'practice' ? 'Practice Mode' : 'Exam Mode'}
          </span>
          <h1 className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">
            {attempt.examTitle}
          </h1>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Độ chính xác</div>
              <div className="mt-1 text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {accuracyPct}%
              </div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {totalCorrect} / {totalQuestions} câu đúng
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Tổng thời gian</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white font-mono">
                {formatDurationClock(totalSeconds)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                TB {avgSecPerQ}s / câu
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3.5">
              <div className="text-xs text-slate-500 dark:text-slate-400">Câu sai đã lưu</div>
              <div className="mt-1 text-2xl font-extrabold text-rose-600 dark:text-rose-400">
                {totalQuestions - totalCorrect}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Tự động vào Sổ lỗi sai
              </div>
            </div>
          </div>
        </div>

        {/* ETS Score Box */}
        <div className="lg:col-span-5 rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-600 to-violet-700 p-6 text-white shadow-md flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-100">
              Điểm quy đổi chuẩn ETS (10–990)
            </span>
            <Award className="h-5 w-5 text-amber-300" />
          </div>

          {attempt.etsScore ? (
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <span className="text-5xl font-black tracking-tight">
                  {attempt.etsScore.total}
                </span>
                <span className="text-sm font-semibold text-indigo-200">/ 990</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-white/15 backdrop-blur-sm px-3.5 py-2.5">
                  <div className="text-indigo-100">Listening</div>
                  <div className="mt-0.5 text-lg font-extrabold">
                    {attempt.etsScore.listening}{' '}
                    <span className="text-xs font-normal opacity-80">/ 495</span>
                  </div>
                </div>
                <div className="rounded-xl bg-white/15 backdrop-blur-sm px-3.5 py-2.5">
                  <div className="text-indigo-100">Reading</div>
                  <div className="mt-0.5 text-lg font-extrabold">
                    {attempt.etsScore.reading}{' '}
                    <span className="text-xs font-normal opacity-80">/ 495</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-white/10 p-4 text-xs leading-relaxed text-indigo-50">
              <b>Không nội suy điểm 990 cho bài luyện lẻ Part</b> để tránh &ldquo;ảo điểm&rdquo;. Thang điểm ETS chỉ áp dụng khi làm đủ cả Listening &amp; Reading ở bài <b>Mini Test</b> hoặc <b>Full Test</b>. Hãy theo dõi tốc độ &amp; độ chính xác từng Part ngay bên dưới!
            </div>
          )}
        </div>
      </div>

      {/* Part-by-Part Accuracy & 800+ Speed Benchmark Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm overflow-x-auto">
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">
          Thống kê Độ chính xác &amp; Tốc độ theo từng Part (So với chuẩn 800+)
        </h2>
        <table className="w-full text-left text-xs sm:text-sm border-collapse min-w-[540px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              <th className="py-2.5 px-3 font-semibold">Part</th>
              <th className="py-2.5 px-3 font-semibold">Đúng / Tổng</th>
              <th className="py-2.5 px-3 font-semibold">Độ chính xác</th>
              <th className="py-2.5 px-3 font-semibold">Tốc độ TB</th>
              <th className="py-2.5 px-3 font-semibold">Định mức 800+</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {partKeys.map((p) => {
              const st = attempt.partStats[p];
              if (!st) return null;
              const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
              const rule = PART_PACING_RULES[p];
              const isSpeedOk = st.avgSeconds <= rule.targetSeconds;

              return (
                <tr key={p}>
                  <td className="py-3 px-3 font-bold text-slate-900 dark:text-white">
                    {rule.label}
                  </td>
                  <td className="py-3 px-3 font-mono">
                    {st.correct} / {st.total}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 80
                              ? 'bg-emerald-500'
                              : pct >= 60
                                ? 'bg-amber-500'
                                : 'bg-rose-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="font-bold">{pct}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold">
                    {st.avgSeconds}s / câu
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        isSpeedOk
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      <Clock className="h-3 w-3" />
                      {isSpeedOk
                        ? `Đạt chuẩn (≤${rule.targetSeconds}s)`
                        : `Chậm hơn mốc ${rule.targetSeconds}s`}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Phase 3: Sequential AI Batch Explanation Toolbar */}
      <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-r from-indigo-50/90 to-violet-50/70 dark:from-indigo-950/40 dark:to-violet-950/30 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-indigo-900 dark:text-indigo-200">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              AI Chữa đề chuyên sâu (Tự động Cache IndexedDB)
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Chấm phân loại lỗi (Error Tag), chỉ đích danh bẫy ETS, mẹo 10 giây và trích cặp Paraphrase. Chế độ giải tuần tự tự động giãn cách 1.8 giây chống lỗi 429!
            </p>
          </div>

          <div className="flex items-center gap-2">
            {batchProgress.running ? (
              <button
                type="button"
                onClick={handleStopBatch}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Dừng ({batchProgress.current}/{batchProgress.total})
              </button>
            ) : (
              <button
                type="button"
                disabled={wrongRowsNeedingAi.length === 0}
                onClick={() => void handleRunSequentialBatchExplain()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {wrongRowsNeedingAi.length > 0
                  ? `AI Giải thích lần lượt ${wrongRowsNeedingAi.length} câu sai chưa có lời giải`
                  : 'Tất cả câu sai đã có lời giải ✓'}
              </button>
            )}
          </div>
        </div>

        {batchProgress.running && (
          <div className="flex items-center gap-2 rounded-xl bg-white/80 dark:bg-slate-900/80 px-3 py-2 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>
              [{batchProgress.current}/{batchProgress.total}] {batchProgress.statusText}
            </span>
          </div>
        )}

        {batchError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {batchError}
            </span>
            {batchError.includes('API Key') && (
              <button
                type="button"
                onClick={onOpenApiKeyModal}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
              >
                <KeyRound className="h-3 w-3" /> Nhập API Key
              </button>
            )}
          </div>
        )}
      </div>

      {/* Detailed Question-by-Question Review */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Chữa bài chi tiết &amp; Nghe chép chính tả
          </h2>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Tất cả (${flatRows.length})` },
                { id: 'wrong', label: `Câu sai (${totalQuestions - totalCorrect})` },
                { id: 'flagged', label: `Đã gắn cờ (${attempt.flaggedIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
            Không có câu nào trong bộ lọc này!
          </div>
        ) : (
          filteredRows.map((row) => {
            const { group, question, userAnswer, isCorrect, isFlagged, seconds } = row;
            const optionKeys: AnswerOption[] =
              question.options.D !== undefined ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
            const exp = explanations[question.id];
            const isExplaining = Boolean(explainingIds[question.id]);
            const qErr = questionErrors[question.id];
            const imgSrc =
              (group.imageBlobId && blobImageUrls[group.imageBlobId]) || group.imageUrl;
            const isDictOpen = Boolean(dictationOpenGroupIds[question.id]);
            const isShadowOpen = Boolean(shadowingOpenIds[question.id]);

            return (
              <div
                key={question.id}
                className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4 ${
                  isCorrect
                    ? 'border-slate-200 dark:border-slate-800'
                    : 'border-rose-300 dark:border-rose-900/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        isCorrect
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      Câu #{question.number} (Part {group.part})
                    </span>

                    {isFlagged && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                        <Flag className="h-3 w-3 fill-current" /> Đã gắn cờ
                      </span>
                    )}

                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Thời gian: {seconds}s
                    </span>
                  </div>

                  <div className="text-xs font-semibold">
                    Bạn chọn:{' '}
                    <span
                      className={
                        isCorrect
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }
                    >
                      {userAnswer ?? 'Bỏ trống'}
                    </span>{' '}
                    • Đáp án đúng:{' '}
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {question.correctAnswer}
                    </span>
                  </div>
                </div>

                {/* Part 1 Image */}
                {imgSrc && (
                  <img
                    src={imgSrc}
                    alt={`Question ${question.number}`}
                    className="max-h-56 rounded-xl border border-slate-200 dark:border-slate-800 object-contain"
                  />
                )}

                {/* Local MP3 Audio Replay for Listening parts */}
                {exam.audioBlobId && isListeningPart(group.part) && (
                  <LocalAudioPlayer
                    audioBlobId={exam.audioBlobId}
                    group={group}
                    apiKey={apiKey}
                    onAttachAudioFile={
                      onAttachAudioToExam
                        ? (file) => onAttachAudioToExam(exam, file)
                        : undefined
                    }
                    onOpenApiKeyModal={onOpenApiKeyModal}
                    compact
                  />
                )}

                {/* Interactive Transcript + Dictation Toggle */}
                {group.audioScript && group.audioScript.length > 0 && (
                  <div className="space-y-2">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span className="font-bold text-slate-500 dark:text-slate-400">
                          Interactive Transcript (Bấm câu bất kỳ để nghe lại):
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setDictationOpenGroupIds((prev) => ({
                                ...prev,
                                [question.id]: !prev[question.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-violet-100 dark:bg-violet-950/60 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-200"
                          >
                            <Headphones className="h-3 w-3" />
                            {isDictOpen ? 'Ẩn Dictation' : 'Chép chính tả'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setShadowingOpenIds((prev) => ({
                                ...prev,
                                [question.id]: !prev[question.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-100 dark:bg-sky-950/60 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-200"
                          >
                            <Mic className="h-3 w-3" />
                            {isShadowOpen ? 'Ẩn Shadowing' : 'Nhại giọng (Thu âm)'}
                          </button>
                        </div>
                      </div>
                      {group.audioScript.map((line) => (
                        <button
                          key={line.id}
                          type="button"
                          onClick={() =>
                            speakSingleText(line.text, {
                              accent: line.accent,
                              gender: line.gender,
                            })
                          }
                          className="flex w-full items-start gap-2 rounded-lg px-2 py-1 text-left hover:bg-slate-200/70 dark:hover:bg-slate-700/70 transition-colors"
                        >
                          <Volume2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-sky-500" />
                          <span>
                            <b className="text-indigo-600 dark:text-indigo-400">
                              {line.speaker}:{' '}
                            </b>
                            {line.text}
                          </span>
                        </button>
                      ))}
                    </div>

                    {isDictOpen && (
                      <DictationPracticeBox
                        lines={group.audioScript}
                        onClose={() =>
                          setDictationOpenGroupIds((prev) => ({
                            ...prev,
                            [question.id]: false,
                          }))
                        }
                      />
                    )}

                    {isShadowOpen && (
                      <ShadowingLab
                        lines={group.audioScript}
                        compact
                        onClose={() =>
                          setShadowingOpenIds((prev) => ({
                            ...prev,
                            [question.id]: false,
                          }))
                        }
                      />
                    )}
                  </div>
                )}

                {/* Collapsible passage reference for Part 6 & 7 */}
                {group.passages && group.passages.length > 0 && (
                  <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 px-4 py-2.5">
                    <summary className="cursor-pointer text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      Xem lại đoạn văn ({group.passages.map((p) => p.label).join(' + ')})
                    </summary>
                    <div className="mt-3 space-y-3">
                      {group.passages.map((p, idx) => (
                        <div key={p.label}>
                          <div className="text-xs font-bold text-slate-500 mb-1">{p.label}</div>
                          <HighlightableMarkdown
                            content={p.content}
                            groupId={group.id}
                            passageIndex={idx}
                            highlights={[]}
                            onAddHighlights={() => {}}
                            onRemoveHighlight={() => {}}
                            onClearPassageHighlights={() => {}}
                            readOnly
                          />
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {/* Question text & options */}
                <div className="text-sm font-medium text-slate-900 dark:text-white whitespace-pre-line">
                  {question.text}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {optionKeys.map((opt) => {
                    const isAns = opt === question.correctAnswer;
                    const isChosen = opt === userAnswer;
                    return (
                      <div
                        key={opt}
                        className={`rounded-xl border px-3 py-2 ${
                          isAns
                            ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100 font-semibold'
                            : isChosen
                              ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100'
                              : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span className="font-bold mr-1.5">({opt})</span>
                        {question.options[opt]}
                      </div>
                    );
                  })}
                </div>

                {/* Explanation Block or On-Demand AI Button */}
                {exp ? (
                  <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 p-4 space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-indigo-700 dark:text-indigo-300">
                        <Sparkles className="h-3.5 w-3.5" />
                        AI Giải thích chi tiết
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-indigo-100 dark:bg-indigo-900/60 px-2.5 py-0.5 font-semibold text-indigo-700 dark:text-indigo-300">
                          {exp.errorTag}
                        </span>
                        <button
                          type="button"
                          disabled={isExplaining}
                          onClick={() => void handleExplainSingle(row, true)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 disabled:opacity-50"
                          title="Gọi Gemini tạo lại lời giải mới (bỏ qua cache)"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${isExplaining ? 'animate-spin' : ''}`}
                          />
                          Tạo lại
                        </button>
                      </div>
                    </div>
                    <p>
                      <b className="text-slate-900 dark:text-white">Phân tích bẫy: </b>
                      {exp.trapAnalysis}
                    </p>
                    <p>
                      <b className="text-indigo-700 dark:text-indigo-300">
                        Công thức &amp; Mẹo 10s:{' '}
                      </b>
                      {exp.formulaAndTips}
                    </p>
                    <p>
                      <b className="text-slate-900 dark:text-white">Dịch nghĩa: </b>
                      {exp.translation}
                    </p>

                    {exp.paraphrases.length > 0 && (
                      <div className="pt-2 border-t border-indigo-200/60 dark:border-indigo-900/60 space-y-1.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          Cặp Paraphrase cần nhớ:
                        </div>
                        {exp.paraphrases.map((pp, idx) => {
                          const saved = savedSourceSet.has(pp.source.toLowerCase());
                          return (
                            <div
                              key={idx}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5"
                            >
                              <span>
                                <b>{pp.source}</b> ≈{' '}
                                <b className="text-indigo-600 dark:text-indigo-400">
                                  {pp.target}
                                </b>{' '}
                                — {pp.meaning}
                              </span>
                              <button
                                type="button"
                                disabled={saved}
                                onClick={() =>
                                  onSaveParaphraseToSrs({
                                    sourcePhrase: pp.source,
                                    targetPhrase: pp.target,
                                    meaning: pp.meaning,
                                    contextSentence: question.text,
                                  })
                                }
                                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                                  saved
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                    : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-950 dark:text-indigo-300'
                                }`}
                              >
                                {saved ? (
                                  <>
                                    <Check className="h-3 w-3" /> Đã lưu SRS
                                  </>
                                ) : (
                                  <>
                                    <Plus className="h-3 w-3" /> Lưu Flashcard SRS
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-indigo-300 dark:border-indigo-800 bg-indigo-50/30 dark:bg-indigo-950/15 px-4 py-3 text-xs">
                    <span className="text-slate-600 dark:text-slate-400">
                      Bấm để Gemini 2.5 Flash phân tích bẫy, công thức 10s và lưu vào Cache IndexedDB.
                    </span>
                    <button
                      type="button"
                      disabled={isExplaining}
                      onClick={() => void handleExplainSingle(row, false)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      {isExplaining ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Đang giải thích...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5" />
                          AI Giải thích chi tiết
                        </>
                      )}
                    </button>
                  </div>
                )}

                {qErr && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                    <span>{qErr}</span>
                    {qErr.includes('API Key') && (
                      <button
                        type="button"
                        onClick={onOpenApiKeyModal}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Nhập API Key
                      </button>
                    )}
                  </div>
                )}

                {/* Personal Note for wrong answers */}
                {!isCorrect && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <StickyNote className="h-3.5 w-3.5 text-amber-500" />
                      Ghi chú cá nhân (lưu thẳng vào Sổ tay lỗi sai):
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={notes[question.id] ?? ''}
                        onChange={(e) =>
                          setNotes((prev) => ({ ...prev, [question.id]: e.target.value }))
                        }
                        placeholder="VD: Hay nhầm Despite (+ N) với Although (+ S+V)..."
                        className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveNote(row)}
                        className="rounded-xl bg-slate-900 dark:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-slate-600"
                      >
                        {savedNoteIds[question.id] ? 'Đã lưu ✓' : 'Lưu ghi chú'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
