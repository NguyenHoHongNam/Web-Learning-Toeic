import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Headphones,
  Keyboard,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Strikethrough,
  Timer,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  ActiveSession,
  AIExplanation,
  AnswerOption,
  AudioScriptLine,
  ExamAttempt,
  ExamSet,
  Flashcard,
  HighlightEntry,
  Question,
  QuestionGroup,
  ToeicPart,
  UserSettings,
} from '../types/toeic';
import {
  calculateExamResults,
  formatDurationClock,
  isListeningPart,
  PART_PACING_RULES,
} from '../utils/etsScoring';
import {
  clearActiveSession,
  getCachedExplanation,
  getMediaBlob,
  saveActiveSession,
  saveAttempt,
  upsertMistake,
} from '../db/storage';
import { explainQuestionWithAI } from '../services/geminiService';
import { playAudioScript, stopTts } from '../utils/ttsEngine';
import { DictationPracticeBox } from './DictationPracticeBox';
import { HighlightableMarkdown } from './HighlightableMarkdown';
import { LocalAudioPlayer } from './LocalAudioPlayer';
import { PrePartBriefing } from './PrePartBriefing';
import { ShortcutsModal } from './ShortcutsModal';

interface ExamRoomProps {
  exam: ExamSet;
  initialSession: ActiveSession;
  settings: UserSettings;
  savedFlashcards: Flashcard[];
  onSaveParaphraseToSrs: (entry: {
    sourcePhrase: string;
    targetPhrase: string;
    meaning: string;
    contextSentence?: string;
  }) => Promise<void>;
  onHideBriefingPart: (part: ToeicPart) => void;
  onUpdateExam: (updatedExam: ExamSet) => Promise<void>;
  onAttachAudioToExam: (exam: ExamSet, audioFile: File) => Promise<void>;
  onOpenApiKeyModal: () => void;
  onExit: () => void;
  onSubmitComplete: (
    attempt: ExamAttempt,
    activeGroups: QuestionGroup[],
    updatedExam: ExamSet
  ) => void;
}

interface FlatQuestionItem {
  question: Question;
  group: QuestionGroup;
  flatIndex: number;
}

export const ExamRoom: React.FC<ExamRoomProps> = ({
  exam,
  initialSession,
  settings,
  savedFlashcards,
  onSaveParaphraseToSrs,
  onHideBriefingPart,
  onUpdateExam,
  onAttachAudioToExam,
  onOpenApiKeyModal,
  onExit,
  onSubmitComplete,
}) => {
  const [liveExam, setLiveExam] = useState<ExamSet>(exam);

  useEffect(() => {
    setLiveExam(exam);
  }, [exam]);

  const activeGroups = useMemo(
    () => liveExam.groups.filter((g) => initialSession.selectedParts.includes(g.part)),
    [liveExam.groups, initialSession.selectedParts]
  );

  const flatQuestions: FlatQuestionItem[] = useMemo(() => {
    const items: FlatQuestionItem[] = [];
    for (const group of activeGroups) {
      for (const question of group.questions) {
        items.push({ question, group, flatIndex: items.length });
      }
    }
    return items;
  }, [activeGroups]);

  const [currentIndex, setCurrentIndex] = useState(
    Math.min(initialSession.currentIndex, Math.max(0, flatQuestions.length - 1))
  );
  const [answers, setAnswers] = useState<Record<string, AnswerOption>>(
    initialSession.answers
  );
  const [strikethroughs, setStrikethroughs] = useState<
    Record<string, AnswerOption[]>
  >(initialSession.strikethroughs);
  const [highlights, setHighlights] = useState<HighlightEntry[]>(
    initialSession.highlights
  );
  const [flaggedIds, setFlaggedIds] = useState<string[]>(initialSession.flaggedIds);
  const [remainingSeconds, setRemainingSeconds] = useState(
    initialSession.remainingSeconds
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(initialSession.elapsedSeconds);
  const [timeSpentPerQuestion, setTimeSpentPerQuestion] = useState<
    Record<string, number>
  >(initialSession.timeSpentPerQuestion);

  const [isPaused, setIsPaused] = useState(false);
  const [activePassageTab, setActivePassageTab] = useState(0);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [dismissedBriefingParts, setDismissedBriefingParts] = useState<ToeicPart[]>([]);
  const [revealedScriptGroupIds, setRevealedScriptGroupIds] = useState<string[]>([]);

  // TTS Playback + Line-Index A–B Loop + Dictation state
  const [ttsRate, setTtsRate] = useState<number>(settings.ttsRate || 1.0);
  const [isTtsPlaying, setIsTtsPlaying] = useState(false);
  const [activeScriptLineIdx, setActiveScriptLineIdx] = useState<number | null>(null);
  const [ttsLoopStart, setTtsLoopStart] = useState<number | null>(null);
  const [ttsLoopEnd, setTtsLoopEnd] = useState<number | null>(null);
  const [isTtsLoopActive, setIsTtsLoopActive] = useState(false);
  const [showDictation, setShowDictation] = useState(false);
  const ttsCancelRef = useRef<(() => void) | null>(null);

  // Practice-mode AI Explanation state (backed by IndexedDB cache)
  const [aiExplanations, setAiExplanations] = useState<Record<string, AIExplanation>>({});
  const [explainingQId, setExplainingQId] = useState<string | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);

  // Blob image resolution (for Part 1 imageBlobId stored in IndexedDB)
  const [resolvedBlobImageUrl, setResolvedBlobImageUrl] = useState<string | null>(null);

  const startedAtRef = useRef<number>(Date.now() - initialSession.elapsedSeconds * 1000);
  const currentItem = flatQuestions[currentIndex];
  const currentGroup = currentItem?.group;
  const currentQuestion = currentItem?.question;

  const savedSourceSet = useMemo(
    () => new Set(savedFlashcards.map((f) => f.sourcePhrase.toLowerCase())),
    [savedFlashcards]
  );

  // Reset passage tab, dictation & stop TTS when changing group
  const prevGroupIdRef = useRef<string | undefined>(currentGroup?.id);
  useEffect(() => {
    if (prevGroupIdRef.current !== currentGroup?.id) {
      prevGroupIdRef.current = currentGroup?.id;
      setActivePassageTab(0);
      ttsCancelRef.current?.();
      ttsCancelRef.current = null;
      setIsTtsPlaying(false);
      setActiveScriptLineIdx(null);
      setTtsLoopStart(null);
      setTtsLoopEnd(null);
      setIsTtsLoopActive(false);
      setShowDictation(false);
    }
  }, [currentGroup?.id]);

  // Load cached AI explanation for currentQuestion in Practice Mode
  useEffect(() => {
    if (!currentQuestion || currentQuestion.explanation || aiExplanations[currentQuestion.id]) {
      return;
    }
    let active = true;
    void getCachedExplanation(currentQuestion.id).then((cached) => {
      if (active && cached) {
        setAiExplanations((prev) => ({ ...prev, [currentQuestion.id]: cached }));
      }
    });
    return () => {
      active = false;
    };
  }, [currentQuestion, aiExplanations]);

  // Clear explainError when switching questions
  useEffect(() => {
    setExplainError(null);
  }, [currentQuestion?.id]);

  // Handlers for LocalAudioPlayer group timestamps & AI transcript extraction
  const handleUpdateGroupTiming = useCallback(
    (groupId: string, startTime?: number, endTime?: number) => {
      setLiveExam((prev) => {
        const updated: ExamSet = {
          ...prev,
          groups: prev.groups.map((g) =>
            g.id === groupId
              ? { ...g, audioStartTime: startTime, audioEndTime: endTime }
              : g
          ),
        };
        void onUpdateExam(updated);
        return updated;
      });
    },
    [onUpdateExam]
  );

  const handleTranscriptExtracted = useCallback(
    (groupId: string, script: AudioScriptLine[]) => {
      setLiveExam((prev) => {
        const updated: ExamSet = {
          ...prev,
          groups: prev.groups.map((g) =>
            g.id === groupId ? { ...g, audioScript: script } : g
          ),
        };
        void onUpdateExam(updated);
        return updated;
      });
      setRevealedScriptGroupIds((prev) =>
        prev.includes(groupId) ? prev : [...prev, groupId]
      );
    },
    [onUpdateExam]
  );

  const handleExplainCurrentQuestion = useCallback(
    async (forceRefresh = false) => {
      if (!currentQuestion || !currentGroup) return;
      if (!settings.apiKey.trim()) {
        setExplainError('Chưa có Gemini API Key. Hãy nhập API Key để AI giải thích câu này.');
        return;
      }
      setExplainError(null);
      setExplainingQId(currentQuestion.id);
      try {
        const { explanation } = await explainQuestionWithAI(settings.apiKey, {
          part: currentGroup.part,
          question: currentQuestion,
          userWrongAnswer: answers[currentQuestion.id],
          passageTitle: currentGroup.passageTitle,
          passages: currentGroup.passages,
          audioScript: currentGroup.audioScript,
          forceRefresh,
        });
        setAiExplanations((prev) => ({ ...prev, [currentQuestion.id]: explanation }));
      } catch (err) {
        setExplainError(err instanceof Error ? err.message : 'Lỗi gọi AI giải thích.');
      } finally {
        setExplainingQId(null);
      }
    },
    [currentQuestion, currentGroup, settings.apiKey, answers]
  );

  // Resolve imageBlobId if present on currentGroup
  useEffect(() => {
    let objectUrl: string | null = null;
    let active = true;

    async function loadBlob() {
      if (!currentGroup?.imageBlobId) {
        setResolvedBlobImageUrl(null);
        return;
      }
      const record = await getMediaBlob(currentGroup.imageBlobId);
      if (active && record?.blob) {
        objectUrl = URL.createObjectURL(record.blob);
        setResolvedBlobImageUrl(objectUrl);
      }
    }

    loadBlob();
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [currentGroup?.imageBlobId]);

  // Clean up TTS on unmount
  useEffect(() => {
    return () => {
      ttsCancelRef.current?.();
      stopTts();
    };
  }, []);

  // Build snapshot helper for auto-save
  const latestStateRef = useRef({
    currentIndex,
    answers,
    strikethroughs,
    highlights,
    flaggedIds,
    remainingSeconds,
    elapsedSeconds,
    timeSpentPerQuestion,
  });

  latestStateRef.current = {
    currentIndex,
    answers,
    strikethroughs,
    highlights,
    flaggedIds,
    remainingSeconds,
    elapsedSeconds,
    timeSpentPerQuestion,
  };

  const persistSessionNow = useCallback(() => {
    const s = latestStateRef.current;
    void saveActiveSession({
      examId: exam.id,
      examTitle: exam.title,
      selectedParts: initialSession.selectedParts,
      mode: initialSession.mode,
      currentIndex: s.currentIndex,
      answers: s.answers,
      strikethroughs: s.strikethroughs,
      highlights: s.highlights,
      flaggedIds: s.flaggedIds,
      remainingSeconds: s.remainingSeconds,
      elapsedSeconds: s.elapsedSeconds,
      timeSpentPerQuestion: s.timeSpentPerQuestion,
    });
  }, [exam.id, exam.title, initialSession.selectedParts, initialSession.mode]);

  // Auto-save whenever user interacts
  useEffect(() => {
    persistSessionNow();
  }, [
    currentIndex,
    answers,
    strikethroughs,
    highlights,
    flaggedIds,
    persistSessionNow,
  ]);

  // Submit handler
  const handleFinalizeSubmit = useCallback(async () => {
    ttsCancelRef.current?.();
    stopTts();

    const s = latestStateRef.current;
    const computed = calculateExamResults(
      activeGroups,
      s.answers,
      s.timeSpentPerQuestion,
      exam.category
    );

    const attempt: ExamAttempt = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      examId: exam.id,
      examTitle: exam.title,
      category: exam.category,
      selectedParts: initialSession.selectedParts,
      mode: initialSession.mode,
      startedAt: startedAtRef.current,
      completedAt: Date.now(),
      answers: s.answers,
      timeSpentPerQuestion: s.timeSpentPerQuestion,
      flaggedIds: s.flaggedIds,
      partStats: computed.partStats,
      etsScore: computed.etsScore,
    };

    await saveAttempt(attempt);

    // Automatically record mistakes (including imageBlobId, audioStartTime, audioEndTime per SPEC #5)
    for (const group of activeGroups) {
      for (const q of group.questions) {
        const chosen = s.answers[q.id];
        const resolvedExp = aiExplanations[q.id] ?? q.explanation;
        if (chosen && chosen !== q.correctAnswer) {
          await upsertMistake({
            id: `m_${liveExam.id}_${q.id}`,
            questionId: q.id,
            examId: liveExam.id,
            part: group.part,
            questionSnapshot: resolvedExp ? { ...q, explanation: resolvedExp } : q,
            groupContextSnapshot: {
              passageTitle: group.passageTitle,
              passages: group.passages,
              audioScript: group.audioScript,
              imageUrl: group.imageUrl,
              imageBlobId: group.imageBlobId,
              audioStartTime: group.audioStartTime,
              audioEndTime: group.audioEndTime,
            },
            userWrongAnswer: chosen,
            errorTag: resolvedExp?.errorTag,
            explanation: resolvedExp,
            resolved: false,
            wrongCount: 1,
            lastWrongAt: Date.now(),
          });
        }
      }
    }

    await clearActiveSession();
    onSubmitComplete(attempt, activeGroups, liveExam);
  }, [
    activeGroups,
    aiExplanations,
    exam,
    liveExam,
    initialSession.mode,
    initialSession.selectedParts,
    onSubmitComplete,
  ]);

  // Global countdown + per-question stopwatch
  useEffect(() => {
    if (isPaused || showSubmitConfirm || !currentQuestion) return;

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (initialSession.mode === 'exam') {
            window.clearInterval(timer);
            void handleFinalizeSubmit();
          }
          return 0;
        }
        return prev - 1;
      });

      setTimeSpentPerQuestion((prev) => ({
        ...prev,
        [currentQuestion.id]: (prev[currentQuestion.id] ?? 0) + 1,
      }));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isPaused, showSubmitConfirm, currentQuestion, initialSession.mode, handleFinalizeSubmit]);

  // Periodic auto-save every 5 seconds for timer accuracy
  useEffect(() => {
    const autosave = window.setInterval(() => {
      persistSessionNow();
    }, 5000);
    return () => window.clearInterval(autosave);
  }, [persistSessionNow]);

  // TTS helpers (with optional line-index A–B loop)
  const startPlayingScriptFrom = useCallback(
    (
      startIdx: number,
      overrideRange?: { endIndex?: number; loop?: boolean }
    ) => {
      const script = currentGroup?.audioScript;
      if (!script || script.length === 0) return;

      ttsCancelRef.current?.();
      setIsTtsPlaying(true);

      const useLoop = overrideRange
        ? Boolean(overrideRange.loop)
        : isTtsLoopActive && ttsLoopStart !== null && ttsLoopEnd !== null;
      const effectiveStart =
        overrideRange !== undefined
          ? startIdx
          : useLoop && ttsLoopStart !== null
            ? ttsLoopStart
            : startIdx;
      const effectiveEnd =
        overrideRange !== undefined
          ? overrideRange.endIndex
          : useLoop && ttsLoopEnd !== null
            ? ttsLoopEnd
            : undefined;

      ttsCancelRef.current = playAudioScript(
        script,
        effectiveStart,
        ttsRate,
        {
          onLineStart: (idx) => setActiveScriptLineIdx(idx),
          onComplete: () => {
            setIsTtsPlaying(false);
            setActiveScriptLineIdx(null);
          },
          onError: () => {
            setIsTtsPlaying(false);
            setActiveScriptLineIdx(null);
          },
        },
        { endIndex: effectiveEnd, loop: useLoop }
      );
    },
    [currentGroup?.audioScript, ttsRate, isTtsLoopActive, ttsLoopStart, ttsLoopEnd]
  );

  const togglePlayTts = useCallback(() => {
    if (isTtsPlaying) {
      ttsCancelRef.current?.();
      ttsCancelRef.current = null;
      setIsTtsPlaying(false);
    } else {
      startPlayingScriptFrom(activeScriptLineIdx ?? 0);
    }
  }, [isTtsPlaying, activeScriptLineIdx, startPlayingScriptFrom]);

  const stepBackTtsLine = useCallback(() => {
    const script = currentGroup?.audioScript;
    if (!script || script.length === 0) return;
    const prevIdx = Math.max(0, (activeScriptLineIdx ?? 1) - 1);
    startPlayingScriptFrom(prevIdx, { loop: false });
  }, [currentGroup?.audioScript, activeScriptLineIdx, startPlayingScriptFrom]);

  // Selection, Strikethrough, Flag, Highlight actions
  const selectAnswer = useCallback(
    (option: AnswerOption) => {
      if (!currentQuestion || isPaused) return;
      if (option === 'D' && currentQuestion.options.D === undefined) return;
      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: option }));
    },
    [currentQuestion, isPaused]
  );

  const toggleStrikethrough = useCallback(
    (questionId: string, option: AnswerOption) => {
      setStrikethroughs((prev) => {
        const list = prev[questionId] ?? [];
        const exists = list.includes(option);
        return {
          ...prev,
          [questionId]: exists ? list.filter((o) => o !== option) : [...list, option],
        };
      });
    },
    []
  );

  const toggleFlag = useCallback((questionId: string) => {
    setFlaggedIds((prev) =>
      prev.includes(questionId)
        ? prev.filter((id) => id !== questionId)
        : [...prev, questionId]
    );
  }, []);

  const handleAddHighlights = useCallback((entries: Omit<HighlightEntry, 'id'>[]) => {
    const stamped: HighlightEntry[] = entries.map((e, i) => ({
      ...e,
      id: `hl_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
    }));
    setHighlights((prev) => [...prev, ...stamped]);
  }, []);

  const handleRemoveHighlight = useCallback((id: string) => {
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const handleClearPassageHighlights = useCallback(
    (groupId: string, passageIndex: number) => {
      setHighlights((prev) =>
        prev.filter((h) => !(h.groupId === groupId && h.passageIndex === passageIndex))
      );
    },
    []
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (showShortcuts) setShowShortcuts(false);
        if (showSubmitConfirm) setShowSubmitConfirm(false);
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((s) => !s);
        return;
      }

      if (showShortcuts || showSubmitConfirm || isPaused || !currentQuestion) return;

      const keyUpper = e.key.toUpperCase();
      if (keyUpper === 'A' || e.key === '1') {
        e.preventDefault();
        selectAnswer('A');
      } else if (keyUpper === 'B' || e.key === '2') {
        e.preventDefault();
        selectAnswer('B');
      } else if (keyUpper === 'C' || e.key === '3') {
        e.preventDefault();
        selectAnswer('C');
      } else if (keyUpper === 'D' || e.key === '4') {
        if (currentQuestion.options.D !== undefined) {
          e.preventDefault();
          selectAnswer('D');
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentIndex((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentIndex((i) => Math.min(flatQuestions.length - 1, i + 1));
      } else if (keyUpper === 'F') {
        e.preventDefault();
        toggleFlag(currentQuestion.id);
      } else if (
        e.code === 'Space' &&
        currentGroup &&
        isListeningPart(currentGroup.part) &&
        !liveExam.audioBlobId
      ) {
        e.preventDefault();
        togglePlayTts();
      } else if (
        keyUpper === 'J' &&
        currentGroup &&
        isListeningPart(currentGroup.part) &&
        !liveExam.audioBlobId
      ) {
        e.preventDefault();
        stepBackTtsLine();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showShortcuts,
    showSubmitConfirm,
    isPaused,
    currentQuestion,
    currentGroup,
    liveExam.audioBlobId,
    flatQuestions.length,
    selectAnswer,
    toggleFlag,
    togglePlayTts,
    stepBackTtsLine,
  ]);

  if (!currentItem || !currentGroup || !currentQuestion) {
    return (
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center">
        <p className="text-slate-600 dark:text-slate-400">Không tìm thấy câu hỏi nào trong các Part đã chọn.</p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Quay lại danh sách đề
        </button>
      </div>
    );
  }

  const partRule = PART_PACING_RULES[currentGroup.part];
  const currentQSeconds = timeSpentPerQuestion[currentQuestion.id] ?? 0;
  const isSoftPacingExceeded = currentQSeconds >= partRule.softAlertSeconds;
  const isFlagged = flaggedIds.includes(currentQuestion.id);
  const chosenAnswer = answers[currentQuestion.id];
  const isPracticeAnswered = initialSession.mode === 'practice' && Boolean(chosenAnswer);
  const isScriptManuallyRevealed = revealedScriptGroupIds.includes(currentGroup.id);

  // SPEC #2: Strictly hide Part 1 option text & Part 2 question+option text during active testing!
  const hidePart1Text =
    currentGroup.part === 1 && !isPracticeAnswered && !isScriptManuallyRevealed;
  const hidePart2Text =
    currentGroup.part === 2 && !isPracticeAnswered && !isScriptManuallyRevealed;

  const shouldShowBriefing =
    !settings.hideBriefingParts.includes(currentGroup.part) &&
    !dismissedBriefingParts.includes(currentGroup.part);

  const answeredCount = Object.keys(answers).length;
  const optionKeys: AnswerOption[] =
    currentQuestion.options.D !== undefined ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];

  const hasLeftColumnMedia =
    isListeningPart(currentGroup.part) ||
    (currentGroup.passages && currentGroup.passages.length > 0);

  const photoSrc = resolvedBlobImageUrl || currentGroup.imageUrl;

  const globalTimerTone =
    remainingSeconds <= 120
      ? 'bg-rose-100 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
      : remainingSeconds <= 300
        ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800'
        : 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700';

  return (
    <div className="space-y-4 pb-24 lg:pb-8">
      {/* Top Exam Control Bar (iPhone notch-safe & compact on 414px) */}
      <div className="sticky safe-sticky-exam z-30 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-3 sm:px-4 py-2.5 sm:py-3 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              persistSessionNow();
              ttsCancelRef.current?.();
              stopTts();
              onExit();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            title="Thoát tạm thời (bài làm đã được tự động lưu)"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Lưu & Thoát
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold uppercase ${
                  initialSession.mode === 'practice'
                    ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                }`}
              >
                {initialSession.mode === 'practice' ? 'Practice Mode' : 'Exam Mode'}
              </span>
              <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                {exam.title}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Đã làm <b>{answeredCount}/{flatQuestions.length}</b> câu • Tự động lưu nháp (Auto-save)
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Global Countdown Timer */}
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold ${globalTimerTone}`}
          >
            <Timer className="h-4 w-4" />
            {formatDurationClock(remainingSeconds)}
          </div>

          {/* Pause Button (Practice Mode only) */}
          {initialSession.mode === 'practice' && (
            <button
              type="button"
              onClick={() => {
                if (!isPaused) {
                  ttsCancelRef.current?.();
                  setIsTtsPlaying(false);
                }
                setIsPaused((p) => !p);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5 text-emerald-500" />
                  Tiếp tục
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Tạm dừng
                </>
              )}
            </button>
          )}

          {/* Keyboard Shortcuts button (desktop only) */}
          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Phím tắt (?)"
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span>Phím tắt</span>
          </button>

          {/* Submit Exam button */}
          <button
            type="button"
            onClick={() => setShowSubmitConfirm(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <Send className="h-3.5 w-3.5" />
            Nộp bài
          </button>
        </div>
      </div>

      {/* Pre-Part Briefing Banner */}
      {shouldShowBriefing && (
        <PrePartBriefing
          part={currentGroup.part}
          onDismiss={() =>
            setDismissedBriefingParts((prev) => [...prev, currentGroup.part])
          }
          onHidePermanently={(part) => {
            onHideBriefingPart(part);
            setDismissedBriefingParts((prev) => [...prev, part]);
          }}
        />
      )}

      {/* Pause Overlay (Practice Mode) */}
      {isPaused ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400">
            <Pause className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
            Đang tạm dừng bài luyện tập
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Cả đồng hồ tổng và đồng hồ từng câu đã được dừng lại. Nháp bài của bạn vẫn an toàn trong IndexedDB.
          </p>
          <button
            type="button"
            onClick={() => setIsPaused(false)}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Play className="h-4 w-4 fill-current" />
            Tiếp tục làm bài
          </button>
        </div>
      ) : (
        /* Main 2-Column Exam Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: Media / Audio / Passage (for Part 1,2,3,4,6,7) */}
          {hasLeftColumnMedia && (
            <div className="lg:col-span-7 space-y-4">
              {/* Group Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-200">
                  {isListeningPart(currentGroup.part) ? (
                    <Headphones className="h-3.5 w-3.5 text-sky-500" />
                  ) : (
                    <BookOpen className="h-3.5 w-3.5 text-violet-500" />
                  )}
                  {currentGroup.passageTitle || partRule.label}
                </span>
              </div>

              {/* Listening Source #1: Local MP3 Audio Player (ETS/YBM/TNT attached MP3) */}
              {isListeningPart(currentGroup.part) && liveExam.audioBlobId && (
                <LocalAudioPlayer
                  audioBlobId={liveExam.audioBlobId}
                  group={currentGroup}
                  apiKey={settings.apiKey}
                  onUpdateGroupTiming={handleUpdateGroupTiming}
                  onTranscriptExtracted={handleTranscriptExtracted}
                  onAttachAudioFile={(file) => onAttachAudioToExam(liveExam, file)}
                  onOpenApiKeyModal={onOpenApiKeyModal}
                  strictExamMode={Boolean(initialSession.strictListeningExam)}
                  keyboardActive={!isPaused && !showShortcuts && !showSubmitConfirm}
                />
              )}

              {/* Listening Source #2: TTS Player + Line-Index A–B Loop + Interactive Transcript + Dictation */}
              {isListeningPart(currentGroup.part) && currentGroup.audioScript && currentGroup.audioScript.length > 0 && (
                <div className="rounded-2xl border border-sky-200 dark:border-sky-900/60 bg-gradient-to-br from-sky-50/80 to-white dark:from-sky-950/30 dark:to-slate-900 p-4 shadow-sm space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={togglePlayTts}
                        className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-sky-700 transition-colors"
                      >
                        {isTtsPlaying ? (
                          <>
                            <Square className="h-3.5 w-3.5 fill-current" />
                            Dừng {!liveExam.audioBlobId ? '(Space)' : ''}
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 fill-current" />
                            Phát TTS {!liveExam.audioBlobId ? '(Space)' : ''}
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={stepBackTtsLine}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                        title="Lùi 1 câu thoại (Phím J)"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Lùi 1 câu
                      </button>

                      <button
                        type="button"
                        onClick={() => startPlayingScriptFrom(0, { loop: false })}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        Nghe từ đầu
                      </button>
                    </div>

                    {/* Speed selector */}
                    <div className="flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-1 text-xs">
                      {[0.8, 1.0, 1.2].map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setTtsRate(r)}
                          className={`rounded-lg px-2 py-1 font-mono font-semibold transition-colors ${
                            ttsRate === r
                              ? 'bg-sky-600 text-white'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                          }`}
                        >
                          {r.toFixed(1)}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Line-Index A–B Loop Bar for TTS */}
                  {currentGroup.audioScript.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1 border-t border-sky-200/60 dark:border-sky-900/50">
                      <span className="inline-flex items-center gap-1 font-bold text-slate-600 dark:text-slate-300">
                        <Repeat className={`h-3.5 w-3.5 ${isTtsLoopActive ? 'text-amber-500' : 'text-slate-400'}`} />
                        Lặp dòng thoại A–B:
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = activeScriptLineIdx ?? 0;
                          setTtsLoopStart(idx);
                          if (ttsLoopEnd !== null && ttsLoopEnd < idx) setTtsLoopEnd(idx);
                        }}
                        className={`rounded-lg border px-2 py-0.5 font-semibold ${
                          ttsLoopStart !== null
                            ? 'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Đặt A {ttsLoopStart !== null ? `(Câu #${ttsLoopStart + 1})` : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const idx = activeScriptLineIdx ?? currentGroup.audioScript!.length - 1;
                          const a = ttsLoopStart !== null && ttsLoopStart <= idx ? ttsLoopStart : 0;
                          setTtsLoopStart(a);
                          setTtsLoopEnd(idx);
                          setIsTtsLoopActive(true);
                          startPlayingScriptFrom(a, { endIndex: idx, loop: true });
                        }}
                        className={`rounded-lg border px-2 py-0.5 font-semibold ${
                          ttsLoopEnd !== null
                            ? 'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        Đặt B {ttsLoopEnd !== null ? `(Câu #${ttsLoopEnd + 1})` : ''}
                      </button>
                      {ttsLoopStart !== null && ttsLoopEnd !== null && (
                        <button
                          type="button"
                          onClick={() => {
                            if (isTtsLoopActive) {
                              setIsTtsLoopActive(false);
                              ttsCancelRef.current?.();
                              setIsTtsPlaying(false);
                            } else {
                              setIsTtsLoopActive(true);
                              startPlayingScriptFrom(ttsLoopStart, {
                                endIndex: ttsLoopEnd,
                                loop: true,
                              });
                            }
                          }}
                          className={`rounded-lg px-2 py-0.5 font-bold ${
                            isTtsLoopActive
                              ? 'bg-amber-500 text-white'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          {isTtsLoopActive ? 'Đang lặp A–B' : 'Bật lặp'}
                        </button>
                      )}
                      {(ttsLoopStart !== null || ttsLoopEnd !== null) && (
                        <button
                          type="button"
                          onClick={() => {
                            setTtsLoopStart(null);
                            setTtsLoopEnd(null);
                            setIsTtsLoopActive(false);
                          }}
                          className="text-slate-400 hover:text-rose-600 px-1 font-semibold"
                        >
                          Xóa
                        </button>
                      )}
                    </div>
                  )}

                  {/* Speaking status */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                    <div className="flex items-center gap-1.5">
                      <Volume2
                        className={`h-4 w-4 ${
                          isTtsPlaying ? 'text-sky-500 animate-pulse' : 'text-slate-400'
                        }`}
                      />
                      {isTtsPlaying && activeScriptLineIdx !== null ? (
                        <span>
                          Đang phát lượt thoại{' '}
                          <b>
                            {activeScriptLineIdx + 1}/{currentGroup.audioScript.length}
                          </b>{' '}
                          ({currentGroup.audioScript[activeScriptLineIdx]?.accent ?? 'US'})
                        </span>
                      ) : (
                        <span>
                          Web Speech TTS đa giọng chuẩn ETS ({currentGroup.audioScript.length} lượt thoại)
                        </span>
                      )}
                    </div>

                    {/* Practice mode allows toggling script reveal & Dictation */}
                    {initialSession.mode === 'practice' && (
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            ttsCancelRef.current?.();
                            setIsTtsPlaying(false);
                            setShowDictation((d) => !d);
                          }}
                          className="inline-flex items-center gap-1 font-bold text-violet-600 dark:text-violet-400 hover:underline"
                        >
                          <Headphones className="h-3.5 w-3.5" />
                          {showDictation ? 'Đóng Dictation' : 'Chép chính tả (Dictation)'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedScriptGroupIds((prev) =>
                              prev.includes(currentGroup.id)
                                ? prev.filter((id) => id !== currentGroup.id)
                                : [...prev, currentGroup.id]
                            )
                          }
                          className="inline-flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          {isScriptManuallyRevealed ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              Ẩn Script
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              Hiện Script (Practice)
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Dictation Mode Box */}
                  {showDictation && (
                    <DictationPracticeBox
                      lines={currentGroup.audioScript}
                      defaultRate={Math.min(1.0, ttsRate)}
                      onClose={() => setShowDictation(false)}
                    />
                  )}

                  {/* Interactive Transcript (visible after answering in Practice mode or when manually revealed) */}
                  {(isPracticeAnswered || isScriptManuallyRevealed) && (
                    <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/60 p-3 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Interactive Transcript (Bấm vào câu bất kỳ để nghe từ câu đó)
                      </div>
                      {currentGroup.audioScript.map((line, idx) => {
                        const inLoop =
                          ttsLoopStart !== null &&
                          ttsLoopEnd !== null &&
                          idx >= ttsLoopStart &&
                          idx <= ttsLoopEnd;
                        return (
                          <button
                            key={line.id}
                            type="button"
                            onClick={() => startPlayingScriptFrom(idx, { loop: false })}
                            className={`w-full text-left rounded-lg px-2.5 py-1.5 text-xs leading-relaxed transition-colors ${
                              activeScriptLineIdx === idx
                                ? 'bg-sky-100 dark:bg-sky-900/50 text-sky-950 dark:text-sky-100 font-medium'
                                : inLoop
                                  ? 'bg-amber-50 dark:bg-amber-950/30 text-slate-800 dark:text-slate-200'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="font-mono text-[10px] text-slate-400 mr-1.5">
                              #{idx + 1}
                            </span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400 mr-1.5">
                              {line.speaker}
                              {line.accent ? ` (${line.accent})` : ''}:
                            </span>
                            {line.text}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Part 1 Photograph */}
              {currentGroup.part === 1 && photoSrc && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 shadow-sm">
                  <img
                    src={photoSrc}
                    alt={`Part 1 Photograph — Question ${currentQuestion.number}`}
                    className="w-full max-h-[420px] object-contain rounded-xl bg-slate-100 dark:bg-slate-800"
                  />
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                    <span>Ảnh câu #{currentQuestion.number}</span>
                    {hidePart1Text && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                        <EyeOff className="h-3 w-3" />
                        Chuẩn thi thật: Đang ẩn 4 câu mô tả A–D
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Part 2 Listening Focus Placeholder */}
              {currentGroup.part === 2 && !isPracticeAnswered && !isScriptManuallyRevealed && (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 p-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
                    <Headphones className="h-6 w-6" />
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">
                    Chế độ thi thật Part 2 (Question-Response)
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                    Văn bản câu hỏi và 3 đáp án <b>(A), (B), (C)</b> đang được ẩn để rèn phản xạ nghe chuẩn ETS. Bấm <b>Space</b> để nghe audio, tập trung 100% vào 3 từ đầu tiên!
                  </p>
                </div>
              )}

              {/* Part 3/4 Graphics & Part 6/7 Passages with Multi-Doc Tabs + Safe Multi-Node Highlighting */}
              {currentGroup.passages && currentGroup.passages.length > 0 && (
                <div className="space-y-3">
                  {currentGroup.passages.length > 1 && (
                    <div className="flex flex-wrap gap-1.5">
                      {currentGroup.passages.map((p, idx) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setActivePassageTab(idx)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                            activePassageTab === idx
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <HighlightableMarkdown
                    content={
                      currentGroup.passages[activePassageTab]?.content ??
                      currentGroup.passages[0].content
                    }
                    groupId={currentGroup.id}
                    passageIndex={activePassageTab}
                    highlights={highlights}
                    onAddHighlights={handleAddHighlights}
                    onRemoveHighlight={handleRemoveHighlight}
                    onClearPassageHighlights={handleClearPassageHighlights}
                  />
                </div>
              )}
            </div>
          )}

          {/* RIGHT COLUMN: Question Card + Options + Palette */}
          <div className={hasLeftColumnMedia ? 'lg:col-span-5 space-y-4' : 'lg:col-span-8 lg:col-start-3 space-y-4'}>
            {/* Active Question Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-4">
              {/* Question Top Metadata + Soft Pacing Alert + Flag */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-lg bg-indigo-600 px-2 text-xs font-extrabold text-white">
                    #{currentQuestion.number}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Part {currentGroup.part} • Câu {currentIndex + 1}/{flatQuestions.length}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Soft Pacing Stopwatch */}
                  <div
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                      isSoftPacingExceeded
                        ? 'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                    title={
                      isSoftPacingExceeded
                        ? `Đã vượt mốc cảnh báo mềm (${partRule.softAlertSeconds}s) — cân nhắc gắn cờ (F) và chuyển câu!`
                        : `Mục tiêu 800+: ≤ ${partRule.targetSeconds}s/câu`
                    }
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {currentQSeconds}s
                    {isSoftPacingExceeded && (
                      <span className="ml-1 font-sans text-[10px] font-bold">
                        • Quá giờ!
                      </span>
                    )}
                  </div>

                  {/* Flag Button */}
                  <button
                    type="button"
                    onClick={() => toggleFlag(currentQuestion.id)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      isFlagged
                        ? 'border-amber-400 bg-amber-100 text-amber-900 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    title="Gắn cờ câu phân vân (Phím F)"
                  >
                    <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
                    {isFlagged ? 'Đã gắn cờ' : 'Gắn cờ'}
                  </button>
                </div>
              </div>

              {/* Soft Pacing Reminder Banner */}
              {isSoftPacingExceeded && !isPracticeAnswered && (
                <div className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>
                    Bạn đã dừng ở câu này <b>{currentQSeconds}s</b> (ngưỡng Part {currentGroup.part}: {partRule.softAlertSeconds}s). Hãy khoanh phương án khả dĩ nhất, bấm <b>F</b> gắn cờ rồi đi tiếp để bảo toàn điểm 800+!
                  </span>
                </div>
              )}

              {/* Question Prompt */}
              <div className="text-[15px] font-medium leading-relaxed text-slate-900 dark:text-slate-100 whitespace-pre-line">
                {hidePart2Text ? (
                  <span className="italic text-slate-500 dark:text-slate-400 text-sm">
                    [Ẩn câu hỏi Part 2 chuẩn thi thật — Bấm Space để nghe audio rồi chọn A, B hoặc C]
                  </span>
                ) : (
                  currentQuestion.text
                )}
              </div>

              {/* Answer Options (A, B, C, and optional D) */}
              <div className="space-y-2.5">
                {optionKeys.map((opt) => {
                  const rawOptionText = currentQuestion.options[opt] ?? '';
                  const isSelected = chosenAnswer === opt;
                  const isStruck = (strikethroughs[currentQuestion.id] ?? []).includes(opt);
                  const isCorrectOption = currentQuestion.correctAnswer === opt;

                  let cardStyle =
                    'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-slate-900 hover:border-indigo-300 dark:hover:border-indigo-600';

                  if (isPracticeAnswered) {
                    if (isCorrectOption) {
                      cardStyle =
                        'border-emerald-500 bg-emerald-50/90 dark:bg-emerald-950/40 ring-1 ring-emerald-500/40';
                    } else if (isSelected && !isCorrectOption) {
                      cardStyle =
                        'border-rose-500 bg-rose-50/90 dark:bg-rose-950/40 ring-1 ring-rose-500/40';
                    }
                  } else if (isSelected) {
                    cardStyle =
                      'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50 ring-2 ring-indigo-500/25';
                  }

                  const displayOptionText =
                    hidePart1Text || hidePart2Text
                      ? `Phương án (${opt}) — Nghe audio để chọn`
                      : rawOptionText;

                  return (
                    <div
                      key={opt}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        toggleStrikethrough(currentQuestion.id, opt);
                      }}
                      className={`group relative flex min-h-[50px] items-center justify-between gap-2 rounded-xl border p-3.5 sm:p-3 transition-all active:scale-[0.99] cursor-pointer ${cardStyle}`}
                      onClick={() => selectAnswer(opt)}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className={`flex h-8 w-8 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                            isPracticeAnswered && isCorrectOption
                              ? 'bg-emerald-600 text-white'
                              : isPracticeAnswered && isSelected && !isCorrectOption
                                ? 'bg-rose-600 text-white'
                                : isSelected
                                  ? 'bg-indigo-600 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {opt}
                        </span>
                        <span
                          className={`text-sm leading-relaxed pt-1 sm:pt-0.5 ${
                            isStruck
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : hidePart1Text || hidePart2Text
                                ? 'italic text-slate-500 dark:text-slate-400'
                                : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {displayOptionText}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {isPracticeAnswered && isCorrectOption && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        )}
                        {isPracticeAnswered && isSelected && !isCorrectOption && (
                          <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400" />
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleStrikethrough(currentQuestion.id, opt);
                          }}
                          className={`rounded-lg p-2 sm:p-1 transition-opacity ${
                            isStruck
                              ? 'opacity-100 text-amber-600 bg-amber-100 dark:bg-amber-950/60'
                              : 'opacity-70 sm:opacity-0 sm:group-hover:opacity-100 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                          title="Gạch bỏ đáp án loại trừ"
                        >
                          <Strikethrough className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center justify-between">
                <span>Mẹo: Click chuột phải lên đáp án để gạch loại trừ nhanh</span>
                <span>Phím tắt: A/B/C{currentQuestion.options.D ? '/D' : ''} • ←/→</span>
              </div>

              {/* Instant Explanation in Practice Mode (with On-Demand Gemini AI & Cache) */}
              {isPracticeAnswered && (() => {
                const activeExplanation =
                  aiExplanations[currentQuestion.id] ?? currentQuestion.explanation;
                const isLoadingExp = explainingQId === currentQuestion.id;

                return (
                  <div
                    className={`rounded-xl border p-4 space-y-2.5 text-xs sm:text-sm ${
                      chosenAnswer === currentQuestion.correctAnswer
                        ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900/60 dark:bg-emerald-950/25'
                        : 'border-rose-200 bg-rose-50/70 dark:border-rose-900/60 dark:bg-rose-950/25'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`font-bold ${
                          chosenAnswer === currentQuestion.correctAnswer
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {chosenAnswer === currentQuestion.correctAnswer
                          ? `Chính xác! Đáp án (${currentQuestion.correctAnswer})`
                          : `Chưa đúng — Bạn chọn (${chosenAnswer}), đáp án đúng là (${currentQuestion.correctAnswer})`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {activeExplanation?.errorTag && (
                          <span className="rounded-full bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            {activeExplanation.errorTag}
                          </span>
                        )}
                        {activeExplanation && (
                          <button
                            type="button"
                            disabled={isLoadingExp}
                            onClick={() => void handleExplainCurrentQuestion(true)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 disabled:opacity-50"
                            title="Gọi Gemini tạo lại lời giải mới"
                          >
                            <RefreshCw
                              className={`h-3 w-3 ${isLoadingExp ? 'animate-spin' : ''}`}
                            />
                            Tạo lại
                          </button>
                        )}
                      </div>
                    </div>

                    {activeExplanation ? (
                      <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                        <p>
                          <b className="text-slate-900 dark:text-white">Phân tích bẫy: </b>
                          {activeExplanation.trapAnalysis}
                        </p>
                        <p>
                          <b className="text-indigo-700 dark:text-indigo-300">
                            Công thức / Mẹo 10s:{' '}
                          </b>
                          {activeExplanation.formulaAndTips}
                        </p>
                        <p>
                          <b className="text-slate-900 dark:text-white">Dịch nghĩa: </b>
                          {activeExplanation.translation}
                        </p>
                        {activeExplanation.paraphrases.length > 0 && (
                          <div className="pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60 space-y-1.5">
                            <div className="font-semibold text-slate-900 dark:text-white">
                              Paraphrase quan trọng:
                            </div>
                            {activeExplanation.paraphrases.map((pp, idx) => {
                              const saved = savedSourceSet.has(pp.source.toLowerCase());
                              return (
                                <div
                                  key={idx}
                                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 dark:bg-slate-900/70 px-2.5 py-1.5"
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
                                      onSaveParaphraseToSrs({
                                        sourcePhrase: pp.source,
                                        targetPhrase: pp.target,
                                        meaning: pp.meaning,
                                        contextSentence: currentQuestion.text,
                                      })
                                    }
                                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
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
                                        <Plus className="h-3 w-3" /> Lưu Flashcard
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
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <span className="text-xs text-slate-600 dark:text-slate-400">
                          Chưa có lời giải sẵn cho câu này.
                        </span>
                        <button
                          type="button"
                          disabled={isLoadingExp}
                          onClick={() => void handleExplainCurrentQuestion(false)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                        >
                          {isLoadingExp ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              AI đang phân tích...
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

                    {explainError && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-rose-100/80 dark:bg-rose-950/60 px-3 py-1.5 text-xs text-rose-700 dark:text-rose-300">
                        <span>{explainError}</span>
                        {explainError.includes('API Key') && (
                          <button
                            type="button"
                            onClick={onOpenApiKeyModal}
                            className="rounded-md bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white"
                          >
                            Nhập API Key
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Prev / Next Navigation */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Câu trước
                </button>

                {currentIndex < flatQuestions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentIndex((i) => Math.min(flatQuestions.length - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:hover:bg-indigo-700"
                  >
                    Câu tiếp theo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowSubmitConfirm(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Hoàn thành & Nộp bài
                  </button>
                )}
              </div>
            </div>

            {/* Question Palette */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bảng câu hỏi ({answeredCount}/{flatQuestions.length})
                </h3>
                <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-indigo-600" /> Đã làm
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Gắn cờ ({flaggedIds.length})
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-6 xl:grid-cols-8 gap-1.5">
                {flatQuestions.map((item) => {
                  const qId = item.question.id;
                  const ans = answers[qId];
                  const isCurrent = item.flatIndex === currentIndex;
                  const flagged = flaggedIds.includes(qId);

                  let btnClass =
                    'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300';

                  if (ans) {
                    if (initialSession.mode === 'practice') {
                      btnClass =
                        ans === item.question.correctAnswer
                          ? 'border-emerald-500 bg-emerald-500 text-white'
                          : 'border-rose-500 bg-rose-500 text-white';
                    } else {
                      btnClass = 'border-indigo-600 bg-indigo-600 text-white';
                    }
                  }

                  return (
                    <button
                      key={qId}
                      type="button"
                      onClick={() => setCurrentIndex(item.flatIndex)}
                      className={`relative flex h-8 items-center justify-center rounded-lg border text-xs font-bold transition-all ${btnClass} ${
                        isCurrent ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                      }`}
                      title={`Câu #${item.question.number} (Part ${item.group.part})`}
                    >
                      {item.question.number}
                      {flagged && (
                        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Thumb-Friendly Mobile Bottom Bar for Exam Navigation (iPhone 11 Pro Max) */}
      {!isPaused && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg safe-pb">
          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => {
                setCurrentIndex((i) => Math.max(0, i - 1));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex h-11 items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-xs font-bold text-slate-700 dark:text-slate-200 active:scale-95 disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" /> Trước
            </button>

            <button
              type="button"
              onClick={() => toggleFlag(currentQuestion.id)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold active:scale-95 ${
                isFlagged
                  ? 'border-amber-400 bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Flag className={`h-3.5 w-3.5 ${isFlagged ? 'fill-current' : ''}`} />
              <span>
                #{currentQuestion.number} ({currentIndex + 1}/{flatQuestions.length})
              </span>
            </button>

            {currentIndex < flatQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() => {
                  setCurrentIndex((i) => Math.min(flatQuestions.length - 1, i + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex h-11 items-center gap-1 rounded-xl bg-indigo-600 px-4 text-xs font-extrabold text-white shadow-sm active:scale-95"
              >
                Tiếp <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="inline-flex h-11 items-center gap-1 rounded-xl bg-emerald-600 px-4 text-xs font-extrabold text-white shadow-sm active:scale-95"
              >
                <Send className="h-3.5 w-3.5" /> Nộp bài
              </button>
            )}
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts && <ShortcutsModal onClose={() => setShowShortcuts(false)} />}

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Xác nhận nộp bài?
            </h2>
            <div className="space-y-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-4 text-sm text-slate-700 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Số câu đã trả lời:</span>
                <b className="text-slate-900 dark:text-white">
                  {answeredCount} / {flatQuestions.length}
                </b>
              </div>
              <div className="flex justify-between">
                <span>Số câu chưa chọn đáp án:</span>
                <b className={flatQuestions.length - answeredCount > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600'}>
                  {flatQuestions.length - answeredCount}
                </b>
              </div>
              <div className="flex justify-between">
                <span>Số câu đang gắn cờ xem lại:</span>
                <b className="text-amber-600 dark:text-amber-400">{flaggedIds.length}</b>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Quay lại kiểm tra
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowSubmitConfirm(false);
                  void handleFinalizeSubmit();
                }}
                className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Chấm điểm ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
