import type {
  AnswerOption,
  EtsScore,
  ExamSet,
  PartStat,
  QuestionGroup,
  ToeicPart,
} from '../types/toeic';

export interface PartPacingRule {
  part: ToeicPart;
  label: string;
  section: 'Listening' | 'Reading';
  targetSeconds: number;
  softAlertSeconds: number;
  defaultMinutesPerQuestion: number;
}

export const PART_PACING_RULES: Record<ToeicPart, PartPacingRule> = {
  1: {
    part: 1,
    label: 'Part 1: Photographs',
    section: 'Listening',
    targetSeconds: 20,
    softAlertSeconds: 35,
    defaultMinutesPerQuestion: 0.75,
  },
  2: {
    part: 2,
    label: 'Part 2: Question-Response',
    section: 'Listening',
    targetSeconds: 18,
    softAlertSeconds: 30,
    defaultMinutesPerQuestion: 0.5,
  },
  3: {
    part: 3,
    label: 'Part 3: Conversations',
    section: 'Listening',
    targetSeconds: 25,
    softAlertSeconds: 45,
    defaultMinutesPerQuestion: 0.8,
  },
  4: {
    part: 4,
    label: 'Part 4: Short Talks',
    section: 'Listening',
    targetSeconds: 25,
    softAlertSeconds: 45,
    defaultMinutesPerQuestion: 0.8,
  },
  5: {
    part: 5,
    label: 'Part 5: Incomplete Sentences',
    section: 'Reading',
    targetSeconds: 20,
    softAlertSeconds: 30,
    defaultMinutesPerQuestion: 0.35,
  },
  6: {
    part: 6,
    label: 'Part 6: Text Completion',
    section: 'Reading',
    targetSeconds: 30,
    softAlertSeconds: 45,
    defaultMinutesPerQuestion: 0.5,
  },
  7: {
    part: 7,
    label: 'Part 7: Reading Comprehension',
    section: 'Reading',
    targetSeconds: 55,
    softAlertSeconds: 80,
    defaultMinutesPerQuestion: 1.0,
  },
};

export function isListeningPart(part: ToeicPart): boolean {
  return part <= 4;
}

/**
 * Standard ETS TOEIC score conversion approximation (5 to 495 per section, 5-point increments).
 * Calibrated against official ETS conversion tables (Listening slightly more generous at top end).
 */
export function rawToListeningScore(rawOutOf100: number): number {
  const clamped = Math.max(0, Math.min(100, Math.round(rawOutOf100)));
  if (clamped <= 6) return 5;
  if (clamped >= 93) return 495;
  // Smooth calibrated curve matching ETS Listening (e.g. 50->245, 75->395, 85->455, 90->485)
  const anchors: [number, number][] = [
    [6, 5],
    [15, 50],
    [25, 100],
    [35, 155],
    [45, 215],
    [55, 275],
    [65, 335],
    [75, 395],
    [80, 425],
    [85, 455],
    [90, 485],
    [93, 495],
  ];
  return interpolateScore(clamped, anchors);
}

export function rawToReadingScore(rawOutOf100: number): number {
  const clamped = Math.max(0, Math.min(100, Math.round(rawOutOf100)));
  if (clamped <= 9) return 5;
  if (clamped >= 97) return 495;
  // Smooth calibrated curve matching ETS Reading (e.g. 50->215, 75->365, 85->425, 90->455, 95->485)
  const anchors: [number, number][] = [
    [9, 5],
    [15, 35],
    [25, 85],
    [35, 135],
    [45, 190],
    [55, 245],
    [65, 305],
    [75, 365],
    [80, 395],
    [85, 425],
    [90, 455],
    [95, 485],
    [97, 495],
  ];
  return interpolateScore(clamped, anchors);
}

function interpolateScore(raw: number, anchors: [number, number][]): number {
  for (let i = 0; i < anchors.length - 1; i++) {
    const [x1, y1] = anchors[i];
    const [x2, y2] = anchors[i + 1];
    if (raw >= x1 && raw <= x2) {
      const ratio = (raw - x1) / (x2 - x1);
      const val = y1 + ratio * (y2 - y1);
      return Math.round(val / 5) * 5;
    }
  }
  return 5;
}

export function calculateExamResults(
  groups: QuestionGroup[],
  answers: Record<string, AnswerOption>,
  timeSpentPerQuestion: Record<string, number>,
  category: ExamSet['category']
): {
  totalQuestions: number;
  totalCorrect: number;
  partStats: Partial<Record<ToeicPart, PartStat>>;
  etsScore?: EtsScore;
  listeningCorrect: number;
  listeningTotal: number;
  readingCorrect: number;
  readingTotal: number;
} {
  const partAccum: Record<number, { correct: number; total: number; seconds: number }> = {};
  let totalQuestions = 0;
  let totalCorrect = 0;
  let listeningCorrect = 0;
  let listeningTotal = 0;
  let readingCorrect = 0;
  let readingTotal = 0;

  for (const group of groups) {
    if (!partAccum[group.part]) {
      partAccum[group.part] = { correct: 0, total: 0, seconds: 0 };
    }
    for (const q of group.questions) {
      totalQuestions += 1;
      partAccum[group.part].total += 1;
      partAccum[group.part].seconds += timeSpentPerQuestion[q.id] ?? 0;

      const isCorrect = answers[q.id] === q.correctAnswer;
      if (isCorrect) {
        totalCorrect += 1;
        partAccum[group.part].correct += 1;
      }

      if (isListeningPart(group.part)) {
        listeningTotal += 1;
        if (isCorrect) listeningCorrect += 1;
      } else {
        readingTotal += 1;
        if (isCorrect) readingCorrect += 1;
      }
    }
  }

  const partStats: Partial<Record<ToeicPart, PartStat>> = {};
  for (const [partStr, acc] of Object.entries(partAccum)) {
    const p = Number(partStr) as ToeicPart;
    partStats[p] = {
      correct: acc.correct,
      total: acc.total,
      avgSeconds: acc.total > 0 ? Math.round((acc.seconds / acc.total) * 10) / 10 : 0,
    };
  }

  // Per SPEC v2.1: Only produce official ETS score for mini_test / full_test when both L & R exist
  let etsScore: EtsScore | undefined;
  if (
    (category === 'mini_test' || category === 'full_test') &&
    listeningTotal > 0 &&
    readingTotal > 0
  ) {
    const scaledL = (listeningCorrect / listeningTotal) * 100;
    const scaledR = (readingCorrect / readingTotal) * 100;
    const listening = rawToListeningScore(scaledL);
    const reading = rawToReadingScore(scaledR);
    etsScore = {
      listening,
      reading,
      total: listening + reading,
    };
  }

  return {
    totalQuestions,
    totalCorrect,
    partStats,
    etsScore,
    listeningCorrect,
    listeningTotal,
    readingCorrect,
    readingTotal,
  };
}

export function calculateSuggestedDurationMinutes(
  exam: ExamSet,
  selectedParts: ToeicPart[]
): number {
  const allPartsSelected =
    selectedParts.length === exam.parts.length &&
    exam.parts.every((p) => selectedParts.includes(p));
  if (allPartsSelected && exam.durationMinutes > 0) {
    return exam.durationMinutes;
  }

  let minutes = 0;
  for (const group of exam.groups) {
    if (!selectedParts.includes(group.part)) continue;
    const rule = PART_PACING_RULES[group.part];
    minutes += group.questions.length * rule.defaultMinutesPerQuestion;
  }
  return Math.max(3, Math.ceil(minutes));
}

export function formatDurationClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
