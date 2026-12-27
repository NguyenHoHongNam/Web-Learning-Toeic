import type { StudyDayCompletion, StudyProgress, ToeicPart } from '../types/toeic';
import { CORE_VOCABULARY, GRAMMAR_LESSONS } from '../data/studyCurriculum';

export interface DailyScheduleTask {
  weekday: number; // 0 = CN, 1 = T2 ... 6 = T7
  weekdayLabel: string;
  shortWeekday: string;
  title: string;
  detail: string;
  recommendedParts: ToeicPart[];
  primaryAction: 'exam_or_ai' | 'srs_review' | 'mistakes_retry' | 'rest_review' | 'speed_drill';
  aiBatchPart?: Exclude<ToeicPart, 1>;
  aiBatchCount?: number;
  isRestDay?: boolean;
}

export interface StageDefinition {
  stage: 1 | 2 | 3;
  name: string;
  dayRange: [number, number];
  subtitle: string;
  colorClass: string;
  weeklyPlan: Record<number, DailyScheduleTask>; // keyed by JS getDay() (0..6)
}

export const ROADMAP_STAGES: StageDefinition[] = [
  {
    stage: 1,
    name: 'Giai đoạn 1: Xây nền & Bẫy ngữ pháp',
    dayRange: [1, 30],
    subtitle: 'Ngày 1–30 • Chuẩn hóa Part 1, 2, 5, 6 & Từ vựng Paraphrase cốt lõi',
    colorClass: 'emerald',
    weeklyPlan: {
      1: {
        weekday: 1,
        weekdayLabel: 'Thứ Hai',
        shortWeekday: 'T2',
        title: 'Luyện nghe Part 1 & Part 2 (Phản xạ 3 từ đầu)',
        detail: 'Luyện tranh tả hành động vs. trạng thái (Part 1) + câu trả lời gián tiếp & bẫy đồng âm (Part 2).',
        recommendedParts: [1, 2],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 2,
        aiBatchCount: 15,
      },
      2: {
        weekday: 2,
        weekdayLabel: 'Thứ Ba',
        shortWeekday: 'T3',
        title: '30 câu Part 5 + 2 đoạn Part 6 (Ngữ pháp cốt lõi)',
        detail: 'Áp dụng kỹ thuật nhìn 4 đáp án trước; chốt câu Word Form trong ≤10s, tổng Part 5 ≤20s/câu.',
        recommendedParts: [5, 6],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 5,
        aiBatchCount: 20,
      },
      3: {
        weekday: 3,
        weekdayLabel: 'Thứ Tư',
        shortWeekday: 'T4',
        title: 'Luyện nghe Part 1 & Part 2 + Chép chính tả câu sai',
        detail: 'Tăng tốc nghe 1.0x–1.1x và bật Dictation chép lại các câu Part 2 bị bẫy.',
        recommendedParts: [1, 2],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 2,
        aiBatchCount: 15,
      },
      4: {
        weekday: 4,
        weekdayLabel: 'Thứ Năm',
        shortWeekday: 'T5',
        title: '30 câu Part 5 + 2 đoạn Part 6 (Chèn câu & Liên từ)',
        detail: 'Tập trung bẫy Liên từ vs. Giới từ, Rút gọn MĐQH và câu chèn mạch văn Part 6.',
        recommendedParts: [5, 6],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 6,
        aiBatchCount: 16,
      },
      5: {
        weekday: 5,
        weekdayLabel: 'Thứ Sáu',
        shortWeekday: 'T6',
        title: 'Ôn từ vựng Paraphrase & Flashcard SRS',
        detail: 'Quét sạch hàng đợi thẻ SRS (1–3–7–14 ngày) và làm Quiz 20 từ trong kho 900 từ TOEIC.',
        recommendedParts: [5],
        primaryAction: 'srs_review',
      },
      6: {
        weekday: 6,
        weekdayLabel: 'Thứ Bảy',
        shortWeekday: 'T7',
        title: 'Làm Mini Test 100 câu (Đo điểm ETS thực tế)',
        detail: 'Ưu tiên chọn bộ đề ETS/YBM/TNT thật đã nhập ở Exam Mode để ghi nhận điểm quy đổi ETS 10–990.',
        recommendedParts: [1, 2, 3, 4, 5, 6, 7],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 5,
        aiBatchCount: 20,
      },
      0: {
        weekday: 0,
        weekdayLabel: 'Chủ Nhật',
        shortWeekday: 'CN',
        title: 'Chữa kỹ đề Thứ 7 & Nghỉ phục hồi (Bảo vệ Streak)',
        detail: 'Chạy AI giải thích các câu sai hôm qua, lưu Paraphrase vào SRS rồi nghỉ ngơi phục hồi não bộ.',
        recommendedParts: [],
        primaryAction: 'rest_review',
        isRestDay: true,
      },
    },
  },
  {
    stage: 2,
    name: 'Giai đoạn 2: Tăng tốc Part 3, 4 & Part 7',
    dayRange: [31, 60],
    subtitle: 'Ngày 31–60 • Pre-reading Part 3–4, Đọc đoạn kép/ba Part 7 & Full Test 200 câu',
    colorClass: 'indigo',
    weeklyPlan: {
      1: {
        weekday: 1,
        weekdayLabel: 'Thứ Hai',
        shortWeekday: 'T2',
        title: 'Luyện sâu Part 3 & Part 4 (Pre-reading + Biểu đồ Graphic)',
        detail: 'Đọc trước 3 câu hỏi trong 10–15s chuyển đoạn, bắt từ khóa Paraphrase và đối chiếu cột biểu đồ.',
        recommendedParts: [3, 4],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 3,
        aiBatchCount: 15,
      },
      2: {
        weekday: 2,
        weekdayLabel: 'Thứ Ba',
        shortWeekday: 'T3',
        title: 'Luyện Part 7 (Đoạn đơn & Đoạn kép — Scan + Highlight)',
        detail: 'Giữ tốc độ ≤55s/câu, bôi vàng bằng chứng và đẩy câu NOT/TRUE xuống cuối nhóm.',
        recommendedParts: [7],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 7,
        aiBatchCount: 15,
      },
      3: {
        weekday: 3,
        weekdayLabel: 'Thứ Tư',
        shortWeekday: 'T4',
        title: 'Luyện sâu Part 3 & Part 4 + Shadowing & Dictation',
        detail: 'Lặp đoạn A–B các đoạn hội thoại khó và chép chính tả câu chứa bẫy suy luận (Implied meaning).',
        recommendedParts: [3, 4],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 4,
        aiBatchCount: 15,
      },
      4: {
        weekday: 4,
        weekdayLabel: 'Thứ Năm',
        shortWeekday: 'T5',
        title: 'Luyện Part 7 (Đoạn kép & Đoạn ba — Liên kết chéo)',
        detail: 'Tập trung kỹ năng Cross-referencing nối dữ liệu giữa bảng giá/lịch trình và email phản hồi.',
        recommendedParts: [7],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 7,
        aiBatchCount: 15,
      },
      5: {
        weekday: 5,
        weekdayLabel: 'Thứ Sáu',
        shortWeekday: 'T6',
        title: 'Làm lại các câu từng sai & Vá Top 3 lỗ hổng',
        detail: 'Vào Sổ tay lỗi sai bấm "Làm lại các câu từng sai" hoặc "AI Sinh đề vá điểm yếu".',
        recommendedParts: [],
        primaryAction: 'mistakes_retry',
      },
      6: {
        weekday: 6,
        weekdayLabel: 'Thứ Bảy',
        shortWeekday: 'T7',
        title: 'Làm Full Test 200 câu (120 phút chuẩn ETS)',
        detail: 'Làm liên mạch Exam Mode từ bộ ETS 2023 / YBM 2025 đã nhập để luyện sức bền và đo điểm 990.',
        recommendedParts: [1, 2, 3, 4, 5, 6, 7],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 7,
        aiBatchCount: 15,
      },
      0: {
        weekday: 0,
        weekdayLabel: 'Chủ Nhật',
        shortWeekday: 'CN',
        title: 'Chữa chuyên sâu Full Test T7 & Nghỉ phục hồi',
        detail: 'Rà lại câu gắn cờ, chạy AI giải thích tuần tự câu sai và ghi chú lỗi lặp lại.',
        recommendedParts: [],
        primaryAction: 'rest_review',
        isRestDay: true,
      },
    },
  },
  {
    stage: 3,
    name: 'Giai đoạn 3: Thực chiến & Tốc độ 800+',
    dayRange: [61, 90],
    subtitle: 'Ngày 61–90 • Bấm giờ gắt (10p P5 / 8p P6 / 55p P7), Dictation & Speed Drill',
    colorClass: 'violet',
    weeklyPlan: {
      1: {
        weekday: 1,
        weekdayLabel: 'Thứ Hai',
        shortWeekday: 'T2',
        title: 'Full Test bấm giờ gắt (10p P5 • 8p P6 • 55p P7)',
        detail: 'Kỷ luật Time Boxing tuyệt đối: quá 30s Part 5 hoặc 80s Part 7 → gắn cờ (F) đi tiếp ngay!',
        recommendedParts: [1, 2, 3, 4, 5, 6, 7],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 5,
        aiBatchCount: 20,
      },
      2: {
        weekday: 2,
        weekdayLabel: 'Thứ Ba',
        shortWeekday: 'T3',
        title: 'Chữa đề chuyên sâu & Nghe chép chính tả câu sai',
        detail: 'Mở Sổ tay lỗi sai xử lý 100% câu sai hôm qua, bật Dictation các câu Listening bị hụt từ.',
        recommendedParts: [],
        primaryAction: 'mistakes_retry',
      },
      3: {
        weekday: 3,
        weekdayLabel: 'Thứ Tư',
        shortWeekday: 'T4',
        title: 'Full Test bấm giờ gắt #2 (Rèn sức bền 120 phút)',
        detail: 'Duy trì nhịp làm bài thực chiến, không tạm dừng, tối ưu độ chính xác 20 câu cuối Part 7.',
        recommendedParts: [1, 2, 3, 4, 5, 6, 7],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 7,
        aiBatchCount: 15,
      },
      4: {
        weekday: 4,
        weekdayLabel: 'Thứ Năm',
        shortWeekday: 'T5',
        title: 'Chữa đề chuyên sâu & Nghe chép chính tả câu sai',
        detail: 'Tổng rà Error Tag lặp lại nhiều nhất, chạy AI Sinh đề vá điểm yếu 15 câu.',
        recommendedParts: [],
        primaryAction: 'mistakes_retry',
      },
      5: {
        weekday: 5,
        weekdayLabel: 'Thứ Sáu',
        shortWeekday: 'T6',
        title: 'Speed Drill tốc độ cao (Part 5 ≤15s/câu + Ôn SRS)',
        detail: 'Bắn tốc độ 20 câu Part 5 mức 800+ và chốt sạch bộ Flashcard Paraphrase.',
        recommendedParts: [5],
        primaryAction: 'speed_drill',
        aiBatchPart: 5,
        aiBatchCount: 20,
      },
      6: {
        weekday: 6,
        weekdayLabel: 'Thứ Bảy',
        shortWeekday: 'T7',
        title: 'Full Test chuẩn phòng thi (Mục tiêu 800+)',
        detail: 'Chốt điểm ETS tuần để cập nhật đường xu hướng Listening & Reading trên biểu đồ.',
        recommendedParts: [1, 2, 3, 4, 5, 6, 7],
        primaryAction: 'exam_or_ai',
        aiBatchPart: 5,
        aiBatchCount: 20,
      },
      0: {
        weekday: 0,
        weekdayLabel: 'Chủ Nhật',
        shortWeekday: 'CN',
        title: 'Tổng kết điểm yếu tuần & Nghỉ phục hồi',
        detail: 'Xem lại biểu đồ tốc độ từng Part, bảo vệ Streak và giữ tinh thần thoải mái trước tuần mới.',
        recommendedParts: [],
        primaryAction: 'rest_review',
        isRestDay: true,
      },
    },
  },
];

export function getTodayIsoDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getYesterdayIsoDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function getStageForDay(currentDay: number): StageDefinition {
  if (currentDay <= 30) return ROADMAP_STAGES[0];
  if (currentDay <= 60) return ROADMAP_STAGES[1];
  return ROADMAP_STAGES[2];
}

export function normalizeMonthlyFreezes(progress: StudyProgress): StudyProgress {
  const currentMonth = getTodayIsoDate().slice(0, 7);
  if (progress.lastFreezeResetMonth !== currentMonth) {
    return {
      ...progress,
      streakFreezesLeft: 2,
      lastFreezeResetMonth: currentMonth,
    };
  }
  return progress;
}

/**
 * Extracts a map of completed day numbers (1..90) across BOTH normal daily keys ('YYYY-MM-DD')
 * and study-ahead keys ('YYYY-MM-DD#dayN').
 */
export function getCompletedDayNumbersMap(
  progress: StudyProgress
): Map<number, StudyDayCompletion> {
  const map = new Map<number, StudyDayCompletion>();
  for (const entry of Object.values(progress.completedDays)) {
    if (entry && typeof entry.dayNumber === 'number') {
      const existing = map.get(entry.dayNumber);
      if (!existing || entry.completedAt >= existing.completedAt) {
        map.set(entry.dayNumber, entry);
      }
    }
  }
  return map;
}

/**
 * Finds the next uncompleted day number >= startFrom (wrapping 1..90), or 90 if all done.
 */
function findNextUncompletedDay(
  completedMap: Map<number, StudyDayCompletion>,
  startFrom: number
): number {
  for (let d = Math.max(1, startFrom); d <= 90; d++) {
    if (!completedMap.has(d)) return d;
  }
  for (let d = 1; d < Math.min(90, startFrom); d++) {
    if (!completedMap.has(d)) return d;
  }
  return 90;
}

/**
 * Records today's FIRST study completion ('full' | 'micro' | 'rest') and updates streak + currentDay cleanly.
 * If today is already completed, use `markStudyAheadDayCompleted` for explicit study-ahead ("Học vượt")
 * so Streak stays honest (+1 max per calendar day) while allowing multiple roadmap days to be completed!
 */
export function markTodayCompleted(
  rawProgress: StudyProgress,
  type: 'full' | 'micro' | 'rest',
  consumeFreeze = false
): StudyProgress {
  const progress = normalizeMonthlyFreezes(rawProgress);
  const today = getTodayIsoDate();
  const yesterday = getYesterdayIsoDate();

  if (consumeFreeze && progress.streakFreezesLeft <= 0) {
    return progress;
  }

  const alreadyDoneToday = Boolean(progress.completedDays[today]);
  if (alreadyDoneToday) {
    return progress;
  }

  const continuedFromYesterday =
    progress.lastStudyDate === yesterday || progress.lastStudyDate === today;

  const nextStreak = continuedFromYesterday ? progress.streak + 1 : 1;

  const nextCompletedDays: Record<string, StudyDayCompletion> = {
    ...progress.completedDays,
    [today]: {
      dayNumber: progress.currentDay,
      type,
      completedAt: Date.now(),
    },
  };

  const completedMap = getCompletedDayNumbersMap({
    ...progress,
    completedDays: nextCompletedDays,
  });
  const nextDay = findNextUncompletedDay(completedMap, progress.currentDay + 1);

  return {
    ...progress,
    currentDay: nextDay,
    streak: nextStreak,
    streakFreezesLeft: consumeFreeze
      ? Math.max(0, progress.streakFreezesLeft - 1)
      : progress.streakFreezesLeft,
    lastStudyDate: today,
    completedDays: nextCompletedDays,
  };
}

/**
 * Study Ahead ("Học vượt"): Allows a motivated learner to complete additional roadmap days
 * on the SAME calendar day without inflating Streak (+1/calendar day max).
 */
export function markStudyAheadDayCompleted(
  rawProgress: StudyProgress,
  type: 'full' | 'micro' = 'full'
): StudyProgress {
  const progress = normalizeMonthlyFreezes(rawProgress);
  const today = getTodayIsoDate();

  // If today's first completion hasn't been recorded yet, use normal completion first
  if (!progress.completedDays[today]) {
    return markTodayCompleted(progress, type, false);
  }

  const dayToMark = Math.max(1, Math.min(90, progress.currentDay));
  const completedMap = getCompletedDayNumbersMap(progress);
  if (completedMap.has(dayToMark)) {
    const nextUncompleted = findNextUncompletedDay(completedMap, dayToMark + 1);
    return { ...progress, currentDay: nextUncompleted };
  }

  const key = `${today}#day${dayToMark}`;
  const nextCompletedDays: Record<string, StudyDayCompletion> = {
    ...progress.completedDays,
    [key]: {
      dayNumber: dayToMark,
      type,
      completedAt: Date.now(),
    },
  };

  const nextMap = getCompletedDayNumbersMap({
    ...progress,
    completedDays: nextCompletedDays,
  });
  const nextDay = findNextUncompletedDay(nextMap, dayToMark + 1);

  return {
    ...progress,
    currentDay: nextDay,
    completedDays: nextCompletedDays,
  };
}

/**
 * Starts a fresh 90-day sprint cycle after graduating Day 90 while preserving streak & exam/vocab history.
 */
export function resetRoadmapCycle(rawProgress: StudyProgress): StudyProgress {
  const progress = normalizeMonthlyFreezes(rawProgress);
  return {
    ...progress,
    startDate: getTodayIsoDate(),
    currentDay: 1,
    completedDays: {},
  };
}

/* ==================== EXACT DAILY CURRICULUM ASSIGNMENT (DAY 1 -> DAY 90) ==================== */

const ORDERED_VOCAB_TOPICS: string[] = Array.from(
  new Set(CORE_VOCABULARY.map((v) => v.topic))
);

export interface DailyCurriculumAssignment {
  dayNumber: number;
  vocabTopic: string;
  vocabUnitIndex: number; // 1..36
  vocabMode: 'new' | 'review_unmastered';
  vocabLabel: string;
  vocabDetail: string;
  grammarLessonId: string;
  grammarLessonOrder: number;
  grammarLessonTitle: string;
  grammarMode: 'learn' | 'drill_review';
  grammarLabel: string;
  grammarDetail: string;
  listeningFocus: string;
}

/**
 * Deterministic Day 1..90 assignment across all 36 Vocab Units (900 words) & 22 Grammar Lessons:
 * - Vocab:
 *   • Days 1–36: Learn NEW Unit 1 → Unit 36 (25 words/day = all 900 words!)
 *   • Days 37–72: Round 2 Review Unit 1 → Unit 36 (filter "Chưa thuộc")
 *   • Days 73–90: High-Band Sprint Review Unit 19 → Unit 36 (Band 800–900+ words)
 * - Grammar:
 *   • Days 1–22: Learn NEW Lesson 1 → Lesson 22 (all 22 lessons & 220 exercises!)
 *   • Days 23–44: Round 2 Drill Review Lesson 1 → Lesson 22
 *   • Days 45–66: Round 3 Speed Review Lesson 1 → Lesson 22
 *   • Days 67–90: High-Band 800+ Grammar Focus (Lessons 13–22 cycling)
 */
export function getDailyCurriculumAssignment(
  dayNumber: number
): DailyCurriculumAssignment {
  const d = Math.max(1, Math.min(90, Math.floor(dayNumber)));
  const totalUnits = ORDERED_VOCAB_TOPICS.length; // 36
  const totalLessons = GRAMMAR_LESSONS.length; // 22

  // 1. Vocabulary Unit mapping
  let vocabUnitIdx0: number;
  let vocabMode: 'new' | 'review_unmastered';
  let vocabLabel: string;
  let vocabDetail: string;

  if (d <= totalUnits) {
    vocabUnitIdx0 = d - 1;
    vocabMode = 'new';
    const topic = ORDERED_VOCAB_TOPICS[vocabUnitIdx0] ?? 'Unit 1: Contracts & Legal';
    vocabLabel = `Học mới ${topic} (25 từ)`;
    vocabDetail = 'Đọc ví dụ + nghe phát âm + làm 1 lượt Quiz Đọc/Nghe 10 từ và tích "Đã thuộc".';
  } else if (d <= totalUnits * 2) {
    vocabUnitIdx0 = d - totalUnits - 1;
    vocabMode = 'review_unmastered';
    const topic = ORDERED_VOCAB_TOPICS[vocabUnitIdx0] ?? 'Unit 1: Contracts & Legal';
    vocabLabel = `Ôn vòng 2 (từ chưa thuộc): ${topic}`;
    vocabDetail = 'Lọc chế độ "Chưa thuộc" để quét sạch các từ hay quên và đẩy từ khó vào SRS.';
  } else {
    // Days 73–90: Band 800–900+ Units 19–36 (indices 18..35)
    vocabUnitIdx0 = Math.min(totalUnits - 1, 18 + ((d - totalUnits * 2 - 1) % 18));
    vocabMode = 'review_unmastered';
    const topic = ORDERED_VOCAB_TOPICS[vocabUnitIdx0] ?? ORDERED_VOCAB_TOPICS[totalUnits - 1];
    vocabLabel = `Tổng ôn Band 800–900+: ${topic}`;
    vocabDetail = 'Phản xạ tốc độ cao với cụm từ thương mại nâng cao & làm 20 câu Part 5 Đục lỗ Offline.';
  }

  const vocabTopic = ORDERED_VOCAB_TOPICS[vocabUnitIdx0] ?? ORDERED_VOCAB_TOPICS[0];

  // 2. Grammar Lesson mapping
  let lessonIdx0: number;
  let grammarMode: 'learn' | 'drill_review';
  let grammarLabel: string;
  let grammarDetail: string;

  if (d <= totalLessons) {
    lessonIdx0 = d - 1;
    grammarMode = 'learn';
    const les = GRAMMAR_LESSONS[lessonIdx0];
    grammarLabel = `Học mới Bài ${les.order}: ${les.title}`;
    grammarDetail = `Nắm công thức cốt lõi + làm hết ${les.quickCheck.length} câu thực hành offline có giải thích.`;
  } else if (d <= totalLessons * 3) {
    lessonIdx0 = (d - 1) % totalLessons;
    grammarMode = 'drill_review';
    const les = GRAMMAR_LESSONS[lessonIdx0];
    const round = d <= totalLessons * 2 ? 2 : 3;
    grammarLabel = `Ôn vòng ${round} Bài ${les.order}: ${les.title}`;
    grammarDetail = 'Mở chế độ bấm giờ Phòng thi làm lại 10 câu đạt mốc ≤15s/câu (100% Offline).';
  } else {
    // Days 67–90: Advanced 800+ Grammar Lessons 13..22
    const advStart = Math.min(12, totalLessons - 1);
    const advSpan = Math.max(1, totalLessons - advStart);
    lessonIdx0 = advStart + ((d - totalLessons * 3 - 1) % advSpan);
    grammarMode = 'drill_review';
    const les = GRAMMAR_LESSONS[lessonIdx0];
    grammarLabel = `Ôn sâu 800+ Bài ${les.order}: ${les.title}`;
    grammarDetail = 'Củng cố chuyên đề phân hóa band 800+ (rút gọn, đảo ngữ, giả định, liên kết Part 6).';
  }

  const lesson = GRAMMAR_LESSONS[lessonIdx0] ?? GRAMMAR_LESSONS[0];

  // 3. Listening mastery focus per stage
  const listeningFocus =
    d <= 30
      ? 'Nghe 5–10p mục Listening (30 cụm Part 1 + 20 mẫu gián tiếp Part 2 + 24 cặp đồng âm) & Shadowing.'
      : d <= 60
        ? 'Luyện 3–5 câu Hàm ý Part 3–4 (Implied Meaning) + 20 bẫy Biểu đồ/Paraphrase & Shadowing.'
        : 'Nghe chép chính tả (Dictation) 3–5 câu sai trong Sổ tay lỗi sai + Shadowing tốc độ 1.0x–1.1x.';

  return {
    dayNumber: d,
    vocabTopic,
    vocabUnitIndex: vocabUnitIdx0 + 1,
    vocabMode,
    vocabLabel,
    vocabDetail,
    grammarLessonId: lesson.id,
    grammarLessonOrder: lesson.order,
    grammarLessonTitle: lesson.title,
    grammarMode,
    grammarLabel,
    grammarDetail,
    listeningFocus,
  };
}

export interface MultiSkillChecklistItem {
  id: string;
  label: string;
  sublabel: string;
  actionType?: 'exam' | 'vocab' | 'grammar' | 'listening' | 'srs';
  actionLabel?: string;
}

export function getDailyMultiSkillChecklist(
  task: DailyScheduleTask,
  assignment: DailyCurriculumAssignment,
  dueSrsCount: number
): MultiSkillChecklistItem[] {
  return [
    {
      id: 'core_task',
      label: `Nhiệm vụ chính (${task.weekdayLabel}): ${task.title}`,
      sublabel: task.detail,
      actionType: 'exam',
      actionLabel: 'Làm ngay',
    },
    {
      id: 'daily_vocab',
      label: `Từ vựng Ngày ${assignment.dayNumber}: ${assignment.vocabLabel}`,
      sublabel: assignment.vocabDetail,
      actionType: 'vocab',
      actionLabel: `Mở Unit ${assignment.vocabUnitIndex}`,
    },
    {
      id: 'daily_grammar',
      label: `Ngữ pháp Ngày ${assignment.dayNumber}: ${assignment.grammarLabel}`,
      sublabel: assignment.grammarDetail,
      actionType: 'grammar',
      actionLabel: `Mở Bài ${assignment.grammarLessonOrder}`,
    },
    {
      id: 'dictation_shadowing',
      label: `Tai – Miệng & SRS (${dueSrsCount} thẻ đến hạn)`,
      sublabel: assignment.listeningFocus,
      actionType: dueSrsCount > 0 ? 'srs' : 'listening',
      actionLabel: dueSrsCount > 0 ? `Ôn ${dueSrsCount} thẻ SRS` : 'Mở Listening',
    },
  ];
}
