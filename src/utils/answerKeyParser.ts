import type { AnswerOption, ExamSet, Question, QuestionGroup, ToeicPart } from '../types/toeic';
import { PART_PACING_RULES } from './etsScoring';

export type AnswerSheetPreset =
  | 'full_200'
  | 'listening_100'
  | 'reading_100'
  | 'mini_100'
  | 'custom_part';

export interface ParsedAnswerKeyResult {
  answers: Record<number, AnswerOption>;
  count: number;
  minNum: number;
  maxNum: number;
}

/**
 * Parses raw answer keys pasted from ETS / YBM / TNT / Hacker PDFs in any common format:
 * - "1A 2B 3C 4D"
 * - "1. A  2. B  3. C"
 * - "1) A\n2) B" or "1-A 2-B" or "101: C"
 * - Multi-column tabular keys (e.g. "1 A 21 B 41 C 61 D")
 * - Pure letter sequences ("A B C D A C ...") starting from `fallbackStartNumber`.
 */
export function parseRawAnswerKey(
  rawText: string,
  fallbackStartNumber = 1
): ParsedAnswerKeyResult {
  const cleaned = rawText.toUpperCase();
  const answers: Record<number, AnswerOption> = {};

  // 1) Try numbered pairs first: e.g. "1. A", "101) C", "25-B", "14A", "14 (A)", "14\tD"
  const numberedRegex = /(?:^|[\s,;|\t])(\d{1,3})\s*(?:[.):\-\t]|\s)*\(?\s*([ABCD])\s*\)?(?=$|[\s,;|\t])/g;
  let match: RegExpExecArray | null;
  while ((match = numberedRegex.exec(cleaned)) !== null) {
    const num = Number(match[1]);
    const letter = match[2] as AnswerOption;
    if (num >= 1 && num <= 500) {
      answers[num] = letter;
    }
  }

  // Also handle compact forms like "1A 2B 3C" without space between digit and letter
  if (Object.keys(answers).length < 3) {
    const compactRegex = /\b(\d{1,3})([ABCD])\b/g;
    while ((match = compactRegex.exec(cleaned)) !== null) {
      const num = Number(match[1]);
      const letter = match[2] as AnswerOption;
      if (num >= 1 && num <= 500) {
        answers[num] = letter;
      }
    }
  }

  // 2) Fallback: pure A/B/C/D sequence (space, newline, comma, or contiguous string)
  if (Object.keys(answers).length === 0) {
    const tokens = cleaned
      .replace(/[^ABCD\s,;|]/g, ' ')
      .trim()
      .split(/[\s,;|]+/)
      .filter(Boolean);

    let seq: AnswerOption[] = [];
    if (tokens.length === 1 && /^[ABCD]{3,}$/.test(tokens[0])) {
      seq = tokens[0].split('') as AnswerOption[];
    } else {
      for (const tok of tokens) {
        if (/^[ABCD]$/.test(tok)) {
          seq.push(tok as AnswerOption);
        } else if (/^[ABCD]{2,}$/.test(tok)) {
          seq.push(...(tok.split('') as AnswerOption[]));
        }
      }
    }

    seq.forEach((letter, idx) => {
      answers[fallbackStartNumber + idx] = letter;
    });
  }

  const nums = Object.keys(answers)
    .map(Number)
    .sort((a, b) => a - b);

  return {
    answers,
    count: nums.length,
    minNum: nums[0] ?? fallbackStartNumber,
    maxNum: nums[nums.length - 1] ?? fallbackStartNumber,
  };
}

export function getPartForQuestionNumber(
  num: number,
  preset: AnswerSheetPreset,
  customPart: ToeicPart = 5
): ToeicPart {
  if (preset === 'custom_part') return customPart;

  if (preset === 'mini_100') {
    if (num <= 3) return 1;
    if (num <= 15) return 2;
    if (num <= 33) return 3;
    if (num <= 50) return 4;
    if (num <= 65) return 5;
    if (num <= 73) return 6;
    return 7;
  }

  // Standard ETS 200-question TOEIC numbering (works for full_200, listening_100, reading_100)
  if (num <= 6) return 1;
  if (num <= 31) return 2;
  if (num <= 70) return 3;
  if (num <= 100) return 4;
  if (num <= 130) return 5;
  if (num <= 146) return 6;
  return 7;
}

export function getPresetRange(
  preset: AnswerSheetPreset,
  customStart = 1,
  customEnd = 30
): { start: number; end: number; defaultMinutes: number } {
  switch (preset) {
    case 'full_200':
      return { start: 1, end: 200, defaultMinutes: 120 };
    case 'listening_100':
      return { start: 1, end: 100, defaultMinutes: 45 };
    case 'reading_100':
      return { start: 101, end: 200, defaultMinutes: 75 };
    case 'mini_100':
      return { start: 1, end: 100, defaultMinutes: 60 };
    default: {
      const s = Math.max(1, Math.min(500, customStart));
      const e = Math.max(s, Math.min(500, customEnd));
      return { start: s, end: e, defaultMinutes: Math.max(5, Math.ceil((e - s + 1) * 0.6)) };
    }
  }
}

/**
 * Builds a complete zero-token Answer Sheet ExamSet ready for PDF+MP3 practice,
 * automatic ETS scoring, and Mistake Notebook tracking.
 */
export function buildAnswerSheetExamSet(params: {
  title: string;
  preset: AnswerSheetPreset;
  customPart?: ToeicPart;
  customStart?: number;
  customEnd?: number;
  parsedKey: Record<number, AnswerOption>;
  pdfBlobId?: string;
  audioBlobId?: string;
  pdfFileName?: string;
  audioFileName?: string;
}): ExamSet {
  const { start, end, defaultMinutes } = getPresetRange(
    params.preset,
    params.customStart,
    params.customEnd
  );

  // Group questions by Part while preserving exact question numbers
  const byPart = new Map<ToeicPart, Question[]>();
  const prefix = `omr_${Date.now()}`;

  for (let num = start; num <= end; num++) {
    const part = getPartForQuestionNumber(num, params.preset, params.customPart ?? 5);
    const isPart2 = part === 2;
    let correct: AnswerOption = params.parsedKey[num] ?? 'A';
    if (isPart2 && correct === 'D') correct = 'A';

    const q: Question = {
      id: `${prefix}_q${num}`,
      number: num,
      text: `Câu #${num} — ${PART_PACING_RULES[part].label} (Xem đề trên file PDF đính kèm)`,
      options: isPart2
        ? { A: 'Đáp án A', B: 'Đáp án B', C: 'Đáp án C' }
        : { A: 'Đáp án A', B: 'Đáp án B', C: 'Đáp án C', D: 'Đáp án D' },
      correctAnswer: correct,
    };

    const list = byPart.get(part) ?? [];
    list.push(q);
    byPart.set(part, list);
  }

  const parts = Array.from(byPart.keys()).sort((a, b) => a - b);
  const groups: QuestionGroup[] = parts.map((part) => {
    const qs = byPart.get(part) ?? [];
    return {
      id: `${prefix}_p${part}`,
      part,
      passageTitle: `${PART_PACING_RULES[part].label} (Câu ${qs[0]?.number}–${qs[qs.length - 1]?.number})`,
      questions: qs,
    };
  });

  const hasL = parts.some((p) => p <= 4);
  const hasR = parts.some((p) => p >= 5);
  const totalQ = end - start + 1;
  let category: ExamSet['category'] = 'practice';
  if (hasL && hasR && totalQ >= 160) category = 'full_test';
  else if (hasL && hasR && totalQ >= 40) category = 'mini_test';

  const mediaInfo = [
    params.pdfFileName ? `PDF: ${params.pdfFileName}` : null,
    params.audioFileName ? `MP3: ${params.audioFileName}` : null,
  ]
    .filter(Boolean)
    .join(' • ');

  return {
    id: `exam_${prefix}`,
    title: params.title.trim() || `Phiếu trả lời TOEIC (${totalQ} câu)`,
    description: `Chế độ Phiếu trả lời 0-Token AI (${totalQ} câu, ${
      Object.keys(params.parsedKey).length
    } đáp án chuẩn đã nạp).${mediaInfo ? ` ${mediaInfo}.` : ''}`,
    sourceType: 'file',
    category,
    createdAt: Date.now(),
    parts,
    durationMinutes: defaultMinutes,
    pdfBlobId: params.pdfBlobId,
    audioBlobId: params.audioBlobId,
    isAnswerSheetMode: true,
    groups,
  };
}
