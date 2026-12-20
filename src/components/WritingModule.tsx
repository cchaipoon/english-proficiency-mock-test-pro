import React, { useState, useEffect, useRef } from 'react';
import {
  PenTool,
  Clock,
  Sparkles,
  Send,
  Award,
  CheckCircle,
  AlertTriangle,
  BookOpen,
  ArrowRight,
  TrendingUp,
  FileText,
  Lightbulb,
  CheckCircle2,
  RefreshCw,
  RotateCcw,
  Mail,
  Search,
  Copy,
  Check,
} from 'lucide-react';
import { mockWritingTasks } from '../data/mockData';
import { VOCAB_COACH_ENTRIES } from '../data/vocabCoachData';
import { WritingTask, WritingAssessment } from '../types';
import {
  evaluateWritingLocally,
  generateQuickFeedbackLocally,
} from '../utils/localEvaluator';
import { isGeneralTrainingSetId, formatExamSetBadge } from '../config/examCatalogConfig';

interface WritingModuleProps {
  onUpdateScore: (band: number, task1Band?: number, task2Band?: number) => void;
  tasks?: WritingTask[];
  track?: 'Academic' | 'General Training';
  examSetId?: number;
  examSetTitle?: string;
  onOpenExamSelector?: () => void;
  savedEssays?: { task1: string; task2: string };
  onSaveEssays?: (essays: { task1: string; task2: string }) => void;
  savedAssessments?: { task1?: WritingAssessment; task2?: WritingAssessment };
  onSaveAssessments?: (assessments: { task1?: WritingAssessment; task2?: WritingAssessment }) => void;
  onResetSection?: () => void;
  onOpenResetModal?: () => void;
}

export const WritingModule: React.FC<WritingModuleProps> = ({
  onUpdateScore,
  tasks,
  track,
  examSetId = 1,
  examSetTitle,
  onOpenExamSelector,
  savedEssays,
  onSaveEssays,
  savedAssessments,
  onSaveAssessments,
  onResetSection,
  onOpenResetModal,
}) => {
  const activeTasks = tasks || mockWritingTasks;
  const [activeTaskId, setActiveTaskId] = useState<'task1' | 'task2'>('task1');
  const [essays, setEssays] = useState<{ task1: string; task2: string }>(
    savedEssays || { task1: '', task2: '' }
  );
  const [assessments, setAssessments] = useState<{
    task1?: WritingAssessment;
    task2?: WritingAssessment;
  }>(savedAssessments || {});
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [quickFeedback, setQuickFeedback] = useState<string[]>([]);
  const [isQuickFeedbackLoading, setIsQuickFeedbackLoading] = useState<boolean>(false);
  const [showSynonymHelper, setShowSynonymHelper] = useState<boolean>(false);
  const [synonymQuery, setSynonymQuery] = useState<string>('');
  const [copiedWordId, setCopiedWordId] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{
    type: 'error' | 'warning' | 'info';
    text: string;
  } | null>(null);

  // Synchronize when examSetId changes
  const prevExamSetIdRef = useRef<number>(examSetId);
  useEffect(() => {
    if (prevExamSetIdRef.current !== examSetId) {
      prevExamSetIdRef.current = examSetId;
      setEssays(savedEssays || { task1: '', task2: '' });
      setAssessments(savedAssessments || {});
      setQuickFeedback([]);
      setBannerMessage(null);
      setActiveTaskId('task1');
    }
  }, [examSetId, savedEssays, savedAssessments]);

  // Granular Reset for Writing section
  const handleResetSection = () => {
    if (onOpenResetModal) {
      onOpenResetModal();
      return;
    }
    setEssays({ task1: '', task2: '' });
    setAssessments({});
    setQuickFeedback([]);
    setTask1TimeSec(20 * 60);
    setTask2TimeSec(40 * 60);
    setIsTimerRunning(false);
    if (onResetSection) {
      onResetSection();
    }
  };

  // Timers per task
  const [task1TimeSec, setTask1TimeSec] = useState<number>(20 * 60);
  const [task2TimeSec, setTask2TimeSec] = useState<number>(40 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  const currentTask: WritingTask = activeTasks.find((t) => t.id === activeTaskId) || activeTasks[0];
  const isGT =
    isGeneralTrainingSetId(examSetId, track) ||
    currentTask.type === 'general_task1_letter';
  const formattedSetBadge = formatExamSetBadge(examSetId, isGT ? 'General Training' : 'Academic');
  const currentEssay = essays[activeTaskId];
  const wordCount = currentEssay.trim().split(/\s+/).filter(Boolean).length;
  const paragraphCount = currentEssay.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;

  // Task countdown timer
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning) {
      interval = setInterval(() => {
        if (activeTaskId === 'task1') {
          setTask1TimeSec((prev) => (prev > 0 ? prev - 1 : 0));
        } else {
          setTask2TimeSec((prev) => (prev > 0 ? prev - 1 : 0));
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, activeTaskId]);

  const currentTimerSec = activeTaskId === 'task1' ? task1TimeSec : task2TimeSec;

  const formatTimer = (sec: number) => {
    const safeSec = Math.max(0, sec || 0);
    const m = Math.floor(safeSec / 60);
    const s = safeSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Calculate combined writing score (IELTS weighting: Task 1 = 33%, Task 2 = 67%)
  useEffect(() => {
    const t1 = assessments.task1?.overallBandScore;
    const t2 = assessments.task2?.overallBandScore;

    let overallWritingBand = 0;
    if (t1 && t2) {
      const weighted = t1 * 0.333 + t2 * 0.667;
      // Round to nearest 0.5
      overallWritingBand = Math.round(weighted * 2) / 2;
    } else if (t2) {
      overallWritingBand = t2;
    } else if (t1) {
      overallWritingBand = t1;
    }

    if (overallWritingBand > 0) {
      onUpdateScore(overallWritingBand, t1, t2);
    }
  }, [assessments, onUpdateScore]);

  // Request quick real-time suggestions (100% on-device, zero API cost)
  const handleQuickCoaching = async () => {
    if (wordCount < 15) {
      setBannerMessage({
        type: 'info',
        text: 'Write at least 15-20 words in the editor to receive real-time coaching suggestions.',
      });
      return;
    }

    setBannerMessage(null);
    setIsQuickFeedbackLoading(true);
    try {
      const resolvedTaskType =
        activeTaskId === 'task1' ? (isGT ? 'letter' : 'chart') : 'essay';
      const resolvedContext =
        activeTaskId === 'task1'
          ? isGT
            ? `General Training Task 1 Letter (${currentTask.letterStyle || 'Formal'})`
            : 'Academic Task 1 Report'
          : `${isGT ? 'General Training' : 'Academic'} Task 2 Essay`;

      await new Promise((resolve) => setTimeout(resolve, 180));
      const data = generateQuickFeedbackLocally({
        text: currentEssay,
        context: resolvedContext,
        testType: isGT ? 'General Training' : 'Academic',
        taskType: resolvedTaskType,
        letterStyle: currentTask.letterStyle,
      });
      setQuickFeedback(data.suggestions || []);
    } catch (e) {
      console.error(e);
      setQuickFeedback(['Ensure clear cohesive links between paragraphs and varied vocabulary.']);
    } finally {
      setIsQuickFeedbackLoading(false);
    }
  };

  // Evaluate full essay locally on-device (100% free, offline-ready, zero API cost)
  const handleSubmitEvaluation = async () => {
    if (wordCount < 20) {
      setBannerMessage({
        type: 'warning',
        text: 'Please write at least 20 words (or click "Load Sample High-Band Response" below) before submitting for evaluation.',
      });
      return;
    }

    setBannerMessage(null);
    setIsEvaluating(true);
    try {
      const resolvedTaskType =
        activeTaskId === 'task1' ? (isGT ? 'letter' : 'chart') : 'essay';

      await new Promise((resolve) => setTimeout(resolve, 250));
      const evaluationResult: WritingAssessment = evaluateWritingLocally({
        testType: isGT ? 'General Training' : 'Academic',
        taskType: resolvedTaskType,
        letterStyle: currentTask.letterStyle,
        letterBulletPoints: currentTask.letterBulletPoints,
        promptText: currentTask.prompt,
        essay: currentEssay,
        timingSeconds: (activeTaskId === 'task1' ? 20 * 60 : 40 * 60) - currentTimerSec,
        sampleBand8Response: currentTask.sampleBand8Response,
      });

      const nextAssessments = {
        ...assessments,
        [activeTaskId]: evaluationResult,
      };
      setAssessments(nextAssessments);
      if (onSaveAssessments) {
        onSaveAssessments(nextAssessments);
      }
    } catch (err: any) {
      setBannerMessage({
        type: 'error',
        text: err.message || 'Evaluation failed. Please try again.',
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  const handleEssayChange = (val: string) => {
    const nextEssays = {
      ...essays,
      [activeTaskId]: val,
    };
    setEssays(nextEssays);
    if (onSaveEssays) {
      onSaveEssays(nextEssays);
    }
  };

  // Sample answers for quick demo
  const loadSampleEssay = () => {
    if (activeTaskId === 'task1') {
      const sample =
        currentTask.sampleBand8Response ||
        `The provided bar chart compares the percentage of total electricity produced from renewable energy sources—specifically wind, solar, and hydroelectricity—across five European nations in 2015 alongside projected figures for 2025.

Overall, it is manifest that all five countries are anticipated to experience substantial increases in their renewable electricity shares over the ten-year period. Sweden maintained the leading position throughout both years, whereas the United Kingdom registered the most dramatic rate of expansion.

In 2015, Sweden generated the highest proportion of clean energy at 57%, followed by Spain at 35% and Italy at 33%. Germany produced 31% of its electricity sustainably, while the United Kingdom recorded the lowest baseline figure at exactly 25%.

By 2025, Sweden is projected to consolidate its dominance, escalating significantly to 74%. Spain is forecast to surge to 58%, remaining the second highest producer. Meanwhile, Germany and the United Kingdom are expected to achieve considerable growth, rising to 52% and 48% respectively, with the UK nearly doubling its original contribution. Finally, Italy will increase more moderately to reach 46% of total electricity production.`;
      const next = { ...essays, task1: sample };
      setEssays(next);
      if (onSaveEssays) onSaveEssays(next);
    } else {
      const sample =
        currentTask.sampleBand8Response ||
        `In the contemporary era, the proliferation of digital communications infrastructure and artificial intelligence has precipitated a seismic shift toward telecommuting. While some commentators argue that remote employment fractures organizational cohesion and stifles serendipitous collaboration, I firmly contend that flexible working arrangements substantially augment productivity and individual well-being when managed systematically.

On the one hand, proponents of traditional office environments emphasize the irreplaceable role of physical presence in cultivating corporate identity. When employees inhabit the same physical space, informal interactions—often referred to as 'water-cooler moments'—foster organic camaraderie, rapid conflict resolution, and trust. Furthermore, spontaneous creative brainstorming can occasionally prove more dynamic in person than across structured video conferences. For junior personnel in particular, continuous observation of seasoned colleagues provides implicit vocational mentoring that is notoriously difficult to replicate through digital channels.

Nevertheless, the tangible merits of telecommuting are profoundly compelling. Foremost among these is the eradication of daily commuting, which frequently consumes hours of stressful travel, draining cognitive stamina before the working day even commences. By working remotely, professionals can allocate saved hours toward rest, physical exercise, and family responsibilities, yielding superior work-life balance and noticeably lower burnout rates. Moreover, quantitative productivity studies frequently indicate that distraction-free home workstations allow for sustained deep focus on analytical tasks, free from frequent office disruptions.

In conclusion, while the potential loss of spontaneous social cohesion represents a legitimate concern, modern enterprise tools can readily mitigate this deficit through intentional hybrid schedules. Overall, telecommuting represents a progressive evolution in labor practices that fundamentally enriches worker autonomy and overall efficiency.`;
      const next = { ...essays, task2: sample };
      setEssays(next);
      if (onSaveEssays) onSaveEssays(next);
    }
  };

  const currentAssessment = assessments[activeTaskId];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Module Top Bar */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 text-xs font-bold rounded ${
                isGT ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
              }`}
            >
              {isGT ? 'General Training Writing Practice' : 'Academic Writing Practice'}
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
              {isGT
                ? 'Task 1 (Letter, 150w) & Task 2 (Essay, 250w)'
                : 'Task 1 (Report, 150w) & Task 2 (Essay, 250w)'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 mt-1">{currentTask.title}</h1>
          <p className="text-sm text-stone-600 mt-0.5">
            Evaluated locally on-device using the standardized TR / CC / LR / GRA 9-band practice rubric (100% free, zero API cost)
          </p>
        </div>

        {/* Task Switcher & Band Score Badge */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex bg-stone-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveTaskId('task1')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTaskId === 'task1'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              {isGT ? 'Task 1 (Letter)' : 'Task 1 (Report)'}
              {assessments.task1 && (
                <span className="ml-1 text-red-600 font-bold">
                  B{assessments.task1.overallBandScore.toFixed(1)}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTaskId('task2')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTaskId === 'task2'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-500 hover:text-stone-800'
              }`}
            >
              Task 2 (Essay)
              {assessments.task2 && (
                <span className="ml-1 text-red-600 font-bold">
                  B{assessments.task2.overallBandScore.toFixed(1)}
                </span>
              )}
            </button>
          </div>

          {/* Timer pill */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-50 border border-stone-200 text-xs">
            <Clock className="w-3.5 h-3.5 text-stone-500" />
            <span className="font-mono font-bold text-stone-800">{formatTimer(currentTimerSec)}</span>
            <button
              onClick={() => setIsTimerRunning(!isTimerRunning)}
              className="text-stone-500 hover:text-stone-900 underline font-semibold text-[11px] cursor-pointer"
            >
              {isTimerRunning ? 'Pause' : 'Start'}
            </button>
          </div>

          {/* Granular Section Reset Button */}
          <button
            type="button"
            onClick={handleResetSection}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-red-50 text-stone-600 hover:text-red-700 hover:border-red-300 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
            title="Reset essays and evaluations specifically for Writing section in Exam Set"
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-400 hover:text-red-600" />
            <span>Reset Section</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Prompt & Data on Left, Editor & Feedback on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Task Prompt & Chart Graphic */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                Practice Prompt & Materials
              </span>
              <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                Min. {currentTask.minimumWords} words
              </span>
            </div>

            <p className="text-sm font-medium text-stone-800 leading-relaxed whitespace-pre-line">
              {currentTask.prompt}
            </p>

            {/* Task 1 Bar Chart Visualizer with Y-Axis Scale Ticks & Always-Visible Value Labels */}
            {activeTaskId === 'task1' && currentTask.chartData && (() => {
              const chart = currentTask.chartData!;
              const datasets = chart.datasets || [];
              const allValues = datasets.flatMap((ds) => ds.data || []);
              const rawMax = allValues.length > 0 ? Math.max(...allValues) : 100;
              const isPercentUnit =
                typeof chart.unit === 'string' &&
                (chart.unit.includes('%') || chart.unit.toLowerCase().includes('percent'));
              const niceStep =
                rawMax <= 20
                  ? 5
                  : rawMax <= 50
                  ? 10
                  : rawMax <= 100
                  ? 20
                  : rawMax <= 250
                  ? 50
                  : Math.ceil(rawMax / 4 / 10) * 10;
              const yMax = Math.max(niceStep * 4, Math.ceil((rawMax * 1.12) / niceStep) * niceStep);
              const cappedYMax = isPercentUnit && rawMax <= 100 ? Math.min(100, Math.max(80, Math.ceil(rawMax / 20) * 20)) : yMax;
              const yTicks = [
                cappedYMax,
                Math.round(cappedYMax * 0.75),
                Math.round(cappedYMax * 0.5),
                Math.round(cappedYMax * 0.25),
                0,
              ];
              const formatValueLabel = (v: number) => (isPercentUnit ? `${v}%` : `${v}`);
              const barColorPalette = ['bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-purple-500'];

              return (
                <div className="mt-4 p-4 rounded-xl bg-stone-50 border border-stone-200 space-y-3">
                  <div className="text-center space-y-0.5">
                    <div className="text-xs font-bold text-stone-800">{chart.title}</div>
                    {chart.unit && (
                      <div className="text-[10px] font-medium text-stone-500">
                        Unit: {chart.unit}
                      </div>
                    )}
                  </div>

                  {/* Chart Plot Area with Y-Axis Scale & Horizontal Gridlines */}
                  <div className="w-full pt-4 pb-1">
                    <div className="flex items-stretch gap-2">
                      {/* Y-Axis Scale Ticks */}
                      <div className="w-9 h-44 flex flex-col justify-between items-end pr-1 text-[10px] font-mono text-stone-500 select-none shrink-0">
                        {yTicks.map((tick, tIdx) => (
                          <span key={tIdx} className="leading-none -translate-y-1">
                            {formatValueLabel(tick)}
                          </span>
                        ))}
                      </div>

                      {/* Plot Grid + Bars */}
                      <div className="relative flex-1 h-44 border-l border-b border-stone-300">
                        {/* Horizontal Gridlines */}
                        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
                          {yTicks.map((_, gIdx) => (
                            <div
                              key={gIdx}
                              className={`w-full ${
                                gIdx === yTicks.length - 1
                                  ? 'border-b border-transparent'
                                  : 'border-t border-dashed border-stone-200'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Grouped Bars with Always-Visible Value Labels */}
                        <div className="relative z-10 h-full flex items-end justify-around px-1.5">
                          {chart.labels.map((label, idx) => (
                            <div
                              key={`${label}_${idx}`}
                              className="h-full flex items-end justify-center gap-1 flex-1"
                            >
                              {datasets.map((ds, dsIdx) => {
                                const val = ds.data[idx] ?? 0;
                                const heightPct = Math.max(2, Math.min(100, (val / cappedYMax) * 100));
                                const fallbackBg = barColorPalette[dsIdx % barColorPalette.length];

                                return (
                                  <div
                                    key={`${ds.label}_${idx}`}
                                    className="h-full flex flex-col items-center justify-end"
                                  >
                                    <span className="text-[9px] font-mono font-bold text-stone-800 leading-none mb-1 whitespace-nowrap">
                                      {formatValueLabel(val)}
                                    </span>
                                    <div
                                      className={`w-4 sm:w-5 rounded-t transition-all ${
                                        ds.color ? '' : fallbackBg
                                      }`}
                                      style={{
                                        height: `${heightPct}%`,
                                        ...(ds.color ? { backgroundColor: ds.color } : {}),
                                      }}
                                      title={`${label} — ${ds.label}: ${formatValueLabel(val)}`}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* X-Axis Category Labels */}
                    <div className="flex items-start gap-2 mt-1.5">
                      <div className="w-9 shrink-0" />
                      <div className="flex-1 flex items-start justify-around px-1.5">
                        {chart.labels.map((label, idx) => (
                          <span
                            key={`${label}_x_${idx}`}
                            className="flex-1 text-[10px] font-semibold text-stone-700 text-center leading-tight px-0.5 break-words"
                          >
                            {label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Dynamic Legend */}
                  <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] font-medium text-stone-600">
                    {datasets.map((ds, dsIdx) => {
                      const fallbackBg = barColorPalette[dsIdx % barColorPalette.length];
                      return (
                        <div key={ds.label || dsIdx} className="flex items-center gap-1.5">
                          <span
                            className={`w-3 h-3 rounded ${ds.color ? '' : fallbackBg}`}
                            style={ds.color ? { backgroundColor: ds.color } : undefined}
                          />
                          <span>{ds.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* General Training Letter Structure Card */}
            {activeTaskId === 'task1' && currentTask.type === 'general_task1_letter' && (
              <div className="mt-4 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-4 h-4 text-emerald-600" />
                    <span>General Training Letter Structure</span>
                  </div>
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-[11px]">
                    {currentTask.letterStyle || 'Formal'} Letter
                  </span>
                </div>

                <div className="space-y-2 text-xs text-stone-700">
                  <div className="text-[11px] font-semibold text-stone-600">
                    Required Assessment Bullet Points:
                  </div>
                  {(currentTask.letterBulletPoints || []).map((bullet, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2 bg-white p-2 rounded-lg border border-emerald-100 text-xs shadow-2xs"
                    >
                      <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="text-stone-800 font-medium">{bullet}</span>
                    </div>
                  ))}
                </div>

                <div className="text-[11px] text-stone-600 pt-2 border-t border-emerald-100 flex flex-col gap-1">
                  <div>
                    <strong className="text-stone-700">Recommended Opening:</strong>{' '}
                    <span className="font-mono text-emerald-800 font-medium">
                      {currentTask.letterStyle === 'Informal'
                        ? "Dear [Friend's Name],"
                        : currentTask.letterStyle === 'Semi-Formal'
                        ? 'Dear Mr/Ms [Surname],'
                        : 'Dear Sir or Madam,'}
                    </span>
                  </div>
                  <div>
                    <strong className="text-stone-700">Recommended Sign-off:</strong>{' '}
                    <span className="font-mono text-emerald-800 font-medium">
                      {currentTask.letterStyle === 'Formal'
                        ? 'Yours faithfully, [Your Full Name]'
                        : currentTask.letterStyle === 'Semi-Formal'
                        ? 'Yours sincerely, [Your Name]'
                        : 'Warm regards / Best wishes, [Your Name]'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Quick Demo Pre-fill */}
            <div className="pt-2 flex items-center justify-between border-t border-stone-100">
              <span className="text-xs text-stone-500">Want to test evaluation instantly?</span>
              <button
                onClick={loadSampleEssay}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 underline cursor-pointer flex items-center gap-1"
              >
                <FileText className="w-3.5 h-3.5" />
                Load Sample High-Band Response
              </button>
            </div>
          </div>

          {/* Real-time Coaching Tips Box */}
          {quickFeedback.length > 0 && (
            <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                Real-Time Drafting Tips
              </div>
              <ul className="text-xs text-stone-700 space-y-1.5 list-disc list-inside">
                {quickFeedback.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Right Column: Writing Canvas & Evaluation */}
        <div className="lg:col-span-7 space-y-5">
          {bannerMessage && (
            <div
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 text-xs animate-fadeIn ${
                bannerMessage.type === 'error'
                  ? 'bg-red-50 border-red-200 text-red-800'
                  : bannerMessage.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-current" />
                <span className="font-medium">{bannerMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setBannerMessage(null)}
                className="font-bold hover:opacity-75 cursor-pointer ml-2 text-xs"
              >
                ✕
              </button>
            </div>
          )}

          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            {/* Live Metrics Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
              <div className="flex items-center gap-4 text-xs font-medium">
                <div>
                  <span className="text-stone-500">Words: </span>
                  <span
                    className={`font-bold ${
                      wordCount >= currentTask.minimumWords ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {wordCount} / {currentTask.minimumWords}
                  </span>
                </div>
                <div className="h-4 w-px bg-stone-200" />
                <div>
                  <span className="text-stone-500">Paragraphs: </span>
                  <span className="font-bold text-stone-800">{paragraphCount}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowSynonymHelper(!showSynonymHelper)}
                  className={`flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    showSynonymHelper
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'border-stone-200 text-stone-700 hover:bg-stone-50'
                  }`}
                  title="Offline Band 7–9 Synonym & Collocation Helper (zero API cost)"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Synonym Helper</span>
                </button>

                <button
                  onClick={handleQuickCoaching}
                  disabled={isQuickFeedbackLoading}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  {isQuickFeedbackLoading ? 'Analyzing...' : 'Live Coaching'}
                </button>

                <button
                  onClick={handleSubmitEvaluation}
                  disabled={isEvaluating}
                  className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                >
                  {isEvaluating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Evaluating...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Evaluate Response (Free)
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Offline Synonym & Collocation Helper Drawer */}
            {showSynonymHelper && (
              <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-bold text-blue-900">
                    Offline Band 7–9 Synonym &amp; Collocation Helper
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {['go up', 'worse', 'important', 'reduce', 'bad', 'fix'].map((pill) => (
                      <button
                        key={pill}
                        type="button"
                        onClick={() => setSynonymQuery(pill)}
                        className="px-2 py-0.5 rounded-md bg-white border border-blue-200 text-[10px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        {pill}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={synonymQuery}
                    onChange={(e) => setSynonymQuery(e.target.value)}
                    placeholder="Type an overused word (e.g. 'go up', 'important', 'make worse', 'tell me soon')..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-blue-200 bg-white text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>

                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {VOCAB_COACH_ENTRIES.filter((entry) => {
                    const q = synonymQuery.trim().toLowerCase();
                    if (!q) return entry.modules.includes('Writing');
                    return (
                      entry.basicWord.toLowerCase().includes(q) ||
                      entry.targetWord.toLowerCase().includes(q) ||
                      entry.synonyms.some((s) => s.toLowerCase().includes(q)) ||
                      entry.collocations.some((c) => c.toLowerCase().includes(q))
                    );
                  })
                    .slice(0, 6)
                    .map((entry) => (
                      <div
                        key={entry.id}
                        className="bg-white rounded-lg border border-blue-100 p-2.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="line-through text-stone-400">{entry.basicWord}</span>
                            <span className="text-stone-400">→</span>
                            <span className="font-bold text-stone-900">{entry.targetWord}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                              {entry.synonyms.slice(0, 3).join(', ')}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                navigator.clipboard?.writeText(entry.targetWord);
                                setCopiedWordId(entry.id);
                                setTimeout(() => setCopiedWordId(null), 1500);
                              } catch {
                                // ignore clipboard restrictions
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700 text-[10px] font-semibold cursor-pointer shrink-0"
                            title="Copy word"
                          >
                            {copiedWordId === entry.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                        <div className="text-[11px] text-stone-600">
                          <span className="font-semibold text-stone-700">Collocations:</span>{' '}
                          {entry.collocations.join(' • ')}
                        </div>
                        <div className="text-[11px] text-stone-500 italic">
                          {entry.howToUse}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Essay Textarea */}
            <textarea
              value={currentEssay}
              onChange={(e) => handleEssayChange(e.target.value)}
              rows={14}
              placeholder={`Write your response here... (Minimum ${currentTask.minimumWords} words)`}
              className="w-full p-4 rounded-xl border border-stone-200 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 text-sm leading-relaxed outline-none resize-y font-sans text-stone-900"
            />
          </div>

          {/* On-Device Rubric Assessment Results */}
          {currentAssessment && (
            <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-6">
              {/* Overall Assessment Banner */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-br from-stone-900 to-stone-800 text-white">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        currentAssessment.isFallback ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {currentAssessment.isFallback
                        ? currentAssessment.evaluationMode || 'Automated Rule-Based Estimate (Offline/Fallback Mode)'
                        : 'FREE ON-DEVICE RUBRIC ASSESSMENT'}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-stone-200">
                      Unofficial Band 9-Scale Practice Assessment
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mt-0.5">
                    {activeTaskId.toUpperCase()} Estimated Band Score: {currentAssessment.overallBandScore.toFixed(1)}
                  </h3>
                  <p className="text-xs text-stone-300 mt-1 max-w-lg">
                    {currentAssessment.detailedAnalysis}
                  </p>
                </div>
                <div className="text-center bg-white/10 px-4 py-2 rounded-xl backdrop-blur-xs shrink-0 self-center sm:self-auto">
                  <div className="text-[10px] text-stone-300 uppercase tracking-wider font-semibold">
                    Estimated Band
                  </div>
                  <div className="text-3xl font-black text-amber-400">
                    {currentAssessment.overallBandScore.toFixed(1)}
                  </div>
                </div>
              </div>

              {/* 4 Standardized Criteria Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Task Achievement */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">
                      {activeTaskId === 'task1' ? 'Task Achievement' : 'Task Response'}
                    </span>
                    <span className="text-sm font-black text-red-600">
                      Band {currentAssessment.taskAchievementScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {currentAssessment.taskAchievementFeedback}
                  </p>
                </div>

                {/* 2. Coherence and Cohesion */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">Coherence & Cohesion</span>
                    <span className="text-sm font-black text-red-600">
                      Band {currentAssessment.coherenceCohesionScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {currentAssessment.coherenceCohesionFeedback}
                  </p>
                </div>

                {/* 3. Lexical Resource */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">Lexical Resource</span>
                    <span className="text-sm font-black text-red-600">
                      Band {currentAssessment.lexicalResourceScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {currentAssessment.lexicalResourceFeedback}
                  </p>
                </div>

                {/* 4. Grammatical Range and Accuracy */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">Grammatical Range & Acc.</span>
                    <span className="text-sm font-black text-red-600">
                      Band {currentAssessment.grammaticalRangeScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {currentAssessment.grammaticalRangeFeedback}
                  </p>
                </div>
              </div>

              {/* Strengths and Improvements */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-emerald-800 flex items-center gap-1.5 uppercase tracking-wider">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" /> Strengths Identified
                  </h4>
                  <ul className="text-xs text-stone-700 space-y-1.5 list-disc list-inside">
                    {currentAssessment.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-amber-800 flex items-center gap-1.5 uppercase tracking-wider">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Key Improvements Needed
                  </h4>
                  <ul className="text-xs text-stone-700 space-y-1.5 list-disc list-inside">
                    {currentAssessment.keyImprovements.map((imp, idx) => (
                      <li key={idx}>{imp}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Vocabulary Upgrades Table */}
              {currentAssessment.vocabularyEnhancements.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                    Lexical Resource Upgrades (Collocations & Precision)
                  </h4>
                  <div className="border border-stone-200 rounded-xl overflow-hidden text-xs">
                    <div className="grid grid-cols-3 bg-stone-100 p-2.5 font-bold text-stone-700">
                      <div>Your Phrase</div>
                      <div>Band 8.0+ Alternative</div>
                      <div>Academic Usage Tip</div>
                    </div>
                    {currentAssessment.vocabularyEnhancements.map((v, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-3 p-2.5 border-t border-stone-200 hover:bg-stone-50 transition-colors"
                      >
                        <div className="text-red-700 font-medium line-through">
                          {v.originalWordOrPhrase}
                        </div>
                        <div className="text-emerald-700 font-bold">{v.suggestedUpgrade}</div>
                        <div className="text-stone-600">{v.explanation}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Model Band 8.5 Sample Answer */}
              {currentAssessment.sampleBand8Response && (
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2">
                  <h4 className="text-xs font-bold text-stone-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <Award className="w-3.5 h-3.5 text-amber-600" /> Reference High-Band (8.5+) Sample Response
                  </h4>
                  <p className="text-xs text-stone-700 leading-relaxed whitespace-pre-wrap">
                    {currentAssessment.sampleBand8Response}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
