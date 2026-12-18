import React from 'react';
import {
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  LayoutDashboard,
  Award,
  History,
  RotateCcw,
  Clock,
  Layers,
  Shuffle,
  BookmarkCheck,
} from 'lucide-react';
import { TestModule, ExamTrack } from '../types';
import { getCEFRLevel } from '../utils/ieltsScoring';
import { TOTAL_SET_COUNT, formatExamSetBadge } from '../config/examCatalogConfig';

interface HeaderProps {
  activeModule: TestModule;
  onSelectModule: (module: TestModule) => void;
  overallBandScore: number;
  timeRemainingSeconds: number;
  isTimerRunning: boolean;
  onToggleTimer: () => void;
  onResetTest: () => void;
  onResetSection?: (module: TestModule) => void;
  onOpenResetModal?: (targetModule?: TestModule) => void;
  bandScores: {
    listening?: number;
    reading?: number;
    writing?: number;
    speaking?: number;
  };
  examSetId?: number;
  track?: ExamTrack;
  onOpenExamSelector?: () => void;
  onOpenRandomModal?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeModule,
  onSelectModule,
  overallBandScore,
  timeRemainingSeconds,
  isTimerRunning,
  onToggleTimer,
  onResetTest,
  onResetSection,
  onOpenResetModal,
  bandScores,
  examSetId = 1,
  track,
  onOpenExamSelector,
  onOpenRandomModal,
}) => {
  const formattedSetBadge = formatExamSetBadge(examSetId, track);
  const formatTime = (secs: number) => {
    const safeSecs = Math.max(0, secs || 0);
    const mins = Math.floor(safeSecs / 60);
    const s = safeSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const cefr = overallBandScore > 0 ? getCEFRLevel(overallBandScore) : null;

  const navItems: { id: TestModule; label: string; icon: React.ReactNode; score?: number }[] = [
    { id: 'dashboard', label: 'Score Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'listening', label: 'Listening', icon: <Headphones className="w-4 h-4" />, score: bandScores.listening },
    { id: 'reading', label: 'Reading', icon: <BookOpen className="w-4 h-4" />, score: bandScores.reading },
    { id: 'writing', label: 'Writing', icon: <PenTool className="w-4 h-4" />, score: bandScores.writing },
    { id: 'speaking', label: 'Speaking', icon: <Mic className="w-4 h-4" />, score: bandScores.speaking },
    { id: 'vocab', label: 'Vocab Deck', icon: <BookmarkCheck className="w-4 h-4" /> },
    { id: 'history', label: 'Progress History', icon: <History className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 py-2 sm:py-0 sm:min-h-[64px]">
          {/* Logo & Brand */}
          <div className="flex items-center gap-2.5 min-w-0 shrink-0">
            <button
              onClick={() => onSelectModule('dashboard')}
              className="flex items-center gap-2 text-left group focus:outline-none cursor-pointer"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-800 flex flex-col items-center justify-center text-white shadow-sm shadow-blue-600/25 group-hover:scale-105 transition-transform leading-none shrink-0">
                <span className="font-black text-[9px] sm:text-[10px] tracking-tight">ENG</span>
                <span className="font-black text-[8px] sm:text-[9px] tracking-tight text-amber-200">MOCK</span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-bold text-stone-900 text-sm xl:text-base leading-tight tracking-tight truncate">
                    <span className="hidden xl:inline">EngMock Pro — English Proficiency Mock Test</span>
                    <span className="xl:hidden">EngMock Pro</span>
                  </span>
                  <span className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase rounded bg-stone-100 text-stone-600 border border-stone-200">
                    STANDARDIZED 9-BAND RUBRIC
                  </span>
                </div>
                <p className="text-xs text-stone-500 hidden sm:block">
                  Academic & General Training Practice • Free On-Device Band Estimates
                </p>
              </div>
            </button>
          </div>

          {/* Quick Score Badge & Exam Timer */}
          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2.5 ml-auto">
            {/* 1,000 Exam Sets Switcher */}
            {onOpenExamSelector && (
              <button
                type="button"
                onClick={onOpenExamSelector}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] sm:text-xs font-bold transition-all shadow-xs cursor-pointer group shrink-0"
                title={`Select from ${TOTAL_SET_COUNT.toLocaleString()} Academic & General Training Practice Sets`}
              >
                <Layers className="w-3.5 h-3.5 text-red-400 group-hover:rotate-12 transition-transform" />
                <span>{formattedSetBadge}</span>
                <span className="hidden sm:inline text-[11px] text-stone-300 font-normal">
                  ▾ {TOTAL_SET_COUNT.toLocaleString()} Sets
                </span>
              </button>
            )}

            {/* Random Test Generator Button */}
            {onOpenRandomModal && (
              <button
                onClick={onOpenRandomModal}
                className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-50 hover:border-stone-400 text-stone-700 text-xs font-semibold transition-all shadow-2xs cursor-pointer group shrink-0"
                title="Random Test: Select Academic or General Training track and roll an exam"
              >
                <Shuffle className="w-3.5 h-3.5 text-amber-500 group-hover:rotate-45 transition-transform" />
                <span className="hidden sm:inline">Random Test</span>
              </button>
            )}

            {/* Exam Session Timer */}
            <div className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-stone-100 border border-stone-200 text-[11px] sm:text-xs font-medium text-stone-700 shrink-0">
              <Clock className="w-3.5 h-3.5 text-stone-500 shrink-0" aria-hidden="true" />
              <span className="font-mono font-semibold tabular-nums">{formatTime(timeRemainingSeconds)}</span>
              <button
                type="button"
                onClick={onToggleTimer}
                className="text-[11px] text-red-600 hover:text-red-700 underline font-semibold ml-0.5 cursor-pointer"
                title={isTimerRunning ? 'Pause Timer' : 'Resume Timer'}
              >
                {isTimerRunning ? 'Pause' : 'Start'}
              </button>
            </div>

            {/* Overall Band Pill */}
            {overallBandScore > 0 ? (
              <button
                onClick={() => onSelectModule('dashboard')}
                className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg border text-[11px] sm:text-xs font-bold transition-all hover:scale-102 shrink-0 cursor-pointer ${
                  cefr ? cefr.badgeColor : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>Band {overallBandScore.toFixed(1)}</span>
                {cefr && <span className="hidden sm:inline opacity-75 font-normal">({cefr.level})</span>}
              </button>
            ) : (
              <button
                onClick={() => onSelectModule('dashboard')}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-50 border border-stone-200 text-xs font-medium text-stone-600 hover:bg-stone-100 transition-colors shrink-0 cursor-pointer"
              >
                <Award className="w-3.5 h-3.5 text-stone-400" />
                <span>Track Progress</span>
              </button>
            )}

            {/* Contextual Granular Section Reset Button (when on an active test section) */}
            {activeModule !== 'dashboard' && activeModule !== 'history' && activeModule !== 'vocab' && (
              <button
                type="button"
                onClick={() => {
                  if (onOpenResetModal) {
                    onOpenResetModal(activeModule);
                  } else if (onResetSection) {
                    onResetSection(activeModule);
                  }
                }}
                className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-red-50 text-stone-700 hover:text-red-700 hover:border-red-300 text-xs font-medium transition-all shadow-2xs cursor-pointer group shrink-0"
                title={`Reset ${activeModule} progress only for ${formattedSetBadge}`}
              >
                <RotateCcw className="w-3.5 h-3.5 text-stone-400 group-hover:text-red-600 transition-colors" />
                <span className="capitalize">Reset {activeModule}</span>
              </button>
            )}

            {/* General Granular Reset / Test Reset Button */}
            <button
              type="button"
              onClick={() => {
                if (onOpenResetModal) {
                  onOpenResetModal(
                    activeModule !== 'dashboard' && activeModule !== 'history' && activeModule !== 'vocab'
                      ? activeModule
                      : 'reading'
                  );
                } else {
                  onResetTest();
                }
              }}
              className="p-1.5 sm:p-2 rounded-lg text-stone-500 hover:text-red-600 hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
              title="Reset Section Progress or Entire Exam Set"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Module Navigation Tabs */}
        <nav
          aria-label="Exam sections"
          className="flex items-center justify-start gap-1 sm:gap-2 overflow-x-auto pb-2 -mx-3 px-3 sm:mx-0 sm:px-0 scrollbar-none"
        >
          {navItems.map((item) => {
            const isActive = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectModule(item.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.score !== undefined && item.score > 0 && (
                  <span
                    className={`ml-1 text-[11px] font-bold px-1.5 py-0.2 rounded ${
                      isActive ? 'bg-white/20 text-white' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    B{item.score.toFixed(1)}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
