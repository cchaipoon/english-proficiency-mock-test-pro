import React, { useState } from 'react';
import {
  X,
  RotateCcw,
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  Trash2,
} from 'lucide-react';
import { TestModule, ExamTrack } from '../types';
import {
  isGeneralTrainingSetId,
  formatExamSetBadge,
  formatExamSetLongLabel,
} from '../config/examCatalogConfig';

export interface ResetSectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmResetSection: (module: TestModule) => void;
  onConfirmResetEntireTest: () => void;
  examSetId: number;
  examSetTitle?: string;
  track?: ExamTrack;
  targetModule?: TestModule;
  bandScores: {
    listening?: number;
    reading?: number;
    writing?: number;
    speaking?: number;
  };
  hasModuleProgress?: {
    listening?: boolean;
    reading?: boolean;
    writing?: boolean;
    speaking?: boolean;
  };
}

export const ResetSectionModal: React.FC<ResetSectionModalProps> = ({
  isOpen,
  onClose,
  onConfirmResetSection,
  onConfirmResetEntireTest,
  examSetId,
  examSetTitle,
  track,
  targetModule = 'dashboard',
  bandScores,
  hasModuleProgress = {} as NonNullable<ResetSectionModalProps['hasModuleProgress']>,
}) => {
  const [selectedModule, setSelectedModule] = useState<TestModule | 'all'>(() => {
    if (targetModule && targetModule !== 'dashboard' && targetModule !== 'history') {
      return targetModule;
    }
    return 'reading';
  });

  const [confirmStep, setConfirmStep] = useState<boolean>(false);

  const isGT = isGeneralTrainingSetId(examSetId, track);
  const formattedSetBadge = formatExamSetBadge(examSetId, track);
  const formattedExamSetLabel = formatExamSetLongLabel(examSetId, track);

  // Sync selectedModule when targetModule changes on open
  React.useEffect(() => {
    if (isOpen) {
      if (targetModule && targetModule !== 'dashboard' && targetModule !== 'history') {
        setSelectedModule(targetModule);
      }
      setConfirmStep(false);
    }
  }, [isOpen, targetModule]);

  // Close modal on Escape key
  React.useEffect(() => {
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

  const moduleConfigs: Record<
    'listening' | 'reading' | 'writing' | 'speaking',
    {
      name: string;
      icon: React.ReactNode;
      color: string;
      desc: string;
      score?: number;
      hasProgress?: boolean;
    }
  > = {
    listening: {
      name: 'Listening',
      icon: <Headphones className="w-5 h-5 text-red-600" />,
      color: 'red',
      desc: 'Clears answers to 40 audio questions across Sections 1–4.',
      score: bandScores.listening,
      hasProgress: hasModuleProgress.listening || (bandScores.listening !== undefined && bandScores.listening > 0),
    },
    reading: {
      name: 'Reading',
      icon: <BookOpen className="w-5 h-5 text-blue-600" />,
      color: 'blue',
      desc: isGT
        ? 'Clears answers to 40 reading questions across Sections 1–3.'
        : 'Clears answers to 40 passage questions across Passages 1–3.',
      score: bandScores.reading,
      hasProgress: hasModuleProgress.reading || (bandScores.reading !== undefined && bandScores.reading > 0),
    },
    writing: {
      name: 'Writing',
      icon: <PenTool className="w-5 h-5 text-amber-600" />,
      color: 'amber',
      desc: 'Clears Task 1 & Task 2 written essays and on-device rubric evaluations.',
      score: bandScores.writing,
      hasProgress: hasModuleProgress.writing || (bandScores.writing !== undefined && bandScores.writing > 0),
    },
    speaking: {
      name: 'Speaking',
      icon: <Mic className="w-5 h-5 text-purple-600" />,
      color: 'purple',
      desc: 'Clears recorded responses and on-device assessment feedback for Parts 1–3.',
      score: bandScores.speaking,
      hasProgress: hasModuleProgress.speaking || (bandScores.speaking !== undefined && bandScores.speaking > 0),
    },
  };

  const handleExecuteReset = () => {
    if (selectedModule === 'all') {
      onConfirmResetEntireTest();
    } else {
      onConfirmResetSection(selectedModule);
    }
    onClose();
  };

  const activeConfig = selectedModule !== 'all' ? moduleConfigs[selectedModule] : null;

  return (
    <div
      id="reset-section-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-900/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-stone-200 overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-stone-900 text-white p-5 flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600/20 border border-red-500/30 flex items-center justify-center text-red-400 shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-red-400">
                  Granular Section Reset
                </span>
                <span className="text-[11px] text-stone-400">
                  {formattedSetBadge}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white leading-tight">
                Reset Progress for {formattedExamSetLabel}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-white hover:bg-stone-800 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Safety Notice */}
          <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-start gap-2.5 text-xs text-stone-700">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-emerald-900">Your past attempt history is safe: </span>
              Resetting a section only clears your in-progress answers and current scores for {formattedExamSetLabel}. Saved records in Progress History and all other exam sets will NOT be deleted.
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-stone-700 uppercase tracking-wide block">
              Choose which section to clear:
            </label>

            {/* Granular Module Options Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(['reading', 'listening', 'writing', 'speaking'] as const).map((modKey) => {
                const config = moduleConfigs[modKey];
                const isSelected = selectedModule === modKey;

                return (
                  <button
                    key={modKey}
                    type="button"
                    onClick={() => {
                      setSelectedModule(modKey);
                      setConfirmStep(false);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between space-y-2 ${
                      isSelected
                        ? 'border-red-600 bg-red-50/50 ring-1 ring-red-600/30'
                        : 'border-stone-200 hover:border-stone-300 bg-white hover:bg-stone-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {config.icon}
                        <span className="font-bold text-sm text-stone-900">{config.name}</span>
                      </div>
                      {config.score !== undefined && config.score > 0 ? (
                        <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-stone-100 text-stone-800 border border-stone-200">
                          Band {config.score.toFixed(1)}
                        </span>
                      ) : config.hasProgress ? (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                          In Progress
                        </span>
                      ) : (
                        <span className="text-[10px] text-stone-400">Empty</span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-500 leading-snug">{config.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reset Entire Exam Option */}
          <div className="pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => {
                setSelectedModule('all');
                setConfirmStep(false);
              }}
              className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                selectedModule === 'all'
                  ? 'border-red-600 bg-red-50/50 ring-1 ring-red-600/30'
                  : 'border-stone-200 hover:border-stone-300 bg-stone-50/50'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Trash2 className="w-4 h-4 text-stone-500" />
                <div>
                  <div className="font-bold text-xs text-stone-900">
                    Reset Entire {formattedExamSetLabel} (All 4 Modules)
                  </div>
                  <div className="text-[11px] text-stone-500">
                    Clears Listening, Reading, Writing, and Speaking simultaneously for this set.
                  </div>
                </div>
              </div>
              <span className="text-xs font-semibold text-stone-600 underline">Select</span>
            </button>
          </div>

          {/* Confirmation Description Card */}
          <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-950 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-amber-900">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
              <span>
                {selectedModule === 'all'
                  ? `Confirm full reset of ${formattedExamSetLabel}?`
                  : `Confirm reset of ${activeConfig?.name} Module for ${formattedExamSetLabel}?`}
              </span>
            </div>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              {selectedModule === 'all'
                ? `This will clear all 4 modules of ${formattedExamSetLabel}. Your overall band will reset to 0 until you retake sections. Saved records in Progress History are preserved.`
                : `This will clear only your ${activeConfig?.name} answers and band score for this exam set. The remaining 3 modules (and your past attempt history) will remain untouched.`}
            </p>
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-stone-50 border-t border-stone-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleExecuteReset}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>
              {selectedModule === 'all'
                ? `Reset Entire ${formattedExamSetLabel}`
                : `Reset ${activeConfig?.name} Section`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
