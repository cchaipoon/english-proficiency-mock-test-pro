export type TestModule = 'dashboard' | 'listening' | 'reading' | 'writing' | 'speaking' | 'vocab' | 'history';

export interface VocabFlashcard {
  id: string;
  term: string;
  source: 'listening' | 'reading' | 'writing' | 'speaking' | 'manual';
  promptContext?: string;
  correctionOrUpgrade?: string;
  explanation?: string;
  examSetId?: number;
  intervalDays: number; // Spaced repetition interval
  easeFactor: number;
  reps: number;
  nextReviewAt: string; // ISO date string
  createdAt: string;
  lastReviewedAt?: string;
}

export interface QuestionChoice {
  id: string;
  text: string;
}

export interface Question {
  id: number;
  type: 'multiple-choice' | 'fill-blank' | 'true-false-not-given' | 'yes-no-not-given' | 'matching-heading' | 'summary-completion';
  prompt: string;
  instruction?: string;
  options?: QuestionChoice[];
  correctAnswer: string | string[]; // Can allow multiple valid answers (e.g., lowercase or variant)
  userAnswer?: string;
  explanation?: string;
  passageCitation?: string;
  targetParagraph?: string;
}

export interface ListeningSection {
  id: number;
  title: string;
  context: string;
  audioDurationSeconds: number;
  audioTranscript: string;
  speakerAccents: string[];
  questions: Question[];
}

export interface ReadingPassage {
  id: number;
  title: string;
  subtitle?: string;
  wordCount: number;
  paragraphs: { id: string; text: string }[];
  questions: Question[];
}

export interface WritingTask {
  id: 'task1' | 'task2';
  title: string;
  type: 'academic_task1_chart' | 'academic_task2_essay' | 'general_task1_letter' | 'general_task2_essay';
  prompt: string;
  minimumWords: number;
  recommendedMinutes: number;
  chartData?: {
    type: 'bar' | 'line';
    title: string;
    labels: string[];
    datasets: { label: string; data: number[]; color: string }[];
    unit: string;
  };
  letterBulletPoints?: string[];
  letterStyle?: 'Formal' | 'Semi-Formal' | 'Informal';
  sampleBand8Response?: string;
}

export interface WritingAssessment {
  taskAchievementScore: number;
  taskAchievementFeedback: string;
  coherenceCohesionScore: number;
  coherenceCohesionFeedback: string;
  lexicalResourceScore: number;
  lexicalResourceFeedback: string;
  grammaticalRangeScore: number;
  grammaticalRangeFeedback: string;
  overallBandScore: number;
  detailedAnalysis: string;
  strengths: string[];
  keyImprovements: string[];
  vocabularyEnhancements: {
    originalWordOrPhrase: string;
    suggestedUpgrade: string;
    explanation: string;
  }[];
  grammarCorrections: {
    original: string;
    corrected: string;
    ruleExplanation: string;
  }[];
  sampleBand8Response: string;
  estimatedWordCount: number;
  isFallback?: boolean;
  evaluationMode?: string;
}

export interface SpeakingQuestion {
  id: string;
  part: 1 | 2 | 3;
  topic: string;
  question: string;
  bulletPoints?: string[]; // for Part 2 cue card
  prepTimeSeconds?: number;
  speakTimeSeconds?: number;
  userResponseText?: string;
  userAudioRecorded?: boolean;
}

export interface SpeakingAssessment {
  fluencyCoherenceScore: number;
  fluencyCoherenceFeedback: string;
  lexicalResourceScore: number;
  lexicalResourceFeedback: string;
  grammaticalRangeScore: number;
  grammaticalRangeFeedback: string;
  pronunciationIntonationScore: number;
  pronunciationIntonationFeedback: string;
  overallBandScore: number;
  strengths: string[];
  weaknesses: string[];
  fillerWordAnalysis: string;
  vocabularyUpgrades: {
    spoken: string;
    recommended: string;
    context: string;
  }[];
  modelAnswer: string;
  bandDescriptorSummary: string;
  isFallback?: boolean;
  evaluationMode?: string;
}

export interface TestAttemptRecord {
  id: string;
  timestamp: string;
  overallBand: number;
  cefrLevel: string;
  examSetId?: number;
  scores: {
    listening?: { raw: number; max: number; band: number };
    reading?: { raw: number; max: number; band: number };
    writing?: { task1Band?: number; task2Band?: number; overallBand: number };
    speaking?: { overallBand: number };
  };
  notes?: string;
}

export interface UserTargetScores {
  targetOverall: number;
  targetListening: number;
  targetReading: number;
  targetWriting: number;
  targetSpeaking: number;
}

export type ExamDifficulty = 'Standard' | 'Challenging' | 'Advanced Academic' | 'Challenging GT';
export type ExamTrack = 'Academic' | 'General Training';

export interface ExamSetSummary {
  id: number; // 1 to 1000 (1-500: Academic, 501-1000: General Training)
  track?: ExamTrack;
  gtNumber?: number; // 1 to 500 for General Training sets
  academicNumber?: number; // 1 to 500 for Academic sets
  title: string;
  code: string;
  volume: string;
  difficulty: ExamDifficulty;
  focusTopics: string[];
  listeningTopic: string;
  readingTopic: string;
  writingTopic: string;
  speakingTopic: string;
}

export interface IELTSExamSet extends ExamSetSummary {
  listeningSections: ListeningSection[];
  readingPassages: ReadingPassage[];
  writingTasks: WritingTask[];
  speakingQuestions: SpeakingQuestion[];
}

export interface ExamSetState {
  listeningAnswers: Record<number, string>;
  readingAnswers: Record<number, string>;
  writingEssays: { task1: string; task2: string };
  speakingResponses: Record<string, string>;
  writingAssessments?: { task1?: WritingAssessment; task2?: WritingAssessment };
  speakingAssessment?: SpeakingAssessment;
  scores: {
    listening?: { raw: number; max: number; band: number };
    reading?: { raw: number; max: number; band: number };
    writing?: { task1Band?: number; task2Band?: number; overallBand: number };
    speaking?: { overallBand: number };
  };
  overallBand?: number;
  timeRemainingSeconds?: number;
  isCompleted?: boolean;
}
