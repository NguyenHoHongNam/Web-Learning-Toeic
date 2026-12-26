import type { Flashcard } from '../types/toeic';

export type SrsRating = 'forgot' | 'hard' | 'easy';

const SRS_STEPS = [1, 3, 7, 14] as const;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Spaced Repetition System following the 1 -> 3 -> 7 -> 14 day schedule.
 */
export function computeNextReview(card: Flashcard, rating: SrsRating): Flashcard {
  let nextInterval: number;

  if (rating === 'forgot') {
    nextInterval = SRS_STEPS[0];
  } else if (rating === 'hard') {
    // Keep current step or stay at 1 day if new
    const currentIdx = SRS_STEPS.findIndex((s) => s >= card.intervalDays);
    nextInterval = currentIdx <= 0 ? SRS_STEPS[0] : SRS_STEPS[currentIdx];
  } else {
    // Advance to next milestone in 1 -> 3 -> 7 -> 14
    const nextStep = SRS_STEPS.find((s) => s > card.intervalDays);
    nextInterval = nextStep ?? 14;
  }

  return {
    ...card,
    intervalDays: nextInterval,
    nextReviewAt: Date.now() + nextInterval * ONE_DAY_MS,
    reviewCount: card.reviewCount + 1,
  };
}

export function createNewFlashcard(params: {
  sourcePhrase: string;
  targetPhrase: string;
  meaning: string;
  contextSentence?: string;
}): Flashcard {
  const now = Date.now();
  return {
    id: `fc_${now}_${Math.random().toString(36).slice(2, 8)}`,
    sourcePhrase: params.sourcePhrase.trim(),
    targetPhrase: params.targetPhrase.trim(),
    meaning: params.meaning.trim(),
    contextSentence: params.contextSentence?.trim(),
    intervalDays: 0,
    nextReviewAt: now,
    reviewCount: 0,
    createdAt: now,
  };
}
