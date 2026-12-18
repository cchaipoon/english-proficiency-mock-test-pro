import { ExamSetState, TestAttemptRecord, UserTargetScores, VocabFlashcard } from '../types';
import { TOTAL_SET_COUNT, clampExamSetId } from '../config/examCatalogConfig';

export const DEFAULT_TARGET_SCORES: UserTargetScores = {
  targetOverall: 7.5,
  targetListening: 8.0,
  targetReading: 8.0,
  targetWriting: 7.0,
  targetSpeaking: 7.0,
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_BACKUP_FILE_CHARS = 2 * 1024 * 1024; // 2 MB cap
const MAX_SAVED_EXAM_SETS = 500;
const MAX_ANSWER_LENGTH = 500;
const MAX_ESSAY_LENGTH = 25_000;
const MAX_SPEAKING_RESPONSE_LENGTH = 10_000;
const MAX_SPEAKING_RESPONSES = 40;

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return !!val && typeof val === 'object' && !Array.isArray(val);
}

function clampBandOrUndefined(val: unknown): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  if (val < 0 || val > 9) return undefined;
  return Math.round(val * 2) / 2;
}

function sanitizeNumberStringMap(raw: unknown, maxKeys: number): Record<number, string> {
  if (!isPlainObject(raw)) return {};
  const result: Record<number, string> = {};
  let count = 0;
  for (const [key, val] of Object.entries(raw)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const numKey = Number(key);
    if (Number.isInteger(numKey) && numKey >= 1 && numKey <= 100 && typeof val === 'string') {
      result[numKey] = val.slice(0, MAX_ANSWER_LENGTH);
      count++;
      if (count >= maxKeys) break;
    }
  }
  return result;
}

function sanitizeStringMap(raw: unknown, maxKeys: number, maxValLen: number): Record<string, string> {
  if (!isPlainObject(raw)) return {};
  const result: Record<string, string> = {};
  let count = 0;
  for (const [key, val] of Object.entries(raw)) {
    if (FORBIDDEN_KEYS.has(key) || key.length > 64) continue;
    if (typeof val === 'string') {
      result[key] = val.slice(0, maxValLen);
      count++;
      if (count >= maxKeys) break;
    }
  }
  return result;
}

function sanitizeScoresObject(raw: unknown): ExamSetState['scores'] {
  if (!isPlainObject(raw)) return {};
  const scores: ExamSetState['scores'] = {};

  if (isPlainObject(raw.listening)) {
    const band = clampBandOrUndefined(raw.listening.band);
    const rawScore =
      typeof raw.listening.raw === 'number' && Number.isFinite(raw.listening.raw)
        ? Math.max(0, Math.min(40, Math.round(raw.listening.raw)))
        : 0;
    const max =
      typeof raw.listening.max === 'number' && Number.isFinite(raw.listening.max)
        ? Math.max(1, Math.min(40, Math.round(raw.listening.max)))
        : 40;
    if (band !== undefined) {
      scores.listening = { raw: rawScore, max, band };
    }
  }

  if (isPlainObject(raw.reading)) {
    const band = clampBandOrUndefined(raw.reading.band);
    const rawScore =
      typeof raw.reading.raw === 'number' && Number.isFinite(raw.reading.raw)
        ? Math.max(0, Math.min(40, Math.round(raw.reading.raw)))
        : 0;
    const max =
      typeof raw.reading.max === 'number' && Number.isFinite(raw.reading.max)
        ? Math.max(1, Math.min(40, Math.round(raw.reading.max)))
        : 40;
    if (band !== undefined) {
      scores.reading = { raw: rawScore, max, band };
    }
  }

  if (isPlainObject(raw.writing)) {
    const overallBand = clampBandOrUndefined(raw.writing.overallBand);
    const task1Band = clampBandOrUndefined(raw.writing.task1Band);
    const task2Band = clampBandOrUndefined(raw.writing.task2Band);
    if (overallBand !== undefined) {
      scores.writing = { overallBand, task1Band, task2Band };
    }
  }

  if (isPlainObject(raw.speaking)) {
    const overallBand = clampBandOrUndefined(raw.speaking.overallBand);
    if (overallBand !== undefined) {
      scores.speaking = { overallBand };
    }
  }

  return scores;
}

function stripForbiddenKeysDeep(val: unknown, depth = 0): unknown {
  if (depth > 6 || val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) {
    return val.slice(0, 100).map((item) => stripForbiddenKeysDeep(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    clean[k] = stripForbiddenKeysDeep(v, depth + 1);
  }
  return clean;
}

function sanitizeSingleExamSetState(raw: unknown): ExamSetState | null {
  if (!isPlainObject(raw)) return null;
  const writingRaw = isPlainObject(raw.writingEssays) ? raw.writingEssays : {};
  const task1 = typeof writingRaw.task1 === 'string' ? writingRaw.task1.slice(0, MAX_ESSAY_LENGTH) : '';
  const task2 = typeof writingRaw.task2 === 'string' ? writingRaw.task2.slice(0, MAX_ESSAY_LENGTH) : '';

  const state: ExamSetState = {
    listeningAnswers: sanitizeNumberStringMap(raw.listeningAnswers, 45),
    readingAnswers: sanitizeNumberStringMap(raw.readingAnswers, 45),
    writingEssays: { task1, task2 },
    speakingResponses: sanitizeStringMap(
      raw.speakingResponses,
      MAX_SPEAKING_RESPONSES,
      MAX_SPEAKING_RESPONSE_LENGTH
    ),
    scores: sanitizeScoresObject(raw.scores),
  };

  if (isPlainObject(raw.writingAssessments)) {
    state.writingAssessments = stripForbiddenKeysDeep(
      raw.writingAssessments
    ) as ExamSetState['writingAssessments'];
  }
  if (isPlainObject(raw.speakingAssessment)) {
    state.speakingAssessment = stripForbiddenKeysDeep(
      raw.speakingAssessment
    ) as ExamSetState['speakingAssessment'];
  }
  if (typeof raw.overallBand === 'number' && Number.isFinite(raw.overallBand)) {
    state.overallBand = clampBandOrUndefined(raw.overallBand);
  }
  if (typeof raw.isCompleted === 'boolean') {
    state.isCompleted = raw.isCompleted;
  }

  return state;
}

export function hasNonEmptyExamState(state: ExamSetState | undefined): boolean {
  if (!state) return false;
  const hasScores = !!(
    state.scores?.listening?.band ||
    state.scores?.reading?.band ||
    state.scores?.writing?.overallBand ||
    state.scores?.speaking?.overallBand
  );
  if (hasScores) return true;
  if (Object.keys(state.listeningAnswers || {}).length > 0) return true;
  if (Object.keys(state.readingAnswers || {}).length > 0) return true;
  if (state.writingEssays?.task1?.trim() || state.writingEssays?.task2?.trim()) return true;
  if (Object.keys(state.speakingResponses || {}).length > 0) return true;
  if (state.writingAssessments?.task1 || state.writingAssessments?.task2) return true;
  if (state.speakingAssessment) return true;
  return false;
}

function sanitizeExamStatesObject(parsed: unknown): Record<number, ExamSetState> {
  if (!isPlainObject(parsed)) return {};
  const clean: Record<number, ExamSetState> = {};
  let savedCount = 0;
  for (const [key, value] of Object.entries(parsed)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const numericId = Number(key);
    if (
      Number.isInteger(numericId) &&
      numericId >= 1 &&
      numericId <= TOTAL_SET_COUNT
    ) {
      const sanitized = sanitizeSingleExamSetState(value);
      if (sanitized) {
        clean[numericId] = sanitized;
        savedCount++;
        if (savedCount >= MAX_SAVED_EXAM_SETS) break;
      }
    }
  }
  return clean;
}

function sanitizeTargetScoresObject(parsed: unknown): UserTargetScores {
  if (!isPlainObject(parsed)) return DEFAULT_TARGET_SCORES;
  const clampBand = (val: unknown, fallback: number) =>
    typeof val === 'number' && Number.isFinite(val) && val >= 4 && val <= 9 ? val : fallback;
  return {
    targetOverall: clampBand(parsed.targetOverall, DEFAULT_TARGET_SCORES.targetOverall),
    targetListening: clampBand(parsed.targetListening, DEFAULT_TARGET_SCORES.targetListening),
    targetReading: clampBand(parsed.targetReading, DEFAULT_TARGET_SCORES.targetReading),
    targetWriting: clampBand(parsed.targetWriting, DEFAULT_TARGET_SCORES.targetWriting),
    targetSpeaking: clampBand(parsed.targetSpeaking, DEFAULT_TARGET_SCORES.targetSpeaking),
  };
}

function sanitizeAttemptsArray(parsed: unknown): TestAttemptRecord[] {
  if (!Array.isArray(parsed)) return [];
  const results: TestAttemptRecord[] = [];
  for (const item of parsed) {
    if (!isPlainObject(item)) continue;
    if (typeof item.id !== 'string' || !item.id.trim()) continue;
    const overallBand = clampBandOrUndefined(item.overallBand);
    if (overallBand === undefined) continue;

    const rawSetId = typeof item.examSetId === 'number' ? Math.round(item.examSetId) : undefined;
    const safeExamSetId =
      rawSetId !== undefined && rawSetId >= 1 && rawSetId <= TOTAL_SET_COUNT ? rawSetId : undefined;

    results.push({
      id: item.id.slice(0, 80),
      timestamp:
        typeof item.timestamp === 'string' && !Number.isNaN(Date.parse(item.timestamp))
          ? item.timestamp
          : new Date().toISOString(),
      overallBand,
      cefrLevel: typeof item.cefrLevel === 'string' ? item.cefrLevel.slice(0, 12) : 'B2',
      examSetId: safeExamSetId,
      scores: sanitizeScoresObject(item.scores),
      notes: typeof item.notes === 'string' ? item.notes.slice(0, 300) : undefined,
    });
    if (results.length >= 500) break;
  }
  results.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  return results;
}

export function safeParseExamStates(raw: string | null): Record<number, ExamSetState> {
  if (!raw) return {};
  try {
    return sanitizeExamStatesObject(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function safeParseTargetScores(raw: string | null): UserTargetScores {
  if (!raw) return DEFAULT_TARGET_SCORES;
  try {
    return sanitizeTargetScoresObject(JSON.parse(raw));
  } catch {
    return DEFAULT_TARGET_SCORES;
  }
}

export function safeParseAttempts(raw: string | null): TestAttemptRecord[] {
  if (!raw) return [];
  try {
    return sanitizeAttemptsArray(JSON.parse(raw));
  } catch {
    return [];
  }
}

export interface ProgressBackupData {
  selectedExamSetId: number;
  examSetStates: Record<number, ExamSetState>;
  targetScores: UserTargetScores;
  attempts: TestAttemptRecord[];
  vocabCards?: VocabFlashcard[];
}

export function exportProgressBackupJson(data: ProgressBackupData): string {
  return JSON.stringify(
    {
      schemaVersion: 3,
      app: 'EngMockPro',
      exportedAt: new Date().toISOString(),
      selectedExamSetId: clampExamSetId(data.selectedExamSetId),
      targetScores: sanitizeTargetScoresObject(data.targetScores),
      attempts: sanitizeAttemptsArray(data.attempts),
      examSetStates: sanitizeExamStatesObject(data.examSetStates),
      vocabCards: Array.isArray(data.vocabCards) ? data.vocabCards.slice(0, 400) : [],
    },
    null,
    2
  );
}

export function parseProgressBackupJson(
  rawText: string
): { ok: true; data: ProgressBackupData } | { ok: false; error: string } {
  if (typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: 'Backup file is empty.' };
  }
  if (rawText.length > MAX_BACKUP_FILE_CHARS) {
    return { ok: false, error: 'Backup file exceeds the 2 MB safety limit.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Invalid JSON format. Please select a valid EngMock Pro backup file.' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'Unrecognized backup structure.' };
  }

  if (parsed.app !== 'EngMockPro' && !('attempts' in parsed) && !('examSetStates' in parsed)) {
    return { ok: false, error: 'This file does not appear to be an EngMock Pro progress backup.' };
  }

  const rawSetId = Number(parsed.selectedExamSetId);
  const selectedExamSetId =
    Number.isInteger(rawSetId) && rawSetId >= 1 && rawSetId <= TOTAL_SET_COUNT ? rawSetId : 1;

  return {
    ok: true,
    data: {
      selectedExamSetId,
      examSetStates: sanitizeExamStatesObject(parsed.examSetStates),
      targetScores: sanitizeTargetScoresObject(parsed.targetScores),
      attempts: sanitizeAttemptsArray(parsed.attempts),
      vocabCards: Array.isArray(parsed.vocabCards)
        ? (parsed.vocabCards
            .filter(
              (c): c is VocabFlashcard =>
                isPlainObject(c) &&
                typeof c.id === 'string' &&
                typeof c.term === 'string' &&
                typeof c.nextReviewAt === 'string'
            )
            .slice(0, 400) as VocabFlashcard[])
        : undefined,
    },
  };
}
