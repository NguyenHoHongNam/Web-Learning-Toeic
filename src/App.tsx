import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookMarked,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Cloud,
  Database,
  Download,
  GraduationCap,
  KeyRound,
  Loader2,
  Moon,
  Share,
  Smartphone,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import type {
  ActiveSession,
  AppTab,
  CoreVocabItem,
  ExamAttempt,
  ExamSet,
  Flashcard,
  GrammarLesson,
  MistakeRecord,
  QuestionGroup,
  StudyProgress,
  ToeicPart,
  UserSettings,
} from './types/toeic';
import {
  clearActiveSession,
  deleteCustomLesson,
  deleteCustomVocab,
  deleteExam,
  deleteFlashcard,
  getActiveSession,
  getAllAttempts,
  getAllCustomLessons,
  getAllCustomVocab,
  getAllFlashcards,
  getAllMistakes,
  getStudyProgress,
  loadUserSettings,
  saveActiveSession,
  saveCustomLesson,
  saveCustomVocabBatch,
  saveExam,
  saveFlashcard,
  saveMediaBlob,
  saveStudyProgress,
  saveUserSettings,
  seedOfflineExams,
  updateMistake,
} from './db/storage';
import { OFFLINE_MOCK_EXAMS } from './data/offlineMockData';
import { CORE_VOCABULARY } from './data/studyCurriculum';
import { createNewFlashcard } from './utils/srsAlgorithm';
import { getTodayIsoDate, markTodayCompleted } from './utils/roadmapEngine';
import { getTodayAiUsage, type DailyAiUsageStats } from './utils/aiQuotaTracker';
import { checkAndFireDailyReminder } from './utils/reminderEngine';
import { isIosDevice, isStandalonePwa } from './utils/devicePlatform';
import { pushBackupToSupabase } from './services/supabaseSyncService';
import type { StudioMode } from './components/ExamImportStudio';
import { ExamHubView } from './components/ExamHubView';
import { StartExamModal } from './components/StartExamModal';
import { StudyCenterView, type StudyDeepLinkTarget } from './components/StudyCenterView';
import { ApiKeyModal } from './components/ApiKeyModal';

// Feature C: Code-split heavy views via React.lazy for fast mobile loading
const ExamImportStudio = lazy(() =>
  import('./components/ExamImportStudio').then((m) => ({ default: m.ExamImportStudio }))
);
const ExamRoom = lazy(() =>
  import('./components/ExamRoom').then((m) => ({ default: m.ExamRoom }))
);
const PdfAnswerSheetRoom = lazy(() =>
  import('./components/PdfAnswerSheetRoom').then((m) => ({ default: m.PdfAnswerSheetRoom }))
);
const ExamResultsView = lazy(() =>
  import('./components/ExamResultsView').then((m) => ({ default: m.ExamResultsView }))
);
const TacticsView = lazy(() =>
  import('./components/TacticsView').then((m) => ({ default: m.TacticsView }))
);
const RoadmapView = lazy(() =>
  import('./components/RoadmapView').then((m) => ({ default: m.RoadmapView }))
);
const MistakesAndSrsView = lazy(() =>
  import('./components/MistakesAndSrsView').then((m) => ({ default: m.MistakesAndSrsView }))
);
const BackupModal = lazy(() =>
  import('./components/BackupModal').then((m) => ({ default: m.BackupModal }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type ActiveScreen =
  | { view: 'tab' }
  | { view: 'import_studio'; initialMode?: StudioMode }
  | { view: 'exam_room'; exam: ExamSet; session: ActiveSession }
  | { view: 'exam_results'; exam: ExamSet; attempt: ExamAttempt; activeGroups: QuestionGroup[] };

const LazyFallback = () => (
  <div className="flex items-center justify-center gap-2 py-20 text-sm font-semibold text-slate-500 dark:text-slate-400">
    <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
    <span>Đang tải mô-đun...</span>
  </div>
);

export function App() {
  const [settings, setSettings] = useState<UserSettings>(() => loadUserSettings());
  const [activeTab, setActiveTab] = useState<AppTab>('study');
  const [screen, setScreen] = useState<ActiveScreen>({ view: 'tab' });

  // IndexedDB state
  const [exams, setExams] = useState<ExamSet[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [studyProgress, setStudyProgress] = useState<StudyProgress | null>(null);
  const [customVocab, setCustomVocab] = useState<CoreVocabItem[]>([]);
  const [customLessons, setCustomLessons] = useState<GrammarLesson[]>([]);
  const [isLoadingDb, setIsLoadingDb] = useState(true);

  // Live PWA / Quota / Reminder state
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [aiUsage, setAiUsage] = useState<DailyAiUsageStats>(() => getTodayAiUsage());
  const [cloudSyncing, setCloudSyncing] = useState(false);
  const [dismissedReminderBanner, setDismissedReminderBanner] = useState(false);

  // Modals & Drawer
  const [examToConfigure, setExamToConfigure] = useState<ExamSet | null>(null);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showTacticsDrawer, setShowTacticsDrawer] = useState(false);
  const [showIosInstallGuide, setShowIosInstallGuide] = useState(false);
  const [mistakesInitialSubTab, setMistakesInitialSubTab] = useState<'mistakes' | 'srs'>('mistakes');
  const [studyDeepLink, setStudyDeepLink] = useState<StudyDeepLinkTarget | null>(null);

  const canShowIosInstallHint = useMemo(
    () => isIosDevice() && !isStandalonePwa(),
    []
  );

  // Sync Dark/Light mode with <html class="dark">
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveUserSettings(settings);
  }, [settings]);

  // Listen to Online/Offline + PWA Install Prompt + AI Quota live updates
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onQuota = () => setAiUsage(getTodayAiUsage());
    const onBeforeInstall = (ev: Event) => {
      ev.preventDefault();
      setInstallPrompt(ev as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('toeic-ai-quota-updated', onQuota);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('toeic-ai-quota-updated', onQuota);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  const refreshData = useCallback(async () => {
    const [
      seededExams,
      savedSession,
      savedAttempts,
      savedMistakes,
      savedCards,
      progress,
      savedCustomVocab,
      savedCustomLessons,
    ] = await Promise.all([
      seedOfflineExams(OFFLINE_MOCK_EXAMS),
      getActiveSession(),
      getAllAttempts(),
      getAllMistakes(),
      getAllFlashcards(),
      getStudyProgress(),
      getAllCustomVocab(),
      getAllCustomLessons(),
    ]);

    setExams(seededExams);
    setActiveSession(savedSession ?? null);
    setAttempts(savedAttempts);
    setMistakes(savedMistakes);
    setFlashcards(savedCards);
    setStudyProgress(progress);
    setCustomVocab(savedCustomVocab);
    setCustomLessons(savedCustomLessons);
  }, []);

  useEffect(() => {
    refreshData().finally(() => setIsLoadingDb(false));
  }, [refreshData]);

  const allVocab = useMemo(
    () => [...customVocab, ...CORE_VOCABULARY],
    [customVocab]
  );

  const dueFlashcardsCount = useMemo(() => {
    const now = Date.now();
    return flashcards.filter((c) => c.nextReviewAt <= now).length;
  }, [flashcards]);

  const todayCompleted = Boolean(studyProgress?.completedDays[getTodayIsoDate()]);

  // Feature F: Quiet background auto-sync to Supabase when enabled & online
  const triggerAutoSyncIfEnabled = useCallback(() => {
    if (
      !settings.supabaseAutoSync ||
      !settings.supabaseUrl ||
      !settings.supabaseAnonKey ||
      !settings.supabaseSyncCode ||
      !navigator.onLine
    ) {
      return;
    }
    setCloudSyncing(true);
    void pushBackupToSupabase({
      supabaseUrl: settings.supabaseUrl,
      supabaseAnonKey: settings.supabaseAnonKey,
      supabaseSyncCode: settings.supabaseSyncCode,
    })
      .catch(() => {
        // Silent failure for background auto-sync; user can always inspect errors in Sync modal
      })
      .finally(() => setCloudSyncing(false));
  }, [
    settings.supabaseAutoSync,
    settings.supabaseUrl,
    settings.supabaseAnonKey,
    settings.supabaseSyncCode,
  ]);

  // Feature H: Daily Reminder checker while app is open
  useEffect(() => {
    if (!settings.reminderEnabled || isLoadingDb) return;
    const runCheck = () => {
      void checkAndFireDailyReminder({
        enabled: settings.reminderEnabled,
        reminderTime: settings.reminderTime,
        dueSrsCount: dueFlashcardsCount,
        todayCompleted,
      });
    };
    runCheck();
    const timer = window.setInterval(runCheck, 60_000);
    return () => window.clearInterval(timer);
  }, [
    settings.reminderEnabled,
    settings.reminderTime,
    dueFlashcardsCount,
    todayCompleted,
    isLoadingDb,
  ]);

  const showInAppReminderBanner = useMemo(() => {
    if (!settings.reminderEnabled || dismissedReminderBanner) return false;
    if (todayCompleted && dueFlashcardsCount === 0) return false;
    const [hhStr, mmStr] = (settings.reminderTime || '20:00').split(':');
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const targetMins = (Number(hhStr) || 20) * 60 + (Number(mmStr) || 0);
    return nowMins >= targetMins;
  }, [
    settings.reminderEnabled,
    settings.reminderTime,
    dismissedReminderBanner,
    todayCompleted,
    dueFlashcardsCount,
  ]);

  const handleToggleTheme = () => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleSaveApiKey = (newKey: string) => {
    setSettings((prev) => ({ ...prev, apiKey: newKey }));
  };

  const handleHideBriefingPart = (part: ToeicPart) => {
    setSettings((prev) => ({
      ...prev,
      hideBriefingParts: prev.hideBriefingParts.includes(part)
        ? prev.hideBriefingParts
        : [...prev.hideBriefingParts, part],
    }));
  };

  const handleToggleLessonCompleted = (lessonId: string) => {
    setSettings((prev) => {
      const exists = prev.completedLessonIds.includes(lessonId);
      return {
        ...prev,
        completedLessonIds: exists
          ? prev.completedLessonIds.filter((id) => id !== lessonId)
          : [...prev.completedLessonIds, lessonId],
      };
    });
  };

  const handleToggleVocabMastered = (vocabId: string) => {
    setSettings((prev) => {
      const exists = prev.masteredVocabIds.includes(vocabId);
      return {
        ...prev,
        masteredVocabIds: exists
          ? prev.masteredVocabIds.filter((id) => id !== vocabId)
          : [...prev.masteredVocabIds, vocabId],
      };
    });
  };

  const handleSaveBatchToSrs = useCallback(
    async (
      entries: {
        sourcePhrase: string;
        targetPhrase: string;
        meaning: string;
        contextSentence?: string;
      }[]
    ): Promise<number> => {
      const existing = new Set(flashcards.map((c) => c.sourcePhrase.toLowerCase()));
      let added = 0;
      for (const entry of entries) {
        const key = entry.sourcePhrase.trim().toLowerCase();
        if (existing.has(key)) continue;
        existing.add(key);
        await saveFlashcard(createNewFlashcard(entry));
        added += 1;
      }
      if (added > 0) {
        const updated = await getAllFlashcards();
        setFlashcards(updated);
        triggerAutoSyncIfEnabled();
      }
      return added;
    },
    [flashcards, triggerAutoSyncIfEnabled]
  );

  const handleSaveParaphraseToSrs = useCallback(
    async (entry: {
      sourcePhrase: string;
      targetPhrase: string;
      meaning: string;
      contextSentence?: string;
    }) => {
      const exists = flashcards.some(
        (c) => c.sourcePhrase.toLowerCase() === entry.sourcePhrase.trim().toLowerCase()
      );
      if (exists) return;
      const card = createNewFlashcard(entry);
      await saveFlashcard(card);
      const updated = await getAllFlashcards();
      setFlashcards(updated);
      triggerAutoSyncIfEnabled();
    },
    [flashcards, triggerAutoSyncIfEnabled]
  );

  const handleStartNewExam = async (config: {
    exam: ExamSet;
    mode: 'practice' | 'exam';
    selectedParts: ToeicPart[];
    durationMinutes: number;
    strictListeningExam?: boolean;
  }) => {
    const session = await saveActiveSession({
      examId: config.exam.id,
      examTitle: config.exam.title,
      selectedParts: config.selectedParts,
      mode: config.mode,
      strictListeningExam: config.strictListeningExam,
      currentIndex: 0,
      answers: {},
      strikethroughs: {},
      highlights: [],
      flaggedIds: [],
      remainingSeconds: config.durationMinutes * 60,
      elapsedSeconds: 0,
      timeSpentPerQuestion: {},
    });
    setActiveSession(session);
    setExamToConfigure(null);
    setScreen({ view: 'exam_room', exam: config.exam, session });
  };

  const handleSaveExamFromStudio = async (exam: ExamSet, startImmediately: boolean) => {
    await saveExam(exam);
    await refreshData();
    triggerAutoSyncIfEnabled();
    if (startImmediately) {
      setScreen({ view: 'tab' });
      setActiveTab('exams');
      setExamToConfigure(exam);
    } else {
      setScreen({ view: 'tab' });
      setActiveTab('exams');
    }
  };

  const handleStartGeneratedDrill = async (drillExam: ExamSet) => {
    await saveExam(drillExam);
    await refreshData();
    await handleStartNewExam({
      exam: drillExam,
      mode: 'practice',
      selectedParts: drillExam.parts,
      durationMinutes: drillExam.durationMinutes,
    });
  };

  const handleDeleteExam = async (examId: string) => {
    await deleteExam(examId);
    await refreshData();
  };

  const handleUpdateExam = async (updated: ExamSet) => {
    await saveExam(updated);
    setExams((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  };

  const handleAttachAudioToExam = async (exam: ExamSet, audioFile: File) => {
    const audioBlobId = `audio_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    await saveMediaBlob({
      id: audioBlobId,
      blob: audioFile,
      mimeType: audioFile.type || 'audio/mpeg',
      name: audioFile.name,
      createdAt: Date.now(),
    });
    const updatedExam = { ...exam, audioBlobId };
    await saveExam(updatedExam);
    await refreshData();
    setScreen((prev) => {
      if (prev.view === 'exam_room' && prev.exam.id === exam.id) {
        return { ...prev, exam: updatedExam };
      }
      if (prev.view === 'exam_results' && prev.exam.id === exam.id) {
        return { ...prev, exam: updatedExam };
      }
      return prev;
    });
  };

  const handleResumeSession = () => {
    if (!activeSession) return;
    const exam = exams.find((e) => e.id === activeSession.examId);
    if (!exam) return;
    setScreen({ view: 'exam_room', exam, session: activeSession });
  };

  const handleDiscardSession = async () => {
    await clearActiveSession();
    setActiveSession(null);
  };

  const handleExitExamRoom = async () => {
    await refreshData();
    setScreen({ view: 'tab' });
  };

  const handleExamSubmitComplete = async (
    exam: ExamSet,
    attempt: ExamAttempt,
    activeGroups: QuestionGroup[]
  ) => {
    const curProgress = await getStudyProgress();
    const today = getTodayIsoDate();
    if (!curProgress.completedDays[today]) {
      const totalQ = Object.values(attempt.partStats).reduce(
        (sum, s) => sum + (s?.total ?? 0),
        0
      );
      const nextProgress = markTodayCompleted(
        curProgress,
        totalQ >= 12 ? 'full' : 'micro',
        false
      );
      await saveStudyProgress(nextProgress);
    }
    await refreshData();
    triggerAutoSyncIfEnabled();
    setScreen({ view: 'exam_results', exam, attempt, activeGroups });
  };

  const handleSaveStudyProgress = async (next: StudyProgress) => {
    await saveStudyProgress(next);
    setStudyProgress(next);
    triggerAutoSyncIfEnabled();
  };

  const handleUpdateMistake = async (record: MistakeRecord) => {
    await updateMistake(record);
    setMistakes((prev) => prev.map((m) => (m.id === record.id ? record : m)));
    triggerAutoSyncIfEnabled();
  };

  const handleSaveSingleFlashcard = async (card: Flashcard) => {
    await saveFlashcard(card);
    const updated = await getAllFlashcards();
    setFlashcards(updated);
    triggerAutoSyncIfEnabled();
  };

  const handleDeleteSingleFlashcard = async (id: string) => {
    await deleteFlashcard(id);
    setFlashcards((prev) => prev.filter((c) => c.id !== id));
    triggerAutoSyncIfEnabled();
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const navItems: {
    id: AppTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'study',
      label: 'Học kiến thức',
      shortLabel: 'Học',
      icon: <BookOpen className="h-4 w-4" />,
    },
    {
      id: 'exams',
      label: 'Phòng thi & Đề',
      shortLabel: 'Luyện đề',
      icon: <GraduationCap className="h-4 w-4" />,
    },
    {
      id: 'tactics',
      label: 'Cẩm nang 800+',
      shortLabel: 'Mẹo 800+',
      icon: <BookMarked className="h-4 w-4" />,
    },
    {
      id: 'roadmap',
      label: 'Lộ trình 90 ngày',
      shortLabel: '90 ngày',
      icon: <CalendarDays className="h-4 w-4" />,
    },
    {
      id: 'mistakes',
      label: 'Sổ lỗi sai & SRS',
      shortLabel: 'Ôn SRS',
      icon: <BookOpenCheck className="h-4 w-4" />,
      badge: dueFlashcardsCount > 0 ? dueFlashcardsCount : undefined,
    },
  ];

  const isNearQuota = aiUsage.calls >= Math.round(settings.dailyAiLimit * 0.8);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sticky Top Navbar (iPhone 11 Pro Max Notch safe-area aware) */}
      <header className="sticky top-0 z-40 safe-pt border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:px-6">
          {/* Logo */}
          <button
            type="button"
            onClick={() => {
              if (screen.view !== 'exam_room') {
                setScreen({ view: 'tab' });
                setActiveTab('study');
              }
            }}
            className="flex items-center gap-2.5 text-left shrink-0"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5 text-sm font-black tracking-tight text-slate-900 dark:text-white">
                <span>TOEIC 800+</span>
                {!isOnline && (
                  <span
                    className="inline-flex items-center gap-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300"
                    title="Đang học ở chế độ Offline (mọi tính năng offline vẫn hoạt động đầy đủ)"
                  >
                    <WifiOff className="h-2.5 w-2.5" /> Offline
                  </span>
                )}
              </div>
              <div className="hidden sm:block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                AI &amp; Local-First Trainer
              </div>
            </div>
          </button>

          {/* Center Tabs (Desktop) */}
          {screen.view !== 'exam_room' && (
            <nav className="hidden md:flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800/80 p-1">
              {navItems.map((item) => {
                const isActive = screen.view === 'tab' && activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setScreen({ view: 'tab' });
                      setActiveTab(item.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className="ml-0.5 rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Right Controls: Install PWA + Tactics Drawer + Sync/Backup + API Key/Quota + Dark Mode */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {installPrompt && (
              <button
                type="button"
                onClick={() => void handleInstallPwa()}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-2 sm:py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                title="Cài ứng dụng lên màn hình chính để dùng Offline mượt hơn"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Cài App</span>
              </button>
            )}

            {!installPrompt && canShowIosInstallHint && (
              <button
                type="button"
                onClick={() => setShowIosInstallGuide(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-2.5 py-2 sm:py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                title="Hướng dẫn cài lên Màn hình chính iPhone"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span className="text-[11px]">Cài iPhone</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowTacticsDrawer(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Mở nhanh Cẩm nang Chiến thuật 800+"
            >
              <BookMarked className="h-3.5 w-3.5 text-indigo-500" />
              <span className="hidden xl:inline">Cẩm nang</span>
            </button>

            <button
              type="button"
              onClick={() => setShowBackupModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Đồng bộ Cloud Supabase & Sao lưu JSON"
            >
              {cloudSyncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-500" />
              ) : settings.supabaseUrl ? (
                <Cloud className="h-3.5 w-3.5 text-emerald-500" />
              ) : (
                <Database className="h-3.5 w-3.5 text-emerald-500" />
              )}
              <span className="hidden lg:inline">Đồng bộ</span>
            </button>

            <button
              type="button"
              onClick={() => setShowApiKeyModal(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 py-1.5 text-xs font-semibold transition-colors ${
                isNearQuota
                  ? 'border-amber-400 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={`Cài đặt Gemini API Key & Lượt dùng AI hôm nay (${aiUsage.calls}/${settings.dailyAiLimit})`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  settings.apiKey ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                AI{aiUsage.calls > 0 ? ` (${aiUsage.calls}/${settings.dailyAiLimit})` : ''}
              </span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title={
                settings.theme === 'dark' ? 'Chuyển sang Light Mode' : 'Chuyển sang Dark Mode'
              }
            >
              {settings.theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-slate-700" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Feature H: Gentle In-App Daily Reminder Banner */}
      {showInAppReminderBanner && screen.view === 'tab' && (
        <div className="bg-indigo-600 text-white px-4 py-2 text-xs">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold">
              <Bell className="h-3.5 w-3.5 text-amber-300 shrink-0" />
              <span>
                Đã tới giờ ôn TOEIC ({settings.reminderTime})!{' '}
                {dueFlashcardsCount > 0 && `Bạn có ${dueFlashcardsCount} thẻ SRS cần ôn. `}
                {!todayCompleted && 'Chốt nhanh Micro-session 10 phút để giữ Streak nhé!'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {dueFlashcardsCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMistakesInitialSubTab('srs');
                    setActiveTab('mistakes');
                    setDismissedReminderBanner(true);
                  }}
                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-extrabold text-indigo-700 hover:bg-indigo-50"
                >
                  Ôn SRS ngay
                </button>
              )}
              <button
                type="button"
                onClick={() => setDismissedReminderBanner(true)}
                className="rounded-md p-1 hover:bg-white/15"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area (extra bottom padding on mobile for fixed bottom nav + iPhone Home Indicator) */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 sm:px-6 pt-4 sm:pt-5 pb-28 md:pb-8">
        {isLoadingDb ? (
          <div className="py-24 text-center text-sm text-slate-500 dark:text-slate-400">
            Đang khởi tạo cơ sở dữ liệu IndexedDB &amp; dữ liệu học tập...
          </div>
        ) : (
          <Suspense fallback={<LazyFallback />}>
            {screen.view === 'import_studio' ? (
              <ExamImportStudio
                apiKey={settings.apiKey}
                initialMode={screen.initialMode}
                onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                onSaveExam={handleSaveExamFromStudio}
                onClose={() => {
                  setScreen({ view: 'tab' });
                  setActiveTab('exams');
                }}
              />
            ) : screen.view === 'exam_room' ? (
              screen.exam.isAnswerSheetMode ? (
                <PdfAnswerSheetRoom
                  exam={screen.exam}
                  initialSession={screen.session}
                  settings={settings}
                  onUpdateExam={handleUpdateExam}
                  onAttachAudioToExam={handleAttachAudioToExam}
                  onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                  onExit={() => void handleExitExamRoom()}
                  onSubmitComplete={(attempt, activeGroups, updatedExam) =>
                    void handleExamSubmitComplete(updatedExam, attempt, activeGroups)
                  }
                />
              ) : (
                <ExamRoom
                  exam={screen.exam}
                  initialSession={screen.session}
                  settings={settings}
                  savedFlashcards={flashcards}
                  onSaveParaphraseToSrs={handleSaveParaphraseToSrs}
                  onHideBriefingPart={handleHideBriefingPart}
                  onUpdateExam={handleUpdateExam}
                  onAttachAudioToExam={handleAttachAudioToExam}
                  onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                  onExit={() => void handleExitExamRoom()}
                  onSubmitComplete={(attempt, activeGroups, updatedExam) =>
                    void handleExamSubmitComplete(updatedExam, attempt, activeGroups)
                  }
                />
              )
            ) : screen.view === 'exam_results' ? (
              <ExamResultsView
                exam={screen.exam}
                attempt={screen.attempt}
                activeGroups={screen.activeGroups}
                apiKey={settings.apiKey}
                savedFlashcards={flashcards}
                onSaveParaphraseToSrs={handleSaveParaphraseToSrs}
                onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                onAttachAudioToExam={handleAttachAudioToExam}
                onBackToList={() => setScreen({ view: 'tab' })}
                onRetake={() => setExamToConfigure(screen.exam)}
              />
            ) : activeTab === 'study' ? (
              <StudyCenterView
                apiKey={settings.apiKey}
                onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                deepLinkTarget={studyDeepLink}
                completedLessonIds={settings.completedLessonIds}
                onToggleLessonCompleted={handleToggleLessonCompleted}
                masteredVocabIds={settings.masteredVocabIds}
                onToggleVocabMastered={handleToggleVocabMastered}
                customLessons={customLessons}
                onAddCustomLesson={async (lesson) => {
                  await saveCustomLesson(lesson);
                  await refreshData();
                  triggerAutoSyncIfEnabled();
                }}
                onDeleteCustomLesson={async (id) => {
                  await deleteCustomLesson(id);
                  await refreshData();
                }}
                customVocab={customVocab}
                onAddCustomVocabBatch={async (items) => {
                  await saveCustomVocabBatch(items);
                  await refreshData();
                  triggerAutoSyncIfEnabled();
                }}
                onDeleteCustomVocab={async (id) => {
                  await deleteCustomVocab(id);
                  await refreshData();
                }}
                savedFlashcards={flashcards}
                onSaveToSrs={handleSaveParaphraseToSrs}
                onSaveBatchToSrs={handleSaveBatchToSrs}
                onStartGeneratedDrill={handleStartGeneratedDrill}
                onGoToExams={() => setActiveTab('exams')}
              />
            ) : activeTab === 'exams' ? (
              <ExamHubView
                exams={exams}
                activeSession={activeSession}
                attempts={attempts}
                allVocab={allVocab}
                masteredVocabIds={settings.masteredVocabIds}
                onResumeSession={handleResumeSession}
                onDiscardSession={() => void handleDiscardSession()}
                onSelectExamToStart={(exam) => setExamToConfigure(exam)}
                onStartOfflineDrill={handleStartGeneratedDrill}
                onOpenImportStudio={(initialMode) =>
                  setScreen({ view: 'import_studio', initialMode })
                }
                onDeleteExam={(id) => void handleDeleteExam(id)}
                onAttachAudioToExam={handleAttachAudioToExam}
                onOpenTactics={() => setActiveTab('tactics')}
              />
            ) : activeTab === 'tactics' ? (
              <TacticsView
                savedFlashcards={flashcards}
                onSaveParaphraseToSrs={handleSaveParaphraseToSrs}
              />
            ) : activeTab === 'roadmap' && studyProgress ? (
              <RoadmapView
                progress={studyProgress}
                attempts={attempts}
                exams={exams}
                mistakes={mistakes}
                flashcards={flashcards}
                allVocab={allVocab}
                masteredVocabIds={settings.masteredVocabIds}
                completedLessonIds={settings.completedLessonIds}
                apiKey={settings.apiKey}
                reminderEnabled={settings.reminderEnabled}
                reminderTime={settings.reminderTime}
                onUpdateReminder={(cfg) =>
                  setSettings((prev) => ({
                    ...prev,
                    reminderEnabled: cfg.reminderEnabled,
                    reminderTime: cfg.reminderTime,
                  }))
                }
                onSaveProgress={handleSaveStudyProgress}
                onSelectExamToStart={(exam) => setExamToConfigure(exam)}
                onStartGeneratedExam={handleStartGeneratedDrill}
                onOpenImportStudio={() =>
                  setScreen({ view: 'import_studio', initialMode: 'answer_sheet' })
                }
                onGoToMistakes={(sub) => {
                  setMistakesInitialSubTab(sub ?? 'mistakes');
                  setActiveTab('mistakes');
                }}
                onGoToStudy={(target) => {
                  if (target) {
                    setStudyDeepLink({ ...target, nonce: Date.now() });
                  }
                  setActiveTab('study');
                }}
                onOpenApiKeyModal={() => setShowApiKeyModal(true)}
              />
            ) : (
              <MistakesAndSrsView
                initialSubTab={mistakesInitialSubTab}
                mistakes={mistakes}
                flashcards={flashcards}
                exams={exams}
                apiKey={settings.apiKey}
                onUpdateMistake={handleUpdateMistake}
                onSaveFlashcard={handleSaveSingleFlashcard}
                onDeleteFlashcard={handleDeleteSingleFlashcard}
                onSaveParaphraseToSrs={handleSaveParaphraseToSrs}
                onStartCustomExam={handleStartGeneratedDrill}
                onOpenApiKeyModal={() => setShowApiKeyModal(true)}
                onGoToTactics={() => setActiveTab('tactics')}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Mobile Native-Style Fixed Bottom Navigation Bar (iPhone 11 Pro Max Home Indicator safe) */}
      {screen.view !== 'exam_room' && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg safe-pb">
          <div className="grid grid-cols-5 h-16">
            {navItems.map((item) => {
              const isActive = screen.view === 'tab' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setScreen({ view: 'tab' });
                    setActiveTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-transform active:scale-95 ${
                    isActive
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.icon}
                  <span>{item.shortLabel}</span>
                  {item.badge !== undefined && (
                    <span className="absolute right-3 top-2 rounded-full bg-rose-500 px-1.5 text-[9px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Start Exam Configuration Modal */}
      {examToConfigure && (
        <StartExamModal
          exam={examToConfigure}
          onClose={() => setExamToConfigure(null)}
          onStart={(cfg) => void handleStartNewExam(cfg)}
        />
      )}

      {/* API Key + AI Quota Tracker & Economy Mode Modal */}
      {showApiKeyModal && (
        <ApiKeyModal
          currentKey={settings.apiKey}
          aiEconomyMode={settings.aiEconomyMode}
          dailyAiLimit={settings.dailyAiLimit}
          onSave={handleSaveApiKey}
          onUpdateQuotaConfig={(cfg) =>
            setSettings((prev) => ({
              ...prev,
              aiEconomyMode: cfg.aiEconomyMode,
              dailyAiLimit: cfg.dailyAiLimit,
            }))
          }
          onClose={() => setShowApiKeyModal(false)}
        />
      )}

      {/* Cloud Sync (Supabase) & Text-Only JSON Backup Modal */}
      {showBackupModal && (
        <Suspense fallback={null}>
          <BackupModal
            stats={{
              exams: exams.length,
              attempts: attempts.length,
              mistakes: mistakes.length,
              flashcards: flashcards.length,
              customVocab: customVocab.length,
              customLessons: customLessons.length,
            }}
            settings={settings}
            onUpdateSupabaseSettings={(cfg) =>
              setSettings((prev) => ({
                ...prev,
                ...cfg,
              }))
            }
            onImported={refreshData}
            onClose={() => setShowBackupModal(false)}
          />
        </Suspense>
      )}

      {/* iPhone Safari "Add to Home Screen" Guide Bottom Sheet */}
      {showIosInstallGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setShowIosInstallGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 safe-pb shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Cài lên Màn hình chính iPhone
                  </h3>
                  <p className="text-xs text-slate-500">
                    Chạy toàn màn hình, icon 800+ sắc nét &amp; dùng Offline mượt như app thật!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosInstallGuide(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ol className="space-y-3 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  1
                </span>
                <span>
                  Bấm biểu tượng <b>Chia sẻ</b> <Share className="inline h-4 w-4 text-sky-500 mx-0.5" /> ở thanh công cụ dưới cùng của trình duyệt <b>Safari</b>.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  2
                </span>
                <span>
                  Cuộn xuống và chọn <b>&ldquo;Thêm vào MH chính&rdquo; (Add to Home Screen)</b>.
                </span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  3
                </span>
                <span>
                  Bấm <b>Thêm (Add)</b> rồi mở biểu tượng <b>TOEIC 800+</b> ngay ngoài màn hình chính iPhone 11 Pro Max!
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosInstallGuide(false)}
              className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-extrabold text-white"
            >
              Đã hiểu!
            </button>
          </div>
        </div>
      )}

      {/* Slide-over Cẩm nang 800+ Drawer (iPhone Notch + Home Indicator safe) */}
      {showTacticsDrawer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
          onClick={() => setShowTacticsDrawer(false)}
        >
          <div
            className="h-full w-full max-w-2xl overflow-y-auto ios-scroll bg-slate-50 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 safe-pt flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-4 sm:px-5 py-3.5">
              <div className="flex items-center gap-2">
                <BookMarked className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Tra nhanh Cẩm nang Chiến thuật 800+
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTacticsDrawer(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 pb-12 safe-pb">
              <Suspense fallback={<LazyFallback />}>
                <TacticsView
                  savedFlashcards={flashcards}
                  onSaveParaphraseToSrs={handleSaveParaphraseToSrs}
                  compact
                />
              </Suspense>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
