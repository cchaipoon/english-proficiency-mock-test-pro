import { ExamTrack } from '../types';

/**
 * Centralized Exam Catalog Configuration & Legal Notice Constants
 * 1,000 Complete Practice Sets:
 *   - Academic Track:         IDs 1 – 500   (AC #001 – AC #500, Vols 1–125)
 *   - General Training Track: IDs 501 – 1000 (GT #001 – GT #500, Vols 1–125)
 */
export const ACADEMIC_SET_COUNT = 500;
export const GT_SET_COUNT = 500;
export const TOTAL_SET_COUNT = ACADEMIC_SET_COUNT + GT_SET_COUNT;

export const GT_ID_OFFSET = ACADEMIC_SET_COUNT;
export const GT_MIN_ID = GT_ID_OFFSET + 1;
export const GT_MAX_ID = TOTAL_SET_COUNT;

export function clampExamSetId(id: unknown): number {
  const numeric = Math.round(Number(id) || 1);
  if (!Number.isFinite(numeric)) return 1;
  return Math.max(1, Math.min(TOTAL_SET_COUNT, numeric));
}

export function isGeneralTrainingSetId(id: number | undefined, track?: ExamTrack): boolean {
  if (track === 'General Training') return true;
  if (track === 'Academic') return false;
  return typeof id === 'number' && id > ACADEMIC_SET_COUNT && id <= TOTAL_SET_COUNT;
}

export function getTrackTestNumber(id: number | undefined, track?: ExamTrack): number {
  const safeId = clampExamSetId(id);
  if (isGeneralTrainingSetId(safeId, track)) {
    return safeId > GT_ID_OFFSET ? safeId - GT_ID_OFFSET : safeId;
  }
  return safeId;
}

export function padTestNumber(num: number): string {
  return Math.max(1, Math.round(num)).toString().padStart(3, '0');
}

export function formatExamSetBadge(id: number | undefined, track?: ExamTrack): string {
  const safeId = clampExamSetId(id);
  if (isGeneralTrainingSetId(safeId, track)) {
    const gtNum = getTrackTestNumber(safeId, 'General Training');
    return `GT #${padTestNumber(gtNum)} (Set #${safeId})`;
  }
  return `Set #${padTestNumber(safeId)}`;
}

export function formatExamSetLongLabel(id: number | undefined, track?: ExamTrack): string {
  const safeId = clampExamSetId(id);
  if (isGeneralTrainingSetId(safeId, track)) {
    const gtNum = getTrackTestNumber(safeId, 'General Training');
    return `GT #${padTestNumber(gtNum)} (Set #${safeId})`;
  }
  return `Exam Set #${padTestNumber(safeId)}`;
}

export const OFFICIAL_IELTS_URL = 'https://www.ielts.org';

export const LEGAL_DISCLAIMER_TEXT =
  'Trademark & Originality Notice: IELTS® is a registered trademark of the British Council, IDP: IELTS Australia, and Cambridge University Press & Assessment. EngMock Pro is an independent self-study application and is not affiliated with, approved, or endorsed by any official test owner. All 1,000 practice sets are original educational works created for self-study preparation for exams such as IELTS®. All band scores and on-device rubric evaluations are unofficial practice estimates and are not official Test Report Forms (TRFs). For official test registration and official preparation materials, visit https://www.ielts.org.';
