import React, { useMemo, useState } from 'react';
import {
  BookmarkCheck,
  Plus,
  RotateCcw,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { VocabFlashcard } from '../types';

interface VocabDeckModuleProps {
  cards: VocabFlashcard[];
  onAddCard: (input: {
    term: string;
    source: VocabFlashcard['source'];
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

export const VocabDeckModule: React.FC<VocabDeckModuleProps> = ({
  cards,
  onAddCard,
  onReviewCard,
  onDeleteCard,
  onClearAllCards,
}) => {
  const [filterSource, setFilterSource] = useState<'all' | VocabFlashcard['source']>('all');
  const [mode, setMode] = useState<'review' | 'browse'>('review');
  const [isFlipped, setIsFlipped] = useState(false);
  const [newTerm, setNewTerm] = useState('');
  const [newNote, setNewNote] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const nowMs = Date.now();

  const dueCards = useMemo(() => {
    return cards.filter((c) => {
      const matchSource = filterSource === 'all' || c.source === filterSource;
      return matchSource && Date.parse(c.nextReviewAt) <= nowMs;
    });
  }, [cards, filterSource, nowMs]);

  const filteredCards = useMemo(() => {
    return cards.filter((c) => filterSource === 'all' || c.source === filterSource);
  }, [cards, filterSource]);

  const activeCard = dueCards[0] || null;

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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 text-xs font-bold rounded bg-amber-100 text-amber-800">
              Spaced-Repetition Deck
            </span>
            <span className="text-xs text-stone-500">100% Free • Saved privately on device</span>
          </div>
          <h1 className="text-xl font-bold text-stone-900 flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5 text-amber-600" />
            Personal Vocabulary &amp; Mistake Flashcards
          </h1>
          <p className="text-xs sm:text-sm text-stone-600">
            Save missed Listening/Reading answers or add new words manually, then review them using simple SM-2 spaced repetition.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowAddForm(!showAddForm)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Word</span>
          </button>
          <div className="flex items-center bg-stone-100 p-1 rounded-xl text-xs">
            <button
              type="button"
              onClick={() => setMode('review')}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                mode === 'review' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
              }`}
            >
              Review ({dueCards.length})
            </button>
            <button
              type="button"
              onClick={() => setMode('browse')}
              className={`px-3 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                mode === 'browse' ? 'bg-white text-stone-900 shadow-2xs' : 'text-stone-500'
              }`}
            >
              All Cards ({filteredCards.length})
            </button>
          </div>
        </div>
      </div>

      {/* Add Card Form */}
      {showAddForm && (
        <form
          onSubmit={handleAdd}
          className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 sm:p-5 space-y-3"
        >
          <div className="text-xs font-bold text-amber-900">Add a New Flashcard</div>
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

      {/* Source Filter Chips */}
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

      {/* Review Mode */}
      {mode === 'review' ? (
        activeCard ? (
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
              {cards.length > 0 ? 'All caught up!' : 'Your Vocab Deck is empty'}
            </h2>
            <p className="text-xs sm:text-sm text-stone-500 max-w-md mx-auto">
              {cards.length > 0
                ? 'You have reviewed every card due right now. Missed answers from Listening & Reading will appear here whenever you click "Save to Vocab Deck".'
                : 'Click "Save to Vocab Deck" on any missed Listening or Reading question, or click "Add Word" above to build your personal spaced-repetition review deck.'}
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-amber-700 font-semibold pt-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Included automatically in your JSON backup</span>
            </div>
          </div>
        )
      ) : (
        /* Browse All Cards Mode */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredCards.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl border border-stone-200 p-8 text-center text-sm text-stone-500">
              No flashcards match this filter yet.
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
