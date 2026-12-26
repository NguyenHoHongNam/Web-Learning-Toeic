import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Database,
  GraduationCap,
  KeyRound,
  Moon,
  Sun,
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
import { createNewFlashcard } from './utils/srsAlgorithm';
import { getTodayIsoDate, markTodayCompleted } from './utils/roadmapEngine';
import { ExamHubView } from './components/ExamHubView';
import { ExamImportStudio } from './components/ExamImportStudio';
import { StartExamModal } from './components/StartExamModal';
import { ExamRoom } from './components/ExamRoom';
import { ExamResultsView } from './components/ExamResultsView';
import { TacticsView } from './components/TacticsView';
import { StudyCenterView } from './components/StudyCenterView';
import { ApiKeyModal } from './components/ApiKeyModal';
import { BackupModal } from './components/BackupModal';
import { RoadmapView } from './components/RoadmapView';
import { MistakesAndSrsView } from './components/MistakesAndSrsView';

type ActiveScreen =
  | { view: 'tab' }
  | { view: 'import_studio' }
  | { view: 'exam_room'; exam: ExamSet; session: ActiveSession }
  | { view: 'exam_results'; exam: ExamSet; attempt: ExamAttempt; activeGroups: QuestionGroup[] };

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

  // Modals & Drawer
  const [examToConfigure, setExamToConfigure] = useState<ExamSet | null>(null);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showTacticsDrawer, setShowTacticsDrawer] = useState(false);
  const [mistakesInitialSubTab, setMistakesInitialSubTab] = useState<'mistakes' | 'srs'>('mistakes');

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

  const dueFlashcardsCount = useMemo(() => {
    const now = Date.now();
    return flashcards.filter((c) => c.nextReviewAt <= now).length;
  }, [flashcards]);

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
      }
      return added;
    },
    [flashcards]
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
    },
    [flashcards]
  );

  const handleStartNewExam = async (config: {
    exam: ExamSet;
    mode: 'practice' | 'exam';
    selectedParts: ToeicPart[];
    durationMinutes: number;
  }) => {
    const session = await saveActiveSession({
      examId: config.exam.id,
      examTitle: config.exam.title,
      selectedParts: config.selectedParts,
      mode: config.mode,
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
    // Automatically credit today's streak when completing an exam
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
    setScreen({ view: 'exam_results', exam, attempt, activeGroups });
  };

  const handleSaveStudyProgress = async (next: StudyProgress) => {
    await saveStudyProgress(next);
    setStudyProgress(next);
  };

  const handleUpdateMistake = async (record: MistakeRecord) => {
    await updateMistake(record);
    setMistakes((prev) => prev.map((m) => (m.id === record.id ? record : m)));
  };

  const handleSaveSingleFlashcard = async (card: Flashcard) => {
    await saveFlashcard(card);
    const updated = await getAllFlashcards();
    setFlashcards(updated);
  };

  const handleDeleteSingleFlashcard = async (id: string) => {
    await deleteFlashcard(id);
    setFlashcards((prev) => prev.filter((c) => c.id !== id));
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

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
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
              <div className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
                TOEIC 800+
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

          {/* Right Controls: Quick Tactics Drawer + Backup + API Key + Dark Mode */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowTacticsDrawer(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Mở nhanh Cẩm nang Chiến thuật 800+"
            >
              <BookMarked className="h-3.5 w-3.5 text-indigo-500" />
              <span className="hidden xl:inline">Cẩm nang 800+</span>
            </button>

            <button
              type="button"
              onClick={() => setShowBackupModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Sao lưu / Khôi phục dữ liệu JSON an toàn"
            >
              <Database className="h-3.5 w-3.5 text-emerald-500" />
              <span className="hidden lg:inline">Sao lưu</span>
            </button>

            <button
              type="button"
              onClick={() => setShowApiKeyModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Cài đặt Gemini API Key"
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  settings.apiKey ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              <KeyRound className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">API Key</span>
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

      {/* Main Content Area (extra bottom padding on mobile for fixed bottom nav) */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 pt-5 pb-24 md:pb-8">
        {isLoadingDb ? (
          <div className="py-24 text-center text-sm text-slate-500 dark:text-slate-400">
            Đang khởi tạo cơ sở dữ liệu IndexedDB &amp; dữ liệu học tập...
          </div>
        ) : screen.view === 'import_studio' ? (
          <ExamImportStudio
            apiKey={settings.apiKey}
            onOpenApiKeyModal={() => setShowApiKeyModal(true)}
            onSaveExam={handleSaveExamFromStudio}
            onClose={() => {
              setScreen({ view: 'tab' });
              setActiveTab('exams');
            }}
          />
        ) : screen.view === 'exam_room' ? (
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
            completedLessonIds={settings.completedLessonIds}
            onToggleLessonCompleted={handleToggleLessonCompleted}
            masteredVocabIds={settings.masteredVocabIds}
            onToggleVocabMastered={handleToggleVocabMastered}
            customLessons={customLessons}
            onAddCustomLesson={async (lesson) => {
              await saveCustomLesson(lesson);
              await refreshData();
            }}
            onDeleteCustomLesson={async (id) => {
              await deleteCustomLesson(id);
              await refreshData();
            }}
            customVocab={customVocab}
            onAddCustomVocabBatch={async (items) => {
              await saveCustomVocabBatch(items);
              await refreshData();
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
            onResumeSession={handleResumeSession}
            onDiscardSession={() => void handleDiscardSession()}
            onSelectExamToStart={(exam) => setExamToConfigure(exam)}
            onOpenImportStudio={() => setScreen({ view: 'import_studio' })}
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
            apiKey={settings.apiKey}
            onSaveProgress={handleSaveStudyProgress}
            onSelectExamToStart={(exam) => setExamToConfigure(exam)}
            onStartGeneratedExam={handleStartGeneratedDrill}
            onOpenImportStudio={() => setScreen({ view: 'import_studio' })}
            onGoToMistakes={(sub) => {
              setMistakesInitialSubTab(sub ?? 'mistakes');
              setActiveTab('mistakes');
            }}
            onGoToStudy={() => setActiveTab('study')}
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
      </main>

      {/* Mobile Native-Style Fixed Bottom Navigation Bar */}
      {screen.view !== 'exam_room' && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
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
                  }}
                  className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors ${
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

      {/* API Key Modal */}
      {showApiKeyModal && (
        <ApiKeyModal
          currentKey={settings.apiKey}
          onSave={handleSaveApiKey}
          onClose={() => setShowApiKeyModal(false)}
        />
      )}

      {/* Text-Only JSON Backup & Restore Modal */}
      {showBackupModal && (
        <BackupModal
          stats={{
            exams: exams.length,
            attempts: attempts.length,
            mistakes: mistakes.length,
            flashcards: flashcards.length,
            customVocab: customVocab.length,
            customLessons: customLessons.length,
          }}
          onImported={refreshData}
          onClose={() => setShowBackupModal(false)}
        />
      )}

      {/* Slide-over Cẩm nang 800+ Drawer */}
      {showTacticsDrawer && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-sm"
          onClick={() => setShowTacticsDrawer(false)}
        >
          <div
            className="h-full w-full max-w-2xl overflow-y-auto bg-slate-50 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md px-5 py-4">
              <div className="flex items-center gap-2">
                <BookMarked className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Tra nhanh Cẩm nang Chiến thuật 800+
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTacticsDrawer(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">
              <TacticsView
                savedFlashcards={flashcards}
                onSaveParaphraseToSrs={handleSaveParaphraseToSrs}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
