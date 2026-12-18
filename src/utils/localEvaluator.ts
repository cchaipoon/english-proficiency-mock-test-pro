import { WritingAssessment, SpeakingAssessment } from '../types';

export interface LocalWritingEvaluationInput {
  taskType: 'task1' | 'task2' | 'chart' | 'letter' | 'essay';
  testType?: 'Academic' | 'General Training';
  promptText?: string;
  essay: string;
  timingSeconds?: number;
  letterStyle?: 'Formal' | 'Semi-Formal' | 'Informal';
  letterBulletPoints?: string[];
  sampleBand8Response?: string;
}

export interface LocalQuickFeedbackInput {
  text: string;
  context?: string;
  testType?: 'Academic' | 'General Training';
  taskType?: 'task1' | 'task2' | 'chart' | 'letter' | 'essay';
  letterStyle?: 'Formal' | 'Semi-Formal' | 'Informal';
}

export interface LocalSpeakingEvaluationInput {
  part?: number;
  items: Array<{ question: string; answer: string; notes?: string }>;
}

const EVALUATION_MODE_LABEL = 'Free On-Device Rubric Assessment (Zero API Cost)';
const MAX_ESSAY_CHARS = 25_000;
const MAX_QUICK_TEXT_CHARS = 5_000;
const MAX_SPEAKING_ITEMS = 30;
const MAX_SPEAKING_ANSWER_CHARS = 10_000;
const MAX_BULLET_POINTS = 10;

const STOP_WORDS = new Set([
  'about', 'above', 'across', 'after', 'again', 'against', 'agree', 'along', 'already', 'always',
  'among', 'another', 'around', 'because', 'before', 'behind', 'being', 'below', 'between', 'both',
  'chart', 'charts', 'clear', 'clearly', 'comparisons', 'could', 'data', 'describe', 'different',
  'disagree', 'discuss', 'distinct', 'during', 'effect', 'either', 'essay', 'evaluation', 'every',
  'example', 'examples', 'experience', 'explain', 'extent', 'figures', 'first', 'following', 'found',
  'given', 'graph', 'great', 'highlight', 'highlighting', 'however', 'illustrates', 'important',
  'include', 'including', 'information', 'intervals', 'issue', 'issues', 'knowledge', 'large',
  'least', 'length', 'letter', 'level', 'levels', 'little', 'local', 'longer', 'mainly', 'makes',
  'making', 'many', 'might', 'minimum', 'more', 'most', 'never', 'nothing', 'number', 'often',
  'opinion', 'other', 'others', 'overall', 'paragraphs', 'particular', 'people', 'perhaps', 'period',
  'place', 'point', 'points', 'possible', 'problem', 'prompt', 'provide', 'provided', 'rather',
  'really', 'reason', 'reasons', 'relevant', 'report', 'response', 'right', 'second', 'section',
  'several', 'should', 'shown', 'shows', 'since', 'small', 'society', 'sometimes', 'state', 'still',
  'study', 'summarize', 'support', 'table', 'task', 'their', 'there', 'these', 'thing', 'things',
  'think', 'third', 'those', 'though', 'three', 'through', 'today', 'together', 'topic', 'trends',
  'under', 'using', 'various', 'views', 'where', 'whereas', 'whether', 'which', 'while', 'within',
  'without', 'words', 'world', 'would', 'write', 'writing', 'years',
]);

function extractContentKeywords(text: string): string[] {
  const tokens = tokenizeWords(text);
  const seen = new Set<string>();
  for (const t of tokens) {
    if (t.length >= 5 && !STOP_WORDS.has(t)) {
      seen.add(t);
    }
  }
  return Array.from(seen);
}

function computePromptRelevance(promptText: string | undefined, responseText: string): {
  checked: boolean;
  overlapCount: number;
  promptCount: number;
  ratio: number;
  isOffTopic: boolean;
  isLowOverlap: boolean;
  missingKeywords: string[];
} {
  if (!promptText || !promptText.trim()) {
    return { checked: false, overlapCount: 0, promptCount: 0, ratio: 1, isOffTopic: false, isLowOverlap: false, missingKeywords: [] };
  }
  const promptKeywords = extractContentKeywords(promptText);
  if (promptKeywords.length < 4) {
    return { checked: false, overlapCount: 0, promptCount: promptKeywords.length, ratio: 1, isOffTopic: false, isLowOverlap: false, missingKeywords: [] };
  }
  const respLower = responseText.toLowerCase();
  const matched = promptKeywords.filter((kw) => {
    const stem = kw.length >= 6 ? kw.slice(0, Math.max(5, kw.length - 2)) : kw;
    return respLower.includes(stem);
  });
  const missing = promptKeywords.filter((kw) => !matched.includes(kw)).slice(0, 4);
  const ratio = matched.length / promptKeywords.length;
  return {
    checked: true,
    overlapCount: matched.length,
    promptCount: promptKeywords.length,
    ratio,
    isOffTopic: matched.length === 0,
    isLowOverlap: matched.length <= 1 && ratio < 0.15,
    missingKeywords: missing,
  };
}

function findRepeatedContentWords(words: string[], minCount = 3, maxItems = 3): Array<{ word: string; count: number }> {
  const freq: Record<string, number> = {};
  for (const w of words) {
    if (w.length >= 6 && !STOP_WORDS.has(w)) {
      freq[w] = (freq[w] || 0) + 1;
    }
  }
  return Object.entries(freq)
    .filter(([, count]) => count >= minCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxItems)
    .map(([word, count]) => ({ word, count }));
}

function roundToHalfBand(score: number): number {
  const clamped = Math.max(4.0, Math.min(8.5, score));
  return Math.round(clamped * 2) / 2;
}

function roundOverallBand(scores: number[]): number {
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const decimal = avg - Math.floor(avg);
  if (decimal >= 0.75) return Math.min(9.0, Math.ceil(avg));
  if (decimal >= 0.25) return Math.floor(avg) + 0.5;
  return Math.floor(avg);
}

function tokenizeWords(text: string): string[] {
  return (text.toLowerCase().match(/[a-z']+/g) || []).filter(Boolean);
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).filter(Boolean).length >= 2);
}

const COHESIVE_DEVICES = [
  'however',
  'furthermore',
  'moreover',
  'consequently',
  'therefore',
  'nevertheless',
  'nonetheless',
  'in addition',
  'in contrast',
  'on the other hand',
  'by contrast',
  'meanwhile',
  'for instance',
  'for example',
  'specifically',
  'similarly',
  'likewise',
  'as a result',
  'accordingly',
  'overall',
  'in conclusion',
  'to summarize',
  'firstly',
  'secondly',
  'finally',
  'whereas',
  'while',
  'although',
  'despite',
  'because of',
  'due to',
];

const COMPLEX_GRAMMAR_PATTERNS = [
  /\b(although|though|even though|whereas|while|unless|provided that|assuming that)\b/gi,
  /\b(which|whose|whereby|wherein)\b/gi,
  /\b(not only\b[\s\S]{0,60}\bbut also)\b/gi,
  /\b(were\s+\w+\s+to|had\s+\w+\s+\w+ed|should\s+\w+\s+\w+)\b/gi,
  /\b(having\s+\w+(ed|en|t)|being\s+\w+(ed|en))\b/gi,
  /\b(is|are|was|were|be|been)\s+\w+(ed|en)\s+by\b/gi,
  /\b(would|could|might|should)\s+(have\s+\w+(ed|en)|be\s+\w+)\b/gi,
];

const ACADEMIC_VOCAB_BANK = [
  'substantial',
  'significant',
  'consequently',
  'predominantly',
  'contemporary',
  'infrastructure',
  'mitigate',
  'exacerbate',
  'fluctuate',
  'trajectory',
  'proportion',
  'disparity',
  'comprehensive',
  'sustainable',
  'proliferation',
  'phenomenon',
  'demonstrate',
  'illustrate',
  'implement',
  'allocate',
  'crucial',
  'inevitable',
  'persuasive',
  'fundamental',
  'correlate',
  'exceed',
  'decline',
  'escalate',
  'projected',
  'forecast',
  'compelling',
  'facilitate',
  'contribute',
  'implication',
  'perspective',
  'innovative',
  'efficient',
  'productivity',
  'cohesion',
  'autonomy',
  'resilience',
  'methodology',
  'criteria',
  'assessment',
  'strategy',
];

const LETTER_VOCAB_BANK = [
  'appreciate',
  'inconvenience',
  'convenience',
  'apologize',
  'apologise',
  'grateful',
  'rectify',
  'resolve',
  'resolution',
  'prompt',
  'assistance',
  'regarding',
  'reference',
  'enquire',
  'inquire',
  'arrangement',
  'accommodate',
  'regrettably',
  'unfortunately',
  'delighted',
  'forward',
  'sincerely',
  'faithfully',
  'confirm',
  'attached',
  'enclosed',
  'hesitate',
  'reimburse',
  'replacement',
  'schedule',
  'recommend',
  'opportunity',
  'experience',
  'sincere',
];

const WRITING_VOCAB_UPGRADES_ACADEMIC: Array<{
  pattern: RegExp;
  original: string;
  upgrade: string;
  explanation: string;
}> = [
  {
    pattern: /\bvery big\b/i,
    original: 'very big',
    upgrade: 'substantial / considerable / pronounced',
    explanation: 'Avoid intensifier + basic adjective pairs in formal academic writing.',
  },
  {
    pattern: /\bvery small\b/i,
    original: 'very small',
    upgrade: 'marginal / negligible / minimal',
    explanation: 'Use precise academic modifiers when describing minor figures or impacts.',
  },
  {
    pattern: /\bvery good\b/i,
    original: 'very good',
    upgrade: 'beneficial / advantageous / highly effective',
    explanation: 'Replace vague praise with specific evaluative adjectives.',
  },
  {
    pattern: /\bvery bad\b/i,
    original: 'very bad',
    upgrade: 'detrimental / adverse / severe',
    explanation: 'Academic essays require objective, precise evaluative vocabulary.',
  },
  {
    pattern: /\ba lot of\b/i,
    original: 'a lot of',
    upgrade: 'numerous / a substantial proportion of / a wide range of',
    explanation: '"A lot of" is conversational; use formal quantifiers in Academic tasks.',
  },
  {
    pattern: /\bshows\b/i,
    original: 'shows',
    upgrade: 'illustrates / depicts / demonstrates',
    explanation: 'Vary reporting verbs to demonstrate stronger lexical range.',
  },
  {
    pattern: /\bthings\b/i,
    original: 'things',
    upgrade: 'factors / aspects / considerations',
    explanation: 'Substitute vague nouns with domain-appropriate academic nouns.',
  },
  {
    pattern: /\bget\b/i,
    original: 'get',
    upgrade: 'obtain / acquire / achieve',
    explanation: 'Replace general-purpose verbs with precise formal equivalents.',
  },
  {
    pattern: /\bbig problem\b/i,
    original: 'big problem',
    upgrade: 'pressing challenge / critical issue',
    explanation: 'Natural academic collocations elevate Lexical Resource to Band 7.5+.',
  },
  {
    pattern: /\bmore and more\b/i,
    original: 'more and more',
    upgrade: 'increasingly / a growing number of',
    explanation: 'Concise adverbial phrasing sounds more natural and authoritative.',
  },
  {
    pattern: /\bnowadays\b/i,
    original: 'nowadays',
    upgrade: 'in the contemporary era / in modern society',
    explanation: 'Upgrading overused essay openers strengthens academic register.',
  },
  {
    pattern: /\bi think\b/i,
    original: 'I think',
    upgrade: 'I firmly contend / From my perspective / It is evident that',
    explanation: 'Use more nuanced stance expressions for Band 7.5+ Task Response.',
  },
];

const WRITING_VOCAB_UPGRADES_LETTER: Array<{
  pattern: RegExp;
  original: string;
  upgrade: string;
  explanation: string;
}> = [
  {
    pattern: /\bi want you to\b/i,
    original: 'I want you to',
    upgrade: 'I would appreciate it if you could / Could you please',
    explanation: 'Polite indirect requests maintain an appropriate tone in correspondence.',
  },
  {
    pattern: /\bvery bad\b/i,
    original: 'very bad',
    upgrade: 'unsatisfactory / disappointing / unacceptable',
    explanation: 'Express complaints firmly while keeping a professional register.',
  },
  {
    pattern: /\btell me soon\b/i,
    original: 'tell me soon',
    upgrade: 'let me know at your earliest convenience / reply as soon as possible',
    explanation: 'Use natural closing expressions matched to your letter style.',
  },
  {
    pattern: /\bsorry for\b/i,
    original: 'sorry for',
    upgrade: 'please accept my sincere apologies for / I regret any inconvenience caused by',
    explanation: 'Polished apology phrasing boosts register control in formal/semi-formal letters.',
  },
  {
    pattern: /\ba lot of\b/i,
    original: 'a lot of',
    upgrade: 'considerable / numerous / a great deal of',
    explanation: 'Precise quantifiers elevate Lexical Resource in formal letters.',
  },
  {
    pattern: /\bfix\b/i,
    original: 'fix',
    upgrade: 'rectify / resolve / arrange repairs for',
    explanation: 'Use natural service-related verbs when requesting corrective action.',
  },
  {
    pattern: /\bthanks\b/i,
    original: 'thanks',
    upgrade: 'thank you very much for your assistance / I truly appreciate your help',
    explanation: 'Complete expressions of gratitude fit formal and semi-formal letters better.',
  },
];

const GRAMMAR_CHECKS: Array<{
  pattern: RegExp;
  correction: (match: string) => { original: string; corrected: string; ruleExplanation: string };
}> = [
  {
    pattern: /\bthere\s+is\s+(many|several|numerous|various|a lot of|two|three|four|five)\b/i,
    correction: (m) => ({
      original: m,
      corrected: m.replace(/\bis\b/i, 'are'),
      ruleExplanation: 'Subject-verb agreement: plural countable nouns require "there are".',
    }),
  },
  {
    pattern: /\b(informations|advices|equipments|furnitures|researches|knowledges)\b/i,
    correction: (m) => ({
      original: m,
      corrected: m.slice(0, -1),
      ruleExplanation: 'Uncountable noun: do not add "-s" to uncountable nouns such as information, advice, equipment, or research.',
    }),
  },
  {
    pattern: /\bdespite\s+of\b/i,
    correction: (m) => ({
      original: m,
      corrected: 'despite (or "in spite of")',
      ruleExplanation: '"Despite" is never followed by "of"; use either "despite" or "in spite of".',
    }),
  },
  {
    pattern: /\bdiscuss\s+about\b/i,
    correction: (m) => ({
      original: m,
      corrected: 'discuss',
      ruleExplanation: '"Discuss" is a transitive verb and takes a direct object without "about".',
    }),
  },
  {
    pattern: /\bmore\s+(better|easier|higher|lower|faster|slower|bigger|smaller|cheaper)\b/i,
    correction: (m) => ({
      original: m,
      corrected: m.replace(/^more\s+/i, ''),
      ruleExplanation: 'Double comparative: short adjectives already ending in "-er" should not be preceded by "more".',
    }),
  },
  {
    pattern: /\bpeoples\b/i,
    correction: (m) => ({
      original: m,
      corrected: 'people',
      ruleExplanation: '"People" is already the plural form of "person" in general contexts.',
    }),
  },
  {
    pattern: /\b(\w+)\s+\1\b/i,
    correction: (m) => ({
      original: m,
      corrected: m.split(/\s+/)[0],
      ruleExplanation: 'Duplicate word detected; remove accidental word repetition during proofreading.',
    }),
  },
  {
    pattern: /\s+i\s+/,
    correction: () => ({
      original: ' i ',
      corrected: ' I ',
      ruleExplanation: 'Capitalization: the first-person singular pronoun "I" is always capitalized.',
    }),
  },
];

export function evaluateWritingLocally(input: LocalWritingEvaluationInput): WritingAssessment {
  const {
    taskType = 'task1',
    testType = 'Academic',
    promptText,
    essay = '',
    letterStyle,
    letterBulletPoints = [],
    sampleBand8Response,
  } = input || ({} as LocalWritingEvaluationInput);

  const safeEssay = typeof essay === 'string' ? essay.slice(0, MAX_ESSAY_CHARS) : '';
  const safeBulletPoints = Array.isArray(letterBulletPoints)
    ? letterBulletPoints
        .filter((bp): bp is string => typeof bp === 'string')
        .slice(0, MAX_BULLET_POINTS)
    : [];

  const trimmed = safeEssay.trim();
  const words = tokenizeWords(trimmed);
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const paragraphs = trimmed.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const paragraphCount = Math.max(1, paragraphs.length);
  const sentences = splitSentences(trimmed);
  const sentenceCount = Math.max(1, sentences.length);
  const avgSentenceLength = wordCount / sentenceCount;

  const isTask1 = taskType === 'task1' || taskType === 'chart' || taskType === 'letter';
  const isGTLetter = taskType === 'letter' || (testType === 'General Training' && isTask1);
  const targetWords = isTask1 ? 150 : 250;
  const lowerEssay = trimmed.toLowerCase();

  // 1. Task Achievement / Task Response
  let taScore = 6.0;
  if (wordCount >= targetWords + 40) taScore += 1.0;
  else if (wordCount >= targetWords) taScore += 0.6;
  else if (wordCount >= targetWords * 0.8) taScore -= 0.3;
  else if (wordCount >= targetWords * 0.55) taScore -= 0.9;
  else taScore -= 1.6;

  const hasSalutation = /^\s*(dear|hi|hello)\b/i.test(trimmed);
  const hasSignOff = /(yours\s+(sincerely|faithfully)|warm\s+regards|best\s+(regards|wishes)|kind\s+regards|all\s+the\s+best|sincerely|regards,)/i.test(
    trimmed
  );
  const hasContractions = /\b(don't|can't|won't|isn't|aren't|it's|i'm|i've|we're|they're|didn't|doesn't|wouldn't|couldn't)\b/i.test(
    trimmed
  );
  const hasOverview = /\b(overall|in general|in summary|it is (clear|evident|manifest|noticeable)|broadly speaking)\b/i.test(
    lowerEssay
  );
  const hasNumericData = /\b\d+(?:\.\d+)?%?\b/.test(trimmed);
  const hasComparisons = /\b(higher|lower|more|less|whereas|while|compared|surged|rose|increased|declined|dropped|fell|highest|lowest|followed by|respectively)\b/i.test(
    lowerEssay
  );
  const hasThesis = /\b(i\s+(firmly\s+)?(believe|contend|argue|agree|disagree)|in my (view|opinion)|this essay|from my perspective|i am convinced)\b/i.test(
    lowerEssay
  );
  const hasConclusion = /\b(in conclusion|to conclude|to summarize|in summary|all in all|ultimately)\b/i.test(
    lowerEssay
  );

  let coveredBullets = 0;
  if (isGTLetter && safeBulletPoints.length > 0) {
    for (const bp of safeBulletPoints) {
      const keywords = tokenizeWords(bp).filter((w) => w.length >= 4);
      if (keywords.some((kw) => lowerEssay.includes(kw.slice(0, 4)))) {
        coveredBullets++;
      }
    }
  }

  if (isGTLetter) {
    if (hasSalutation) taScore += 0.4;
    else taScore -= 0.5;
    if (hasSignOff) taScore += 0.4;
    else taScore -= 0.4;
    if (letterStyle === 'Formal' && hasContractions) taScore -= 0.3;
    if (letterStyle === 'Informal' && hasContractions) taScore += 0.2;
    if (safeBulletPoints.length > 0) {
      const coverageRatio = coveredBullets / safeBulletPoints.length;
      if (coverageRatio >= 0.9) taScore += 0.5;
      else if (coverageRatio >= 0.6) taScore += 0.2;
      else taScore -= 0.4;
    }
  } else if (isTask1) {
    if (hasOverview) taScore += 0.6;
    else taScore -= 0.5;
    if (hasNumericData) taScore += 0.4;
    else taScore -= 0.4;
    if (hasComparisons) taScore += 0.4;
  } else {
    if (hasThesis) taScore += 0.5;
    else taScore -= 0.3;
    if (hasConclusion) taScore += 0.4;
    else taScore -= 0.3;
    if (paragraphCount >= 4) taScore += 0.4;
  }

  // Prompt relevance check (catches completely off-topic responses honestly)
  const relevance = computePromptRelevance(promptText, trimmed);
  if (relevance.checked) {
    if (relevance.isOffTopic) {
      taScore -= 1.8;
    } else if (relevance.isLowOverlap) {
      taScore -= 0.8;
    }
  }

  // 2. Coherence & Cohesion
  const cohesiveHits = COHESIVE_DEVICES.filter((d) => lowerEssay.includes(d)).length;
  let ccScore = 5.5;
  if (paragraphCount >= 3 && paragraphCount <= 6) ccScore += 0.9;
  else if (paragraphCount === 2) ccScore += 0.3;
  else if (paragraphCount === 1) ccScore -= 0.6;

  if (cohesiveHits >= 6) ccScore += 1.3;
  else if (cohesiveHits >= 4) ccScore += 0.9;
  else if (cohesiveHits >= 2) ccScore += 0.5;
  else ccScore -= 0.3;

  if (wordCount >= targetWords && sentences.length >= 6) ccScore += 0.3;

  // 3. Lexical Resource
  const uniqueWords = new Set(words);
  const typeTokenRatio = words.length > 0 ? uniqueWords.size / words.length : 0;
  const longWordsCount = words.filter((w) => w.length >= 7).length;
  const longWordRatio = words.length > 0 ? longWordsCount / words.length : 0;
  const domainBank = isGTLetter ? LETTER_VOCAB_BANK : ACADEMIC_VOCAB_BANK;
  const domainVocabHits = domainBank.filter((w) => lowerEssay.includes(w)).length;

  let lrScore = 5.5;
  if (typeTokenRatio >= 0.62) lrScore += 0.9;
  else if (typeTokenRatio >= 0.52) lrScore += 0.6;
  else if (typeTokenRatio >= 0.44) lrScore += 0.2;
  else lrScore -= 0.4;

  if (longWordRatio >= 0.26) lrScore += 0.8;
  else if (longWordRatio >= 0.19) lrScore += 0.5;
  else if (longWordRatio >= 0.14) lrScore += 0.2;

  if (domainVocabHits >= 6) lrScore += 0.8;
  else if (domainVocabHits >= 3) lrScore += 0.5;
  else if (domainVocabHits >= 1) lrScore += 0.2;

  // 4. Grammatical Range & Accuracy
  let complexHits = 0;
  for (const regex of COMPLEX_GRAMMAR_PATTERNS) {
    const matches = trimmed.match(regex);
    if (matches) complexHits += matches.length;
  }

  const detectedGrammar: Array<{ original: string; corrected: string; ruleExplanation: string }> = [];
  for (const check of GRAMMAR_CHECKS) {
    const match = trimmed.match(check.pattern);
    if (match) {
      detectedGrammar.push(check.correction(match[0]));
    }
  }

  const sentenceLengths = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const minSL = Math.min(...sentenceLengths, 0);
  const maxSL = Math.max(...sentenceLengths, 0);
  const hasLengthVariety = maxSL - minSL >= 8 && avgSentenceLength >= 13 && avgSentenceLength <= 28;

  let graScore = 5.5;
  if (complexHits >= 6) graScore += 1.4;
  else if (complexHits >= 3) graScore += 0.9;
  else if (complexHits >= 1) graScore += 0.4;
  else graScore -= 0.3;

  if (hasLengthVariety) graScore += 0.7;
  else if (avgSentenceLength >= 12) graScore += 0.3;

  graScore -= Math.min(1.0, detectedGrammar.length * 0.35);

  const taskAchievementScore = roundToHalfBand(taScore);
  const coherenceCohesionScore = roundToHalfBand(ccScore);
  const lexicalResourceScore = roundToHalfBand(lrScore);
  const grammaticalRangeScore = roundToHalfBand(graScore);
  const overallBandScore = roundOverallBand([
    taskAchievementScore,
    coherenceCohesionScore,
    lexicalResourceScore,
    grammaticalRangeScore,
  ]);

  // Vocabulary enhancements matched directly against user's essay (with helpful fallbacks if none triggered)
  const vocabPool = isGTLetter ? WRITING_VOCAB_UPGRADES_LETTER : WRITING_VOCAB_UPGRADES_ACADEMIC;
  const matchedVocab = vocabPool
    .filter((v) => v.pattern.test(trimmed))
    .slice(0, 4)
    .map((v) => ({
      originalWordOrPhrase: v.original,
      suggestedUpgrade: v.upgrade,
      explanation: v.explanation,
    }));

  const repeatedWords = findRepeatedContentWords(words, 3, 3);
  const vocabularyEnhancements =
    matchedVocab.length > 0
      ? matchedVocab
      : repeatedWords.length > 0
      ? repeatedWords.map((r) => ({
          originalWordOrPhrase: `"${r.word}" (used ${r.count}×)`,
          suggestedUpgrade: `Paraphrase or alternate synonym for "${r.word}"`,
          explanation:
            'Varying repeated content words raises your Lexical Resource score by showing flexible vocabulary range.',
        }))
      : [
          {
            originalWordOrPhrase: 'No cliché/weak phrases detected in your text',
            suggestedUpgrade: 'Keep adding topic-specific collocations',
            explanation:
              'Your response avoided common informal phrasing. Push into Band 8+ by introducing natural idiomatic collocations specific to the prompt.',
          },
        ];

  const grammarCorrections =
    detectedGrammar.length > 0
      ? detectedGrammar.slice(0, 4)
      : [
          {
            original: 'Simple compound chaining ("... and ... so ...")',
            corrected: 'Complex subordination ("Although ..., ... which consequently ...")',
            ruleExplanation:
              'No major mechanical slips detected; introducing more participle clauses and concessive structures will push Grammar into Band 8.0+.',
          },
        ];

  // Dynamic feedback strings
  const relevanceWarning = relevance.checked
    ? relevance.isOffTopic
      ? ` ⚠️ Off-topic warning: none of the key prompt terms (${relevance.missingKeywords.join(', ')}) appeared in your response. Address the exact prompt topic to avoid a severe Task Achievement/Response penalty.`
      : relevance.isLowOverlap
      ? ` Note: very few prompt keywords matched (consider directly addressing: ${relevance.missingKeywords.join(', ')}).`
      : ''
    : '';

  const taskAchievementFeedback = (isGTLetter
    ? `Your General Training letter is ${wordCount} words across ${paragraphCount} paragraph(s) (minimum 150 words). ${
        wordCount < 150
          ? `It is currently ${150 - wordCount} words below the 150-word requirement, which limits Task Achievement.`
          : 'Length meets the 150-word minimum comfortably.'
      } ${
        hasSalutation && hasSignOff
          ? `Opening salutation and closing sign-off are present for a ${letterStyle || 'standard'} register.`
          : 'Include both a clear opening greeting ("Dear ...") and a matching sign-off ("Yours faithfully/sincerely" or "Warm regards").'
      }${
        letterStyle === 'Formal' && hasContractions
          ? ' Avoid contractions (e.g. "don\'t", "can\'t") in Formal letters.'
          : ''
      }`
    : isTask1
    ? `Your Academic Task 1 report is ${wordCount} words across ${paragraphCount} paragraph(s) (minimum 150 words). ${
        wordCount < 150
          ? `It is ${150 - wordCount} words under the minimum threshold.`
          : 'Word count meets the 150-word target.'
      } ${
        hasOverview
          ? 'An explicit overview statement was detected.'
          : 'Add a clear "Overall, ..." summary sentence highlighting the main trends without listing every figure.'
      } ${
        hasNumericData
          ? 'Specific data values are cited to support comparisons.'
          : 'Include concrete figures/percentages from the chart to substantiate key trends.'
      }`
    : `Your ${testType} Task 2 essay is ${wordCount} words across ${paragraphCount} paragraph(s) (minimum 250 words). ${
        wordCount < 250
          ? `It is ${250 - wordCount} words short of the 250-word minimum.`
          : 'Word count satisfies the 250-word requirement.'
      } ${
        hasThesis
          ? 'A recognizable position/thesis statement is present.'
          : 'State your position unmistakably in the opening paragraph.'
      } ${
        hasConclusion
          ? 'A clear concluding synthesis rounds out the argument.'
          : 'Add a concise concluding paragraph summarizing your central stance.'
      }`) + relevanceWarning;

  const coherenceCohesionFeedback = `Detected ${paragraphCount} paragraph(s) and ${cohesiveHits} distinct cohesive marker(s). ${
    paragraphCount >= 3
      ? 'Paragraphing separates main ideas clearly.'
      : 'Split your response into 3–4 distinct paragraphs with one central idea per paragraph.'
  } ${
    cohesiveHits >= 4
      ? 'Transition signals link ideas smoothly across sentences.'
      : 'Use a broader variety of linking expressions (e.g., "Furthermore", "Conversely", "Consequently") to improve flow.'
  }`;

  const lexicalResourceFeedback = `Measured ${uniqueWords.size} unique words (${Math.round(
    typeTokenRatio * 100
  )}% lexical variety) with ${domainVocabHits} ${
    isGTLetter ? 'correspondence-register' : 'high-value academic'
  } terms and ${Math.round(longWordRatio * 100)}% multi-syllable vocabulary. ${
    matchedVocab.length > 0
      ? `Found ${matchedVocab.length} phrase(s) that can be upgraded to stronger Band 8+ alternatives below.`
      : 'Good vocabulary discipline; continue integrating natural topic-specific collocations.'
  }`;

  const grammaticalRangeFeedback = `Averaged ${avgSentenceLength.toFixed(
    1
  )} words across ${sentenceCount} sentence(s) with ${complexHits} complex clause indicator(s) and ${
    detectedGrammar.length
  } flagged mechanical slip(s). ${
    hasLengthVariety
      ? 'Good sentence-length variation combining concise topic sentences with extended complex clauses.'
      : 'Mix shorter, punchy topic sentences with complex subordinate and relative clauses for stronger rhythm.'
  }`;

  const strengths: string[] = [];
  if (wordCount >= targetWords) strengths.push(`Met the ${targetWords}-word minimum requirement (${wordCount} words written)`);
  if (paragraphCount >= 3) strengths.push(`Well-organized ${paragraphCount}-paragraph layout separating key points cleanly`);
  if (isGTLetter && hasSalutation && hasSignOff) {
    strengths.push(`Appropriate ${letterStyle || 'letter'} greeting and closing conventions included`);
  }
  if (!isGTLetter && isTask1 && hasOverview) {
    strengths.push('Included a clear overview summarizing overall trends');
  }
  if (!isTask1 && hasThesis) {
    strengths.push('Presented an identifiable thesis/position early in the essay');
  }
  if (cohesiveHits >= 4) strengths.push(`Effective use of ${cohesiveHits} cohesive linking devices across paragraphs`);
  if (complexHits >= 3) strengths.push('Demonstrated complex sentence structures using subordinate and relative clauses');
  if (strengths.length < 2) {
    strengths.push('Clear core message addressing the prompt context directly');
  }

  const keyImprovements: string[] = [];
  if (wordCount < targetWords) {
    keyImprovements.push(`Expand your response by at least ${targetWords - wordCount} words to avoid an under-length penalty`);
  }
  if (paragraphCount < 3) {
    keyImprovements.push('Divide your response into 3–4 clear paragraphs with blank lines between them');
  }
  if (isGTLetter) {
    if (!hasSalutation || !hasSignOff) {
      keyImprovements.push('Add both a register-appropriate opening salutation and closing sign-off');
    }
    if (letterStyle === 'Formal' && hasContractions) {
      keyImprovements.push('Expand contractions ("don\'t" -> "do not") to maintain a strictly formal tone');
    }
    keyImprovements.push('Develop each prompt bullet point with concrete dates, specifics, or clear next steps');
  } else if (isTask1) {
    if (!hasOverview) keyImprovements.push('Insert a dedicated overview paragraph starting with "Overall, ..." summarizing key trends');
    if (!hasNumericData) keyImprovements.push('Support major comparisons with exact figures and percentages from the chart');
  } else {
    if (!hasThesis) keyImprovements.push('Include a clear, explicit thesis statement in your introduction');
    if (!hasConclusion) keyImprovements.push('End with a brief conclusion synthesizing your main arguments');
  }
  if (complexHits < 3) {
    keyImprovements.push('Incorporate more complex structures (concessive clauses, relative clauses, conditionals)');
  }
  if (keyImprovements.length === 0) {
    keyImprovements.push('Refine high-level collocations and rhetorical nuance to push from Band 7.5–8.0 toward Band 8.5+');
  }

  return {
    taskAchievementScore,
    taskAchievementFeedback,
    coherenceCohesionScore,
    coherenceCohesionFeedback,
    lexicalResourceScore,
    lexicalResourceFeedback,
    grammaticalRangeScore,
    grammaticalRangeFeedback,
    overallBandScore,
    detailedAnalysis: `${EVALUATION_MODE_LABEL} — Unofficial Band 9-Scale Practice Assessment (${
      isGTLetter ? `General Training Letter • ${letterStyle || 'Standard'}` : isTask1 ? 'Academic Task 1 Report' : `${testType} Task 2 Essay`
    }): Analyzed ${wordCount} words across ${paragraphCount} paragraph(s) and ${sentenceCount} sentence(s). Estimated Band ${overallBandScore.toFixed(
      1
    )} based on structure, task coverage, cohesion, lexical diversity, and grammatical range.`,
    strengths: strengths.slice(0, 4),
    keyImprovements: keyImprovements.slice(0, 4),
    vocabularyEnhancements,
    grammarCorrections,
    sampleBand8Response:
      sampleBand8Response ||
      (isGTLetter
        ? 'Dear Sir or Madam,\n\nI am writing regarding the matter described in my recent correspondence to ensure that all essential details are clearly documented. Having carefully reviewed the circumstances, I would like to outline the specific issue encountered, provide relevant dates and reference details, and suggest a practical resolution that would work smoothly for both parties.\n\nCould you please review this request and confirm the next steps at your earliest convenience? I have attached supporting details for your reference and would be happy to discuss the arrangement by phone if helpful.\n\nThank you very much for your prompt attention and assistance.\n\nYours faithfully,\nAlex Morgan'
        : isTask1
        ? 'The chart compares key figures across the five represented categories over the specified period. Overall, a pronounced upward trend is evident across every group, with the leading category maintaining a clear advantage throughout while the lowest baseline experienced the steepest proportional expansion.\n\nIn the initial period, the top-performing group stood markedly ahead of the middle tier, which remained tightly clustered within a narrow band. By the final year, all five categories registered substantial growth, narrowing the gap between mid-tier performers while preserving the overall ranking order.'
        : 'In contemporary society, debate continues regarding how institutions should balance traditional foundations with modern innovation. While critics raise valid concerns about rapid change, I firmly contend that thoughtful adaptation yields far greater long-term benefits when guided by clear standards.\n\nOn the one hand, established methods provide stability, predictable quality benchmarks, and proven mentorship structures. Nevertheless, relying exclusively on legacy practices risks falling behind shifting economic and social realities. When modern tools are integrated systematically, both efficiency and individual autonomy improve measurably.\n\nIn conclusion, combining enduring core principles with targeted innovation represents the most resilient path forward.'),
    estimatedWordCount: wordCount,
    isFallback: false,
    evaluationMode: EVALUATION_MODE_LABEL,
  };
}

export function generateQuickFeedbackLocally(input: LocalQuickFeedbackInput): {
  suggestions: string[];
  estimatedBandImpact: string;
} {
  const { text = '', testType = 'Academic', taskType = 'essay', letterStyle } =
    input || ({} as LocalQuickFeedbackInput);
  const safeText = typeof text === 'string' ? text.slice(0, MAX_QUICK_TEXT_CHARS) : '';
  const trimmed = safeText.trim();
  if (trimmed.length < 5) {
    return { suggestions: [], estimatedBandImpact: '+0.0' };
  }

  const lower = trimmed.toLowerCase();
  const isTask1 = taskType === 'task1' || taskType === 'chart' || taskType === 'letter';
  const isGTLetter = taskType === 'letter' || (testType === 'General Training' && isTask1);
  const tips: string[] = [];

  if (isGTLetter) {
    if (!/^\s*(dear|hi|hello)\b/i.test(trimmed) && trimmed.length < 250) {
      tips.push(
        `Open with a clear ${letterStyle || 'register-matched'} salutation (e.g. "${
          letterStyle === 'Informal' ? 'Dear Alex,' : letterStyle === 'Semi-Formal' ? 'Dear Mr/Ms Smith,' : 'Dear Sir or Madam,'
        }") and state your purpose in the very first sentence.`
      );
    }
    if (letterStyle === 'Formal' && /\b(don't|can't|won't|i'm|it's)\b/i.test(trimmed)) {
      tips.push('You used contractions in a Formal letter — expand them (e.g., "cannot", "do not") for stronger register control.');
    }
    tips.push('Dedicate one focused paragraph to each prompt bullet point so none of the required details are missed.');
  } else if (isTask1) {
    if (!/\b(overall|in general|in summary)\b/i.test(lower)) {
      tips.push('Include a clear "Overall, ..." trend overview highlighting the biggest rises, drops, or leaders without listing every number.');
    }
    if (!/\d/.test(trimmed)) {
      tips.push('Cite specific numeric figures or percentages from the chart to anchor your comparisons.');
    }
  } else {
    if (!/\b(however|nevertheless|although|whereas|furthermore|moreover|consequently)\b/i.test(lower)) {
      tips.push('Strengthen cohesion by adding high-level discourse markers ("Nevertheless,", "Consequently,", "Whereas...").');
    }
  }

  const vocabPool = isGTLetter ? WRITING_VOCAB_UPGRADES_LETTER : WRITING_VOCAB_UPGRADES_ACADEMIC;
  for (const v of vocabPool) {
    if (v.pattern.test(trimmed) && tips.length < 3) {
      tips.push(`Upgrade "${v.original}" to "${v.upgrade}" — ${v.explanation}`);
    }
  }

  for (const check of GRAMMAR_CHECKS) {
    const match = trimmed.match(check.pattern);
    if (match && tips.length < 3) {
      const fix = check.correction(match[0]);
      tips.push(`Grammar check: change "${fix.original}" -> "${fix.corrected}" (${fix.ruleExplanation})`);
    }
  }

  if (tips.length < 2) {
    tips.push(
      isGTLetter
        ? `Keep your tone consistently ${letterStyle || 'matched to the recipient'} and close with a natural sign-off.`
        : 'Vary your sentence openings with participle clauses ("Having examined...", "Compared with...") and precise academic collocations.'
    );
  }

  return {
    suggestions: tips.slice(0, 3),
    estimatedBandImpact: '+0.5 to +1.0 Band with revisions',
  };
}

const SPEAKING_FILLER_REGEX = /\b(um+|uh+|er+|erm+|like|you know|basically|actually|kind of|sort of)\b/gi;

const SPEAKING_DISCOURSE_MARKERS = [
  'personally',
  'from my perspective',
  'in my view',
  'for instance',
  'for example',
  'on the other hand',
  'however',
  'furthermore',
  'moreover',
  'consequently',
  'ultimately',
  'what i find',
  'to be honest',
  'interestingly',
  'fortunately',
  'unfortunately',
  'whereas',
  'although',
];

const SPEAKING_VOCAB_UPGRADES: Array<{
  pattern: RegExp;
  spoken: string;
  recommended: string;
  context: string;
}> = [
  {
    pattern: /\blike it a lot\b/i,
    spoken: 'like it a lot',
    recommended: 'am particularly fond of / genuinely appreciate',
    context: 'Expressing personal preferences naturally in Part 1 or Part 2',
  },
  {
    pattern: /\bvery good\b/i,
    spoken: 'very good',
    recommended: 'rewarding / enriching / remarkable',
    context: 'Describing positive experiences with higher lexical precision',
  },
  {
    pattern: /\bvery hard\b|\bvery difficult\b/i,
    spoken: 'very hard / difficult',
    recommended: 'demanding / formidable / logistically challenging',
    context: 'Explaining obstacles in Part 2 cue card stories',
  },
  {
    pattern: /\ba lot of\b/i,
    spoken: 'a lot of',
    recommended: 'a wealth of / a considerable number of / countless',
    context: 'Quantifying examples smoothly during Part 3 analytical answers',
  },
  {
    pattern: /\bbig problem\b/i,
    spoken: 'big problem',
    recommended: 'pressing dilemma / major hurdle',
    context: 'Discussing societal challenges in Part 3',
  },
  {
    pattern: /\bi think\b/i,
    spoken: 'I think',
    recommended: 'From my vantage point / I tend to believe / I would argue',
    context: 'Avoiding repetitive opinion openers across Part 3 answers',
  },
];

export function evaluateSpeakingLocally(input: LocalSpeakingEvaluationInput): SpeakingAssessment {
  const rawItems = Array.isArray(input?.items) ? input.items.slice(0, MAX_SPEAKING_ITEMS) : [];
  const answeredItems = rawItems
    .filter((it) => it && typeof it.answer === 'string' && it.answer.trim().length > 0)
    .map((it) => ({
      question: typeof it.question === 'string' ? it.question : '',
      answer: it.answer.slice(0, MAX_SPEAKING_ANSWER_CHARS).trim(),
    }));
  const combinedTranscript = answeredItems.map((it) => it.answer).join(' ');
  const words = tokenizeWords(combinedTranscript);
  const totalWords = words.length;
  const avgWordsPerAnswer = answeredItems.length > 0 ? totalWords / answeredItems.length : 0;
  const lower = combinedTranscript.toLowerCase();

  // Count filler words
  const fillerMatches = combinedTranscript.match(SPEAKING_FILLER_REGEX) || [];
  const fillerCount = fillerMatches.length;
  const fillerRate = totalWords > 0 ? fillerCount / totalWords : 0;

  // Discourse markers & lexical diversity
  const discourseHits = SPEAKING_DISCOURSE_MARKERS.filter((m) => lower.includes(m)).length;
  const uniqueWords = new Set(words);
  const lexicalRatio = totalWords > 0 ? uniqueWords.size / totalWords : 0;
  const longWordRatio = totalWords > 0 ? words.filter((w) => w.length >= 7).length / totalWords : 0;

  // Complex grammar structures
  let complexHits = 0;
  for (const regex of COMPLEX_GRAMMAR_PATTERNS) {
    const matches = combinedTranscript.match(regex);
    if (matches) complexHits += matches.length;
  }

  // 1. Fluency & Coherence
  let fcScore = 5.5;
  if (avgWordsPerAnswer >= 55) fcScore += 1.5;
  else if (avgWordsPerAnswer >= 35) fcScore += 1.0;
  else if (avgWordsPerAnswer >= 20) fcScore += 0.5;
  else fcScore -= 0.5;

  if (discourseHits >= 4) fcScore += 0.9;
  else if (discourseHits >= 2) fcScore += 0.5;

  if (fillerRate > 0.06) fcScore -= 0.7;
  else if (fillerRate > 0.03) fcScore -= 0.3;

  // 2. Lexical Resource
  let lrScore = 5.5;
  if (lexicalRatio >= 0.65 && totalWords >= 45) lrScore += 1.2;
  else if (lexicalRatio >= 0.55) lrScore += 0.8;
  else if (lexicalRatio >= 0.45) lrScore += 0.4;

  if (longWordRatio >= 0.24) lrScore += 1.0;
  else if (longWordRatio >= 0.17) lrScore += 0.6;
  else if (longWordRatio >= 0.12) lrScore += 0.2;

  // 3. Grammatical Range & Accuracy
  let graScore = 5.5;
  if (complexHits >= 5) graScore += 1.5;
  else if (complexHits >= 2) graScore += 1.0;
  else if (complexHits >= 1) graScore += 0.5;

  if (totalWords >= 60) graScore += 0.5;

  // 4. Pronunciation & Delivery (inferred from sentence cadence, clarity, filler frequency)
  const sentences = splitSentences(combinedTranscript);
  let pronScore = 6.0;
  if (fillerRate <= 0.02 && totalWords >= 40) pronScore += 1.0;
  else if (fillerRate <= 0.04) pronScore += 0.5;
  else pronScore -= 0.5;
  if (sentences.length >= answeredItems.length * 2) pronScore += 0.5;

  const fluencyCoherenceScore = roundToHalfBand(fcScore);
  const lexicalResourceScore = roundToHalfBand(lrScore);
  const grammaticalRangeScore = roundToHalfBand(graScore);
  const pronunciationIntonationScore = roundToHalfBand(pronScore);
  const overallBandScore = roundOverallBand([
    fluencyCoherenceScore,
    lexicalResourceScore,
    grammaticalRangeScore,
    pronunciationIntonationScore,
  ]);

  const matchedUpgrades = SPEAKING_VOCAB_UPGRADES.filter((u) => u.pattern.test(combinedTranscript))
    .slice(0, 3)
    .map((u) => ({
      spoken: u.spoken,
      recommended: u.recommended,
      context: u.context,
    }));

  const repeatedSpokenWords = findRepeatedContentWords(words, 3, 3);
  const vocabularyUpgrades =
    matchedUpgrades.length > 0
      ? matchedUpgrades
      : repeatedSpokenWords.length > 0
      ? repeatedSpokenWords.map((r) => ({
          spoken: `"${r.word}" (repeated ${r.count}×)`,
          recommended: `Try paraphrasing "${r.word}" with a natural synonym`,
          context: 'Reducing word repetition lifts Lexical Resource in Parts 1–3',
        }))
      : [
          {
            spoken: 'No weak cliché phrases flagged in your transcript',
            recommended: 'Continue adding natural idiomatic collocations',
            context: 'Clean spoken phrasing detected across your submitted answer(s)',
          },
        ];

  const fillerWordAnalysis =
    fillerCount > 0
      ? `Detected ${fillerCount} filler/hesitation marker(s) (${Array.from(
          new Set(fillerMatches.map((m) => m.toLowerCase()))
        )
          .slice(0, 5)
          .join(', ')}) across ${totalWords} spoken words. Replace filler pauses with natural discourse signposts such as "Reflecting on that..." or "From another perspective...".`
      : `Clean delivery with zero detected verbal fillers across ${totalWords} spoken words. Keep maintaining steady rhythm and natural sentence stress on key content words.`;

  const strengths: string[] = [];
  if (avgWordsPerAnswer >= 35) {
    strengths.push(`Strong elaboration averaging ${Math.round(avgWordsPerAnswer)} words per question`);
  }
  if (discourseHits >= 2) {
    strengths.push(`Used ${discourseHits} natural discourse marker(s) to structure spoken ideas`);
  }
  if (fillerCount <= 1) {
    strengths.push('Minimal verbal hesitation with smooth forward momentum');
  }
  if (strengths.length === 0) {
    strengths.push('Directly addressed the interview prompts with relevant ideas');
  }

  const weaknesses: string[] = [];
  if (avgWordsPerAnswer < 35) {
    weaknesses.push('Responses are slightly brief — aim to extend answers using Point, Reason, Example, Point (PREP)');
  }
  if (complexHits < 2) {
    weaknesses.push('Incorporate more complex subordinate and conditional clauses ("Whereas...", "If I had...")');
  }
  if (fillerCount > 2) {
    weaknesses.push('Reduce repeated hesitation fillers by pausing briefly before starting complex sentences');
  }
  if (weaknesses.length === 0) {
    weaknesses.push('Weave in additional idiomatic collocations and multi-perspective Part 3 framing to reach Band 8.5+');
  }

  return {
    fluencyCoherenceScore,
    fluencyCoherenceFeedback: `Evaluated ${answeredItems.length} answered prompt(s) totaling ${totalWords} words (~${Math.round(
      avgWordsPerAnswer
    )} words/answer) with ${discourseHits} discourse marker(s). ${
      avgWordsPerAnswer >= 40
        ? 'Demonstrates sustained willingness to speak at length with coherent idea progression.'
        : 'Develop answers further by giving a concrete personal or societal example for every point.'
    }`,
    lexicalResourceScore,
    lexicalResourceFeedback: `Measured ${uniqueWords.size} distinct words (${Math.round(
      lexicalRatio * 100
    )}% lexical variety) and ${Math.round(
      longWordRatio * 100
    )}% advanced vocabulary. Continue using topic-specific collocations and precise paraphrasing.`,
    grammaticalRangeScore,
    grammaticalRangeFeedback: `Identified ${complexHits} complex clause structure(s) across ${Math.max(
      1,
      sentences.length
    )} spoken sentence(s). ${
      complexHits >= 3
        ? 'Good blend of simple and complex structures supporting natural expression.'
        : 'Introduce more conditionals, relative clauses, and contrasting structures to elevate Grammar.'
    }`,
    pronunciationIntonationScore,
    pronunciationIntonationFeedback:
      'Transcript rhythm and phrasing indicate clear, intelligible delivery. Note: on-device rubric mode evaluates spoken transcripts; practice aloud with stress on key content words and rising/falling intonation.',
    overallBandScore,
    strengths,
    weaknesses,
    fillerWordAnalysis,
    vocabularyUpgrades,
    modelAnswer:
      'From my perspective, this trend signifies a transformative shift in how people balance personal well-being with professional ambition. Whereas previous generations often prioritized rigid stability, contemporary individuals increasingly value adaptability, meaningful collaboration, and continuous skill development.',
    bandDescriptorSummary: `${EVALUATION_MODE_LABEL} — Unofficial Band ${overallBandScore.toFixed(
      1
    )} practice estimate based on transcript fluency, elaboration, lexical range, and grammatical complexity (100% local, zero API fees).`,
    isFallback: false,
    evaluationMode: EVALUATION_MODE_LABEL,
  };
}
