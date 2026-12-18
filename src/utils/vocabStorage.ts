import { VocabFlashcard } from '../types';

export const VOCAB_STORAGE_KEY = 'engmock_vocab_flashcards';
const MAX_CARDS = 400;

export function loadVocabCards(): VocabFlashcard[] {
  try {
    const raw = localStorage.getItem(VOCAB_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is VocabFlashcard =>
          c &&
          typeof c === 'object' &&
          typeof c.id === 'string' &&
          typeof c.term === 'string' &&
          typeof c.nextReviewAt === 'string'
      )
      .slice(0, MAX_CARDS);
  } catch {
    return [];
  }
}

export function saveVocabCards(cards: VocabFlashcard[]): void {
  try {
    localStorage.setItem(VOCAB_STORAGE_KEY, JSON.stringify(cards.slice(0, MAX_CARDS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertVocabCard(
  existing: VocabFlashcard[],
  input: {
    term: string;
    source: VocabFlashcard['source'];
    promptContext?: string;
    correctionOrUpgrade?: string;
    explanation?: string;
    examSetId?: number;
  }
): VocabFlashcard[] {
  const cleanTerm = input.term.trim().slice(0, 140);
  if (!cleanTerm) return existing;

  const normalizedKey = cleanTerm.toLowerCase();
  const already = existing.find((c) => c.term.toLowerCase() === normalizedKey);
  if (already) {
    return existing;
  }

  const nowIso = new Date().toISOString();
  const newCard: VocabFlashcard = {
    id: `vocab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    term: cleanTerm,
    source: input.source,
    promptContext: input.promptContext?.slice(0, 260),
    correctionOrUpgrade: input.correctionOrUpgrade?.slice(0, 260),
    explanation: input.explanation?.slice(0, 320),
    examSetId: input.examSetId,
    intervalDays: 0,
    easeFactor: 2.5,
    reps: 0,
    nextReviewAt: nowIso,
    createdAt: nowIso,
  };

  const next = [newCard, ...existing].slice(0, MAX_CARDS);
  saveVocabCards(next);
  return next;
}

/**
 * Simplified SM-2 spaced repetition rating:
 * - 'again': review in ~10 minutes (reps reset)
 * - 'good': standard interval progression (1d -> 3d -> interval * ease)
 * - 'easy': faster interval progression (3d -> 7d -> interval * ease * 1.25)
 */
export function reviewVocabCard(
  card: VocabFlashcard,
  rating: 'again' | 'good' | 'easy'
): VocabFlashcard {
  const now = Date.now();
  let intervalDays = card.intervalDays || 0;
  let easeFactor = card.easeFactor || 2.5;
  let reps = card.reps || 0;
  let nextMs = now;

  if (rating === 'again') {
    reps = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    nextMs = now + 10 * 60 * 1000;
  } else if (rating === 'good') {
    reps += 1;
    if (reps === 1) intervalDays = 1;
    else if (reps === 2) intervalDays = 3;
    else intervalDays = Math.max(1, Math.round(intervalDays * easeFactor));
    nextMs = now + intervalDays * 24 * 60 * 60 * 1000;
  } else {
    reps += 1;
    easeFactor = Math.min(3.0, easeFactor + 0.15);
    if (reps === 1) intervalDays = 3;
    else if (reps === 2) intervalDays = 7;
    else intervalDays = Math.max(2, Math.round(intervalDays * easeFactor * 1.25));
    nextMs = now + intervalDays * 24 * 60 * 60 * 1000;
  }

  return {
    ...card,
    intervalDays,
    easeFactor: Math.round(easeFactor * 100) / 100,
    reps,
    nextReviewAt: new Date(nextMs).toISOString(),
    lastReviewedAt: new Date(now).toISOString(),
  };
}
