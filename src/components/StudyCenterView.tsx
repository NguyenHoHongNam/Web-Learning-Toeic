import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  Ear,
  Eye,
  EyeOff,
  Globe,
  GraduationCap,
  Headphones,
  KeyRound,
  Layers,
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
  PART34_IMPLIED_MEANINGS,
  PART34_PARAPHRASE_TRAPS,
} from '../data/studyCurriculum';
import {
  extractVocabFromRawText,
  generateCustomGrammarLesson,
  generateGrammarDrillExam,
  generateTopicVocabPack,
  scrapeVocabFromUrl,
} from '../services/geminiService';
import {
  generateOfflineVocabPart5Exam,
  generateOfflineWordFamilyExam,
} from '../utils/offlineDrillGenerator';
import { playAudioScript, speakSingleText } from '../utils/ttsEngine';
import { ShadowingLab } from './ShadowingLab';

export interface StudyDeepLinkTarget {
  pillar: 'grammar' | 'vocab' | 'listening';
  vocabTopic?: string;
  onlyUnmastered?: boolean;
  lessonId?: string;
  nonce: number;
}

interface StudyCenterViewProps {
  apiKey: string;
  onOpenApiKeyModal: () => void;
  deepLinkTarget?: StudyDeepLinkTarget | null;
  completedLessonIds: string[];
  onToggleLessonCompleted: (lessonId: string) => void;
  masteredVocabIds: string[];
  onToggleVocabMastered: (vocabId: string) => void;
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
  onSaveBatchToSrs: (
    entries: {
      sourcePhrase: string;
      targetPhrase: string;
      meaning: string;
      contextSentence?: string;
    }[]
  ) => Promise<number>;
  onStartGeneratedDrill: (exam: ExamSet) => Promise<void>;
  onGoToExams: () => void;
}

type StudyPillar = 'grammar' | 'vocab' | 'listening';

interface VocabQuizItem {
  target: CoreVocabItem;
  choices: string[];
  correctIdx: number;
}

const PAGE_SIZE = 25;

export const StudyCenterView: React.FC<StudyCenterViewProps> = ({
  apiKey,
  onOpenApiKeyModal,
  deepLinkTarget,
  completedLessonIds,
  onToggleLessonCompleted,
  masteredVocabIds,
  onToggleVocabMastered,
  customLessons,
  onAddCustomLesson,
  onDeleteCustomLesson,
  customVocab,
  onAddCustomVocabBatch,
  onDeleteCustomVocab,
  savedFlashcards,
  onSaveToSrs,
  onSaveBatchToSrs,
  onStartGeneratedDrill,
  onGoToExams,
}) => {
  const [pillar, setPillar] = useState<StudyPillar>('vocab');
  const [activeLessonId, setActiveLessonId] = useState<string>(GRAMMAR_LESSONS[0]?.id ?? '');
  const [lessonLevelFilter, setLessonLevelFilter] = useState<string>('Tất cả');
  const [quickAnswers, setQuickAnswers] = useState<Record<string, 'A' | 'B' | 'C' | 'D'>>({});

  // AI Tutor states
  const [aiBusyMsg, setAiBusyMsg] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [newLessonTopic, setNewLessonTopic] = useState('');
  const [showNewLessonBox, setShowNewLessonBox] = useState(false);

  // Vocab states
  const [vocabSearch, setVocabSearch] = useState('');
  const [vocabTopic, setVocabTopic] = useState<string>('Unit 1: Contracts & Legal');
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);
  const [vocabPage, setVocabPage] = useState(1);
  const [hideMeaningMode, setHideMeaningMode] = useState(false);
  const [revealedVocabIds, setRevealedVocabIds] = useState<Record<string, boolean>>({});
  const [bulkSrsNotice, setBulkSrsNotice] = useState<string | null>(null);

  // Importer / AI generator panels inside Vocab tab
  const [vocabToolPanel, setVocabToolPanel] = useState<'none' | 'import_web' | 'ai_pack'>('none');
  const [importSubMode, setImportSubMode] = useState<'paste' | 'url'>('paste');
  const [importTopicLabel, setImportTopicLabel] = useState('Web / Cá nhân');
  const [rawImportText, setRawImportText] = useState('');
  const [scrapeUrlInput, setScrapeUrlInput] = useState('');
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [newVocabTopic, setNewVocabTopic] = useState('');

  // Active Vocab Quiz (Reading & Listening modes!)
  const [vocabQuiz, setVocabQuiz] = useState<VocabQuizItem[] | null>(null);
  const [vocabQuizMode, setVocabQuizMode] = useState<'reading' | 'listening'>('reading');
  const [vocabQuizIdx, setVocabQuizIdx] = useState(0);
  const [vocabQuizAnswers, setVocabQuizAnswers] = useState<Record<number, number>>({});

  // Listening warm-up & Part 3-4 mastery states
  const [part1Filter, setPart1Filter] = useState<'all' | 'action' | 'state'>('all');
  const [impliedAnswers, setImpliedAnswers] = useState<
    Record<string, 'A' | 'B' | 'C' | 'D'>
  >({});
  const [revealedImpliedScript, setRevealedImpliedScript] = useState<
    Record<string, boolean>
  >({});
  const [part34TrapFilter, setPart34TrapFilter] = useState<
    'all' | 'Paraphrase Nghe–Đọc' | 'Bẫy Biểu đồ (Graphic)' | 'Đổi ý / Sửa thông tin'
  >('all');

  useEffect(() => {
    if (!deepLinkTarget) return;
    setPillar(deepLinkTarget.pillar);
    if (deepLinkTarget.pillar === 'vocab') {
      if (deepLinkTarget.vocabTopic) {
        setVocabTopic(deepLinkTarget.vocabTopic);
        setVocabPage(1);
      }
      if (typeof deepLinkTarget.onlyUnmastered === 'boolean') {
        setOnlyUnmastered(deepLinkTarget.onlyUnmastered);
      }
      setVocabSearch('');
    } else if (deepLinkTarget.pillar === 'grammar') {
      if (deepLinkTarget.lessonId) {
        setActiveLessonId(deepLinkTarget.lessonId);
        setLessonLevelFilter('Tất cả');
      }
    }
  }, [deepLinkTarget]);

  const allLessons = useMemo(
    () => [
      ...GRAMMAR_LESSONS,
      ...customLessons.map((l, idx) => ({ ...l, order: GRAMMAR_LESSONS.length + idx + 1 })),
    ],
    [customLessons]
  );

  const totalOfflineGrammarQuestions = useMemo(
    () => allLessons.reduce((sum, l) => sum + l.quickCheck.length, 0),
    [allLessons]
  );

  const visibleLessons = useMemo(() => {
    if (lessonLevelFilter === 'Tất cả') return allLessons;
    return allLessons.filter((l) => l.level === lessonLevelFilter);
  }, [allLessons, lessonLevelFilter]);

  const activeLessonIdx = useMemo(() => {
    const idx = allLessons.findIndex((l) => l.id === activeLessonId);
    return idx >= 0 ? idx : 0;
  }, [allLessons, activeLessonId]);

  const allVocab = useMemo(
    () => [...customVocab, ...CORE_VOCABULARY],
    [customVocab]
  );

  const masteredSet = useMemo(() => new Set(masteredVocabIds), [masteredVocabIds]);

  const topicStats = useMemo(() => {
    const map = new Map<string, { total: number; mastered: number }>();
    for (const v of allVocab) {
      const cur = map.get(v.topic) ?? { total: 0, mastered: 0 };
      cur.total += 1;
      if (masteredSet.has(v.id)) cur.mastered += 1;
      map.set(v.topic, cur);
    }
    return map;
  }, [allVocab, masteredSet]);

  const allVocabTopics = useMemo(
    () => ['Tất cả', ...Array.from(topicStats.keys())],
    [topicStats]
  );

  const savedSourceSet = useMemo(
    () => new Set(savedFlashcards.map((f) => f.sourcePhrase.toLowerCase())),
    [savedFlashcards]
  );

  const activeLesson = allLessons[activeLessonIdx] ?? allLessons[0];
  const completedLessonsCount = completedLessonIds.filter((id) =>
    allLessons.some((l) => l.id === id)
  ).length;
  const lessonsPct =
    allLessons.length > 0 ? Math.round((completedLessonsCount / allLessons.length) * 100) : 0;

  const masteredTotalCount = allVocab.filter((v) => masteredSet.has(v.id)).length;
  const vocabMasteredPct =
    allVocab.length > 0 ? Math.round((masteredTotalCount / allVocab.length) * 100) : 0;

  const filteredVocab = useMemo(() => {
    const q = vocabSearch.trim().toLowerCase();
    return allVocab.filter((item) => {
      if (vocabTopic !== 'Tất cả' && item.topic !== vocabTopic) return false;
      if (onlyUnmastered && masteredSet.has(item.id)) return false;
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.collocation.toLowerCase().includes(q)
      );
    });
  }, [allVocab, vocabSearch, vocabTopic, onlyUnmastered, masteredSet]);

  const totalPages = Math.max(1, Math.ceil(filteredVocab.length / PAGE_SIZE));
  const safePage = Math.min(vocabPage, totalPages);
  const paginatedVocab = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredVocab.slice(start, start + PAGE_SIZE);
  }, [filteredVocab, safePage]);

  const currentTopicIndex = allVocabTopics.indexOf(vocabTopic);

  const filteredPart1Phrases = useMemo(() => {
    return PART1_KEY_PHRASES.filter((p) => {
      if (part1Filter === 'action') return p.type === 'Hành động (Có người)';
      if (part1Filter === 'state') return p.type === 'Trạng thái tĩnh (Vật/Cảnh)';
      return true;
    });
  }, [part1Filter]);

  const filteredPart34Traps = useMemo(() => {
    if (part34TrapFilter === 'all') return PART34_PARAPHRASE_TRAPS;
    return PART34_PARAPHRASE_TRAPS.filter((t) => t.category === part34TrapFilter);
  }, [part34TrapFilter]);

  const impliedAnsweredCount = Object.keys(impliedAnswers).length;
  const impliedCorrectCount = PART34_IMPLIED_MEANINGS.filter(
    (item) => impliedAnswers[item.id] === item.correct
  ).length;

  const handleSaveVocabCard = async (item: CoreVocabItem) => {
    await onSaveToSrs({
      sourcePhrase: `${item.word} (${item.pos})`,
      targetPhrase: item.collocation || item.word,
      meaning: item.meaning,
      contextSentence: item.example,
    });
  };

  const handlePushUnitToSrs = async () => {
    const batch = paginatedVocab.map((item) => ({
      sourcePhrase: `${item.word} (${item.pos})`,
      targetPhrase: item.collocation || item.word,
      meaning: item.meaning,
      contextSentence: item.example,
    }));
    const added = await onSaveBatchToSrs(batch);
    setBulkSrsNotice(
      added > 0
        ? `Đã đẩy thêm ${added} thẻ từ vựng vào hàng đợi Flashcard SRS!`
        : 'Tất cả từ trong trang này đã có sẵn trong Flashcard SRS rồi.'
    );
    setTimeout(() => setBulkSrsNotice(null), 3000);
  };

  /* ==================== AI Tutor & Web Scraping Handlers ==================== */

  const handleGenerateDrillForLesson = async (lesson: GrammarLesson) => {
    if (!apiKey.trim()) {
      setAiError(
        'Hãy nhập Google Gemini API Key để AI sinh bộ 15 câu bài tập thực hành chuyên sâu cho bài này.'
      );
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
      setActiveLessonId(created.id);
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
      setAiError('Hãy nhập Google Gemini API Key để AI sinh thêm 25 từ vựng mới.');
      return;
    }
    setAiError(null);
    setAiBusyMsg(`AI Gia sư đang tạo 25 từ vựng TOEIC 800+ chủ đề "${newVocabTopic}"...`);
    try {
      const pack = await generateTopicVocabPack(apiKey, {
        topic: newVocabTopic.trim(),
        level: '800+',
        count: 25,
        existingWords: allVocab.map((v) => v.word),
        onProgress: setAiBusyMsg,
      });
      if (pack.length > 0) {
        await onAddCustomVocabBatch(pack);
        setVocabTopic(newVocabTopic.trim());
        setVocabPage(1);
        setNewVocabTopic('');
        setVocabToolPanel('none');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi sinh bộ từ vựng.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  /**
   * Smart offline paste parser: works WITHOUT API key for lists copied from
   * toeicvn.jpdictionary.com, Quizlet, Excel, Google Sheets, or blogs!
   */
  const handleOfflinePasteImport = async () => {
    const lines = rawImportText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    const parsed: CoreVocabItem[] = [];
    const now = Date.now();

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      // Support Tab, Pipe (|), " - ", " : ", or Comma
      let cols: string[] = [];
      if (line.includes('\t')) cols = line.split('\t');
      else if (line.includes('|')) cols = line.split('|');
      else if (line.includes(' - ')) cols = line.split(' - ');
      else if (line.includes(': ')) cols = line.split(': ');
      else if (line.includes(',')) cols = line.split(',');

      cols = cols.map((c) => c.trim()).filter(Boolean);
      if (cols.length >= 2) {
        const cleanWord = cols[0].replace(/^\d+[.)]\s*/, '').trim();
        if (!cleanWord) continue;
        parsed.push({
          id: `imp_v_${now}_${i}_${Math.random().toString(36).slice(2, 5)}`,
          word: cleanWord,
          meaning: cols[1],
          collocation: cols[2] || cleanWord,
          example: cols[3] || `Business context sentence using "${cleanWord}".`,
          ipa: cols[4] || '',
          pos: 'vocab',
          topic: importTopicLabel.trim() || 'Web / Cá nhân',
          isCustom: true,
          createdAt: now,
        });
      }
    }

    if (parsed.length === 0) {
      setImportNotice(
        'Chưa tách được dòng chuẩn ("từ - nghĩa" / "từ | nghĩa" / 2 cột Excel). Nếu bạn copy nguyên trang web lộn xộn (VD từ toeicvn.jpdictionary.com), hãy bấm nút "Để AI tự lọc rác & bổ sung IPA" bên cạnh!'
      );
      return;
    }

    await onAddCustomVocabBatch(parsed);
    const label = importTopicLabel.trim() || 'Web / Cá nhân';
    setVocabTopic(label);
    setVocabPage(1);
    setRawImportText('');
    setImportNotice(`Đã nạp nhanh ${parsed.length} từ vựng (Offline) vào mục "${label}"!`);
    setTimeout(() => {
      setImportNotice(null);
      setVocabToolPanel('none');
    }, 1800);
  };

  const handleAiSmartPasteImport = async () => {
    if (!apiKey.trim()) {
      setAiError(
        'Hãy nhập Google Gemini API Key để AI tự động lọc rác HTML/menu và bổ sung IPA + Collocation + ví dụ cho đoạn văn bản bạn vừa dán.'
      );
      return;
    }
    setAiError(null);
    setAiBusyMsg('Gemini AI đang lọc bỏ rác trang web và bóc tách từ vựng kèm IPA & ví dụ...');
    try {
      const label = importTopicLabel.trim() || 'Web / Cá nhân';
      const items = await extractVocabFromRawText(apiKey, {
        rawText: rawImportText,
        topicLabel: label,
        maxItems: 35,
        onProgress: setAiBusyMsg,
      });
      await onAddCustomVocabBatch(items);
      setVocabTopic(label);
      setVocabPage(1);
      setRawImportText('');
      setVocabToolPanel('none');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi bóc tách từ vựng bằng AI.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  const handleScrapeVocabFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scrapeUrlInput.trim()) return;
    if (!apiKey.trim()) {
      setAiError('Hãy nhập Google Gemini API Key để cào và bóc tách từ vựng từ Link URL.');
      return;
    }
    setAiError(null);
    setAiBusyMsg('Đang cào nội dung trang từ vựng công khai qua r.jina.ai...');
    try {
      const items = await scrapeVocabFromUrl(apiKey, {
        url: scrapeUrlInput,
        topicLabel: importTopicLabel.trim() || undefined,
        onProgress: setAiBusyMsg,
      });
      await onAddCustomVocabBatch(items);
      setVocabTopic(items[0]?.topic || 'Web Import');
      setVocabPage(1);
      setScrapeUrlInput('');
      setVocabToolPanel('none');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi cào từ vựng từ URL.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  /* ==================== Active Vocab Quiz (Reading & Listening) ==================== */

  const startVocabQuiz = (mode: 'reading' | 'listening') => {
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

    setVocabQuizMode(mode);
    setVocabQuiz(items);
    setVocabQuizIdx(0);
    setVocabQuizAnswers({});

    if (mode === 'listening' && items[0]) {
      setTimeout(() => speakSingleText(items[0].target.word), 150);
    }
  };

  const advanceQuizStep = (nextIdx: number) => {
    setVocabQuizIdx(nextIdx);
    if (vocabQuizMode === 'listening' && vocabQuiz && vocabQuiz[nextIdx]) {
      setTimeout(() => speakSingleText(vocabQuiz[nextIdx].target.word), 150);
    }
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

  const handleOpenLessonInExamRoom = async (lesson: GrammarLesson) => {
    const isPart6 = lesson.id.includes('part6');
    const examSet: ExamSet = {
      id: `grammar_offline_${lesson.id}_${Date.now()}`,
      title: `Luyện Offline Bài ${lesson.order}: ${lesson.title}`,
      description: `Bộ ${lesson.quickCheck.length} câu thực hành chuẩn ETS cho chuyên đề "${lesson.title}" (chạy 100% Offline, bấm giờ & lưu Sổ tay lỗi sai tự động).`,
      sourceType: 'offline',
      category: 'practice',
      createdAt: Date.now(),
      parts: [isPart6 ? 6 : 5],
      durationMinutes: Math.max(5, Math.ceil(lesson.quickCheck.length * 0.5)),
      groups: [
        {
          id: `grp_${lesson.id}`,
          part: isPart6 ? 6 : 5,
          passageTitle: `Chuyên đề ${lesson.order}: ${lesson.title}`,
          questions: lesson.quickCheck.map((qc, idx) => ({
            id: `${lesson.id}_room_${qc.id}`,
            number: idx + 1,
            text: qc.sentence,
            options: { ...qc.options },
            correctAnswer: qc.correct,
            explanation: {
              errorTag: 'Word Form',
              trapAnalysis: qc.explanation,
              formulaAndTips: lesson.keyFormulas[0]?.formula ?? lesson.summary,
              translation: qc.explanation,
              paraphrases: [],
              cachedAt: Date.now(),
            },
          })),
        },
      ],
    };
    await onStartGeneratedDrill(examSet);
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
      {/* Hero Banner with BOTH Grammar + 900-Word Progress */}
      <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/50 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 sm:p-6 text-white shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/25 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Giáo trình {allVocab.length} Từ vựng ({topicStats.size} Unit) + {allLessons.length} Chuyên đề Ngữ pháp ({totalOfflineGrammarQuestions} câu Offline)
            </span>
            <h1 className="mt-2.5 text-2xl sm:text-3xl font-black tracking-tight">
              Trung tâm Tự học TOEIC 800+
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
              Học trọn bộ <b>{allVocab.length} từ vựng kinh doanh 600–900+</b> ({topicStats.size} Unit) kèm <b>Quiz Đọc &amp; Nghe</b>, nắm chắc <b>{allLessons.length} chuyên đề ngữ pháp</b> ({totalOfflineGrammarQuestions} câu bài tập giải thích sẵn) và <b>Mastery Listening Part 1–4</b> hoàn toàn offline.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 shrink-0 min-w-[260px]">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-white/10 backdrop-blur-sm p-3 border border-white/10">
                <div className="text-[11px] text-indigo-200 font-medium">Từ vựng đã thuộc</div>
                <div className="mt-0.5 text-sm font-black text-white">
                  {masteredTotalCount}/{allVocab.length} ({vocabMasteredPct}%)
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-sky-400 transition-all"
                    style={{ width: `${vocabMasteredPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl bg-white/10 backdrop-blur-sm p-3 border border-white/10">
                <div className="text-[11px] text-indigo-200 font-medium">Ngữ pháp 800+</div>
                <div className="mt-0.5 text-sm font-black text-white">
                  {completedLessonsCount}/{allLessons.length} ({lessonsPct}%)
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all"
                    style={{ width: `${lessonsPct}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onGoToExams}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 hover:bg-indigo-400 px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors"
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
          onClick={() => setPillar('vocab')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-all ${
            pillar === 'vocab'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Sparkles className="h-4 w-4" />
          1. Kho {allVocab.length} Từ vựng ({topicStats.size} Unit &amp; Quiz)
        </button>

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
          2. Ngữ pháp 800+ ({allLessons.length} bài • {totalOfflineGrammarQuestions} câu)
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
          3. Listening 800+ (Part 1–4)
        </button>
      </div>

      {/* ==================== PILLAR 1: 900-WORD VOCAB BANK + 36 UNITS + QUIZ + WEB SCRAPER ==================== */}
      {pillar === 'vocab' && (
        <div className="space-y-4">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => startVocabQuiz('reading')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
            >
              <Dumbbell className="h-4 w-4" />
              Quiz 10 từ (Đọc)
            </button>

            <button
              type="button"
              onClick={() => startVocabQuiz('listening')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-sky-700"
            >
              <Headphones className="h-4 w-4" />
              Quiz 10 từ (Nghe)
            </button>

            <button
              type="button"
              onClick={() => {
                const exam = generateOfflineVocabPart5Exam({
                  allVocab,
                  topic: vocabTopic,
                  onlyUnmastered,
                  masteredIds: masteredVocabIds,
                  count: 20,
                });
                void onStartGeneratedDrill(exam);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-violet-700"
              title={`Tự sinh 20 câu đục lỗ Part 5 từ kho ${allVocab.length} từ vựng (100% Offline, 0 Token AI)`}
            >
              <GraduationCap className="h-4 w-4" />
              Part 5 Đục lỗ Offline (20 câu • 0 Token)
            </button>

            <button
              type="button"
              onClick={() => {
                const exam = generateOfflineWordFamilyExam(20);
                void onStartGeneratedDrill(exam);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-700"
              title="Luyện 20 câu phân biệt Danh / Động / Tính / Trạng từ trên 50 họ từ chuẩn ETS (0 Token AI)"
            >
              <Layers className="h-4 w-4" />
              Luyện Họ từ Word Form (20 câu • 0 Token)
            </button>

            <button
              type="button"
              onClick={() =>
                setVocabToolPanel((p) => (p === 'import_web' ? 'none' : 'import_web'))
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition-colors ${
                vocabToolPanel === 'import_web'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Globe className="h-4 w-4 text-indigo-500" />
              Cào Web / Dán từ
            </button>

            <button
              type="button"
              onClick={() =>
                setVocabToolPanel((p) => (p === 'ai_pack' ? 'none' : 'ai_pack'))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700"
            >
              <Sparkles className="h-4 w-4" />
              AI Tạo 25 từ
            </button>
          </div>

          {/* Smart Web / URL / Paste Importer Panel */}
          {vocabToolPanel === 'import_web' && (
            <div className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setImportSubMode('paste')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      importSubMode === 'paste'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Upload className="inline h-3.5 w-3.5 mr-1" />
                    Dán từ Web / Excel / Quizlet (hỗ trợ cả trang có đăng nhập)
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportSubMode('url')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                      importSubMode === 'url'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Globe className="inline h-3.5 w-3.5 mr-1" />
                    Cào tự động từ Link URL công khai
                  </button>
                </div>
                <input
                  type="text"
                  value={importTopicLabel}
                  onChange={(e) => setImportTopicLabel(e.target.value)}
                  placeholder="Tên bộ từ..."
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1 text-xs font-semibold"
                />
              </div>

              {importSubMode === 'paste' ? (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Với các trang có tài khoản cá nhân (như <code>toeicvn.jpdictionary.com</code>, Study4, Quizlet) hoặc bảng Excel: bạn chỉ cần mở bài từ vựng đó → bôi đen copy (<code>Ctrl+C</code>) rồi dán vào đây.
                  </p>
                  <textarea
                    rows={5}
                    value={rawImportText}
                    onChange={(e) => setRawImportText(e.target.value)}
                    placeholder={`Ví dụ dạng nhanh (không cần API Key):\nabide by - tuân thủ quy định\nreimburse | hoàn trả chi phí | reimburse travel costs\n\nHoặc dán nguyên đoạn text copy từ trang web bất kỳ rồi bấm nút AI lọc rác bên dưới!`}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 font-mono text-xs text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                  />
                  {importNotice && (
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {importNotice}
                    </div>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={!rawImportText.trim()}
                      onClick={() => void handleOfflinePasteImport()}
                      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 disabled:opacity-50"
                    >
                      Nạp nhanh Offline (không tốn API)
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(aiBusyMsg) || rawImportText.trim().length < 15}
                      onClick={() => void handleAiSmartPasteImport()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Để AI lọc rác &amp; bổ sung IPA + Ví dụ
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={(e) => void handleScrapeVocabFromUrl(e)} className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Dán link một trang/blog chia sẻ từ vựng TOEIC <b>công khai (không bắt đăng nhập)</b> — app sẽ gọi <code>r.jina.ai</code> tải text sạch rồi nhờ Gemini AI bóc tách tối đa 35 từ kèm IPA, Collocation &amp; câu ví dụ.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="url"
                      value={scrapeUrlInput}
                      onChange={(e) => setScrapeUrlInput(e.target.value)}
                      placeholder="https://example.com/600-tu-vung-toeic-chu-de-contracts"
                      className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={Boolean(aiBusyMsg) || !scrapeUrlInput.trim()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Globe className="h-3.5 w-3.5" /> Cào &amp; Bóc tách từ vựng
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* AI Generate 25 Vocab Pack Box */}
          {vocabToolPanel === 'ai_pack' && (
            <form
              onSubmit={(e) => void handleGenerateVocabPack(e)}
              className="rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/35 p-4 space-y-3"
            >
              <div className="text-xs font-bold text-indigo-800 dark:text-indigo-200">
                Nhập chủ đề nâng cao muốn bổ sung thêm ngoài {allVocab.length} từ sẵn có (tự động loại trùng):
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newVocabTopic}
                  onChange={(e) => setNewVocabTopic(e.target.value)}
                  placeholder="VD: Aviation & Customs, Renewable Energy, Pharmaceutical, Hospitality 850+..."
                  className="flex-1 rounded-xl border border-indigo-200 dark:border-indigo-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={Boolean(aiBusyMsg) || !newVocabTopic.trim()}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  Sinh 25 từ ngay
                </button>
              </div>
            </form>
          )}

          {/* Active Interactive Vocab Quiz Card (Reading & Listening modes) */}
          {vocabQuiz && (
            <div className="rounded-2xl border-2 border-emerald-400/70 dark:border-emerald-700 bg-white dark:bg-slate-900 p-5 shadow-md space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {vocabQuizMode === 'listening' ? (
                    <Headphones className="h-4 w-4 text-sky-500" />
                  ) : (
                    <Dumbbell className="h-4 w-4" />
                  )}
                  {vocabQuizMode === 'listening'
                    ? 'Quiz Nghe đoán nghĩa (Listening Recall)'
                    : 'Quiz Đọc chọn nghĩa'}{' '}
                  — Câu {Math.min(vocabQuizIdx + 1, vocabQuiz.length)} / {vocabQuiz.length}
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
                          {vocabQuizMode === 'listening' && !answered ? (
                            <div className="space-y-1">
                              <div className="text-base font-extrabold text-sky-700 dark:text-sky-300">
                                🎧 Bấm nút loa để nghe và chọn nghĩa đúng!
                              </div>
                              <div className="text-xs text-slate-500">
                                (Từ tiếng Anh sẽ hiện ra ngay sau khi bạn chọn đáp án)
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="text-2xl font-black text-slate-900 dark:text-white">
                                {cur.target.word}{' '}
                                <span className="text-sm font-mono font-normal text-slate-500">
                                  {cur.target.ipa}
                                </span>
                              </div>
                              <div className="mt-1 text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                                Cụm gợi ý: {cur.target.collocation}
                              </div>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => speakSingleText(cur.target.word)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-sky-700 shrink-0"
                        >
                          <Volume2 className="h-4 w-4" /> Nghe lại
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
                            onClick={() => advanceQuizStep(vocabQuizIdx + 1)}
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
                        Bấm <b>Lưu Flashcard</b> với những từ hay quên để ôn lại theo chu kỳ 1 → 3 → 7 → 14 ngày.
                      </p>
                      <div className="flex justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => startVocabQuiz(vocabQuizMode)}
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

          {/* Unit Picker + Search + Controls */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-center">
              {/* Unit Dropdown with Prev/Next */}
              <div className="lg:col-span-5 flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentTopicIndex <= 0}
                  onClick={() => {
                    if (currentTopicIndex > 0) {
                      setVocabTopic(allVocabTopics[currentTopicIndex - 1]);
                      setVocabPage(1);
                    }
                  }}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                  title="Unit trước"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <select
                  value={vocabTopic}
                  onChange={(e) => {
                    setVocabTopic(e.target.value);
                    setVocabPage(1);
                  }}
                  className="flex-1 min-w-0 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Tất cả">
                    Tất cả kho từ vựng ({allVocab.length} từ — Đã thuộc {masteredTotalCount})
                  </option>
                  {allVocabTopics
                    .filter((t) => t !== 'Tất cả')
                    .map((t) => {
                      const st = topicStats.get(t);
                      return (
                        <option key={t} value={t}>
                          {t} ({st?.mastered ?? 0}/{st?.total ?? 0} đã thuộc)
                        </option>
                      );
                    })}
                </select>
                <button
                  type="button"
                  disabled={
                    currentTopicIndex === -1 ||
                    currentTopicIndex >= allVocabTopics.length - 1
                  }
                  onClick={() => {
                    if (currentTopicIndex < allVocabTopics.length - 1) {
                      setVocabTopic(allVocabTopics[currentTopicIndex + 1]);
                      setVocabPage(1);
                    }
                  }}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35"
                  title="Unit tiếp theo"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Search box */}
              <div className="lg:col-span-4 relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={vocabSearch}
                  onChange={(e) => {
                    setVocabSearch(e.target.value);
                    setVocabPage(1);
                  }}
                  placeholder="Tìm từ, collocation hoặc nghĩa..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Recall toggles */}
              <div className="lg:col-span-3 flex flex-wrap items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setHideMeaningMode((m) => !m);
                    setRevealedVocabIds({});
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                    hideMeaningMode
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {hideMeaningMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  {hideMeaningMode ? 'Hiện nghĩa' : 'Ẩn nghĩa'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnlyUnmastered((v) => !v);
                    setVocabPage(1);
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors ${
                    onlyUnmastered
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  Chưa thuộc
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <span className="text-slate-500 dark:text-slate-400">
                Đang xem <b>{paginatedVocab.length}</b> / <b>{filteredVocab.length}</b> từ (Trang {safePage}/{totalPages})
              </span>

              <button
                type="button"
                disabled={paginatedVocab.length === 0}
                onClick={() => void handlePushUnitToSrs()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 disabled:opacity-40"
              >
                <Layers className="h-3.5 w-3.5" />
                Đẩy cả {paginatedVocab.length} từ trang này vào Flashcard SRS
              </button>
            </div>

            {bulkSrsNotice && (
              <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                {bulkSrsNotice}
              </div>
            )}
          </div>

          {/* Vocabulary Cards Grid (25 cards per page for fast mobile rendering) */}
          {paginatedVocab.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
              Không tìm thấy từ vựng nào khớp bộ lọc hiện tại!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {paginatedVocab.map((item) => {
                const cardKey = `${item.word} (${item.pos})`.toLowerCase();
                const isSaved = savedSourceSet.has(cardKey);
                const isMastered = masteredSet.has(item.id);
                const isMeaningHidden = hideMeaningMode && !revealedVocabIds[item.id];

                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 shadow-sm transition-colors ${
                      isMastered
                        ? 'border-emerald-300/80 dark:border-emerald-800/70 bg-emerald-50/30 dark:bg-emerald-950/15'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-700'
                    }`}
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
                      <button
                        type="button"
                        onClick={() => onToggleVocabMastered(item.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors ${
                          isMastered
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        {isMastered ? 'Đã thuộc' : 'Đánh dấu thuộc'}
                      </button>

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
                            <Plus className="h-3 w-3" /> Lưu SRS
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setVocabPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Trang trước
              </button>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Trang {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setVocabPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-bold disabled:opacity-40"
              >
                Trang sau <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== PILLAR 2: GRAMMAR LESSONS + AI DRILL GENERATOR ==================== */}
      {pillar === 'grammar' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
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

            {/* Level filter pills */}
            <div className="flex flex-wrap gap-1 px-1">
              {(
                [
                  'Tất cả',
                  'Nền tảng (500–650)',
                  'Tăng tốc (650–750)',
                  'Ăn điểm 800+',
                ] as const
              ).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLessonLevelFilter(lvl)}
                  className={`rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
                    lessonLevelFilter === lvl
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {lvl === 'Tất cả'
                    ? `Tất cả (${allLessons.length})`
                    : lvl === 'Nền tảng (500–650)'
                      ? 'Nền tảng'
                      : lvl === 'Tăng tốc (650–750)'
                        ? 'Tăng tốc'
                        : '800+'}
                </button>
              ))}
            </div>

            <div className="space-y-1 max-h-[600px] overflow-y-auto pr-1">
              {visibleLessons.map((lesson) => {
                const done = completedLessonIds.includes(lesson.id);
                const isSelected = lesson.id === activeLesson.id;
                const answeredInLesson = lesson.quickCheck.filter(
                  (qc) => quickAnswers[qc.id] !== undefined
                ).length;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => setActiveLessonId(lesson.id)}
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
                        <span>
                          {lesson.quickCheck.length} câu
                          {answeredInLesson > 0 ? ` (${answeredInLesson}/${lesson.quickCheck.length})` : ''}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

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
                      setActiveLessonId(GRAMMAR_LESSONS[0]?.id ?? '');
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

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleOpenLessonInExamRoom(activeLesson)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition-colors"
                >
                  <GraduationCap className="h-4 w-4" />
                  Làm {activeLesson.quickCheck.length} câu bài này trong Phòng thi (Offline)
                </button>

                <button
                  type="button"
                  disabled={Boolean(aiBusyMsg)}
                  onClick={() => void handleGenerateDrillForLesson(activeLesson)}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:from-indigo-700 hover:to-violet-700 disabled:opacity-50 transition-all"
                >
                  <Dumbbell className="h-4 w-4" />
                  AI Sinh thêm 15 câu mới
                </button>
              </div>
            </div>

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

            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              {(() => {
                const answeredList = activeLesson.quickCheck.filter(
                  (qc) => quickAnswers[qc.id] !== undefined
                );
                const correctCount = answeredList.filter(
                  (qc) => quickAnswers[qc.id] === qc.correct
                ).length;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Bài tập Thực hành chuẩn ETS ({activeLesson.quickCheck.length} câu Offline — có giải thích ngay)
                    </h3>
                    <div className="flex items-center gap-2 text-xs">
                      {answeredList.length > 0 && (
                        <>
                          <span className="rounded-full bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-0.5 font-bold text-emerald-700 dark:text-emerald-300">
                            Đúng {correctCount} / {answeredList.length} (đã làm {answeredList.length}/
                            {activeLesson.quickCheck.length})
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setQuickAnswers((prev) => {
                                const next = { ...prev };
                                for (const qc of activeLesson.quickCheck) {
                                  delete next[qc.id];
                                }
                                return next;
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2 py-0.5 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                          >
                            <RotateCcw className="h-3 w-3" /> Làm lại
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })()}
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
                  onClick={() => setActiveLessonId(allLessons[activeLessonIdx + 1].id)}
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

      {/* ==================== PILLAR 3: LISTENING WARM-UP & SHADOWING LAB ==================== */}
      {pillar === 'listening' && (
        <div className="space-y-6">
          {/* Feature G: Shadowing Recorder Lab */}
          <ShadowingLab />

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  A. {PART1_KEY_PHRASES.length} Cụm động từ &amp; Trạng thái hay thi nhất Part 1 (Tranh)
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
                B. {PART2_INDIRECT_PATTERNS.length} Khuôn mẫu Trả lời Gián tiếp Part 2 (Chìa khóa chạm 430+ Listening)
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
                  C. {HOMOPHONE_PAIRS.length} Cặp từ Đồng âm / Gần âm gây bẫy nhiều nhất TOEIC Listening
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

          {/* D. Part 3 & 4 Implied Meaning Interactive Drill (20 items) */}
          <div className="rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 dark:bg-violet-950/70 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:text-violet-300">
                  <Sparkles className="h-3 w-3" /> Chuyên sâu Band 800+
                </span>
                <h2 className="mt-1.5 text-base font-extrabold text-slate-900 dark:text-white">
                  D. {PART34_IMPLIED_MEANINGS.length} Câu hỏi Hàm ý Part 3–4 (Implied Meaning — “What does the speaker mean?”)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dạng câu phân hóa mạnh nhất mốc 430+ Listening. Hãy bấm <b>Nghe hội thoại (đa giọng US/UK/AU/CA)</b> trước khi mở lời thoại, rồi chọn đáp án A/B/C/D!
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1 font-bold text-indigo-700 dark:text-indigo-300">
                  Điểm: {impliedCorrectCount}/{impliedAnsweredCount} ({PART34_IMPLIED_MEANINGS.length} câu)
                </span>
                {impliedAnsweredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setImpliedAnswers({});
                      setRevealedImpliedScript({});
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Làm lại
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {PART34_IMPLIED_MEANINGS.map((item, idx) => {
                const chosen = impliedAnswers[item.id];
                const isCorrect = chosen === item.correct;
                const scriptVisible = Boolean(revealedImpliedScript[item.id] || chosen);

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-3.5 sm:p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Part {item.part} • #{idx + 1}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                          {item.scenario}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => playAudioScript(item.contextLines, 0, 0.96, {})}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          <Volume2 className="h-3.5 w-3.5" /> Nghe thoại
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedImpliedScript((prev) => ({
                              ...prev,
                              [item.id]: !prev[item.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                        >
                          {scriptVisible ? (
                            <>
                              <EyeOff className="h-3 w-3" /> Ẩn chữ
                            </>
                          ) : (
                            <>
                              <Eye className="h-3 w-3" /> Xem thoại
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {scriptVisible && (
                      <div className="rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 space-y-1 text-xs">
                        {item.contextLines.map((line) => (
                          <div key={line.id} className="leading-relaxed text-slate-700 dark:text-slate-300">
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {line.speaker} ({line.accent}):
                            </span>{' '}
                            {line.text}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="rounded-lg bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 px-3 py-2 text-xs">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {item.question}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5">
                      {(['A', 'B', 'C', 'D'] as const).map((opt) => {
                        const selected = chosen === opt;
                        const rightOpt = opt === item.correct;
                        let style =
                          'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400 text-slate-800 dark:text-slate-200';
                        if (chosen) {
                          if (rightOpt) {
                            style =
                              'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 font-bold';
                          } else if (selected) {
                            style =
                              'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200 font-bold';
                          } else {
                            style =
                              'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/40 opacity-60';
                          }
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              setImpliedAnswers((prev) => ({ ...prev, [item.id]: opt }))
                            }
                            className={`rounded-lg border px-3 py-2 text-left text-xs transition-all ${style}`}
                          >
                            <span className="font-extrabold mr-1.5">({opt})</span>
                            {item.options[opt]}
                          </button>
                        );
                      })}
                    </div>

                    {chosen && (
                      <div
                        className={`rounded-lg p-2.5 text-xs space-y-1 leading-relaxed ${
                          isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                            : 'bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                        }`}
                      >
                        <div className="font-bold">
                          {isCorrect
                            ? '✓ Chính xác! Đúng hàm ý người nói.'
                            : `✗ Đáp án đúng là (${item.correct}).`}
                        </div>
                        <p>{item.explanation}</p>
                        <p className="text-[11px] opacity-90">
                          <b>⚠ Bẫy cần tránh:</b> {item.trapNote}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* E. Part 3 & 4 Paraphrase, Graphic & Change-of-Mind Traps (20 items) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  E. {PART34_PARAPHRASE_TRAPS.length} Bẫy Paraphrase Nghe–Đọc, Biểu đồ (Graphic) &amp; Đổi ý Part 3–4
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nhận diện nhanh cách ETS đổi lời nói đời thường trong Audio sang văn phong trang trọng trong đáp án A/B/C/D và cách bắt bẫy Graphic / Đổi ý.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'Paraphrase Nghe–Đọc', label: 'Paraphrase Nghe–Đọc' },
                    { id: 'Bẫy Biểu đồ (Graphic)', label: 'Bẫy Biểu đồ' },
                    { id: 'Đổi ý / Sửa thông tin', label: 'Đổi ý / Sửa tin' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPart34TrapFilter(f.id)}
                    className={`rounded-lg px-2.5 py-1 font-semibold ${
                      part34TrapFilter === f.id
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredPart34Traps.map((trap) => {
                const isSaved = savedSourceSet.has(trap.audioClue.toLowerCase());
                return (
                  <div
                    key={trap.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-slate-900 dark:bg-slate-700 px-2 py-0.5 text-[10px] font-bold text-white">
                          Part {trap.part}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                            trap.category === 'Bẫy Biểu đồ (Graphic)'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                              : trap.category === 'Đổi ý / Sửa thông tin'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                          }`}
                        >
                          {trap.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => speakSingleText(trap.audioClue)}
                          className="rounded-lg bg-sky-100 dark:bg-sky-950/70 p-1.5 text-sky-700 dark:text-sky-300 hover:bg-sky-200"
                          title="Nghe câu mẫu trong Audio"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onSaveToSrs({
                              sourcePhrase: trap.audioClue,
                              targetPhrase: trap.optionParaphrase,
                              meaning: trap.meaning,
                              contextSentence: trap.trapTip,
                            })
                          }
                          disabled={isSaved}
                          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold ${
                            isSaved
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200'
                          }`}
                        >
                          {isSaved ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
                          {isSaved ? 'Đã lưu' : 'SRS'}
                        </button>
                      </div>
                    </div>

                    <div className="text-xs space-y-1">
                      <div className="text-slate-700 dark:text-slate-300">
                        <span className="font-bold text-sky-700 dark:text-sky-400">🎧 Audio nói:</span>{' '}
                        “{trap.audioClue}”
                      </div>
                      <div className="text-slate-900 dark:text-white font-semibold">
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">📄 Đáp án ghi:</span>{' '}
                        {trap.optionParaphrase}
                      </div>
                      <div className="text-[11px] font-medium text-indigo-700 dark:text-indigo-300">
                        → {trap.meaning}
                      </div>
                      <div className="rounded-lg bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-700 px-2.5 py-1.5 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                        💡 {trap.trapTip}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
