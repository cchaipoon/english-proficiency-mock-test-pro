import React, { useState } from 'react';
import {
  Headphones,
  BookOpen,
  PenTool,
  Mic,
  Target,
  Save,
  ArrowRight,
  Compass,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import { TestModule, TestAttemptRecord, UserTargetScores, ExamTrack } from '../types';
import { getCEFRLevel } from '../utils/ieltsScoring';
import { WeaknessReport } from './WeaknessReport';
import { SupportSection } from './SupportSection';
import {
  TOTAL_SET_COUNT,
  isGeneralTrainingSetId,
  formatExamSetLongLabel,
} from '../config/examCatalogConfig';

interface BandScoreDashboardProps {
  onNavigateModule: (mod: TestModule) => void;
  scores: {
    listening?: { raw: number; max: number; band: number };
    reading?: { raw: number; max: number; band: number };
    writing?: { task1Band?: number; task2Band?: number; overallBand: number };
    speaking?: { overallBand: number };
  };
  overallBand: number;
  onSaveAttempt: () => void;
  targetScores: UserTargetScores;
  onUpdateTargetScores: (targets: UserTargetScores) => void;
  examSetId?: number;
  examSetTitle?: string;
  track?: ExamTrack;
  onOpenExamSelector?: () => void;
  attempts?: TestAttemptRecord[];
  onLoadSampleAttempts?: () => void;
}

export const BandScoreDashboard: React.FC<BandScoreDashboardProps> = ({
  onNavigateModule,
  scores,
  overallBand,
  onSaveAttempt,
  targetScores,
  onUpdateTargetScores,
  examSetId = 1,
  examSetTitle,
  track,
  onOpenExamSelector,
  attempts = [],
  onLoadSampleAttempts,
}) => {
  const [isSaved, setIsSaved] = useState(false);
  const [showTargetModal, setShowTargetModal] = useState(false);

  const isGT = isGeneralTrainingSetId(examSetId, track);
  const formattedSetBadge = formatExamSetLongLabel(examSetId, track);

  const cefr = overallBand > 0 ? getCEFRLevel(overallBand) : null;

  const handleSave = () => {
    onSaveAttempt();
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const sections = [
    {
      id: 'listening' as TestModule,
      title: 'Listening',
      icon: <Headphones className="w-5 h-5 text-red-600" />,
      band: scores.listening?.band,
      raw: scores.listening ? `${scores.listening.raw} / ${scores.listening.max}` : 'Not tested',
      target: targetScores.targetListening,
      description: '4 Sections • Form completion, Multiple choice & Notes',
      color: 'border-red-200 bg-red-50/40 text-red-700',
    },
    {
      id: 'reading' as TestModule,
      title: 'Reading',
      icon: <BookOpen className="w-5 h-5 text-blue-600" />,
      band: scores.reading?.band,
      raw: scores.reading ? `${scores.reading.raw} / ${scores.reading.max}` : 'Not tested',
      target: targetScores.targetReading,
      description: isGT
        ? '3 GT Reading Sections • Social, Workplace & General Texts'
        : '3 Academic Passages • True/False/NG & Analytical MCQs',
      color: 'border-blue-200 bg-blue-50/40 text-blue-700',
    },
    {
      id: 'writing' as TestModule,
      title: 'Writing',
      icon: <PenTool className="w-5 h-5 text-amber-600" />,
      band: scores.writing?.overallBand,
      raw: scores.writing
        ? `T1: B${scores.writing.task1Band || '-'} | T2: B${scores.writing.task2Band || '-'}`
        : 'Not tested',
      target: targetScores.targetWriting,
      description: isGT
        ? 'Task 1 (Letter, 150w) & Task 2 (Discursive Essay, 250w)'
        : 'Task 1 (Report, 150w) & Task 2 (Discursive Essay, 250w)',
      color: 'border-amber-200 bg-amber-50/40 text-amber-700',
    },
    {
      id: 'speaking' as TestModule,
      title: 'Speaking',
      icon: <Mic className="w-5 h-5 text-purple-600" />,
      band: scores.speaking?.overallBand,
      raw: scores.speaking?.overallBand ? `Band ${scores.speaking.overallBand.toFixed(1)}` : 'Not tested',
      target: targetScores.targetSpeaking,
      description: 'Parts 1, 2 (Cue Card) & 3 Analytical Discussion',
      color: 'border-purple-200 bg-purple-50/40 text-purple-700',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Hero Overview Card */}
      <div className="bg-gradient-to-br from-stone-900 via-stone-850 to-stone-950 text-white rounded-3xl p-6 sm:p-8 border border-stone-800 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mt-12 -mr-12 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                100% FREE • ON-DEVICE BAND ESTIMATE
              </span>
              <span className="text-xs text-stone-400">Standardized 9-Band Rubric • Unofficial Practice Assessment</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Candidate Performance Dashboard
            </h1>
            <p className="text-sm text-stone-300 leading-relaxed">
              Real-time unofficial band score estimates across all 4 practice components. Calculated using
              standardized 9-band fractional rounding rules (.25 and .75 round up).
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={handleSave}
                disabled={overallBand === 0}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors shadow-sm disabled:opacity-40 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                {isSaved ? 'Attempt Saved!' : 'Save Attempt to History'}
              </button>

              <button
                onClick={() => setShowTargetModal(!showTargetModal)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium border border-stone-700 cursor-pointer"
              >
                <Target className="w-3.5 h-3.5 text-amber-400" />
                Target: Band {targetScores.targetOverall.toFixed(1)}
              </button>

              {onOpenExamSelector && (
                <button
                  type="button"
                  onClick={onOpenExamSelector}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium border border-stone-700 cursor-pointer group"
                  title={`Switch to another of the ${TOTAL_SET_COUNT.toLocaleString()} practice test sets`}
                >
                  <Layers className="w-3.5 h-3.5 text-blue-400 group-hover:rotate-12 transition-transform" />
                  <span>{formattedSetBadge}</span>
                  <span className="text-stone-400 text-[11px]">▾ {TOTAL_SET_COUNT.toLocaleString()} Sets</span>
                </button>
              )}

              <a
                href="#weakness-report-container"
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-medium border border-stone-700 cursor-pointer"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                <span>Weakness Report</span>
              </a>
            </div>
          </div>

          {/* Large Overall Band Badge */}
          <div className="flex flex-col items-center bg-stone-800/80 backdrop-blur-md border border-stone-700/80 p-6 rounded-2xl shrink-0 self-stretch sm:self-auto text-center min-w-[200px]">
            <span className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
              Estimated Overall Band
            </span>
            <div className="text-5xl font-black text-amber-400 my-1 tracking-tight">
              {overallBand > 0 ? overallBand.toFixed(1) : '--'}
            </div>
            {cefr ? (
              <div className="space-y-0.5">
                <div className="text-sm font-bold text-white">
                  CEFR {cefr.level}
                </div>
                <div className="text-xs text-stone-400">{cefr.descriptor}</div>
              </div>
            ) : (
              <div className="text-xs text-stone-400">Complete modules below</div>
            )}
          </div>
        </div>
      </div>

      {/* Target Planner Editor (Collapsible) */}
      {showTargetModal && (
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-2">
            <h3 className="text-sm font-bold text-stone-900 flex items-center gap-1.5">
              <Target className="w-4 h-4 text-red-600" />
              Custom Target Band Score Planner
            </h3>
            <span className="text-xs text-stone-500">Align with university or visa requirements</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Overall Target', key: 'targetOverall' as const },
              { label: 'Listening', key: 'targetListening' as const },
              { label: 'Reading', key: 'targetReading' as const },
              { label: 'Writing', key: 'targetWriting' as const },
              { label: 'Speaking', key: 'targetSpeaking' as const },
            ].map((item) => (
              <div key={item.key} className="space-y-1">
                <label className="text-xs font-semibold text-stone-700">{item.label}</label>
                <select
                  value={targetScores[item.key]}
                  onChange={(e) =>
                    onUpdateTargetScores({
                      ...targetScores,
                      [item.key]: parseFloat(e.target.value),
                    })
                  }
                  className="w-full p-2 rounded-lg border border-stone-300 text-xs font-bold text-stone-800 bg-stone-50"
                >
                  {[5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((b) => (
                    <option key={b} value={b}>
                      Band {b.toFixed(1)}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4 Section Score Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {sections.map((sec) => {
          const hasScore = sec.band !== undefined && sec.band > 0;
          const delta = hasScore ? sec.band! - sec.target : null;

          return (
            <div
              key={sec.id}
              className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm hover:border-stone-300 transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-stone-100 border border-stone-200">
                      {sec.icon}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">{sec.title}</h3>
                      <div className="text-[11px] text-stone-500">{sec.raw}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-black text-stone-900">
                      {hasScore ? sec.band!.toFixed(1) : '--'}
                    </div>
                    <div className="text-[10px] text-stone-400 uppercase font-semibold">
                      Target {sec.target.toFixed(1)}
                    </div>
                  </div>
                </div>

                <p className="text-xs text-stone-600">{sec.description}</p>

                {/* Progress bar towards target */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[10px] font-semibold text-stone-500">
                    <span>Current vs Target</span>
                    {hasScore && delta !== null && (
                      <span className={delta >= 0 ? 'text-emerald-600 font-bold' : 'text-amber-600'}>
                        {delta >= 0 ? `+${delta.toFixed(1)} Met!` : `${delta.toFixed(1)} gap`}
                      </span>
                    )}
                  </div>
                  <div className="w-full h-1.5 bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${
                        !hasScore
                          ? 'bg-transparent'
                          : sec.band! >= sec.target
                          ? 'bg-emerald-500'
                          : 'bg-red-500'
                      }`}
                      style={{
                        width: `${hasScore ? Math.min(100, (sec.band! / 9) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <button
                onClick={() => onNavigateModule(sec.id)}
                className="mt-4 w-full py-2 px-3 rounded-xl border border-stone-200 hover:bg-stone-50 text-xs font-bold text-stone-700 flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <span>{hasScore ? 'Review Test' : 'Start Test'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Weakness Report: Current Exam Set vs Historical Average */}
      <WeaknessReport
        currentScores={scores}
        currentOverallBand={overallBand}
        attempts={attempts}
        targetScores={targetScores}
        examSetId={examSetId}
        examSetTitle={examSetTitle}
        track={track}
        onNavigateModule={onNavigateModule}
        onSaveCurrentAttempt={handleSave}
        onLoadSampleAttempts={onLoadSampleAttempts}
      />

      {/* Personalized Improvement Strategy */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-red-600" />
            <div>
              <h2 className="text-base font-bold text-stone-900">
                Actionable Band Score Advancement Roadmap
              </h2>
              <p className="text-xs text-stone-500">
                Key strategies to elevate your performance to the next band level
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
            Target: Band {targetScores.targetOverall.toFixed(1)}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Listening Strategy */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-800">
              <Headphones className="w-4 h-4 text-red-600" />
              Listening Strategy (Target Band {targetScores.targetListening.toFixed(1)})
            </div>
            <p className="text-stone-600 leading-relaxed">
              Focus on Section 3 and 4 academic discussions. Train your ear for signpost markers
              (e.g., "Turning now to...", "Contrary to earlier hypotheses...") which reliably herald
              the correct answer. In spelling, double check plural suffixes and UK vs US spelling conventions.
            </p>
          </div>

          {/* Reading Strategy */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-800">
              <BookOpen className="w-4 h-4 text-blue-600" />
              Reading Strategy (Target Band {targetScores.targetReading.toFixed(1)})
            </div>
            <p className="text-stone-600 leading-relaxed">
              {isGT
                ? 'In True/False/Not Given questions, never assume external knowledge. If a notice or text neither confirms nor directly contradicts a statement, it is "Not Given". Finish Section 1 in ~15–18 minutes so you have 22+ minutes for the longer Section 3 text.'
                : 'In True/False/Not Given questions, never assume external knowledge. If the passage neither confirms nor directly contradicts a statement, it is rigorously "Not Given". Target 18 minutes on Passage 1 so you have 22+ minutes for the dense conceptual arguments in Passage 3.'}
            </p>
          </div>

          {/* Writing Strategy */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-800">
              <PenTool className="w-4 h-4 text-amber-600" />
              Writing Strategy (Target Band {targetScores.targetWriting.toFixed(1)})
            </div>
            <p className="text-stone-600 leading-relaxed">
              Task 2 carries twice the weighting of Task 1. Always provide an unequivocal thesis statement
              in paragraph 1. To reach Band 7.5+, utilize sophisticated complex structures (e.g. inverted
              conditionals "Were governments to intervene...", participle clauses) rather than simple coordinators.
            </p>
          </div>

          {/* Speaking Strategy */}
          <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-stone-800">
              <Mic className="w-4 h-4 text-purple-600" />
              Speaking Strategy (Target Band {targetScores.targetSpeaking.toFixed(1)})
            </div>
            <p className="text-stone-600 leading-relaxed">
              In Part 2, utilize your 1-minute prep time strictly to jot down uncommon collocations and
              story anchor points rather than full sentences. In Part 3, avoid simplistic answers; frame
              arguments from multiple societal perspectives ("Economically speaking...", "From a cultural vantage point...").
            </p>
          </div>
        </div>
      </div>

      {/* Voluntary Creator Support & Buy Me a Coffee */}
      <SupportSection />
    </div>
  );
};
