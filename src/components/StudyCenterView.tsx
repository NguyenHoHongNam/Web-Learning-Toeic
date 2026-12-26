import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  Ear,
  Eye,
  EyeOff,
  GraduationCap,
  Headphones,
  KeyRound,
  Lightbulb,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { CoreVocabItem, ExamSet, Flashcard, GrammarLesson } from '../types/toeic';
import {
  CORE_VOCABULARY,
  GRAMMAR_LESSONS,
  HOMOPHONE_PAIRS,
  PART1_KEY_PHRASES,
  PART2_INDIRECT_PATTERNS,
} from '../data/studyCurriculum';
import {
  generateCustomGrammarLesson,
  generateGrammarDrillExam,
  generateTopicVocabPack,
} from '../services/geminiService';
import { playAudioScript, speakSingleText } from '../utils/ttsEngine';

interface StudyCenterViewProps {
  apiKey: string;
  onOpenApiKeyModal: () => void;
  completedLessonIds: string[];
  onToggleLessonCompleted: (lessonId: string) => void;
  customLessons: GrammarLesson[];
  onAddCustomLesson: (lesson: GrammarLesson) => Promise<void>;
  onDeleteCustomLesson: (id: string) => Promise<void>;
  customVocab: CoreVocabItem[];
  onAddCustomVocabBatch: (items: CoreVocabItem[]) => Promise<void>;
  onDeleteCustomVocab: (id: string) => Promise<void>;
  savedFlashcards: Flashcard[];
  onSaveToSrs: (entry: {
    sourcePhrase: string;
    targetPhrase: string;
    meaning: string;
    contextSentence?: string;
  }) => Promise<void>;
  onStartGeneratedDrill: (exam: ExamSet) => Promise<void>;
  onGoToExams: () => void;
}

type StudyPillar = 'grammar' | 'vocab' | 'listening';

interface VocabQuizItem {
  target: CoreVocabItem;
  choices: string[];
  correctIdx: number;
}

export const StudyCenterView: React.FC<StudyCenterViewProps> = ({
  apiKey,
  onOpenApiKeyModal,
  completedLessonIds,
  onToggleLessonCompleted,
  customLessons,
  onAddCustomLesson,
  onDeleteCustomLesson,
  customVocab,
  onAddCustomVocabBatch,
  onDeleteCustomVocab,
  savedFlashcards,
  onSaveToSrs,
  onStartGeneratedDrill,
  onGoToExams,
}) => {
  const [pillar, setPillar] = useState<StudyPillar>('grammar');
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [quickAnswers, setQuickAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});

  // AI Tutor states (Grammar + Vocab)
  const [aiBusyMsg, setAiBusyMsg] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [newLessonTopic, setNewLessonTopic] = useState('');
  const [showNewLessonBox, setShowNewLessonBox] = useState(false);

  // Vocab states
  const [vocabSearch, setVocabSearch] = useState('');
  const [vocabTopic, setVocabTopic] = useState<string>('Tất cả');
  const [hideMeaningMode, setHideMeaningMode] = useState(false);
  const [revealedVocabIds, setRevealedVocabIds] = useState<Record<string, boolean>>({});
  const [newVocabTopic, setNewVocabTopic] = useState('');
  const [showAiVocabBox, setShowAiVocabBox] = useState(false);
  const [showCsvImportBox, setShowCsvImportBox] = useState(false);
  const [csvImportTopic, setCsvImportTopic] = useState('Custom Import');
  const [csvRawText, setCsvRawText] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);

  // Active Vocab Quiz (10 questions in-place!)
  const [vocabQuiz, setVocabQuiz] = useState<VocabQuizItem[] | null>(null);
  const [vocabQuizIdx, setVocabQuizIdx] = useState(0);
  const [vocabQuizAnswers, setVocabQuizAnswers] = useState<Record<number, number>>({});

  // Listening warm-up filter
  const [part1Filter, setPart1Filter] = useState<'all' | 'action' | 'state'>('all');

  const allLessons = useMemo(
    () => [
      ...GRAMMAR_LESSONS,
      ...customLessons.map((l, idx) => ({ ...l, order: GRAMMAR_LESSONS.length + idx + 1 })),
    ],
    [customLessons]
  );

  const allVocab = useMemo(
    () => [...customVocab, ...CORE_VOCABULARY],
    [customVocab]
  );

  const allVocabTopics = useMemo(() => {
    const set = new Set<string>(['Tất cả']);
    for (const v of allVocab) set.add(v.topic);
    return Array.from(set);
  }, [allVocab]);

  const savedSourceSet = useMemo(
    () => new Set(savedFlashcards.map((f) => f.sourcePhrase.toLowerCase())),
    [savedFlashcards]
  );

  const activeLesson = allLessons[activeLessonIdx] ?? allLessons[0];
  const completedCount = completedLessonIds.filter((id) =>
    allLessons.some((l) => l.id === id)
  ).length;
  const progressPct =
    allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

  const filteredVocab = useMemo(() => {
    const q = vocabSearch.trim().toLowerCase();
    return allVocab.filter((item) => {
      if (vocabTopic !== 'Tất cả' && item.topic !== vocabTopic) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.collocation.toLowerCase().includes(q)
      );
    });
  }, [allVocab, vocabSearch, vocabTopic]);

  const filteredPart1Phrases = useMemo(() => {
    return PART1_KEY_PHRASES.filter((p) => {
      if (part1Filter === 'action') return p.type === 'Hành động (Có người)';
      if (part1Filter === 'state') return p.type === 'Trạng thái tĩnh (Vật/Cảnh)';
      return true;
    });
  }, [part1Filter]);

  const handleSaveVocabCard = async (item: CoreVocabItem) => {
    await onSaveToSrs({
      sourcePhrase: `${item.word} (${item.pos})`,
      targetPhrase: item.collocation || item.word,
      meaning: item.meaning,
      contextSentence: item.example,
    });
  };

  /* ==================== AI Tutor Handlers ==================== */

  const handleGenerateDrillForLesson = async (lesson: GrammarLesson) => {
    if (!apiKey.trim()) {
      setAiError('Hãy nhập Google Gemini API Key để AI sinh bộ 15 câu bài tập thực hành chuyên sâu cho bài này.');
      return;
    }
    setAiError(null);
    setAiBusyMsg(`AI Gia sư đang soạn 15 câu bài tập chuẩn 800+ cho bài "${lesson.title}"...`);
    try {
      const drillExam = await generateGrammarDrillExam(apiKey, {
        lessonTitle: lesson.title,
        lessonSummary: lesson.summary,
        count: 15,
        level: '800+',
        onProgress: setAiBusyMsg,
      });
      await onStartGeneratedDrill(drillExam);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi sinh bài tập bằng AI.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  const handleGenerateCustomLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLessonTopic.trim()) return;
    if (!apiKey.trim()) {
      setAiError('Hãy nhập Google Gemini API Key trước khi tạo bài giảng mới bằng AI.');
      return;
    }
    setAiError(null);
    setAiBusyMsg(`AI Gia sư đang biên soạn chuyên đề "${newLessonTopic}"...`);
    try {
      const created = await generateCustomGrammarLesson(apiKey, {
        topicName: newLessonTopic.trim(),
        nextOrder: allLessons.length + 1,
        onProgress: setAiBusyMsg,
      });
      await onAddCustomLesson(created);
      setActiveLessonIdx(allLessons.length);
      setNewLessonTopic('');
      setShowNewLessonBox(false);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi tạo bài giảng mới.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  const handleGenerateVocabPack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVocabTopic.trim()) return;
    if (!apiKey.trim()) {
      setAiError('Hãy nhập Google Gemini API Key để AI sinh thêm 20 từ vựng mới.');
      return;
    }
    setAiError(null);
    setAiBusyMsg(`AI Gia sư đang tạo 20 từ vựng TOEIC 800+ chủ đề "${newVocabTopic}"...`);
    try {
      const pack = await generateTopicVocabPack(apiKey, {
        topic: newVocabTopic.trim(),
        level: '800+',
        count: 20,
        existingWords: allVocab.map((v) => v.word),
        onProgress: setAiBusyMsg,
      });
      if (pack.length > 0) {
        await onAddCustomVocabBatch(pack);
        setVocabTopic(newVocabTopic.trim());
        setNewVocabTopic('');
        setShowAiVocabBox(false);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi sinh bộ từ vựng.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  /* ==================== Bulk CSV / Quizlet / Excel Import ==================== */

  const handleCsvImport = async () => {
    const lines = csvRawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: CoreVocabItem[] = [];
    const now = Date.now();

    for (let i = 0; i < lines.length; i++) {
      // Support Tab (Excel/Quizlet), Pipe (|), or Comma (,)
      const sep = lines[i].includes('\t')
        ? '\t'
        : lines[i].includes('|')
          ? '|'
          : ',';
      const cols = lines[i].split(sep).map((c) => c.trim());
      if (cols.length < 2 || !cols[0] || !cols[1]) continue;

      parsed.push({
        id: `imp_v_${now}_${i}_${Math.random().toString(36).slice(2, 5)}`,
        word: cols[0],
        meaning: cols[1],
        collocation: cols[2] || cols[0],
        example: cols[3] || `Business context example with "${cols[0]}".`,
        ipa: cols[4] || '',
        pos: 'vocab',
        topic: csvImportTopic.trim() || 'Custom Import',
        isCustom: true,
        createdAt: now,
      });
    }

    if (parsed.length === 0) {
      setImportNotice(
        'Không đọc được dòng nào hợp lệ. Hãy nhập mỗi dòng theo mẫu: từ tiếng Anh | nghĩa tiếng Việt (hoặc copy 2 cột từ Excel/Quizlet).'
      );
      return;
    }

    await onAddCustomVocabBatch(parsed);
    setVocabTopic(csvImportTopic.trim() || 'Custom Import');
    setCsvRawText('');
    setImportNotice(`Đã nạp thành công ${parsed.length} từ vựng vào IndexedDB!`);
    setTimeout(() => {
      setImportNotice(null);
      setShowCsvImportBox(false);
    }, 1500);
  };

  /* ==================== Active Vocab Quiz (10 random words) ==================== */

  const startVocabQuiz = () => {
    const pool = filteredVocab.length >= 4 ? filteredVocab : allVocab;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, Math.min(10, shuffled.length));

    const items: VocabQuizItem[] = chosen.map((target) => {
      const distractors = allVocab
        .filter((v) => v.id !== target.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map((d) => d.meaning);
      const allChoices = [...distractors, target.meaning].sort(
        () => Math.random() - 0.5
      );
      return {
        target,
        choices: allChoices,
        correctIdx: allChoices.indexOf(target.meaning),
      };
    });

    setVocabQuiz(items);
    setVocabQuizIdx(0);
    setVocabQuizAnswers({});
  };

  const playPart2Pair = (question: string, answer: string) => {
    playAudioScript(
      [
        { id: 'q', speaker: 'Question', gender: 'female', accent: 'US', text: question },
        { id: 'a', speaker: 'Response', gender: 'male', accent: 'UK', text: answer },
      ],
      0,
      0.95,
      {}
    );
  };

  const playHomophonePair = (wordA: string, wordB: string) => {
    playAudioScript(
      [
        { id: 'a', speaker: 'Word A', gender: 'female', accent: 'US', text: wordA },
        { id: 'b', speaker: 'Word B', gender: 'female', accent: 'US', text: wordB },
      ],
      0,
      0.85,
      {}
    );
  };

  const levelBadgeClass = (level: GrammarLesson['level']) => {
    if (level === 'Ăn điểm 800+') {
      return 'bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300';
    }
    if (level === 'Tăng tốc (650–750)') {
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
    }
    return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Hero Banner with Learning Progress */}
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-6 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Học kiến thức + AI Gia sư sinh bài tập &amp; từ vựng không giới hạn
            </span>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-black tracking-tight">
              Trung tâm Tự học TOEIC 800+
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Học chắc <b>{allLessons.length} chuyên đề ngữ pháp</b> + bấm 1 nút để <b>AI sinh bộ 15 câu luyện chuyên sâu từng bài</b>, học <b>{allVocab.length}+ từ vựng cốt lõi</b> (kèm Quiz kiểm tra, AI mở rộng chủ đề, Import CSV/Quizlet) và khởi động Listening.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 min-w-[240px]">
            <div className="rounded-xl bg-white/10 backdrop-blur-sm p-3.5 border border-white/10">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-indigo-200 font-medium">Tiến độ Ngữ pháp</span>
                <span className="font-bold text-white">
                  {completedCount}/{allLessons.length} bài ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToExams}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors"
            >
              <GraduationCap className="h-4 w-4" />
              Vào Phòng thi &amp; Tạo đề AI
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Global AI Busy / Error feedback */}
      {aiBusyMsg && (
        <div className="flex items-center gap-3 rounded-2xl border border-indigo-300 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 p-4 text-xs sm:text-sm font-semibold text-indigo-800 dark:text-indigo-200">
          <Loader2 className="h-5 w-5 animate-spin shrink-0 text-indigo-600 dark:text-indigo-400" />
          <span>{aiBusyMsg}</span>
        </div>
      )}

      {aiError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-4 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <span>{aiError}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenApiKeyModal}
              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
            >
              <KeyRound className="h-3.5 w-3.5" /> Cài đặt API Key
            </button>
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

      {/* 3 Study Pillars Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setPillar('grammar')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
            pillar === 'grammar'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          1. Ngữ pháp 800+ ({allLessons.length} bài)
        </button>

        <button
          type="button"
          onClick={() => setPillar('vocab')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
            pillar === 'vocab'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          2. Từ vựng &amp; Quiz ({allVocab.length} từ)
        </button>

        <button
          type="button"
          onClick={() => setPillar('listening')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
            pillar === 'listening'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Headphones className="h-4 w-4" />
          3. Khởi động Listening
        </button>
      </div>

      {/* ==================== PILLAR 1: GRAMMAR LESSONS + AI DRILL GENERATOR ==================== */}
      {pillar === 'grammar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Lesson List */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm space-y-2">
            <div className="flex items-center justify-between px-2 py-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chuyên đề ({allLessons.length})
              </span>
              <button
                type="button"
                onClick={() => setShowNewLessonBox((s) => !s)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
              >
                <Plus className="h-3 w-3" /> AI Tạo bài mới
              </button>
            </div>

            {showNewLessonBox && (
              <form
                onSubmit={(e) => void handleGenerateCustomLesson(e)}
                className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 p-3 space-y-2"
              >
                <div className="text-[11px] font-bold text-indigo-800 dark:text-indigo-200">
                  Nhập chủ điểm muốn AI biên soạn bài giảng:
                </div>
                <input
                  type="text"
                  value={newLessonTopic}
                  onChange={(e) => setNewLessonTopic(e.target.value)}
                  placeholder="VD: Mệnh đề danh ngữ (that/what/whether)..."
                  className="w-full rounded-lg border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={Boolean(aiBusyMsg) || !newLessonTopic.trim()}
                  className="w-full rounded-lg bg-indigo-600 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Tạo bài giảng bằng Gemini AI
                </button>
              </form>
            )}

            <div className="space-y-1 max-h-[560px] overflow-y-auto pr-1">
              {allLessons.map((lesson, idx) => {
                const done = completedLessonIds.includes(lesson.id);
                const isSelected = idx === activeLessonIdx;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setActiveLessonIdx(idx)}
                    className={`w-full flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-900 dark:text-indigo-100 ring-1 ring-indigo-500/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        done
                          ? 'bg-emerald-500 text-white'
                          : isSelected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {done ? <Check className="h-3 w-3" /> : lesson.order}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold leading-snug line-clamp-2">
                        {lesson.title}
                      </div>
                      <div className="mt-1 flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>{lesson.isCustom ? 'AI Custom' : lesson.level}</span>
                        <span>•</span>
                        <span>~{lesson.estimatedMinutes} phút</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Active Lesson Content */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-6">
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-indigo-100 dark:bg-indigo-950 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    Bài {activeLesson.order} / {allLessons.length}
                  </span>
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${levelBadgeClass(
                      activeLesson.level
                    )}`}
                  >
                    {activeLesson.level}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                    <Clock className="h-3 w-3" /> {activeLesson.frequency}
                  </span>
                </div>

                {activeLesson.isCustom && (
                  <button
                    type="button"
                    onClick={() => {
                      void onDeleteCustomLesson(activeLesson.id);
                      setActiveLessonIdx(0);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Xóa bài AI này
                  </button>
                )}
              </div>

              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                {activeLesson.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeLesson.summary}
              </p>

              {/* Big CTA: AI Generate 15-Question Targeted Drill for THIS lesson! */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={Boolean(aiBusyMsg)}
                  onClick={() => void handleGenerateDrillForLesson(activeLesson)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 transition-all"
                >
                  <Dumbbell className="h-4 w-4" />
                  AI Sinh bộ 15 câu bài tập thực hành chuyên đề này → Luyện ngay
                </button>
              </div>
            </div>

            {/* Key Formulas */}
            <div className="space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                <Lightbulb className="h-4 w-4" />
                Công thức cốt lõi &amp; Ví dụ chuẩn ETS
              </h3>
              <div className="space-y-3">
                {activeLesson.keyFormulas.map((kf, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-1.5"
                  >
                    <div className="font-bold text-sm text-slate-900 dark:text-white">
                      {kf.formula}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {kf.note}
                    </p>
                    <div className="pt-1 flex items-center justify-between gap-2">
                      <p className="font-mono text-xs text-indigo-700 dark:text-indigo-300">
                        VD: {kf.example}
                      </p>
                      <button
                        type="button"
                        onClick={() => speakSingleText(kf.example.replace(/\[|\]/g, ''))}
                        className="rounded-lg p-1 text-slate-400 hover:bg-indigo-100 hover:text-indigo-600 dark:hover:bg-indigo-950 shrink-0"
                        title="Nghe phát âm câu ví dụ"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ETS Traps */}
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/25 p-4 space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                <AlertTriangle className="h-4 w-4" />
                Bẫy kinh điển ETS hay gài ở chuyên đề này
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100 list-disc pl-5">
                {activeLesson.etsTraps.map((trap, i) => (
                  <li key={i} className="leading-relaxed">
                    {trap}
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Check Mini Quiz */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Kiểm tra hiểu bài ngay (Quick Check)
              </h3>
              <div className="space-y-4">
                {activeLesson.quickCheck.map((qc, qIdx) => {
                  const chosen = quickAnswers[qc.id];
                  const isCorrect = chosen === qc.correct;
                  return (
                    <div
                      key={qc.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        Câu {qIdx + 1}: {qc.sentence}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                          const selected = chosen === opt;
                          const rightOpt = opt === qc.correct;
                          let style =
                            'border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-800 dark:text-slate-200';
                          if (chosen) {
                            if (rightOpt) {
                              style =
                                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 font-bold';
                            } else if (selected) {
                              style =
                                'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 font-bold';
                            } else {
                              style = 'border-slate-200 dark:border-slate-800 opacity-60';
                            }
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                setQuickAnswers((prev) => ({ ...prev, [qc.id]: opt }))
                              }
                              className={`rounded-xl border px-3 py-2 text-left text-xs transition-all ${style}`}
                            >
                              <span className="font-bold mr-1">({opt})</span>
                              {qc.options[opt]}
                            </button>
                          );
                        })}
                      </div>

                      {chosen && (
                        <div
                          className={`flex items-start gap-2 rounded-lg p-3 text-xs leading-relaxed ${
                            isCorrect
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                          }`}
                        >
                          {isCorrect ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                          ) : (
                            <XCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                          )}
                          <span>
                            <b>
                              {isCorrect ? 'Chính xác!' : `Đáp án đúng là (${qc.correct}).`}
                            </b>{' '}
                            {qc.explanation}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onToggleLessonCompleted(activeLesson.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                  completedLessonIds.includes(activeLesson.id)
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {completedLessonIds.includes(activeLesson.id)
                  ? 'Đã hoàn thành chuyên đề này ✓'
                  : 'Đánh dấu đã học xong bài này'}
              </button>

              {activeLessonIdx < allLessons.length - 1 && (
                <button
                  type="button"
                  onClick={() => setActiveLessonIdx((i) => i + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  Chuyên đề tiếp theo
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== PILLAR 2: VOCABULARY + AI PACKS + CSV IMPORT + ACTIVE QUIZ ==================== */}
      {pillar === 'vocab' && (
        <div className="space-y-4">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={startVocabQuiz}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <Dumbbell className="h-4 w-4" />
              Làm bài Quiz 10 từ ngay
            </button>

            <button
              type="button"
              onClick={() => {
                setShowAiVocabBox((s) => !s);
                setShowCsvImportBox(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              <Sparkles className="h-4 w-4" />
              AI Tạo thêm 20 từ theo chủ đề mới
            </button>

            <button
              type="button"
              onClick={() => {
                setShowCsvImportBox((s) => !s);
                setShowAiVocabBox(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Upload className="h-4 w-4" />
              Import danh sách từ (CSV / Excel / Quizlet)
            </button>
          </div>

          {/* AI Generate 20 Vocab Box */}
          {showAiVocabBox && (
            <form
              onSubmit={(e) => void handleGenerateVocabPack(e)}
              className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/35 p-4 space-y-3"
            >
              <div className="text-xs font-bold text-indigo-800 dark:text-indigo-200">
                AI Gia sư sẽ soạn 20 từ vựng TOEIC 800+ (kèm IPA, Collocation &amp; ví dụ) và lưu vào kho cá nhân của bạn:
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newVocabTopic}
                  onChange={(e) => setNewVocabTopic(e.target.value)}
                  placeholder="VD: Banking & Insurance, Real Estate, Manufacturing, Healthcare, IT..."
                  className="flex-1 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={Boolean(aiBusyMsg) || !newVocabTopic.trim()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Sinh 20 từ ngay
                </button>
              </div>
            </form>
          )}

          {/* Bulk CSV / Quizlet / Excel Import Box */}
          {showCsvImportBox && (
            <div className="rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 space-y-3 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Nạp hàng loạt từ vựng từ Quizlet / Excel / CSV (mỗi dòng 1 từ)
                </div>
                <input
                  type="text"
                  value={csvImportTopic}
                  onChange={(e) => setCsvImportTopic(e.target.value)}
                  placeholder="Tên bộ / Chủ đề..."
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Định dạng hỗ trợ: <code>từ tiếng Anh | nghĩa tiếng Việt | cụm collocation (tùy chọn)</code> hoặc copy trực tiếp 2 cột từ Excel/Google Sheets/Quizlet rồi dán vào đây.
              </p>
              <textarea
                rows={5}
                value={csvRawText}
                onChange={(e) => setCsvRawText(e.target.value)}
                placeholder={`procurement | thu mua vật tư | procurement department\nreimburse | hoàn trả chi phí | reimburse travel expenses`}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-white focus:outline-none"
              />
              {importNotice && (
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {importNotice}
                </div>
              )}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCsvImportBox(false)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={() => void handleCsvImport()}
                  className="rounded-xl bg-slate-900 dark:bg-indigo-600 px-4 py-1.5 text-xs font-bold text-white"
                >
                  Nạp vào kho từ vựng
                </button>
              </div>
            </div>
          )}

          {/* Active Interactive Vocab Quiz Card */}
          {vocabQuiz && (
            <div className="rounded-2xl border-2 border-emerald-400/70 dark:border-emerald-700 bg-white dark:bg-slate-900 p-5 shadow-md space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Quiz Từ vựng Tốc độ — Câu {vocabQuizIdx + 1} / {vocabQuiz.length}
                </span>
                <button
                  type="button"
                  onClick={() => setVocabQuiz(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  Đóng Quiz
                </button>
              </div>

              {vocabQuizIdx < vocabQuiz.length ? (
                (() => {
                  const cur = vocabQuiz[vocabQuizIdx];
                  const picked = vocabQuizAnswers[vocabQuizIdx];
                  const answered = picked !== undefined;
                  return (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 p-4">
                        <div>
                          <div className="text-2xl font-black text-slate-900 dark:text-white">
                            {cur.target.word}{' '}
                            <span className="text-sm font-mono font-normal text-slate-500">
                              {cur.target.ipa}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                            Cụm gợi ý: {cur.target.collocation}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => speakSingleText(cur.target.word)}
                          className="rounded-xl bg-sky-100 dark:bg-sky-950 p-2.5 text-sky-700 dark:text-sky-300"
                        >
                          <Volume2 className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {cur.choices.map((choice, cIdx) => {
                          let cls =
                            'border-slate-200 dark:border-slate-700 hover:border-indigo-400 text-slate-800 dark:text-slate-200';
                          if (answered) {
                            if (cIdx === cur.correctIdx) {
                              cls =
                                'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold';
                            } else if (cIdx === picked) {
                              cls =
                                'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 font-bold';
                            } else {
                              cls = 'border-slate-200 dark:border-slate-800 opacity-50';
                            }
                          }
                          return (
                            <button
                              key={cIdx}
                              type="button"
                              disabled={answered}
                              onClick={() =>
                                setVocabQuizAnswers((prev) => ({
                                  ...prev,
                                  [vocabQuizIdx]: cIdx,
                                }))
                              }
                              className={`rounded-xl border px-4 py-3 text-left text-xs sm:text-sm transition-all ${cls}`}
                            >
                              {choice}
                            </button>
                          );
                        })}
                      </div>

                      {answered && (
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-xs italic text-slate-600 dark:text-slate-400">
                            “{cur.target.example}”
                          </span>
                          <button
                            type="button"
                            onClick={() => setVocabQuizIdx((i) => i + 1)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
                          >
                            {vocabQuizIdx < vocabQuiz.length - 1
                              ? 'Từ tiếp theo'
                              : 'Xem kết quả'}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : (
                (() => {
                  const score = vocabQuiz.filter(
                    (q, idx) => vocabQuizAnswers[idx] === q.correctIdx
                  ).length;
                  return (
                    <div className="text-center py-4 space-y-3">
                      <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                        {score} / {vocabQuiz.length} từ chính xác!
                      </div>
                      <p className="text-xs text-slate-500">
                        Những từ nào bạn nhầm hãy bấm <b>Lưu Flashcard</b> bên dưới để thuật toán SRS nhắc lại sau 1–3–7–14 ngày.
                      </p>
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={startVocabQuiz}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Chơi lượt mới
                        </button>
                        <button
                          type="button"
                          onClick={() => setVocabQuiz(null)}
                          className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
                        >
                          Quay lại danh sách từ
                        </button>
                      </div>
                    </div>
                  );
                })()
              )}
            </div>
          )}

          {/* Search & Hide Meaning Mode */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={vocabSearch}
                onChange={(e) => setVocabSearch(e.target.value)}
                placeholder="Tìm từ vựng, cụm collocation hoặc nghĩa tiếng Việt..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2.5 pl-9 pr-4 text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setHideMeaningMode((m) => !m);
                setRevealedVocabIds({});
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition-colors ${
                hideMeaningMode
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {hideMeaningMode ? (
                <>
                  <Eye className="h-4 w-4" /> Đang ẩn nghĩa tự nhẩm
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4" /> Ẩn nghĩa để tự nhẩm
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {allVocabTopics.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setVocabTopic(t)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  vocabTopic === t
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredVocab.map((item) => {
              const cardKey = `${item.word} (${item.pos})`.toLowerCase();
              const isSaved = savedSourceSet.has(cardKey);
              const isMeaningHidden = hideMeaningMode && !revealedVocabIds[item.id];

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-extrabold text-slate-900 dark:text-white">
                            {item.word}
                          </span>
                          <span className="rounded bg-indigo-50 dark:bg-indigo-950/70 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                            {item.pos}
                          </span>
                        </div>
                        {item.ipa && (
                          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {item.ipa}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {item.isCustom && (
                          <button
                            type="button"
                            onClick={() => void onDeleteCustomVocab(item.id)}
                            className="rounded-lg p-1 text-slate-400 hover:text-rose-600"
                            title="Xóa từ tự thêm"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => speakSingleText(`${item.word}. ${item.example}`)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-sky-50 hover:text-sky-600 dark:hover:bg-sky-950/60 dark:hover:text-sky-400"
                          title="Nghe phát âm từ & ví dụ"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5">
                      {isMeaningHidden ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedVocabIds((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 py-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
                        >
                          Bấm để xem nghĩa tiếng Việt
                        </button>
                      ) : (
                        <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          {item.meaning}
                        </div>
                      )}
                    </div>

                    <div className="mt-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 text-xs">
                      <span className="font-semibold text-slate-500 dark:text-slate-400">
                        Cụm hay thi:{' '}
                      </span>
                      <span className="font-bold text-indigo-700 dark:text-indigo-300">
                        {item.collocation}
                      </span>
                    </div>

                    <p className="mt-2 text-xs italic text-slate-600 dark:text-slate-400 leading-relaxed">
                      “{item.example}”
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">
                      {item.topic}
                    </span>
                    <button
                      type="button"
                      disabled={isSaved}
                      onClick={() => void handleSaveVocabCard(item)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors shrink-0 ${
                        isSaved
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                          : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100'
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <Check className="h-3 w-3" /> Đã lưu SRS
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" /> Lưu Flashcard
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== PILLAR 3: LISTENING WARM-UP LAB ==================== */}
      {pillar === 'listening' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  A. 18 Cụm động từ &amp; Trạng thái hay thi nhất Part 1 (Tranh)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bấm biểu tượng loa để tai quen trước cách đọc nối âm giữa Hành động (có người) và Trạng thái tĩnh (không người).
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'action', label: 'Hành động (Có người)' },
                    { id: 'state', label: 'Trạng thái tĩnh (Vật)' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPart1Filter(f.id)}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      part1Filter === f.id
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredPart1Phrases.map((p) => (
                <div
                  key={p.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5"
                >
                  <div className="space-y-1">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[10px] font-bold ${
                        p.type === 'Hành động (Có người)'
                          ? 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      {p.type}
                    </span>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {p.phrase}
                    </div>
                    <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {p.meaning}
                    </div>
                    <p className="text-xs italic text-slate-500 dark:text-slate-400">
                      “{p.example}”
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speakSingleText(p.example)}
                    className="rounded-xl bg-sky-100 dark:bg-sky-950/70 p-2 text-sky-700 dark:text-sky-300 hover:bg-sky-200 dark:hover:bg-sky-900 shrink-0"
                    title="Nghe mẫu câu mô tả tranh"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                B. 10 Khuôn mẫu Trả lời Gián tiếp Part 2 (Chìa khóa chạm 430+ Listening)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ở band 800+, rất nhiều câu Part 2 không trả lời thẳng vào Wh-word. Bấm nghe từng cặp Q → A để tạo phản xạ quen tai.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PART2_INDIRECT_PATTERNS.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-violet-100 dark:bg-violet-950/60 px-2 py-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                      {item.pattern}
                    </span>
                    <button
                      type="button"
                      onClick={() => playPart2Pair(item.question, item.indirectAnswer)}
                      className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Nghe Q → A
                    </button>
                  </div>
                  <div className="text-xs sm:text-sm">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Q: {item.question}
                    </div>
                    <div className="mt-1 font-bold text-emerald-700 dark:text-emerald-400">
                      A: {item.indirectAnswer}
                    </div>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      → {item.meaning}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Ear className="h-5 w-5 text-rose-500" />
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  C. 12 Cặp từ Đồng âm / Gần âm gây bẫy nhiều nhất TOEIC Listening
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bấm <b>Nghe A vs B</b> để phân biệt rõ sắc thái âm thanh trước khi vào làm Part 1–2.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {HOMOPHONE_PAIRS.map((pair) => (
                <div
                  key={pair.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2.5"
                >
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => speakSingleText(pair.wordA)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-left hover:border-sky-400"
                    >
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {pair.wordA}
                      </div>
                      <div className="font-mono text-[11px] text-sky-600 dark:text-sky-400">
                        {pair.ipaA}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {pair.meaningA}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => speakSingleText(pair.wordB)}
                      className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2 text-left hover:border-rose-400"
                    >
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {pair.wordB}
                      </div>
                      <div className="font-mono text-[11px] text-rose-600 dark:text-rose-400">
                        {pair.ipaB}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {pair.meaningB}
                      </div>
                    </button>
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {pair.tip}
                  </p>

                  <button
                    type="button"
                    onClick={() => playHomophonePair(pair.wordA, pair.wordB)}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Nghe so sánh: {pair.wordA} ↔ {pair.wordB}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
