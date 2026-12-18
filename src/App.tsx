import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Coffee } from 'lucide-react';
import { Header } from './components/Header';
import { BandScoreDashboard } from './components/BandScoreDashboard';
import { OfflineIndicator } from './components/OfflineIndicator';
import { TestModule, TestAttemptRecord, UserTargetScores, IELTSExamSet, ExamSetState, VocabFlashcard } from './types';
import { calculateOverallBandScore, getCEFRLevel } from './utils/ieltsScoring';
import { getExamSet } from './data/examSetsData';
import { getBuyMeACoffeeUrl } from './config/supportConfig';
import {
  ACADEMIC_SET_COUNT,
  GT_SET_COUNT,
  TOTAL_SET_COUNT,
  LEGAL_DISCLAIMER_TEXT,
  clampExamSetId,
  isGeneralTrainingSetId,
} from './config/examCatalogConfig';
import {
  DEFAULT_TARGET_SCORES,
  safeParseExamStates,
  safeParseTargetScores,
  safeParseAttempts,
  hasNonEmptyExamState,
  exportProgressBackupJson,
  parseProgressBackupJson,
} from './utils/progressStorage';
import {
  loadVocabCards,
  saveVocabCards,
  upsertVocabCard,
  reviewVocabCard,
} from './utils/vocabStorage';

const ListeningModule = lazy(() =>
  import('./components/ListeningModule').then((m) => ({ default: m.ListeningModule }))
);
const ReadingModule = lazy(() =>
  import('./components/ReadingModule').then((m) => ({ default: m.ReadingModule }))
);
const WritingModule = lazy(() =>
  import('./components/WritingModule').then((m) => ({ default: m.WritingModule }))
);
const SpeakingModule = lazy(() =>
  import('./components/SpeakingModule').then((m) => ({ default: m.SpeakingModule }))
);
const ProgressHistory = lazy(() =>
  import('./components/ProgressHistory').then((m) => ({ default: m.ProgressHistory }))
);
const VocabDeckModule = lazy(() =>
  import('./components/VocabDeckModule').then((m) => ({ default: m.VocabDeckModule }))
);
const ExamSetSelectorModal = lazy(() =>
  import('./components/ExamSetSelectorModal').then((m) => ({ default: m.ExamSetSelectorModal }))
);
const ResetSectionModal = lazy(() =>
  import('./components/ResetSectionModal').then((m) => ({ default: m.ResetSectionModal }))
);
const RandomTestModal = lazy(() =>
  import('./components/RandomTestModal').then((m) => ({ default: m.RandomTestModal }))
);

const ModuleLoadingFallback: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-3 text-stone-500"
  >
    <div className="w-8 h-8 rounded-full border-2 border-stone-300 border-t-red-600 animate-spin" />
    <span className="text-sm font-medium">Loading practice module...</span>
  </div>
);

export default function App() {
  const [activeModule, setActiveModule] = useState<TestModule>('dashboard');

  // 1,000 Exam Sets Management (500 Academic + 500 General Training)
  const [selectedExamSetId, setSelectedExamSetId] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ielts_selected_exam_set');
      const parsed = saved ? parseInt(saved, 10) : 1;
      return !isNaN(parsed) && parsed >= 1 && parsed <= TOTAL_SET_COUNT ? parsed : 1;
    } catch {
      return 1;
    }
  });

  const [isExamModalOpen, setIsExamModalOpen] = useState<boolean>(false);
  const [isRandomModalOpen, setIsRandomModalOpen] = useState<boolean>(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState<boolean>(false);
  const [resetModalTarget, setResetModalTarget] = useState<TestModule>('reading');
  const [resetKeys, setResetKeys] = useState<{
    listening: number;
    reading: number;
    writing: number;
    speaking: number;
  }>({
    listening: 0,
    reading: 0,
    writing: 0,
    speaking: 0,
  });

  // Persistence for user responses and scores per exam set
  const [examSetStates, setExamSetStates] = useState<Record<number, ExamSetState>>(() => {
    try {
      return safeParseExamStates(localStorage.getItem('ielts_exam_sets_state'));
    } catch {
      return {};
    }
  });

  // Materialized active exam set (1 of 1,000)
  const currentExamSet: IELTSExamSet = useMemo(() => {
    return getExamSet(selectedExamSetId);
  }, [selectedExamSetId]);

  // Active section band scores for the currently selected test set
  const [scores, setScores] = useState<{
    listening?: { raw: number; max: number; band: number };
    reading?: { raw: number; max: number; band: number };
    writing?: { task1Band?: number; task2Band?: number; overallBand: number };
    speaking?: { overallBand: number };
  }>(() => {
    try {
      const parsed = safeParseExamStates(localStorage.getItem('ielts_exam_sets_state'));
      const selectedId = localStorage.getItem('ielts_selected_exam_set');
      const id = selectedId ? parseInt(selectedId, 10) : 1;
      if (Number.isInteger(id) && parsed[id]?.scores) return parsed[id].scores;
      return {};
    } catch {
      return {};
    }
  });

  // Real-time Overall Band Score
  const [overallBand, setOverallBand] = useState<number>(0);

  // Exam Full Session Timer (default 2 hrs 45 mins = 165 mins)
  const [timeRemainingSeconds, setTimeRemainingSeconds] = useState<number>(165 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState<boolean>(false);

  // Target scores persistence
  const [targetScores, setTargetScores] = useState<UserTargetScores>(() => {
    try {
      return safeParseTargetScores(localStorage.getItem('ielts_target_scores'));
    } catch {
      return DEFAULT_TARGET_SCORES;
    }
  });

  // Past test attempt history
  const [attempts, setAttempts] = useState<TestAttemptRecord[]>(() => {
    try {
      return safeParseAttempts(localStorage.getItem('ielts_attempt_history'));
    } catch {
      return [];
    }
  });

  // Personal Vocabulary & Mistake Flashcard Deck (100% local, zero API cost)
  const [vocabCards, setVocabCards] = useState<VocabFlashcard[]>(() => loadVocabCards());

  const handleSaveVocabCard = useCallback(
    (input: {
      term: string;
      source: VocabFlashcard['source'];
      promptContext?: string;
      correctionOrUpgrade?: string;
      explanation?: string;
      examSetId?: number;
    }) => {
      setVocabCards((prev) => upsertVocabCard(prev, input));
    },
    []
  );

  const handleReviewVocabCard = useCallback((cardId: string, rating: 'again' | 'good' | 'easy') => {
    setVocabCards((prev) => {
      const next = prev.map((c) => (c.id === cardId ? reviewVocabCard(c, rating) : c));
      saveVocabCards(next);
      return next;
    });
  }, []);

  const handleDeleteVocabCard = useCallback((cardId: string) => {
    setVocabCards((prev) => {
      const next = prev.filter((c) => c.id !== cardId);
      saveVocabCards(next);
      return next;
    });
  }, []);

  const handleClearVocabCards = useCallback(() => {
    setVocabCards([]);
    saveVocabCards([]);
  }, []);

  // Calculate overall band whenever any sub-score changes
  useEffect(() => {
    const calculated = calculateOverallBandScore([
      scores.listening?.band,
      scores.reading?.band,
      scores.writing?.overallBand,
      scores.speaking?.overallBand,
    ]);
    setOverallBand(calculated);
  }, [scores]);

  // Exam session timer effect
  useEffect(() => {
    let interval: any = null;
    if (isTimerRunning && timeRemainingSeconds > 0) {
      interval = setInterval(() => {
        setTimeRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeRemainingSeconds]);

  // Target scores updater
  const handleUpdateTargetScores = (newTargets: UserTargetScores) => {
    setTargetScores(newTargets);
    try {
      localStorage.setItem('ielts_target_scores', JSON.stringify(newTargets));
    } catch (e) {
      console.error(e);
    }
  };

  // Helper to persist exam set state (omits untouched empty sets to conserve browser storage across 1,000 sets)
  const updateActiveExamState = useCallback(
    (updater: (prev: ExamSetState) => ExamSetState) => {
      setExamSetStates((prev) => {
        const existing = prev[selectedExamSetId];
        const current: ExamSetState = existing || {
          scores: {},
          listeningAnswers: {},
          readingAnswers: {},
          writingEssays: { task1: '', task2: '' },
          speakingResponses: {},
        };
        const nextState = updater(current);
        const hasContent = hasNonEmptyExamState(nextState);
        if (!hasContent && !existing) {
          return prev;
        }
        const nextAll = { ...prev };
        if (hasContent) {
          nextAll[selectedExamSetId] = nextState;
        } else {
          delete nextAll[selectedExamSetId];
        }
        try {
          localStorage.setItem('ielts_exam_sets_state', JSON.stringify(nextAll));
        } catch (e) {
          console.error(e);
        }
        return nextAll;
      });
    },
    [selectedExamSetId]
  );

  // Sync scores changes to examSetStates
  useEffect(() => {
    updateActiveExamState((prev) => ({
      ...prev,
      scores,
    }));
  }, [scores, updateActiveExamState]);

  // Switch to another exam set (1 to 1,000)
  const handleSelectExamSet = (id: number) => {
    const safeId = clampExamSetId(id);
    setSelectedExamSetId(safeId);
    try {
      localStorage.setItem('ielts_selected_exam_set', safeId.toString());
    } catch (e) {
      console.error(e);
    }
    const targetState = examSetStates[safeId];
    if (targetState?.scores) {
      setScores(targetState.scores);
    } else {
      setScores({});
    }
  };

  // Save attempt to history
  const handleSaveAttempt = () => {
    if (overallBand === 0) return;

    const cefr = getCEFRLevel(overallBand);
    const newRecord: TestAttemptRecord = {
      id: `attempt_${Date.now()}`,
      timestamp: new Date().toISOString(),
      overallBand,
      cefrLevel: cefr.level,
      examSetId: selectedExamSetId,
      scores: {
        listening: scores.listening,
        reading: scores.reading,
        writing: scores.writing,
        speaking: scores.speaking,
      },
    };

    const updated = [newRecord, ...attempts];
    setAttempts(updated);
    try {
      localStorage.setItem('ielts_attempt_history', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  // Preload realistic past attempt records for benchmarking & weakness analysis
  const handleLoadSampleAttempts = () => {
    const sampleAttempts: TestAttemptRecord[] = [
      {
        id: `attempt_${Date.now() - 86400000 * 5}`,
        timestamp: new Date(Date.now() - 86400000 * 5).toISOString(),
        overallBand: 7.5,
        cefrLevel: 'C1',
        examSetId: 1,
        scores: {
          listening: { raw: 34, max: 40, band: 7.5 },
          reading: { raw: 35, max: 40, band: 8.0 },
          writing: { task1Band: 6.5, task2Band: 7.0, overallBand: 7.0 },
          speaking: { overallBand: 7.0 },
        },
        notes: 'Academic Practice Set 1',
      },
      {
        id: `attempt_${Date.now() - 86400000 * 3}`,
        timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
        overallBand: 7.0,
        cefrLevel: 'C1',
        examSetId: 2,
        scores: {
          listening: { raw: 36, max: 40, band: 8.0 },
          reading: { raw: 30, max: 40, band: 7.0 },
          writing: { task1Band: 6.5, task2Band: 6.5, overallBand: 6.5 },
          speaking: { overallBand: 7.0 },
        },
        notes: 'Academic Practice Set 2',
      },
      {
        id: `attempt_${Date.now() - 86400000 * 1}`,
        timestamp: new Date(Date.now() - 86400000 * 1).toISOString(),
        overallBand: 7.5,
        cefrLevel: 'C1',
        examSetId: 3,
        scores: {
          listening: { raw: 32, max: 40, band: 7.5 },
          reading: { raw: 33, max: 40, band: 7.5 },
          writing: { task1Band: 7.0, task2Band: 7.0, overallBand: 7.0 },
          speaking: { overallBand: 7.5 },
        },
        notes: 'Academic Practice Set 3',
      },
    ];

    const merged = [...sampleAttempts, ...attempts].sort(
      (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)
    );
    setAttempts(merged);
    try {
      localStorage.setItem('ielts_attempt_history', JSON.stringify(merged));
    } catch (e) {
      console.error(e);
    }
  };

  // Clear history
  const handleClearHistory = () => {
    setAttempts([]);
    try {
      localStorage.removeItem('ielts_attempt_history');
    } catch (e) {
      console.error(e);
    }
  };

  // Export candidate progress backup (.json) for cross-device portability
  const handleExportProgressBackup = useCallback(() => {
    const jsonText = exportProgressBackupJson({
      selectedExamSetId,
      examSetStates,
      targetScores,
      attempts,
      vocabCards,
    });
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `engmock-pro-progress-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [selectedExamSetId, examSetStates, targetScores, attempts, vocabCards]);

  // Restore candidate progress backup (.json) with strict schema validation
  const handleImportProgressBackup = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      const parsed = parseProgressBackupJson(rawJson);
      if (parsed.ok === false) {
        return { ok: false, message: parsed.error };
      }
      const {
        selectedExamSetId: nextSetId,
        examSetStates: nextStates,
        targetScores: nextTargets,
        attempts: nextAttempts,
        vocabCards: nextVocabCards,
      } = parsed.data;

      setSelectedExamSetId(nextSetId);
      setExamSetStates(nextStates);
      setTargetScores(nextTargets);
      setAttempts(nextAttempts);
      if (nextVocabCards) {
        setVocabCards(nextVocabCards);
        saveVocabCards(nextVocabCards);
      }
      setScores(nextStates[nextSetId]?.scores || {});
      setResetKeys((prev) => ({
        listening: prev.listening + 1,
        reading: prev.reading + 1,
        writing: prev.writing + 1,
        speaking: prev.speaking + 1,
      }));

      try {
        localStorage.setItem('ielts_selected_exam_set', nextSetId.toString());
        localStorage.setItem('ielts_exam_sets_state', JSON.stringify(nextStates));
        localStorage.setItem('ielts_target_scores', JSON.stringify(nextTargets));
        localStorage.setItem('ielts_attempt_history', JSON.stringify(nextAttempts));
      } catch (e) {
        console.error(e);
      }

      const restoredSets = Object.keys(nextStates).length;
      return {
        ok: true,
        message: `Progress restored successfully (${nextAttempts.length} attempt record(s) and ${restoredSets} exam set state(s)).`,
      };
    },
    []
  );

  // Reset current mock test session
  const handleResetTest = () => {
    setScores({});
    setOverallBand(0);
    setTimeRemainingSeconds(165 * 60);
    setIsTimerRunning(false);
    updateActiveExamState((prev) => ({
      ...prev,
      scores: {},
      listeningAnswers: {},
      readingAnswers: {},
      writingEssays: { task1: '', task2: '' },
      writingAssessments: {},
      speakingResponses: {},
      speakingAssessment: undefined,
    }));
    setResetKeys((prev) => ({
      listening: prev.listening + 1,
      reading: prev.reading + 1,
      writing: prev.writing + 1,
      speaking: prev.speaking + 1,
    }));
    setActiveModule('dashboard');
  };

  // Granular Reset of a single module for current exam set
  const handleResetSection = useCallback(
    (module: TestModule) => {
      if (module === 'dashboard' || module === 'history' || module === 'vocab') return;

      setResetKeys((prev) => ({
        ...prev,
        [module]: prev[module as 'listening' | 'reading' | 'writing' | 'speaking'] + 1,
      }));

      if (module === 'listening') {
        setScores((prev) => {
          const next = { ...prev };
          delete next.listening;
          return next;
        });
        updateActiveExamState((prev) => {
          const nextScores = { ...prev.scores };
          delete nextScores.listening;
          return {
            ...prev,
            scores: nextScores,
            listeningAnswers: {},
          };
        });
      } else if (module === 'reading') {
        setScores((prev) => {
          const next = { ...prev };
          delete next.reading;
          return next;
        });
        updateActiveExamState((prev) => {
          const nextScores = { ...prev.scores };
          delete nextScores.reading;
          return {
            ...prev,
            scores: nextScores,
            readingAnswers: {},
          };
        });
      } else if (module === 'writing') {
        setScores((prev) => {
          const next = { ...prev };
          delete next.writing;
          return next;
        });
        updateActiveExamState((prev) => {
          const nextScores = { ...prev.scores };
          delete nextScores.writing;
          return {
            ...prev,
            scores: nextScores,
            writingEssays: { task1: '', task2: '' },
            writingAssessments: {},
          };
        });
      } else if (module === 'speaking') {
        setScores((prev) => {
          const next = { ...prev };
          delete next.speaking;
          return next;
        });
        updateActiveExamState((prev) => {
          const nextScores = { ...prev.scores };
          delete nextScores.speaking;
          return {
            ...prev,
            scores: nextScores,
            speakingResponses: {},
            speakingAssessment: undefined,
          };
        });
      }
    },
    [updateActiveExamState]
  );

  const handleOpenResetModal = (targetModule?: TestModule) => {
    if (targetModule && targetModule !== 'dashboard' && targetModule !== 'history' && targetModule !== 'vocab') {
      setResetModalTarget(targetModule);
    } else {
      setResetModalTarget(
        activeModule !== 'dashboard' && activeModule !== 'history' && activeModule !== 'vocab' ? activeModule : 'reading'
      );
    }
    setIsResetModalOpen(true);
  };

  // Handlers for individual module score updates
  const handleUpdateListeningScore = useCallback((band: number, raw: number) => {
    setScores((prev) => ({
      ...prev,
      listening: { raw, max: 40, band },
    }));
  }, []);

  const handleUpdateReadingScore = useCallback((band: number, raw: number) => {
    setScores((prev) => ({
      ...prev,
      reading: { raw, max: 40, band },
    }));
  }, []);

  const handleUpdateWritingScore = useCallback(
    (overallBand: number, task1Band?: number, task2Band?: number) => {
      setScores((prev) => ({
        ...prev,
        writing: { task1Band, task2Band, overallBand },
      }));
    },
    []
  );

  const handleUpdateSpeakingScore = useCallback((overallBand: number) => {
    setScores((prev) => ({
      ...prev,
      speaking: { overallBand },
    }));
  }, []);

  const activeExamState = examSetStates[selectedExamSetId] || {
    examSetId: selectedExamSetId,
    scores: {},
    listeningAnswers: {},
    readingAnswers: {},
    writingEssays: { task1: '', task2: '' },
    speakingResponses: {},
  };

  const completedSetIds = useMemo(
    () =>
      Object.keys(examSetStates)
        .map(Number)
        .filter((id) => {
          const s = examSetStates[id]?.scores;
          return !!(
            s &&
            (s.listening?.band ||
              s.reading?.band ||
              s.writing?.overallBand ||
              s.speaking?.overallBand)
          );
        }),
    [examSetStates]
  );

  const buyMeACoffeeUrl = getBuyMeACoffeeUrl();

  return (
    <div className="min-h-screen bg-stone-100/70 text-stone-900 flex flex-col font-sans">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-stone-900 focus:text-white focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Top Header */}
      <Header
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        overallBandScore={overallBand}
        timeRemainingSeconds={timeRemainingSeconds}
        isTimerRunning={isTimerRunning}
        onToggleTimer={() => setIsTimerRunning(!isTimerRunning)}
        onResetTest={handleResetTest}
        onResetSection={handleResetSection}
        onOpenResetModal={handleOpenResetModal}
        bandScores={{
          listening: scores.listening?.band,
          reading: scores.reading?.band,
          writing: scores.writing?.overallBand,
          speaking: scores.speaking?.overallBand,
        }}
        examSetId={selectedExamSetId}
        track={currentExamSet.track}
        onOpenExamSelector={() => setIsExamModalOpen(true)}
        onOpenRandomModal={() => setIsRandomModalOpen(true)}
      />

      {/* Main Module Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 pb-16 focus:outline-none">
        {activeModule === 'dashboard' && (
          <BandScoreDashboard
            onNavigateModule={setActiveModule}
            scores={scores}
            overallBand={overallBand}
            onSaveAttempt={handleSaveAttempt}
            targetScores={targetScores}
            onUpdateTargetScores={handleUpdateTargetScores}
            examSetId={selectedExamSetId}
            examSetTitle={currentExamSet.title}
            track={currentExamSet.track}
            onOpenExamSelector={() => setIsExamModalOpen(true)}
            attempts={attempts}
            onLoadSampleAttempts={handleLoadSampleAttempts}
          />
        )}

        <Suspense fallback={<ModuleLoadingFallback />}>
          {activeModule === 'listening' && (
            <ListeningModule
              key={`listening_${selectedExamSetId}_${resetKeys.listening}`}
              onUpdateScore={handleUpdateListeningScore}
              sections={currentExamSet.listeningSections}
              track={currentExamSet.track}
              examSetId={selectedExamSetId}
              examSetTitle={currentExamSet.title}
              onOpenExamSelector={() => setIsExamModalOpen(true)}
              savedAnswers={activeExamState.listeningAnswers}
              onSaveAnswers={(answers) =>
                updateActiveExamState((prev) => ({ ...prev, listeningAnswers: answers }))
              }
              onResetSection={() => handleResetSection('listening')}
              onOpenResetModal={() => handleOpenResetModal('listening')}
              onSaveVocabCard={handleSaveVocabCard}
            />
          )}

          {activeModule === 'reading' && (
            <ReadingModule
              key={`reading_${selectedExamSetId}_${resetKeys.reading}`}
              onUpdateScore={handleUpdateReadingScore}
              passages={currentExamSet.readingPassages}
              track={currentExamSet.track}
              examSetId={selectedExamSetId}
              examSetTitle={currentExamSet.title}
              onOpenExamSelector={() => setIsExamModalOpen(true)}
              savedAnswers={activeExamState.readingAnswers}
              onSaveAnswers={(answers) =>
                updateActiveExamState((prev) => ({ ...prev, readingAnswers: answers }))
              }
              onResetSection={() => handleResetSection('reading')}
              onOpenResetModal={() => handleOpenResetModal('reading')}
              onSaveVocabCard={handleSaveVocabCard}
            />
          )}

          {activeModule === 'writing' && (
            <WritingModule
              key={`writing_${selectedExamSetId}_${resetKeys.writing}`}
              onUpdateScore={handleUpdateWritingScore}
              tasks={currentExamSet.writingTasks}
              track={currentExamSet.track}
              examSetId={selectedExamSetId}
              examSetTitle={currentExamSet.title}
              onOpenExamSelector={() => setIsExamModalOpen(true)}
              savedEssays={activeExamState.writingEssays}
              onSaveEssays={(essays) =>
                updateActiveExamState((prev) => ({ ...prev, writingEssays: essays }))
              }
              savedAssessments={activeExamState.writingAssessments}
              onSaveAssessments={(assessments) =>
                updateActiveExamState((prev) => ({ ...prev, writingAssessments: assessments }))
              }
              onResetSection={() => handleResetSection('writing')}
              onOpenResetModal={() => handleOpenResetModal('writing')}
            />
          )}

          {activeModule === 'speaking' && (
            <SpeakingModule
              key={`speaking_${selectedExamSetId}_${resetKeys.speaking}`}
              onUpdateScore={handleUpdateSpeakingScore}
              questions={currentExamSet.speakingQuestions}
              track={currentExamSet.track}
              examSetId={selectedExamSetId}
              examSetTitle={currentExamSet.title}
              onOpenExamSelector={() => setIsExamModalOpen(true)}
              savedResponses={activeExamState.speakingResponses}
              onSaveResponses={(resp) =>
                updateActiveExamState((prev) => ({ ...prev, speakingResponses: resp }))
              }
              savedAssessment={activeExamState.speakingAssessment}
              onSaveAssessment={(assessment) =>
                updateActiveExamState((prev) => ({ ...prev, speakingAssessment: assessment }))
              }
              onResetSection={() => handleResetSection('speaking')}
              onOpenResetModal={() => handleOpenResetModal('speaking')}
            />
          )}

          {activeModule === 'vocab' && (
            <VocabDeckModule
              cards={vocabCards}
              onAddCard={handleSaveVocabCard}
              onReviewCard={handleReviewVocabCard}
              onDeleteCard={handleDeleteVocabCard}
              onClearAllCards={handleClearVocabCards}
            />
          )}

          {activeModule === 'history' && (
            <ProgressHistory
              attempts={attempts}
              onClearHistory={handleClearHistory}
              onNavigateModule={setActiveModule}
              onExportBackup={handleExportProgressBackup}
              onImportBackup={handleImportProgressBackup}
            />
          )}
        </Suspense>
      </main>

      {/* Lazy-Loaded Modals (chunks fetched only when opened) */}
      <Suspense fallback={null}>
        {isExamModalOpen && (
          <ExamSetSelectorModal
            isOpen={isExamModalOpen}
            onClose={() => setIsExamModalOpen(false)}
            currentSetId={selectedExamSetId}
            currentExamSetId={selectedExamSetId}
            onSelectSet={handleSelectExamSet}
            onSelectExamSet={handleSelectExamSet}
            completedExamSetIds={completedSetIds}
            completedSetIds={completedSetIds}
          />
        )}

        {isResetModalOpen && (
          <ResetSectionModal
            isOpen={isResetModalOpen}
            onClose={() => setIsResetModalOpen(false)}
            onConfirmResetSection={handleResetSection}
            onConfirmResetEntireTest={handleResetTest}
            examSetId={selectedExamSetId}
            examSetTitle={currentExamSet.title}
            track={currentExamSet.track}
            targetModule={resetModalTarget}
            bandScores={{
              listening: scores.listening?.band,
              reading: scores.reading?.band,
              writing: scores.writing?.overallBand,
              speaking: scores.speaking?.overallBand,
            }}
            hasModuleProgress={{
              listening: Object.keys(activeExamState.listeningAnswers || {}).length > 0,
              reading: Object.keys(activeExamState.readingAnswers || {}).length > 0,
              writing:
                !!activeExamState.writingEssays?.task1 ||
                !!activeExamState.writingEssays?.task2 ||
                !!activeExamState.writingAssessments?.task1,
              speaking:
                Object.keys(activeExamState.speakingResponses || {}).length > 0 ||
                !!activeExamState.speakingAssessment,
            }}
          />
        )}

        {isRandomModalOpen && (
          <RandomTestModal
            isOpen={isRandomModalOpen}
            onClose={() => setIsRandomModalOpen(false)}
            onSelectExamSet={handleSelectExamSet}
            initialTrack={
              currentExamSet.track ||
              (isGeneralTrainingSetId(selectedExamSetId) ? 'General Training' : 'Academic')
            }
            completedSetIds={completedSetIds}
          />
        )}
      </Suspense>

      {/* PWA Offline Network Banner Indicator */}
      <OfflineIndicator />

      {/* Footer with Support Link & Legal Non-Affiliation Disclaimer */}
      <footer className="border-t border-stone-200 bg-white py-5 text-xs text-stone-500">
        <div className="max-w-7xl mx-auto px-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-center sm:text-left font-medium text-stone-700">
              EngMock Pro — English Proficiency Mock Test • {TOTAL_SET_COUNT.toLocaleString()} Practice Sets ({ACADEMIC_SET_COUNT} Academic &amp; {GT_SET_COUNT} General Training) • Standardized 9-Band Rubric
            </span>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href={buyMeACoffeeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-stone-800 hover:text-stone-950 font-semibold underline underline-offset-2"
              >
                <Coffee className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                Buy Me a Coffee
              </a>
              <span className="text-stone-300" aria-hidden="true">•</span>
              <a
                href={`${import.meta.env.BASE_URL}terms/`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-600 hover:text-stone-900 underline font-medium"
              >
                Terms of Use
              </a>
              <span className="text-stone-300" aria-hidden="true">•</span>
              <a
                href={`${import.meta.env.BASE_URL}privacy/`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-600 hover:text-stone-900 underline font-medium"
              >
                Privacy Policy
              </a>
              <span className="text-stone-300" aria-hidden="true">•</span>
              <a
                href={`${import.meta.env.BASE_URL}support/`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-stone-600 hover:text-stone-900 underline font-medium"
              >
                Support
              </a>
            </div>
          </div>
          <div className="pt-2.5 border-t border-stone-100 text-[11px] leading-relaxed text-stone-500 text-center sm:text-left">
            {LEGAL_DISCLAIMER_TEXT.replace('https://www.ielts.org.', '')}
            <a
              href="https://www.ielts.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-700 hover:text-blue-900 underline font-medium"
            >
              https://www.ielts.org
            </a>
            .
          </div>
        </div>
      </footer>
    </div>
  );
}
