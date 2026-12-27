import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Eye,
  Filter,
  Headphones,
  KeyRound,
  Layers,
  Loader2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  StickyNote,
  Trash2,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  AnswerOption,
  ErrorTagType,
  ExamSet,
  Flashcard,
  MistakeRecord,
  QuestionGroup,
  ToeicPart,
} from '../types/toeic';
import { computeNextReview, createNewFlashcard, type SrsRating } from '../utils/srsAlgorithm';
import { ETS_PARAPHRASES } from '../data/toeicTactics';
import { CORE_VOCABULARY } from '../data/studyCurriculum';
import { speakSingleText } from '../utils/ttsEngine';
import { getMediaBlob } from '../db/storage';
import {
  explainQuestionWithAI,
  generateWeaknessRepairExam,
} from '../services/geminiService';
import { DictationPracticeBox } from './DictationPracticeBox';
import { HighlightableMarkdown } from './HighlightableMarkdown';
import { LocalAudioPlayer } from './LocalAudioPlayer';

interface MistakesAndSrsViewProps {
  initialSubTab?: 'mistakes' | 'srs';
  mistakes: MistakeRecord[];
  flashcards: Flashcard[];
  exams: ExamSet[];
  apiKey: string;
  onUpdateMistake: (record: MistakeRecord) => Promise<void>;
  onSaveFlashcard: (card: Flashcard) => Promise<void>;
  onDeleteFlashcard: (id: string) => Promise<void>;
  onSaveParaphraseToSrs: (entry: {
    sourcePhrase: string;
    targetPhrase: string;
    meaning: string;
    contextSentence?: string;
  }) => Promise<void>;
  onStartCustomExam: (exam: ExamSet) => Promise<void>;
  onOpenApiKeyModal: () => void;
  onGoToTactics: () => void;
}

const ALL_ERROR_TAGS: ErrorTagType[] = [
  'Word Form',
  'Thì & Chia động từ',
  'Giới từ & Liên từ',
  'Từ vựng & Collocation',
  'Suy luận (Inference)',
  'Câu hỏi NOT/TRUE',
  'Liên kết đa đoạn',
  'Bẫy đồng âm/Phát âm',
];

function formatNextReviewBadge(nextReviewAt: number): { label: string; isDue: boolean } {
  const diffMs = nextReviewAt - Date.now();
  if (diffMs <= 0) {
    return { label: 'Đến hạn ôn ngay', isDue: true };
  }
  const days = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  return { label: `Còn ${days} ngày`, isDue: false };
}

export const MistakesAndSrsView: React.FC<MistakesAndSrsViewProps> = ({
  initialSubTab = 'mistakes',
  mistakes,
  flashcards,
  exams,
  apiKey,
  onUpdateMistake,
  onSaveFlashcard,
  onDeleteFlashcard,
  onSaveParaphraseToSrs,
  onStartCustomExam,
  onOpenApiKeyModal,
  onGoToTactics,
}) => {
  const [subTab, setSubTab] = useState<'mistakes' | 'srs'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  /* ==================== Mistake Notebook State ==================== */
  const [partFilter, setPartFilter] = useState<'all' | ToeicPart>('all');
  const [tagFilter, setTagFilter] = useState<'all' | ErrorTagType>('all');
  const [statusFilter, setStatusFilter] = useState<'unresolved' | 'resolved' | 'all'>(
    'unresolved'
  );
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [dictationOpenId, setDictationOpenId] = useState<string | null>(null);
  const [blobImageUrls, setBlobImageUrls] = useState<Record<string, string>>({});
  const [aiBusyMsg, setAiBusyMsg] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  /* ==================== Flashcard SRS State ==================== */
  const [srsSearch, setSrsSearch] = useState('');
  const [reviewAllMode, setReviewAllMode] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewSessionCount, setReviewSessionCount] = useState(0);
  const [showAddCardForm, setShowAddCardForm] = useState(false);
  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');
  const [newMeaning, setNewMeaning] = useState('');
  const [newContext, setNewContext] = useState('');

  // Resolve Part 1 imageBlobId for mistakes (SPEC #5)
  useEffect(() => {
    let active = true;
    const urls: string[] = [];

    async function loadImages() {
      const map: Record<string, string> = {};
      for (const m of mistakes) {
        const blobId = m.groupContextSnapshot?.imageBlobId;
        if (blobId && !map[blobId]) {
          const rec = await getMediaBlob(blobId);
          if (rec?.blob) {
            const url = URL.createObjectURL(rec.blob);
            urls.push(url);
            map[blobId] = url;
          }
        }
      }
      if (active) setBlobImageUrls(map);
    }

    void loadImages();
    return () => {
      active = false;
      for (const u of urls) URL.revokeObjectURL(u);
    };
  }, [mistakes]);

  const examAudioMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const ex of exams) {
      if (ex.audioBlobId) map.set(ex.id, ex.audioBlobId);
    }
    return map;
  }, [exams]);

  const savedSourceSet = useMemo(
    () => new Set(flashcards.map((f) => f.sourcePhrase.toLowerCase())),
    [flashcards]
  );

  // Top 3 Error Tags analytics
  const topErrorTags = useMemo(() => {
    const counts = new Map<ErrorTagType, number>();
    for (const m of mistakes) {
      if (m.resolved) continue;
      const tag = m.errorTag ?? m.explanation?.errorTag;
      if (tag) {
        counts.set(tag, (counts.get(tag) ?? 0) + Math.max(1, m.wrongCount));
      }
    }
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);
  }, [mistakes]);

  const unresolvedMistakes = useMemo(
    () => mistakes.filter((m) => !m.resolved),
    [mistakes]
  );

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      if (statusFilter === 'unresolved' && m.resolved) return false;
      if (statusFilter === 'resolved' && !m.resolved) return false;
      if (partFilter !== 'all' && m.part !== partFilter) return false;
      const effectiveTag = m.errorTag ?? m.explanation?.errorTag;
      if (tagFilter !== 'all' && effectiveTag !== tagFilter) return false;
      return true;
    });
  }, [mistakes, statusFilter, partFilter, tagFilter]);

  const handleRetryWrongQuestions = async () => {
    const pool = filteredMistakes.length > 0 ? filteredMistakes : unresolvedMistakes;
    if (pool.length === 0) return;

    const selected = pool.slice(0, 30);
    const groups: QuestionGroup[] = selected.map((m, idx) => ({
      id: `retry_g_${m.id}_${idx}`,
      part: m.part,
      passageTitle: m.groupContextSnapshot?.passageTitle || `Ôn lại lỗi sai Part ${m.part}`,
      passages: m.groupContextSnapshot?.passages,
      audioScript: m.groupContextSnapshot?.audioScript,
      imageUrl: m.groupContextSnapshot?.imageUrl,
      imageBlobId: m.groupContextSnapshot?.imageBlobId,
      audioStartTime: m.groupContextSnapshot?.audioStartTime,
      audioEndTime: m.groupContextSnapshot?.audioEndTime,
      questions: [
        {
          ...m.questionSnapshot,
          number: idx + 1,
          explanation: m.explanation ?? m.questionSnapshot.explanation,
        },
      ],
    }));

    const parts = Array.from(new Set(groups.map((g) => g.part))).sort((a, b) => a - b);
    // Preserve audioBlobId if all mistakes share the same original exam with local MP3
    const examIds = new Set(selected.map((m) => m.examId));
    const sharedAudioBlobId =
      examIds.size === 1 ? examAudioMap.get(selected[0].examId) : undefined;

    const retryExam: ExamSet = {
      id: `retry_mistakes_${Date.now()}`,
      title: `Làm lại ${selected.length} câu từng sai (${new Date().toLocaleDateString('vi-VN')})`,
      description: 'Bộ đề ôn tập tổng hợp trực tiếp từ Sổ tay lỗi sai của bạn.',
      sourceType: 'offline',
      category: 'practice',
      createdAt: Date.now(),
      parts,
      durationMinutes: Math.max(5, Math.ceil(selected.length * 0.75)),
      audioBlobId: sharedAudioBlobId,
      groups,
    };

    await onStartCustomExam(retryExam);
  };

  const handleGenerateWeaknessRepair = async () => {
    if (!apiKey.trim()) {
      setAiError(
        'Bạn cần nhập Gemini API Key để AI sinh bài tập 15 câu xoáy sâu vào Top 3 dạng lỗi sai nhiều nhất.'
      );
      return;
    }

    const tagsToDrill =
      topErrorTags.length > 0
        ? topErrorTags
        : ([
            { tag: 'Word Form', count: 3 },
            { tag: 'Giới từ & Liên từ', count: 2 },
            { tag: 'Từ vựng & Collocation', count: 2 },
          ] as { tag: ErrorTagType; count: number }[]);

    setAiError(null);
    setAiBusyMsg('AI đang phân tích Top 3 lỗ hổng kiến thức và soạn bộ 15 câu vá lỗi...');
    try {
      const repairExam = await generateWeaknessRepairExam(apiKey, {
        topErrorTags: tagsToDrill,
        count: 15,
        onProgress: setAiBusyMsg,
      });
      await onStartCustomExam(repairExam);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi sinh đề vá điểm yếu.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  const handleExplainMistakeWithAI = async (m: MistakeRecord) => {
    if (!apiKey.trim()) {
      setAiError('Hãy nhập Gemini API Key để AI giải thích chi tiết câu sai này.');
      return;
    }
    setAiError(null);
    setExplainingId(m.id);
    try {
      const { explanation } = await explainQuestionWithAI(apiKey, {
        part: m.part,
        question: m.questionSnapshot,
        userWrongAnswer: m.userWrongAnswer,
        passageTitle: m.groupContextSnapshot?.passageTitle,
        passages: m.groupContextSnapshot?.passages,
        audioScript: m.groupContextSnapshot?.audioScript,
      });
      await onUpdateMistake({
        ...m,
        errorTag: explanation.errorTag,
        explanation,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi gọi AI giải thích.');
    } finally {
      setExplainingId(null);
    }
  };

  const handleSaveMistakeNote = async (m: MistakeRecord) => {
    const val = (noteDrafts[m.id] ?? m.personalNote ?? '').trim();
    await onUpdateMistake({ ...m, personalNote: val });
    setSavedNoteId(m.id);
    setTimeout(() => setSavedNoteId(null), 1500);
  };

  /* ==================== SRS Computed Queue & Handlers ==================== */
  const dueCards = useMemo(
    () => flashcards.filter((c) => c.nextReviewAt <= Date.now()),
    [flashcards]
  );

  const reviewQueue = reviewAllMode ? flashcards : dueCards;
  const activeCard = reviewQueue[0] ?? null;

  const handleRateCard = async (rating: SrsRating) => {
    if (!activeCard) return;
    const updated = computeNextReview(activeCard, rating);
    setIsFlipped(false);
    setReviewSessionCount((c) => c + 1);
    await onSaveFlashcard(updated);
  };

  const handleAddManualCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFront.trim() || !newBack.trim() || !newMeaning.trim()) return;
    const card = createNewFlashcard({
      sourcePhrase: newFront,
      targetPhrase: newBack,
      meaning: newMeaning,
      contextSentence: newContext || undefined,
    });
    await onSaveFlashcard(card);
    setNewFront('');
    setNewBack('');
    setNewMeaning('');
    setNewContext('');
    setShowAddCardForm(false);
  };

  const filteredCards = useMemo(() => {
    const q = srsSearch.trim().toLowerCase();
    if (!q) return flashcards;
    return flashcards.filter(
      (c) =>
        c.sourcePhrase.toLowerCase().includes(q) ||
        c.targetPhrase.toLowerCase().includes(q) ||
        c.meaning.toLowerCase().includes(q)
    );
  }, [flashcards, srsSearch]);

  const masteredCardsCount = useMemo(
    () => flashcards.filter((c) => c.intervalDays >= 14).length,
    [flashcards]
  );

  return (
    <div className="space-y-6 pb-10">
      {/* Top Hero & Sub-tab Switcher */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-3 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Review • Sổ tay lỗi sai &amp; Lặp lại ngắt quãng 1–3–7–14 ngày
            </span>
            <h1 className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
              Sổ tay Lỗi sai &amp; Flashcard Paraphrase SRS
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Bịt kín 100% lỗ hổng điểm số bằng việc làm lại câu sai, sinh đề AI vá Top 3 lỗi yếu nhất và ôn thẻ Paraphrase đúng nhịp quên.
            </p>
          </div>

          <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 self-start">
            <button
              type="button"
              onClick={() => setSubTab('mistakes')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                subTab === 'mistakes'
                  ? 'bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <BookOpenCheck className="h-4 w-4" />
              Sổ tay lỗi sai ({unresolvedMistakes.length})
            </button>
            <button
              type="button"
              onClick={() => setSubTab('srs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                subTab === 'srs'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Layers className="h-4 w-4" />
              Flashcard SRS ({dueCards.length} đến hạn)
            </button>
          </div>
        </div>
      </div>

      {/* Global AI Busy / Error Banners */}
      {aiBusyMsg && (
        <div className="flex items-center gap-3 rounded-2xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 p-4 text-xs sm:text-sm font-semibold text-indigo-800 dark:text-indigo-200">
          <Loader2 className="h-5 w-5 animate-spin shrink-0 text-indigo-600" />
          <span>{aiBusyMsg}</span>
        </div>
      )}
      {aiError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            {aiError}
          </span>
          <div className="flex items-center gap-2">
            {aiError.includes('API Key') && (
              <button
                type="button"
                onClick={onOpenApiKeyModal}
                className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
              >
                <KeyRound className="h-3.5 w-3.5" /> Nhập API Key
              </button>
            )}
            <button
              type="button"
              onClick={() => setAiError(null)}
              className="rounded-lg border border-rose-300 dark:border-rose-800 px-2.5 py-1.5 text-xs font-semibold"
            >
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB 1: MISTAKE NOTEBOOK ==================== */}
      {subTab === 'mistakes' && (
        <div className="space-y-5">
          {/* Top 3 Weaknesses + Smart Actions */}
          <div className="rounded-2xl border border-rose-200/80 dark:border-rose-900/50 bg-gradient-to-br from-rose-50/80 via-white to-indigo-50/60 dark:from-rose-950/25 dark:via-slate-900 dark:to-indigo-950/25 p-5 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                  Phân tích Top 3 dạng lỗi hay sai nhất của bạn
                </div>
                {topErrorTags.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {topErrorTags.map((t, i) => (
                      <span
                        key={t.tag}
                        className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-bold text-rose-700 dark:text-rose-300 shadow-sm"
                      >
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] text-white">
                          {i + 1}
                        </span>
                        {t.tag} ({t.count} lần)
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Chưa đủ dữ liệu Error Tag (hãy làm bài và bấm &ldquo;AI Giải thích&rdquo; để app tự thống kê Top 3 điểm yếu của bạn!).
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  disabled={unresolvedMistakes.length === 0 && filteredMistakes.length === 0}
                  onClick={() => void handleRetryWrongQuestions()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 px-4 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Làm lại các câu từng sai ({filteredMistakes.length || unresolvedMistakes.length})
                </button>

                <button
                  type="button"
                  disabled={Boolean(aiBusyMsg)}
                  onClick={() => void handleGenerateWeaknessRepair()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Sinh đề vá điểm yếu (15 câu)
                </button>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-sm text-xs">
            <span className="inline-flex items-center gap-1 font-bold text-slate-500">
              <Filter className="h-3.5 w-3.5" /> Lọc:
            </span>

            {/* Status filter */}
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'unresolved', label: `Chưa khắc phục (${unresolvedMistakes.length})` },
                  {
                    id: 'resolved',
                    label: `Đã khắc phục (${mistakes.length - unresolvedMistakes.length})`,
                  },
                  { id: 'all', label: `Tất cả (${mistakes.length})` },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStatusFilter(s.id)}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    statusFilter === s.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* Part filter */}
            <select
              value={partFilter}
              onChange={(e) =>
                setPartFilter(
                  e.target.value === 'all' ? 'all' : (Number(e.target.value) as ToeicPart)
                )
              }
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Tất cả Part (1–7)</option>
              {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                <option key={p} value={p}>
                  Part {p}
                </option>
              ))}
            </select>

            {/* Error Tag filter */}
            <select
              value={tagFilter}
              onChange={(e) =>
                setTagFilter(e.target.value as 'all' | ErrorTagType)
              }
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <option value="all">Tất cả Error Tag</option>
              {ALL_ERROR_TAGS.map((tag) => (
                <option key={tag} value={tag}>
                  {tag}
                </option>
              ))}
            </select>
          </div>

          {/* Mistake Cards List */}
          {filteredMistakes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                {mistakes.length === 0
                  ? 'Sổ tay lỗi sai đang trống!'
                  : 'Không có câu sai nào khớp bộ lọc hiện tại.'}
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Mọi câu bạn làm sai trong Phòng thi (kèm tranh Part 1, mốc audio, đoạn văn và ghi chú cá nhân) sẽ tự động được gom về đây để bạn luyện vá lỗi mỗi Thứ Sáu.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredMistakes.map((m) => {
                const q = m.questionSnapshot;
                const ctx = m.groupContextSnapshot;
                const exp = m.explanation ?? q.explanation;
                const optionKeys: AnswerOption[] =
                  q.options.D !== undefined ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];
                const imgSrc =
                  (ctx?.imageBlobId && blobImageUrls[ctx.imageBlobId]) || ctx?.imageUrl;
                const audioBlobId = examAudioMap.get(m.examId);
                const isDictOpen = dictationOpenId === m.id;

                return (
                  <div
                    key={m.id}
                    className={`rounded-2xl border bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4 ${
                      m.resolved
                        ? 'border-emerald-200 dark:border-emerald-900/60 opacity-90'
                        : 'border-rose-200 dark:border-rose-900/60'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-rose-100 dark:bg-rose-950/70 px-2.5 py-1 text-xs font-extrabold text-rose-700 dark:text-rose-300">
                          Part {m.part} • Câu #{q.number}
                        </span>
                        {(m.errorTag ?? exp?.errorTag) && (
                          <span className="rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                            {m.errorTag ?? exp?.errorTag}
                          </span>
                        )}
                        <span className="rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          Sai {m.wrongCount} lần • Chọn ({m.userWrongAnswer}) → Đúng ({q.correctAnswer})
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void onUpdateMistake({ ...m, resolved: !m.resolved })
                        }
                        className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                          m.resolved
                            ? 'bg-emerald-600 text-white'
                            : 'border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {m.resolved ? 'Đã khắc phục ✓' : 'Đánh dấu đã khắc phục'}
                      </button>
                    </div>

                    {/* Context: Image (Part 1) */}
                    {imgSrc && (
                      <img
                        src={imgSrc}
                        alt={`Part 1 Mistake #${q.number}`}
                        className="max-h-52 rounded-xl border border-slate-200 dark:border-slate-800 object-contain"
                      />
                    )}

                    {/* Context: Local MP3 Audio Replay with preserved audioStartTime / audioEndTime */}
                    {audioBlobId && m.part <= 4 && (
                      <LocalAudioPlayer
                        audioBlobId={audioBlobId}
                        group={{
                          id: m.id,
                          part: m.part,
                          audioStartTime: ctx?.audioStartTime,
                          audioEndTime: ctx?.audioEndTime,
                          questions: [q],
                        }}
                        compact
                      />
                    )}

                    {/* Context: Audio Script + Dictation Mode */}
                    {ctx?.audioScript && ctx.audioScript.length > 0 && (
                      <div className="space-y-2">
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-slate-500">
                              Audio Script (Bấm để nghe lại):
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDictationOpenId(isDictOpen ? null : m.id)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-violet-100 dark:bg-violet-950/60 px-2.5 py-1 text-[11px] font-bold text-violet-700 dark:text-violet-300"
                            >
                              <Headphones className="h-3 w-3" />
                              {isDictOpen ? 'Đóng Dictation' : 'Nghe chép chính tả'}
                            </button>
                          </div>
                          {ctx.audioScript.map((line) => (
                            <button
                              key={line.id}
                              type="button"
                              onClick={() =>
                                speakSingleText(line.text, {
                                  accent: line.accent,
                                  gender: line.gender,
                                })
                              }
                              className="flex w-full items-start gap-2 rounded-lg px-2 py-1 text-left hover:bg-slate-200/70 dark:hover:bg-slate-700/70"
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
                            lines={ctx.audioScript}
                            onClose={() => setDictationOpenId(null)}
                          />
                        )}
                      </div>
                    )}

                    {/* Context: Passages (Part 6 & 7) */}
                    {ctx?.passages && ctx.passages.length > 0 && (
                      <details className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 px-4 py-2.5">
                        <summary className="cursor-pointer text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          Xem lại đoạn văn ({ctx.passages.map((p) => p.label).join(' + ')})
                        </summary>
                        <div className="mt-3 space-y-3">
                          {ctx.passages.map((p, idx) => (
                            <HighlightableMarkdown
                              key={idx}
                              content={p.content}
                              groupId={m.id}
                              passageIndex={idx}
                              highlights={[]}
                              onAddHighlights={() => {}}
                              onRemoveHighlight={() => {}}
                              onClearPassageHighlights={() => {}}
                              readOnly
                            />
                          ))}
                        </div>
                      </details>
                    )}

                    {/* Question & Options */}
                    <div className="text-sm font-semibold text-slate-900 dark:text-white whitespace-pre-line">
                      {q.text}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {optionKeys.map((opt) => {
                        const isRight = opt === q.correctAnswer;
                        const isWrong = opt === m.userWrongAnswer && !isRight;
                        return (
                          <div
                            key={opt}
                            className={`rounded-xl border px-3 py-2 ${
                              isRight
                                ? 'border-emerald-500 bg-emerald-50/80 dark:bg-emerald-950/40 font-semibold text-emerald-900 dark:text-emerald-100'
                                : isWrong
                                  ? 'border-rose-500 bg-rose-50/80 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100'
                                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            <span className="font-bold mr-1.5">({opt})</span>
                            {q.options[opt]}
                          </div>
                        );
                      })}
                    </div>

                    {/* Explanation or On-Demand AI Button */}
                    {exp ? (
                      <div className="rounded-xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/20 p-3.5 space-y-1.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        <p>
                          <b className="text-slate-900 dark:text-white">Phân tích bẫy: </b>
                          {exp.trapAnalysis}
                        </p>
                        <p>
                          <b className="text-indigo-700 dark:text-indigo-300">
                            Công thức / Mẹo 10s:{' '}
                          </b>
                          {exp.formulaAndTips}
                        </p>
                        <p>
                          <b className="text-slate-900 dark:text-white">Dịch nghĩa: </b>
                          {exp.translation}
                        </p>
                        {exp.paraphrases.length > 0 && (
                          <div className="pt-1.5 border-t border-indigo-200/60 dark:border-indigo-900/60 space-y-1">
                            {exp.paraphrases.map((pp, idx) => {
                              const saved = savedSourceSet.has(pp.source.toLowerCase());
                              return (
                                <div
                                  key={idx}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white dark:bg-slate-900 px-2.5 py-1"
                                >
                                  <span>
                                    <b>{pp.source}</b> ≈{' '}
                                    <b className="text-indigo-600 dark:text-indigo-400">
                                      {pp.target}
                                    </b>{' '}
                                    ({pp.meaning})
                                  </span>
                                  <button
                                    type="button"
                                    disabled={saved}
                                    onClick={() =>
                                      void onSaveParaphraseToSrs({
                                        sourcePhrase: pp.source,
                                        targetPhrase: pp.target,
                                        meaning: pp.meaning,
                                        contextSentence: q.text,
                                      })
                                    }
                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                      saved
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                                        : 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200'
                                    }`}
                                  >
                                    {saved ? 'Đã lưu SRS ✓' : '+ Lưu SRS'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={explainingId === m.id}
                        onClick={() => void handleExplainMistakeWithAI(m)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {explainingId === m.id ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang phân tích...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" /> AI Giải thích &amp; Gắn Error Tag
                          </>
                        )}
                      </button>
                    )}

                    {/* Personal Note */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <StickyNote className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-amber-500" />
                        <input
                          type="text"
                          value={noteDrafts[m.id] ?? m.personalNote ?? ''}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({ ...prev, [m.id]: e.target.value }))
                          }
                          placeholder="Ghi chú cá nhân để không sai lại..."
                          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSaveMistakeNote(m)}
                        className="rounded-xl bg-slate-900 dark:bg-slate-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-800 shrink-0"
                      >
                        {savedNoteId === m.id ? 'Đã lưu ✓' : 'Lưu ghi chú'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== SUB-TAB 2: FLASHCARD PARAPHRASE SRS (1 -> 3 -> 7 -> 14 DAYS) ==================== */}
      {subTab === 'srs' && (
        <div className="space-y-6">
          {/* SRS Stats Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30 p-4">
              <div className="text-xs font-bold text-rose-700 dark:text-rose-300">
                Cần ôn hôm nay
              </div>
              <div className="mt-1 text-3xl font-black text-rose-600 dark:text-rose-400">
                {dueCards.length}
              </div>
            </div>
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/70 dark:bg-indigo-950/30 p-4">
              <div className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                Tổng Flashcard SRS
              </div>
              <div className="mt-1 text-3xl font-black text-indigo-600 dark:text-indigo-400">
                {flashcards.length}
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 p-4">
              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Đã chạm mốc 14 ngày (Thuộc sâu)
              </div>
              <div className="mt-1 text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {masteredCardsCount}
              </div>
            </div>
          </div>

          {/* Interactive SRS Flip Card Deck */}
          <div className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-800/70 bg-white dark:bg-slate-900 p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Phòng ôn Flashcard SRS (Chu kỳ 1 → 3 → 7 → 14 ngày)
                {reviewSessionCount > 0 && ` • Đã ôn ${reviewSessionCount} thẻ phiên này`}
              </div>
              <div className="flex items-center gap-2">
                {flashcards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setReviewAllMode((v) => !v);
                      setIsFlipped(false);
                    }}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  >
                    {reviewAllMode ? 'Chỉ ôn thẻ đến hạn' : 'Ôn tự do toàn bộ thẻ'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowAddCardForm((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm thẻ mới
                </button>
              </div>
            </div>

            {/* Manual Add Card Form */}
            {showAddCardForm && (
              <form
                onSubmit={(e) => void handleAddManualCard(e)}
                className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={newFront}
                    onChange={(e) => setNewFront(e.target.value)}
                    placeholder="Mặt trước (VD: postpone / reschedule)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={newBack}
                    onChange={(e) => setNewBack(e.target.value)}
                    placeholder="Từ Paraphrase tương đương (VD: put off / delay)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={newMeaning}
                    onChange={(e) => setNewMeaning(e.target.value)}
                    placeholder="Nghĩa tiếng Việt (VD: hoãn lại)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={newContext}
                    onChange={(e) => setNewContext(e.target.value)}
                    placeholder="Câu ngữ cảnh (tùy chọn)"
                    className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddCardForm(false)}
                    className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white"
                  >
                    Lưu Flashcard
                  </button>
                </div>
              </form>
            )}

            {/* Active Card Stage */}
            {activeCard ? (
              <div className="mx-auto max-w-xl space-y-4 py-2">
                <div
                  onClick={() => setIsFlipped((f) => !f)}
                  className="min-h-[220px] cursor-pointer rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-gradient-to-br from-slate-50 to-indigo-50/40 dark:from-slate-800/70 dark:to-indigo-950/30 p-6 flex flex-col items-center justify-center text-center shadow-inner transition-all hover:border-indigo-400"
                >
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-3">
                    <span>{isFlipped ? 'MẶT SAU (PARAPHRASE & NGHĨA)' : 'MẶT TRƯỚC (TỪ TRONG ĐỀ)'}</span>
                    <span>•</span>
                    <span>Mốc hiện tại: {activeCard.intervalDays}d</span>
                  </div>

                  {!isFlipped ? (
                    <div className="space-y-3">
                      <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                        {activeCard.sourcePhrase}
                      </div>
                      {activeCard.contextSentence && (
                        <p className="text-xs italic text-slate-500 dark:text-slate-400 max-w-md">
                          &ldquo;{activeCard.contextSentence}&rdquo;
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakSingleText(activeCard.sourcePhrase);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950/70 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> Nghe phát âm
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-xs font-semibold text-slate-500">
                        {activeCard.sourcePhrase} ≈
                      </div>
                      <div className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400">
                        {activeCard.targetPhrase}
                      </div>
                      <div className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                        {activeCard.meaning}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakSingleText(`${activeCard.sourcePhrase}. ${activeCard.targetPhrase}`);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 dark:bg-sky-950/70 px-3 py-1 text-xs font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-200"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> Nghe cả cặp Paraphrase
                      </button>
                    </div>
                  )}
                </div>

                {!isFlipped ? (
                  <button
                    type="button"
                    onClick={() => setIsFlipped(true)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-3 text-xs font-extrabold text-white shadow-sm"
                  >
                    <Eye className="h-4 w-4" />
                    Lật xem đáp án &amp; nghĩa tiếng Việt
                  </button>
                ) : (
                  <div className="grid grid-cols-3 gap-2.5">
                    <button
                      type="button"
                      onClick={() => void handleRateCard('forgot')}
                      className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 py-3 px-2 text-center hover:bg-rose-100 transition-colors"
                    >
                      <div className="text-xs font-extrabold text-rose-700 dark:text-rose-300 flex items-center justify-center gap-1">
                        <XCircle className="h-3.5 w-3.5" /> Quên
                      </div>
                      <div className="text-[10px] text-rose-600/80 dark:text-rose-400 mt-0.5">
                        Ôn lại sau 1 ngày
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleRateCard('hard')}
                      className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 py-3 px-2 text-center hover:bg-amber-100 transition-colors"
                    >
                      <div className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
                        Nhớ mang máng
                      </div>
                      <div className="text-[10px] text-amber-700/80 dark:text-amber-400 mt-0.5">
                        Giữ mốc ({Math.max(1, activeCard.intervalDays)} ngày)
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleRateCard('easy')}
                      className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 py-3 px-2 text-center hover:bg-emerald-100 transition-colors"
                    >
                      <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1">
                        <Check className="h-3.5 w-3.5" /> Đã thuộc
                      </div>
                      <div className="text-[10px] text-emerald-700/80 dark:text-emerald-400 mt-0.5">
                        Lên mốc{' '}
                        {[1, 3, 7, 14].find((s) => s > activeCard.intervalDays) ?? 14} ngày
                      </div>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                <div className="text-base font-extrabold text-slate-900 dark:text-white">
                  {flashcards.length === 0
                    ? 'Bạn chưa lưu Flashcard Paraphrase nào!'
                    : 'Bạn đã quét sạch tất cả thẻ đến hạn hôm nay! 🎉'}
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  {flashcards.length === 0
                    ? `Hãy qua mục Cẩm nang 800+ (${ETS_PARAPHRASES.length} cặp Paraphrase ETS) hoặc kho ${CORE_VOCABULARY.length} từ vựng bấm "Lưu SRS" để nạp thẻ học hằng ngày.`
                    : 'Các thẻ còn lại đang chờ tới chu kỳ 1–3–7–14 ngày. Bạn có thể bấm "Ôn tự do toàn bộ thẻ" hoặc bổ sung thêm thẻ mới.'}
                </p>
                {flashcards.length === 0 && (
                  <button
                    type="button"
                    onClick={onGoToTactics}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Mở {ETS_PARAPHRASES.length} cặp Paraphrase trong Cẩm nang 800+
                  </button>
                )}
              </div>
            )}
          </div>

          {/* All Saved Flashcards Management */}
          {flashcards.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Kho thẻ Flashcard của bạn ({flashcards.length})
                </h2>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={srsSearch}
                    onChange={(e) => setSrsSearch(e.target.value)}
                    placeholder="Tìm từ / nghĩa..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                {filteredCards.map((c) => {
                  const badge = formatNextReviewBadge(c.nextReviewAt);
                  return (
                    <div
                      key={c.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3 text-xs"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {c.sourcePhrase} ≈{' '}
                          <span className="text-indigo-600 dark:text-indigo-400">
                            {c.targetPhrase}
                          </span>
                        </div>
                        <div className="text-emerald-700 dark:text-emerald-400 font-medium">
                          {c.meaning}
                        </div>
                        <div className="flex items-center gap-2 text-[10px]">
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold ${
                              badge.isDue
                                ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                                : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-slate-400">
                            Mốc {c.intervalDays}d • Ôn {c.reviewCount} lần
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => speakSingleText(c.sourcePhrase)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-600"
                          title="Nghe phát âm"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteFlashcard(c.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Xóa thẻ"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
