import type { StudyProgress, ToeicPart } from '../types/toeic';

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
        detail: 'Quét sạch hàng đợi thẻ SRS (1–3–7–14 ngày) và làm Quiz 20 từ trong kho 600 từ TOEIC.',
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
 * Records today's study completion ('full' | 'micro' | 'rest') and updates streak + currentDay cleanly.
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
  const continuedFromYesterday =
    progress.lastStudyDate === yesterday || progress.lastStudyDate === today;

  const nextStreak = alreadyDoneToday
    ? Math.max(1, progress.streak)
    : continuedFromYesterday
      ? progress.streak + 1
      : 1;

  const nextDay = alreadyDoneToday
    ? progress.currentDay
    : Math.min(90, progress.currentDay + 1);

  return {
    ...progress,
    currentDay: nextDay,
    streak: nextStreak,
    streakFreezesLeft: consumeFreeze
      ? Math.max(0, progress.streakFreezesLeft - 1)
      : progress.streakFreezesLeft,
    lastStudyDate: today,
    completedDays: {
      ...progress.completedDays,
      [today]: {
        dayNumber: progress.currentDay,
        type,
        completedAt: Date.now(),
      },
    },
  };
}

export interface MultiSkillChecklistItem {
  id: string;
  label: string;
  sublabel: string;
}

export function getDailyMultiSkillChecklist(
  task: DailyScheduleTask,
  dueSrsCount: number
): MultiSkillChecklistItem[] {
  return [
    {
      id: 'core_task',
      label: `Nhiệm vụ chính (${task.weekdayLabel}): ${task.title}`,
      sublabel: task.detail,
    },
    {
      id: 'daily_vocab',
      label: 'Từ vựng hằng ngày: Học & Quiz 15–25 từ trong kho 600 từ cốt lõi',
      sublabel: 'Tích "Đã thuộc" các từ mới và đẩy cụm khó vào Flashcard SRS.',
    },
    {
      id: 'dictation_shadowing',
      label: 'Phản xạ Tai – Miệng (Dictation / Shadowing 10 phút)',
      sublabel: 'Nghe chép chính tả 3–5 câu sai hoặc đọc nhại theo audio tốc độ 1.0x.',
    },
    {
      id: 'srs_sweep',
      label: `Ôn thẻ Flashcard SRS đến hạn (${dueSrsCount} thẻ hôm nay)`,
      sublabel: 'Giữ nhịp lặp lại ngắt quãng 1 → 3 → 7 → 14 ngày để nhớ Paraphrase lâu dài.',
    },
  ];
}
