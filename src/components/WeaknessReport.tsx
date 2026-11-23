import React, { useState, useMemo } from 'react';
import {
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  ArrowRight,
  Target,
  History,
  Activity,
  Sparkles,
  Info,
  Layers,
  Save,
  PlusCircle,
  Filter,
} from 'lucide-react';
import { TestModule, TestAttemptRecord, UserTargetScores, ExamTrack } from '../types';
import {
  isGeneralTrainingSetId,
  formatExamSetBadge,
  formatExamSetLongLabel,
} from '../config/examCatalogConfig';

export interface WeaknessReportProps {
  currentScores: {
    listening?: { raw: number; max: number; band: number };
    reading?: { raw: number; max: number; band: number };
    writing?: { task1Band?: number; task2Band?: number; overallBand: number };
    speaking?: { overallBand: number };
  };
  currentOverallBand: number;
  attempts: TestAttemptRecord[];
  targetScores: UserTargetScores;
  examSetId?: number;
  examSetTitle?: string;
  track?: ExamTrack;
  onNavigateModule: (mod: TestModule) => void;
  onSaveCurrentAttempt: () => void;
  onLoadSampleAttempts?: () => void;
}

export interface ModuleAnalysis {
  id: TestModule;
  title: string;
  icon: React.ReactNode;
  currentBand: number | null;
  currentRaw?: string;
  pastAverageBand: number | null;
  pastAverageRaw?: string;
  targetBand: number;
  delta: number | null;
  attemptsCount: number;
  status: 'critical_weakness' | 'mild_dip' | 'on_par' | 'above_average' | 'untested';
  statusLabel: string;
  diagnosticTitle: string;
  diagnosticExplanation: string;
  actionPlan: string;
  borderColor: string;
  badgeBg: string;
  badgeText: string;
}

export const WeaknessReport: React.FC<WeaknessReportProps> = ({
  currentScores,
  currentOverallBand,
  attempts,
  targetScores,
  examSetId = 1,
  examSetTitle,
  track,
  onNavigateModule,
  onSaveCurrentAttempt,
  onLoadSampleAttempts,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'weaknesses' | 'comparison'>('all');
  const [justSaved, setJustSaved] = useState(false);

  const isGT = isGeneralTrainingSetId(examSetId, track);
  const formattedSetLabel = formatExamSetLongLabel(examSetId, track);
  const formattedShortSetLabel = formatExamSetBadge(examSetId, track);

  // Compute past attempts metrics
  const historicalStats = useMemo(() => {
    if (!attempts || attempts.length === 0) {
      return {
        totalAttempts: 0,
        avgOverall: null,
        avgListeningBand: null,
        avgListeningRaw: null,
        avgReadingBand: null,
        avgReadingRaw: null,
        avgWritingBand: null,
        avgSpeakingBand: null,
        listeningAttemptsCount: 0,
        readingAttemptsCount: 0,
        writingAttemptsCount: 0,
        speakingAttemptsCount: 0,
      };
    }

    const validOverallAttempts = attempts.filter((a) => a.overallBand > 0);
    const avgOverall =
      validOverallAttempts.length > 0
        ? validOverallAttempts.reduce((sum, a) => sum + a.overallBand, 0) / validOverallAttempts.length
        : null;

    // Listening
    const listeningAttempts = attempts.filter((a) => a.scores.listening && a.scores.listening.band > 0);
    const avgListeningBand =
      listeningAttempts.length > 0
        ? listeningAttempts.reduce((sum, a) => sum + (a.scores.listening?.band || 0), 0) / listeningAttempts.length
        : null;
    const avgListeningRaw =
      listeningAttempts.length > 0
        ? listeningAttempts.reduce((sum, a) => sum + (a.scores.listening?.raw || 0), 0) / listeningAttempts.length
        : null;

    // Reading
    const readingAttempts = attempts.filter((a) => a.scores.reading && a.scores.reading.band > 0);
    const avgReadingBand =
      readingAttempts.length > 0
        ? readingAttempts.reduce((sum, a) => sum + (a.scores.reading?.band || 0), 0) / readingAttempts.length
        : null;
    const avgReadingRaw =
      readingAttempts.length > 0
        ? readingAttempts.reduce((sum, a) => sum + (a.scores.reading?.raw || 0), 0) / readingAttempts.length
        : null;

    // Writing
    const writingAttempts = attempts.filter((a) => a.scores.writing && a.scores.writing.overallBand > 0);
    const avgWritingBand =
      writingAttempts.length > 0
        ? writingAttempts.reduce((sum, a) => sum + (a.scores.writing?.overallBand || 0), 0) / writingAttempts.length
        : null;

    // Speaking
    const speakingAttempts = attempts.filter((a) => a.scores.speaking && a.scores.speaking.overallBand > 0);
    const avgSpeakingBand =
      speakingAttempts.length > 0
        ? speakingAttempts.reduce((sum, a) => sum + (a.scores.speaking?.overallBand || 0), 0) / speakingAttempts.length
        : null;

    return {
      totalAttempts: attempts.length,
      avgOverall,
      avgListeningBand,
      avgListeningRaw,
      avgReadingBand,
      avgReadingRaw,
      avgWritingBand,
      avgSpeakingBand,
      listeningAttemptsCount: listeningAttempts.length,
      readingAttemptsCount: readingAttempts.length,
      writingAttemptsCount: writingAttempts.length,
      speakingAttemptsCount: speakingAttempts.length,
    };
  }, [attempts]);

  // Build module analyses
  const moduleAnalyses: ModuleAnalysis[] = useMemo(() => {
    // 1. Listening
    const curListeningBand = currentScores.listening?.band ?? null;
    const hasListening = curListeningBand !== null && curListeningBand > 0;
    const pastListening = historicalStats.avgListeningBand;
    const listeningDelta = hasListening && pastListening !== null ? curListeningBand - pastListening : null;

    let listeningStatus: ModuleAnalysis['status'] = 'untested';
    if (!hasListening) {
      listeningStatus = 'untested';
    } else if (listeningDelta !== null && listeningDelta <= -0.5) {
      listeningStatus = 'critical_weakness';
    } else if (listeningDelta !== null && listeningDelta < 0) {
      listeningStatus = 'mild_dip';
    } else if (listeningDelta !== null && listeningDelta <= 0.25) {
      listeningStatus = 'on_par';
    } else {
      listeningStatus = 'above_average';
    }

    // 2. Reading
    const curReadingBand = currentScores.reading?.band ?? null;
    const hasReading = curReadingBand !== null && curReadingBand > 0;
    const pastReading = historicalStats.avgReadingBand;
    const readingDelta = hasReading && pastReading !== null ? curReadingBand - pastReading : null;

    let readingStatus: ModuleAnalysis['status'] = 'untested';
    if (!hasReading) {
      readingStatus = 'untested';
    } else if (readingDelta !== null && readingDelta <= -0.5) {
      readingStatus = 'critical_weakness';
    } else if (readingDelta !== null && readingDelta < 0) {
      readingStatus = 'mild_dip';
    } else if (readingDelta !== null && readingDelta <= 0.25) {
      readingStatus = 'on_par';
    } else {
      readingStatus = 'above_average';
    }

    // 3. Writing
    const curWritingBand = currentScores.writing?.overallBand ?? null;
    const hasWriting = curWritingBand !== null && curWritingBand > 0;
    const pastWriting = historicalStats.avgWritingBand;
    const writingDelta = hasWriting && pastWriting !== null ? curWritingBand - pastWriting : null;

    let writingStatus: ModuleAnalysis['status'] = 'untested';
    if (!hasWriting) {
      writingStatus = 'untested';
    } else if (writingDelta !== null && writingDelta <= -0.5) {
      writingStatus = 'critical_weakness';
    } else if (writingDelta !== null && writingDelta < 0) {
      writingStatus = 'mild_dip';
    } else if (writingDelta !== null && writingDelta <= 0.25) {
      writingStatus = 'on_par';
    } else {
      writingStatus = 'above_average';
    }

    // 4. Speaking
    const curSpeakingBand = currentScores.speaking?.overallBand ?? null;
    const hasSpeaking = curSpeakingBand !== null && curSpeakingBand > 0;
    const pastSpeaking = historicalStats.avgSpeakingBand;
    const speakingDelta = hasSpeaking && pastSpeaking !== null ? curSpeakingBand - pastSpeaking : null;

    let speakingStatus: ModuleAnalysis['status'] = 'untested';
    if (!hasSpeaking) {
      speakingStatus = 'untested';
    } else if (speakingDelta !== null && speakingDelta <= -0.5) {
      speakingStatus = 'critical_weakness';
    } else if (speakingDelta !== null && speakingDelta < 0) {
      speakingStatus = 'mild_dip';
    } else if (speakingDelta !== null && speakingDelta <= 0.25) {
      speakingStatus = 'on_par';
    } else {
      speakingStatus = 'above_average';
    }

    const helperStyling = (status: ModuleAnalysis['status']) => {
      switch (status) {
        case 'critical_weakness':
          return {
            label: 'Critical Weakness',
            borderColor: 'border-red-200 bg-red-50/40',
            badgeBg: 'bg-red-100 text-red-700 border-red-200',
            badgeText: 'Significant Drop',
          };
        case 'mild_dip':
          return {
            label: 'Slight Dip',
            borderColor: 'border-amber-200 bg-amber-50/30',
            badgeBg: 'bg-amber-100 text-amber-800 border-amber-200',
            badgeText: 'Below Average',
          };
        case 'on_par':
          return {
            label: 'On Par with Baseline',
            borderColor: 'border-stone-200 bg-stone-50/30',
            badgeBg: 'bg-stone-100 text-stone-700 border-stone-200',
            badgeText: 'Consistent',
          };
        case 'above_average':
          return {
            label: 'Above Average Strength',
            borderColor: 'border-emerald-200 bg-emerald-50/30',
            badgeBg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
            badgeText: 'Outperforming',
          };
        case 'untested':
        default:
          return {
            label: 'Not Tested Yet',
            borderColor: 'border-stone-200 bg-white',
            badgeBg: 'bg-stone-100 text-stone-500 border-stone-200',
            badgeText: 'Pending Test',
          };
      }
    };

    const lStyle = helperStyling(listeningStatus);
    const rStyle = helperStyling(readingStatus);
    const wStyle = helperStyling(writingStatus);
    const spStyle = helperStyling(speakingStatus);

    return [
      {
        id: 'listening',
        title: 'Listening Module',
        icon: <Headphones className="w-4 h-4 text-red-600" />,
        currentBand: curListeningBand,
        currentRaw: currentScores.listening ? `${currentScores.listening.raw} / 40` : undefined,
        pastAverageBand: pastListening,
        pastAverageRaw:
          historicalStats.avgListeningRaw !== null
            ? `${historicalStats.avgListeningRaw.toFixed(1)} / 40`
            : undefined,
        targetBand: targetScores.targetListening,
        delta: listeningDelta,
        attemptsCount: historicalStats.listeningAttemptsCount,
        status: listeningStatus,
        statusLabel: lStyle.label,
        borderColor: lStyle.borderColor,
        badgeBg: lStyle.badgeBg,
        badgeText: lStyle.badgeText,
        diagnosticTitle:
          listeningStatus === 'critical_weakness'
            ? 'Pacing lag and distraction traps detected'
            : listeningStatus === 'mild_dip'
            ? 'Minor precision loss in academic dialogues'
            : hasListening
            ? 'Comprehension consistent with baseline'
            : 'Pending evaluation for current set',
        diagnosticExplanation:
          listeningDelta !== null && listeningDelta < 0
            ? `Your score of Band ${curListeningBand?.toFixed(1)} is ${Math.abs(
                listeningDelta
              ).toFixed(1)} band below your past average (${pastListening?.toFixed(
                1
              )}). This drop typically occurs in Section 3/4 multi-speaker shifts, fast numerical details, or distraction traps where speakers correct themselves.`
            : hasListening
            ? `Current Band ${curListeningBand?.toFixed(1)} meets or exceeds your historical average (${pastListening?.toFixed(
                1
              )}). Solid retention of key details across all 4 listening sections.`
            : `No listening score recorded for ${formattedSetLabel}. Your historical benchmark across ${historicalStats.listeningAttemptsCount} test(s) is Band ${
                pastListening ? pastListening.toFixed(1) : '--'
              }.`,
        actionPlan:
          listeningDelta !== null && listeningDelta < 0
            ? 'Practice Section 3 audio tracks at 1.1x speed. Always read MCQ options ahead of time and underline qualifiers like "mainly", "all", or "prior to".'
            : 'Maintain vigilance on spelling accuracy and plural nouns ("s" endings) to secure Band 8.0+.',
      },
      {
        id: 'reading',
        title: 'Reading Module',
        icon: <BookOpen className="w-4 h-4 text-blue-600" />,
        currentBand: curReadingBand,
        currentRaw: currentScores.reading ? `${currentScores.reading.raw} / 40` : undefined,
        pastAverageBand: pastReading,
        pastAverageRaw:
          historicalStats.avgReadingRaw !== null
            ? `${historicalStats.avgReadingRaw.toFixed(1)} / 40`
            : undefined,
        targetBand: targetScores.targetReading,
        delta: readingDelta,
        attemptsCount: historicalStats.readingAttemptsCount,
        status: readingStatus,
        statusLabel: rStyle.label,
        borderColor: rStyle.borderColor,
        badgeBg: rStyle.badgeBg,
        badgeText: rStyle.badgeText,
        diagnosticTitle:
          readingStatus === 'critical_weakness'
            ? 'Passage 3 time exhaustion & TFNG traps'
            : readingStatus === 'mild_dip'
            ? 'Slight drop in dense academic passage scanning'
            : hasReading
            ? 'Skimming pace & inference alignment intact'
            : 'Pending evaluation for current set',
        diagnosticExplanation:
          readingDelta !== null && readingDelta < 0
            ? `Current score of Band ${curReadingBand?.toFixed(1)} is ${Math.abs(
                readingDelta
              ).toFixed(1)} band lower than your past average (${pastReading?.toFixed(
                1
              )}). Extended time spent on Passage 1/2 likely compressed your review window for the conceptual arguments in Passage 3.`
            : hasReading
            ? `Current Band ${curReadingBand?.toFixed(1)} matches or outperforms your past baseline of Band ${pastReading?.toFixed(
                1
              )}. Strong keyword tracking and semantic matching.`
            : `Reading module pending for this exam set. Historical average across ${historicalStats.readingAttemptsCount} attempt(s) is Band ${
                pastReading ? pastReading.toFixed(1) : '--'
              }.`,
        actionPlan:
          readingDelta !== null && readingDelta < 0
            ? 'Strictly limit Passage 1 to 17 minutes and Passage 2 to 20 minutes, reserving 23 minutes for Passage 3. In True/False/Not Given questions, never assume outside facts.'
            : 'Focus on zeroing in on high-level author perspective and summary completion questions.',
      },
      {
        id: 'writing',
        title: 'Writing Module',
        icon: <PenTool className="w-4 h-4 text-amber-600" />,
        currentBand: curWritingBand,
        currentRaw: currentScores.writing
          ? `T1: B${currentScores.writing.task1Band || '-'} | T2: B${currentScores.writing.task2Band || '-'}`
          : undefined,
        pastAverageBand: pastWriting,
        targetBand: targetScores.targetWriting,
        delta: writingDelta,
        attemptsCount: historicalStats.writingAttemptsCount,
        status: writingStatus,
        statusLabel: wStyle.label,
        borderColor: wStyle.borderColor,
        badgeBg: wStyle.badgeBg,
        badgeText: wStyle.badgeText,
        diagnosticTitle:
          writingStatus === 'critical_weakness'
            ? 'Coherence gap or weak Task 2 thesis development'
            : writingStatus === 'mild_dip'
            ? 'Lexical variety or overview precision shortfall'
            : hasWriting
            ? 'Essay structure aligns with standardized 9-band rubric'
            : 'Pending evaluation for current set',
        diagnosticExplanation:
          writingDelta !== null && writingDelta < 0
            ? `Writing score of Band ${curWritingBand?.toFixed(1)} dropped ${Math.abs(
                writingDelta
              ).toFixed(1)} band below your past average (${pastWriting?.toFixed(
                1
              )}). Band deductions often stem from unclear position in Task 2 or missing general trend summary in Task 1.`
            : hasWriting
            ? `Current Band ${curWritingBand?.toFixed(1)} is consistent with your historical average (${pastWriting?.toFixed(
                1
              )}). Clear paragraphs, coherent transitions, and disciplined word counts.`
            : `Writing tasks not yet submitted for this test set. Your past average across ${historicalStats.writingAttemptsCount} evaluated session(s) is Band ${
                pastWriting ? pastWriting.toFixed(1) : '--'
              }.`,
        actionPlan:
          writingDelta !== null && writingDelta < 0
            ? 'Ensure Task 2 contains a 4-paragraph structure with an unequivocal thesis statement in the introduction and distinct topic sentences per body paragraph.'
            : 'Incorporate academic collocations and inverted conditional structures ("Were governments to intervene...") to reach Band 7.5+.',
      },
      {
        id: 'speaking',
        title: 'Speaking Module',
        icon: <Mic className="w-4 h-4 text-purple-600" />,
        currentBand: curSpeakingBand,
        currentRaw: currentScores.speaking?.overallBand
          ? `Band ${currentScores.speaking.overallBand.toFixed(1)}`
          : undefined,
        pastAverageBand: pastSpeaking,
        targetBand: targetScores.targetSpeaking,
        delta: speakingDelta,
        attemptsCount: historicalStats.speakingAttemptsCount,
        status: speakingStatus,
        statusLabel: spStyle.label,
        borderColor: spStyle.borderColor,
        badgeBg: spStyle.badgeBg,
        badgeText: spStyle.badgeText,
        diagnosticTitle:
          speakingStatus === 'critical_weakness'
            ? 'Fluency hesitation or brief Part 3 elaboration'
            : speakingStatus === 'mild_dip'
            ? 'Filler word clusters or lexical repetition'
            : hasSpeaking
            ? 'Pronunciation, rhythm, and spontaneity steady'
            : 'Pending evaluation for current set',
        diagnosticExplanation:
          speakingDelta !== null && speakingDelta < 0
            ? `Speaking score of Band ${curSpeakingBand?.toFixed(1)} is ${Math.abs(
                speakingDelta
              ).toFixed(1)} band lower than your historical average (${pastSpeaking?.toFixed(
                1
              )}). Likely caused by hesitation in Part 2 cue card or brief answers to Part 3 abstract questions.`
            : hasSpeaking
            ? `Speaking Band ${curSpeakingBand?.toFixed(1)} matches or improves on your past average (${pastSpeaking?.toFixed(
                1
              )}). Fluent discourse with appropriate discourse markers.`
            : `Speaking interview not yet completed for ${formattedSetLabel}. Historical benchmark is Band ${
                pastSpeaking ? pastSpeaking.toFixed(1) : '--'
              }.`,
        actionPlan:
          speakingDelta !== null && speakingDelta < 0
            ? 'During the 1-minute Part 2 preparation, write 4 keyword anchors rather than full sentences. In Part 3, use the PREP method (Point, Reason, Example, Point) to develop responses.'
            : 'Practice framing questions from societal and economic angles ("From a macroeconomic perspective...") to demonstrate lexical range.',
      },
    ];
  }, [currentScores, historicalStats, targetScores, formattedSetLabel]);

  // Overall band delta comparison
  const overallDelta = useMemo(() => {
    if (currentOverallBand > 0 && historicalStats.avgOverall !== null) {
      return currentOverallBand - historicalStats.avgOverall;
    }
    return null;
  }, [currentOverallBand, historicalStats.avgOverall]);

  // Determine the most critical weakness among tested modules
  const primaryWeakness = useMemo(() => {
    const testedWithDelta = moduleAnalyses.filter((m) => m.delta !== null && m.currentBand !== null);
    if (testedWithDelta.length === 0) return null;

    // Sort by delta ascending (lowest negative delta first)
    const sorted = [...testedWithDelta].sort((a, b) => (a.delta ?? 0) - (b.delta ?? 0));
    const worst = sorted[0];

    // If even the worst has delta >= 0, check if any is furthest below target
    if (worst.delta !== null && worst.delta < 0) {
      return worst;
    }

    // Secondary check: furthest below target score
    const sortedByTargetGap = [...testedWithDelta].sort((a, b) => {
      const gapA = a.targetBand - (a.currentBand ?? 0);
      const gapB = b.targetBand - (b.currentBand ?? 0);
      return gapB - gapA;
    });

    return sortedByTargetGap[0].targetBand > (sortedByTargetGap[0].currentBand ?? 0)
      ? sortedByTargetGap[0]
      : null;
  }, [moduleAnalyses]);

  // Filtered module list based on active filter
  const displayedModules = useMemo(() => {
    if (filterMode === 'weaknesses') {
      return moduleAnalyses.filter(
        (m) => m.status === 'critical_weakness' || m.status === 'mild_dip'
      );
    }
    return moduleAnalyses;
  }, [moduleAnalyses, filterMode]);

  const handleSaveAttempt = () => {
    onSaveCurrentAttempt();
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 3000);
  };

  const hasHistory = attempts && attempts.length > 0;
  const weaknessesCount = moduleAnalyses.filter(
    (m) => m.status === 'critical_weakness' || m.status === 'mild_dip'
  ).length;

  return (
    <div
      id="weakness-report-container"
      className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
    >
      {/* Header Banner */}
      <div className="bg-stone-900 text-white p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-48 h-48 bg-red-600/15 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 -mb-10 w-48 h-48 bg-amber-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-red-600/25 text-red-400 border border-red-500/30 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Performance Diagnostics
              </span>
              <span className="text-xs text-stone-400">
                {formattedSetLabel} vs Historical Baseline
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
              Weakness Report
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Automated comparative analysis contrasting your current mock test performance against
              your cumulative average across past attempts to pinpoint skill blindspots.
            </p>
          </div>

          {/* Quick Metrics Badge */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="bg-stone-800/90 border border-stone-700/80 rounded-xl px-4 py-3 text-center min-w-[120px]">
              <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                Past Attempts
              </div>
              <div className="text-2xl font-black text-white mt-0.5">
                {historicalStats.totalAttempts}
              </div>
              <div className="text-[10px] text-stone-400">
                {hasHistory ? 'Benchmark Active' : 'No Baseline Yet'}
              </div>
            </div>

            {hasHistory && historicalStats.avgOverall !== null && (
              <div className="bg-stone-800/90 border border-stone-700/80 rounded-xl px-4 py-3 text-center min-w-[120px]">
                <div className="text-[10px] font-bold text-stone-400 uppercase tracking-wider">
                  Past Avg Band
                </div>
                <div className="text-2xl font-black text-amber-400 mt-0.5">
                  {historicalStats.avgOverall.toFixed(1)}
                </div>
                <div className="text-[10px] text-stone-400">
                  {overallDelta !== null ? (
                    <span
                      className={
                        overallDelta < 0
                          ? 'text-red-400 font-bold'
                          : overallDelta > 0
                          ? 'text-emerald-400 font-bold'
                          : 'text-stone-300'
                      }
                    >
                      {overallDelta < 0
                        ? `▼ ${overallDelta.toFixed(1)} in Set`
                        : overallDelta > 0
                        ? `▲ +${overallDelta.toFixed(1)} in Set`
                        : '±0.0 (On Par)'}
                    </span>
                  ) : (
                    'Current Set Active'
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Body */}
      <div className="p-6 space-y-6">
        {/* If no past attempts exist yet: High-Value Onboarding Banner */}
        {!hasHistory && (
          <div
            id="empty-baseline-alert"
            className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200 text-stone-800 space-y-3"
          >
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-amber-100 text-amber-800 shrink-0">
                <Info className="w-5 h-5" />
              </div>
              <div className="space-y-1 text-xs">
                <h4 className="text-sm font-bold text-stone-900">
                  Initial Baseline Needed for Historical Comparison
                </h4>
                <p className="text-stone-600 leading-relaxed">
                  The Weakness Report continuously calculates the delta between your active exam set
                  and your rolling average across all saved mock tests. Once you have past attempts,
                  it flags negative score drops, section time crunches, and lexical vulnerabilities.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    id="btn-save-current-baseline"
                    onClick={handleSaveAttempt}
                    disabled={currentOverallBand === 0}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 transition-colors cursor-pointer disabled:opacity-40"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{justSaved ? 'Saved as Baseline!' : 'Save Current Set as Baseline'}</span>
                  </button>

                  {onLoadSampleAttempts && (
                    <button
                      id="btn-load-sample-attempts"
                      onClick={onLoadSampleAttempts}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                      title="Instantly generate 3 realistic historical test records to see the Weakness Report in action"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Load 3 Sample Past Attempts to Test Report</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Executive Weakness Callout (when historical baseline exists) */}
        {hasHistory && (
          <div className="space-y-3">
            {/* Primary Weakness Insight Card */}
            {primaryWeakness && primaryWeakness.delta !== null && primaryWeakness.delta < 0 ? (
              <div
                id="primary-weakness-alert"
                className="p-4 rounded-xl border border-red-200 bg-red-50/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-red-100 text-red-700 shrink-0">
                    <TrendingDown className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wide text-red-800">
                        Primary Vulnerability Identified
                      </span>
                      <span className="px-2 py-0.2 rounded-full text-[10px] font-black bg-red-200 text-red-900">
                        {primaryWeakness.delta.toFixed(1)} Band Drop
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-stone-900 mt-0.5">
                      {primaryWeakness.title}: {primaryWeakness.diagnosticTitle}
                    </h3>
                    <p className="text-xs text-stone-600 mt-0.5">
                      Your current score of{' '}
                      <span className="font-bold text-stone-900">
                        Band {primaryWeakness.currentBand?.toFixed(1)}
                      </span>{' '}
                      is below your historical average of{' '}
                      <span className="font-bold text-stone-900">
                        Band {primaryWeakness.pastAverageBand?.toFixed(1)}
                      </span>
                      . Focus remedial practice here first.
                    </p>
                  </div>
                </div>

                <button
                  id={`btn-remediate-${primaryWeakness.id}`}
                  onClick={() => onNavigateModule(primaryWeakness.id)}
                  className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  <span>Practice {primaryWeakness.title.replace(' Module', '')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : primaryWeakness && primaryWeakness.currentBand !== null ? (
              <div
                id="no-critical-drop-alert"
                className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/60 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                      Strong Resilience Across All Completed Modules
                    </span>
                    <p className="text-xs text-stone-700 mt-0.5">
                      All tested modules in {formattedSetLabel} are performing on par with or above
                      your historical averages. Next priority: bridge remaining gaps towards target
                      Band {targetScores.targetOverall.toFixed(1)}.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Filter and View Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-700 flex items-center gap-1">
                  <Filter className="w-3.5 h-3.5 text-stone-500" />
                  View:
                </span>
                <div className="flex items-center p-1 bg-stone-100 rounded-lg border border-stone-200">
                  <button
                    id="filter-view-all"
                    onClick={() => setFilterMode('all')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      filterMode === 'all'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    All 4 Modules
                  </button>
                  <button
                    id="filter-view-weaknesses"
                    onClick={() => setFilterMode('weaknesses')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                      filterMode === 'weaknesses'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <span>Weaknesses Only</span>
                    {weaknessesCount > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-red-600 text-white">
                        {weaknessesCount}
                      </span>
                    )}
                  </button>
                  <button
                    id="filter-view-comparison"
                    onClick={() => setFilterMode('comparison')}
                    className={`px-3 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                      filterMode === 'comparison'
                        ? 'bg-white text-stone-900 shadow-xs'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    Benchmark Grid
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span className="hidden sm:inline">Baseline calculated from</span>
                <span className="font-semibold text-stone-700">
                  {historicalStats.totalAttempts} past attempt(s)
                </span>
                {onLoadSampleAttempts && (
                  <button
                    onClick={onLoadSampleAttempts}
                    className="text-[11px] text-stone-500 hover:text-stone-900 underline ml-1 cursor-pointer"
                    title="Add additional sample benchmark attempts"
                  >
                    + Add Samples
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 1. Comparison Matrix Grid View (when 'comparison' mode selected) */}
        {filterMode === 'comparison' && (
          <div
            id="benchmark-matrix-table"
            className="overflow-x-auto border border-stone-200 rounded-xl"
          >
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-100/80 border-b border-stone-200 text-stone-700 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Component</th>
                  <th className="py-3 px-3">Current {formattedShortSetLabel}</th>
                  <th className="py-3 px-3">Past Attempts Avg</th>
                  <th className="py-3 px-3">Performance Delta</th>
                  <th className="py-3 px-3">Target Band</th>
                  <th className="py-3 px-4 text-right">Diagnosis & Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {/* Overall Row */}
                <tr className="bg-stone-50/70 font-semibold">
                  <td className="py-3 px-4 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-stone-700" />
                    <span>Overall Band</span>
                  </td>
                  <td className="py-3 px-3 font-bold text-stone-900">
                    {currentOverallBand > 0 ? `Band ${currentOverallBand.toFixed(1)}` : '-- (Pending)'}
                  </td>
                  <td className="py-3 px-3 text-stone-700">
                    {historicalStats.avgOverall !== null
                      ? `Band ${historicalStats.avgOverall.toFixed(1)}`
                      : 'No History'}
                  </td>
                  <td className="py-3 px-3">
                    {overallDelta !== null ? (
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[11px] ${
                          overallDelta < 0
                            ? 'bg-red-100 text-red-700'
                            : overallDelta > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-100 text-stone-700'
                        }`}
                      >
                        {overallDelta > 0 ? `+${overallDelta.toFixed(1)}` : overallDelta.toFixed(1)}
                      </span>
                    ) : (
                      <span className="text-stone-400">--</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-stone-600 font-bold">
                    Band {targetScores.targetOverall.toFixed(1)}
                  </td>
                  <td className="py-3 px-4 text-right text-[11px] text-stone-500">
                    {overallDelta !== null && overallDelta < 0
                      ? 'Net drop in this set'
                      : overallDelta !== null && overallDelta > 0
                      ? 'Upward trend'
                      : 'Baseline pace'}
                  </td>
                </tr>

                {/* 4 Module Rows */}
                {moduleAnalyses.map((m) => (
                  <tr key={m.id} className="hover:bg-stone-50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        {m.icon}
                        <span className="font-bold text-stone-800">{m.title.replace(' Module', '')}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-bold text-stone-900">
                      {m.currentBand !== null ? `Band ${m.currentBand.toFixed(1)}` : '--'}
                      {m.currentRaw && <span className="text-[10px] text-stone-400 block font-normal">{m.currentRaw}</span>}
                    </td>
                    <td className="py-3 px-3 text-stone-700">
                      {m.pastAverageBand !== null ? `Band ${m.pastAverageBand.toFixed(1)}` : '--'}
                      {m.pastAverageRaw && (
                        <span className="text-[10px] text-stone-400 block">Avg raw: {m.pastAverageRaw}</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {m.delta !== null ? (
                        <span
                          className={`px-2 py-0.5 rounded-md font-bold text-[11px] inline-flex items-center gap-1 ${
                            m.delta < 0
                              ? 'bg-red-100 text-red-700'
                              : m.delta > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {m.delta < 0 ? (
                            <TrendingDown className="w-3 h-3" />
                          ) : m.delta > 0 ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : null}
                          <span>{m.delta > 0 ? `+${m.delta.toFixed(1)}` : m.delta.toFixed(1)}</span>
                        </span>
                      ) : (
                        <span className="text-stone-400 text-[11px]">Not Tested</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-stone-600">Band {m.targetBand.toFixed(1)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onNavigateModule(m.id)}
                        className="text-xs text-red-600 hover:text-red-700 font-bold underline cursor-pointer"
                      >
                        {m.currentBand !== null ? 'Review Section' : 'Take Test'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 2. Standard / Weaknesses Cards View */}
        {filterMode !== 'comparison' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {displayedModules.length === 0 ? (
              <div className="col-span-2 p-8 text-center text-stone-500 bg-stone-50 rounded-2xl border border-stone-200 space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-stone-900 text-sm">No Module Weaknesses Detected</h4>
                <p className="text-xs text-stone-600 max-w-md mx-auto">
                  None of your completed modules in {formattedSetLabel} dropped below your past
                  historical average. Switch back to "All 4 Modules" to inspect all components.
                </p>
                <button
                  onClick={() => setFilterMode('all')}
                  className="mt-2 text-xs font-bold text-red-600 underline cursor-pointer"
                >
                  View All Modules
                </button>
              </div>
            ) : (
              displayedModules.map((mod) => {
                const hasCurrentScore = mod.currentBand !== null && mod.currentBand > 0;
                const hasPastAvg = mod.pastAverageBand !== null;

                return (
                  <div
                    key={mod.id}
                    id={`weakness-card-${mod.id}`}
                    className={`rounded-2xl p-5 border transition-all flex flex-col justify-between space-y-4 ${mod.borderColor}`}
                  >
                    <div className="space-y-3">
                      {/* Top Bar: Title & Status Badge */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <div className="p-2 rounded-xl bg-white border border-stone-200 shadow-2xs">
                            {mod.icon}
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-stone-900">{mod.title}</h3>
                            <span className="text-[11px] text-stone-500">
                              Target Band {mod.targetBand.toFixed(1)}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${mod.badgeBg}`}
                        >
                          {mod.badgeText}
                        </span>
                      </div>

                      {/* Scores Comparative Metric Bar */}
                      <div className="bg-white/90 rounded-xl p-3 border border-stone-200/80 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <div>
                            <span className="text-stone-400 text-[10px] uppercase font-semibold block">
                              Current {formattedShortSetLabel}
                            </span>
                            <span className="text-lg font-black text-stone-900">
                              {hasCurrentScore ? `Band ${mod.currentBand!.toFixed(1)}` : '--'}
                            </span>
                            {mod.currentRaw && (
                              <span className="text-[10px] text-stone-500 block">{mod.currentRaw}</span>
                            )}
                          </div>

                          <div className="text-center">
                            <span className="text-stone-400 text-[10px] uppercase font-semibold block">
                              Delta vs Past
                            </span>
                            {mod.delta !== null ? (
                              <div
                                className={`text-base font-black flex items-center justify-center gap-0.5 ${
                                  mod.delta < 0
                                    ? 'text-red-600'
                                    : mod.delta > 0
                                    ? 'text-emerald-600'
                                    : 'text-stone-700'
                                }`}
                              >
                                {mod.delta < 0 ? (
                                  <TrendingDown className="w-3.5 h-3.5" />
                                ) : mod.delta > 0 ? (
                                  <TrendingUp className="w-3.5 h-3.5" />
                                ) : null}
                                <span>
                                  {mod.delta > 0 ? `+${mod.delta.toFixed(1)}` : mod.delta.toFixed(1)}
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-stone-400">N/A</span>
                            )}
                          </div>

                          <div className="text-right">
                            <span className="text-stone-400 text-[10px] uppercase font-semibold block">
                              Past Avg ({mod.attemptsCount} test{mod.attemptsCount === 1 ? '' : 's'})
                            </span>
                            <span className="text-lg font-black text-stone-700">
                              {hasPastAvg ? `Band ${mod.pastAverageBand!.toFixed(1)}` : '--'}
                            </span>
                            {mod.pastAverageRaw && (
                              <span className="text-[10px] text-stone-500 block">
                                Avg {mod.pastAverageRaw}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Dual Bar Graphic: Current vs Past vs Target */}
                        {hasCurrentScore && hasPastAvg && (
                          <div className="space-y-1 pt-1">
                            <div className="flex justify-between text-[10px] text-stone-500 font-medium">
                              <span>0.0</span>
                              <span className="text-stone-400">
                                Current {mod.currentBand!.toFixed(1)} / Past {mod.pastAverageBand!.toFixed(1)}
                              </span>
                              <span>9.0</span>
                            </div>
                            <div className="relative w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                              {/* Past average marker shadow bar */}
                              <div
                                className="absolute top-0 bottom-0 bg-stone-300 rounded-full"
                                style={{
                                  width: `${Math.min(100, (mod.pastAverageBand! / 9) * 100)}%`,
                                }}
                                title={`Past Average: Band ${mod.pastAverageBand!.toFixed(1)}`}
                              />
                              {/* Current score bar */}
                              <div
                                className={`absolute top-0 bottom-0 rounded-full transition-all duration-500 ${
                                  mod.delta !== null && mod.delta < 0
                                    ? 'bg-red-500'
                                    : 'bg-emerald-500'
                                }`}
                                style={{
                                  width: `${Math.min(100, (mod.currentBand! / 9) * 100)}%`,
                                }}
                                title={`Current Score: Band ${mod.currentBand!.toFixed(1)}`}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Diagnostic Finding */}
                      <div className="space-y-1 text-xs">
                        <div className="font-bold text-stone-900 flex items-center gap-1.5">
                          {mod.delta !== null && mod.delta < 0 ? (
                            <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                          ) : (
                            <CheckCircle2 className="w-3.5 h-3.5 text-stone-500" />
                          )}
                          <span>{mod.diagnosticTitle}</span>
                        </div>
                        <p className="text-stone-600 leading-relaxed text-[11px]">
                          {mod.diagnosticExplanation}
                        </p>
                      </div>

                      {/* Remediation Action */}
                      <div className="p-3 rounded-xl bg-white border border-stone-200/90 text-xs space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                          Remedial Recommendation
                        </span>
                        <p className="text-stone-700 leading-relaxed text-[11px]">
                          {mod.actionPlan}
                        </p>
                      </div>
                    </div>

                    {/* Action Button */}
                    <button
                      onClick={() => onNavigateModule(mod.id)}
                      className="w-full py-2 px-3 rounded-xl bg-white hover:bg-stone-50 border border-stone-300 text-xs font-bold text-stone-800 flex items-center justify-center gap-1 cursor-pointer transition-colors shadow-2xs"
                    >
                      <span>
                        {hasCurrentScore
                          ? `Review ${mod.title.replace(' Module', '')} Questions`
                          : `Start ${mod.title.replace(' Module', '')} Test`}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* Footer Guidance */}
        <div className="border-t border-stone-100 pt-4 flex flex-col sm:flex-row items-center justify-between text-xs text-stone-500 gap-2">
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-stone-400" />
            <span>
              Comparing against standardized 9-band rubric benchmarks across all saved practice logs.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigateModule('history')}
              className="text-stone-700 hover:text-stone-900 font-bold underline cursor-pointer"
            >
              View Full Attempt History Log
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
