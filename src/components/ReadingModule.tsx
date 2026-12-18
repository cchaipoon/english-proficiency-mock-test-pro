import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Highlighter,
  Type,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  ListOrdered,
  Eye,
  Sparkles,
  RotateCcw,
  Clock,
  Play,
  Pause,
  AlertTriangle,
  Info,
  BookmarkPlus,
  StickyNote,
  Eraser,
} from 'lucide-react';
import { mockReadingPassages } from '../data/mockData';
import { ReadingPassage } from '../types';
import { calculateReadingBandScore, checkAnswerCorrectness } from '../utils/ieltsScoring';
import { isGeneralTrainingSetId, formatExamSetBadge } from '../config/examCatalogConfig';

interface ReadingModuleProps {
  onUpdateScore: (band: number, raw: number) => void;
  passages?: ReadingPassage[];
  track?: 'Academic' | 'General Training';
  examSetId?: number;
  examSetTitle?: string;
  onOpenExamSelector?: () => void;
  savedAnswers?: Record<number, string>;
  onSaveAnswers?: (answers: Record<number, string>) => void;
  onResetSection?: () => void;
  onOpenResetModal?: () => void;
  onSaveVocabCard?: (input: {
    term: string;
    source: 'listening' | 'reading' | 'writing' | 'speaking' | 'manual';
    promptContext?: string;
    correctionOrUpgrade?: string;
    explanation?: string;
    examSetId?: number;
  }) => void;
}

export const ReadingModule: React.FC<ReadingModuleProps> = ({
  onUpdateScore,
  passages,
  track,
  examSetId = 1,
  examSetTitle,
  onOpenExamSelector,
  savedAnswers = {},
  onSaveAnswers,
  onResetSection,
  onOpenResetModal,
  onSaveVocabCard,
}) => {
  const activePassages = passages || mockReadingPassages;
  const [currentPassageIndex, setCurrentPassageIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>(savedAnswers);
  const [committedAnswers, setCommittedAnswers] = useState<Record<number, boolean>>({});
  const [isTestSubmitted, setIsTestSubmitted] = useState<boolean>(false);
  const [fontSize, setFontSize] = useState<'normal' | 'large' | 'xlarge'>('normal');
  const [activeHighlightColor, setActiveHighlightColor] = useState<'yellow' | 'green' | null>(null);
  const [instantFeedbackMode, setInstantFeedbackMode] = useState<boolean>(true);
  const [showQuestionPalette, setShowQuestionPalette] = useState<boolean>(false);
  const [savedCardIds, setSavedCardIds] = useState<Record<number, boolean>>({});
  const [showScratchpad, setShowScratchpad] = useState<boolean>(false);
  const [highlightPhrases, setHighlightPhrases] = useState<Array<{ text: string; color: 'yellow' | 'green' }>>(() => {
    try {
      const raw = localStorage.getItem(`engmock_highlights_${examSetId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [scratchpadNote, setScratchpadNote] = useState<string>(() => {
    try {
      return localStorage.getItem(`engmock_scratchpad_${examSetId}`) || '';
    } catch {
      return '';
    }
  });

  // Per-Passage Timer State
  const [passageTimes, setPassageTimes] = useState<Record<number, number>>({ 0: 0, 1: 0, 2: 0 });
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);
  const [pacingStrategy, setPacingStrategy] = useState<'equal' | 'progressive'>('equal');
  const [timerDisplayMode, setTimerDisplayMode] = useState<'countdown' | 'elapsed'>('countdown');
  const [showPacingGuide, setShowPacingGuide] = useState<boolean>(false);

  // Synchronize when examSetId changes
  const prevExamSetIdRef = useRef<number>(examSetId);
  useEffect(() => {
    if (prevExamSetIdRef.current !== examSetId) {
      prevExamSetIdRef.current = examSetId;
      setUserAnswers(savedAnswers || {});
      setCommittedAnswers({});
      setIsTestSubmitted(false);
      setCurrentPassageIndex(0);
      setPassageTimes({ 0: 0, 1: 0, 2: 0 });
      setIsTimerRunning(false);
      try {
        const rawH = localStorage.getItem(`engmock_highlights_${examSetId}`);
        setHighlightPhrases(rawH ? JSON.parse(rawH) : []);
        setScratchpadNote(localStorage.getItem(`engmock_scratchpad_${examSetId}`) || '');
      } catch {
        setHighlightPhrases([]);
        setScratchpadNote('');
      }
    }
  }, [examSetId, savedAnswers]);

  // Per-Passage Timer Tick
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && !isTestSubmitted) {
      interval = setInterval(() => {
        setPassageTimes((prev) => ({
          ...prev,
          [currentPassageIndex]: (prev[currentPassageIndex] || 0) + 1,
        }));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, currentPassageIndex, isTestSubmitted]);

  // Auto-pause timer when test is submitted
  useEffect(() => {
    if (isTestSubmitted) {
      setIsTimerRunning(false);
    }
  }, [isTestSubmitted]);

  const passageContainerRef = useRef<HTMLDivElement>(null);
  const currentPassage = activePassages[currentPassageIndex] || activePassages[0];

  const isGT = isGeneralTrainingSetId(examSetId, track);
  const formattedSetBadge = formatExamSetBadge(examSetId, track);
  const unitLabel = isGT ? 'Section' : 'Passage';
  const unitShort = isGT ? 'S' : 'P';
  const cleanPassageTitle = currentPassage.title.replace(/^(Section|Passage)\s+\d+\s*:\s*/i, '');
  const computedWordCount = currentPassage.paragraphs
    .map((p) => p.text)
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const displayWordCount = computedWordCount > 0 ? computedWordCount : currentPassage.wordCount;

  // Calculate score across all passages (40 questions)
  const allQuestions = activePassages.flatMap((p) => p.questions);
  const totalQuestions = allQuestions.length;
  const correctCount = allQuestions.filter((q) =>
    checkAnswerCorrectness(userAnswers[q.id], q.correctAnswer)
  ).length;
  const currentBand = calculateReadingBandScore(
    correctCount,
    isGT ? 'General Training' : 'Academic'
  );

  const hasAnyAnswer = Object.keys(userAnswers).some((k) => (userAnswers[Number(k)] || '').trim().length > 0);

  useEffect(() => {
    // Only update score if there are answered questions or test is submitted
    if (hasAnyAnswer || isTestSubmitted) {
      onUpdateScore(currentBand, correctCount);
    }
  }, [correctCount, currentBand, onUpdateScore, hasAnyAnswer, isTestSubmitted]);

  const handleHighlightSelection = (color: 'yellow' | 'green') => {
    const sel = typeof window !== 'undefined' ? window.getSelection()?.toString().trim() : '';
    if (!sel || sel.length < 2) {
      setActiveHighlightColor((prev) => (prev === color ? null : color));
      return;
    }
    const snippet = sel.slice(0, 120);
    setHighlightPhrases((prev) => {
      if (prev.some((p) => p.text.toLowerCase() === snippet.toLowerCase())) return prev;
      const next = [...prev, { text: snippet, color }].slice(-30);
      try {
        localStorage.setItem(`engmock_highlights_${examSetId}`, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
    try {
      window.getSelection()?.removeAllRanges();
    } catch {
      // ignore
    }
  };

  const handleClearHighlights = () => {
    setHighlightPhrases([]);
    setActiveHighlightColor(null);
    try {
      localStorage.removeItem(`engmock_highlights_${examSetId}`);
    } catch {
      // ignore
    }
  };

  const handleScratchpadChange = (val: string) => {
    const capped = val.slice(0, 4000);
    setScratchpadNote(capped);
    try {
      localStorage.setItem(`engmock_scratchpad_${examSetId}`, capped);
    } catch {
      // ignore
    }
  };

  const renderHighlightedText = (text: string) => {
    if (highlightPhrases.length === 0) return text;
    let parts: Array<{ text: string; color?: 'yellow' | 'green' }> = [{ text }];
    for (const h of highlightPhrases) {
      const nextParts: Array<{ text: string; color?: 'yellow' | 'green' }> = [];
      const needle = h.text.toLowerCase();
      for (const part of parts) {
        if (part.color) {
          nextParts.push(part);
          continue;
        }
        const lower = part.text.toLowerCase();
        let idx = 0;
        let matchIdx = lower.indexOf(needle, idx);
        if (matchIdx === -1) {
          nextParts.push(part);
          continue;
        }
        while (matchIdx !== -1) {
          if (matchIdx > idx) {
            nextParts.push({ text: part.text.slice(idx, matchIdx) });
          }
          nextParts.push({ text: part.text.slice(matchIdx, matchIdx + h.text.length), color: h.color });
          idx = matchIdx + h.text.length;
          matchIdx = lower.indexOf(needle, idx);
        }
        if (idx < part.text.length) {
          nextParts.push({ text: part.text.slice(idx) });
        }
      }
      parts = nextParts;
    }
    return parts.map((part, i) =>
      part.color ? (
        <mark
          key={i}
          className={
            part.color === 'yellow'
              ? 'bg-amber-200/90 text-stone-900 rounded px-0.5'
              : 'bg-emerald-200/90 text-stone-900 rounded px-0.5'
          }
        >
          {part.text}
        </mark>
      ) : (
        <React.Fragment key={i}>{part.text}</React.Fragment>
      )
    );
  };

  // Granular Reset for this Reading section
  const handleResetSection = () => {
    if (onOpenResetModal) {
      onOpenResetModal();
      return;
    }
    setUserAnswers({});
    setCommittedAnswers({});
    setIsTestSubmitted(false);
    setCurrentPassageIndex(0);
    setPassageTimes({ 0: 0, 1: 0, 2: 0 });
    setIsTimerRunning(false);
    if (onResetSection) {
      onResetSection();
    }
  };

  // Target and formatting calculations
  const getPassageTargetSeconds = (pIdx: number, strategy: 'equal' | 'progressive') => {
    if (strategy === 'progressive') {
      if (pIdx === 0) return 18 * 60; // 18m
      if (pIdx === 1) return 20 * 60; // 20m
      return 22 * 60; // 22m
    }
    return 20 * 60; // 20m standard
  };

  const formatTimer = (totalSeconds: number) => {
    const isNeg = totalSeconds < 0;
    const abs = Math.abs(totalSeconds);
    const m = Math.floor(abs / 60);
    const s = abs % 60;
    const formatted = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return isNeg ? `-${formatted}` : formatted;
  };

  const currentPassageElapsed = passageTimes[currentPassageIndex] || 0;
  const currentPassageTarget = getPassageTargetSeconds(currentPassageIndex, pacingStrategy);
  const currentPassageRemaining = currentPassageTarget - currentPassageElapsed;
  const currentPassagePercent = Math.min(100, Math.round((currentPassageElapsed / currentPassageTarget) * 100));
  const isOvertime = currentPassageRemaining < 0;
  const isFiveMinWarning = !isOvertime && currentPassageRemaining <= 300;

  const totalReadingElapsed =
    (passageTimes[0] || 0) + (passageTimes[1] || 0) + (passageTimes[2] || 0);
  const totalReadingTarget = 60 * 60; // 60 mins
  const totalReadingRemaining = Math.max(0, totalReadingTarget - totalReadingElapsed);

  const handleAnswer = (questionId: number, val: string, commitImmediately = true) => {
    const updated = {
      ...userAnswers,
      [questionId]: val,
    };
    setUserAnswers(updated);
    if (onSaveAnswers) {
      onSaveAnswers(updated);
    }
    if (commitImmediately) {
      setCommittedAnswers((prev) => ({
        ...prev,
        [questionId]: true,
      }));
    } else {
      setCommittedAnswers((prev) => ({
        ...prev,
        [questionId]: false,
      }));
    }
  };

  const handleCommitAnswer = (questionId: number) => {
    if (userAnswers[questionId]?.trim()) {
      setCommittedAnswers((prev) => ({
        ...prev,
        [questionId]: true,
      }));
    }
  };

  const scrollToParagraph = (paraId: string) => {
    const el = document.getElementById(`para_${currentPassage.id}_${paraId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('bg-amber-100/70');
      setTimeout(() => {
        el.classList.remove('bg-amber-100/70');
      }, 1800);
    }
  };

  const getFontSizeClass = () => {
    if (fontSize === 'large') return 'text-base leading-relaxed';
    if (fontSize === 'xlarge') return 'text-lg leading-loose';
    return 'text-sm leading-relaxed';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Module Top Bar */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 text-xs font-bold rounded ${
                isGT ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-700'
              }`}
            >
              {isGT ? 'General Training Reading Practice' : 'Academic Reading Practice'}
            </span>
            {onOpenExamSelector && (
              <button
                type="button"
                onClick={onOpenExamSelector}
                className="flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold rounded-md bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer shadow-xs"
                title="Change Exam Set"
              >
                <span>{formattedSetBadge}</span>
                <span className="text-stone-400 font-normal">▾ Switch Test</span>
              </button>
            )}
            <span className="text-xs text-stone-500">
              {isGT ? '3 Sections (Social • Workplace • General)' : '3 Academic Passages'} • 40 Questions • 60 mins
            </span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 mt-1">
            {`${unitLabel} ${currentPassage.id}: ${cleanPassageTitle}`}
          </h1>
          <p className="text-sm text-stone-600 mt-0.5">
            {currentPassage.subtitle} • {displayWordCount} words
          </p>
        </div>

        {/* Real-time Band Score Card */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 bg-stone-50 p-3 rounded-xl border border-stone-200 w-full md:w-auto">
          <div className="text-center min-w-[64px]">
            <div className="text-[11px] sm:text-xs text-stone-500 font-medium">Reading Band</div>
            <div className="text-xl sm:text-2xl font-black text-blue-600 tabular-nums">
              {hasAnyAnswer || isTestSubmitted ? currentBand.toFixed(1) : '--'}
            </div>
          </div>
          <div className="h-8 w-px bg-stone-200 hidden sm:block" />
          <div className="text-center min-w-[56px]">
            <div className="text-[11px] sm:text-xs text-stone-500 font-medium">Correct</div>
            <div className="text-base sm:text-lg font-bold text-stone-900 tabular-nums">
              {correctCount} / {totalQuestions}
            </div>
          </div>
          <div className="h-8 w-px bg-stone-200 hidden sm:block" />
          <button
            type="button"
            onClick={() => setInstantFeedbackMode(!instantFeedbackMode)}
            className={`text-xs px-2.5 py-1.5 rounded-lg border font-medium transition-colors cursor-pointer ${
              instantFeedbackMode
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-stone-900 text-white border-stone-900'
            }`}
            title="Real Exam Mode hides paragraph hints and instant answer checking until submission"
          >
            {instantFeedbackMode ? 'Instant Check ON' : 'Real Exam Mode'}
          </button>
          <button
            type="button"
            onClick={handleResetSection}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-red-700 hover:bg-red-50 hover:border-red-300 font-medium transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            title="Reset answers and band score specifically for Reading section in Exam Set"
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-400 hover:text-red-600" />
            <span>Reset Section</span>
          </button>
          <button
            type="button"
            onClick={() => setIsTestSubmitted(!isTestSubmitted)}
            className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
              isTestSubmitted
                ? 'bg-stone-900 text-white hover:bg-stone-800'
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-xs'
            }`}
            title={isTestSubmitted ? 'Return to test practice mode' : 'Submit reading test and review all accepted answers'}
          >
            {isTestSubmitted ? 'Resume Test' : 'Submit & Review'}
          </button>
        </div>
      </div>

      {/* Per-Passage Time Management Bar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Active Passage Clock & Controls */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                  isOvertime
                    ? 'bg-red-100 text-red-700'
                    : isFiveMinWarning
                    ? 'bg-amber-100 text-amber-700'
                    : isTimerRunning
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                <Clock className="w-5 h-5" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    {unitLabel} {currentPassage.id} Timer
                  </span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                      isOvertime
                        ? 'bg-red-100 text-red-800'
                        : isFiveMinWarning
                        ? 'bg-amber-100 text-amber-800'
                        : isTimerRunning
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {isOvertime
                      ? 'Over Budget'
                      : isFiveMinWarning
                      ? '5m Warning'
                      : isTimerRunning
                      ? 'Timing Active'
                      : 'Paused'}
                  </span>
                </div>

                <div className="flex items-baseline gap-2 mt-0.5">
                  <span
                    className={`font-mono text-2xl sm:text-3xl font-black tracking-tight ${
                      isOvertime
                        ? 'text-red-600'
                        : isFiveMinWarning
                        ? 'text-amber-600'
                        : 'text-stone-900'
                    }`}
                  >
                    {timerDisplayMode === 'countdown'
                      ? isOvertime
                        ? `+${formatTimer(Math.abs(currentPassageRemaining))}`
                        : formatTimer(currentPassageRemaining)
                      : formatTimer(currentPassageElapsed)}
                  </span>
                  <span className="text-xs text-stone-500">
                    {timerDisplayMode === 'countdown'
                      ? isOvertime
                        ? 'past target'
                        : `left of ${Math.round(currentPassageTarget / 60)}m`
                      : `/ ${formatTimer(currentPassageTarget)} target`}
                  </span>
                </div>
              </div>
            </div>

            {/* Play/Pause & Reset buttons */}
            <div className="flex items-center gap-2 pl-1">
              <button
                type="button"
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs ${
                  isTimerRunning
                    ? 'bg-amber-500 hover:bg-amber-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
                title={
                  isTimerRunning
                    ? `Pause timer for current ${unitLabel.toLowerCase()}`
                    : `Start timing current ${unitLabel.toLowerCase()}`
                }
              >
                {isTimerRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start Timer</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPassageTimes((prev) => ({ ...prev, [currentPassageIndex]: 0 }));
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-600 text-xs font-semibold transition-colors cursor-pointer"
                title={`Reset timer specifically for this ${unitLabel.toLowerCase()}`}
              >
                <RotateCcw className="w-3 h-3 text-stone-400" />
                <span>Reset {unitLabel}</span>
              </button>
            </div>
          </div>

          {/* Center / Right: 3-Passage Distribution Badges & Total Clock */}
          <div className="flex flex-wrap items-center gap-3 self-stretch lg:self-auto justify-between lg:justify-end">
            {/* Per-Passage Split Pills */}
            <div className="flex items-center gap-1.5 bg-stone-100/80 p-1 rounded-xl text-xs">
              {[0, 1, 2].map((idx) => {
                const pTime = passageTimes[idx] || 0;
                const pTarget = getPassageTargetSeconds(idx, pacingStrategy);
                const pOver = pTime > pTarget;
                const isActive = idx === currentPassageIndex;

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentPassageIndex(idx)}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[11px] transition-all cursor-pointer flex items-center gap-1.5 ${
                      isActive
                        ? 'bg-white text-stone-900 shadow-xs font-bold'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                    title={`${unitLabel} ${idx + 1}: ${formatTimer(pTime)} spent (Target: ${Math.round(pTarget / 60)}m)`}
                  >
                    <span className="font-sans font-semibold">{unitShort}{idx + 1}:</span>
                    <span
                      className={
                        pOver
                          ? 'text-red-600 font-bold'
                          : pTime > 0
                          ? 'text-stone-800'
                          : 'text-stone-400'
                      }
                    >
                      {formatTimer(pTime)}
                    </span>
                    {isActive && isTimerRunning && (
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Total Exam Time */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
              <span className="text-stone-500 font-medium">Total:</span>
              <span className="font-mono font-bold text-stone-900">
                {formatTimer(totalReadingElapsed)} / 60:00
              </span>
            </div>

            {/* Pacing Mode & Strategy Selector */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setTimerDisplayMode(timerDisplayMode === 'countdown' ? 'elapsed' : 'countdown')
                }
                className="px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
                title="Switch between Countdown (remaining time) and Elapsed (stopwatch)"
              >
                {timerDisplayMode === 'countdown' ? 'Countdown' : 'Elapsed'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setPacingStrategy(pacingStrategy === 'equal' ? 'progressive' : 'equal')
                }
                className="px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-stone-50 text-stone-700 text-xs font-semibold transition-colors cursor-pointer"
                title="Pacing target split: Equal 20/20/20m vs Progressive 18/20/22m"
              >
                {pacingStrategy === 'equal' ? `20m / ${unitLabel}` : '18 / 20 / 22m'}
              </button>

              <button
                type="button"
                onClick={() => setShowPacingGuide(!showPacingGuide)}
                className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                  showPacingGuide
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-stone-200 text-stone-600 hover:text-stone-900'
                }`}
                title="Reading Time Management Guide & Strategies"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Progress Bar for Current Passage Time Allocation */}
        <div className="w-full bg-stone-100 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isOvertime
                ? 'bg-red-500'
                : isFiveMinWarning
                ? 'bg-amber-500'
                : 'bg-blue-600'
            }`}
            style={{ width: `${Math.min(100, currentPassagePercent)}%` }}
          />
        </div>

        {/* Pacing Alert Banner (when overtime) */}
        {isOvertime && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs animate-fadeIn">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span className="font-semibold">
              Time budget exceeded for {unitLabel} {currentPassage.id} by{' '}
              {formatTimer(Math.abs(currentPassageRemaining))}.
            </span>
            <span className="text-red-700 hidden sm:inline">
              Consider moving to the next {unitLabel.toLowerCase()} now to protect your remaining questions.
            </span>
          </div>
        )}

        {/* Reading Time Management Educational Drawer */}
        {showPacingGuide && (
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 text-xs space-y-2.5 text-blue-950 animate-fadeIn">
            <div className="flex items-center justify-between font-bold text-blue-900 text-sm">
              <span className="flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-blue-700" />
                {isGT
                  ? 'General Training Reading Time Management Strategy'
                  : 'Academic Reading Time Management Strategy'}
              </span>
              <button
                type="button"
                onClick={() => setShowPacingGuide(false)}
                className="text-blue-700 hover:text-blue-950 text-xs font-bold cursor-pointer"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
                <div className="font-bold text-blue-900">
                  {isGT ? 'Section 1 (Aim: 15–18 min)' : 'Passage 1 (Aim: 17–18 min)'}
                </div>
                <div className="text-stone-600 text-[11px]">
                  {isGT
                    ? 'Everyday social notices, schedules, and service guides. Scan quickly for dates, fees, and conditions to bank extra time for Section 3.'
                    : 'Factual, descriptive text with straightforward vocabulary. Completing this under 18 minutes secures a 2–3 minute buffer for Passage 3.'}
                </div>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
                <div className="font-bold text-blue-900">
                  {isGT ? 'Section 2 (Aim: 20 min)' : 'Passage 2 (Aim: 20 min)'}
                </div>
                <div className="text-stone-600 text-[11px]">
                  {isGT
                    ? 'Workplace handbooks, HR policies, and operational procedures. Match policy rules and exact wording carefully without over-inferring.'
                    : 'Moderate academic complexity. Focus on skimming topic sentences and scanning for keywords without reading every word.'}
                </div>
              </div>

              <div className="p-2.5 bg-white rounded-lg border border-blue-100 space-y-1">
                <div className="font-bold text-blue-900">
                  {isGT ? 'Section 3 (Aim: 22–25 min)' : 'Passage 3 (Aim: 22 min)'}
                </div>
                <div className="text-stone-600 text-[11px]">
                  {isGT
                    ? 'Longest general-interest article with nuanced viewpoints, Yes/No/Not Given items, and detailed comprehension questions requiring careful analysis.'
                    : 'Most complex argumentative discourse. Dense ideas, difficult True/False/Not Given, and heading matches require extra analysis.'}
                </div>
              </div>
            </div>

            <div className="text-stone-600 text-[11px] pt-1 flex items-center gap-2">
              <span className="font-bold text-blue-900">Critical Note:</span>
              <span>
                Unlike the Listening test, there is <strong>NO extra 10-minute transfer time</strong> at the end of Reading. All 40 answers must be finalized within the 60 minutes!
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Passage Selector & Quick Tool Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-stone-200">
        <div className="flex space-x-1.5 overflow-x-auto">
          {activePassages.map((p, idx) => {
            const isSelected = idx === currentPassageIndex;
            const pQuestions = p.questions;
            const pAnswered = pQuestions.filter((q) => !!userAnswers[q.id]).length;
            const pCorrect = pQuestions.filter((q) =>
              checkAnswerCorrectness(userAnswers[q.id], q.correctAnswer)
            ).length;
            const pTime = passageTimes[idx] || 0;
            const pTarget = getPassageTargetSeconds(idx, pacingStrategy);

            return (
              <button
                key={p.id}
                onClick={() => setCurrentPassageIndex(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <span>{isGT ? `Section ${p.id}` : `Passage ${p.id}`}</span>
                <span
                  className={`text-[10px] px-1 rounded ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-700'
                  }`}
                >
                  {instantFeedbackMode ? `${pCorrect}/${pQuestions.length}` : `${pAnswered}/${pQuestions.length}`}
                </span>
                <span
                  className={`font-mono text-[10px] px-1 py-0.5 rounded ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : pTime > pTarget
                      ? 'bg-red-100 text-red-700 font-bold'
                      : 'bg-stone-200/70 text-stone-600'
                  }`}
                  title={`Time spent on ${unitLabel} ${p.id}`}
                >
                  {formatTimer(pTime)}
                </span>
                {isSelected && isTimerRunning && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                )}
              </button>
            );
          })}
        </div>

        {/* Text & Palette Tools */}
        <div className="flex items-center gap-2">
          {/* Font size control */}
          <div className="flex items-center bg-stone-100 rounded-lg p-1 text-xs">
            <button
              onClick={() => setFontSize('normal')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                fontSize === 'normal' ? 'bg-white font-bold shadow-xs' : 'text-stone-500'
              }`}
              title="Standard font size"
            >
              A
            </button>
            <button
              onClick={() => setFontSize('large')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                fontSize === 'large' ? 'bg-white font-bold shadow-xs' : 'text-stone-500'
              }`}
              title="Large font size"
            >
              A+
            </button>
            <button
              onClick={() => setFontSize('xlarge')}
              className={`px-2 py-0.5 rounded cursor-pointer ${
                fontSize === 'xlarge' ? 'bg-white font-bold shadow-xs' : 'text-stone-500'
              }`}
              title="Extra large font size"
            >
              A++
            </button>
          </div>

          <button
            onClick={() => setShowQuestionPalette(!showQuestionPalette)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 cursor-pointer"
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Question Navigator (1-40)</span>
          </button>
        </div>
      </div>

      {/* Question Palette Drawer (Collapsible) */}
      {showQuestionPalette && (
        <div className="bg-stone-50 border border-stone-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
            <span>Question Status Overview</span>
            <span className="text-stone-500">
              Click any question number to jump to it directly
            </span>
          </div>
          <div className="grid grid-cols-8 sm:grid-cols-10 md:grid-cols-20 gap-1.5">
            {allQuestions.map((q) => {
              const ans = userAnswers[q.id];
              const isCorrect = checkAnswerCorrectness(ans, q.correctAnswer);
              const isAnswered = !!ans?.trim();
              const isCommitted = q.type === 'fill-blank' ? !!committedAnswers[q.id] : isAnswered;
              const shouldShowStatus = isTestSubmitted || (instantFeedbackMode && isAnswered && isCommitted);

              let btnStyle = 'bg-white border-stone-300 text-stone-700 hover:bg-stone-100';
              if (shouldShowStatus) {
                btnStyle = isCorrect
                  ? 'bg-emerald-500 border-emerald-600 text-white'
                  : 'bg-red-500 border-red-600 text-white';
              } else if (isAnswered) {
                btnStyle = 'bg-blue-600 border-blue-700 text-white';
              }

              // Determine passage for this question
              const targetPassageIndex = activePassages.findIndex((p) =>
                p.questions.some((pq) => pq.id === q.id)
              );

              return (
                <button
                  key={q.id}
                  onClick={() => {
                    if (targetPassageIndex !== -1) {
                      setCurrentPassageIndex(targetPassageIndex);
                    }
                    setTimeout(() => {
                      const el = document.getElementById(`reading_q_${q.id}`);
                      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 50);
                  }}
                  className={`h-8 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center justify-center ${btnStyle}`}
                >
                  {q.id}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Authentic Split-Screen: Passage on Left, Questions on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Reading Passage */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-4 sm:p-6 border border-stone-200 shadow-sm space-y-4 lg:max-h-[calc(100vh-210px)] lg:overflow-y-auto lg:sticky lg:top-24 scrollbar-thin">
          <div className="border-b border-stone-200 pb-3 space-y-2.5">
            <div>
              <h2 className="text-lg font-bold text-stone-900">{cleanPassageTitle}</h2>
              {currentPassage.subtitle && (
                <p className="text-xs text-stone-500 mt-1 italic">{currentPassage.subtitle}</p>
              )}
            </div>

            {/* Highlighting & Scratchpad Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => handleHighlightSelection('yellow')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-medium cursor-pointer transition-colors ${
                  activeHighlightColor === 'yellow'
                    ? 'bg-amber-200 border-amber-400 text-stone-900'
                    : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                }`}
                title="Select text in the passage, then click to highlight in yellow"
              >
                <Highlighter className="w-3 h-3" />
                <span>Highlight</span>
              </button>
              <button
                type="button"
                onClick={() => handleHighlightSelection('green')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-medium cursor-pointer transition-colors ${
                  activeHighlightColor === 'green'
                    ? 'bg-emerald-200 border-emerald-400 text-stone-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                }`}
                title="Select text in the passage, then click to highlight in green"
              >
                <Highlighter className="w-3 h-3" />
                <span>Key Evidence</span>
              </button>
              {highlightPhrases.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHighlights}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-stone-200 bg-white text-stone-600 hover:text-red-600 hover:border-red-200 font-medium cursor-pointer"
                  title="Clear all saved highlights for this exam set"
                >
                  <Eraser className="w-3 h-3" />
                  <span>Clear ({highlightPhrases.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowScratchpad(!showScratchpad)}
                className={`ml-auto inline-flex items-center gap-1 px-2 py-1 rounded-md border font-medium cursor-pointer transition-colors ${
                  showScratchpad
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                }`}
                title="Toggle personal exam scratchpad notes (saved locally on your device)"
              >
                <StickyNote className="w-3 h-3" />
                <span>Notes{scratchpadNote.trim() ? ' •' : ''}</span>
              </button>
            </div>

            {showScratchpad && (
              <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-2.5 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-semibold text-amber-900">
                  <span>Scratchpad Notes (auto-saved on device)</span>
                  <span>{scratchpadNote.length}/4000</span>
                </div>
                <textarea
                  value={scratchpadNote}
                  onChange={(e) => handleScratchpadChange(e.target.value)}
                  rows={3}
                  placeholder="Jot down keywords, paragraph summaries, or T/F/NG clues..."
                  className="w-full text-xs bg-white border border-amber-200 rounded-lg p-2 text-stone-800 focus:outline-none focus:ring-2 focus:ring-amber-400 resize-y"
                />
              </div>
            )}
          </div>

          <div
            className="space-y-4"
            ref={passageContainerRef}
            onMouseUp={() => {
              if (activeHighlightColor) {
                const sel = typeof window !== 'undefined' ? window.getSelection()?.toString().trim() : '';
                if (sel && sel.length >= 2) {
                  handleHighlightSelection(activeHighlightColor);
                }
              }
            }}
          >
            {currentPassage.paragraphs.map((para) => (
              <div
                key={para.id}
                id={`para_${currentPassage.id}_${para.id}`}
                className="transition-colors duration-500 rounded-lg p-2.5 -mx-2.5"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="w-6 h-6 rounded bg-stone-100 text-stone-700 text-xs font-bold flex items-center justify-center shrink-0 border border-stone-300 select-none">
                    {para.id}
                  </span>
                  <p className={`text-stone-800 ${getFontSizeClass()} text-justify`}>
                    {renderHighlightedText(para.text)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Questions Panel */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 flex items-center justify-between text-xs">
            <span className="font-semibold text-stone-700">
              Questions {currentPassage.questions[0].id} -{' '}
              {currentPassage.questions[currentPassage.questions.length - 1].id}
            </span>
            <span className="text-stone-500">
              Answers remain hidden until you input and confirm your answer
            </span>
          </div>

          <div className="space-y-4">
            {currentPassage.questions.map((q) => {
              const userAnswer = userAnswers[q.id] || '';
              const isAnswerInputted = userAnswer.trim().length > 0;
              const isCommitted = q.type === 'fill-blank' ? !!committedAnswers[q.id] : isAnswerInputted;
              const isCorrect = checkAnswerCorrectness(userAnswer, q.correctAnswer);
              // Answers and feedback are strictly hidden until user inputs their answer (or entire test is submitted)
              const shouldShowFeedback = isTestSubmitted || (instantFeedbackMode && isAnswerInputted && isCommitted);

              return (
                <div
                  key={q.id}
                  id={`reading_q_${q.id}`}
                  className={`bg-white rounded-xl p-5 border transition-all shadow-sm ${
                    shouldShowFeedback
                      ? isCorrect
                        ? 'border-emerald-300 bg-emerald-50/20'
                        : 'border-red-300 bg-red-50/20'
                      : 'border-stone-200 hover:border-stone-300'
                  }`}
                >
                  {/* Top line with question number & target paragraph jump */}
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center text-xs font-bold text-blue-700 shrink-0">
                        {q.id}
                      </span>
                      {q.targetParagraph && (instantFeedbackMode || isTestSubmitted) && (
                        <button
                          onClick={() => scrollToParagraph(q.targetParagraph!)}
                          className="text-[11px] text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1 cursor-pointer"
                          title="Highlight target paragraph in reading passage"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Paragraph {q.targetParagraph}
                        </button>
                      )}
                    </div>

                    {shouldShowFeedback && (
                      <div className="flex items-center gap-1">
                        {isCorrect ? (
                          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Correct
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-xs font-semibold text-red-600">
                            <XCircle className="w-3.5 h-3.5" /> Incorrect
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Question Prompt */}
                  <p className="text-sm font-medium text-stone-800 mb-2">{q.prompt}</p>
                  {q.instruction && (
                    <p className="text-[11px] text-stone-500 italic mb-3 font-mono">
                      {q.instruction}
                    </p>
                  )}

                  {/* Question Type: True / False / Not Given */}
                  {q.type === 'true-false-not-given' && (
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {['True', 'False', 'Not Given'].map((opt) => {
                        const isSelected = userAnswer.toLowerCase() === opt.toLowerCase();
                        const isOptionCorrect = String(q.correctAnswer).toLowerCase() === opt.toLowerCase();

                        let btnStyle = 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50';
                        if (shouldShowFeedback) {
                          if (isSelected && isCorrect) {
                            btnStyle = 'bg-emerald-600 text-white border-emerald-700 font-semibold shadow-xs';
                          } else if (isSelected && !isCorrect) {
                            btnStyle = 'bg-red-600 text-white border-red-700 line-through font-semibold shadow-xs';
                          } else if (!isSelected && isOptionCorrect) {
                            btnStyle = 'bg-emerald-50 text-emerald-800 border-emerald-400 font-semibold';
                          }
                        } else if (isSelected) {
                          btnStyle = 'bg-stone-900 text-white border-stone-900 shadow-xs';
                        }

                        return (
                          <button
                            key={opt}
                            onClick={() => handleAnswer(q.id, opt, true)}
                            className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${btnStyle}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Question Type: Yes / No / Not Given */}
                  {q.type === 'yes-no-not-given' && (
                    <div className="grid grid-cols-3 gap-2 mt-3">
                      {['Yes', 'No', 'Not Given'].map((opt) => {
                        const isSelected = userAnswer.toLowerCase() === opt.toLowerCase();
                        const isOptionCorrect = String(q.correctAnswer).toLowerCase() === opt.toLowerCase();

                        let btnStyle = 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50';
                        if (shouldShowFeedback) {
                          if (isSelected && isCorrect) {
                            btnStyle = 'bg-emerald-600 text-white border-emerald-700 font-semibold shadow-xs';
                          } else if (isSelected && !isCorrect) {
                            btnStyle = 'bg-red-600 text-white border-red-700 line-through font-semibold shadow-xs';
                          } else if (!isSelected && isOptionCorrect) {
                            btnStyle = 'bg-emerald-50 text-emerald-800 border-emerald-400 font-semibold';
                          }
                        } else if (isSelected) {
                          btnStyle = 'bg-stone-900 text-white border-stone-900 shadow-xs';
                        }

                        return (
                          <button
                            key={opt}
                            onClick={() => handleAnswer(q.id, opt, true)}
                            className={`py-2 px-3 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${btnStyle}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Question Type: Multiple Choice */}
                  {q.type === 'multiple-choice' && q.options && (
                    <div className="space-y-2 mt-3">
                      {q.options.map((opt) => {
                        const isSelected = userAnswer === opt.id;
                        const isOptionCorrect = q.correctAnswer === opt.id;

                        let style = 'border-stone-200 hover:border-stone-300 hover:bg-stone-50';
                        if (shouldShowFeedback) {
                          if (isSelected && isCorrect) {
                            style = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium';
                          } else if (isSelected && !isCorrect) {
                            style = 'border-red-500 bg-red-50 text-red-900 line-through';
                          } else if (!isSelected && isOptionCorrect) {
                            style = 'border-emerald-300 bg-emerald-50/50 text-emerald-800 font-medium';
                          }
                        } else if (isSelected) {
                          style = 'border-stone-900 bg-stone-900 text-white font-medium';
                        }

                        return (
                          <label
                            key={opt.id}
                            className={`flex items-center gap-3 p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${style}`}
                          >
                            <input
                              type="radio"
                              name={`reading_q_${q.id}`}
                              value={opt.id}
                              checked={isSelected}
                              onChange={() => handleAnswer(q.id, opt.id, true)}
                              className="w-3.5 h-3.5 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="font-bold">{opt.id}.</span>
                            <span>{opt.text}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {/* Question Type: Fill in the Blank */}
                  {q.type === 'fill-blank' && (
                    <div className="mt-2 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={userAnswer}
                          placeholder={`Enter word(s) from ${isGT ? 'text' : 'passage'}...`}
                          onChange={(e) => handleAnswer(q.id, e.target.value, false)}
                          onBlur={() => handleCommitAnswer(q.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleCommitAnswer(q.id);
                            }
                          }}
                          className={`flex-1 px-3 py-2 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2 ${
                            shouldShowFeedback
                              ? isCorrect
                                ? 'border-emerald-400 focus:ring-emerald-400 bg-emerald-50/30'
                                : 'border-red-400 focus:ring-red-400 bg-red-50/30'
                              : 'border-stone-300 focus:border-stone-900 focus:ring-stone-200'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleCommitAnswer(q.id)}
                          disabled={!isAnswerInputted}
                          className={`px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                            shouldShowFeedback
                              ? isCorrect
                                ? 'bg-emerald-600 text-white'
                                : 'bg-red-600 text-white'
                              : 'bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed'
                          }`}
                          title="Submit answer to check correctness"
                        >
                          {shouldShowFeedback ? (isCorrect ? '✓ Correct' : 'Checked') : 'Check ↵'}
                        </button>
                      </div>
                      {!isCommitted && isAnswerInputted && (
                        <p className="text-[11px] text-stone-500 italic">
                          Press <kbd className="px-1 py-0.5 rounded bg-stone-200 text-stone-700 text-[10px] font-mono">Enter</kbd> or click Check to reveal answer feedback
                        </p>
                      )}
                    </div>
                  )}

                  {/* Explanation & Citation - STRICTLY hidden until user inputs their answer */}
                  {shouldShowFeedback && (
                    <div className="mt-3 pt-2.5 border-t border-stone-100 text-[11px] text-stone-600 space-y-1">
                      {!isCorrect && (
                        <div className="font-semibold text-red-700">
                          Accepted Answer:{' '}
                          <span className="font-mono underline">
                            {Array.isArray(q.correctAnswer)
                              ? q.correctAnswer.join(' / ')
                              : q.correctAnswer}
                          </span>
                        </div>
                      )}
                      {q.explanation && (
                        <p className="text-stone-500">
                          <span className="font-semibold text-stone-700">Citation & Logic:</span>{' '}
                          {q.explanation}
                        </p>
                      )}
                      {!isCorrect && onSaveVocabCard && (
                        <button
                          type="button"
                          onClick={() => {
                            const answerText = Array.isArray(q.correctAnswer)
                              ? q.correctAnswer[0]
                              : q.correctAnswer;
                            onSaveVocabCard({
                              term: String(answerText),
                              source: 'reading',
                              promptContext: q.prompt,
                              correctionOrUpgrade: userAnswer
                                ? `Your answer: "${userAnswer}" → Correct: "${answerText}"`
                                : `Correct answer: "${answerText}"`,
                              explanation: q.explanation,
                              examSetId,
                            });
                            setSavedCardIds((prev) => ({ ...prev, [q.id]: true }));
                          }}
                          className="mt-1.5 inline-flex items-center gap-1 px-2 py-1 rounded-md border border-stone-200 bg-white hover:bg-amber-50 hover:border-amber-300 text-stone-700 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                          <BookmarkPlus className="w-3 h-3 text-amber-600" />
                          <span>{savedCardIds[q.id] ? 'Saved to Vocab Deck' : 'Save to Vocab Deck'}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Navigation Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-stone-200">
            <button
              onClick={() => setCurrentPassageIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentPassageIndex === 0}
              className="flex items-center gap-1 px-4 py-2 rounded-lg border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" /> {isGT ? 'Previous Section' : 'Previous Passage'}
            </button>

            {currentPassageIndex < activePassages.length - 1 ? (
              <button
                onClick={() =>
                  setCurrentPassageIndex((prev) => Math.min(activePassages.length - 1, prev + 1))
                }
                className="flex items-center gap-1 px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 cursor-pointer"
              >
                {isGT ? 'Next Section' : 'Next Passage'} <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={() => setIsTestSubmitted(!isTestSubmitted)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer shadow-sm ${
                  isTestSubmitted
                    ? 'bg-stone-900 text-white hover:bg-stone-800'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {isTestSubmitted ? 'Resume Test' : 'Finish & Review Test'} <CheckCircle2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
