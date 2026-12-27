import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  BellOff,
  BookOpenCheck,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Coffee,
  FastForward,
  Flame,
  FolderOpen,
  GraduationCap,
  KeyRound,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  CoreVocabItem,
  ExamAttempt,
  ExamSet,
  Flashcard,
  MistakeRecord,
  StudyProgress,
  ToeicPart,
} from '../types/toeic';
import type { StudyDeepLinkTarget } from './StudyCenterView';
import { GRAMMAR_LESSONS } from '../data/studyCurriculum';
import { PART_PACING_RULES } from '../utils/etsScoring';
import {
  getCompletedDayNumbersMap,
  getDailyCurriculumAssignment,
  getDailyMultiSkillChecklist,
  getStageForDay,
  getTodayIsoDate,
  markStudyAheadDayCompleted,
  markTodayCompleted,
  normalizeMonthlyFreezes,
  resetRoadmapCycle,
  ROADMAP_STAGES,
} from '../utils/roadmapEngine';
import {
  generateOfflineVocabPart5Exam,
  generateOfflineWordFamilyExam,
} from '../utils/offlineDrillGenerator';
import { generateExamBatch } from '../services/geminiService';
import {
  downloadDailyReminderIcs,
  getNotificationPermission,
  requestReminderPermission,
  showStudyNotification,
} from '../utils/reminderEngine';

interface RoadmapViewProps {
  progress: StudyProgress;
  attempts: ExamAttempt[];
  exams: ExamSet[];
  mistakes: MistakeRecord[];
  flashcards: Flashcard[];
  allVocab: CoreVocabItem[];
  masteredVocabIds: string[];
  completedLessonIds: string[];
  apiKey: string;
  reminderEnabled: boolean;
  reminderTime: string;
  onUpdateReminder: (cfg: { reminderEnabled: boolean; reminderTime: string }) => void;
  onSaveProgress: (next: StudyProgress) => Promise<void>;
  onSelectExamToStart: (exam: ExamSet) => void;
  onStartGeneratedExam: (exam: ExamSet) => Promise<void>;
  onOpenImportStudio: () => void;
  onGoToMistakes: (subTab?: 'mistakes' | 'srs') => void;
  onGoToStudy: (target?: Omit<StudyDeepLinkTarget, 'nonce'>) => void;
  onOpenApiKeyModal: () => void;
}

const CHECKLIST_STORAGE_PREFIX = 'toeic_800_daily_checklist_';

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  progress: rawProgress,
  attempts,
  exams,
  mistakes,
  flashcards,
  allVocab,
  masteredVocabIds,
  completedLessonIds,
  apiKey,
  reminderEnabled,
  reminderTime,
  onUpdateReminder,
  onSaveProgress,
  onSelectExamToStart,
  onStartGeneratedExam,
  onOpenImportStudio,
  onGoToMistakes,
  onGoToStudy,
  onOpenApiKeyModal,
}) => {
  const progress = useMemo(() => normalizeMonthlyFreezes(rawProgress), [rawProgress]);
  const todayIso = getTodayIsoDate();
  const realWeekday = new Date().getDay(); // 0=Sun..6=Sat

  const [selectedWeekday, setSelectedWeekday] = useState<number>(realWeekday);
  const [showStartModal, setShowStartModal] = useState(false);
  const [showMicroModal, setShowMicroModal] = useState(false);
  const [confirmResetCycle, setConfirmResetCycle] = useState(false);
  const [aiBusyMsg, setAiBusyMsg] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState(() => getNotificationPermission());

  const handleToggleReminder = async () => {
    if (!reminderEnabled) {
      const perm = await requestReminderPermission();
      setNotifPermission(perm);
      onUpdateReminder({ reminderEnabled: true, reminderTime });
      if (perm === 'granted') {
        showToast(`Đã bật nhắc lịch học & ôn SRS lúc ${reminderTime} hằng ngày!`);
      } else {
        showToast(
          'Đã bật nhắc trong app! (Trình duyệt chưa cấp quyền thông báo nền — bạn có thể bấm "Thêm vào Lịch iPhone/Android (.ics)" để báo thức chắc chắn 100%)'
        );
      }
    } else {
      onUpdateReminder({ reminderEnabled: false, reminderTime });
      showToast('Đã tắt nhắc lịch hằng ngày.');
    }
  };

  // Persist daily multi-skill checklist per ISO date
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`${CHECKLIST_STORAGE_PREFIX}${todayIso}`);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        `${CHECKLIST_STORAGE_PREFIX}${todayIso}`,
        JSON.stringify(checkedIds)
      );
    } catch {
      // ignore
    }
  }, [checkedIds, todayIso]);

  const currentStage = getStageForDay(progress.currentDay);
  const activeTask =
    currentStage.weeklyPlan[selectedWeekday] ?? currentStage.weeklyPlan[1];
  const dailyAssignment = useMemo(
    () => getDailyCurriculumAssignment(progress.currentDay),
    [progress.currentDay]
  );
  const todayCompletion = progress.completedDays[todayIso];
  const todayCompletedCount = useMemo(
    () =>
      Object.keys(progress.completedDays).filter(
        (k) => k === todayIso || k.startsWith(`${todayIso}#`)
      ).length,
    [progress.completedDays, todayIso]
  );
  const dueSrsCount = useMemo(
    () => flashcards.filter((c) => c.nextReviewAt <= Date.now()).length,
    [flashcards]
  );
  const unresolvedMistakesCount = useMemo(
    () => mistakes.filter((m) => !m.resolved).length,
    [mistakes]
  );

  const dailyChecklist = useMemo(
    () => getDailyMultiSkillChecklist(activeTask, dailyAssignment, dueSrsCount),
    [activeTask, dailyAssignment, dueSrsCount]
  );

  /* ==================== Chart 1: Official ETS Score Trend (Mini/Full Test ONLY) ==================== */
  const etsTrendData = useMemo(() => {
    return attempts
      .filter((a) => Boolean(a.etsScore))
      .slice()
      .sort((a, b) => a.completedAt - b.completedAt)
      .map((a, idx) => ({
        name: `Test ${idx + 1}`,
        date: new Date(a.completedAt).toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
        }),
        title: a.examTitle,
        Listening: a.etsScore!.listening,
        Reading: a.etsScore!.reading,
        Total: a.etsScore!.total,
      }));
  }, [attempts]);

  const latestEts =
    etsTrendData.length > 0 ? etsTrendData[etsTrendData.length - 1] : null;

  /* ==================== Chart 2: Part 1–7 Accuracy & Speed vs 800+ Benchmark ==================== */
  const partBenchmarkData = useMemo(() => {
    const accum: Record<
      number,
      { correct: number; total: number; totalSeconds: number }
    > = {};
    for (let p = 1; p <= 7; p++) {
      accum[p] = { correct: 0, total: 0, totalSeconds: 0 };
    }
    for (const att of attempts) {
      for (const [pStr, stat] of Object.entries(att.partStats)) {
        const p = Number(pStr);
        if (!stat || !accum[p]) continue;
        accum[p].correct += stat.correct;
        accum[p].total += stat.total;
        accum[p].totalSeconds += stat.avgSeconds * stat.total;
      }
    }

    return ([1, 2, 3, 4, 5, 6, 7] as ToeicPart[]).map((p) => {
      const a = accum[p];
      const accuracy = a.total > 0 ? Math.round((a.correct / a.total) * 100) : 0;
      const avgSec =
        a.total > 0 ? Math.round((a.totalSeconds / a.total) * 10) / 10 : 0;
      const rule = PART_PACING_RULES[p];
      return {
        part: `P${p}`,
        partNum: p,
        label: rule.label,
        totalAnswered: a.total,
        accuracy,
        avgSeconds: avgSec,
        targetSeconds: rule.targetSeconds,
      };
    });
  }, [attempts]);

  const totalQuestionsDone = useMemo(
    () => partBenchmarkData.reduce((s, item) => s + item.totalAnswered, 0),
    [partBenchmarkData]
  );

  const showToast = (msg: string) => {
    setStatusToast(msg);
    setTimeout(() => setStatusToast(null), 3200);
  };

  const handleCompleteToday = async (
    type: 'full' | 'micro' | 'rest',
    consumeFreeze = false
  ) => {
    const completedDayNum = progress.currentDay;
    const updated = markTodayCompleted(progress, type, consumeFreeze);
    await onSaveProgress(updated);
    if (consumeFreeze) {
      showToast('Đã dùng 1 lượt Đóng băng Streak — chuỗi ngày học của bạn đã được bảo vệ!');
    } else if (type === 'rest') {
      showToast('Đã ghi nhận ngày Nghỉ phục hồi & Chữa đề Chủ Nhật (Streak được giữ nguyên)!');
    } else if (type === 'micro') {
      showToast('Tuyệt vời! Đã hoàn thành Micro-session 10 phút và giữ vững Streak hôm nay!');
    } else {
      showToast(`Chúc mừng! Đã hoàn thành Ngày ${completedDayNum} — Streak: ${updated.streak} ngày!`);
    }
  };

  const handleStudyAheadComplete = async () => {
    const finishedDay = progress.currentDay;
    const updated = markStudyAheadDayCompleted(progress, 'full');
    await onSaveProgress(updated);
    setCheckedIds([]);
    showToast(
      finishedDay >= 90
        ? '🎉 Xuất sắc! Bạn đã chinh phục tới Ngày 90 của Lộ trình TOEIC 800+!'
        : `⚡ Học vượt thành công! Đã chốt xong Ngày ${finishedDay} và mở ngay giáo trình Ngày ${updated.currentDay} (Streak giữ chuẩn 1/ngày).`
    );
  };

  const handleJumpToDay = async (day: number) => {
    const clamped = Math.max(1, Math.min(90, day));
    if (clamped === progress.currentDay) return;
    await onSaveProgress({ ...progress, currentDay: clamped });
    showToast(`Đã chuyển sang xem giáo trình Ngày ${clamped}/90!`);
  };

  const handleResetCycle = async () => {
    const next = resetRoadmapCycle(progress);
    await onSaveProgress(next);
    setConfirmResetCycle(false);
    setCheckedIds([]);
    showToast('Đã mở chu kỳ ôn nước rút 90 ngày mới từ Ngày 1 (giữ nguyên điểm số, từ vựng & thẻ SRS)!');
  };

  const handleAdjustCurrentDay = async (delta: number) => {
    const nextDay = Math.max(1, Math.min(90, progress.currentDay + delta));
    await onSaveProgress({ ...progress, currentDay: nextDay });
  };

  const handleStartOfflineVocabDrill = async () => {
    const exam = generateOfflineVocabPart5Exam({
      allVocab,
      topic: dailyAssignment.vocabTopic,
      onlyUnmastered: dailyAssignment.vocabMode === 'review_unmastered',
      masteredIds: masteredVocabIds,
      count: 20,
    });
    setShowStartModal(false);
    await onStartGeneratedExam(exam);
  };

  const handleStartOfflineWordFamilyDrill = async () => {
    const exam = generateOfflineWordFamilyExam(20);
    setShowStartModal(false);
    await onStartGeneratedExam(exam);
  };

  const handleGenerateTodayAiBatch = async () => {
    if (!apiKey.trim()) {
      setAiError(
        'Hãy nhập Google Gemini API Key để AI sinh bài tập đúng Part mục tiêu hôm nay.'
      );
      return;
    }
    const targetPart = activeTask.aiBatchPart ?? 5;
    const count = activeTask.aiBatchCount ?? 15;
    setAiError(null);
    setAiBusyMsg(
      `AI đang tạo bài tập ${count} câu Part ${targetPart} chuẩn ${
        currentStage.stage === 1 ? '700' : '800+'
      } cho ${activeTask.weekdayLabel}...`
    );
    try {
      const generated = await generateExamBatch(apiKey, {
        part: targetPart,
        level: currentStage.stage === 1 ? '700' : '800+',
        topic: 'Business, Office, Finance, HR & Logistics',
        count,
        onProgress: setAiBusyMsg,
      });
      setShowStartModal(false);
      await onStartGeneratedExam(generated);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Lỗi gọi Gemini AI.');
    } finally {
      setAiBusyMsg(null);
    }
  };

  const handleStartMicroPart5 = () => {
    setShowMicroModal(false);
    // Prefer built-in 10-question Part 5 speed drill or any Part 5 exam
    const speedDrill =
      exams.find((e) => e.id.includes('part5') || (e.parts.length === 1 && e.parts[0] === 5)) ??
      exams[0];
    if (speedDrill) {
      onSelectExamToStart(speedDrill);
    }
  };

  const handlePrimaryStartClick = () => {
    if (activeTask.primaryAction === 'srs_review') {
      onGoToMistakes('srs');
      return;
    }
    if (activeTask.primaryAction === 'mistakes_retry') {
      onGoToMistakes('mistakes');
      return;
    }
    if (activeTask.primaryAction === 'rest_review') {
      onGoToMistakes('mistakes');
      return;
    }
    setAiError(null);
    setShowStartModal(true);
  };

  const matchingBankExams = useMemo(() => {
    if (activeTask.recommendedParts.length === 0) return exams;
    return exams
      .slice()
      .sort((a, b) => {
        const aMatch = a.parts.filter((p) =>
          activeTask.recommendedParts.includes(p)
        ).length;
        const bMatch = b.parts.filter((p) =>
          activeTask.recommendedParts.includes(p)
        ).length;
        return bMatch - aMatch;
      });
  }, [exams, activeTask.recommendedParts]);

  const completedDayNumbers = useMemo(
    () => getCompletedDayNumbersMap(progress),
    [progress]
  );

  const uniqueCompletedCount = completedDayNumbers.size;
  const pct90 = Math.round((uniqueCompletedCount / 90) * 100);
  const isCurrentDayCompleted = completedDayNumbers.has(progress.currentDay);
  const isGraduated90 = uniqueCompletedCount >= 90 || completedDayNumbers.has(90);

  const handleChecklistAction = (
    actionType?: 'exam' | 'vocab' | 'grammar' | 'listening' | 'srs'
  ) => {
    if (actionType === 'exam') {
      handlePrimaryStartClick();
    } else if (actionType === 'vocab') {
      onGoToStudy({
        pillar: 'vocab',
        vocabTopic: dailyAssignment.vocabTopic,
        onlyUnmastered: dailyAssignment.vocabMode === 'review_unmastered',
      });
    } else if (actionType === 'grammar') {
      onGoToStudy({
        pillar: 'grammar',
        lessonId: dailyAssignment.grammarLessonId,
      });
    } else if (actionType === 'listening') {
      onGoToStudy({ pillar: 'listening' });
    } else if (actionType === 'srs') {
      onGoToMistakes('srs');
    }
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Toast Feedback */}
      {statusToast && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-200 shadow-sm">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{statusToast}</span>
        </div>
      )}

      {/* DAY 90 GRADUATION / COMPLETION SUMMARY BANNER */}
      {isGraduated90 && (
        <div className="rounded-2xl border-2 border-amber-400/80 dark:border-amber-600/70 bg-gradient-to-br from-amber-50 via-white to-emerald-50 dark:from-amber-950/40 dark:via-slate-900 dark:to-emerald-950/35 p-5 sm:p-6 shadow-md space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-md">
                <Trophy className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-800 dark:text-amber-300">
                  🎓 CHỨNG NHẬN TỔNG KẾT LỘ TRÌNH 90 NGÀY TOEIC 800+
                </span>
                <h2 className="text-xl font-black text-slate-900 dark:text-white">
                  Chúc mừng bạn đã cán mốc Ngày 90! ({uniqueCompletedCount}/90 ngày hoàn thành)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                  Bạn đã hoàn tất trọn vẹn chu kỳ 3 giai đoạn xây nền, tăng tốc và thực chiến. Bạn sẵn sàng bước vào phòng thi 200 câu hoặc mở chu kỳ ôn nước rút mới!
                </p>
              </div>
            </div>

            <div className="shrink-0">
              {!confirmResetCycle ? (
                <button
                  type="button"
                  onClick={() => setConfirmResetCycle(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm"
                >
                  <RotateCcw className="h-4 w-4" />
                  Bắt đầu Chu kỳ 90 Ngày mới
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 p-2.5">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200">
                    Reset về Ngày 1 (giữ điểm &amp; từ vựng)?
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleResetCycle()}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    Xác nhận
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetCycle(false)}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold"
                  >
                    Hủy
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Điểm ETS gần nhất</div>
              <div className="text-lg font-black text-indigo-700 dark:text-indigo-300">
                {latestEts ? `${latestEts.Total}/990` : 'Chưa đo'}
              </div>
              {latestEts && (
                <div className="text-[10px] text-slate-500">
                  L: {latestEts.Listening} • R: {latestEts.Reading}
                </div>
              )}
            </div>
            <div className="rounded-xl bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Từ vựng đã thuộc</div>
              <div className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                {masteredVocabIds.length}/{allVocab.length}
              </div>
              <div className="text-[10px] text-slate-500">36 Unit thương mại</div>
            </div>
            <div className="rounded-xl bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Ngữ pháp 800+</div>
              <div className="text-lg font-black text-violet-700 dark:text-violet-300">
                {completedLessonIds.filter((id) => GRAMMAR_LESSONS.some((g) => g.id === id)).length}/{GRAMMAR_LESSONS.length} bài
              </div>
              <div className="text-[10px] text-slate-500">22 chuyên đề cốt lõi</div>
            </div>
            <div className="rounded-xl bg-white/85 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
              <div className="text-[11px] text-slate-500">Tổng câu đã luyện</div>
              <div className="text-lg font-black text-amber-600 dark:text-amber-400">
                {totalQuestionsDone} câu
              </div>
              <div className="text-[10px] text-slate-500">Streak: {progress.streak} ngày</div>
            </div>
          </div>
        </div>
      )}

      {/* Top KPI Dashboard Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Day Progress */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Tiến độ Lộ trình 90 ngày
            </span>
            <CalendarDays className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <div>
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                Ngày {progress.currentDay}
              </span>
              <span className="text-xs font-semibold text-slate-400"> / 90</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => void handleAdjustCurrentDay(-1)}
                className="rounded-md border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Lùi 1 ngày lộ trình"
              >
                -1
              </button>
              <button
                type="button"
                onClick={() => void handleAdjustCurrentDay(1)}
                className="rounded-md border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 text-[10px] font-bold hover:bg-slate-100 dark:hover:bg-slate-800"
                title="Tiến 1 ngày lộ trình"
              >
                +1
              </button>
            </div>
          </div>
          <div className="mt-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                style={{ width: `${Math.max(2, pct90)}%` }}
              />
            </div>
            <div className="mt-1.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              Giai đoạn {currentStage.stage}/3 • {uniqueCompletedCount}/90 ngày hoàn thành
            </div>
          </div>
        </div>

        {/* Card 2: Streak & Streak Freeze */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Chuỗi học liên tiếp (Streak)
            </span>
            <Flame className="h-4 w-4 text-orange-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-orange-600 dark:text-orange-400">
              {progress.streak}
            </span>
            <span className="text-xs font-semibold text-slate-500">ngày liên tiếp</span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1 font-semibold text-sky-600 dark:text-sky-400">
              <Snowflake className="h-3.5 w-3.5" />
              Freeze: {progress.streakFreezesLeft}/2 tháng này
            </span>
            {!todayCompletion && progress.streakFreezesLeft > 0 && (
              <button
                type="button"
                onClick={() => void handleCompleteToday('rest', true)}
                className="rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 px-2 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100"
                title="Dùng 1 lượt đóng băng để bảo toàn Streak hôm nay"
              >
                Đóng băng
              </button>
            )}
          </div>
        </div>

        {/* Card 3: ETS Score Estimate (Mini/Full Test only) */}
        <div className="rounded-2xl border border-indigo-200 dark:border-indigo-900/60 bg-gradient-to-br from-indigo-600 to-violet-700 p-5 text-white shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-indigo-100">
              Điểm ETS ước tính (Mini/Full)
            </span>
            <Award className="h-4 w-4 text-amber-300" />
          </div>
          {latestEts ? (
            <>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-3xl font-black">{latestEts.Total}</span>
                <span className="text-xs text-indigo-200">/ 990</span>
              </div>
              <div className="mt-2 flex items-center gap-3 text-xs font-semibold text-indigo-100">
                <span>L: {latestEts.Listening}/495</span>
                <span>•</span>
                <span>R: {latestEts.Reading}/495</span>
              </div>
            </>
          ) : (
            <div className="mt-2 text-xs text-indigo-100 leading-relaxed">
              Chưa có bài Mini/Full Test. Làm 1 đề đủ cả L+R vào Thứ 7 để hiển thị điểm ETS chính xác!
            </div>
          )}
        </div>

        {/* Card 4: Activity Summary */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Khối lượng luyện tập
            </span>
            <Target className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black text-slate-900 dark:text-white">
              {totalQuestionsDone}
            </span>
            <span className="text-xs font-semibold text-slate-500">câu đã giải</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] font-semibold">
            <span className="text-rose-600 dark:text-rose-400">
              {unresolvedMistakesCount} câu sai chưa vá
            </span>
            <span className="text-indigo-600 dark:text-indigo-400">
              {dueSrsCount} thẻ SRS đến hạn
            </span>
          </div>
        </div>
      </div>

      {/* TODAY'S MISSION CARD (Tách bạch currentDay vs Thứ thực tế T2–CN + Checklist đa kỹ năng) */}
      <div className="rounded-2xl border-2 border-indigo-200 dark:border-indigo-800/80 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 dark:bg-indigo-950/70 px-3 py-0.5 text-xs font-extrabold text-indigo-700 dark:text-indigo-300">
                Ngày {progress.currentDay}/90 • {activeTask.weekdayLabel} ({currentStage.name})
              </span>
              {todayCompletion && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Đã giữ Streak hôm nay
                  {todayCompletedCount > 1
                    ? ` (Học vượt ${todayCompletedCount} ngày!)`
                    : ` (${
                        todayCompletion.type === 'micro'
                          ? 'Micro 10p'
                          : todayCompletion.type === 'rest'
                            ? 'Phục hồi'
                            : 'Đủ bài'
                      })`}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {activeTask.title}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl">
              {activeTask.detail}
            </p>
          </div>

          {/* Weekday Override Pills (SPEC #6: tách currentDay khỏi Thứ thực tế, cho phép đổi lịch linh hoạt) */}
          <div className="shrink-0 space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Lịch theo Thứ thực tế (bấm để đổi buổi nếu cần):
            </div>
            <div className="flex flex-wrap gap-1">
              {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                const t = currentStage.weeklyPlan[wd];
                const isTodayReal = wd === realWeekday;
                const isSelected = wd === selectedWeekday;
                return (
                  <button
                    key={wd}
                    type="button"
                    onClick={() => setSelectedWeekday(wd)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition-all ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : isTodayReal
                          ? 'border border-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {t.shortWeekday}
                    {isTodayReal ? '•' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Multi-Skill Daily Checklist with Exact Daily Unit & Grammar Deep Links */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {dailyChecklist.map((item) => {
            const checked = checkedIds.includes(item.id);
            return (
              <div
                key={item.id}
                className={`flex items-start justify-between gap-2.5 rounded-xl border p-3.5 transition-all ${
                  checked
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/25'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/35 hover:border-indigo-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    setCheckedIds((prev) =>
                      prev.includes(item.id)
                        ? prev.filter((id) => id !== item.id)
                        : [...prev, item.id]
                    )
                  }
                  className="flex flex-1 items-start gap-3 text-left min-w-0"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      checked
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-bold ${
                        checked
                          ? 'line-through text-emerald-800 dark:text-emerald-300'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {item.sublabel}
                    </div>
                  </div>
                </button>

                {item.actionType && item.actionLabel && (
                  <button
                    type="button"
                    onClick={() => handleChecklistAction(item.actionType)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-indigo-100 dark:bg-indigo-950/70 hover:bg-indigo-200 dark:hover:bg-indigo-900 px-2.5 py-1.5 text-[11px] font-extrabold text-indigo-700 dark:text-indigo-300 transition-colors"
                  >
                    {item.actionLabel}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Primary Action Buttons + Study Ahead ("Học vượt") */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrimaryStartClick}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-extrabold text-white shadow-sm transition-colors"
            >
              <Play className="h-4 w-4 fill-current" />
              Bắt đầu bài tập hôm nay
            </button>

            <button
              type="button"
              onClick={() => setShowMicroModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-4 py-2.5 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 transition-colors"
            >
              <Zap className="h-4 w-4 text-amber-500" />
              Hôm nay bận (Micro 10p)
            </button>

            {activeTask.isRestDay && !todayCompletion && (
              <button
                type="button"
                onClick={() => void handleCompleteToday('rest', false)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white"
              >
                <Coffee className="h-4 w-4" />
                Xác nhận Nghỉ phục hồi CN (Giữ Streak)
              </button>
            )}
          </div>

          {!todayCompletion ? (
            <button
              type="button"
              onClick={() => void handleCompleteToday('full', false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white"
            >
              <ShieldCheck className="h-4 w-4" />
              Đánh dấu Hoàn thành Ngày {progress.currentDay}
            </button>
          ) : uniqueCompletedCount < 90 && !isCurrentDayCompleted ? (
            <button
              type="button"
              onClick={() => void handleStudyAheadComplete()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm"
              title="Bạn đã xong bài hôm nay! Bấm để chốt luôn Ngày tiếp theo (học vượt), tự mở Unit & Bài ngữ pháp mới"
            >
              <FastForward className="h-4 w-4" />
              Học vượt: Chốt xong Ngày {progress.currentDay}
            </button>
          ) : null}
        </div>
      </div>

      {/* 2 SEPARATE RECHARTS CHARTS (SPEC #2 strictly separated!) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* CHART 1: Official ETS Score Trend (Mini Test & Full Test ONLY) */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-indigo-500" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                1. Biểu đồ Điểm ETS (Listening / Reading / Tổng)
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chỉ tính từ bài <b>Mini Test</b> &amp; <b>Full Test</b> đủ cả Listening + Reading để tránh &ldquo;ảo điểm&rdquo;.
            </p>
          </div>

          {etsTrendData.length > 0 ? (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={etsTrendData}
                  margin={{ top: 10, right: 16, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 990]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: 12,
                      fontSize: 12,
                      borderColor: '#cbd5e1',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <ReferenceLine
                    y={800}
                    stroke="#10b981"
                    strokeDasharray="4 4"
                    label={{ value: 'Mục tiêu 800+', fill: '#10b981', fontSize: 10, position: 'insideTopRight' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Total"
                    name="Tổng ETS"
                    stroke="#6366f1"
                    strokeWidth={3}
                    dot={{ r: 4 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Listening"
                    name="Listening (/495)"
                    stroke="#0ea5e9"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="Reading"
                    name="Reading (/495)"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950/40 p-6 text-center space-y-2.5">
              <Award className="h-8 w-8 text-indigo-400" />
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Chưa có dữ liệu điểm ETS Mini / Full Test
              </div>
              <p className="text-xs text-slate-500 max-w-sm">
                Hãy hoàn thành bài <b>Đề Mẫu Đầy Đủ (Part 1–7)</b> hoặc nạp đề <b>ETS 2023 / YBM 2025</b> để biểu đồ vẽ đường tiến bộ Listening &amp; Reading riêng biệt!
              </p>
            </div>
          )}
        </div>

        {/* CHART 2: Part 1–7 Accuracy (%) & Avg Speed (sec/q) vs 800+ Benchmarks */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-500" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                2. Năng lực &amp; Tốc độ theo từng Part (P1–P7)
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Chuẩn tốc độ 800+: <b>Part 5 ≤ 20s</b> • <b>Part 6 ≤ 30s</b> • <b>Part 7 ≤ 55s</b>/câu.
            </p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={partBenchmarkData}
                margin={{ top: 10, right: 4, left: -16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="part" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" width={38} />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 90]}
                  tick={{ fontSize: 10 }}
                  unit="s"
                  width={34}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    fontSize: 12,
                    borderColor: '#cbd5e1',
                  }}
                />
                <Legend
                  wrapperStyle={{
                    fontSize: 10,
                    paddingTop: 6,
                    lineHeight: '16px',
                  }}
                />
                <Bar
                  yAxisId="left"
                  dataKey="accuracy"
                  name="Đúng (%)"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="avgSeconds"
                  name="TB (giây)"
                  fill="#f59e0b"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  yAxisId="right"
                  dataKey="targetSeconds"
                  name="Chuẩn 800+ (s)"
                  fill="#10b981"
                  opacity={0.4}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3-STAGE ROADMAP OVERVIEW (Full 7 Days Mon–Sun) */}
      <div className="space-y-4">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Toàn cảnh Lộ trình 3 Giai đoạn (90 Ngày chinh phục 800+)
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {ROADMAP_STAGES.map((st) => {
            const isCurrent = st.stage === currentStage.stage;
            return (
              <div
                key={st.stage}
                className={`rounded-2xl border p-5 shadow-sm space-y-3 ${
                  isCurrent
                    ? 'border-indigo-400 dark:border-indigo-600 bg-indigo-50/40 dark:bg-indigo-950/25 ring-1 ring-indigo-500/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-lg bg-indigo-100 dark:bg-indigo-950 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:text-indigo-300">
                    Ngày {st.dayRange[0]}–{st.dayRange[1]}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      Đang ở giai đoạn này
                    </span>
                  )}
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {st.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {st.subtitle}
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
                    const t = st.weeklyPlan[wd];
                    const highlightToday = isCurrent && wd === realWeekday;
                    return (
                      <div
                        key={wd}
                        className={`py-2 flex items-start gap-2.5 ${
                          highlightToday
                            ? 'text-indigo-700 dark:text-indigo-300 font-bold'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span
                          className={`w-7 shrink-0 rounded px-1 py-0.5 text-center text-[10px] font-extrabold ${
                            highlightToday
                              ? 'bg-indigo-600 text-white'
                              : wd === 0
                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {t.shortWeekday}
                        </span>
                        <span className="leading-snug">{t.title}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature H: Daily SRS & Study Reminder Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              reminderEnabled
                ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
            }`}
          >
            {reminderEnabled ? <Bell className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Nhắc lịch ôn thẻ SRS &amp; giữ Streak hằng ngày
              </h3>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">
                {notifPermission === 'granted'
                  ? 'Thông báo trình duyệt: Đã bật'
                  : notifPermission === 'denied'
                    ? 'Thông báo bị chặn'
                    : 'Dùng Lịch .ics cho iPhone/Android'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Nhận thông báo khi tới giờ học mà bạn còn thẻ SRS đến hạn. Trên <b>iPhone (Safari)</b>, hãy bấm <b>Thêm vào Lịch (.ics)</b> để chuông lịch hệ thống kêu đúng giờ mỗi ngày suốt 90 ngày dù đã đóng trình duyệt!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="time"
            value={reminderTime}
            onChange={(e) =>
              onUpdateReminder({ reminderEnabled, reminderTime: e.target.value || '20:00' })
            }
            aria-label="Giờ nhắc học hằng ngày"
            className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 font-mono text-xs font-bold text-slate-900 dark:text-white"
          />

          <button
            type="button"
            onClick={() => void handleToggleReminder()}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
              reminderEnabled
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            {reminderEnabled ? 'Đang bật nhắc' : 'Bật nhắc giờ này'}
          </button>

          {notifPermission === 'granted' && (
            <button
              type="button"
              onClick={() =>
                void showStudyNotification(
                  'TOEIC 800+ • Thông báo thử nghiệm',
                  `Nhắc lịch lúc ${reminderTime} đã hoạt động! Hiện có ${dueSrsCount} thẻ SRS cần ôn.`
                )
              }
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100"
            >
              Thử báo
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              downloadDailyReminderIcs(reminderTime);
              showToast(`Đã tải file lịch nhắc hằng ngày lúc ${reminderTime} (.ics) — mở file để thêm vào Lịch iPhone/Android!`);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/60 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Thêm vào Lịch iPhone/Android (.ics)
          </button>
        </div>
      </div>

      {/* 90-Day Visual Tracker Grid (Clickable to jump / study ahead!) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Bản đồ 90 ngày kiên trì ({uniqueCompletedCount}/90 ngày)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Bấm vào bất kỳ ô Ngày 1–90 nào để xem hoặc học vượt giáo trình (Unit + Ngữ pháp) của ngày đó.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-emerald-500" /> Đủ bài
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-amber-400" /> Micro 10p
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded bg-sky-400" /> Phục hồi / Freeze
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded ring-2 ring-indigo-600" /> Đang chọn
            </span>
          </div>
        </div>
        <div className="grid grid-cols-10 sm:grid-cols-[repeat(15,minmax(0,1fr))] md:grid-cols-[repeat(18,minmax(0,1fr))] gap-1.5">
          {Array.from({ length: 90 }, (_, idx) => {
            const d = idx + 1;
            const entry = completedDayNumbers.get(d);
            const status = entry?.type;
            const isCur = d === progress.currentDay;
            let cls =
              'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-indigo-100 dark:hover:bg-indigo-950/60';
            if (status === 'full') cls = 'bg-emerald-500 text-white font-bold hover:bg-emerald-600';
            else if (status === 'micro') cls = 'bg-amber-400 text-amber-950 font-bold hover:bg-amber-500';
            else if (status === 'rest') cls = 'bg-sky-400 text-white font-bold hover:bg-sky-500';

            return (
              <button
                key={d}
                type="button"
                onClick={() => void handleJumpToDay(d)}
                className={`flex h-7 items-center justify-center rounded-md text-[10px] font-mono transition-all ${cls} ${
                  isCur ? 'ring-2 ring-indigo-600 ring-offset-1 dark:ring-offset-slate-900' : ''
                }`}
                title={`Ngày ${d} — ${
                  status === 'full'
                    ? 'Hoàn thành đủ bài'
                    : status === 'micro'
                      ? 'Hoàn thành Micro-session 10p'
                      : status === 'rest'
                        ? 'Nghỉ phục hồi / Đóng băng'
                        : isCur
                          ? 'Đang học'
                          : 'Bấm để nhảy tới ngày này'
                }`}
              >
                {d}
              </button>
            );
          })}
        </div>
      </div>

      {/* MODAL 1: Start Today's Mission (Choose Real ETS Exam Bank vs AI Generate Batch) */}
      {showStartModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => !aiBusyMsg && setShowStartModal(false)}
        >
          <div
            className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  {activeTask.weekdayLabel} • Giai đoạn {currentStage.stage}
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Chọn nguồn đề cho bài tập hôm nay
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{activeTask.title}</p>
              </div>
              <button
                type="button"
                disabled={Boolean(aiBusyMsg)}
                onClick={() => setShowStartModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {aiBusyMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 p-3 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                <span>{aiBusyMsg}</span>
              </div>
            )}

            {aiError && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 p-3 text-xs text-rose-700 dark:text-rose-300">
                <span className="flex items-center gap-1.5">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {aiError}
                </span>
                {aiError.includes('API Key') && (
                  <button
                    type="button"
                    onClick={onOpenApiKeyModal}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    <KeyRound className="h-3 w-3" /> Cài API Key
                  </button>
                )}
              </div>
            )}

            {/* Option 1: Real Exam Bank (ETS / YBM / PDF) */}
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">
                  <FolderOpen className="h-4 w-4" />
                  Cách 1 (Khuyên dùng cho Listening &amp; Full/Mini Test): Chọn từ Ngân hàng đề thật
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowStartModal(false);
                    onOpenImportStudio();
                  }}
                  className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                >
                  + Nhập PDF/MP3 mới
                </button>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {matchingBankExams.slice(0, 5).map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      setShowStartModal(false);
                      onSelectExamToStart(ex);
                    }}
                    className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-left text-xs hover:border-indigo-400 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {ex.title}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Part {ex.parts.join(', ')} • {ex.durationMinutes} phút
                      </div>
                    </div>
                    <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white shrink-0">
                      Chọn
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Option 2: Zero-Token Offline Drills (Vocab Cloze + Word Families) */}
            <div className="rounded-xl border border-violet-200 dark:border-violet-900/60 bg-violet-50/40 dark:bg-violet-950/20 p-4 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-violet-800 dark:text-violet-300">
                <GraduationCap className="h-4 w-4" />
                Cách 2 (100% Offline • 0 Token AI): Tự sinh đề Part 5 ngay lập tức
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Không tốn hạn mức Gemini API — luyện ngay đúng Unit hôm nay (<b>Unit {dailyAssignment.vocabUnitIndex}</b>) hoặc 50 họ từ chuẩn ETS:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleStartOfflineVocabDrill()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600 hover:bg-violet-700 px-3 py-2 text-xs font-bold text-white"
                >
                  <Zap className="h-3.5 w-3.5" />
                  20 câu Part 5 Unit {dailyAssignment.vocabUnitIndex} (0 Token)
                </button>
                <button
                  type="button"
                  onClick={() => void handleStartOfflineWordFamilyDrill()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 px-3 py-2 text-xs font-bold text-white"
                >
                  <Layers className="h-3.5 w-3.5" />
                  20 câu Họ từ Word Form (0 Token)
                </button>
              </div>
            </div>

            {/* Option 3: AI Generate Batch 15-20 Questions */}
            {activeTask.aiBatchPart && (
              <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="max-w-sm">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-800 dark:text-indigo-300">
                    <Sparkles className="h-4 w-4" />
                    Cách 3: AI Sinh đề mới ngay (Batch {activeTask.aiBatchCount ?? 15} câu)
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                    Gemini AI soạn ngay bộ {activeTask.aiBatchCount ?? 15} câu Part{' '}
                    {activeTask.aiBatchPart} chuẩn format ETS kèm lời giải &amp; audio script (nếu là Listening).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={Boolean(aiBusyMsg)}
                  onClick={() => void handleGenerateTodayAiBatch()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Sinh &amp; Làm ngay
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Micro-session 10 phút (Hôm nay bận vẫn giữ Streak) */}
      {showMicroModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
          onClick={() => setShowMicroModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Zap className="h-3.5 w-3.5" /> Chế độ Hôm nay bận
                </span>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">
                  Micro-session 10 phút giữ Streak
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Chỉ cần hoàn thành 1 trong 3 hoạt động siêu gọn dưới đây là vẫn được tính giữ chuỗi ngày học!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowMicroModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleStartMicroPart5}
                className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 text-left hover:border-indigo-400 transition-colors"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    1. Làm nhanh 10 câu Part 5 Speed Drill (~5 phút)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Mở bộ đề Part 5 bấm giờ 20s/câu chạy 100% Offline.
                  </div>
                </div>
                <Play className="h-4 w-4 text-indigo-600 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMicroModal(false);
                  onGoToMistakes('srs');
                }}
                className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 text-left hover:border-indigo-400 transition-colors"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    2. Ôn 15 thẻ Flashcard Paraphrase SRS (~5 phút)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Hiện có {dueSrsCount} thẻ đến hạn ôn hôm nay.
                  </div>
                </div>
                <Layers className="h-4 w-4 text-violet-600 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMicroModal(false);
                  onGoToStudy({
                    pillar: 'vocab',
                    vocabTopic: dailyAssignment.vocabTopic,
                    onlyUnmastered: dailyAssignment.vocabMode === 'review_unmastered',
                  });
                }}
                className="w-full flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700 p-3.5 text-left hover:border-indigo-400 transition-colors"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white">
                    3. Quiz 10 từ vựng Unit {dailyAssignment.vocabUnitIndex} (~4 phút)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Vào thẳng {dailyAssignment.vocabTopic} làm 1 lượt Quiz Đọc/Nghe.
                  </div>
                </div>
                <BookOpenCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              </button>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowMicroModal(false);
                  void handleCompleteToday('micro', false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-4 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-4 w-4" />
                Tôi đã xong 10 phút — Ghi nhận giữ Streak!
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
