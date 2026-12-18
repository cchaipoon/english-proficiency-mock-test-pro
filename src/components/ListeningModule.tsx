import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  FileText,
  CheckCircle2,
  XCircle,
  HelpCircle,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  Users,
  Radio,
  Globe,
  SlidersHorizontal,
  Info,
  Sparkles,
  ChevronDown,
  ChevronUp,
  BookmarkPlus,
} from 'lucide-react';
import { mockListeningSections } from '../data/mockData';
import { ListeningSection } from '../types';
import { calculateListeningBandScore, checkAnswerCorrectness } from '../utils/ieltsScoring';
import {
  parseTranscriptDialogue,
  assignVoicesToSpeakers,
  selectAnnouncerVoiceConfig,
  buildSectionInstructionLines,
  splitIntoSpeechSentences,
  getRankedEnglishVoices,
  ACCENT_PRESET_OPTIONS,
  AccentPreset,
  DialogueLine,
  SpeakerVoiceConfig,
  CategorizedVoiceOption,
} from '../utils/listeningSpeechEngine';
import { formatExamSetBadge } from '../config/examCatalogConfig';

interface ListeningModuleProps {
  onUpdateScore: (band: number, raw: number) => void;
  sections?: ListeningSection[];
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

const VALID_ACCENT_PRESETS = new Set<AccentPreset>([
  'mixed',
  'british',
  'american',
  'australian',
  'international',
]);

function loadSavedAccentPreset(): AccentPreset {
  try {
    const saved = localStorage.getItem('ielts_listening_accent_preset') as AccentPreset | null;
    if (saved && VALID_ACCENT_PRESETS.has(saved)) return saved;
  } catch {
    // Ignore storage restriction
  }
  return 'mixed';
}

export const ListeningModule: React.FC<ListeningModuleProps> = ({
  onUpdateScore,
  sections,
  track,
  examSetId = 1,
  onOpenExamSelector,
  savedAnswers = {},
  onSaveAnswers,
  onResetSection,
  onOpenResetModal,
  onSaveVocabCard,
}) => {
  const activeSections = sections || mockListeningSections;
  const formattedSetBadge = formatExamSetBadge(examSetId, track);
  const [currentSectionIndex, setCurrentSectionIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<Record<number, string>>(savedAnswers);
  const [committedAnswers, setCommittedAnswers] = useState<Record<number, boolean>>({});
  const [isTestSubmitted, setIsTestSubmitted] = useState<boolean>(false);
  const [showTranscript, setShowTranscript] = useState<boolean>(false);
  const [showVoiceStudio, setShowVoiceStudio] = useState<boolean>(false);
  const [showBriefingDetails, setShowBriefingDetails] = useState<boolean>(true);
  const [includeSpokenInstructions, setIncludeSpokenInstructions] = useState<boolean>(true);
  const [accentPreset, setAccentPreset] = useState<AccentPreset>(loadSavedAccentPreset);
  const [voiceOverrides, setVoiceOverrides] = useState<Record<string, string>>({});
  const [instantFeedbackMode, setInstantFeedbackMode] = useState<boolean>(true);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);
  const [previewingSpeakerKey, setPreviewingSpeakerKey] = useState<string | null>(null);

  // Audio Playback / Narration state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackTime, setPlaybackTime] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentLineIndex, setCurrentLineIndex] = useState<number>(-1);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);

  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPlayingRef = useRef<boolean>(false);
  const currentLineIndexRef = useRef<number>(0);
  const nextTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playbackSpeedRef = useRef<number>(1.0);
  const playbackTimeRef = useRef<number>(0);
  const isMutedRef = useRef<boolean>(false);
  const playbackSessionIdRef = useRef<number>(0);

  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const handleSelectAccentPreset = (preset: AccentPreset) => {
    setAccentPreset(preset);
    setVoiceOverrides({}); // Clear manual overrides so the new accent preset applies cleanly
    try {
      localStorage.setItem('ielts_listening_accent_preset', preset);
    } catch {
      // Ignore storage restriction
    }
    if (isPlayingRef.current) {
      stopAudio();
    }
  };

  // Load browser speech synthesis voices
  useEffect(() => {
    const fetchVoices = () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const v = window.speechSynthesis.getVoices();
        if (v && v.length > 0) {
          setAvailableVoices(v);
        }
      }
    };
    fetchVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = fetchVoices;
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  const currentSection = activeSections[currentSectionIndex] || activeSections[0];

  // Ranked & grouped natural browser voices for the Voice Studio selector
  const rankedVoices = useMemo(
    () => getRankedEnglishVoices(availableVoices),
    [availableVoices]
  );

  const groupedVoices = useMemo(() => {
    const groups: Record<string, CategorizedVoiceOption[]> = {};
    for (const opt of rankedVoices) {
      if (!groups[opt.accentGroup]) {
        groups[opt.accentGroup] = [];
      }
      groups[opt.accentGroup].push(opt);
    }
    return groups;
  }, [rankedVoices]);

  const hasNeuralVoices = useMemo(
    () => rankedVoices.some((v) => v.qualityTier === 'neural' || v.qualityTier === 'enhanced'),
    [rankedVoices]
  );

  // Build pre-listening Practice Announcer instruction lines for this section
  const instructionLines = useMemo(
    () => buildSectionInstructionLines(currentSection),
    [currentSection]
  );

  // Parse current section's transcript into clean dialogue turns (role labels strictly stripped)
  const parsedDialogue = useMemo(() => {
    return parseTranscriptDialogue(currentSection.audioTranscript);
  }, [currentSection.audioTranscript]);

  // Combined playback sequence: Spoken Instructions first (when enabled), then dialogue
  const playbackLines: DialogueLine[] = useMemo(() => {
    if (includeSpokenInstructions) {
      return [...instructionLines, ...parsedDialogue.lines];
    }
    return parsedDialogue.lines;
  }, [includeSpokenInstructions, instructionLines, parsedDialogue.lines]);

  // Estimate extra duration for spoken instructions (~145 wpm)
  const instructionDurationSeconds = useMemo(() => {
    if (!includeSpokenInstructions) return 0;
    const words = instructionLines.reduce((acc, l) => acc + l.wordCount, 0);
    return Math.max(8, Math.round((words / 145) * 60));
  }, [includeSpokenInstructions, instructionLines]);

  const effectiveTotalDuration = currentSection.audioDurationSeconds + instructionDurationSeconds;

  // Pre-compute proportional start timestamps (in seconds) for each line in playbackLines
  const lineStartTimes = useMemo(() => {
    if (playbackLines.length === 0) return [];
    const weights = playbackLines.map((l) =>
      Math.max(3, l.text.trim().split(/\s+/).filter(Boolean).length)
    );
    const totalWeight = weights.reduce((acc, w) => acc + w, 0) || 1;
    let cumulative = 0;
    return weights.map((w) => {
      const startSec = Math.round((cumulative / totalWeight) * effectiveTotalDuration);
      cumulative += w;
      return startSec;
    });
  }, [playbackLines, effectiveTotalDuration]);

  // Dedicated Practice Announcer voice configuration
  const announcerConfig = useMemo(() => {
    return selectAnnouncerVoiceConfig(
      availableVoices,
      accentPreset,
      voiceOverrides['announcer']
    );
  }, [availableVoices, accentPreset, voiceOverrides]);

  // Dynamically allocate unique, natural native voice per speaker
  const speakerConfigs = useMemo(() => {
    const dialogueConfigs = assignVoicesToSpeakers(
      parsedDialogue.speakers,
      parsedDialogue.speakerMap,
      availableVoices,
      currentSection.speakerAccents,
      accentPreset,
      voiceOverrides
    );
    return {
      announcer: announcerConfig,
      ...dialogueConfigs,
    } as Record<string, SpeakerVoiceConfig>;
  }, [
    parsedDialogue.speakers,
    parsedDialogue.speakerMap,
    availableVoices,
    currentSection.speakerAccents,
    accentPreset,
    voiceOverrides,
    announcerConfig,
  ]);

  const activeLine = currentLineIndex >= 0 ? playbackLines[currentLineIndex] : null;
  const activeSpeakerConfig = activeLine ? speakerConfigs[activeLine.speakerKey] : null;

  // Synchronize when examSetId changes
  const prevExamSetIdRef = useRef<number>(examSetId);
  useEffect(() => {
    if (prevExamSetIdRef.current !== examSetId) {
      prevExamSetIdRef.current = examSetId;
      setUserAnswers(savedAnswers || {});
      setCommittedAnswers({});
      setIsTestSubmitted(false);
      setShowTranscript(false);
      setCurrentSectionIndex(0);
      stopAudio();
      playbackTimeRef.current = 0;
      setPlaybackTime(0);
      currentLineIndexRef.current = 0;
    }
  }, [examSetId, savedAnswers]);

  // Calculate total score
  const allQuestions = activeSections.flatMap((s) => s.questions);
  const totalQuestions = allQuestions.length; // 40
  const correctCount = allQuestions.filter((q) =>
    checkAnswerCorrectness(userAnswers[q.id], q.correctAnswer)
  ).length;
  const currentBand = calculateListeningBandScore(correctCount);
  const hasAnyAnswer = Object.keys(userAnswers).some((k) => (userAnswers[Number(k)] || '').trim().length > 0);
  const [savedCardIds, setSavedCardIds] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (hasAnyAnswer || isTestSubmitted) {
      onUpdateScore(currentBand, correctCount);
    }
  }, [correctCount, currentBand, onUpdateScore, hasAnyAnswer, isTestSubmitted]);

  // Stop SpeechSynthesis narration completely
  const stopAudio = () => {
    playbackSessionIdRef.current += 1;
    isPlayingRef.current = false;
    setPreviewingSpeakerKey(null);
    if (nextTimerRef.current) {
      clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    setIsPlaying(false);
    setCurrentLineIndex(-1);
  };

  // Granular Reset for this Listening section
  const handleResetSection = () => {
    if (onOpenResetModal) {
      onOpenResetModal();
      return;
    }
    setUserAnswers({});
    setCommittedAnswers({});
    setIsTestSubmitted(false);
    setShowTranscript(false);
    stopAudio();
    playbackTimeRef.current = 0;
    setPlaybackTime(0);
    currentLineIndexRef.current = 0;
    if (onResetSection) {
      onResetSection();
    }
  };

  // Preview a single speaker's voice in the Voice Studio
  const handlePreviewVoice = (speakerKey: string) => {
    stopAudio();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAudioNotice('Speech synthesis is not supported in this browser.');
      return;
    }
    const cfg = speakerConfigs[speakerKey];
    if (!cfg) return;

    const sampleSentence =
      speakerKey === 'announcer'
        ? 'Welcome to your English listening practice session. Take a moment to preview the upcoming questions before the audio starts.'
        : `Hello, I am speaking with a ${cfg.accentLabel} accent for this listening section.`;

    const utterance = new SpeechSynthesisUtterance(sampleSentence);
    if (cfg.voice) utterance.voice = cfg.voice;
    utterance.pitch = cfg.pitch;
    utterance.rate = playbackSpeedRef.current * cfg.rateFactor;
    utterance.volume = isMutedRef.current ? 0 : 1;

    setPreviewingSpeakerKey(speakerKey);
    utterance.onend = () => setPreviewingSpeakerKey(null);
    utterance.onerror = () => setPreviewingSpeakerKey(null);
    speechUtteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  // Play audio sequentially: Practice Announcer instructions first, then natural multi-speaker dialogue
  const playAudio = (startLineIndex?: number) => {
    stopAudio();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAudioNotice(
        'Speech synthesis is not supported in this browser. You can open "View Script" below to read the full dialogue transcript.'
      );
      return;
    }
    setAudioNotice(null);

    if (playbackLines.length === 0) return;

    const sessionId = playbackSessionIdRef.current;
    const initialLine =
      typeof startLineIndex === 'number'
        ? Math.max(0, Math.min(startLineIndex, playbackLines.length - 1))
        : currentLineIndexRef.current >= 0 && currentLineIndexRef.current < playbackLines.length
        ? currentLineIndexRef.current
        : 0;

    if (typeof startLineIndex === 'number') {
      const syncedStart = lineStartTimes[initialLine] ?? 0;
      playbackTimeRef.current = syncedStart;
      setPlaybackTime(syncedStart);
    } else if (playbackTimeRef.current >= effectiveTotalDuration) {
      playbackTimeRef.current = 0;
      setPlaybackTime(0);
    }

    currentLineIndexRef.current = initialLine;
    isPlayingRef.current = true;
    setIsPlaying(true);

    const speakLine = (lineIdx: number) => {
      if (!isPlayingRef.current || playbackSessionIdRef.current !== sessionId) return;

      if (lineIdx >= playbackLines.length) {
        setIsPlaying(false);
        isPlayingRef.current = false;
        setCurrentLineIndex(-1);
        currentLineIndexRef.current = 0;
        playbackTimeRef.current = effectiveTotalDuration;
        setPlaybackTime(effectiveTotalDuration);
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = null;
        }
        return;
      }

      currentLineIndexRef.current = lineIdx;
      setCurrentLineIndex(lineIdx);

      const expectedLineStart = lineStartTimes[lineIdx] ?? 0;
      if (Math.abs(playbackTimeRef.current - expectedLineStart) > 4) {
        playbackTimeRef.current = expectedLineStart;
        setPlaybackTime(expectedLineStart);
      }

      const line = playbackLines[lineIdx];
      const speakerCfg = speakerConfigs[line.speakerKey];
      // Split into natural sentences for human breath pacing & to prevent Chrome's 15s cutoff
      const sentences = splitIntoSpeechSentences(line.text);
      if (sentences.length === 0) {
        speakLine(lineIdx + 1);
        return;
      }

      const speakSentence = (sentIdx: number) => {
        if (!isPlayingRef.current || playbackSessionIdRef.current !== sessionId) return;

        const sentenceText = sentences[sentIdx];
        // CRITICAL: sentenceText contains ONLY spoken dialogue with NO role prefix or colon!
        const utterance = new SpeechSynthesisUtterance(sentenceText);
        if (speakerCfg?.voice) {
          utterance.voice = speakerCfg.voice;
        }
        utterance.pitch = speakerCfg?.pitch ?? 1.0;
        utterance.rate = Math.max(
          0.65,
          Math.min(1.6, playbackSpeedRef.current * (speakerCfg?.rateFactor ?? 0.96))
        );
        utterance.volume = isMutedRef.current ? 0 : 1;

        utterance.onend = () => {
          if (!isPlayingRef.current || playbackSessionIdRef.current !== sessionId) return;

          if (sentIdx + 1 < sentences.length) {
            // Subtle natural breath pause between sentences by the same speaker
            nextTimerRef.current = setTimeout(() => {
              if (isPlayingRef.current && playbackSessionIdRef.current === sessionId) {
                speakSentence(sentIdx + 1);
              }
            }, Math.round(180 / playbackSpeedRef.current));
          } else {
            // Longer natural pause after Practice Announcer instructions before speakers begin
            const nextLine = playbackLines[lineIdx + 1];
            const transitionPauseMs =
              line.isInstruction && nextLine && !nextLine.isInstruction
                ? 650
                : line.isInstruction
                ? 420
                : 360;

            nextTimerRef.current = setTimeout(() => {
              if (isPlayingRef.current && playbackSessionIdRef.current === sessionId) {
                speakLine(lineIdx + 1);
              }
            }, Math.round(transitionPauseMs / playbackSpeedRef.current));
          }
        };

        utterance.onerror = (e) => {
          if (e.error === 'canceled' || e.error === 'interrupted') return;
          if (!isPlayingRef.current || playbackSessionIdRef.current !== sessionId) return;
          if (sentIdx + 1 < sentences.length) {
            speakSentence(sentIdx + 1);
          } else if (lineIdx + 1 < playbackLines.length) {
            speakLine(lineIdx + 1);
          } else {
            setIsPlaying(false);
            isPlayingRef.current = false;
          }
        };

        speechUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      };

      speakSentence(0);
    };

    speakLine(initialLine);

    // Speed-scaled timeline progress ticker
    timerIntervalRef.current = setInterval(() => {
      if (!isPlayingRef.current || playbackSessionIdRef.current !== sessionId) return;
      const nextTime = Math.min(
        effectiveTotalDuration,
        playbackTimeRef.current + 0.25 * playbackSpeedRef.current
      );
      playbackTimeRef.current = nextTime;
      setPlaybackTime(Math.floor(nextTime));
      if (nextTime >= effectiveTotalDuration && timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }, 250);
  };

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      playAudio();
    }
  };

  const handleResetAudio = () => {
    stopAudio();
    currentLineIndexRef.current = 0;
    playbackTimeRef.current = 0;
    setPlaybackTime(0);
  };

  const handlePlayFromLine = (lineIdx: number) => {
    if (isPlaying && currentLineIndex === lineIdx) {
      stopAudio();
    } else {
      playAudio(lineIdx);
    }
  };

  useEffect(() => {
    stopAudio();
    playbackTimeRef.current = 0;
    setPlaybackTime(0);
    currentLineIndexRef.current = 0;
    return () => {
      stopAudio();
    };
  }, [currentSectionIndex]);

  const handleAnswerChange = (questionId: number, value: string, commitImmediately = false) => {
    const updated = {
      ...userAnswers,
      [questionId]: value,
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

  const formatSeconds = (sec: number) => {
    const safeSec = Math.max(0, sec || 0);
    const m = Math.floor(safeSec / 60);
    const s = Math.floor(safeSec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const activePresetLabel =
    ACCENT_PRESET_OPTIONS.find((p) => p.id === accentPreset)?.shortLabel || 'Mixed';

  const firstSectionQ = currentSection.questions[0]?.id ?? 1;
  const lastSectionQ = currentSection.questions[currentSection.questions.length - 1]?.id ?? 10;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Module Top Bar */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 text-xs font-bold rounded bg-blue-100 text-blue-800">
              Listening Practice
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
            <span className="text-xs text-stone-500">4 Sections • 40 Questions • ~30 mins</span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 mt-1">
            {currentSection.title}
          </h1>
          <p className="text-sm text-stone-600 mt-0.5 max-w-2xl">
            {currentSection.context}
          </p>
        </div>

        {/* Real-time Band Score Card */}
        <div className="flex items-center gap-3 sm:gap-4 bg-stone-50 p-3 rounded-xl border border-stone-200 w-full md:w-auto flex-wrap">
          <div className="text-center">
            <div className="text-xs text-stone-500 font-medium">Listening Band</div>
            <div className="text-2xl font-black text-red-600 tabular-nums">
              {hasAnyAnswer || isTestSubmitted ? currentBand.toFixed(1) : '--'}
            </div>
          </div>
          <div className="h-8 w-px bg-stone-200 hidden sm:block" />
          <div className="text-center">
            <div className="text-xs text-stone-500 font-medium">Correct</div>
            <div className="text-lg font-bold text-stone-900 tabular-nums">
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
            title="Toggle instant answer checking or Real Exam Mode (hides answers until submitted)"
          >
            {instantFeedbackMode ? 'Instant Feedback ON' : 'Real Exam Mode'}
          </button>
          <button
            type="button"
            onClick={handleResetSection}
            className="text-xs px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-600 hover:text-red-700 hover:bg-red-50 hover:border-red-300 font-medium transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
            title="Reset answers and band score specifically for Listening section in Exam Set"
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
                : 'bg-red-600 text-white hover:bg-red-700 shadow-xs'
            }`}
            title={
              isTestSubmitted
                ? 'Return to test practice mode'
                : 'Submit listening test and review all accepted answers'
            }
          >
            {isTestSubmitted ? 'Resume Test' : 'Submit & Review'}
          </button>
        </div>
      </div>

      {/* Listening Test Information Instructions (Always shown at start of test & spoken first) */}
      <section
        aria-labelledby="listening-instructions-heading"
        className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden"
      >
        <div className="px-5 py-3.5 bg-stone-50 border-b border-stone-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 shrink-0">
              <Info className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="listening-instructions-heading"
                className="text-sm font-bold text-stone-900"
              >
                Listening Practice Instructions — Section {currentSection.id} (Questions {firstSectionQ}–{lastSectionQ})
              </h2>
              <p className="text-[11px] text-stone-500">
                Read the instructions before pressing Play. The Practice Announcer reads these instructions at the start of every recording.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBriefingDetails(!showBriefingDetails)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-200/60 transition-colors cursor-pointer shrink-0"
          >
            <span>{showBriefingDetails ? 'Hide' : 'Show'}</span>
            {showBriefingDetails ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {showBriefingDetails && (
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                <div className="font-bold text-stone-900">1. Format &amp; Timing</div>
                <p className="text-stone-600 mt-0.5 leading-relaxed">
                  4 sections, 40 questions total (~30 minutes). In exam conditions, each recording is played once only.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                <div className="font-bold text-stone-900">2. Answer While Listening</div>
                <p className="text-stone-600 mt-0.5 leading-relaxed">
                  Read questions {firstSectionQ}–{lastSectionQ} before audio begins and type or select your answers as you listen.
                </p>
              </div>
              <div className="p-3 rounded-xl bg-stone-50 border border-stone-200/80">
                <div className="font-bold text-stone-900">3. Word Limits &amp; Spelling</div>
                <p className="text-stone-600 mt-0.5 leading-relaxed">
                  Follow each question&apos;s exact word/number limit (e.g. ONE WORD AND/OR A NUMBER). Spelling counts.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50/70 border border-stone-200 text-xs text-stone-700 leading-relaxed space-y-1.5">
              {instructionLines.map((line) => (
                <p key={line.id}>
                  <span className="font-semibold text-stone-900">Practice Announcer: </span>
                  <span>&ldquo;{line.text}&rdquo;</span>
                </p>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Inline Audio Notice */}
      {audioNotice && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{audioNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setAudioNotice(null)}
            className="font-bold text-amber-800 hover:text-amber-950 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Audio Controller Bar */}
      <div className="bg-stone-900 text-white rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="w-12 h-12 rounded-xl bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-transform active:scale-95 cursor-pointer shadow-md shadow-red-600/30 shrink-0"
              title={isPlaying ? 'Pause Audio' : 'Play Audio (Starts with Spoken Instructions)'}
              aria-label={isPlaying ? 'Pause listening audio' : 'Play listening audio'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={handleResetAudio}
              className="p-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 transition-colors cursor-pointer"
              title="Replay from start"
              aria-label="Replay audio from beginning"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  Listening Audio
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-stone-800 text-stone-200 border border-stone-700">
                  {accentPreset === 'mixed'
                    ? currentSection.speakerAccents.join(', ')
                    : `${activePresetLabel} Accent Pack`}
                </span>
                {hasNeuralVoices && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                    Natural Voices Active
                  </span>
                )}

                {/* Active Speaker Indicator */}
                {isPlaying && activeSpeakerConfig ? (
                  <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-stone-800/90 border border-stone-700 text-[11px]">
                    <span
                      className={`inline-flex rounded-full h-2 w-2 ${activeSpeakerConfig.colorScheme.pulseDot}`}
                    />
                    <span className="text-stone-400">
                      {activeLine?.isInstruction ? 'Instructions:' : 'Speaking:'}
                    </span>
                    <span className="font-bold text-white">
                      {activeSpeakerConfig.displayName}
                    </span>
                    <span className="text-[10px] text-stone-400 font-mono hidden sm:inline">
                      ({activeSpeakerConfig.voiceName})
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-stone-800 text-[10px] text-stone-400">
                    <Users className="w-3 h-3 text-stone-400" aria-hidden="true" />
                    <span>
                      {parsedDialogue.speakers.length}{' '}
                      {parsedDialogue.speakers.length === 1 ? 'Speaker' : 'Unique Speakers'}
                    </span>
                  </div>
                )}
              </div>
              <div className="text-sm font-mono font-medium text-stone-200 mt-0.5 tabular-nums">
                {formatSeconds(playbackTime)} / {formatSeconds(effectiveTotalDuration)}
              </div>
            </div>
          </div>

          {/* Speed, Voice Studio, Mute & Script Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-stone-800 rounded-lg p-1 text-xs">
              {[0.85, 1.0, 1.25].map((speed) => (
                <button
                  key={speed}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    playbackSpeedRef.current = speed;
                    setPlaybackSpeed(speed);
                    if (!isPlayingRef.current && typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      try {
                        window.speechSynthesis.cancel();
                      } catch {
                        // ignore
                      }
                    }
                  }}
                  className={`px-2 py-1 rounded font-mono font-semibold transition-colors cursor-pointer ${
                    playbackSpeed === speed
                      ? 'bg-red-600 text-white'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 transition-colors cursor-pointer"
              title={isMuted ? 'Unmute' : 'Mute'}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowVoiceStudio(!showVoiceStudio)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                showVoiceStudio
                  ? 'bg-stone-800 border-amber-400 text-amber-300'
                  : 'bg-stone-800 border-stone-700 text-stone-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Customize Voices</span>
            </button>

            <button
              type="button"
              onClick={() => setShowTranscript(!showTranscript)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                showTranscript
                  ? 'bg-stone-800 border-red-500 text-red-400'
                  : 'bg-stone-800 border-stone-700 text-stone-300 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showTranscript ? 'Hide Script' : 'View Script'}</span>
            </button>
          </div>
        </div>

        {/* Accent Pack Switcher Row (British / American / Australian / International / Mixed) */}
        <div className="pt-3 border-t border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 mr-1">
              <Globe className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
              Speaker Accent:
            </span>
            {ACCENT_PRESET_OPTIONS.map((opt) => {
              const selected = accentPreset === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectAccentPreset(opt.id)}
                  title={opt.description}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                    selected
                      ? 'bg-white text-stone-900 border-white font-semibold'
                      : 'bg-stone-800/80 text-stone-300 border-stone-700 hover:text-white hover:border-stone-500'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-stone-300 cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={includeSpokenInstructions}
              onChange={(e) => {
                stopAudio();
                currentLineIndexRef.current = 0;
                playbackTimeRef.current = 0;
                setPlaybackTime(0);
                setIncludeSpokenInstructions(e.target.checked);
              }}
              className="rounded border-stone-600 bg-stone-800 text-red-600 focus:ring-red-500"
            />
            <span>Spoken Instructions Intro</span>
          </label>
        </div>

        {/* Progress Bar */}
        <div className="relative w-full h-2 bg-stone-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-red-500 transition-all duration-300"
            style={{
              width: `${Math.min(100, (playbackTime / Math.max(1, effectiveTotalDuration)) * 100)}%`,
            }}
          />
        </div>
      </div>

      {/* Per-Speaker Voice Studio Drawer (Collapsible) */}
      {showVoiceStudio && (
        <div className="bg-white border border-stone-200 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-stone-900 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-red-600" aria-hidden="true" />
                Speaker Voice Studio (Natural Native Voices)
              </h3>
              <p className="text-xs text-stone-500 mt-0.5">
                Assign any installed British, American, Australian, Canadian, Irish, or New Zealand voice to each speaker and click Test to preview.
              </p>
            </div>
            {Object.keys(voiceOverrides).length > 0 && (
              <button
                type="button"
                onClick={() => setVoiceOverrides({})}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-stone-700 bg-stone-100 hover:bg-stone-200 border border-stone-200 transition-colors cursor-pointer self-start sm:self-auto"
              >
                Reset to Auto
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {['announcer', ...parsedDialogue.speakers].map((spkKey) => {
              const cfg = speakerConfigs[spkKey];
              if (!cfg) return null;
              const isPreviewing = previewingSpeakerKey === spkKey;
              return (
                <div
                  key={spkKey}
                  className="p-3.5 rounded-xl bg-stone-50 border border-stone-200 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.colorScheme.pulseDot}`} />
                      <span className="text-xs font-bold text-stone-900 truncate">
                        {cfg.displayName}
                      </span>
                      <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-white border border-stone-200 text-stone-600">
                        {cfg.accentLabel}
                      </span>
                      {cfg.qualityTier !== 'standard' && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700">
                          {cfg.qualityTier === 'neural' ? 'Neural' : 'Enhanced'}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handlePreviewVoice(spkKey)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                        isPreviewing
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                      <span>{isPreviewing ? 'Speaking...' : 'Test'}</span>
                    </button>
                  </div>

                  <select
                    aria-label={`Select voice for ${cfg.displayName}`}
                    value={voiceOverrides[spkKey] || cfg.voice?.voiceURI || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setVoiceOverrides((prev) => {
                        const next = { ...prev };
                        if (!val) {
                          delete next[spkKey];
                        } else {
                          next[spkKey] = val;
                        }
                        return next;
                      });
                      if (isPlayingRef.current) stopAudio();
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-300 bg-white text-xs text-stone-800 focus:outline-none focus:border-stone-900"
                  >
                    {rankedVoices.length === 0 && (
                      <option value="">Browser Default Voice</option>
                    )}
                    {(Object.entries(groupedVoices) as [string, CategorizedVoiceOption[]][]).map(([groupLabel, options]) => (
                      <optgroup key={groupLabel} label={groupLabel}>
                        {options.map((opt) => (
                          <option key={opt.voice.voiceURI} value={opt.voice.voiceURI}>
                            {opt.cleanLabel}
                            {opt.qualityTier === 'neural'
                              ? ' — Natural'
                              : opt.qualityTier === 'enhanced'
                              ? ' — Enhanced'
                              : ''}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          {!hasNeuralVoices && (
            <p className="text-[11px] text-stone-500 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5">
              <strong>Tip for the most natural human voices (100% free):</strong> Open this app in{' '}
              <strong>Microsoft Edge</strong> (includes built-in Natural Neural British, American, and Australian voices like <em>Sonia</em>, <em>Ryan</em>, <em>Natasha</em>, and <em>William</em>),{' '}
              <strong>Google Chrome</strong>, or <strong>macOS / iOS Safari</strong> with Enhanced/Siri voices enabled.
            </p>
          )}
        </div>
      )}

      {/* Audio Transcript Drawer (Collapsible) */}
      {showTranscript && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-5 text-stone-800 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-amber-200/60 pb-3 gap-2">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-amber-700" aria-hidden="true" />
                Audio Script with Distinct Speaker Voices
              </h3>
              <p className="text-[11px] text-amber-700 mt-0.5">
                Each speaker uses a distinct native voice profile. Speaker role labels are never pronounced. Click any line to listen from that point.
              </p>
            </div>

            {/* Speaker Badges Legend */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(includeSpokenInstructions
                ? ['announcer', ...parsedDialogue.speakers]
                : parsedDialogue.speakers
              ).map((spkKey) => {
                const cfg = speakerConfigs[spkKey];
                if (!cfg) return null;
                const isCurrentlyTalking = activeSpeakerConfig?.speakerKey === spkKey;
                return (
                  <span
                    key={spkKey}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${cfg.colorScheme.bg} ${cfg.colorScheme.text} ${
                      isCurrentlyTalking
                        ? `${cfg.colorScheme.activeBorder} ring-2 ring-red-400/40`
                        : cfg.colorScheme.border
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${cfg.colorScheme.pulseDot}`} />
                    <span>{cfg.displayName}</span>
                    <span className="text-[9px] opacity-75 font-normal">({cfg.accentLabel})</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* Dialogue Turns (includes Announcer Instructions when enabled) */}
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {playbackLines.map((line, idx) => {
              const cfg = speakerConfigs[line.speakerKey];
              const isThisLineActive = currentLineIndex === idx;

              return (
                <div
                  key={line.id}
                  onClick={() => handlePlayFromLine(idx)}
                  className={`group relative p-2.5 rounded-xl border transition-all cursor-pointer ${
                    isThisLineActive
                      ? 'bg-white border-red-500 shadow-sm ring-2 ring-red-400/20'
                      : line.isInstruction
                      ? 'bg-stone-50/90 border-stone-200 hover:border-stone-400 hover:bg-white'
                      : 'bg-white/80 border-amber-100/90 hover:border-amber-300 hover:bg-white'
                  }`}
                  title="Click to listen from this turn"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 flex-1 min-w-0">
                      {/* Speaker Badge */}
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                          cfg?.colorScheme.bg || 'bg-stone-100'
                        } ${cfg?.colorScheme.text || 'text-stone-700'} ${
                          cfg?.colorScheme.border || 'border-stone-200'
                        }`}
                      >
                        {isThisLineActive ? (
                          <Radio className="w-2.5 h-2.5 text-red-600" />
                        ) : (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${cfg?.colorScheme.pulseDot || 'bg-stone-400'}`}
                          />
                        )}
                        <span>{line.speaker}</span>
                      </span>

                      {/* Clean Spoken Text */}
                      <p
                        className={`text-xs leading-relaxed flex-1 ${
                          isThisLineActive
                            ? 'font-semibold text-stone-950'
                            : line.isInstruction
                            ? 'italic text-stone-600'
                            : 'text-stone-700'
                        }`}
                      >
                        {line.text}
                      </p>
                    </div>

                    {/* Quick Play Turn Button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePlayFromLine(idx);
                      }}
                      className={`shrink-0 p-1 rounded-md transition-colors ${
                        isThisLineActive
                          ? 'bg-red-600 text-white'
                          : 'text-stone-400 hover:text-stone-800 hover:bg-stone-100 group-hover:opacity-100 opacity-60'
                      }`}
                      title={isThisLineActive ? 'Pause here' : 'Listen to this turn'}
                    >
                      {isThisLineActive ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Section Navigation Tabs */}
      <div className="flex border-b border-stone-200 space-x-2">
        {activeSections.map((sec, idx) => {
          const isCurrent = idx === currentSectionIndex;
          const secQuestions = sec.questions;
          const secCorrect = secQuestions.filter((q) =>
            checkAnswerCorrectness(userAnswers[q.id], q.correctAnswer)
          ).length;
          const secAnswered = secQuestions.filter((q) => !!userAnswers[q.id]).length;

          return (
            <button
              key={sec.id}
              onClick={() => setCurrentSectionIndex(idx)}
              className={`pb-3 px-4 text-sm font-semibold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                isCurrent
                  ? 'border-red-600 text-red-600'
                  : 'border-transparent text-stone-500 hover:text-stone-800'
              }`}
            >
              <span>Section {sec.id}</span>
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded font-mono ${
                  isCurrent ? 'bg-red-50 text-red-700' : 'bg-stone-100 text-stone-600'
                }`}
              >
                {instantFeedbackMode ? `${secCorrect}/${secQuestions.length}` : `${secAnswered}/${secQuestions.length}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* Questions Section */}
      <div className="space-y-4">
        <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-stone-700 text-xs font-medium">
            <HelpCircle className="w-4 h-4 text-stone-400" />
            <span>
              Questions {currentSection.questions[0].id} - {currentSection.questions[currentSection.questions.length - 1].id} of 40
            </span>
          </div>
          <div className="text-xs text-stone-500">
            Answers remain hidden until you input and confirm your answer for each question
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentSection.questions.map((q) => {
            const userAnswer = userAnswers[q.id] || '';
            const isAnswerInputted = userAnswer.trim().length > 0;
            const isCommitted = q.type === 'multiple-choice' ? isAnswerInputted : !!committedAnswers[q.id];
            const isCorrect = checkAnswerCorrectness(userAnswer, q.correctAnswer);
            // Answers and feedback are strictly hidden until the user inputs their answer (or whole test submitted)
            const shouldShowFeedback = isTestSubmitted || (instantFeedbackMode && isAnswerInputted && isCommitted);

            return (
              <div
                key={q.id}
                className={`bg-white rounded-xl p-5 border transition-all shadow-sm ${
                  shouldShowFeedback
                    ? isCorrect
                      ? 'border-emerald-300 bg-emerald-50/20'
                      : 'border-red-300 bg-red-50/20'
                    : 'border-stone-200 hover:border-stone-300'
                }`}
              >
                {/* Header & Prompt */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="w-6 h-6 rounded-full bg-stone-100 border border-stone-300 flex items-center justify-center text-xs font-bold text-stone-700 shrink-0">
                    {q.id}
                  </span>
                  {shouldShowFeedback && (
                    <div className="flex items-center gap-1 shrink-0">
                      {isCorrect ? (
                        <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600">
                          <CheckCircle2 className="w-4 h-4" /> Correct
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-xs font-semibold text-red-600">
                          <XCircle className="w-4 h-4" /> Incorrect
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <p className="text-sm font-medium text-stone-800 mb-2">{q.prompt}</p>
                {q.instruction && (
                  <p className="text-[11px] text-stone-500 italic mb-3 font-mono">
                    {q.instruction}
                  </p>
                )}

                {/* Question Type: Multiple Choice */}
                {q.type === 'multiple-choice' && q.options && (
                  <div className="space-y-2">
                    {q.options.map((opt) => {
                      const isSelected = userAnswer === opt.id;
                      const isOptionCorrect = q.correctAnswer === opt.id;

                      let optionStyle = 'border-stone-200 hover:border-stone-300 hover:bg-stone-50';
                      if (shouldShowFeedback) {
                        if (isSelected && isCorrect) {
                          optionStyle = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-medium';
                        } else if (isSelected && !isCorrect) {
                          optionStyle = 'border-red-500 bg-red-50 text-red-900 line-through';
                        } else if (!isSelected && isOptionCorrect) {
                          optionStyle = 'border-emerald-300 bg-emerald-50/50 text-emerald-800 font-medium';
                        }
                      } else if (isSelected) {
                        optionStyle = 'border-stone-900 bg-stone-900 text-white';
                      }

                      return (
                        <label
                          key={opt.id}
                          className={`flex items-center gap-3 p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${optionStyle}`}
                        >
                          <input
                            type="radio"
                            name={`listening_q_${q.id}`}
                            value={opt.id}
                            checked={isSelected}
                            onChange={() => handleAnswerChange(q.id, opt.id, true)}
                            className="w-3.5 h-3.5 text-red-600 focus:ring-red-500"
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
                        placeholder="Type your answer here..."
                        onChange={(e) => handleAnswerChange(q.id, e.target.value, false)}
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

                {/* Explanation Box - STRICTLY hidden until user inputs and submits their answer */}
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
                        <span className="font-semibold text-stone-700">Audio context:</span>{' '}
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
                            source: 'listening',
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
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between pt-4 border-t border-stone-200">
        <button
          onClick={() => setCurrentSectionIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentSectionIndex === 0}
          className="flex items-center gap-1 px-4 py-2 rounded-lg border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" /> Previous Section
        </button>

        <div className="flex items-center gap-2">
          {activeSections.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrentSectionIndex(i)}
              className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                currentSectionIndex === i
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              S{i + 1}
            </button>
          ))}
        </div>

        {currentSectionIndex < activeSections.length - 1 ? (
          <button
            onClick={() =>
              setCurrentSectionIndex((prev) => Math.min(activeSections.length - 1, prev + 1))
            }
            className="flex items-center gap-1 px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 cursor-pointer"
          >
            Next Section <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={() => setIsTestSubmitted(!isTestSubmitted)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer shadow-sm ${
              isTestSubmitted
                ? 'bg-stone-900 text-white hover:bg-stone-800'
                : 'bg-red-600 text-white hover:bg-red-700'
            }`}
          >
            {isTestSubmitted ? 'Resume Test' : 'Finish & Review Test'} <CheckCircle2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
