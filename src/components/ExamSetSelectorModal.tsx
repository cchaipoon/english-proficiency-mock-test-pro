import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  Search,
  Shuffle,
  Layers,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  GraduationCap,
  Briefcase,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ExamDifficulty, ExamTrack } from '../types';
import { getAllExamSetSummaries } from '../data/examSetsData';
import {
  ACADEMIC_SET_COUNT,
  GT_SET_COUNT,
  TOTAL_SET_COUNT,
  GT_ID_OFFSET,
  isGeneralTrainingSetId,
  getTrackTestNumber,
  formatExamSetBadge,
  padTestNumber,
} from '../config/examCatalogConfig';
import { RandomTestModal } from './RandomTestModal';

const CARDS_PER_PAGE = 40;

interface ExamSetSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSetId?: number;
  currentExamSetId?: number;
  onSelectSet?: (setId: number) => void;
  onSelectExamSet?: (setId: number) => void;
  completedSetIds?: number[];
  completedExamSetIds?: number[];
  setBandScores?: Record<number, number>;
}

export const ExamSetSelectorModal: React.FC<ExamSetSelectorModalProps> = ({
  isOpen,
  onClose,
  currentSetId,
  currentExamSetId,
  onSelectSet,
  onSelectExamSet,
  completedSetIds = [],
  completedExamSetIds = [],
  setBandScores = {},
}) => {
  const activeSetId = Number(currentExamSetId ?? currentSetId ?? 1) || 1;
  const handleSelect = (id: number) => {
    if (onSelectExamSet) onSelectExamSet(id);
    else if (onSelectSet) onSelectSet(id);
  };
  const activeCompletedIds = completedExamSetIds.length > 0 ? completedExamSetIds : completedSetIds;

  const [selectedTrack, setSelectedTrack] = useState<'all' | ExamTrack>(() => {
    return isGeneralTrainingSetId(activeSetId) ? 'General Training' : 'all';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | ExamDifficulty>('all');
  const [selectedVolumeGroup, setSelectedVolumeGroup] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'attempted' | 'unattempted'>('all');
  const [jumpInput, setJumpInput] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isRandomModalOpen, setIsRandomModalOpen] = useState(false);

  const allSummaries = useMemo(() => getAllExamSetSummaries(), []);

  // Filter logic across all 1,000 sets
  const filteredSets = useMemo(() => {
    return allSummaries.filter((set) => {
      // Track filter
      if (selectedTrack !== 'all') {
        const setTrack = set.track || (isGeneralTrainingSetId(set.id) ? 'General Training' : 'Academic');
        if (setTrack !== selectedTrack) return false;
      }

      // Search term
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesId =
          set.id.toString() === query ||
          (set.gtNumber && set.gtNumber.toString() === query) ||
          (set.academicNumber && set.academicNumber.toString() === query) ||
          `test ${set.id}`.includes(query) ||
          `gt ${set.gtNumber}`.includes(query) ||
          `gt-${set.gtNumber}`.includes(query) ||
          `academic ${set.academicNumber}`.includes(query);
        const matchesCode = set.code.toLowerCase().includes(query);
        const matchesTitle = set.title.toLowerCase().includes(query);
        const matchesTopics = set.focusTopics.some((t) => t.toLowerCase().includes(query));
        const matchesVolume = set.volume.toLowerCase().includes(query);
        const matchesTrack = (set.track || '').toLowerCase().includes(query);
        const matchesSectionTopics =
          (set.listeningTopic || '').toLowerCase().includes(query) ||
          (set.readingTopic || '').toLowerCase().includes(query) ||
          (set.writingTopic || '').toLowerCase().includes(query) ||
          (set.speakingTopic || '').toLowerCase().includes(query);

        if (
          !matchesId &&
          !matchesCode &&
          !matchesTitle &&
          !matchesTopics &&
          !matchesVolume &&
          !matchesTrack &&
          !matchesSectionTopics
        ) {
          return false;
        }
      }

      // Difficulty
      if (selectedDifficulty !== 'all' && set.difficulty !== selectedDifficulty) {
        return false;
      }

      // Volume / test number range (1..500 within each track)
      if (selectedVolumeGroup !== 'all') {
        const [minStr, maxStr] = selectedVolumeGroup.split('-');
        const min = parseInt(minStr, 10);
        const max = parseInt(maxStr, 10);
        const testNum = getTrackTestNumber(set.id, set.track);
        if (testNum < min || testNum > max) {
          return false;
        }
      }

      // Status
      const isAttempted =
        activeCompletedIds.includes(set.id) ||
        (setBandScores[set.id] !== undefined && setBandScores[set.id] > 0);
      if (statusFilter === 'attempted' && !isAttempted) return false;
      if (statusFilter === 'unattempted' && isAttempted) return false;

      return true;
    });
  }, [
    allSummaries,
    selectedTrack,
    searchQuery,
    selectedDifficulty,
    selectedVolumeGroup,
    statusFilter,
    activeCompletedIds,
    setBandScores,
  ]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedTrack, searchQuery, selectedDifficulty, selectedVolumeGroup, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredSets.length / CARDS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safePage - 1) * CARDS_PER_PAGE;
  const visibleSets = useMemo(
    () => filteredSets.slice(pageStartIndex, pageStartIndex + CARDS_PER_PAGE),
    [filteredSets, pageStartIndex]
  );

  // Close modal on Escape key (only when nested RandomTestModal is not open)
  useEffect(() => {
    if (!isOpen || isRandomModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isRandomModalOpen, onClose]);

  if (!isOpen) return null;

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = jumpInput.trim().toLowerCase();
    if (!raw) return;

    // Handle "gt 5" or "gt-500"
    if (raw.startsWith('gt')) {
      const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(num) && num >= 1 && num <= GT_SET_COUNT) {
        handleSelect(GT_ID_OFFSET + num);
        onClose();
        return;
      }
    }

    // Handle "ac 5" or "acad 500"
    if (raw.startsWith('ac')) {
      const num = parseInt(raw.replace(/[^0-9]/g, ''), 10);
      if (!isNaN(num) && num >= 1 && num <= ACADEMIC_SET_COUNT) {
        handleSelect(num);
        onClose();
        return;
      }
    }

    const parsed = parseInt(raw, 10);
    if (!isNaN(parsed)) {
      if (selectedTrack === 'General Training' && parsed >= 1 && parsed <= GT_SET_COUNT) {
        handleSelect(GT_ID_OFFSET + parsed);
        onClose();
        return;
      }
      if (parsed >= 1 && parsed <= TOTAL_SET_COUNT) {
        handleSelect(parsed);
        onClose();
      }
    }
  };

  const getDifficultyBadge = (diff: ExamDifficulty) => {
    switch (diff) {
      case 'Standard':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Challenging':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Advanced Academic':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Challenging GT':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      default:
        return 'bg-stone-50 text-stone-700 border-stone-200';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-3 sm:p-6 animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-5xl h-[92vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-stone-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-stone-200 bg-stone-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center font-black shadow-xs">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-bold text-stone-900">
                  Academic &amp; GT Practice Library
                </h2>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                  {TOTAL_SET_COUNT.toLocaleString()} Complete Sets
                </span>
                <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                  {ACADEMIC_SET_COUNT} Academic + {GT_SET_COUNT} General Training
                </span>
              </div>
              <p className="text-xs text-stone-500">
                Choose between {ACADEMIC_SET_COUNT} Academic research tests or {GT_SET_COUNT} General Training practical tests
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsRandomModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-stone-400 transition-colors cursor-pointer group shadow-2xs"
              title="Select Academic or General Training track and roll a random test"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-500 group-hover:rotate-45 transition-transform" />
              <span className="hidden sm:inline">Random Test</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close exam library"
              className="p-2 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Track Segmented Control */}
        <div className="px-6 py-2.5 bg-stone-100/80 border-b border-stone-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center bg-stone-200/80 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => {
                setSelectedTrack('all');
                setSelectedVolumeGroup('all');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedTrack === 'all'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              All {TOTAL_SET_COUNT.toLocaleString()} Tests
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedTrack('Academic');
                setSelectedVolumeGroup('all');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedTrack === 'Academic'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Academic ({ACADEMIC_SET_COUNT})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedTrack('General Training');
                setSelectedVolumeGroup('all');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                selectedTrack === 'General Training'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>General Training ({GT_SET_COUNT})</span>
            </button>
          </div>

          {/* Quick Direct Jump Form */}
          <form onSubmit={handleJumpSubmit} className="flex items-center gap-1.5">
            <span className="text-xs text-stone-500 whitespace-nowrap">Jump to:</span>
            <input
              type="text"
              placeholder={
                selectedTrack === 'General Training'
                  ? `GT 1-${GT_SET_COUNT}`
                  : selectedTrack === 'Academic'
                  ? `1-${ACADEMIC_SET_COUNT}`
                  : `1-${TOTAL_SET_COUNT} or GT 1`
              }
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              className="w-28 px-2 py-1.5 text-xs text-center rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-stone-900"
            />
            <button
              type="submit"
              disabled={!jumpInput.trim()}
              className="px-3 py-1.5 bg-stone-900 text-white rounded-lg text-xs font-semibold hover:bg-stone-800 disabled:opacity-40 cursor-pointer"
            >
              Go
            </button>
            <button
              type="button"
              onClick={() => setIsRandomModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 text-xs font-semibold text-stone-700 transition-colors cursor-pointer shadow-2xs"
              title="Select Academic or General Training track and roll random test"
            >
              <Shuffle className="w-3.5 h-3.5 text-amber-500" />
              <span className="hidden md:inline">
                Random {selectedTrack === 'all' ? 'Test' : selectedTrack}
              </span>
            </button>
          </form>
        </div>

        {/* Search & Volume Sub-Filters Bar */}
        <div className="px-6 py-3 border-b border-stone-200 bg-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by test # (e.g. 245 or GT 315), topic (e.g. Ergonomics, Coral Reef, Letter), or Volume..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-stone-200 text-xs sm:text-sm focus:outline-none focus:border-stone-900 focus:ring-1 focus:ring-stone-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 text-xs cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Difficulty and Status toggles */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <div className="flex items-center gap-1">
              <span className="text-stone-500 text-[11px]">Difficulty:</span>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value as 'all' | ExamDifficulty)}
                className="text-xs bg-white border border-stone-200 rounded-md px-2 py-1 text-stone-700 focus:outline-none"
              >
                <option value="all">All Difficulties</option>
                <option value="Standard">Standard</option>
                <option value="Challenging">Challenging</option>
                <option value="Advanced Academic">Advanced Academic</option>
                <option value="Challenging GT">Challenging GT</option>
              </select>
            </div>

            <div className="flex items-center gap-1">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'attempted' | 'unattempted')}
                className="text-xs bg-white border border-stone-200 rounded-md px-2 py-1 text-stone-700 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="attempted">Attempted</option>
                <option value="unattempted">Unattempted</option>
              </select>
            </div>
          </div>
        </div>

        {/* Volume Groups Sub-Bar (1-500 per track in 100-test blocks) */}
        <div className="px-6 py-2 bg-stone-50/80 border-b border-stone-200 flex items-center gap-1 overflow-x-auto scrollbar-none text-xs">
          <span className="text-stone-500 font-medium mr-1 text-[11px] whitespace-nowrap">
            {selectedTrack === 'General Training' ? 'GT Range:' : 'Test Range:'}
          </span>
          {[
            {
              id: 'all',
              label:
                selectedTrack === 'General Training'
                  ? `All ${GT_SET_COUNT} GT`
                  : selectedTrack === 'Academic'
                  ? `All ${ACADEMIC_SET_COUNT} AC`
                  : `All ${TOTAL_SET_COUNT.toLocaleString()}`,
            },
            { id: '1-100', label: 'Tests 001–100 (Vols 1–25)' },
            { id: '101-200', label: 'Tests 101–200 (Vols 26–50)' },
            { id: '201-300', label: 'Tests 201–300 (Vols 51–75)' },
            { id: '301-400', label: 'Tests 301–400 (Vols 76–100)' },
            { id: '401-500', label: 'Tests 401–500 (Vols 101–125)' },
          ].map((grp) => (
            <button
              key={grp.id}
              type="button"
              onClick={() => setSelectedVolumeGroup(grp.id)}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer text-xs font-medium whitespace-nowrap ${
                selectedVolumeGroup === grp.id
                  ? 'bg-stone-900 text-white font-semibold shadow-xs'
                  : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              {grp.label}
            </button>
          ))}
        </div>

        {/* Results Count, Pagination & Active Set Notice */}
        <div className="px-6 py-2 bg-stone-100/60 border-b border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
          <div>
            Showing{' '}
            <strong className="text-stone-900">
              {filteredSets.length === 0
                ? '0'
                : `${pageStartIndex + 1}–${Math.min(pageStartIndex + CARDS_PER_PAGE, filteredSets.length)}`}
            </strong>{' '}
            of <strong className="text-stone-900">{filteredSets.length.toLocaleString()}</strong> exam sets
            {selectedTrack !== 'all' && <span className="ml-1 text-stone-500">({selectedTrack})</span>}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {totalPages > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={safePage <= 1}
                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Prev</span>
                </button>
                <span className="font-semibold text-stone-800 px-1">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={safePage >= totalPages}
                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-white border border-stone-200 text-stone-700 hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-stone-500">Currently active:</span>
              <span className="font-bold text-stone-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                {formatExamSetBadge(activeSetId)}
              </span>
            </div>
          </div>
        </div>

        {/* Exam Set Cards Grid (Paginated 40 cards/page for crisp 60fps performance) */}
        <div className="flex-1 overflow-y-auto p-6 bg-stone-50/40">
          {visibleSets.length === 0 ? (
            <div className="text-center py-12 text-stone-500 text-sm">
              No practice tests match your current search or filter settings.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleSets.map((set) => {
                  const isActive = set.id === activeSetId;
                  const score = setBandScores[set.id];
                  const isCompleted =
                    activeCompletedIds.includes(set.id) || (score !== undefined && score > 0);
                  const isGT = isGeneralTrainingSetId(set.id, set.track);
                  const displayNumber = padTestNumber(getTrackTestNumber(set.id, set.track));

                  return (
                    <div
                      key={set.id}
                      id={`exam_set_card_${set.id}`}
                      className={`bg-white rounded-xl p-5 border transition-all flex flex-col justify-between shadow-xs hover:shadow-md ${
                        isActive
                          ? 'border-blue-600 ring-2 ring-blue-500/20 bg-blue-50/10'
                          : 'border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div>
                        {/* Card Header */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`font-mono text-xs font-bold px-2 py-1 rounded-md text-white ${
                                isGT ? 'bg-emerald-700' : 'bg-stone-900'
                              }`}
                            >
                              {isGT ? `GT #${displayNumber} (Set #${set.id})` : `AC #${displayNumber}`}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                isGT
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-blue-50 text-blue-800 border-blue-200'
                              }`}
                            >
                              {isGT ? 'General Training' : 'Academic'}
                            </span>
                            <span className="text-xs font-medium text-stone-500">
                              {set.volume}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getDifficultyBadge(
                                set.difficulty
                              )}`}
                            >
                              {set.difficulty}
                            </span>
                            {isCompleted && (
                              <span className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                <CheckCircle2 className="w-3 h-3" />
                                {score ? `Band ${score.toFixed(1)}` : 'Attempted'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Title */}
                        <h3 className="font-bold text-stone-900 text-base mb-1.5 leading-snug">
                          {set.title}
                        </h3>

                        {/* Focus Topic Badges */}
                        <div className="flex flex-wrap gap-1 mb-3">
                          {set.focusTopics.map((topic, idx) => (
                            <span
                              key={idx}
                              className="text-[10px] bg-stone-100 text-stone-600 px-2 py-0.5 rounded font-medium"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>

                        {/* Section previews */}
                        <div className="space-y-1 text-xs text-stone-500 mb-4 bg-stone-50 p-2.5 rounded-lg border border-stone-100">
                          <div className="flex items-center gap-1.5 truncate">
                            <Headphones className="w-3 h-3 text-red-600 shrink-0" />
                            <span className="truncate">
                              <strong>L:</strong> {set.listeningTopic}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <BookOpen className="w-3 h-3 text-blue-600 shrink-0" />
                            <span className="truncate">
                              <strong>R:</strong> {set.readingTopic}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <PenTool className="w-3 h-3 text-emerald-600 shrink-0" />
                            <span className="truncate">
                              <strong>W:</strong> {set.writingTopic}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Mic className="w-3 h-3 text-purple-600 shrink-0" />
                            <span className="truncate">
                              <strong>S:</strong> {set.speakingTopic}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Card Action Button */}
                      <div className="pt-2 border-t border-stone-100 flex items-center justify-between">
                        <span className="text-[11px] text-stone-400 font-mono">
                          {set.code} • 80 Qs (L+R) + 2 Writing + Speaking
                        </span>

                        {isActive ? (
                          <span className="flex items-center gap-1 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Active Test
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              handleSelect(set.id);
                              onClose();
                            }}
                            className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-semibold hover:bg-stone-800 transition-colors cursor-pointer shadow-xs"
                          >
                            <span>Switch to This Test</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Previous Page</span>
                  </button>
                  <span className="font-semibold text-stone-700">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-stone-300 text-stone-700 font-semibold hover:bg-stone-50 disabled:opacity-40 cursor-pointer"
                  >
                    <span>Next Page</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Random Test Generator Modal with Track Selection */}
      <RandomTestModal
        isOpen={isRandomModalOpen}
        onClose={() => setIsRandomModalOpen(false)}
        onSelectExamSet={(id) => {
          setIsRandomModalOpen(false);
          handleSelect(id);
          onClose();
        }}
        initialTrack={
          selectedTrack === 'all'
            ? isGeneralTrainingSetId(activeSetId)
              ? 'General Training'
              : 'Academic'
            : selectedTrack
        }
        completedSetIds={activeCompletedIds}
        setBandScores={setBandScores}
      />
    </div>
  );
};
