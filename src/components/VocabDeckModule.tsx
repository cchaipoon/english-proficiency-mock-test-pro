import React, { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  Plus,
  RotateCcw,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  BookOpen,
  Volume2,
  Search,
  AlertTriangle,
  Shuffle,
  GraduationCap,
} from 'lucide-react';
import { VocabFlashcard } from '../types';
import {
  VOCAB_COACH_ENTRIES,
  VOCAB_COACH_CATEGORIES,
  VocabCoachCategory,
  VocabCoachEntry,
  ExamSkillTag,
} from '../data/vocabCoachData';

interface VocabDeckModuleProps {
  cards: VocabFlashcard[];
  onAddCard: (input: {
    term: string;
    source: VocabFlashcard['source'];
    promptContext?: string;
    correctionOrUpgrade?: string;
    explanation?: string;
  }) => void;
  onReviewCard: (cardId: string, rating: 'again' | 'good' | 'easy') => void;
  onDeleteCard: (cardId: string) => void;
  onClearAllCards: () => void;
}

const SOURCE_BADGES: Record<VocabFlashcard['source'], { label: string; style: string }> = {
  listening: { label: 'Listening', style: 'bg-red-50 text-red-700 border-red-200' },
  reading: { label: 'Reading', style: 'bg-blue-50 text-blue-700 border-blue-200' },
  writing: { label: 'Writing', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  speaking: { label: 'Speaking', style: 'bg-purple-50 text-purple-700 border-purple-200' },
  manual: { label: 'Custom', style: 'bg-stone-100 text-stone-700 border-stone-200' },
};

const SKILL_FILTERS: Array<'All' | ExamSkillTag> = ['All', 'Listening', 'Reading', 'Writing', 'Speaking'];

function pickQuizQuestion(
  pool: VocabCoachEntry[],
  excludeId?: string
): { target: VocabCoachEntry; options: VocabCoachEntry[] } {
  const candidates = pool.length > 1 ? pool.filter((e) => e.id !== excludeId) : pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)] || VOCAB_COACH_ENTRIES[0];
  const others = VOCAB_COACH_ENTRIES.filter((e) => e.id !== target.id)
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);
  const options = [target, ...others].sort(() => Math.random() - 0.5);
  return { target, options };
}

export const VocabDeckModule: React.FC<VocabDeckModuleProps> = ({
  cards,
  onAddCard,
  onReviewCard,
  onDeleteCard,
  onClearAllCards,
}) => {
  const [filterSource, setFilterSource] = useState<'all' | VocabFlashcard['source']>('all');
  const [mode, setMode] = useState<'studio' | 'drill' | 'review' | 'browse'>('studio');
  const [isFlipped, setIsFlipped] = useState(false);
  const [newTerm, setNewTerm] = useState('');
  const [newNote, setNewNote] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  // Studio filter state
  const [studioQuery, setStudioQuery] = useState('');
  const [studioCategory, setStudioCategory] = useState<'all' | VocabCoachCategory>('all');
  const [studioSkill, setStudioSkill] = useState<'All' | ExamSkillTag>('All');
  const [pronounceAccent, setPronounceAccent] = useState<'en-GB' | 'en-US' | 'en-AU'>('en-GB');

  // Drill state
  const [drillType, setDrillType] = useState<'paraphrase' | 'sentence'>('paraphrase');
  const [drillQuestion, setDrillQuestion] = useState(() => pickQuizQuestion(VOCAB_COACH_ENTRIES));
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [drillStats, setDrillStats] = useState({ correct: 0, total: 0, streak: 0 });

  const nowMs = Date.now();

  const savedTermsSet = useMemo(() => {
    return new Set(cards.map((c) => c.term.toLowerCase()));
  }, [cards]);

  const dueCards = useMemo(() => {
    return cards.filter((c) => {
      const matchSource = filterSource === 'all' || c.source === filterSource;
      return matchSource && Date.parse(c.nextReviewAt) <= nowMs;
    });
  }, [cards, filterSource, nowMs]);

  const filteredCards = useMemo(() => {
    return cards.filter((c) => filterSource === 'all' || c.source === filterSource);
  }, [cards, filterSource]);

  const filteredStudioEntries = useMemo(() => {
    const q = studioQuery.trim().toLowerCase();
    return VOCAB_COACH_ENTRIES.filter((entry) => {
      if (studioCategory !== 'all' && entry.category !== studioCategory) return false;
      if (studioSkill !== 'All' && !entry.modules.includes(studioSkill)) return false;
      if (!q) return true;
      return (
        entry.targetWord.toLowerCase().includes(q) ||
        entry.basicWord.toLowerCase().includes(q) ||
        entry.synonyms.some((s) => s.toLowerCase().includes(q)) ||
        entry.collocations.some((c) => c.toLowerCase().includes(q)) ||
        entry.howToUse.toLowerCase().includes(q)
      );
    });
  }, [studioQuery, studioCategory, studioSkill]);

  const activeCard = dueCards[0] || null;

  const speakWord = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = pronounceAccent;
      utterance.rate = 0.92;
      const voices = window.speechSynthesis.getVoices();
      const matched = voices.find((v) => v.lang.toLowerCase().startsWith(pronounceAccent.toLowerCase()));
      if (matched) utterance.voice = matched;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech synthesis restrictions
    }
  };

  const addStudioEntryToDeck = (entry: VocabCoachEntry) => {
    const primarySource: VocabFlashcard['source'] =
      entry.modules[0] === 'Listening'
        ? 'listening'
        : entry.modules[0] === 'Reading'
        ? 'reading'
        : entry.modules[0] === 'Speaking'
        ? 'speaking'
        : 'writing';

    onAddCard({
      term: entry.targetWord,
      source: primarySource,
      promptContext: `Upgrades "${entry.basicWord}" • ${entry.category}`,
      correctionOrUpgrade: `Synonyms: ${entry.synonyms.join(', ')}`,
      explanation: `${entry.howToUse} Example: "${entry.exampleSentence}"`,
    });
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerm.trim()) return;
    onAddCard({
      term: newTerm.trim(),
      source: 'manual',
      explanation: newNote.trim() || undefined,
    });
    setNewTerm('');
    setNewNote('');
    setShowAddForm(false);
  };

  const handleRate = (rating: 'again' | 'good' | 'easy') => {
    if (!activeCard) return;
    onReviewCard(activeCard.id, rating);
    setIsFlipped(false);
  };

  const handleAnswerDrill = (optionId: string) => {
    if (selectedOptionId) return;
    setSelectedOptionId(optionId);
    const isCorrect = optionId === drillQuestion.target.id;
    setDrillStats((prev) => ({
      correct: prev.correct + (isCorrect ? 1 : 0),
      total: prev.total + 1,
      streak: isCorrect ? prev.streak + 1 : 0,
    }));
  };

  const handleNextDrill = () => {
    const pool = filteredStudioEntries.length >= 4 ? filteredStudioEntries : VOCAB_COACH_ENTRIES;
    setDrillQuestion(pickQuizQuestion(pool, drillQuestion.target.id));
    setSelectedOptionId(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 text-xs font-bold rounded bg-amber-100 text-amber-800">
              Band 7–9 Vocab Studio &amp; Spaced Repetition
            </span>
            <span className="text-xs text-stone-500">100% Free • Offline • Zero API Cost</span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5 text-amber-600" />
            Exam Vocabulary, Synonyms &amp; Flashcard Deck
          </h1>
          <p className="text-xs sm:text-sm text-stone-600">
            Master high-frequency vocabulary across Listening, Reading, Writing &amp; Speaking with synonym ladders, collocations, usage tips, and spaced-repetition flashcards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Custom Word</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher Bar */}
      <div className="flex flex-wrap items-center gap-2 bg-white p-2 rounded-2xl border border-stone-200 shadow-2xs">
        <button
          type="button"
          onClick={() => setMode('studio')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
            mode === 'studio'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <GraduationCap className="w-3.5 h-3.5" />
          <span>Exam Vocab Studio ({VOCAB_COACH_ENTRIES.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('drill')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
            mode === 'drill'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Paraphrase &amp; Upgrade Drill</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('review')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
            mode === 'review'
              ? 'bg-amber-600 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>My Review Due ({dueCards.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setMode('browse')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
            mode === 'browse'
              ? 'bg-stone-900 text-white shadow-xs'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>My Saved Cards ({cards.length})</span>
        </button>
      </div>

      {/* Add Card Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="text-xs font-bold text-amber-900">Add a Custom Flashcard to Your Deck</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newTerm}
              onChange={(e) => setNewTerm(e.target.value)}
              placeholder="Word, phrase, or answer to remember..."
              required
              className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="Meaning, synonym, or example sentence (optional)..."
              className="px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs text-stone-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:bg-amber-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
            >
              Save Card
            </button>
          </div>
        </form>
      )}

      {/* MODE 1: EXAM VOCAB STUDIO */}
      {mode === 'studio' && (
        <div className="space-y-4">
          {/* Search & Filters */}
          <div className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3 shadow-2xs">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studioQuery}
                  onChange={(e) => setStudioQuery(e.target.value)}
                  placeholder="Search a basic word (e.g. 'go up', 'make worse', 'important') or target word / synonym..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white text-xs text-stone-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center gap-1.5 text-xs shrink-0">
                <span className="text-stone-500 font-medium">Audio:</span>
                {(['en-GB', 'en-US', 'en-AU'] as const).map((acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => setPronounceAccent(acc)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold border cursor-pointer transition-colors ${
                      pronounceAccent === acc
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                    }`}
                  >
                    {acc === 'en-GB' ? 'UK' : acc === 'en-US' ? 'US' : 'AU'}
                  </button>
                ))}
              </div>
            </div>

            {/* Skill Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-stone-500 mr-1">Skill:</span>
              {SKILL_FILTERS.map((skill) => (
                <button
                  key={skill}
                  type="button"
                  onClick={() => setStudioSkill(skill)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                    studioSkill === skill
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
                  }`}
                >
                  {skill}
                </button>
              ))}
            </div>

            {/* Category Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setStudioCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                  studioCategory === 'all'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                }`}
              >
                All Packs ({VOCAB_COACH_ENTRIES.length})
              </button>
              {VOCAB_COACH_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setStudioCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                    studioCategory === cat
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Vocabulary Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredStudioEntries.length === 0 ? (
              <div className="md:col-span-2 bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
                No vocabulary entries match &ldquo;{studioQuery}&rdquo;. Try another keyword like &ldquo;increase&rdquo;, &ldquo;worse&rdquo;, or &ldquo;important&rdquo;.
              </div>
            ) : (
              filteredStudioEntries.map((entry) => {
                const isAlreadySaved = savedTermsSet.has(entry.targetWord.toLowerCase());
                return (
                  <div
                    key={entry.id}
                    className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs hover:border-stone-300 transition-all flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-3">
                      {/* Top row: Basic -> Target + Pronounce */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-blue-50 text-blue-700 border border-blue-200">
                              {entry.bandLevel}
                            </span>
                            <span className="text-[11px] text-stone-400 italic">{entry.partOfSpeech}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 font-medium">
                              {entry.category}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                            <span className="text-xs line-through text-stone-400 font-medium">
                              {entry.basicWord}
                            </span>
                            <span className="text-stone-400 text-xs">→</span>
                            <h3 className="text-lg font-black text-stone-900">{entry.targetWord}</h3>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => speakWord(entry.targetWord)}
                          className="p-2 rounded-xl bg-stone-100 hover:bg-blue-50 text-stone-700 hover:text-blue-700 border border-stone-200 transition-colors cursor-pointer shrink-0"
                          title={`Pronounce "${entry.targetWord}" (${pronounceAccent})`}
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Synonyms Ladder */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-stone-500">Synonyms:</span>
                        {entry.synonyms.map((syn) => (
                          <span
                            key={syn}
                            className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-semibold"
                          >
                            {syn}
                          </span>
                        ))}
                      </div>

                      {/* Collocations */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-stone-500">Collocations:</span>
                        {entry.collocations.map((col) => (
                          <span
                            key={col}
                            className="px-2 py-0.5 rounded-md bg-stone-100 text-stone-700 text-[11px] font-medium"
                          >
                            {col}
                          </span>
                        ))}
                      </div>

                      {/* How to Use */}
                      <div className="text-xs text-stone-700 leading-relaxed bg-stone-50 rounded-xl p-3 border border-stone-100 space-y-1.5">
                        <div>
                          <span className="font-bold text-stone-900">How to use:</span> {entry.howToUse}
                        </div>
                        <div className="text-stone-600 italic">
                          &ldquo;{entry.exampleSentence}&rdquo;
                        </div>
                      </div>

                      {/* Paraphrase Trap (Listening/Reading) */}
                      {entry.paraphraseTrap && (
                        <div className="text-[11px] text-blue-800 bg-blue-50/70 border border-blue-200 rounded-lg px-2.5 py-1.5">
                          <span className="font-bold">Exam Paraphrase Trap:</span> {entry.paraphraseTrap}
                        </div>
                      )}

                      {/* Common Mistake Warning */}
                      {entry.commonMistake && (
                        <div className="flex items-start gap-1.5 text-[11px] text-amber-900 bg-amber-50/70 border border-amber-200 rounded-lg px-2.5 py-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            <span className="font-bold">Watch out:</span> {entry.commonMistake}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Footer: Skills + Add to Deck */}
                    <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-stone-100">
                      <div className="flex flex-wrap gap-1">
                        {entry.modules.map((m) => (
                          <span
                            key={m}
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-stone-100 text-stone-600"
                          >
                            {m}
                          </span>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => addStudioEntryToDeck(entry)}
                        disabled={isAlreadySaved}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                          isAlreadySaved
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default'
                            : 'bg-stone-900 hover:bg-stone-800 text-white'
                        }`}
                      >
                        {isAlreadySaved ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>In My Deck</span>
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="w-3.5 h-3.5" />
                            <span>Add to My Deck</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* MODE 2: PARAPHRASE & SENTENCE UPGRADE DRILL */}
      {mode === 'drill' && (
        <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDrillType('paraphrase');
                  setSelectedOptionId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  drillType === 'paraphrase'
                    ? 'bg-blue-600 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Paraphrase Match
              </button>
              <button
                type="button"
                onClick={() => {
                  setDrillType('sentence');
                  setSelectedOptionId(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  drillType === 'sentence'
                    ? 'bg-blue-600 text-white'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                Sentence Upgrade
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs font-bold">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                Score: {drillStats.correct}/{drillStats.total}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                Streak: {drillStats.streak}
              </span>
            </div>
          </div>

          <div className="text-center space-y-3 py-2">
            <div className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
              {drillType === 'paraphrase'
                ? 'Choose the Band 7.5–8.5 synonym / upgrade for:'
                : 'Choose the best collocation to complete this exam sentence:'}
            </div>
            {drillType === 'paraphrase' ? (
              <div className="text-2xl sm:text-3xl font-black text-stone-900">
                &ldquo;{drillQuestion.target.basicWord}&rdquo;
              </div>
            ) : (
              <p className="text-base sm:text-lg font-semibold text-stone-900 max-w-2xl mx-auto leading-relaxed">
                {drillQuestion.target.quizSentence}
              </p>
            )}
            <div className="text-xs text-stone-500">
              Category: <span className="font-semibold text-stone-700">{drillQuestion.target.category}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl mx-auto">
            {drillQuestion.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const isRight = opt.id === drillQuestion.target.id;
              let btnStyle =
                'bg-stone-50 hover:bg-stone-100 border-stone-200 text-stone-900';
              if (selectedOptionId) {
                if (isRight) {
                  btnStyle = 'bg-emerald-600 border-emerald-700 text-white';
                } else if (isSelected && !isRight) {
                  btnStyle = 'bg-red-600 border-red-700 text-white';
                } else {
                  btnStyle = 'bg-stone-50 border-stone-200 text-stone-400 opacity-70';
                }
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleAnswerDrill(opt.id)}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${btnStyle}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold">{opt.targetWord}</span>
                    {selectedOptionId && isRight && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    {selectedOptionId && isSelected && !isRight && <XCircle className="w-4 h-4 shrink-0" />}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      selectedOptionId && (isRight || isSelected) ? 'text-white/85' : 'text-stone-500'
                    }`}
                  >
                    {opt.partOfSpeech} • {opt.bandLevel}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedOptionId && (
            <div className="max-w-2xl mx-auto bg-stone-50 border border-stone-200 rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="font-bold text-stone-900">
                {selectedOptionId === drillQuestion.target.id
                  ? '✓ Spot on!'
                  : `Answer: ${drillQuestion.target.targetWord}`}{' '}
                — Synonyms: {drillQuestion.target.synonyms.join(', ')}
              </div>
              <p className="text-stone-700">{drillQuestion.target.howToUse}</p>
              <p className="text-stone-600 italic">&ldquo;{drillQuestion.target.exampleSentence}&rdquo;</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => addStudioEntryToDeck(drillQuestion.target)}
                  disabled={savedTermsSet.has(drillQuestion.target.targetWord.toLowerCase())}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold cursor-pointer disabled:opacity-60"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  <span>
                    {savedTermsSet.has(drillQuestion.target.targetWord.toLowerCase())
                      ? 'Saved in My Deck'
                      : 'Save to My Deck'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleNextDrill}
                  className="px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white font-bold cursor-pointer"
                >
                  Next Question →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Source Filter Chips (for Review / Browse modes) */}
      {(mode === 'review' || mode === 'browse') && (
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'listening', 'reading', 'writing', 'speaking', 'manual'] as const).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => {
                setFilterSource(src);
                setIsFlipped(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border capitalize cursor-pointer transition-colors ${
                filterSource === src
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-white text-stone-600 border-stone-200 hover:bg-stone-50'
              }`}
            >
              {src === 'all' ? `All (${cards.length})` : src === 'manual' ? 'Custom' : src}
            </button>
          ))}

          {cards.length > 0 && (
            <div className="ml-auto">
              {confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onClearAllCards();
                      setConfirmClear(false);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1 rounded-lg bg-stone-200 text-stone-700 text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-stone-500 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Deck</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 3: SPACED-REPETITION REVIEW */}
      {mode === 'review' &&
        (activeCard ? (
          <div className="bg-white rounded-3xl border border-stone-200 shadow-sm p-6 sm:p-10 text-center space-y-6">
            <div className="flex items-center justify-between text-xs text-stone-500">
              <span
                className={`px-2 py-0.5 rounded-md border font-semibold ${
                  SOURCE_BADGES[activeCard.source].style
                }`}
              >
                {SOURCE_BADGES[activeCard.source].label}
                {activeCard.examSetId ? ` • Set #${activeCard.examSetId}` : ''}
              </span>
              <span className="inline-flex items-center gap-1 font-medium">
                <Clock className="w-3.5 h-3.5" />
                {dueCards.length} due now
              </span>
            </div>

            <div
              onClick={() => setIsFlipped(!isFlipped)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsFlipped(!isFlipped);
                }
              }}
              className="min-h-[180px] rounded-2xl border-2 border-dashed border-stone-200 hover:border-amber-300 bg-stone-50/70 p-6 flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors"
            >
              {!isFlipped ? (
                <>
                  <div className="text-[11px] uppercase tracking-wider font-bold text-stone-400">
                    Front — Recall the meaning / answer
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-stone-900 break-words">
                    {activeCard.term}
                  </div>
                  {activeCard.promptContext && (
                    <p className="text-xs text-stone-500 max-w-lg italic">
                      Context: {activeCard.promptContext}
                    </p>
                  )}
                  <span className="text-xs text-amber-700 font-semibold mt-2">
                    Click to reveal answer / notes
                  </span>
                </>
              ) : (
                <>
                  <div className="text-[11px] uppercase tracking-wider font-bold text-emerald-600">
                    Back — Review Notes
                  </div>
                  <div className="text-xl sm:text-2xl font-bold text-stone-900 break-words">
                    {activeCard.term}
                  </div>
                  {activeCard.correctionOrUpgrade && (
                    <div className="text-xs sm:text-sm font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5">
                      {activeCard.correctionOrUpgrade}
                    </div>
                  )}
                  {activeCard.explanation && (
                    <p className="text-xs sm:text-sm text-stone-600 max-w-xl leading-relaxed">
                      {activeCard.explanation}
                    </p>
                  )}
                </>
              )}
            </div>

            {isFlipped ? (
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => handleRate('again')}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Again (10m)
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('good')}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Good ({activeCard.reps === 0 ? '1d' : activeCard.reps === 1 ? '3d' : `${Math.max(1, Math.round((activeCard.intervalDays || 1) * activeCard.easeFactor))}d`})
                </button>
                <button
                  type="button"
                  onClick={() => handleRate('easy')}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Easy ({activeCard.reps === 0 ? '3d' : activeCard.reps === 1 ? '7d' : `${Math.max(2, Math.round((activeCard.intervalDays || 1) * activeCard.easeFactor * 1.25))}d`})
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsFlipped(true)}
                className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Show Answer</span>
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
              {cards.length > 0 ? <CheckCircle2 className="w-7 h-7" /> : <BookOpen className="w-7 h-7" />}
            </div>
            <h2 className="text-lg font-bold text-stone-900">
              {cards.length > 0 ? 'All caught up!' : 'Your Spaced-Repetition Deck is empty'}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
              {cards.length > 0
                ? 'You have reviewed every card due right now. Add more words from the Exam Vocab Studio or missed Listening/Reading questions.'
                : 'Browse the Exam Vocab Studio above and click "Add to My Deck" on any Band 7–9 word, or save missed answers from Listening & Reading.'}
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-700 font-semibold pt-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Included automatically in your JSON backup</span>
            </div>
          </div>
        ))}

      {/* MODE 4: BROWSE SAVED CARDS */}
      {mode === 'browse' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredCards.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
              No saved flashcards match this filter yet.
            </div>
          ) : (
            filteredCards.map((card) => (
              <div
                key={card.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-col justify-between gap-2 shadow-2xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded border ${
                        SOURCE_BADGES[card.source].style
                      }`}
                    >
                      {SOURCE_BADGES[card.source].label}
                      {card.examSetId ? ` • Set #${card.examSetId}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteCard(card.id)}
                      className="text-stone-400 hover:text-red-600 p-1 cursor-pointer"
                      title="Remove flashcard"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="text-sm font-bold text-stone-900 break-words">{card.term}</div>
                  {card.correctionOrUpgrade && (
                    <div className="text-[11px] font-medium text-amber-800">{card.correctionOrUpgrade}</div>
                  )}
                  {card.explanation && (
                    <p className="text-[11px] text-stone-500 line-clamp-2">{card.explanation}</p>
                  )}
                </div>
                <div className="text-[10px] text-stone-400 pt-1 border-t border-stone-100 flex items-center justify-between">
                  <span>Reps: {card.reps} • Interval: {card.intervalDays}d</span>
                  <span>
                    Next review: {new Date(card.nextReviewAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
