import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Shuffle,
  GraduationCap,
  Briefcase,
  Layers,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  RotateCcw,
} from 'lucide-react';
import { ExamTrack, ExamDifficulty, ExamSetSummary } from '../types';
import { getAllExamSetSummaries } from '../data/examSetsData';
import {
  ACADEMIC_SET_COUNT,
  GT_SET_COUNT,
  TOTAL_SET_COUNT,
  isGeneralTrainingSetId,
  getTrackTestNumber,
  padTestNumber,
} from '../config/examCatalogConfig';

interface RandomTestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectExamSet: (setId: number) => void;
  initialTrack?: ExamTrack | 'all';
  completedSetIds?: number[];
  setBandScores?: Record<number, number>;
}

export const RandomTestModal: React.FC<RandomTestModalProps> = ({
  isOpen,
  onClose,
  onSelectExamSet,
  initialTrack = 'Academic',
  completedSetIds = [],
  setBandScores = {},
}) => {
  const [selectedTrack, setSelectedTrack] = useState<'all' | ExamTrack>(initialTrack);
  const [unattemptedOnly, setUnattemptedOnly] = useState<boolean>(false);
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | ExamDifficulty>('all');
  const [pickedSet, setPickedSet] = useState<ExamSetSummary | null>(null);
  const [isRolling, setIsRolling] = useState<boolean>(false);

  const allSummaries = useMemo(() => getAllExamSetSummaries(), []);

  // Eligible pool based on track and filters
  const eligibleSets = useMemo(() => {
    return allSummaries.filter((set) => {
      // 1. Track filter
      if (selectedTrack !== 'all') {
        const setTrack = set.track || (isGeneralTrainingSetId(set.id) ? 'General Training' : 'Academic');
        if (setTrack !== selectedTrack) return false;
      }

      // 2. Difficulty filter
      if (difficultyFilter !== 'all' && set.difficulty !== difficultyFilter) {
        return false;
      }

      // 3. Unattempted filter
      if (unattemptedOnly) {
        const isAttempted =
          completedSetIds.includes(set.id) ||
          (setBandScores[set.id] !== undefined && setBandScores[set.id] > 0);
        if (isAttempted) return false;
      }

      return true;
    });
  }, [allSummaries, selectedTrack, difficultyFilter, unattemptedOnly, completedSetIds, setBandScores]);

  // Handle rolling a random test
  const handleRollTest = () => {
    if (eligibleSets.length === 0) {
      // Fallback to track only if filter is too restrictive
      const fallback = allSummaries.filter((s) =>
        selectedTrack === 'all'
          ? true
          : (s.track || (isGeneralTrainingSetId(s.id) ? 'General Training' : 'Academic')) === selectedTrack
      );
      if (fallback.length > 0) {
        const chosen = fallback[Math.floor(Math.random() * fallback.length)];
        setPickedSet(chosen);
      }
      return;
    }

    setIsRolling(true);

    // Brief rolling animation
    let count = 0;
    const interval = setInterval(() => {
      const tempPick = eligibleSets[Math.floor(Math.random() * eligibleSets.length)];
      setPickedSet(tempPick);
      count++;
      if (count >= 5) {
        clearInterval(interval);
        const finalPick = eligibleSets[Math.floor(Math.random() * eligibleSets.length)];
        setPickedSet(finalPick);
        setIsRolling(false);
      }
    }, 50);
  };

  const handleStartPickedTest = () => {
    if (pickedSet) {
      onSelectExamSet(pickedSet.id);
      onClose();
    }
  };

  // Close modal on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isPickedGT = pickedSet
    ? isGeneralTrainingSetId(pickedSet.id, pickedSet.track)
    : false;
  const pickedDisplayNumber = pickedSet
    ? padTestNumber(getTrackTestNumber(pickedSet.id, pickedSet.track))
    : '001';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-3 sm:p-6 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center font-bold shadow-xs">
              <Shuffle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <span>Random Test Generator</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-stone-200 text-stone-700">
                  {TOTAL_SET_COUNT.toLocaleString()} Tests Pool
                </span>
              </h2>
              <p className="text-xs text-stone-500">
                Select your track first, then click random to roll a practice exam
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close random test generator"
            className="p-2 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto max-h-[80vh]">
          {/* Step 1: Select Track */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-stone-900 text-white flex items-center justify-center text-[10px]">
                  1
                </span>
                <span>Select Track</span>
              </label>
              <span className="text-xs text-stone-500">
                {selectedTrack === 'Academic'
                  ? `${ACADEMIC_SET_COUNT} Academic Sets available`
                  : selectedTrack === 'General Training'
                  ? `${GT_SET_COUNT} General Training Sets available`
                  : `${TOTAL_SET_COUNT.toLocaleString()} Sets available`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Academic Option */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTrack('Academic');
                  setPickedSet(null);
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedTrack === 'Academic'
                    ? 'border-blue-600 bg-blue-50/60 ring-2 ring-blue-500/20 shadow-xs'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                      <GraduationCap className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800">
                      {ACADEMIC_SET_COUNT} Tests
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-stone-900">Academic</h4>
                  <p className="text-[11px] text-stone-500 leading-tight mt-1">
                    Research texts, Task 1 chart reports & Task 2 essays
                  </p>
                </div>
                {selectedTrack === 'Academic' && (
                  <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-blue-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected
                  </div>
                )}
              </button>

              {/* General Training Option */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTrack('General Training');
                  setPickedSet(null);
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedTrack === 'General Training'
                    ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20 shadow-xs'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                      <Briefcase className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      {GT_SET_COUNT} Tests
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-stone-900">General Training</h4>
                  <p className="text-[11px] text-stone-500 leading-tight mt-1">
                    Workplace/social reading, Task 1 letters & practical essays
                  </p>
                </div>
                {selectedTrack === 'General Training' && (
                  <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected
                  </div>
                )}
              </button>

              {/* Any / Both Option */}
              <button
                type="button"
                onClick={() => {
                  setSelectedTrack('all');
                  setPickedSet(null);
                }}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative flex flex-col justify-between ${
                  selectedTrack === 'all'
                    ? 'border-stone-900 bg-stone-100 ring-2 ring-stone-900/10 shadow-xs'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="w-7 h-7 rounded-lg bg-stone-800 text-white flex items-center justify-center">
                      <Layers className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-stone-200 text-stone-800">
                      {TOTAL_SET_COUNT.toLocaleString()} Tests
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-stone-900">Any Track</h4>
                  <p className="text-[11px] text-stone-500 leading-tight mt-1">
                    Surprise draw across both Academic & General Training
                  </p>
                </div>
                {selectedTrack === 'all' && (
                  <div className="mt-2 flex items-center gap-1 text-[11px] font-bold text-stone-900">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected
                  </div>
                )}
              </button>
            </div>
          </div>

          {/* Optional Filters */}
          <div className="p-3 bg-stone-50 rounded-xl border border-stone-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={unattemptedOnly}
                onChange={(e) => {
                  setUnattemptedOnly(e.target.checked);
                  setPickedSet(null);
                }}
                className="w-4 h-4 rounded text-stone-900 focus:ring-stone-900 border-stone-300"
              />
              <span className="font-medium text-stone-700">Only pick from unattempted tests</span>
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-stone-500">Difficulty:</span>
              <select
                value={difficultyFilter}
                onChange={(e) => {
                  setDifficultyFilter(e.target.value as any);
                  setPickedSet(null);
                }}
                className="bg-white border border-stone-300 rounded-md px-2 py-1 text-xs text-stone-700 focus:outline-none"
              >
                <option value="all">All Difficulties</option>
                <option value="Standard">Standard</option>
                <option value="Challenging">Challenging</option>
                <option value="Advanced Academic">Advanced Academic</option>
                <option value="Challenging GT">Challenging GT</option>
              </select>
            </div>
          </div>

          {/* Step 2: Roll Test Button */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-stone-800 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-5 h-5 rounded-full bg-stone-900 text-white flex items-center justify-center text-[10px]">
                  2
                </span>
                <span>Roll Test</span>
              </label>
              <span className="text-xs text-stone-500">
                Matching pool: <strong className="text-stone-900">{eligibleSets.length}</strong> sets
              </span>
            </div>

            <button
              type="button"
              onClick={handleRollTest}
              disabled={isRolling || eligibleSets.length === 0}
              className={`w-full py-3.5 px-4 rounded-xl text-white font-bold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-[0.99] ${
                selectedTrack === 'Academic'
                  ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20'
                  : selectedTrack === 'General Training'
                  ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                  : 'bg-stone-900 hover:bg-stone-800 shadow-stone-900/20'
              }`}
            >
              <Shuffle className={`w-5 h-5 ${isRolling ? 'animate-spin' : ''}`} />
              <span className="text-sm">
                {isRolling
                  ? 'Rolling Random Test...'
                  : pickedSet
                  ? `🎲 Roll Another ${
                      selectedTrack === 'Academic'
                        ? 'Academic'
                        : selectedTrack === 'General Training'
                        ? 'General Training'
                        : ''
                    } Test`
                  : `🎲 Random ${
                      selectedTrack === 'Academic'
                        ? 'Academic'
                        : selectedTrack === 'General Training'
                        ? 'General Training'
                        : ''
                    } Test`}
              </span>
            </button>
          </div>

          {/* Step 3: Picked Test Display */}
          {pickedSet && (
            <div className="p-4 rounded-xl border border-stone-300 bg-stone-50/70 space-y-3 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`font-mono text-xs font-bold px-2 py-1 rounded text-white ${
                      isPickedGT ? 'bg-emerald-700' : 'bg-blue-700'
                    }`}
                  >
                    {isPickedGT ? `GT #${pickedDisplayNumber} (Set #${pickedSet.id})` : `AC #${pickedDisplayNumber}`}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                      isPickedGT
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-blue-50 text-blue-800 border-blue-200'
                    }`}
                  >
                    {isPickedGT ? 'General Training' : 'Academic'}
                  </span>
                  <span className="text-xs font-medium text-stone-500">{pickedSet.volume}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-stone-200 text-stone-700">
                    {pickedSet.difficulty}
                  </span>
                </div>

                <button
                  onClick={handleRollTest}
                  className="flex items-center gap-1 text-xs text-stone-600 hover:text-stone-900 font-semibold px-2 py-1 rounded bg-white border border-stone-200 hover:bg-stone-100 cursor-pointer transition-colors"
                  title="Roll again with current settings"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reroll</span>
                </button>
              </div>

              <div>
                <h3 className="font-bold text-stone-900 text-base">{pickedSet.title}</h3>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {pickedSet.focusTopics.map((topic, i) => (
                    <span
                      key={i}
                      className="text-[10px] bg-white text-stone-600 px-2 py-0.5 rounded border border-stone-200 font-medium"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>

              {/* Module Topics Preview */}
              <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 bg-white p-2.5 rounded-lg border border-stone-200">
                <div className="flex items-center gap-1.5 truncate">
                  <Headphones className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span className="truncate">
                    <strong>L:</strong> {pickedSet.listeningTopic}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <BookOpen className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span className="truncate">
                    <strong>R:</strong> {pickedSet.readingTopic}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <PenTool className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">
                    <strong>W:</strong> {pickedSet.writingTopic}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 truncate">
                  <Mic className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                  <span className="truncate">
                    <strong>S:</strong> {pickedSet.speakingTopic}
                  </span>
                </div>
              </div>

              {/* Confirm Selection Button */}
              <div className="pt-2 flex items-center justify-between border-t border-stone-200">
                <span className="text-xs text-stone-500 font-mono">
                  {pickedSet.code} • Ready to start
                </span>
                <button
                  type="button"
                  onClick={handleStartPickedTest}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-bold hover:bg-stone-800 transition-all cursor-pointer shadow-sm hover:gap-2.5"
                >
                  <span>Start This Test</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
