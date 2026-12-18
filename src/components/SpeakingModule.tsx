import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Clock,
  Sparkles,
  Send,
  Award,
  CheckCircle,
  AlertTriangle,
  Play,
  Pause,
  RotateCcw,
  FileEdit,
  RefreshCw,
  HelpCircle,
} from 'lucide-react';
import { mockSpeakingQuestions } from '../data/mockData';
import { SpeakingQuestion, SpeakingAssessment } from '../types';
import { evaluateSpeakingLocally } from '../utils/localEvaluator';
import { formatExamSetBadge } from '../config/examCatalogConfig';

interface SpeakingModuleProps {
  onUpdateScore: (band: number) => void;
  questions?: SpeakingQuestion[];
  track?: 'Academic' | 'General Training';
  examSetId?: number;
  examSetTitle?: string;
  onOpenExamSelector?: () => void;
  savedResponses?: Record<string, string>;
  onSaveResponses?: (responses: Record<string, string>) => void;
  savedAssessment?: SpeakingAssessment | null;
  onSaveAssessment?: (assessment: SpeakingAssessment | null) => void;
  onResetSection?: () => void;
  onOpenResetModal?: () => void;
}

export const SpeakingModule: React.FC<SpeakingModuleProps> = ({
  onUpdateScore,
  questions,
  track,
  examSetId = 1,
  examSetTitle,
  onOpenExamSelector,
  savedResponses,
  onSaveResponses,
  savedAssessment,
  onSaveAssessment,
  onResetSection,
  onOpenResetModal,
}) => {
  const activeQuestions = questions || mockSpeakingQuestions;
  const formattedSetBadge = formatExamSetBadge(examSetId, track);
  const [selectedPart, setSelectedPart] = useState<1 | 2 | 3>(1);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState<number>(0);
  const [candidateResponses, setCandidateResponses] = useState<Record<string, string>>(
    savedResponses || {}
  );
  const [assessment, setAssessment] = useState<SpeakingAssessment | null>(savedAssessment || null);
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [bannerNotice, setBannerNotice] = useState<{
    type: 'error' | 'warning' | 'info';
    text: string;
  } | null>(null);

  // Synchronize when examSetId changes
  const prevExamSetIdRef = useRef<number>(examSetId);
  useEffect(() => {
    if (prevExamSetIdRef.current !== examSetId) {
      prevExamSetIdRef.current = examSetId;
      setCandidateResponses(savedResponses || {});
      setAssessment(savedAssessment || null);
      setSelectedPart(1);
      setActiveQuestionIndex(0);
      setPart2Notes('');
      setBannerNotice(null);
    }
  }, [examSetId, savedResponses, savedAssessment]);

  // Granular Reset for Speaking section
  const handleResetSection = () => {
    if (onOpenResetModal) {
      onOpenResetModal();
      return;
    }
    setCandidateResponses({});
    setAssessment(null);
    setPart2Notes('');
    setSelectedPart(1);
    setActiveQuestionIndex(0);
    if (onResetSection) {
      onResetSection();
    }
  };

  // Audio / Speech Recognition & Local Voice Recording (MediaRecorder)
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isExaminerSpeaking, setIsExaminerSpeaking] = useState<boolean>(false);
  const recognitionRef = useRef<any>(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState<boolean>(false);
  const [recordedAudioUrls, setRecordedAudioUrls] = useState<Record<string, string>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordedAudioUrlsRef = useRef<Record<string, string>>({});

  useEffect(() => {
    recordedAudioUrlsRef.current = recordedAudioUrls;
  }, [recordedAudioUrls]);

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      (Object.values(recordedAudioUrlsRef.current) as string[]).forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      });
    };
  }, []);

  // Part 2 Preparation Timer (60s) and Speaking Timer (120s)
  const [part2PrepTimeSec, setPart2PrepTimeSec] = useState<number>(60);
  const [isPart2PrepRunning, setIsPart2PrepRunning] = useState<boolean>(false);
  const [part2Notes, setPart2Notes] = useState<string>('');

  const questionsForPart = activeQuestions.filter((q) => q.part === selectedPart);
  const currentQuestion: SpeakingQuestion = questionsForPart[activeQuestionIndex] || questionsForPart[0];

  // Speech Recognition setup
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognizer = new SpeechRecognition();
      recognizer.continuous = true;
      recognizer.interimResults = true;
      recognizer.lang = 'en-US';

      recognizer.onresult = (event: any) => {
        let currentTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript + ' ';
        }
        setCandidateResponses((prev) => ({
          ...prev,
          [currentQuestion.id]: currentTranscript.trim(),
        }));
      };

      recognizer.onerror = (err: any) => {
        console.warn('Speech recognition error:', err);
        setIsListening(false);
        const code = err?.error || 'unknown';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setBannerNotice({
            type: 'warning',
            text: 'Microphone access was blocked or denied. Allow microphone permissions in your browser settings, use "Record Voice (Local)" below, or type your transcript directly.',
          });
        } else if (code === 'audio-capture') {
          setBannerNotice({
            type: 'warning',
            text: 'No microphone was detected on this device. Connect a mic or type your spoken response in the box below.',
          });
        } else if (code !== 'aborted' && code !== 'no-speech') {
          setBannerNotice({
            type: 'info',
            text: `Live speech-to-text encountered an issue (${code}). You can still record locally for self-playback or type your response below.`,
          });
        }
      };

      recognizer.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognizer;
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {}
      }
    };
  }, [currentQuestion.id]);

  // Part 2 Prep Countdown
  useEffect(() => {
    let interval: any = null;
    if (isPart2PrepRunning && part2PrepTimeSec > 0) {
      interval = setInterval(() => {
        setPart2PrepTimeSec((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPart2PrepRunning, part2PrepTimeSec]);

  // Read question aloud using Web Speech API
  const speakQuestion = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.95;
    const voices = window.speechSynthesis.getVoices();
    const examinerVoice =
      voices.find((v) => v.lang.includes('en-GB') || v.name.includes('British')) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (examinerVoice) utterance.voice = examinerVoice;

    utterance.onstart = () => setIsExaminerSpeaking(true);
    utterance.onend = () => setIsExaminerSpeaking(false);
    utterance.onerror = () => setIsExaminerSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const toggleRecording = () => {
    if (!recognitionRef.current) {
      setBannerNotice({
        type: 'info',
        text: 'Speech recognition via microphone is not supported in this browser. You can type your responses in the text box below and run instant free on-device evaluation!',
      });
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        setBannerNotice(null);
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e: any) {
        console.error(e);
        setIsListening(false);
        setBannerNotice({
          type: 'warning',
          text: e?.message || 'Could not start speech recognition. Check microphone permissions or type your response below.',
        });
      }
    }
  };

  // 100% Free On-Device Audio Recording & Self-Playback (MediaRecorder)
  const toggleLocalAudioRecording = async () => {
    if (isRecordingAudio) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecordingAudio(false);
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setBannerNotice({
        type: 'info',
        text: 'Local audio recording (MediaRecorder) is not supported in this browser. Try Chrome, Edge, Firefox, or Safari on HTTPS.',
      });
      return;
    }

    try {
      setBannerNotice(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      const qId = currentQuestion.id;
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        const url = URL.createObjectURL(blob);
        setRecordedAudioUrls((prev) => {
          if (prev[qId]) {
            try {
              URL.revokeObjectURL(prev[qId]);
            } catch {
              // ignore
            }
          }
          return { ...prev, [qId]: url };
        });
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        setIsRecordingAudio(false);
      };

      recorder.start();
      setIsRecordingAudio(true);
    } catch (err: any) {
      setIsRecordingAudio(false);
      setBannerNotice({
        type: 'warning',
        text:
          err?.name === 'NotAllowedError'
            ? 'Microphone permission denied. Please allow microphone access to record your voice for self-playback.'
            : 'No usable microphone detected for local recording. You can still type your response below.',
      });
    }
  };

  // Evaluate Speaking locally on-device (100% free, offline-ready, zero API cost)
  const handleEvaluateSpeaking = async () => {
    const items = activeQuestions.map((q) => ({
      question: q.question,
      answer: candidateResponses[q.id] || '',
    })).filter((item) => item.answer.trim().length > 0);

    if (items.length === 0) {
      setBannerNotice({
        type: 'warning',
        text: 'Please speak or type a response to at least one question (or click "Load Sample Audio Transcript" below) before evaluating.',
      });
      return;
    }

    setBannerNotice(null);
    setIsEvaluating(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const evalData: SpeakingAssessment = evaluateSpeakingLocally({
        part: selectedPart,
        items,
      });
      setAssessment(evalData);
      if (onSaveAssessment) {
        onSaveAssessment(evalData);
      }
      onUpdateScore(evalData.overallBandScore);
    } catch (err: any) {
      setBannerNotice({
        type: 'error',
        text: err.message || 'Evaluation failed. Please try again.',
      });
    } finally {
      setIsEvaluating(false);
    }
  };

  // Demo response loader (cleanly stops active mic recording and maps to actual question IDs)
  const loadSampleResponse = () => {
    if (isListening || recognitionRef.current) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore if recognizer is already idle
      }
      setIsListening(false);
    }
    setBannerNotice(null);

    const sampleBanks: Record<1 | 2 | 3, string[]> = {
      1: [
        'I was raised in Oxford, which is a historic university town in the south of England. What I find most appealing is its distinctive blend of medieval architecture, vibrant intellectual atmosphere, and lush public parks along the river.',
        'I definitely lean towards working in the quiet hours of early morning. My cognitive stamina is at its peak right after waking, and there are virtually zero digital distractions or emails demanding immediate attention.',
        'I try to read every single evening before bed. While I appreciate the portability of digital e-readers when traveling, I still maintain an emotional attachment to physical paper books—there is a tactile satisfaction in turning physical pages.',
      ],
      2: [
        'I would like to talk about a challenging milestone I achieved last year, which was spearheading the development of an open-access environmental monitoring platform for my local community council. The objective was to deploy low-cost air quality sensors across five high-traffic zones to track particulate matter levels. We faced significant logistical hurdles initially, including limited budget allocation and recurrent sensor connectivity glitches during heavy rain. Fortunately, I collaborated closely with an experienced electronics engineer who volunteered his weekends to optimize our microcontrollers. Overcoming these technical bottlenecks instilled immense self-confidence in my problem-solving capabilities, and the live data ultimately persuaded municipal authorities to implement traffic-calming measures around primary schools.',
      ],
      3: [
        'In many industrialized economies, societal validation is intimately tethered to visible consumerism. Material wealth offers tangible, easily quantifiable benchmarks of status, whereas inner fulfillment or civic altruism are intrinsically subjective and less publicly conspicuous.',
        'Educational curricula should actively de-stigmatize failure by shifting from high-stakes rote examinations towards iterative project-based learning. When students are encouraged to debug errors and refine working prototypes, they internalize resilience as an essential component of the learning cycle rather than a permanent deficit.',
        'Digital collaboration platforms have undoubtedly dismantled geographical barriers, enabling cross-disciplinary international synthesis. However, asynchronous remote work also introduces communicative friction, such as misinterpreting cultural nuances in written text and navigating disparate time zones.',
      ],
    };

    const partSamples = sampleBanks[selectedPart];
    const next: Record<string, string> = { ...candidateResponses };

    questionsForPart.forEach((q, idx) => {
      next[q.id] = partSamples[idx % partSamples.length];
    });

    setCandidateResponses(next);
    if (onSaveResponses) {
      onSaveResponses(next);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Module Top Bar */}
      <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 text-xs font-bold rounded bg-purple-100 text-purple-800">
              Speaking Practice Interview
            </span>
            {onOpenExamSelector && (
              <button
                onClick={onOpenExamSelector}
                className="flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-bold rounded-md bg-stone-900 text-white hover:bg-stone-800 transition-colors cursor-pointer shadow-xs"
                title="Change Exam Set"
              >
                <span>{formattedSetBadge}</span>
                <span className="text-stone-400 font-normal">▾ Switch Test</span>
              </button>
            )}
            <span className="text-xs text-stone-500">3 Parts • Instant On-Device Rubric Assessor • 11-14 mins</span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 mt-1">
            Part {selectedPart}: {selectedPart === 1 ? 'Introduction & Interview' : selectedPart === 2 ? 'Individual Long Turn (Cue Card)' : 'Two-Way Analytical Discussion'}
          </h1>
          <p className="text-sm text-stone-600 mt-0.5">
            Voice-enabled virtual examiner assessing Fluency, Lexical Resource, Grammar, and Delivery
          </p>
        </div>

        {/* Controls: Part Selector & Granular Reset */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 bg-stone-100 p-1 rounded-xl">
            {[1, 2, 3].map((p) => (
              <button
                key={p}
                onClick={() => {
                  setSelectedPart(p as 1 | 2 | 3);
                  setActiveQuestionIndex(0);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedPart === p
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-500 hover:text-stone-800'
                }`}
              >
                Part {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetSection}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-stone-200 bg-white hover:bg-red-50 text-stone-600 hover:text-red-700 hover:border-red-300 text-xs font-semibold transition-all cursor-pointer shadow-2xs"
            title="Reset recorded answers and evaluation specifically for Speaking section in Exam Set"
          >
            <RotateCcw className="w-3.5 h-3.5 text-stone-400 hover:text-red-600" />
            <span>Reset Section</span>
          </button>
        </div>
      </div>

      {/* In-app Notice/Error Banner */}
      {bannerNotice && (
        <div
          className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 text-xs animate-fadeIn ${
            bannerNotice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : bannerNotice.type === 'warning'
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-purple-50 border-purple-200 text-purple-800'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-current" />
            <span className="font-medium">{bannerNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="font-bold hover:opacity-75 cursor-pointer ml-2 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Main Speaking Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Examiner Questions & Virtual Voice */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-stone-900 text-white rounded-2xl p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-600 flex items-center justify-center text-white">
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-purple-300 uppercase tracking-wider">
                    Virtual Speaking Assessor
                  </div>
                  <div className="text-xs text-stone-400">Dr. Catherine Wells (Senior Certified English Assessor)</div>
                </div>
              </div>

              <button
                onClick={() => speakQuestion(currentQuestion.question)}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  isExaminerSpeaking
                    ? 'bg-purple-600 border-purple-500 text-white animate-pulse'
                    : 'bg-stone-800 border-stone-700 text-stone-300 hover:text-white'
                }`}
                title="Listen to examiner ask this question"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>

            {/* Examiner Prompt Box */}
            <div className="p-4 rounded-xl bg-stone-800/80 border border-stone-700/80 space-y-2">
              <div className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider">
                Topic: {currentQuestion.topic}
              </div>
              <p className="text-base font-semibold text-stone-100 leading-snug">
                "{currentQuestion.question}"
              </p>
            </div>

            {/* Part 2 Cue Card Bullets & Prep Scratchpad */}
            {selectedPart === 2 && currentQuestion.bulletPoints && (
              <div className="space-y-3 pt-2 border-t border-stone-800">
                <div className="text-xs font-semibold text-stone-300">You should say:</div>
                <ul className="text-xs text-stone-300 space-y-1.5 list-disc list-inside">
                  {currentQuestion.bulletPoints.map((bp, i) => (
                    <li key={i}>{bp}</li>
                  ))}
                </ul>

                {/* 1-Minute Prep Timer */}
                <div className="p-3.5 rounded-xl bg-stone-800 border border-stone-700 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <div>
                      <div className="text-[11px] text-stone-400 font-semibold">1-Minute Prep Time</div>
                      <div className="text-base font-mono font-bold text-amber-400">
                        {part2PrepTimeSec}s remaining
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setIsPart2PrepRunning(!isPart2PrepRunning)}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-stone-700 hover:bg-stone-600 text-stone-200 cursor-pointer"
                    >
                      {isPart2PrepRunning ? 'Pause' : 'Start Prep'}
                    </button>
                    <button
                      onClick={() => {
                        setIsPart2PrepRunning(false);
                        setPart2PrepTimeSec(60);
                      }}
                      className="p-1 rounded-lg bg-stone-700 hover:bg-stone-600 text-stone-300 cursor-pointer"
                      title="Reset prep timer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Candidate Prep Notes Scratchpad */}
                <div>
                  <div className="text-xs font-semibold text-stone-300 mb-1">
                    Candidate Preparation Notes (Jot down keywords):
                  </div>
                  <textarea
                    value={part2Notes}
                    onChange={(e) => setPart2Notes(e.target.value)}
                    rows={3}
                    placeholder="e.g. air quality sensors, university team, rain delay, council presentation..."
                    className="w-full p-2.5 rounded-lg bg-stone-800 border border-stone-700 text-xs text-stone-200 focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            )}

            {/* Question Selector for Part 1 & Part 3 */}
            {selectedPart !== 2 && (
              <div className="flex items-center justify-between pt-2 border-t border-stone-800 text-xs">
                <span className="text-stone-400">
                  Question {activeQuestionIndex + 1} of {questionsForPart.length}
                </span>
                <div className="flex gap-1.5">
                  {questionsForPart.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveQuestionIndex(idx)}
                      className={`w-7 h-7 rounded-lg font-bold text-xs cursor-pointer ${
                        activeQuestionIndex === idx
                          ? 'bg-purple-600 text-white'
                          : 'bg-stone-800 text-stone-400 hover:bg-stone-700'
                      }`}
                    >
                      Q{idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Demo Pre-fill */}
            <div className="pt-2 border-t border-stone-800 flex items-center justify-between">
              <span className="text-xs text-stone-400">Try sample candidate speech:</span>
              <button
                onClick={loadSampleResponse}
                className="text-xs font-semibold text-purple-400 hover:text-purple-300 underline cursor-pointer"
              >
                Load Sample Audio Transcript
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Candidate Speaking Console & Evaluation */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-4">
            {/* Live Mic & Status Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-200">
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleRecording}
                  className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all cursor-pointer shadow-md ${
                    isListening
                      ? 'bg-red-600 text-white animate-pulse shadow-red-500/30'
                      : 'bg-stone-900 text-white hover:bg-stone-800'
                  }`}
                  title={isListening ? 'Stop Recording' : 'Start Speaking via Microphone'}
                >
                  {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>
                <div>
                  <div className="text-xs font-bold text-stone-900">
                    {isListening ? 'Recording in progress...' : 'Microphone Ready'}
                  </div>
                  <div className="text-xs text-stone-500">
                    {isListening
                      ? 'Speak clearly into your microphone'
                      : 'Click mic or type your speech below'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleLocalAudioRecording}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isRecordingAudio
                    ? 'bg-amber-500 text-white border-amber-600 animate-pulse'
                    : 'bg-stone-100 text-stone-700 border-stone-200 hover:bg-stone-200'
                }`}
                title="Record your voice strictly on this device for self-playback (0 network uploads)"
              >
                {isRecordingAudio ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isRecordingAudio ? 'Stop Recording' : 'Record Voice (Local)'}</span>
              </button>

              <button
                onClick={handleEvaluateSpeaking}
                disabled={isEvaluating}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
              >
                {isEvaluating ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Evaluating...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" /> Evaluate Speaking (Free)
                  </>
                )}
              </button>
            </div>

            {recordedAudioUrls[currentQuestion.id] && (
              <div className="bg-purple-50/70 border border-purple-200 rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-purple-900">
                  <span>Self-Playback Recording (stored privately in your browser)</span>
                  <button
                    type="button"
                    onClick={() => {
                      const qId = currentQuestion.id;
                      setRecordedAudioUrls((prev) => {
                        if (prev[qId]) {
                          try {
                            URL.revokeObjectURL(prev[qId]);
                          } catch {
                            // ignore
                          }
                        }
                        const next = { ...prev };
                        delete next[qId];
                        return next;
                      });
                    }}
                    className="text-purple-700 hover:text-red-600 underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
                <audio controls src={recordedAudioUrls[currentQuestion.id]} className="w-full h-9" />
              </div>
            )}

            {/* Candidate Response Transcript Canvas */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span className="font-semibold text-stone-700">Spoken Response Transcript:</span>
                <span>
                  Words:{' '}
                  {(candidateResponses[currentQuestion.id] || '')
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean).length}
                </span>
              </div>
              <textarea
                value={candidateResponses[currentQuestion.id] || ''}
                onChange={(e) => {
                  const next = {
                    ...candidateResponses,
                    [currentQuestion.id]: e.target.value,
                  };
                  setCandidateResponses(next);
                  if (onSaveResponses) {
                    onSaveResponses(next);
                  }
                }}
                rows={9}
                placeholder="Your spoken words will appear here in real time as you talk, or you can type directly..."
                className="w-full p-4 rounded-xl border border-stone-200 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 text-sm leading-relaxed outline-none resize-y text-stone-900"
              />
            </div>
          </div>

          {/* On-Device Speaking Assessment */}
          {assessment && (
            <div className="bg-white rounded-2xl p-6 border border-stone-200 shadow-sm space-y-6">
              {/* Overall Banner */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 rounded-xl bg-gradient-to-br from-stone-900 to-stone-800 text-white">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        assessment.isFallback ? 'text-amber-400' : 'text-emerald-400'
                      }`}
                    >
                      {assessment.isFallback
                        ? assessment.evaluationMode || 'Automated Rule-Based Estimate (Offline/Fallback Mode)'
                        : 'FREE ON-DEVICE RUBRIC ASSESSMENT'}
                    </span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/10 text-stone-200">
                      Unofficial Band 9-Scale Practice Assessment
                    </span>
                  </div>
                  <h3 className="text-lg font-bold mt-0.5">
                    Estimated Speaking Band: {assessment.overallBandScore.toFixed(1)}
                  </h3>
                  <p className="text-xs text-stone-300 mt-1 max-w-lg">
                    {assessment.bandDescriptorSummary}
                  </p>
                </div>
                <div className="text-center bg-white/10 px-4 py-2 rounded-xl backdrop-blur-xs shrink-0 self-center sm:self-auto">
                  <div className="text-[10px] text-stone-300 uppercase tracking-wider font-semibold">
                    Estimated Band
                  </div>
                  <div className="text-3xl font-black text-amber-400">
                    {assessment.overallBandScore.toFixed(1)}
                  </div>
                </div>
              </div>

              {/* 4 Standardized Criteria Breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 1. Fluency & Coherence */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">Fluency & Coherence</span>
                    <span className="text-sm font-black text-purple-600">
                      Band {assessment.fluencyCoherenceScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {assessment.fluencyCoherenceFeedback}
                  </p>
                </div>

                {/* 2. Lexical Resource */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">Lexical Resource</span>
                    <span className="text-sm font-black text-purple-600">
                      Band {assessment.lexicalResourceScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {assessment.lexicalResourceFeedback}
                  </p>
                </div>

                {/* 3. Grammatical Range and Accuracy */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">Grammatical Range & Acc.</span>
                    <span className="text-sm font-black text-purple-600">
                      Band {assessment.grammaticalRangeScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {assessment.grammaticalRangeFeedback}
                  </p>
                </div>

                {/* 4. Pronunciation and Delivery */}
                <div className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-stone-900">Pronunciation & Delivery</span>
                    <span className="text-sm font-black text-purple-600">
                      Band {assessment.pronunciationIntonationScore.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    {assessment.pronunciationIntonationFeedback}
                  </p>
                </div>
              </div>

              {/* Filler Word Analysis */}
              {assessment.fillerWordAnalysis && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600" /> Speech Rhythm & Filler
                    Word Analysis
                  </div>
                  <p className="text-xs text-amber-800 leading-relaxed">
                    {assessment.fillerWordAnalysis}
                  </p>
                </div>
              )}

              {/* Vocabulary Upgrades */}
              {assessment.vocabularyUpgrades && assessment.vocabularyUpgrades.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider">
                    Idiomatic & Lexical Upgrades for Speaking
                  </h4>
                  <div className="border border-stone-200 rounded-xl overflow-hidden text-xs">
                    <div className="grid grid-cols-3 bg-stone-100 p-2.5 font-bold text-stone-700">
                      <div>You Spoke</div>
                      <div>Native / Idiomatic Upgrade</div>
                      <div>Context</div>
                    </div>
                    {assessment.vocabularyUpgrades.map((v, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-3 p-2.5 border-t border-stone-200 hover:bg-stone-50 transition-colors"
                      >
                        <div className="text-red-700 font-medium line-through">{v.spoken}</div>
                        <div className="text-purple-700 font-bold">{v.recommended}</div>
                        <div className="text-stone-600">{v.context}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Model Band 8.5+ Answer */}
              {assessment.modelAnswer && (
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2">
                  <h4 className="text-xs font-bold text-stone-900 flex items-center gap-1.5 uppercase tracking-wider">
                    <Award className="w-3.5 h-3.5 text-amber-600" /> Model Band 8.5+ Spoken Response
                  </h4>
                  <p className="text-xs text-stone-700 leading-relaxed italic">
                    "{assessment.modelAnswer}"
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
