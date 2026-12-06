/**
 * Standardized 9-Band Scoring Tables and Rounding Algorithms (Unofficial Practice Estimates)
 */

export function calculateListeningBandScore(rawScore: number): number {
  const score = Math.max(0, Math.min(40, Math.round(rawScore)));
  if (score >= 39) return 9.0;
  if (score >= 37) return 8.5;
  if (score >= 35) return 8.0;
  if (score >= 32) return 7.5;
  if (score >= 30) return 7.0;
  if (score >= 26) return 6.5;
  if (score >= 23) return 6.0;
  if (score >= 18) return 5.5;
  if (score >= 16) return 5.0;
  if (score >= 13) return 4.5;
  if (score >= 10) return 4.0;
  if (score >= 6) return 3.5;
  if (score >= 4) return 3.0;
  return 2.5;
}

export function calculateReadingBandScore(
  rawScore: number,
  track: 'Academic' | 'General Training' = 'Academic'
): number {
  const score = Math.max(0, Math.min(40, Math.round(rawScore)));

  // Standardized General Training Reading conversion table
  if (track === 'General Training') {
    if (score >= 40) return 9.0;
    if (score >= 39) return 8.5;
    if (score >= 37) return 8.0;
    if (score >= 36) return 7.5;
    if (score >= 34) return 7.0;
    if (score >= 32) return 6.5;
    if (score >= 30) return 6.0;
    if (score >= 27) return 5.5;
    if (score >= 23) return 5.0;
    if (score >= 19) return 4.5;
    if (score >= 15) return 4.0;
    if (score >= 12) return 3.5;
    if (score >= 8) return 3.0;
    return 2.5;
  }

  // Standardized Academic Reading conversion table
  if (score >= 39) return 9.0;
  if (score >= 37) return 8.5;
  if (score >= 35) return 8.0;
  if (score >= 33) return 7.5;
  if (score >= 30) return 7.0;
  if (score >= 27) return 6.5;
  if (score >= 23) return 6.0;
  if (score >= 19) return 5.5;
  if (score >= 15) return 5.0;
  if (score >= 13) return 4.5;
  if (score >= 10) return 4.0;
  if (score >= 8) return 3.5;
  if (score >= 6) return 3.0;
  return 2.5;
}

/**
 * Standardized 9-band overall rounding:
 * If the average ends in .25, it is rounded up to the next half band (.5).
 * If the average ends in .75, it is rounded up to the next whole band.
 */
export function calculateOverallBandScore(scores: (number | undefined | null)[]): number {
  const validScores = scores.filter((s): s is number => typeof s === 'number' && !isNaN(s) && s > 0);
  if (validScores.length === 0) return 0;

  const sum = validScores.reduce((acc, curr) => acc + curr, 0);
  const average = sum / validScores.length;

  const integerPart = Math.floor(average);
  const fraction = average - integerPart;

  // Exact IELTS fractional rounding
  if (fraction < 0.125) {
    return integerPart;
  } else if (fraction < 0.375) {
    // 0.125 <= fraction < 0.375 => rounds to .5 (includes .25)
    return integerPart + 0.5;
  } else if (fraction < 0.625) {
    // 0.375 <= fraction < 0.625 => rounds to .5
    return integerPart + 0.5;
  } else if (fraction < 0.875) {
    // 0.625 <= fraction < 0.875 => rounds up to 1.0 (includes .75)
    return integerPart + 1.0;
  } else {
    return integerPart + 1.0;
  }
}

export function getCEFRLevel(bandScore: number): { level: string; descriptor: string; badgeColor: string } {
  if (bandScore >= 8.5) {
    return { level: 'C2', descriptor: 'Mastery Level', badgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20' };
  }
  if (bandScore >= 7.0) {
    return { level: 'C1', descriptor: 'Advanced Proficiency', badgeColor: 'bg-blue-500/10 text-blue-600 border-blue-500/20' };
  }
  if (bandScore >= 5.5) {
    return { level: 'B2', descriptor: 'Upper-Intermediate', badgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/20' };
  }
  if (bandScore >= 4.0) {
    return { level: 'B1', descriptor: 'Intermediate', badgeColor: 'bg-orange-500/10 text-orange-600 border-orange-500/20' };
  }
  return { level: 'A2/Below', descriptor: 'Foundational Level', badgeColor: 'bg-stone-500/10 text-stone-600 border-stone-500/20' };
}

export function normalizeAnswer(ans: string | undefined): string {
  if (!ans) return '';
  return ans
    .toLowerCase()
    .trim()
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
    .replace(/\s+/g, ' ');
}

export function checkAnswerCorrectness(userAnswer: string | undefined, correctAnswers: string | string[]): boolean {
  if (!userAnswer) return false;
  const normalizedUser = normalizeAnswer(userAnswer);
  if (!normalizedUser) return false;

  const validAnswers = Array.isArray(correctAnswers) ? correctAnswers : [correctAnswers];
  return validAnswers.some((ans) => {
    const normalizedCorrect = normalizeAnswer(ans);
    return normalizedUser === normalizedCorrect;
  });
}
