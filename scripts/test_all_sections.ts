// Comprehensive Test Suite across All IELTS Sections and All 1,000 Exam Sets (500 Academic + 500 General Training)
import { getExamSet, getAllExamSetSummaries } from '../src/data/examSetsData';
import { getGeneralTrainingExamSet } from '../src/data/generalTrainingSetsData';
import { mockListeningSections, mockReadingPassages, mockWritingTasks, mockSpeakingQuestions } from '../src/data/mockData';
import {
  ACADEMIC_SET_COUNT,
  GT_SET_COUNT,
  TOTAL_SET_COUNT,
} from '../src/config/examCatalogConfig';
import {
  calculateListeningBandScore,
  calculateReadingBandScore,
  calculateOverallBandScore,
  checkAnswerCorrectness,
  getCEFRLevel,
} from '../src/utils/ieltsScoring';
import fs from 'fs';
import path from 'path';
import {
  parseTranscriptDialogue,
  assignVoicesToSpeakers,
  cleanSpokenText,
  buildSectionInstructionLines,
  scoreVoiceNaturalness,
  splitIntoSpeechSentences,
} from '../src/utils/listeningSpeechEngine';
import {
  evaluateWritingLocally,
  evaluateSpeakingLocally,
  generateQuickFeedbackLocally,
} from '../src/utils/localEvaluator';
import { resolveBuyMeACoffeeUrl, getBuyMeACoffeeUrl } from '../src/config/supportConfig';
import {
  exportProgressBackupJson,
  parseProgressBackupJson,
  DEFAULT_TARGET_SCORES,
} from '../src/utils/progressStorage';

interface TestStats {
  setsTested: number;
  listeningSectionsTested: number;
  readingPassagesTested: number;
  writingTasksTested: number;
  speakingQuestionsTested: number;
  totalQuestionsValidated: number;
  transcriptsParsed: number;
  errors: string[];
  warnings: string[];
}

const stats: TestStats = {
  setsTested: 0,
  listeningSectionsTested: 0,
  readingPassagesTested: 0,
  writingTasksTested: 0,
  speakingQuestionsTested: 0,
  totalQuestionsValidated: 0,
  transcriptsParsed: 0,
  errors: [],
  warnings: [],
};

console.log(
  `🚀 Starting Comprehensive IELTS Test Suite across All Sections & ${TOTAL_SET_COUNT.toLocaleString()} Exam Sets (${ACADEMIC_SET_COUNT} Academic + ${GT_SET_COUNT} General Training)...\n`
);

// 1. Test Scoring Utilities First
console.log('--- 1. Testing Scoring & CEFR Engine ---');
try {
  // Test Listening Band Scores (0 to 40)
  const l0 = calculateListeningBandScore(0);
  const l16 = calculateListeningBandScore(16);
  const l23 = calculateListeningBandScore(23);
  const l30 = calculateListeningBandScore(30);
  const l35 = calculateListeningBandScore(35);
  const l40 = calculateListeningBandScore(40);
  // Note: Cambridge scale minimum score band is 2.5
  if (l0 !== 2.5 || l16 !== 5.0 || l23 !== 6.0 || l30 !== 7.0 || l35 !== 8.0 || l40 !== 9.0) {
    stats.errors.push(`Listening band calculation mismatch: l0=${l0}, l16=${l16}, l23=${l23}, l30=${l30}, l35=${l35}, l40=${l40}`);
  }

  // Test Reading Band Scores Academic vs General Training
  const rAcad30 = calculateReadingBandScore(30, 'Academic');
  const rGen30 = calculateReadingBandScore(30, 'General Training');
  if (rAcad30 !== 7.0) stats.errors.push(`Academic Reading 30 correct should be 7.0, got ${rAcad30}`);
  if (rGen30 !== 6.0) stats.errors.push(`General Training Reading 30 correct should be 6.0, got ${rGen30}`);

  // Test Overall Band calculation rounding (IELTS rounds to nearest 0.5: .25 rounds up to .5, .75 rounds up to next whole band)
  const overall1 = calculateOverallBandScore([6.5, 6.5, 6.0, 6.0]); // 6.25 -> 6.5
  if (overall1 !== 6.5) stats.errors.push(`Overall 6.25 should round to 6.5, got ${overall1}`);

  const overall2 = calculateOverallBandScore([7.0, 7.5, 7.0, 7.0]); // 7.125 -> 7.5 under standard IELTS table
  if (overall2 !== 7.5) stats.errors.push(`Overall 7.125 should round to 7.5, got ${overall2}`);

  const overall3 = calculateOverallBandScore([7.5, 8.0, 7.0, 8.5]); // 7.75 -> 8.0
  if (overall3 !== 8.0) stats.errors.push(`Overall 7.75 should round to 8.0, got ${overall3}`);

  // Test CEFR
  if (getCEFRLevel(9.0).level !== 'C2') stats.errors.push('CEFR for 9.0 should be C2');
  if (getCEFRLevel(7.5).level !== 'C1') stats.errors.push('CEFR for 7.5 should be C1');
  if (getCEFRLevel(6.0).level !== 'B2') stats.errors.push('CEFR for 6.0 should be B2');
  if (getCEFRLevel(5.0).level !== 'B1') stats.errors.push('CEFR for 5.0 should be B1');

  // Test Answer correctness matching
  if (!checkAnswerCorrectness('Julian', ['julian', 'julian sterling'])) {
    stats.errors.push('Answer correctness check failed on case-insensitive array match');
  }
  if (!checkAnswerCorrectness('441098', '441098')) {
    stats.errors.push('Answer correctness check failed on exact string match');
  }
  if (checkAnswerCorrectness('wrong', ['julian', 'julian sterling'])) {
    stats.errors.push('Answer correctness check false positive');
  }

  console.log('✓ Scoring & CEFR Engine verified successfully.');
} catch (err: any) {
  stats.errors.push(`Scoring test threw exception: ${err.message}`);
}

// 2. Test Audio Engine & Speaker Role Stripping
console.log('\n--- 2. Testing Audio Engine & Multi-Voice Role Stripping ---');
try {
  const sampleTranscript = `Coordinator: Good morning, Riverdale Community Arts Center, Clara speaking. How may I assist you today?
Caller: Hello! I came across your brochure about weekend courses.
Coordinator: Excellent choice! That course is particularly popular.
Liam: Thanks Professor Harrison.`;

  const parsed = parseTranscriptDialogue(sampleTranscript);
  stats.transcriptsParsed++;
  if (parsed.lines.length !== 4) {
    stats.errors.push(`parseTranscriptDialogue expected 4 lines, got ${parsed.lines.length}`);
  }
  if (parsed.speakers.length !== 3) {
    stats.errors.push(`parseTranscriptDialogue expected 3 speakers, got ${parsed.speakers.length}`);
  }

  // Ensure role label is stripped from spoken text
  for (const line of parsed.lines) {
    if (/^(coordinator|caller|liam|operator)\s*:/i.test(line.text)) {
      stats.errors.push(`Line text still contains speaker role: "${line.text}"`);
    }
  }

  // Test cleanSpokenText with various edge cases
  const edgeCases = [
    { in: 'operator : How may I direct your call?', expected: 'How may I direct your call?' },
    { in: 'Prof. Harrison: Twelve sites is overly ambitious.', expected: 'Twelve sites is overly ambitious.' },
    { in: 'Advisor (Clara): Good morning everyone.', expected: 'Good morning everyone.' },
    { in: 'Speaker 1: Hello world', expected: 'Hello world' },
    { in: 'Liam: Right, zinc chloride.', expected: 'Right, zinc chloride.' },
  ];

  for (const tc of edgeCases) {
    const cleaned = cleanSpokenText(tc.in);
    if (cleaned !== tc.expected) {
      stats.errors.push(`cleanSpokenText failed on "${tc.in}": expected "${tc.expected}", got "${cleaned}"`);
    }
  }

  // Test mock voices assignment
  const mockVoices = [
    { voiceURI: 'v1', name: 'Google UK English Female', lang: 'en-GB' } as SpeechSynthesisVoice,
    { voiceURI: 'v2', name: 'Google UK English Male', lang: 'en-GB' } as SpeechSynthesisVoice,
    { voiceURI: 'v3', name: 'Karen', lang: 'en-AU' } as SpeechSynthesisVoice,
  ];

  const assigned = assignVoicesToSpeakers(
    parsed.speakers,
    parsed.speakerMap,
    mockVoices,
    ['British (Southern)', 'Australian', 'British (Northern)']
  );
  for (const spk of parsed.speakers) {
    if (!assigned[spk]) {
      stats.errors.push(`assignVoicesToSpeakers missing config for speaker ${spk}`);
    }
    if (typeof assigned[spk].pitch !== 'number' || assigned[spk].pitch <= 0) {
      stats.errors.push(`Invalid pitch for speaker ${spk}: ${assigned[spk].pitch}`);
    }
  }
  // Verify accent alignment with section header accents even when browser only has US voices
  const usOnlyVoices = [
    { voiceURI: 'us1', name: 'Google US English', lang: 'en-US' } as SpeechSynthesisVoice,
  ];
  const assignedWithHeaderAccents = assignVoicesToSpeakers(
    parsed.speakers,
    parsed.speakerMap,
    usOnlyVoices,
    ['British (Southern)', 'Australian']
  );
  const assignedLabels = parsed.speakers.map((s) => assignedWithHeaderAccents[s]?.accentLabel);
  if (assignedLabels.some((lbl) => lbl === 'North American')) {
    stats.errors.push(
      `assignVoicesToSpeakers failed to align speaker accent labels with header accents: got [${assignedLabels.join(', ')}]`
    );
  }

  // Test Original Pre-Listening Instructions generator (Section 1 overview + Section 2-4 section cue)
  const sec1Instr = buildSectionInstructionLines({
    id: 1,
    title: 'Section 1',
    context: 'A conversation between a student and an accommodation officer',
    questions: [{ id: 1 }, { id: 10 }],
  });
  if (
    sec1Instr.length !== 2 ||
    !sec1Instr[0].isInstruction ||
    sec1Instr[0].speaker !== 'Practice Announcer' ||
    !/four-part/i.test(sec1Instr[0].text)
  ) {
    stats.errors.push('buildSectionInstructionLines Section 1 missing original four-part overview or Practice Announcer label');
  }
  const sec3Instr = buildSectionInstructionLines({
    id: 3,
    title: 'Section 3',
    context: 'Two students discussing a research project',
    questions: [{ id: 21 }, { id: 30 }],
  });
  if (
    sec3Instr.length !== 1 ||
    sec3Instr[0].speaker !== 'Practice Announcer' ||
    !/Section 3/i.test(sec3Instr[0].text) ||
    !/21 through 30/.test(sec3Instr[0].text)
  ) {
    stats.errors.push('buildSectionInstructionLines Section 3 missing section number, Practice Announcer label, or "21 through 30" range');
  }

  // Test natural voice ranking (Neural/Natural > Legacy robotic en-AU > eSpeak)
  const richVoices = [
    { voiceURI: 'espeak-au', name: 'eSpeak en-AU', lang: 'en-AU', localService: true } as SpeechSynthesisVoice,
    { voiceURI: 'legacy-au', name: 'Microsoft Catherine - English (Australia)', lang: 'en-AU', localService: true } as SpeechSynthesisVoice,
    { voiceURI: 'neural-au-f', name: 'Microsoft Natasha Online (Natural) - English (Australia)', lang: 'en-AU', localService: false } as SpeechSynthesisVoice,
    { voiceURI: 'neural-au-m', name: 'Microsoft William Online (Natural) - English (Australia)', lang: 'en-AU', localService: false } as SpeechSynthesisVoice,
    { voiceURI: 'neural-gb-f', name: 'Microsoft Sonia Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false } as SpeechSynthesisVoice,
    { voiceURI: 'neural-gb-m', name: 'Microsoft Ryan Online (Natural) - English (United Kingdom)', lang: 'en-GB', localService: false } as SpeechSynthesisVoice,
    { voiceURI: 'neural-us-f', name: 'Microsoft Aria Online (Natural) - English (United States)', lang: 'en-US', localService: false } as SpeechSynthesisVoice,
    { voiceURI: 'neural-us-m', name: 'Microsoft Guy Online (Natural) - English (United States)', lang: 'en-US', localService: false } as SpeechSynthesisVoice,
  ];
  if (scoreVoiceNaturalness(richVoices[2]).score <= scoreVoiceNaturalness(richVoices[1]).score) {
    stats.errors.push('scoreVoiceNaturalness failed to rank Neural AU voice above legacy desktop AU voice');
  }
  if (scoreVoiceNaturalness(richVoices[0]).score >= 0) {
    stats.errors.push('scoreVoiceNaturalness failed to penalize robotic eSpeak voice');
  }

  // Verify Australian preset selects natural neural AU voices with undistorted pitch (1.0)
  const auAssigned = assignVoicesToSpeakers(
    parsed.speakers,
    parsed.speakerMap,
    richVoices,
    ['British (Southern)', 'Australian'],
    'australian'
  );
  if (auAssigned[parsed.speakers[0]]?.voice?.voiceURI !== 'neural-au-f') {
    stats.errors.push(`Australian preset did not select neural AU voice first: got ${auAssigned[parsed.speakers[0]]?.voice?.voiceURI}`);
  }
  if (auAssigned[parsed.speakers[0]]?.pitch !== 1.0) {
    stats.errors.push(`Distinct neural voice should keep natural pitch 1.0, got ${auAssigned[parsed.speakers[0]]?.pitch}`);
  }

  // Verify American preset selects natural US voices
  const usAssigned = assignVoicesToSpeakers(
    parsed.speakers,
    parsed.speakerMap,
    richVoices,
    ['British (Southern)', 'Australian'],
    'american'
  );
  if (!usAssigned[parsed.speakers[0]]?.voice?.lang.startsWith('en-US')) {
    stats.errors.push(`American preset did not select US voice: got ${usAssigned[parsed.speakers[0]]?.voice?.lang}`);
  }

  // Verify sentence splitting preserves abbreviations
  const splitParts = splitIntoSpeechSentences('Good morning Dr. Harrison. Your appointment is at 9 a.m. Please bring your form.');
  if (splitParts.length < 2 || !splitParts[0].includes('Dr. Harrison.')) {
    stats.errors.push(`splitIntoSpeechSentences broke abbreviation Dr. Harrison: got ${JSON.stringify(splitParts)}`);
  }

  console.log('✓ Audio engine, IELTS instructions, natural voice ranking & accent presets verified successfully.');
} catch (err: any) {
  stats.errors.push(`Audio engine test threw exception: ${err.message}`);
}

// 3. Test Hand-Crafted Mock Data (Set 1)
console.log('\n--- 3. Testing Set 1 Hand-Crafted Mock Data ---');
try {
  // Listening: 4 sections, 40 questions total
  if (mockListeningSections.length !== 4) {
    stats.errors.push(`mockListeningSections length should be 4, got ${mockListeningSections.length}`);
  }
  const lQCount = mockListeningSections.reduce((acc, s) => acc + s.questions.length, 0);
  if (lQCount !== 40) {
    stats.errors.push(`mockListeningSections total questions should be 40, got ${lQCount}`);
  }

  // Reading: 3 passages, 40 questions total
  if (mockReadingPassages.length !== 3) {
    stats.errors.push(`mockReadingPassages length should be 3, got ${mockReadingPassages.length}`);
  }
  const rQCount = mockReadingPassages.reduce((acc, p) => acc + p.questions.length, 0);
  if (rQCount !== 40) {
    stats.errors.push(`mockReadingPassages total questions should be 40, got ${rQCount}`);
  }

  // Writing: 2 tasks
  if (mockWritingTasks.length !== 2) {
    stats.errors.push(`mockWritingTasks length should be 2, got ${mockWritingTasks.length}`);
  }

  // Speaking: questions across parts 1, 2, 3
  if (mockSpeakingQuestions.length < 5) {
    stats.errors.push(`mockSpeakingQuestions should have >= 5 questions, got ${mockSpeakingQuestions.length}`);
  }

  console.log('✓ Set 1 mock data verified successfully.');
} catch (err: any) {
  stats.errors.push(`Set 1 mock data test threw exception: ${err.message}`);
}

// 4. Test All 1,000 Exam Sets (500 Academic + 500 General Training)
console.log(
  `\n--- 4. Validating All ${TOTAL_SET_COUNT.toLocaleString()} Exam Sets (${ACADEMIC_SET_COUNT} Academic + ${GT_SET_COUNT} GT) across All 4 Sections ---`
);

const allSummaries = getAllExamSetSummaries();
if (allSummaries.length !== TOTAL_SET_COUNT) {
  stats.errors.push(`getAllExamSetSummaries() returned ${allSummaries.length} sets, expected ${TOTAL_SET_COUNT}`);
}
const academicSummaryCount = allSummaries.filter((s) => s.track === 'Academic').length;
const gtSummaryCount = allSummaries.filter((s) => s.track === 'General Training').length;
if (academicSummaryCount !== ACADEMIC_SET_COUNT || gtSummaryCount !== GT_SET_COUNT) {
  stats.errors.push(
    `Summary track split mismatch: Academic=${academicSummaryCount} (expected ${ACADEMIC_SET_COUNT}), GT=${gtSummaryCount} (expected ${GT_SET_COUNT})`
  );
}

for (let setId = 1; setId <= TOTAL_SET_COUNT; setId++) {
  stats.setsTested++;
  try {
    const examSet = getExamSet(setId);

    // Verify metadata
    if (examSet.id !== setId) {
      stats.errors.push(`ExamSet #${setId} has incorrect id property: ${examSet.id}`);
    }
    if (!examSet.title || examSet.title.trim().length === 0) {
      stats.errors.push(`ExamSet #${setId} has empty title`);
    }
    const expectedTrack = setId <= ACADEMIC_SET_COUNT ? 'Academic' : 'General Training';
    if (examSet.track !== expectedTrack) {
      stats.errors.push(`ExamSet #${setId} has track "${examSet.track}", expected "${expectedTrack}"`);
    }

    // --- LISTENING SECTION VALIDATION ---
    if (!Array.isArray(examSet.listeningSections) || examSet.listeningSections.length !== 4) {
      stats.errors.push(`ExamSet #${setId} Listening should have 4 sections, got ${examSet.listeningSections?.length}`);
    } else {
      let listeningQTotal = 0;
      let prevLastQId = 0;

      examSet.listeningSections.forEach((section, sIdx) => {
        stats.listeningSectionsTested++;
        if (section.id !== sIdx + 1) {
          stats.errors.push(`ExamSet #${setId} Listening Section index ${sIdx} has id ${section.id}`);
        }
        if (!section.audioTranscript || section.audioTranscript.trim().length === 0) {
          stats.errors.push(`ExamSet #${setId} Listening Section ${section.id} has empty audioTranscript`);
        } else {
          // Parse transcript and verify dialogue
          const parsed = parseTranscriptDialogue(section.audioTranscript);
          stats.transcriptsParsed++;
          if (parsed.lines.length === 0) {
            stats.errors.push(`ExamSet #${setId} Listening Section ${section.id} produced 0 dialogue lines`);
          }
          // Verify no unstripped speaker labels in speech text
          for (const line of parsed.lines) {
            if (/^(Coordinator|Caller|Operator|Advisor|Participant|Agent|Professor|Liam|Helen)\s*:/i.test(line.text)) {
              stats.errors.push(`ExamSet #${setId} Section ${section.id} line has unstripped speaker role: "${line.text.substring(0, 30)}..."`);
            }
          }
        }

        if (section.audioDurationSeconds <= 0) {
          stats.errors.push(`ExamSet #${setId} Section ${section.id} has invalid duration ${section.audioDurationSeconds}`);
        }

        listeningQTotal += section.questions.length;

        // Check questions
        section.questions.forEach((q) => {
          stats.totalQuestionsValidated++;
          if (q.id <= prevLastQId && prevLastQId !== 0) {
            stats.errors.push(`ExamSet #${setId} Listening Q${q.id} not sequentially increasing after Q${prevLastQId}`);
          }
          prevLastQId = q.id;

          if (!q.prompt || q.prompt.trim().length === 0) {
            stats.errors.push(`ExamSet #${setId} Listening Q${q.id} has empty prompt`);
          }
          if (!q.correctAnswer || (Array.isArray(q.correctAnswer) && q.correctAnswer.length === 0)) {
            stats.errors.push(`ExamSet #${setId} Listening Q${q.id} has invalid correctAnswer`);
          }
          if (q.type === 'multiple-choice') {
            if (!q.options || q.options.length < 2) {
              stats.errors.push(`ExamSet #${setId} Listening Q${q.id} multiple-choice has insufficient options`);
            }
          }
        });
      });

      if (listeningQTotal !== 40) {
        stats.errors.push(`ExamSet #${setId} Listening total questions is ${listeningQTotal}, expected 40`);
      }

      // Batch 2 GT Listening Integrity Checks
      if (examSet.track === 'General Training') {
        const sec1 = examSet.listeningSections[0];
        const q1 = sec1.questions[0];
        const q2 = sec1.questions[1];

        // 1. No GT Q1 caller name leak in prompt
        const q1Answers = Array.isArray(q1.correctAnswer) ? q1.correctAnswer : [q1.correctAnswer];
        for (const ans of q1Answers) {
          if (ans && q1.prompt.toLowerCase().includes(ans.toLowerCase())) {
            stats.errors.push(`GT ExamSet #${setId} Listening Q1 leaks answer "${ans}" in prompt: "${q1.prompt}"`);
          }
        }
        if (!q1.prompt.includes('_______')) {
          stats.errors.push(`GT ExamSet #${setId} Listening Q1 prompt missing blank placeholder: "${q1.prompt}"`);
        }

        // 2. No GT Q2 dropped phone digit
        const phonePrefixMatch = q2.prompt.match(/(\d{4,6})\s*_______/);
        const q2Answers = Array.isArray(q2.correctAnswer) ? q2.correctAnswer : [q2.correctAnswer];
        if (!phonePrefixMatch) {
          stats.errors.push(`GT ExamSet #${setId} Listening Q2 prompt missing phone prefix before blank: "${q2.prompt}"`);
        } else {
          const reconstructedPhone = `${phonePrefixMatch[1]} ${q2Answers[0]}`;
          const digitsOnly = reconstructedPhone.replace(/\D/g, '');
          if (digitsOnly.length < 10) {
            stats.errors.push(`GT ExamSet #${setId} Listening Q2 dropped phone digit(s): "${reconstructedPhone}"`);
          }
          if (!sec1.audioTranscript.includes(reconstructedPhone)) {
            stats.errors.push(
              `GT ExamSet #${setId} Listening Q2 reconstructed phone "${reconstructedPhone}" not found in Section 1 transcript`
            );
          }
        }

        // 3. No misattributed "Caller: It will be in Meeting Room 2A" speaker label
        if (/Caller:\s*It will be in Meeting Room 2A/i.test(sec1.audioTranscript)) {
          stats.errors.push(`GT ExamSet #${setId} Listening Section 1 misattributes Meeting Room 2A line to Caller instead of Agent`);
        }
      }
    }

    // --- READING SECTION VALIDATION ---
    if (!Array.isArray(examSet.readingPassages) || examSet.readingPassages.length !== 3) {
      stats.errors.push(`ExamSet #${setId} Reading should have 3 passages, got ${examSet.readingPassages?.length}`);
    } else {
      let readingQTotal = 0;
      let prevLastQId = 0;

      examSet.readingPassages.forEach((passage, pIdx) => {
        stats.readingPassagesTested++;
        if (passage.id !== pIdx + 1) {
          stats.errors.push(`ExamSet #${setId} Reading Passage index ${pIdx} has id ${passage.id}`);
        }
        if (!passage.paragraphs || passage.paragraphs.length === 0) {
          stats.errors.push(`ExamSet #${setId} Reading Passage ${passage.id} has no paragraphs`);
        }
        if (passage.wordCount <= 0) {
          stats.errors.push(`ExamSet #${setId} Reading Passage ${passage.id} has invalid wordCount ${passage.wordCount}`);
        }

        // Batch 2 GT Reading Integrity Checks
        if (examSet.track === 'General Training') {
          // 4. No duplicate "Section 1:" / "Section N:" prefix in passage title
          if (/^Section\s+\d+\s*:/i.test(passage.title.trim())) {
            stats.errors.push(
              `GT ExamSet #${setId} Reading Section ${passage.id} title has redundant "Section ${passage.id}:" prefix: "${passage.title}"`
            );
          }

          // 5. Accurate dynamic wordCount matching paragraph text
          const actualWords = passage.paragraphs
            .map((p) => p.text)
            .join(' ')
            .trim()
            .split(/\s+/)
            .filter(Boolean).length;
          if (passage.wordCount !== actualWords) {
            stats.errors.push(
              `GT ExamSet #${setId} Reading Section ${passage.id} wordCount (${passage.wordCount}) does not match actual paragraph words (${actualWords})`
            );
          }

          // 6. GT Section 3 passage/title consistency (no mismatched urban greenways boilerplate on unrelated titles)
          if (passage.id === 3) {
            const fullSec3Text = passage.paragraphs.map((p) => p.text).join(' ').toLowerCase();
            const titleLower = passage.title.toLowerCase();
            if (!titleLower.includes('greenway') && !titleLower.includes('park') && fullSec3Text.includes('linear parks')) {
              stats.errors.push(
                `GT ExamSet #${setId} Reading Section 3 has mismatched "linear parks" passage text under title "${passage.title}"`
              );
            }
            // Verify at least one significant title keyword (len >= 5) appears in the Section 3 passage text
            const titleKeywords = titleLower
              .replace(/[^a-z0-9\s]/g, ' ')
              .split(/\s+/)
              .filter((w) => w.length >= 5 && !['evolution', 'modern', 'history', 'guide', 'about', 'through'].includes(w));
            if (titleKeywords.length > 0 && !titleKeywords.some((kw) => fullSec3Text.includes(kw.slice(0, 5)))) {
              stats.errors.push(
                `GT ExamSet #${setId} Reading Section 3 passage text does not match title "${passage.title}"`
              );
            }
          }
        }

        readingQTotal += passage.questions.length;

        passage.questions.forEach((q) => {
          stats.totalQuestionsValidated++;
          if (q.id <= prevLastQId && prevLastQId !== 0) {
            stats.errors.push(`ExamSet #${setId} Reading Q${q.id} not sequentially increasing after Q${prevLastQId}`);
          }
          prevLastQId = q.id;

          if (!q.prompt || q.prompt.trim().length === 0) {
            stats.errors.push(`ExamSet #${setId} Reading Q${q.id} has empty prompt`);
          }
          if (!q.correctAnswer || (Array.isArray(q.correctAnswer) && q.correctAnswer.length === 0)) {
            stats.errors.push(`ExamSet #${setId} Reading Q${q.id} has invalid correctAnswer`);
          }
          if (q.type === 'multiple-choice') {
            if (!q.options || q.options.length < 2) {
              stats.errors.push(`ExamSet #${setId} Reading Q${q.id} multiple-choice has insufficient options`);
            }
          }
        });
      });

      if (readingQTotal !== 40) {
        stats.errors.push(`ExamSet #${setId} Reading total questions is ${readingQTotal}, expected 40`);
      }
    }

    // --- WRITING SECTION VALIDATION ---
    if (!Array.isArray(examSet.writingTasks) || examSet.writingTasks.length !== 2) {
      stats.errors.push(`ExamSet #${setId} Writing should have 2 tasks, got ${examSet.writingTasks?.length}`);
    } else {
      examSet.writingTasks.forEach((task) => {
        stats.writingTasksTested++;
        if (!task.title || !task.prompt) {
          stats.errors.push(`ExamSet #${setId} Writing ${task.id} missing title or prompt`);
        }
        if (task.id === 'task1') {
          if (task.minimumWords !== 150) {
            stats.errors.push(`ExamSet #${setId} Writing Task 1 minimumWords should be 150, got ${task.minimumWords}`);
          }
          if (examSet.track === 'Academic') {
            if (!task.chartData) {
              stats.errors.push(`ExamSet #${setId} Academic Writing Task 1 missing chartData`);
            }
          } else {
            if (!task.letterBulletPoints || task.letterBulletPoints.length === 0) {
              stats.errors.push(`ExamSet #${setId} General Training Writing Task 1 missing letterBulletPoints`);
            }
            // 7. All GT Writing Task 1 sample letters must be >= 150 words
            const sampleWords = (task.sampleBand8Response || '')
              .trim()
              .split(/\s+/)
              .filter(Boolean).length;
            if (sampleWords < 150) {
              stats.errors.push(
                `GT ExamSet #${setId} Writing Task 1 sampleBand8Response is only ${sampleWords} words (must be >= 150)`
              );
            }
          }
        } else if (task.id === 'task2') {
          if (task.minimumWords !== 250) {
            stats.errors.push(`ExamSet #${setId} Writing Task 2 minimumWords should be 250, got ${task.minimumWords}`);
          }
        }
      });
    }

    // --- SPEAKING SECTION VALIDATION ---
    if (!Array.isArray(examSet.speakingQuestions) || examSet.speakingQuestions.length < 5) {
      stats.errors.push(`ExamSet #${setId} Speaking should have >= 5 questions, got ${examSet.speakingQuestions?.length}`);
    } else {
      const parts = new Set(examSet.speakingQuestions.map((q) => q.part));
      if (!parts.has(1) || !parts.has(2) || !parts.has(3)) {
        stats.errors.push(`ExamSet #${setId} Speaking missing one of parts 1, 2, or 3`);
      }
      examSet.speakingQuestions.forEach((q) => {
        stats.speakingQuestionsTested++;
        if (!q.question || q.question.trim().length === 0) {
          stats.errors.push(`ExamSet #${setId} Speaking Q ${q.id} has empty prompt`);
        }
        if (q.part === 2) {
          if (!q.bulletPoints || q.bulletPoints.length === 0) {
            stats.errors.push(`ExamSet #${setId} Speaking Part 2 cue card missing bulletPoints`);
          }
        }
      });
    }

  } catch (err: any) {
    stats.errors.push(`ExamSet #${setId} threw unexpected error during retrieval: ${err.message}`);
  }
}

// 5. Test Zero-Cost On-Device Evaluator & Verify Zero Paid API Calls
console.log('\n--- 5. Testing Zero-Cost Local Evaluator & Billing-Safety Checks ---');
try {
  // 5a. Academic Task 1 Chart evaluation
  const acadT1Result = evaluateWritingLocally({
    testType: 'Academic',
    taskType: 'chart',
    promptText: 'Summarize the renewable electricity percentages across five countries.',
    essay: `The provided bar chart illustrates the share of electricity generated from renewable sources across five nations in 2015 and 2025.

Overall, every country is projected to experience substantial growth in clean energy adoption over the decade, with Sweden remaining the clear leader while the United Kingdom records the sharpest rate of expansion.

In 2015, Sweden generated 57% of its electricity sustainably, compared with 35% in Spain and 33% in Italy. Germany stood at 31%, whereas the United Kingdom recorded the lowest proportion at 25%.

By 2025, Sweden is forecast to reach 74%, while Spain rises significantly to 58%. Furthermore, Germany and the United Kingdom are anticipated to climb to 52% and 48% respectively, demonstrating a rapid shift away from fossil fuels across the region.`,
  });
  if (acadT1Result.overallBandScore < 6.5 || acadT1Result.overallBandScore > 9.0) {
    stats.errors.push(`Local Academic Task 1 expected strong band >= 6.5, got ${acadT1Result.overallBandScore}`);
  }
  if ((acadT1Result.overallBandScore * 2) % 1 !== 0) {
    stats.errors.push(`Local Academic Task 1 band not in 0.5 increment: ${acadT1Result.overallBandScore}`);
  }

  // 5b. General Training Task 1 Letter evaluation (verifies letter criteria & register)
  const gtLetterResult = evaluateWritingLocally({
    testType: 'General Training',
    taskType: 'letter',
    letterStyle: 'Formal',
    letterBulletPoints: ['explain why you are writing', 'describe the delivery issue', 'state what action you want'],
    promptText: 'Write a formal letter regarding a delayed parcel delivery.',
    essay: `Dear Sir or Madam,

I am writing to formally report a delayed parcel delivery associated with reference number NP-44821, which was scheduled to arrive at my residence on 14 October.

Unfortunately, although I paid for express tracked shipping, the parcel still has not been delivered and the online portal has displayed no status update for six consecutive days. Because the package contains essential equipment needed for an upcoming client presentation, this prolonged delay has caused significant inconvenience.

I would appreciate it if you could investigate the current location of my shipment immediately and arrange urgent courier delivery before Friday. If the item cannot be located, please confirm how I may obtain a full refund of both the item value and the express postage fee.

Thank you for your prompt assistance in resolving this matter.

Yours faithfully,
Jordan Patel`,
  });
  if (gtLetterResult.overallBandScore < 6.5) {
    stats.errors.push(`Local GT Task 1 Letter expected band >= 6.5, got ${gtLetterResult.overallBandScore}`);
  }
  if (!/letter|register|salutation/i.test(gtLetterResult.taskAchievementFeedback)) {
    stats.errors.push('Local GT Task 1 Letter feedback did not reference letter criteria');
  }

  // 5c. Task 2 strong vs weak differentiation
  const weakT2 = evaluateWritingLocally({
    testType: 'Academic',
    taskType: 'essay',
    essay: 'Remote work is very good and people like it a lot. It is a very big change for many workers today because they do not need to travel.',
  });
  const strongT2 = evaluateWritingLocally({
    testType: 'Academic',
    taskType: 'essay',
    essay: `In contemporary society, the proliferation of digital infrastructure has fundamentally transformed workplace norms by enabling widespread telecommuting. Although some commentators contend that remote employment weakens team cohesion, I firmly maintain that flexible arrangements significantly enhance productivity and employee well-being when implemented thoughtfully.

On the one hand, proponents of traditional offices emphasize that daily face-to-face contact fosters spontaneous collaboration and organic mentoring for junior staff. When colleagues share a physical workspace, misunderstandings can often be resolved swiftly without lengthy email threads.

Nevertheless, the tangible benefits of remote work are compelling. Foremost among these is eliminating exhausting daily commutes, which allows professionals to allocate saved hours toward rest, family responsibilities, and sustained physical health. Furthermore, distraction-free home environments frequently empower individuals to focus deeply on complex analytical projects without constant interruptions.

In conclusion, while maintaining organizational culture requires deliberate effort, hybrid communication practices can readily mitigate isolation. Consequently, remote employment represents a constructive evolution that elevates autonomy and overall efficiency.`,
  });
  if (strongT2.overallBandScore <= weakT2.overallBandScore) {
    stats.errors.push(
      `Local Task 2 failed to differentiate strong (${strongT2.overallBandScore}) vs weak (${weakT2.overallBandScore}) essay`
    );
  }

  // 5d. Quick feedback
  const quickGT = generateQuickFeedbackLocally({
    text: 'I want you to fix this very bad problem soon.',
    testType: 'General Training',
    taskType: 'letter',
    letterStyle: 'Formal',
  });
  if (!Array.isArray(quickGT.suggestions) || quickGT.suggestions.length === 0) {
    stats.errors.push('generateQuickFeedbackLocally returned no suggestions');
  }

  // 5e. Speaking local evaluator (filler detection & strong vs weak differentiation)
  const weakSpeaking = evaluateSpeakingLocally({
    part: 1,
    items: [
      {
        question: 'Tell me about your hometown.',
        answer: 'Um, like, you know, basically my town is um nice and like small.',
      },
    ],
  });
  const strongSpeaking = evaluateSpeakingLocally({
    part: 3,
    items: [
      {
        question: 'How has technology changed collaboration?',
        answer:
          'From my perspective, digital collaboration platforms have fundamentally dismantled geographical barriers, enabling cross-disciplinary teamwork across continents. For instance, although asynchronous communication occasionally introduces subtle cultural misunderstandings, teams can nevertheless coordinate complex engineering projects with remarkable efficiency.',
      },
      {
        question: 'Should schools encourage project-based learning?',
        answer:
          'In addition to foundational literacy, educational curricula should actively prioritize iterative project-based learning. Whereas rote memorization merely rewards short-term recall, collaborative problem solving cultivates genuine resilience and analytical adaptability.',
      },
    ],
  });
  if (strongSpeaking.overallBandScore <= weakSpeaking.overallBandScore) {
    stats.errors.push(
      `Local Speaking evaluator failed to differentiate strong (${strongSpeaking.overallBandScore}) vs weak (${weakSpeaking.overallBandScore})`
    );
  }
  if (!/detected\s+\d+\s+filler/i.test(weakSpeaking.fillerWordAnalysis)) {
    stats.errors.push(`Local Speaking evaluator failed to detect filler words: "${weakSpeaking.fillerWordAnalysis}"`);
  }

  // 5f. Static billing-safety checks (zero paid external API calls anywhere in runtime)
  const serverSource = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf-8');
  if (/generateContent|@google\/genai|GoogleGenAI/.test(serverSource)) {
    stats.errors.push('server.ts still contains paid Gemini API references (must be 100% zero-cost local)');
  }
  const writingModSource = fs.readFileSync(path.join(process.cwd(), 'src/components/WritingModule.tsx'), 'utf-8');
  if (/fetch\(['"]\/api\/evaluate/.test(writingModSource)) {
    stats.errors.push('WritingModule.tsx still calls /api/evaluate over the network (must run 100% client-side)');
  }
  const speakingModSource = fs.readFileSync(path.join(process.cwd(), 'src/components/SpeakingModule.tsx'), 'utf-8');
  if (/fetch\(['"]\/api\/evaluate/.test(speakingModSource)) {
    stats.errors.push('SpeakingModule.tsx still calls /api/evaluate over the network (must run 100% client-side)');
  }

  // 5g. Security hardening regression checks
  const hugeEssay = 'word '.repeat(20000); // 100,000 chars
  const boundedWriting = evaluateWritingLocally({
    testType: 'Academic',
    taskType: 'essay',
    essay: hugeEssay,
    letterBulletPoints: Array(50).fill('bullet point') as string[],
  });
  if (!boundedWriting || typeof boundedWriting.overallBandScore !== 'number') {
    stats.errors.push('evaluateWritingLocally failed to safely handle oversized input');
  }
  const malformedSpeaking = evaluateSpeakingLocally({
    part: 1,
    items: [null as any, { question: 123 as any, answer: 456 as any }, { question: 'Hi', answer: 'Hello there friend.' }],
  });
  if (!malformedSpeaking || typeof malformedSpeaking.overallBandScore !== 'number') {
    stats.errors.push('evaluateSpeakingLocally failed to safely handle malformed items');
  }
  if (!serverSource.includes("app.disable('x-powered-by')")) {
    stats.errors.push('server.ts must disable x-powered-by header');
  }
  if (!serverSource.includes('X-Content-Type-Options') || !serverSource.includes('evaluationRateLimiter')) {
    stats.errors.push('server.ts missing required security headers or evaluation rate limiter');
  }
  if (serverSource.includes("limit: '10mb'")) {
    stats.errors.push('server.ts still uses overly permissive 10mb JSON body limit');
  }

  // 5h. Industrial Publishing QC & Buy Me a Coffee URL Security Validation
  const bmcFromHandle = resolveBuyMeACoffeeUrl('@mycreator_handle');
  if (bmcFromHandle !== 'https://buymeacoffee.com/mycreator_handle') {
    stats.errors.push(`resolveBuyMeACoffeeUrl failed to format handle: got "${bmcFromHandle}"`);
  }
  const bmcFromFullUrl = resolveBuyMeACoffeeUrl('', 'https://www.buymeacoffee.com/mycreator_handle/');
  if (bmcFromFullUrl !== 'https://buymeacoffee.com/mycreator_handle') {
    stats.errors.push(`resolveBuyMeACoffeeUrl failed to normalize valid URL: got "${bmcFromFullUrl}"`);
  }
  const bmcBlockedJs = resolveBuyMeACoffeeUrl('', 'javascript:alert(1)');
  if (bmcBlockedJs !== 'https://buymeacoffee.com/') {
    stats.errors.push(`resolveBuyMeACoffeeUrl failed to reject javascript: URL: got "${bmcBlockedJs}"`);
  }
  const bmcBlockedExternal = resolveBuyMeACoffeeUrl('', 'https://evil.example.com/phish');
  if (bmcBlockedExternal !== 'https://buymeacoffee.com/') {
    stats.errors.push(`resolveBuyMeACoffeeUrl failed to reject non-BuyMeACoffee domain: got "${bmcBlockedExternal}"`);
  }
  const bmcBlockedBadHandle = resolveBuyMeACoffeeUrl('../evil?x=1');
  if (bmcBlockedBadHandle !== 'https://buymeacoffee.com/') {
    stats.errors.push(`resolveBuyMeACoffeeUrl failed to reject path traversal handle: got "${bmcBlockedBadHandle}"`);
  }
  const activeBmcUrl = getBuyMeACoffeeUrl();
  if (activeBmcUrl !== 'https://buymeacoffee.com/cchaipoon') {
    stats.errors.push(`Expected configured Buy Me a Coffee URL to be https://buymeacoffee.com/cchaipoon, got "${activeBmcUrl}"`);
  }
  const staticSupportHtml = fs.readFileSync(path.join(process.cwd(), 'public/support/index.html'), 'utf-8');
  if (!staticSupportHtml.includes('https://buymeacoffee.com/cchaipoon')) {
    stats.errors.push('public/support/index.html missing https://buymeacoffee.com/cchaipoon link');
  }

  const requiredPublishFiles = [
    'LICENSE',
    'README.md',
    'public/robots.txt',
    'public/.nojekyll',
    'public/privacy/index.html',
    'public/terms/index.html',
    'public/support/index.html',
    '.github/workflows/deploy-github-pages.yml',
    'src/config/examCatalogConfig.ts',
    'src/components/ErrorBoundary.tsx',
    'src/components/SupportSection.tsx',
    'src/config/supportConfig.ts',
    'src/utils/progressStorage.ts',
  ];
  for (const relPath of requiredPublishFiles) {
    if (!fs.existsSync(path.join(process.cwd(), relPath))) {
      stats.errors.push(`Missing required publishing asset: ${relPath}`);
    }
  }
  const staticPrivacyHtml = fs.readFileSync(path.join(process.cwd(), 'public/privacy/index.html'), 'utf-8');
  const staticTermsHtml = fs.readFileSync(path.join(process.cwd(), 'public/terms/index.html'), 'utf-8');
  if (
    staticPrivacyHtml.includes('href="/"') ||
    staticTermsHtml.includes('href="/"') ||
    staticSupportHtml.includes('href="/"')
  ) {
    stats.errors.push('Static privacy/terms/support HTML still contains root-absolute href="/" (must use ../ for GitHub Pages subpaths)');
  }
  // Legal accuracy checks: no false "AI evaluations" / "AI-assisted" claims in legal pages or server
  for (const [label, text] of [
    ['public/privacy/index.html', staticPrivacyHtml],
    ['public/terms/index.html', staticTermsHtml],
    ['public/support/index.html', staticSupportHtml],
    ['server.ts', serverSource],
  ] as const) {
    if (/AI evaluations|AI-assisted/i.test(text)) {
      stats.errors.push(`${label} still contains inaccurate "AI evaluations" / "AI-assisted" wording`);
    }
  }

  // 5j. Trademark, Copyright Originality, Proprietary Descriptor & Anti-Verbatim Guards
  const indexHtmlSource = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf-8');
  const titleMatch = indexHtmlSource.match(/<title>([\s\S]*?)<\/title>/i);
  if (!titleMatch || /ielts/i.test(titleMatch[1])) {
    stats.errors.push(`index.html <title> must not contain "IELTS": got "${titleMatch?.[1] || ''}"`);
  }
  const metadataJson = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'metadata.json'), 'utf-8'));
  if (typeof metadataJson.name !== 'string' || /ielts/i.test(metadataJson.name)) {
    stats.errors.push(`metadata.json name must not contain "IELTS": got "${metadataJson.name}"`);
  }
  const viteConfigSource = fs.readFileSync(path.join(process.cwd(), 'vite.config.ts'), 'utf-8');
  const manifestNameMatch = viteConfigSource.match(/manifest:\s*\{[\s\S]*?\bname:\s*['"]([^'"]+)['"]/);
  if (!manifestNameMatch || /ielts/i.test(manifestNameMatch[1])) {
    stats.errors.push(`vite.config.ts manifest name must not contain "IELTS": got "${manifestNameMatch?.[1] || ''}"`);
  }

  // Verify zero verbatim official listening/writing boilerplate strings across engine, UI, and datasets
  const antiVerbatimFiles = [
    'src/utils/listeningSpeechEngine.ts',
    'src/components/ListeningModule.tsx',
    'src/data/mockData.ts',
    'src/data/examSetsData.ts',
    'src/data/generalTrainingSetsData.ts',
  ];
  const forbiddenVerbatimPhrases = [
    'You will hear a number of different recordings',
    'Now turn to Section',
    'First, you have some time to look at questions',
    'Summarise the information by selecting and reporting the main features',
    'Give reasons for your answer and include any relevant examples from your own knowledge or experience',
    'You do NOT need to write any addresses',
  ];
  for (const relFile of antiVerbatimFiles) {
    const srcText = fs.readFileSync(path.join(process.cwd(), relFile), 'utf-8');
    for (const phrase of forbiddenVerbatimPhrases) {
      if (srcText.includes(phrase)) {
        stats.errors.push(`Anti-verbatim guard failed: "${phrase}" found in ${relFile}`);
      }
    }
  }

  // Verify zero proprietary IELTS band descriptor titles in ieltsScoring.ts
  const scoringSource = fs.readFileSync(path.join(process.cwd(), 'src/utils/ieltsScoring.ts'), 'utf-8');
  const proprietaryDescriptors = [
    'Expert User',
    'Good User',
    'Competent User',
    'Modest User',
    'Intermittent User',
  ];
  for (const desc of proprietaryDescriptors) {
    if (scoringSource.includes(desc)) {
      stats.errors.push(`Proprietary descriptor "${desc}" still present in src/utils/ieltsScoring.ts`);
    }
  }

  // Verify current trademark legal owners and official link in examCatalogConfig.ts
  const catalogConfigSource = fs.readFileSync(
    path.join(process.cwd(), 'src/config/examCatalogConfig.ts'),
    'utf-8'
  );
  const requiredLegalTokens = [
    'Cambridge University Press & Assessment',
    'British Council',
    'IDP: IELTS Australia',
    'ielts.org',
  ];
  for (const token of requiredLegalTokens) {
    if (!catalogConfigSource.includes(token)) {
      stats.errors.push(`src/config/examCatalogConfig.ts missing required legal notice token: "${token}"`);
    }
  }

  // GitHub Actions CI safety check: must not unconditionally fail when package-lock.json is absent
  const workflowSource = fs.readFileSync(
    path.join(process.cwd(), '.github/workflows/deploy-github-pages.yml'),
    'utf-8'
  );
  if (/^\s*cache:\s*npm\s*$/m.test(workflowSource)) {
    stats.errors.push('.github/workflows/deploy-github-pages.yml uses "cache: npm" which fails without package-lock.json');
  }

  // 5i. Portable Progress Backup / Restore Round-Trip & Deep Prototype-Pollution Safety
  const exportedBackup = exportProgressBackupJson({
    selectedExamSetId: 755,
    targetScores: { ...DEFAULT_TARGET_SCORES, targetOverall: 8.0 },
    attempts: [
      {
        id: 'attempt_test_1',
        timestamp: '2026-11-23T10:00:00.000Z',
        overallBand: 7.5,
        cefrLevel: 'C1',
        examSetId: 755,
        scores: { listening: { raw: 35, max: 40, band: 8.0 } },
      },
    ],
    examSetStates: {
      755: {
        scores: { listening: { raw: 35, max: 40, band: 8.0 } },
        listeningAnswers: { 1: 'test' },
        readingAnswers: {},
        writingEssays: { task1: '', task2: '' },
        speakingResponses: {},
      },
    },
  });
  const importedBackup = parseProgressBackupJson(exportedBackup);
  if (
    !importedBackup.ok ||
    importedBackup.data.selectedExamSetId !== 755 ||
    importedBackup.data.attempts.length !== 1 ||
    !importedBackup.data.examSetStates[755]
  ) {
    stats.errors.push('Progress backup export/import round-trip failed for GT set #755');
  }
  const pollutedImport = parseProgressBackupJson(
    '{"app":"EngMockPro","selectedExamSetId":1,"examSetStates":{"__proto__":{"polluted":true},"1001":{"bad":true},"2":{"examSetId":2,"scores":{"listening":{"raw":30,"max":40,"band":99}},"listeningAnswers":{"__proto__":"evil","1":"ok"},"readingAnswers":{},"writingEssays":{"task1":"","task2":""},"speakingResponses":{}}},"attempts":[]}'
  );
  if (
    !pollutedImport.ok ||
    Object.prototype.hasOwnProperty.call(pollutedImport.data.examSetStates, '__proto__') ||
    (pollutedImport.data.examSetStates as Record<number, unknown>)[1001] !== undefined ||
    !pollutedImport.data.examSetStates[2] ||
    Object.prototype.hasOwnProperty.call(pollutedImport.data.examSetStates[2].listeningAnswers, '__proto__') ||
    (pollutedImport.data.examSetStates[2].scores.listening?.band ?? 0) > 9
  ) {
    stats.errors.push('parseProgressBackupJson failed to deep-sanitize forbidden keys, band range, or out-of-range set IDs');
  }
  const badJsonImport = parseProgressBackupJson('{not valid json');
  if (badJsonImport.ok) {
    stats.errors.push('parseProgressBackupJson accepted invalid JSON');
  }
  const removedDeadFiles = [
    'src/components/AppStoreDeployModal.tsx',
    'src/utils/appStorePackager.ts',
  ];
  for (const relPath of removedDeadFiles) {
    if (fs.existsSync(path.join(process.cwd(), relPath))) {
      stats.errors.push(`Dead code file still present: ${relPath}`);
    }
  }

  console.log('✓ Zero-Cost Local Evaluator, Billing-Safety, Legal, Security & GitHub Launch QC checks verified successfully.');
} catch (err: any) {
  stats.errors.push(`Zero-Cost local evaluator / security test threw exception: ${err.message}`);
}

console.log('\n========================================');
console.log('       TEST SUITE EXECUTION SUMMARY');
console.log('========================================');
console.log(`Exam Sets Tested:             ${stats.setsTested} / ${TOTAL_SET_COUNT} (${ACADEMIC_SET_COUNT} Academic + ${GT_SET_COUNT} General Training)`);
console.log(`Listening Sections Tested:     ${stats.listeningSectionsTested} (4 sections/set)`);
console.log(`Reading Passages Tested:       ${stats.readingPassagesTested} (3 passages/set)`);
console.log(`Writing Tasks Tested:          ${stats.writingTasksTested} (2 tasks/set)`);
console.log(`Speaking Questions Tested:     ${stats.speakingQuestionsTested}`);
console.log(`Total Questions Validated:     ${stats.totalQuestionsValidated} (80 questions/set: 40 L + 40 R)`);
console.log(`Audio Transcripts Parsed:      ${stats.transcriptsParsed}`);
console.log(`Warnings:                      ${stats.warnings.length}`);
console.log(`Errors:                        ${stats.errors.length}`);

if (stats.errors.length > 0) {
  console.error('\n❌ ERRORS FOUND:');
  stats.errors.slice(0, 30).forEach((err, i) => console.error(`  ${i + 1}. ${err}`));
  if (stats.errors.length > 30) {
    console.error(`  ... and ${stats.errors.length - 30} more errors.`);
  }
  process.exit(1);
} else {
  console.log('\n🎉 ALL SECTIONS AND EXAM SETS PASSED WITH 0 ERRORS!');
  process.exit(0);
}
