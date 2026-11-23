// IELTS Listening Audio Narration Engine
// Multi-speaker natural voice synthesis, IELTS pre-listening announcer instructions,
// accent pack switching (British / American / Australian / International / Mixed),
// and strict speaker role-prefix stripping.

export type AccentPreset =
  | 'mixed'
  | 'british'
  | 'american'
  | 'australian'
  | 'international';

export interface AccentPresetOption {
  id: AccentPreset;
  label: string;
  shortLabel: string;
  description: string;
}

export const ACCENT_PRESET_OPTIONS: AccentPresetOption[] = [
  {
    id: 'mixed',
    label: 'Mixed Native (Exam Standard)',
    shortLabel: 'Mixed',
    description: 'Authentic mix of British, Australian, and North American speakers',
  },
  {
    id: 'british',
    label: 'British English (UK)',
    shortLabel: 'British',
    description: 'Natural Southern & Northern UK speakers',
  },
  {
    id: 'american',
    label: 'American English (US)',
    shortLabel: 'American',
    description: 'Natural General American native speakers',
  },
  {
    id: 'australian',
    label: 'Australian English (AU)',
    shortLabel: 'Australian',
    description: 'Natural Australian native speakers (neural/enhanced prioritized)',
  },
  {
    id: 'international',
    label: 'Irish, Canadian & NZ',
    shortLabel: 'Irish / CA / NZ',
    description: 'Diverse international native English accents',
  },
];

export interface DialogueLine {
  id: number;
  speaker: string; // Display speaker label, e.g. "Coordinator", "Caller", "Prof. Harrison"
  speakerKey: string; // Normalized speaker ID, e.g. "coordinator", "caller", "announcer"
  roleName: string; // Role title, e.g. "Coordinator", "Advisor", "Professor"
  personName?: string; // Personal name if available, e.g. "Clara", "Liam", "Helen"
  genderHint: 'female' | 'male' | 'unknown';
  text: string; // Clean spoken text with NO speaker label or role prefix!
  wordCount: number;
  isInstruction?: boolean; // True for Test Announcer IELTS listening instructions
}

export interface SpeakerVoiceConfig {
  speakerKey: string;
  displayName: string;
  voice: SpeechSynthesisVoice | null;
  voiceName: string;
  qualityTier: 'neural' | 'enhanced' | 'standard';
  pitch: number;
  rateFactor: number;
  genderHint: 'female' | 'male' | 'unknown';
  accentLabel: string;
  colorScheme: {
    bg: string;
    text: string;
    border: string;
    activeBorder: string;
    activeBg: string;
    pulseDot: string;
  };
}

export interface CategorizedVoiceOption {
  voice: SpeechSynthesisVoice;
  accentGroup: 'British (UK)' | 'American (US)' | 'Australian (AU)' | 'Canadian (CA)' | 'Irish (IE)' | 'New Zealand (NZ)' | 'Other English';
  qualityTier: 'neural' | 'enhanced' | 'standard';
  qualityScore: number;
  gender: 'female' | 'male' | 'unknown';
  cleanLabel: string;
}

const FEMALE_TOKENS = new Set([
  'clara', 'helen', 'fiona', 'sarah', 'susan', 'mary', 'emily', 'anna', 'emma',
  'linda', 'laura', 'alice', 'karen', 'elizabeth', 'sophie', 'olivia', 'chloe',
  'jessica', 'rachel', 'amy', 'lucy', 'grace', 'zoe', 'ava', 'charlotte', 'hannah',
  'hazel', 'julia', 'rebecca', 'woman', 'female', 'mrs', 'ms', 'miss', 'mother',
  'mum', 'daughter', 'sister', 'dr. chen', 'maya', 'elena', 'priya', 'hannah',
]);

const MALE_TOKENS = new Set([
  'liam', 'arthur', 'julian', 'david', 'john', 'james', 'robert', 'michael',
  'simon', 'peter', 'george', 'paul', 'mark', 'alex', 'tom', 'daniel', 'richard',
  'charles', 'edward', 'brian', 'kevin', 'jason', 'steven', 'harrison', 'stewart',
  'man', 'male', 'mr', 'father', 'dad', 'son', 'brother', 'prof. harrison', 'oliver',
]);

const COLOR_PALETTES = [
  {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    border: 'border-indigo-200',
    activeBorder: 'border-indigo-500',
    activeBg: 'bg-indigo-100/70',
    pulseDot: 'bg-indigo-600',
  },
  {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    activeBorder: 'border-emerald-500',
    activeBg: 'bg-emerald-100/70',
    pulseDot: 'bg-emerald-600',
  },
  {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    activeBorder: 'border-amber-500',
    activeBg: 'bg-amber-100/70',
    pulseDot: 'bg-amber-600',
  },
  {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    activeBorder: 'border-rose-500',
    activeBg: 'bg-rose-100/70',
    pulseDot: 'bg-rose-600',
  },
  {
    bg: 'bg-cyan-50',
    text: 'text-cyan-700',
    border: 'border-cyan-200',
    activeBorder: 'border-cyan-500',
    activeBg: 'bg-cyan-100/70',
    pulseDot: 'bg-cyan-600',
  },
  {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    activeBorder: 'border-purple-500',
    activeBg: 'bg-purple-100/70',
    pulseDot: 'bg-purple-600',
  },
];

export const ANNOUNCER_COLOR_SCHEME = {
  bg: 'bg-stone-100',
  text: 'text-stone-800',
  border: 'border-stone-300',
  activeBorder: 'border-stone-700',
  activeBg: 'bg-stone-200/70',
  pulseDot: 'bg-red-500',
};

// Novelty / robotic legacy voice names that should be strongly deprioritized or avoided
const ROBOTIC_VOICE_PATTERN =
  /espeak|festival|mbrola|whisper|zarvox|trinoids|boing|bubbles|albert|bad news|bahh|bells|cellos|deranged|good news|hysterical|jester|organ|superstar|wobble|fred|ralph|junior|kathy|eloquence|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|compact/i;

// Known ultra-natural neural / online / studio browser voices (Edge Natural, Apple Premium/Siri, Chrome Google)
const NEURAL_VOICE_PATTERN =
  /natural|neural|online \(natural\)|wavenet|studio|premium|siri|google uk english|google us english|google australian/i;

// Known high-clarity enhanced / modern OS voices
const ENHANCED_VOICE_PATTERN =
  /enhanced|libby|sonia|ryan|maisie|natasha|william|aria|jenny|guy|steffan|clara|liam|connor|emily|mitchell|molly|ava|zoe|serena|matilda|stephanie|daniel|martha|arthur|oliver|samantha|allison|tom|evan|karen|gordon|moira|tessa|fiona/i;

/**
 * Score a SpeechSynthesisVoice for human-like naturalness (higher = more natural).
 * Strongly prefers Neural / Natural / Online / Premium / Enhanced / Google voices
 * and penalizes robotic novelty / legacy desktop voices (especially legacy en-AU voices).
 */
export function scoreVoiceNaturalness(voice: SpeechSynthesisVoice): {
  score: number;
  tier: 'neural' | 'enhanced' | 'standard';
} {
  const name = (voice.name || '').toLowerCase();
  const uri = (voice.voiceURI || '').toLowerCase();
  const combined = `${name} ${uri}`;

  if (ROBOTIC_VOICE_PATTERN.test(combined)) {
    return { score: -100, tier: 'standard' };
  }

  let score = 20;
  let tier: 'neural' | 'enhanced' | 'standard' = 'standard';

  if (NEURAL_VOICE_PATTERN.test(combined)) {
    score += 100;
    tier = 'neural';
  } else if (ENHANCED_VOICE_PATTERN.test(combined)) {
    score += 55;
    tier = 'enhanced';
  }

  // Cloud / remote voices in Chrome & Edge are almost always modern neural voices
  if (voice.localService === false && /google|microsoft|natural|online/i.test(combined)) {
    score += 25;
    if (tier === 'standard') tier = 'neural';
  }

  // Penalize legacy robotic Windows desktop SAPI voices when Natural alternatives exist
  if (/microsoft (catherine|james|david|zira|mark|hazel|george|susan|heera|ravi)\b/i.test(name) && !/natural|online/i.test(name)) {
    score -= 18;
    tier = 'standard';
  }

  // Legacy compact macOS Karen/Lee without (Enhanced)/(Premium) sound noticeably tinny compared to Enhanced/Neural
  if (/^(karen|lee)$/i.test(voice.name.trim())) {
    score -= 8;
  }

  return { score, tier };
}

/**
 * Determine canonical accent group for a voice.
 */
export function getVoiceAccentGroup(
  voice: SpeechSynthesisVoice
): CategorizedVoiceOption['accentGroup'] {
  const lang = (voice.lang || '').toLowerCase().replace('_', '-');
  const name = (voice.name || '').toLowerCase();

  if (lang.startsWith('en-gb') || /uk|british|england|scottish|wales|united kingdom/i.test(name)) {
    return 'British (UK)';
  }
  if (lang.startsWith('en-au') || /australian|australia/i.test(name)) {
    return 'Australian (AU)';
  }
  if (lang.startsWith('en-us') || /us english|united states|american/i.test(name)) {
    return 'American (US)';
  }
  if (lang.startsWith('en-ca') || /canadian|canada/i.test(name)) {
    return 'Canadian (CA)';
  }
  if (lang.startsWith('en-ie') || /irish|ireland/i.test(name)) {
    return 'Irish (IE)';
  }
  if (lang.startsWith('en-nz') || /new zealand|zealand/i.test(name)) {
    return 'New Zealand (NZ)';
  }
  return 'Other English';
}

/**
 * Format a friendly, clean display name for a SpeechSynthesisVoice.
 */
export function formatCleanVoiceName(voice: SpeechSynthesisVoice): string {
  return (voice.name || 'System Voice')
    .replace(/^Microsoft\s+/i, '')
    .replace(/\s*-\s*English\s*\([^)]*\)/i, '')
    .replace(/\s*\(Natural\)/i, ' (Natural)')
    .replace(/\s*Online/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Return English browser voices sorted by naturalness, grouped by accent.
 */
export function getRankedEnglishVoices(availableVoices: SpeechSynthesisVoice[]): CategorizedVoiceOption[] {
  const englishVoices = availableVoices.filter((v) =>
    (v.lang || '').toLowerCase().startsWith('en')
  );
  const pool = englishVoices.length > 0 ? englishVoices : availableVoices;

  const ranked = pool
    .map((voice) => {
      const { score, tier } = scoreVoiceNaturalness(voice);
      return {
        voice,
        accentGroup: getVoiceAccentGroup(voice),
        qualityTier: tier,
        qualityScore: score,
        gender: detectVoiceGender(voice),
        cleanLabel: formatCleanVoiceName(voice),
      };
    })
    // Filter out extreme novelty/robotic voices if any normal voices exist
    .sort((a, b) => b.qualityScore - a.qualityScore);

  const nonRobotic = ranked.filter((v) => v.qualityScore > -50);
  return nonRobotic.length > 0 ? nonRobotic : ranked;
}

/**
 * Build the IELTS-format Listening Test spoken & visual instructions for a section.
 * Section 1 always begins with the full IELTS Listening Test overview instructions;
 * Sections 2-4 begin with their section-specific announcer guidance.
 */
export function buildSectionInstructionLines(section: {
  id: number;
  title: string;
  context: string;
  questions: { id: number }[];
}): DialogueLine[] {
  const firstQ = section.questions[0]?.id ?? (section.id - 1) * 10 + 1;
  const lastQ = section.questions[section.questions.length - 1]?.id ?? section.id * 10;
  const cleanContext = (section.context || '').trim().replace(/\.+$/, '');

  const lines: DialogueLine[] = [];

  if (section.id === 1) {
    const overviewText =
      'Welcome to the IELTS format Listening Practice Test. You will hear a number of different recordings, and you will have to answer questions on what you hear. There will be time for you to read the instructions and questions, and you will have a chance to check your work. All the recordings will be played once only. The test is in four sections.';
    lines.push({
      id: -2,
      speaker: 'Test Announcer',
      speakerKey: 'announcer',
      roleName: 'Test Announcer',
      genderHint: 'female',
      text: overviewText,
      wordCount: overviewText.split(/\s+/).filter(Boolean).length,
      isInstruction: true,
    });

    const sec1Text = `Now turn to Section 1. ${
      cleanContext ? `${cleanContext}. ` : ''
    }First, you have some time to look at questions ${firstQ} to ${lastQ}. Now listen carefully and answer questions ${firstQ} to ${lastQ}.`;
    lines.push({
      id: -1,
      speaker: 'Test Announcer',
      speakerKey: 'announcer',
      roleName: 'Test Announcer',
      genderHint: 'female',
      text: sec1Text,
      wordCount: sec1Text.split(/\s+/).filter(Boolean).length,
      isInstruction: true,
    });
  } else {
    const secText = `Now turn to Section ${section.id}. ${
      cleanContext ? `${cleanContext}. ` : ''
    }First, you have some time to look at questions ${firstQ} to ${lastQ}. Now listen carefully and answer questions ${firstQ} to ${lastQ}.`;
    lines.push({
      id: -1,
      speaker: 'Test Announcer',
      speakerKey: 'announcer',
      roleName: 'Test Announcer',
      genderHint: 'female',
      text: secText,
      wordCount: secText.split(/\s+/).filter(Boolean).length,
      isInstruction: true,
    });
  }

  return lines;
}

/**
 * Split a dialogue turn into natural spoken sentences so Web Speech API delivers
 * realistic phrasing & breathing pauses and avoids Chrome's 15-second cutoff bug.
 */
export function splitIntoSpeechSentences(text: string): string[] {
  const cleaned = text.trim();
  if (!cleaned) return [];
  // Keep common abbreviations intact (Mr., Mrs., Ms., Dr., Prof., St., a.m., p.m.)
  const protectedText = cleaned.replace(
    /\b(Mr|Mrs|Ms|Dr|Prof|St|No|vs|etc)\./gi,
    '$1<DOT>'
  );
  const rawParts = protectedText
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.replace(/<DOT>/g, '.').trim())
    .filter(Boolean);

  if (rawParts.length === 0) return [cleaned];

  // Merge very short fragments (< 4 words) with their neighbor so speech never sounds choppy
  const merged: string[] = [];
  for (const part of rawParts) {
    const wc = part.split(/\s+/).filter(Boolean).length;
    if (merged.length > 0 && wc < 4 && merged[merged.length - 1].length < 140) {
      merged[merged.length - 1] = `${merged[merged.length - 1]} ${part}`;
    } else {
      merged.push(part);
    }
  }
  return merged;
}

/**
 * Determine if a prefix looks like a speaker name (e.g. "Coordinator", "Advisor (Clara)", "Liam")
 * rather than a sentence fragment or timestamp (e.g. "At 10:30 am").
 */
function isSpeakerPrefix(prefix: string): boolean {
  const p = prefix.trim();
  if (p.length < 2 || p.length > 45) return false;
  if (!/^[A-Za-z]/.test(p)) return false;
  if (/^(At|In|On|By|From|Around|Before|After|Since|Between)\s+\d+/i.test(p)) return false;
  if (/^(https?|ftp|file)$/i.test(p)) return false;
  if (/\d+:\d+/.test(p)) return false;
  if (/[?!]/.test(p)) return false;
  return true;
}

/**
 * Detect gender hint from speaker tokens
 */
function detectSpeakerGender(speakerLabel: string): 'female' | 'male' | 'unknown' {
  const lower = speakerLabel.toLowerCase();
  const tokens = lower.replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);

  for (const t of tokens) {
    if (FEMALE_TOKENS.has(t)) return 'female';
  }
  for (const t of tokens) {
    if (MALE_TOKENS.has(t)) return 'male';
  }

  if (/woman|mrs|ms|miss|female/i.test(lower)) return 'female';
  if (/man|mr|male/i.test(lower)) return 'male';

  return 'unknown';
}

/**
 * Clean spoken speech text: remove any remaining speaker labels or colon artifacts
 */
export function cleanSpokenText(rawText: string): string {
  if (!rawText) return '';
  let cleaned = rawText.trim();

  cleaned = cleaned.replace(/^[:：\-—\s]+/, '').trim();

  const colonMatch = cleaned.match(/^([A-Za-z][A-Za-z0-9\s\.\(\)\-\/\'\’]{0,40}?)\s*[:：]\s*(.*)$/);
  if (colonMatch && isSpeakerPrefix(colonMatch[1])) {
    cleaned = colonMatch[2].trim();
  }

  const embeddedSpeakerPattern =
    /^(?:Coordinator|Caller|Operator|Advisor|Participant|Agent|Professor|Prof|Student|Lecturer|Ranger|Customer|Receptionist|Examiner|Host|Interviewer|Interviewee|Doctor|Dr|Liam|Helen|Clara|Julian|Simon|Arthur|Fiona|Harrison|Stewart|Man|Woman|Speaker(?:\s*\d+)?)(?:\s+[A-Za-z]+)?(?:\s*\([^)]*\))?\s*[:：]\s*/i;
  while (embeddedSpeakerPattern.test(cleaned)) {
    cleaned = cleaned.replace(embeddedSpeakerPattern, '').trim();
  }

  return cleaned.replace(/^[:：\-—\s]+/, '').trim();
}

/**
 * Parse an IELTS listening transcript into dialogue lines with speaker roles cleanly separated.
 * Spoken text will NEVER contain speaker roles (such as "Operator:", "Coordinator:", "Liam:").
 */
export function parseTranscriptDialogue(transcript: string): {
  lines: DialogueLine[];
  speakers: string[];
  speakerMap: Map<string, { displayName: string; genderHint: 'female' | 'male' | 'unknown' }>;
} {
  const rawLines = transcript.split('\n');
  const dialogueLines: DialogueLine[] = [];

  let currentSpeaker = 'Narrator';
  let currentSpeakerKey = 'narrator';
  let currentGender: 'female' | 'male' | 'unknown' = 'unknown';

  const speakerRegistry = new Map<
    string,
    { displayName: string; tokens: string[]; genderHint: 'female' | 'male' | 'unknown' }
  >();

  let lineCounter = 0;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const colonIdx = trimmed.indexOf(':');
    let matchedSpeakerPrefix = false;

    if (colonIdx > 1 && colonIdx < 45) {
      const candidatePrefix = trimmed.substring(0, colonIdx).trim();
      const candidateSpeech = trimmed.substring(colonIdx + 1).trim();

      if (isSpeakerPrefix(candidatePrefix)) {
        matchedSpeakerPrefix = true;
        const rawSpeaker = candidatePrefix;
        const speechText = cleanSpokenText(candidateSpeech);

        const cleanName = rawSpeaker.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
        const tokens = cleanName.toLowerCase().split(/\s+/).filter(Boolean);

        let existingKey: string | null = null;
        for (const [key, info] of speakerRegistry.entries()) {
          const hasCommonToken = tokens.some((t) => t.length > 2 && info.tokens.includes(t));
          if (hasCommonToken) {
            existingKey = key;
            if (rawSpeaker.length > info.displayName.length) {
              info.displayName = rawSpeaker;
            }
            break;
          }
        }

        if (!existingKey) {
          existingKey = tokens[0] || rawSpeaker.toLowerCase();
          const gender = detectSpeakerGender(rawSpeaker);
          speakerRegistry.set(existingKey, {
            displayName: rawSpeaker,
            tokens,
            genderHint: gender,
          });
        }

        const speakerInfo = speakerRegistry.get(existingKey)!;
        currentSpeaker = speakerInfo.displayName;
        currentSpeakerKey = existingKey;
        currentGender = speakerInfo.genderHint;

        if (speechText) {
          lineCounter++;
          dialogueLines.push({
            id: lineCounter,
            speaker: currentSpeaker,
            speakerKey: currentSpeakerKey,
            roleName: rawSpeaker.replace(/\s*\(.*?\)/g, '').trim(),
            genderHint: currentGender,
            text: speechText,
            wordCount: speechText.split(/\s+/).filter(Boolean).length,
          });
        }
      }
    }

    if (!matchedSpeakerPrefix) {
      const cleaned = cleanSpokenText(trimmed);
      if (cleaned) {
        lineCounter++;
        dialogueLines.push({
          id: lineCounter,
          speaker: currentSpeaker,
          speakerKey: currentSpeakerKey,
          roleName: currentSpeaker,
          genderHint: currentGender,
          text: cleaned,
          wordCount: cleaned.split(/\s+/).filter(Boolean).length,
        });
      }
    }
  }

  if (speakerRegistry.size === 0) {
    speakerRegistry.set('narrator', {
      displayName: 'Narrator',
      tokens: ['narrator'],
      genderHint: 'unknown',
    });
  }

  const cleanedSpeakerMap = new Map<
    string,
    { displayName: string; genderHint: 'female' | 'male' | 'unknown' }
  >();
  for (const [k, v] of speakerRegistry.entries()) {
    cleanedSpeakerMap.set(k, { displayName: v.displayName, genderHint: v.genderHint });
  }

  return {
    lines: dialogueLines,
    speakers: Array.from(speakerRegistry.keys()),
    speakerMap: cleanedSpeakerMap,
  };
}

/**
 * Detect whether a Web Speech API voice sounds female, male, or unknown.
 */
function detectVoiceGender(voice: SpeechSynthesisVoice): 'female' | 'male' | 'unknown' {
  const name = (voice.name || '').toLowerCase();
  if (
    /female|woman|girl|hazel|susan|zira|samantha|karen|victoria|fiona|moira|veena|tessa|serena|stephanie|alice|catherine|zoe|ava|sophie|olivia|chloe|jenny|aria|sara|natasha|libby|sonia|maisie|matilda|martha|clara|emily|molly|allison|michelle|ana/i.test(
      name
    )
  ) {
    return 'female';
  }
  if (
    /male|man|boy|george|david|daniel|oliver|lee|rishi|alex|fred|tom|guy|brian|james|arthur|liam|michael|richard|ryan|christopher|william|steffan|connor|mitchell|gordon|evan|eric|andrew/i.test(
      name
    )
  ) {
    return 'male';
  }
  return 'unknown';
}

/**
 * Helper to check if a SpeechSynthesisVoice matches a requested section accent descriptor
 */
function voiceMatchesAccent(voice: SpeechSynthesisVoice, accentHint: string): boolean {
  const lang = (voice.lang || '').toLowerCase().replace('_', '-');
  const name = (voice.name || '').toLowerCase();
  const hint = accentHint.toLowerCase();

  if (hint.includes('british') || hint.includes('uk') || hint.includes('scottish') || hint.includes('english')) {
    return lang.startsWith('en-gb') || /uk|british|england|scottish/i.test(name);
  }
  if (hint.includes('australian') || hint.includes('aussie')) {
    return lang.startsWith('en-au') || /australian|australia/i.test(name);
  }
  if (hint.includes('new zealand') || hint.includes('nz')) {
    return lang.startsWith('en-nz') || /zealand/i.test(name);
  }
  if (hint.includes('irish')) {
    return lang.startsWith('en-ie') || /irish|ireland/i.test(name);
  }
  if (hint.includes('canadian')) {
    return lang.startsWith('en-ca') || /canadian|canada/i.test(name);
  }
  if (hint.includes('north american') || hint.includes('american') || hint.includes('us')) {
    return lang.startsWith('en-us') || lang.startsWith('en-ca') || /us english|american|united states/i.test(name);
  }
  return false;
}

/**
 * Resolve target accents based on the user's selected AccentPreset.
 */
function resolveEffectiveAccents(
  accentPreset: AccentPreset | undefined,
  sectionPreferredAccents?: string[]
): string[] {
  switch (accentPreset) {
    case 'british':
      return ['British (UK)'];
    case 'american':
      return ['American (US)'];
    case 'australian':
      return ['Australian (AU)'];
    case 'international':
      return ['Irish', 'Canadian', 'New Zealand'];
    case 'mixed':
    default: {
      const cleaned = (sectionPreferredAccents || []).map((a) => a.trim()).filter(Boolean);
      return cleaned.length > 0 ? cleaned : ['British (UK)', 'American (US)', 'Australian (AU)'];
    }
  }
}

/**
 * Pick the best natural voice for the IELTS Test Announcer (prefers calm British/clear neural voice).
 */
export function selectAnnouncerVoiceConfig(
  availableVoices: SpeechSynthesisVoice[],
  accentPreset: AccentPreset = 'mixed',
  voiceOverrideURI?: string
): SpeakerVoiceConfig {
  const ranked = getRankedEnglishVoices(availableVoices);
  let chosen: CategorizedVoiceOption | undefined;

  if (voiceOverrideURI) {
    chosen = ranked.find((r) => r.voice.voiceURI === voiceOverrideURI);
  }

  if (!chosen) {
    const preferredHint =
      accentPreset === 'american'
        ? 'American'
        : accentPreset === 'australian'
        ? 'Australian'
        : 'British';

    // Prefer a neural/enhanced voice matching the accent preset (or clearest British exam announcer)
    chosen =
      ranked.find((r) => voiceMatchesAccent(r.voice, preferredHint) && r.qualityScore >= 50) ||
      ranked.find((r) => voiceMatchesAccent(r.voice, 'British') && r.qualityScore >= 50) ||
      ranked.find((r) => voiceMatchesAccent(r.voice, preferredHint)) ||
      ranked[0];
  }

  return {
    speakerKey: 'announcer',
    displayName: 'Test Announcer',
    voice: chosen?.voice || null,
    voiceName: chosen ? chosen.cleanLabel : 'Default Voice',
    qualityTier: chosen?.qualityTier || 'standard',
    pitch: 1.0, // Keep announcer completely natural — no robotic pitch shift
    rateFactor: 0.95, // Calm, clear IELTS examiner pacing
    genderHint: chosen?.gender || 'female',
    accentLabel: chosen?.accentGroup || (accentPreset === 'american' ? 'American (US)' : 'British (UK)'),
    colorScheme: ANNOUNCER_COLOR_SCHEME,
  };
}

/**
 * Assign unique, natural-sounding native voices to each speaker in the listening test.
 * Guarantees:
 * 1. Prioritizes Natural / Neural / Enhanced / Google voices over robotic legacy desktop voices.
 * 2. Respects the user's chosen AccentPreset (British / American / Australian / International / Mixed)
 *    and any per-speaker manual voice override.
 * 3. Preserves natural pitch (~1.0) whenever distinct browser voices are available so neural voices
 *    never sound metallic or distorted; applies subtle pitch contrast only if sharing 1 voice.
 * 4. Aligns speaker accent labels cleanly with the chosen accent preset or section header accents.
 */
export function assignVoicesToSpeakers(
  speakerKeys: string[],
  speakerInfoMap: Map<string, { displayName: string; genderHint: 'female' | 'male' | 'unknown' }>,
  availableVoices: SpeechSynthesisVoice[],
  preferredAccents?: string[],
  accentPreset: AccentPreset = 'mixed',
  voiceOverrides?: Record<string, string>
): Record<string, SpeakerVoiceConfig> {
  const configs: Record<string, SpeakerVoiceConfig> = {};
  const rankedVoices = getRankedEnglishVoices(availableVoices);
  const effectiveAccents = resolveEffectiveAccents(accentPreset, preferredAccents);

  const usedVoiceURIs = new Set<string>();
  const voiceUsageCount = new Map<string, number>();

  // Subtle, natural human cadence variations (zero extreme robotic pitch shifts!)
  const NATURAL_RATE_PROFILES = [0.96, 0.94, 0.98, 0.95];

  speakerKeys.forEach((key, index) => {
    const info = speakerInfoMap.get(key) || { displayName: key, genderHint: 'unknown' };
    const palette = COLOR_PALETTES[index % COLOR_PALETTES.length];
    const targetAccent =
      effectiveAccents.length > 0
        ? effectiveAccents[index % effectiveAccents.length]
        : undefined;

    const targetGender: 'female' | 'male' =
      info.genderHint !== 'unknown'
        ? info.genderHint
        : index % 2 === 0
        ? 'female'
        : 'male';

    let chosen: CategorizedVoiceOption | undefined;

    // 0. Respect explicit per-speaker user voice override first
    const overrideURI = voiceOverrides?.[key];
    if (overrideURI) {
      chosen = rankedVoices.find((r) => r.voice.voiceURI === overrideURI);
    }

    // Check if the browser has any genuinely high-quality voice in the target accent
    const hasHighQualityAny = rankedVoices.some((r) => r.qualityScore >= 50);

    // 1. Unused HIGH-QUALITY voice matching BOTH targetAccent and targetGender
    if (!chosen && targetAccent) {
      chosen = rankedVoices.find(
        (r) =>
          !usedVoiceURIs.has(r.voice.voiceURI) &&
          voiceMatchesAccent(r.voice, targetAccent) &&
          r.gender === targetGender &&
          r.qualityScore >= 50
      );
    }

    // 2. Unused HIGH-QUALITY voice matching targetAccent (any gender)
    if (!chosen && targetAccent) {
      chosen = rankedVoices.find(
        (r) =>
          !usedVoiceURIs.has(r.voice.voiceURI) &&
          voiceMatchesAccent(r.voice, targetAccent) &&
          r.qualityScore >= 50
      );
    }

    // 3. When user explicitly picked a specific accent (e.g. Australian/British/American),
    //    match any non-robotic voice in that accent even if it's standard tier.
    //    When in 'mixed' mode and the target accent only has a robotic legacy desktop voice
    //    (e.g. legacy Windows en-AU) while high-quality Neural/Enhanced voices exist in other
    //    native accents, prefer the natural human voice so it never sounds robotic!
    if (!chosen && targetAccent && (accentPreset !== 'mixed' || !hasHighQualityAny)) {
      chosen =
        rankedVoices.find(
          (r) =>
            !usedVoiceURIs.has(r.voice.voiceURI) &&
            voiceMatchesAccent(r.voice, targetAccent) &&
            r.gender === targetGender
        ) ||
        rankedVoices.find(
          (r) => !usedVoiceURIs.has(r.voice.voiceURI) && voiceMatchesAccent(r.voice, targetAccent)
        );
    }

    // 4. Unused HIGH-QUALITY native English voice matching targetGender
    if (!chosen) {
      chosen =
        rankedVoices.find(
          (r) =>
            !usedVoiceURIs.has(r.voice.voiceURI) &&
            r.gender === targetGender &&
            r.qualityScore >= 50
        ) ||
        rankedVoices.find((r) => !usedVoiceURIs.has(r.voice.voiceURI) && r.qualityScore >= 50);
    }

    // 5. Any unused voice matching targetGender or any remaining unused English voice
    if (!chosen) {
      chosen =
        rankedVoices.find((r) => !usedVoiceURIs.has(r.voice.voiceURI) && r.gender === targetGender) ||
        rankedVoices.find((r) => !usedVoiceURIs.has(r.voice.voiceURI));
    }

    // 6. If all voices were already used (e.g., 1-voice system), reuse matching accent or modulo index
    if (!chosen && rankedVoices.length > 0) {
      if (targetAccent && accentPreset !== 'mixed') {
        chosen =
          rankedVoices.find((r) => voiceMatchesAccent(r.voice, targetAccent)) ||
          rankedVoices[index % rankedVoices.length];
      } else {
        chosen = rankedVoices[index % rankedVoices.length];
      }
    }

    let isSharedVoice = false;
    if (chosen) {
      const prevCount = voiceUsageCount.get(chosen.voice.voiceURI) || 0;
      isSharedVoice = prevCount > 0;
      voiceUsageCount.set(chosen.voice.voiceURI, prevCount + 1);
      usedVoiceURIs.add(chosen.voice.voiceURI);
    }

    // Keep pitch natural (1.0) whenever a speaker has their own distinct voice!
    // Only apply gentle, realistic pitch contrast if two speakers share the exact same OS voice.
    let finalPitch = 1.0;
    if (isSharedVoice || !chosen) {
      finalPitch = targetGender === 'female' ? 1.07 : 0.92;
    } else if (chosen.qualityTier === 'standard') {
      // Very slight warmth adjustment on standard voices without sounding metallic
      finalPitch = targetGender === 'female' ? 1.02 : 0.97;
    }

    // Align UI accent label cleanly:
    // - If user manually overrode a specific voice, display that voice's true accent group
    // - Otherwise align with the selected preset / section declared accent
    let accentLabel = targetAccent || 'Standard English';
    if (overrideURI && chosen) {
      accentLabel = chosen.accentGroup;
    } else if (!targetAccent && chosen) {
      accentLabel = chosen.accentGroup;
    }

    configs[key] = {
      speakerKey: key,
      displayName: info.displayName,
      voice: chosen?.voice || null,
      voiceName: chosen ? chosen.cleanLabel : 'System Default',
      qualityTier: chosen?.qualityTier || 'standard',
      pitch: finalPitch,
      rateFactor: NATURAL_RATE_PROFILES[index % NATURAL_RATE_PROFILES.length],
      genderHint: targetGender,
      accentLabel,
      colorScheme: palette,
    };
  });

  return configs;
}
