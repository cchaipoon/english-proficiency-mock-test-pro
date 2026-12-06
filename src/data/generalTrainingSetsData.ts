import {
  ListeningSection,
  ReadingPassage,
  Question,
  WritingTask,
  SpeakingQuestion,
  ExamSetSummary,
  IELTSExamSet,
  ExamDifficulty,
} from '../types';
import {
  GT_SET_COUNT,
  GT_ID_OFFSET,
  GT_MIN_ID,
  GT_MAX_ID,
  padTestNumber,
} from '../config/examCatalogConfig';

function countPassageWords(paragraphs: { id: string; text: string }[]): number {
  return paragraphs.reduce(
    (sum, p) => sum + p.text.trim().split(/\s+/).filter(Boolean).length,
    0
  );
}

export interface GTSetSpec {
  title: string;
  difficulty: ExamDifficulty;
  topics: string[];
  listeningTopic: string;
  readingTopic: string;
  writingTopic: string;
  speakingTopic: string;
  // Listening
  l1Title: string;
  l1Context: string;
  l1Caller: string;
  l1Agent: string;
  l1Phone: string;
  l1Fee: string;
  l2Title: string;
  l2Context: string;
  l2Guide: string;
  l3Title: string;
  l3Context: string;
  l4Title: string;
  l4Context: string;
  // Reading
  // Section 1: Social Survival
  r1Title: string;
  r1Subtitle: string;
  r1Notice1Title: string;
  r1Notice2Title: string;
  // Section 2: Workplace Survival
  r2Title: string;
  r2Subtitle: string;
  r2PolicyTitle: string;
  // Section 3: General Reading
  r3Title: string;
  r3Subtitle: string;
  r3Paragraphs: { id: string; text: string }[];
  r3Questions: Question[];
  // Writing
  letterScenario: string;
  letterStyle: 'Formal' | 'Semi-Formal' | 'Informal';
  letterBullets: string[];
  w2Prompt: string;
  sampleLetter: string;
  // Speaking
  sp1Topic: string;
  sp2CueCard: { topic: string; prompt: string; bullets: string[] };
  sp3Topic: string;
}

interface GTSection3Content {
  paragraphs: { id: string; text: string }[];
  questions: Question[];
}

// Curated authentic General Training thematic domains spanning everyday life and workplace realities
const GT_DOMAINS: {
  theme: string;
  socialTopic: string;
  workTopic: string;
  generalTopic: string;
  letterScenario: string;
  letterStyle: 'Formal' | 'Semi-Formal' | 'Informal';
  letterBullets: string[];
  essayPrompt: string;
  sampleLetter: string;
  section3: GTSection3Content;
  spCue: { topic: string; prompt: string; bullets: string[] };
}[] = [
  {
    theme: 'Community Amenities, Remote Work & Urban Greenways',
    socialTopic: 'Public Library Digital Pass & Community Sports Club Facilities',
    workTopic: 'Corporate Telecommuting & Workstation Ergonomics Policy',
    generalTopic: 'The Global Renaissance of Urban Bicycle Greenways',
    letterScenario:
      'You recently moved into a new rented apartment and found several maintenance defects with the heating and plumbing. Write a letter to the property management agent.',
    letterStyle: 'Formal',
    letterBullets: [
      'introduce yourself and state your rental property address',
      'describe the specific maintenance problems with the heating and plumbing',
      'explain what actions you expect the agent to take and by when',
    ],
    essayPrompt:
      'In many countries, a growing number of people are choosing to work remotely from home rather than in a traditional office. Do you think the advantages of this trend outweigh the disadvantages?',
    sampleLetter: `Dear Mr. Henderson,

My name is Julian Vance, and I am writing to bring to your urgent attention several significant maintenance defects concerning Apartment 4B at 12 Highbury Crescent, which I recently leased through your property management agency starting on the 1st of September.

Upon moving into the property yesterday afternoon, I discovered that the central heating system in both the living room and the primary bedroom is completely non-functional. Although the wall-mounted digital thermostat powers on and displays the target temperature, none of the radiators generate any warmth. Furthermore, there is a persistent water leak from the pipe joint beneath the kitchen sink that has already caused noticeable dampness and swelling inside the lower wooden cupboards.

As evening temperatures have dropped sharply this week, living without reliable heating is unacceptable and the water leak risks causing lasting structural damage to the cabinetry. I therefore kindly request that you dispatch a certified heating engineer and a licensed plumber to inspect and rectify both defects within the next 48 hours.

Please contact me on 07912 334890 at your earliest convenience so we can confirm an appointment window and arrange access to the apartment.

Yours sincerely,
Julian Vance`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `In recent decades, urban geography and environmental design have witnessed a dramatic shift toward restoring natural ecosystems and active transport within densely populated metropolitan areas. A prime manifestation of this movement is the creation of dedicated urban bicycle greenways, converting abandoned railway corridors and canal towpaths into thriving linear parklands.`,
        },
        {
          id: 'B',
          text: `The pioneering exemplar of this concept was Paris's Promenade Plantée, inaugurated in 1993 along an elevated nineteenth-century viaduct. Following its triumph, New York City transformed the derelict High Line into a world-renowned elevated public park in 2009. Critics initially argued that municipal capital would be squandered on what they viewed as an elitist botanical novelty.`,
        },
        {
          id: 'C',
          text: `However, quantitative data quickly silenced skeptics. Within five years of opening, the High Line generated over $2 billion in surrounding private commercial investment and attracted nearly five million visitors annually. Furthermore, environmental monitoring revealed that vegetated greenway corridors reduced localized urban heat island temperatures by up to 2.4 degrees Celsius.`,
        },
        {
          id: 'D',
          text: `Beyond fiscal and climate benefits, linear bicycle greenways provide vital wildlife habitats. Ecologists documenting bird populations along the Atlanta BeltLine recorded a 35 percent increase in migratory songbird species over a four-year period. By linking fragmented municipal reserves, these green ribbons enable pollinators and small mammals to migrate safely through otherwise hostile concrete landscapes.`,
        },
        {
          id: 'E',
          text: `Nevertheless, urban planners caution that greenways can inadvertently stimulate eco-gentrification. As property values escalate adjacent to scenic trails, long-term working-class residents frequently face eviction or steep rent hikes. Contemporary urban policies in cities like Seoul and Toronto now explicitly mandate affordable housing quotas along newly developed greenways to preserve social diversity.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'The Promenade Plantée in Paris was constructed before New York’s High Line.', correctAnswer: 'Yes', explanation: 'Paragraph B confirms Paris opened in 1993, while New York opened in 2009.', targetParagraph: 'B' },
        { id: 29, type: 'yes-no-not-given', prompt: 'Early critics expected the High Line project to waste municipal public funds.', correctAnswer: 'Yes', explanation: 'Paragraph B states critics argued municipal capital would be squandered.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'Commercial investment surrounding the High Line decreased during its first five years.', correctAnswer: 'No', explanation: 'Paragraph C shows it generated over $2 billion in private commercial investment.', targetParagraph: 'C' },
        { id: 31, type: 'yes-no-not-given', prompt: 'The High Line project was cheaper to construct than typical underground subway lines.', correctAnswer: 'Not Given', explanation: 'Paragraph C gives investment figures but does not compare costs with subway lines.', targetParagraph: 'C' },
        { id: 32, type: 'yes-no-not-given', prompt: 'The Atlanta BeltLine witnessed a 35 percent increase in migratory songbird species.', correctAnswer: 'Yes', explanation: 'Paragraph D confirms a 35% increase in migratory songbird species.', targetParagraph: 'D' },
        { id: 33, type: 'yes-no-not-given', prompt: 'Greenway developments always protect working-class residents from rent increases.', correctAnswer: 'No', explanation: 'Paragraph E explains greenways can cause eco-gentrification and steep rent hikes unless controlled.', targetParagraph: 'E' },
        { id: 34, type: 'yes-no-not-given', prompt: 'Toronto municipal authorities implemented affordable housing quotas along greenways.', correctAnswer: 'Yes', explanation: 'Paragraph E references cities like Seoul and Toronto mandating affordable housing quotas.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Year Paris Promenade Plantée opened: _______', instruction: 'Write ONE NUMBER / YEAR ONLY.', correctAnswer: ['1993'], explanation: 'Paragraph B states it was inaugurated in 1993.', targetParagraph: 'B' },
        { id: 36, type: 'fill-blank', prompt: 'Annual visitor count attracted by the High Line: nearly _______ million', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['5', 'five'], explanation: 'Paragraph C reports nearly five million visitors annually.', targetParagraph: 'C' },
        { id: 37, type: 'fill-blank', prompt: 'Drop in localized urban temperatures: up to _______ degrees Celsius', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['2.4'], explanation: 'Paragraph C states up to 2.4 degrees Celsius.', targetParagraph: 'C' },
        { id: 38, type: 'fill-blank', prompt: 'City where bird population surge was monitored: _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['Atlanta'], explanation: 'Paragraph D names the Atlanta BeltLine.', targetParagraph: 'D' },
        { id: 39, type: 'fill-blank', prompt: 'Negative socio-economic phenomenon stimulated by greenways: eco-_______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['gentrification'], explanation: 'Paragraph E warns of eco-gentrification.', targetParagraph: 'E' },
        { id: 40, type: 'fill-blank', prompt: 'Old transit structures converted into parks: abandoned railway _______ and canals', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['corridors'], explanation: 'Paragraph A references abandoned railway corridors.', targetParagraph: 'A' },
      ],
    },
    spCue: {
      topic: 'A Memorable Journey by Public Transport',
      prompt: 'Describe a memorable journey you made using public transport.',
      bullets: ['Where you traveled and what mode of transport you used', 'Who you traveled with', 'What happened during the journey', 'Explain why this trip was memorable for you'],
    },
  },
  {
    theme: 'Local Tourism, Employee Safety & Maritime Lighthouses',
    socialTopic: 'Riverdale Nature Reserve Visitor Guide & Campsite Booking',
    workTopic: 'Workplace Fire Safety, Emergency Evacuation & First Aid Guidelines',
    generalTopic: 'The Engineering Marvel of Offshore Automated Lighthouses',
    letterScenario:
      'You are planning a vacation abroad and need to ask a colleague to look after your ongoing projects while you are away. Write an email to your colleague.',
    letterStyle: 'Semi-Formal',
    letterBullets: [
      'state the dates you will be away and where you are going',
      'explain the key tasks and client accounts that require monitoring',
      'offer to return the favor when your colleague takes leave in future',
    ],
    essayPrompt:
      'Some people believe that international tourism brings only financial benefits to host communities, while others argue that it harms local cultures and environments. Discuss both views and give your opinion.',
    sampleLetter: `Dear Marcus,

I hope you are having a productive and enjoyable week so far. I am writing to let you know that I have finalized my annual leave from October 12th to October 26th for a long-awaited family holiday in northern Italy, and I wanted to ask if you could kindly cover my core client accounts while I am away.

Most of my routine deliverables are already completed, so the workload should remain very manageable. The primary task requiring attention is the Henderson Logistics account, as their operations team is scheduled to submit quarterly campaign feedback on October 18th. Could you please acknowledge receipt of their comments and flag any urgent revisions? Additionally, if any queries arise regarding the Q4 budget forecast for Crestline Retail, my project folder on the shared drive contains the updated spreadsheet along with all primary contact numbers.

I have already cleared this arrangement with our team manager, and I would be more than happy to cover your accounts and deadlines whenever you plan your next holiday later this year. Thank you so much for your ongoing support.

Warm regards,
Sarah Jenkins`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `For centuries, submerged granite reefs and treacherous coastal currents posed mortal hazards to merchant shipping. Constructing permanent lighthouses directly upon wave-battered offshore rocks demanded extraordinary civil engineering ingenuity. Early wooden beacons were routinely swept away during winter gales until John Smeaton introduced interlocking dovetailed granite blocks for the third Eddystone Lighthouse in 1759.`,
        },
        {
          id: 'B',
          text: `Smeaton modeled his tower's tapered, flaring profile upon the sturdy trunk of an English oak tree, allowing breaking Atlantic waves to expend their kinetic energy harmlessly upward. Equally revolutionary was his formulation of hydraulic lime mortar capable of hardening completely underwater. This structural template became the global benchmark for nineteenth-century reef towers from Scotland's Bell Rock to Fastnet off southern Ireland.`,
        },
        {
          id: 'C',
          text: `Optical physics underwent a parallel transformation in 1822 when French physicist Augustin-Jean Fresnel invented the stepped catadioptric lens. Rather than losing light through thick, heavy glass, Fresnel's concentric annular prisms captured over 80 percent of a lamp's illumination and projected a concentrated horizontal beam visible up to 28 nautical miles across open water.`,
        },
        {
          id: 'D',
          text: `Historically, offshore towers were staffed by rotating teams of three keepers who endured months of isolation, hauling fuel oil up spiral staircases and trimming wicks by hand. By the late 1980s, however, solar-powered photovoltaic arrays, high-efficiency LED beacons, and satellite telemetry enabled maritime authorities to automate virtually every offshore station, reducing annual operating costs by roughly 65 percent.`,
        },
        {
          id: 'E',
          text: `Although modern vessels rely primarily on Global Positioning System (GPS) receivers and electronic charts, maritime safety agencies insist that automated lighthouses remain indispensable. Satellite navigation signals are vulnerable to geomagnetic interference and deliberate jamming, whereas a physical optical beacon paired with radar racons provides an unhackable visual failsafe during severe coastal storms.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'Early wooden offshore beacons frequently survived severe winter storms without damage.', correctAnswer: 'No', explanation: 'Paragraph A states early wooden beacons were routinely swept away during winter gales.', targetParagraph: 'A' },
        { id: 29, type: 'yes-no-not-given', prompt: 'John Smeaton drew architectural inspiration from the shape of an oak tree trunk.', correctAnswer: 'Yes', explanation: 'Paragraph B states Smeaton modeled his tower profile upon the sturdy trunk of an English oak tree.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'Smeaton’s hydraulic lime mortar was able to cure even while submerged in water.', correctAnswer: 'Yes', explanation: 'Paragraph B confirms his hydraulic lime mortar was capable of hardening completely underwater.', targetParagraph: 'B' },
        { id: 31, type: 'yes-no-not-given', prompt: 'Augustin-Jean Fresnel won a royal medal from the British Admiralty for his lens.', correctAnswer: 'Not Given', explanation: 'Paragraph C credits Fresnel with the lens in 1822 but does not mention any British Admiralty medal.', targetParagraph: 'C' },
        { id: 32, type: 'yes-no-not-given', prompt: 'Automating offshore stations significantly lowered annual maintenance and operating costs.', correctAnswer: 'Yes', explanation: 'Paragraph D states automation reduced annual operating costs by roughly 65 percent.', targetParagraph: 'D' },
        { id: 33, type: 'yes-no-not-given', prompt: 'Maritime agencies plan to demolish all offshore lighthouses now that GPS is widespread.', correctAnswer: 'No', explanation: 'Paragraph E says maritime safety agencies insist automated lighthouses remain indispensable.', targetParagraph: 'E' },
        { id: 34, type: 'yes-no-not-given', prompt: 'Satellite navigation systems can be disrupted by geomagnetic activity or signal jamming.', correctAnswer: 'Yes', explanation: 'Paragraph E explicitly notes vulnerability to geomagnetic interference and deliberate jamming.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Year Smeaton completed the third Eddystone Lighthouse: _______', instruction: 'Write ONE NUMBER / YEAR ONLY.', correctAnswer: ['1759'], explanation: 'Paragraph A states the third Eddystone Lighthouse was completed in 1759.', targetParagraph: 'A' },
        { id: 36, type: 'fill-blank', prompt: 'Percentage of lamp illumination captured by Fresnel’s concentric prisms: over _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['80'], explanation: 'Paragraph C states Fresnel prisms captured over 80 percent of illumination.', targetParagraph: 'C' },
        { id: 37, type: 'fill-blank', prompt: 'Maximum visibility range of a Fresnel beam across open water: _______ nautical miles', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['28'], explanation: 'Paragraph C notes visibility up to 28 nautical miles.', targetParagraph: 'C' },
        { id: 38, type: 'fill-blank', prompt: 'Number of keepers who historically staffed rotating teams: _______', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['3', 'three'], explanation: 'Paragraph D mentions rotating teams of three keepers.', targetParagraph: 'D' },
        { id: 39, type: 'fill-blank', prompt: 'Estimated reduction in operating costs following automation: _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['65'], explanation: 'Paragraph D cites a 65 percent reduction in operating costs.', targetParagraph: 'D' },
        { id: 40, type: 'fill-blank', prompt: 'Interlocking building material used by Smeaton: dovetailed _______ blocks', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['granite'], explanation: 'Paragraph A mentions interlocking dovetailed granite blocks.', targetParagraph: 'A' },
      ],
    },
    spCue: {
      topic: 'An Important Rule at Work or School',
      prompt: 'Describe a rule or policy at your workplace or school that you consider important.',
      bullets: ['What the rule is', 'Why it was introduced', 'How strictly it is enforced', 'Explain why you think it is beneficial or necessary'],
    },
  },
  {
    theme: 'Consumer Rights, Staff Appraisal & Ancient Honeybees',
    socialTopic: 'Consumer Protection Rights for Faulty Electrical Goods',
    workTopic: 'Annual Staff Performance Review & Professional Development Scheme',
    generalTopic: 'The Role of Urban Honeybees in Metropolitan Pollination',
    letterScenario:
      'You recently purchased a laptop computer from a local electronics store, but it developed a major fault after three days. Write a letter to the store manager.',
    letterStyle: 'Formal',
    letterBullets: [
      'provide the details of your purchase, including the date and receipt number',
      'explain the exact technical fault that occurred',
      'state whether you would prefer a complete refund or an immediate replacement',
    ],
    essayPrompt:
      'Many people believe that employers should place more value on practical work experience and problem-solving skills than on university degrees. To what extent do you agree or disagree?',
    sampleLetter: `Dear Store Manager,

I am writing to lodge a formal complaint regarding a defective laptop computer that I purchased from your High Street branch on Friday, September 5th, under Receipt Number EL-88391.

The item in question is a 15-inch Zenith Pro workstation laptop priced at £749, which was recommended to me by your sales assistant for full-time remote office work. Although the machine performed smoothly during the first forty-eight hours of setup, on Sunday morning the display screen began flickering violently with green horizontal lines before turning completely black. I immediately tried performing a hard restart, checking the charging cable, and testing three different electrical sockets, yet the display still refuses to illuminate, rendering the computer entirely unusable.

Under statutory consumer protection legislation, customers are entitled to reject faulty electrical goods within thirty days of purchase. Because I urgently need a dependable computer for work deadlines this week, I would prefer an immediate full refund back to my original debit card rather than a repair or replacement. I intend to bring the laptop, original packaging, and receipt to your store tomorrow morning at 10:00.

Yours faithfully,
David Sterling`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `Counterintuitively, European honeybees (Apis mellifera) frequently thrive more vigorously in densely built cities than across expansive rural farmland. Intensive monoculture agriculture exposes rural hives to widespread neonicotinoid pesticides and sharp seasonal droughts of nectar once a single crop finishes flowering, whereas metropolitan landscapes offer a continuous mosaic of ornamental gardens, allotment plots, and street trees.`,
        },
        {
          id: 'B',
          text: `Over the past fifteen years, rooftop beekeeping has surged across London, Paris, Melbourne, and Chicago. Hotels, opera houses, and corporate headquarters have installed managed wooden hives atop flat roofs. A 2021 botanical survey in London demonstrated that urban honeybee colonies collected pollen from an average of 47 distinct plant genera within a three-kilometer radius, compared with fewer than 18 genera in surrounding agricultural counties.`,
        },
        {
          id: 'C',
          text: `This elevated floral diversity strengthens hive immunity and boosts honey production. Urban colonies routinely yield up to 25 kilograms of surplus honey per hive each summer—nearly 30 percent higher than comparable rural apiaries. Furthermore, municipal microclimates tend to remain two to three degrees warmer during winter nights, improving colony survival rates through harsh frosts.`,
        },
        {
          id: 'D',
          text: `Despite these encouraging metrics, conservation biologists now warn against unbridled rooftop hive expansion. High densities of managed honeybees can outcompete solitary native wild bees—such as mason bees and bumblebees—for limited urban pollen and nectar supplies. Research conducted in Montreal revealed that neighborhoods exceeding 12 managed hives per square kilometer experienced a measurable decline in wild bee abundance.`,
        },
        {
          id: 'E',
          text: `Consequently, ecological urbanists advocate shifting emphasis from installing ever more honeybee boxes toward expanding nectar-rich native wildflower corridors. By registering rooftop apiaries, enforcing spacing guidelines, and replacing sterile ornamental lawns with perennial meadow strips, cities can sustain both productive honeybee hives and diverse populations of native wild pollinators.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'Rural monoculture farms always provide a steady year-round supply of nectar for honeybees.', correctAnswer: 'No', explanation: 'Paragraph A notes sharp seasonal droughts of nectar once a single rural crop finishes flowering.', targetParagraph: 'A' },
        { id: 29, type: 'yes-no-not-given', prompt: 'A 2021 London study found urban colonies gathered pollen from more plant genera than rural ones.', correctAnswer: 'Yes', explanation: 'Paragraph B compares 47 urban plant genera against fewer than 18 in rural counties.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'Warmer nighttime city temperatures help urban honeybee colonies survive winter frosts.', correctAnswer: 'Yes', explanation: 'Paragraph C states warmer microclimates improve colony survival rates through harsh frosts.', targetParagraph: 'C' },
        { id: 31, type: 'yes-no-not-given', prompt: 'Urban honey is legally prohibited from being sold in European supermarkets due to air pollution.', correctAnswer: 'Not Given', explanation: 'The passage discusses urban honey yields but makes no mention of supermarket sales bans.', targetParagraph: 'C' },
        { id: 32, type: 'yes-no-not-given', prompt: 'Overcrowding cities with managed honeybee hives can negatively affect native wild bee species.', correctAnswer: 'Yes', explanation: 'Paragraph D explains high densities of managed honeybees can outcompete solitary native wild bees.', targetParagraph: 'D' },
        { id: 33, type: 'yes-no-not-given', prompt: 'Montreal researchers found that wild bee numbers increased when hive density exceeded 12 per square kilometer.', correctAnswer: 'No', explanation: 'Paragraph D reports a measurable decline in wild bee abundance above 12 hives per square kilometer.', targetParagraph: 'D' },
        { id: 34, type: 'yes-no-not-given', prompt: 'Ecological urbanists recommend planting perennial native wildflower strips to support all pollinators.', correctAnswer: 'Yes', explanation: 'Paragraph E recommends expanding nectar-rich wildflower corridors and perennial meadow strips.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Average number of distinct plant genera sampled by London urban bees: _______', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['47'], explanation: 'Paragraph B states an average of 47 distinct plant genera.', targetParagraph: 'B' },
        { id: 36, type: 'fill-blank', prompt: 'Foraging radius studied in the 2021 London botanical survey: _______ kilometers', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['3', 'three'], explanation: 'Paragraph B specifies a three-kilometer radius.', targetParagraph: 'B' },
        { id: 37, type: 'fill-blank', prompt: 'Typical summer surplus honey yield per urban hive: up to _______ kilograms', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['25'], explanation: 'Paragraph C states up to 25 kilograms per hive.', targetParagraph: 'C' },
        { id: 38, type: 'fill-blank', prompt: 'Percentage by which urban honey yields exceed rural apiaries: nearly _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['30'], explanation: 'Paragraph C cites nearly 30 percent higher yields.', targetParagraph: 'C' },
        { id: 39, type: 'fill-blank', prompt: 'City where hive density competition with wild bees was documented: _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['Montreal'], explanation: 'Paragraph D cites research conducted in Montreal.', targetParagraph: 'D' },
        { id: 40, type: 'fill-blank', prompt: 'Chemical hazard faced by rural hives in monoculture farming: neonicotinoid _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['pesticides'], explanation: 'Paragraph A mentions neonicotinoid pesticides.', targetParagraph: 'A' },
      ],
    },
    spCue: {
      topic: 'A Skill You Learned Outside Formal Schooling',
      prompt: 'Describe a useful practical skill you learned by yourself or from a family member.',
      bullets: ['What the skill is', 'How and when you learned it', 'What difficulties you encountered', 'Explain how this skill helps you in daily life'],
    },
  },
  {
    theme: 'Public Transport, Employee Well-being & Deep Sea Exploration',
    socialTopic: 'Metro Transit Monthly Pass Options & Peak Hour Fare Discounts',
    workTopic: 'Mental Health, Flexible Hours & Sickness Absence Regulations',
    generalTopic: 'Uncovering the Secrets of Deep Oceanic Trench Ecosystems',
    letterScenario:
      'You participated in an evening language class at a community college, but you were dissatisfied with the course quality. Write a letter to the college director.',
    letterStyle: 'Formal',
    letterBullets: [
      'specify which language course you enrolled in and when',
      'explain why you were unhappy with the teaching and classroom materials',
      'suggest what improvements should be made and ask for a partial tuition refund',
    ],
    essayPrompt:
      'Some people believe that public transport should be completely free of charge funded by tax revenues, while others think passengers should pay for the journeys they make. Discuss both views and give your opinion.',
    sampleLetter: `Dear Director,

I am writing to express my sincere disappointment regarding the Conversational Spanish Level 2 evening course (Course Code: SP-204), which I enrolled in and attended every Tuesday evening throughout August at your Northside campus.

Unfortunately, the quality of instruction fell significantly short of what was promised in your autumn prospectus. The assigned tutor regularly arrived fifteen to twenty minutes late without apology, cutting deeply into our two-hour session. Even more frustratingly, instead of structured speaking practice and listening comprehension, our lessons consisted almost exclusively of silently completing outdated photocopied grammar worksheets with very little verbal feedback or pronunciation correction.

To uphold the college's strong reputation in adult education, I strongly recommend that you introduce regular classroom quality observations and equip tutors with authentic audio recordings, role-play scenarios, and interactive partner dialogues. Because the advertised conversational curriculum was not delivered, I respectfully request a fifty percent partial refund of my £180 tuition fee.

I look forward to your prompt response and resolution of this matter.

Yours sincerely,
Clara Morgan`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `Beneath 6,000 meters of dark ocean water lies the hadal zone—a network of narrow, V-shaped subduction trenches carved where colliding tectonic plates plunge into the Earth's mantle. For much of the twentieth century, marine scientists assumed that crushing hydrostatic pressures exceeding 1,000 atmospheres and near-freezing temperatures of 2 degrees Celsius rendered these abyssal canyons almost entirely devoid of complex life.`,
        },
        {
          id: 'B',
          text: `That misconception shattered in 1960 when Jacques Piccard and Don Walsh descended nearly 10,916 meters to the Challenger Deep inside the bathyscaphe Trieste, spotting flatfish and shrimp along the trench floor. Modern autonomous landers and titanium-hulled submersibles have since documented over 400 specialized hadal species, including translucent snailfish swimming effortlessly at depths exceeding 8,100 meters.`,
        },
        {
          id: 'C',
          text: `Surviving such immense pressure requires remarkable biochemical adaptations. Deep-trench organisms accumulate high cellular concentrations of trimethylamine N-oxide (TMAO), a stabilizing molecule that prevents vital proteins and enzymes from collapsing under compression. Because sunlight never penetrates below 1,000 meters, hadal food webs depend either on drifting organic debris known as "marine snow" or on chemosynthetic bacteria clustered around hydrothermal vents.`,
        },
        {
          id: 'D',
          text: `Recent sediment cores extracted from the Mariana and Kermadec trenches revealed an unexpected climatic role: hadal trenches act as colossal natural carbon sinks. Seismic tremors periodically trigger underwater landslides that funnel millions of tons of carbon-rich organic sediment down steep canyon walls, locking carbon away from the atmosphere for geological timescales.`,
        },
        {
          id: 'E',
          text: `Alarmingly, even Earth's remotest trenches are no longer pristine. Expeditions in 2019 detected synthetic microplastic fibers inside the digestive tracts of 72 percent of sampled hadal amphipods, alongside industrial chemical pollutants washed down from coastal surface waters. Oceanographers emphasize that preserving deep-trench biodiversity requires curbing plastic waste at its terrestrial source long before it sinks into the abyss.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'Twentieth-century marine scientists originally believed deep trenches contained very little complex life.', correctAnswer: 'Yes', explanation: 'Paragraph A notes scientists assumed pressure and cold rendered trenches almost devoid of complex life.', targetParagraph: 'A' },
        { id: 29, type: 'yes-no-not-given', prompt: 'Piccard and Walsh found no signs of animal life during their 1960 descent to the Challenger Deep.', correctAnswer: 'No', explanation: 'Paragraph B states they spotted flatfish and shrimp along the trench floor.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'TMAO helps deep-sea animals stop their cellular proteins from collapsing under extreme pressure.', correctAnswer: 'Yes', explanation: 'Paragraph C describes TMAO as a stabilizing molecule preventing protein collapse.', targetParagraph: 'C' },
        { id: 31, type: 'yes-no-not-given', prompt: 'Translucent snailfish are harvested commercially for pharmaceutical research.', correctAnswer: 'Not Given', explanation: 'Paragraph B mentions translucent snailfish at 8,100 meters but says nothing about commercial harvesting.', targetParagraph: 'B' },
        { id: 32, type: 'yes-no-not-given', prompt: 'Underwater landslides triggered by earthquakes help bury carbon inside hadal trenches.', correctAnswer: 'Yes', explanation: 'Paragraph D explains seismic tremors trigger landslides funneling carbon-rich sediment down trench walls.', targetParagraph: 'D' },
        { id: 33, type: 'yes-no-not-given', prompt: 'Hadal trenches remain completely untouched by human plastic pollution.', correctAnswer: 'No', explanation: 'Paragraph E reports microplastic fibers inside 72 percent of sampled hadal amphipods.', targetParagraph: 'E' },
        { id: 34, type: 'yes-no-not-given', prompt: 'Oceanographers believe reducing land-based plastic waste is essential to protect deep-trench ecosystems.', correctAnswer: 'Yes', explanation: 'Paragraph E emphasizes curbing plastic waste at its terrestrial source.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Depth at which the hadal zone begins: below _______ meters', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['6,000', '6000'], explanation: 'Paragraph A states the hadal zone lies beneath 6,000 meters.', targetParagraph: 'A' },
        { id: 36, type: 'fill-blank', prompt: 'Year the bathyscaphe Trieste reached the Challenger Deep: _______', instruction: 'Write ONE NUMBER / YEAR ONLY.', correctAnswer: ['1960'], explanation: 'Paragraph B cites the 1960 descent.', targetParagraph: 'B' },
        { id: 37, type: 'fill-blank', prompt: 'Number of specialized hadal species documented so far: over _______', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['400'], explanation: 'Paragraph B states over 400 specialized hadal species.', targetParagraph: 'B' },
        { id: 38, type: 'fill-blank', prompt: 'Drifting organic particles sustaining trench food webs: marine _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['snow'], explanation: 'Paragraph C calls drifting organic debris "marine snow".', targetParagraph: 'C' },
        { id: 39, type: 'fill-blank', prompt: 'Percentage of sampled hadal amphipods containing microplastic fibers in 2019: _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['72'], explanation: 'Paragraph E reports 72 percent of sampled amphipods.', targetParagraph: 'E' },
        { id: 40, type: 'fill-blank', prompt: 'Typical water temperature inside deep subduction trenches: _______ degrees Celsius', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['2', 'two'], explanation: 'Paragraph A cites near-freezing temperatures of 2 degrees Celsius.', targetParagraph: 'A' },
      ],
    },
    spCue: {
      topic: 'A Place in Nature You Enjoy Visiting',
      prompt: 'Describe a park, river, forest, or outdoor area where you like to spend time.',
      bullets: ['Where this place is located', 'How often you visit it', 'What activities you do there', 'Explain why spending time there helps you relax'],
    },
  },
  {
    theme: 'Fitness Centers, Workplace Grievance & History of the Bicycle',
    socialTopic: 'Bayswater Leisure Centre Gym Memberships & Swimming Pool Rules',
    workTopic: 'Formal Workplace Grievance Procedures & Whistleblowing Protocols',
    generalTopic: 'From the Dandy Horse to Carbon Fiber: The Evolution of Bicycles',
    letterScenario:
      'Your friend from another city is planning to visit your town for a weekend and has asked for recommendations. Write an email to your friend.',
    letterStyle: 'Informal',
    letterBullets: [
      'express excitement about their visit and suggest where they should stay',
      'recommend two or three interesting places or attractions to visit',
      'invite them to have dinner with you on Saturday evening',
    ],
    essayPrompt:
      'Nowadays, fast food and processed meals are becoming increasingly popular worldwide. What are the causes of this trend, and what effects does it have on public health?',
    sampleLetter: `Dear Tom,

It was absolutely fantastic to hear from you yesterday! I am thrilled that you are finally making the trip down to Bristol next month—it has been far too long since we last caught up in person.

Regarding accommodation, I would strongly recommend booking a cozy boutique hotel or guesthouse around Clifton Village. It is peaceful, leafy, and packed with independent coffee shops, yet still within easy walking distance of the city center and the iconic Suspension Bridge. Let me know if you want the names of two great spots my sister stayed at recently.

During the weekend, you should definitely spend Saturday morning strolling around the historic Harbourside and exploring the restored SS Great Britain steamship. Afterwards, we can wander through St Nicholas Market for street food and vintage stalls. If the weather stays bright on Sunday, a walk across the Ashton Court estate offers sweeping views over the entire city.

Also, please keep Saturday evening completely free—I would love to cook a homemade dinner for you at my flat so we can relax and share all our latest news. Write back once your train tickets are booked!

All the best,
Julian`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `Few human inventions rival the mechanical efficiency of the modern bicycle, which converts over 95 percent of a rider's muscular energy into forward motion. Its earliest recognizable ancestor emerged in 1817 when German inventor Karl von Drais unveiled the Laufmaschine—popularly nicknamed the "dandy horse." Constructed from ash wood without pedals or chains, riders propelled themselves by pushing their boots against the road.`,
        },
        {
          id: 'B',
          text: `Pedals attached directly to the front axle appeared in France during the 1860s, inspiring the dramatic high-wheeled "penny-farthing." Because a larger front wheel covered more distance per revolution, designers enlarged it up to 1.5 meters in diameter. While exhilaratingly fast, riders sat perched perilously high above the road, meaning even a small cobblestone could pitch them headfirst over the handlebars.`,
        },
        {
          id: 'C',
          text: `The true democratization of cycling arrived in 1885 with John Kemp Starley's Rover "safety bicycle." By pairing two equal-sized wheels with a diamond-shaped tubular steel frame and a rear-wheel chain drive, Starley eliminated the high center of gravity. Three years later, John Boyd Dunlop's air-filled pneumatic rubber tire replaced jarring solid rubber rims, transforming cycling into a smooth everyday pastime for men and women alike.`,
        },
        {
          id: 'D',
          text: `Throughout the twentieth century, metallurgy and drivetrain engineering steadily lowered frame weight while expanding gear ratios. The introduction of the parallelogram derailleur in the 1950s allowed riders to shift smoothly across steep mountain ascents. By the late 1990s, aerospace-grade carbon fiber composites enabled racing frames weighing less than 800 grams—less than a tenth the mass of Victorian steel machines.`,
        },
        {
          id: 'E',
          text: `In the twenty-first century, the bicycle's evolution has entered an electric era. Lithium-ion pedal-assist e-bikes flatten steep hills and extend practical commuting ranges beyond 15 kilometers without arriving exhausted. Transport analysts report that e-bike sales across Europe surged by 40 percent over the past five years, replacing millions of short urban car journeys while cutting neighborhood traffic congestion.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'Karl von Drais’s 1817 Laufmaschine included a rear-wheel chain drive and steel pedals.', correctAnswer: 'No', explanation: 'Paragraph A states the dandy horse had no pedals or chains and was propelled by pushing boots against the road.', targetParagraph: 'A' },
        { id: 29, type: 'yes-no-not-given', prompt: 'High-wheeled penny-farthing bicycles placed riders at risk of falling forward over the handlebars.', correctAnswer: 'Yes', explanation: 'Paragraph B notes riders sat perilously high and even a small cobblestone could pitch them headfirst.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'Starley’s 1885 safety bicycle featured two wheels of equal size.', correctAnswer: 'Yes', explanation: 'Paragraph C states Starley paired two equal-sized wheels with a diamond-shaped frame.', targetParagraph: 'C' },
        { id: 31, type: 'yes-no-not-given', prompt: 'John Boyd Dunlop originally invented pneumatic tires for steam-powered locomotives.', correctAnswer: 'Not Given', explanation: 'Paragraph C mentions Dunlop’s pneumatic rubber tire replacing solid rims, with no mention of locomotives.', targetParagraph: 'C' },
        { id: 32, type: 'yes-no-not-given', prompt: 'Modern carbon fiber racing frames are heavier than Victorian tubular steel frames.', correctAnswer: 'No', explanation: 'Paragraph D states carbon fiber frames weigh less than 800 grams—less than a tenth the mass of Victorian steel machines.', targetParagraph: 'D' },
        { id: 33, type: 'yes-no-not-given', prompt: 'Pedal-assist e-bikes make commuting distances beyond 15 kilometers more practical.', correctAnswer: 'Yes', explanation: 'Paragraph E states e-bikes flatten steep hills and extend commuting ranges beyond 15 kilometers.', targetParagraph: 'E' },
        { id: 34, type: 'yes-no-not-given', prompt: 'European e-bike sales grew substantially over the past five years.', correctAnswer: 'Yes', explanation: 'Paragraph E reports e-bike sales across Europe surged by 40 percent over five years.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Percentage of rider muscular energy converted into motion by a modern bicycle: over _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['95'], explanation: 'Paragraph A states over 95 percent mechanical efficiency.', targetParagraph: 'A' },
        { id: 36, type: 'fill-blank', prompt: 'Maximum front wheel diameter reached by penny-farthing bicycles: _______ meters', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['1.5'], explanation: 'Paragraph B cites diameters up to 1.5 meters.', targetParagraph: 'B' },
        { id: 37, type: 'fill-blank', prompt: 'Year John Kemp Starley introduced the Rover safety bicycle: _______', instruction: 'Write ONE NUMBER / YEAR ONLY.', correctAnswer: ['1885'], explanation: 'Paragraph C states 1885.', targetParagraph: 'C' },
        { id: 38, type: 'fill-blank', prompt: 'Weight threshold of modern aerospace-grade carbon fiber racing frames: under _______ grams', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['800'], explanation: 'Paragraph D mentions frames weighing less than 800 grams.', targetParagraph: 'D' },
        { id: 39, type: 'fill-blank', prompt: 'Percentage increase in European e-bike sales over five years: _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['40'], explanation: 'Paragraph E reports a 40 percent surge.', targetParagraph: 'E' },
        { id: 40, type: 'fill-blank', prompt: 'Type of wood used to construct the original 1817 dandy horse: _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['ash'], explanation: 'Paragraph A specifies it was constructed from ash wood.', targetParagraph: 'A' },
      ],
    },
    spCue: {
      topic: 'A Healthy Habit You Have Adopted',
      prompt: 'Describe a healthy habit or activity you have incorporated into your routine.',
      bullets: ['What the habit is', 'When and why you started it', 'How difficult it was to stick to it at first', 'Explain how it has improved your lifestyle'],
    },
  },
  {
    theme: 'Postal Services, Equality in Hiring & Organic Agriculture',
    socialTopic: 'National Parcel Service Delivery Options, Redirection & Collection Hours',
    workTopic: 'Equal Opportunity, Diversity & Anti-Harassment in Employment',
    generalTopic: 'The Modern Resurgence of Regenerative and Organic Farming',
    letterScenario:
      'You are applying for a new job and need a written reference from your previous employer. Write a letter to your former manager.',
    letterStyle: 'Formal',
    letterBullets: [
      'remind your manager of the dates and position you held at their company',
      'explain the new job role you are applying for and why you are interested',
      'ask if they would be willing to provide a reference and thank them',
    ],
    essayPrompt:
      'Some people think that governments should impose higher taxes on sugary drinks and junk food to discourage unhealthy eating habits. To what extent do you agree or disagree?',
    sampleLetter: `Dear Mrs. Albright,

I hope this letter finds you well and that the marketing department has been having a rewarding year. I am writing to kindly ask whether you would be willing to provide a professional reference for me as I pursue a new career opportunity.

As you may recall, I served as an Assistant Marketing Officer under your supervision at Apex Solutions from March 2022 until November 2024. During those two and a half years, I was responsible for coordinating monthly client newsletter campaigns, organizing regional trade exhibitions, and analyzing quarterly digital engagement reports.

I have recently been shortlisted for the position of Senior Campaign Coordinator at Vanguard Media. I am particularly enthusiastic about this role because it focuses on sustainable communications strategy and offers the chance to mentor junior team members—skills I first developed thanks to your guidance.

If you are comfortable acting as my referee, may I share your corporate email address with Vanguard Media's hiring committee? I would be deeply grateful for your time and continued support, and I have attached an updated copy of my resume for your convenience.

Yours sincerely,
Liam O'Connor`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `Following decades of yield-focused industrial agriculture, agronomists and farmers worldwide are confronting severe topsoil erosion and declining soil organic matter. In response, regenerative and organic farming practices have moved from niche idealism into mainstream agricultural economics, prioritizing long-term soil microbiology over short-term synthetic chemical inputs.`,
        },
        {
          id: 'B',
          text: `Core regenerative techniques include no-till planting, multi-species cover cropping, and rotational livestock grazing. Rather than inverting soil with heavy steel plows—which exposes subterranean carbon to atmospheric oxidation—no-till drills insert seeds directly through protective plant residue. Multi-year field trials in Iowa demonstrated that cover crops reduced winter nitrate runoff into local rivers by up to 54 percent.`,
        },
        {
          id: 'C',
          text: `Healthy, undisturbed soil also behaves like a giant hydrological sponge. Every 1 percent increase in soil organic matter enables an acre of farmland to retain approximately 75,000 additional liters of rainwater. During severe summer droughts in 2022, certified organic and regenerative grain plots across France outperformed neighboring conventional fields by an average of 14 percent in final harvest yields.`,
        },
        {
          id: 'D',
          text: `Transitioning a commercial farm away from synthetic fertilizers and herbicides is not without financial risk. Farmers typically endure a three-year conversion window during which yields may dip temporarily while soil microbial networks recover, yet crops cannot yet be marketed under certified organic labels. Forward-thinking food cooperatives and regional banks now offer low-interest transition loans to bridge this profitability gap.`,
        },
        {
          id: 'E',
          text: `Consumer demand continues to accelerate the shift. Global retail sales of certified organic produce surpassed $135 billion last year, driven by heightened awareness of biodiversity and food traceability. Agronomists note that combining traditional ecological crop rotation with modern precision moisture sensors allows regenerative farms to feed growing populations while actively rebuilding depleted landscapes.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'Heavy steel plowing helps preserve subterranean soil carbon by shielding it from air.', correctAnswer: 'No', explanation: 'Paragraph B states inverting soil with heavy plows exposes subterranean carbon to atmospheric oxidation.', targetParagraph: 'B' },
        { id: 29, type: 'yes-no-not-given', prompt: 'Cover cropping trials in Iowa significantly cut winter nitrate runoff into rivers.', correctAnswer: 'Yes', explanation: 'Paragraph B reports cover crops reduced winter nitrate runoff by up to 54 percent.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'Higher soil organic matter improves farmland capacity to store rainwater.', correctAnswer: 'Yes', explanation: 'Paragraph C states every 1% increase retains ~75,000 additional liters per acre.', targetParagraph: 'C' },
        { id: 31, type: 'yes-no-not-given', prompt: 'France subsidizes organic wine exports more heavily than organic grain exports.', correctAnswer: 'Not Given', explanation: 'Paragraph C mentions French grain yields in 2022 but says nothing about wine export subsidies.', targetParagraph: 'C' },
        { id: 32, type: 'yes-no-not-given', prompt: 'Farmers immediately receive certified organic price premiums on the first day of conversion.', correctAnswer: 'No', explanation: 'Paragraph D explains crops cannot yet be marketed under organic labels during the three-year conversion window.', targetParagraph: 'D' },
        { id: 33, type: 'yes-no-not-given', prompt: 'Some banks and cooperatives provide transition loans to help farms survive the conversion period.', correctAnswer: 'Yes', explanation: 'Paragraph D mentions low-interest transition loans to bridge the profitability gap.', targetParagraph: 'D' },
        { id: 34, type: 'yes-no-not-given', prompt: 'Modern precision moisture sensors can complement traditional ecological crop rotation.', correctAnswer: 'Yes', explanation: 'Paragraph E notes combining traditional rotation with modern precision moisture sensors.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Reduction in winter nitrate runoff observed in Iowa cover-crop trials: up to _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['54'], explanation: 'Paragraph B cites up to 54 percent.', targetParagraph: 'B' },
        { id: 36, type: 'fill-blank', prompt: 'Extra rainwater retained per acre for each 1% rise in soil organic matter: _______ liters', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['75,000', '75000'], explanation: 'Paragraph C states approximately 75,000 additional liters.', targetParagraph: 'C' },
        { id: 37, type: 'fill-blank', prompt: 'Yield advantage of organic grain plots during the 2022 French drought: _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['14'], explanation: 'Paragraph C reports an average of 14 percent higher yields.', targetParagraph: 'C' },
        { id: 38, type: 'fill-blank', prompt: 'Typical conversion period required before earning organic certification: _______ years', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['3', 'three'], explanation: 'Paragraph D states a three-year conversion window.', targetParagraph: 'D' },
        { id: 39, type: 'fill-blank', prompt: 'Global retail sales figure surpassed by certified organic produce last year: $ _______ billion', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['135'], explanation: 'Paragraph E states sales surpassed $135 billion.', targetParagraph: 'E' },
        { id: 40, type: 'fill-blank', prompt: 'Planting method that inserts seeds directly through protective residue: _______-till planting', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['no'], explanation: 'Paragraph B describes no-till planting.', targetParagraph: 'B' },
      ],
    },
    spCue: {
      topic: 'A Person Who Has Positively Influenced You',
      prompt: 'Describe an older relative, teacher, or mentor who influenced your choices.',
      bullets: ['Who this person is', 'How you know them', 'What qualities you admire most in them', 'Explain how their guidance impacted your life decisions'],
    },
  },
  {
    theme: 'Housing Tenancy, Data Security & Sustainable Architecture',
    socialTopic: 'Private Residential Tenancy Agreement Rights & Security Deposit Rules',
    workTopic: 'IT Acceptable Use, Password Protocols & Data Privacy Compliance',
    generalTopic: 'Designing Energy-Efficient Homes Using Passive Solar Architecture',
    letterScenario:
      'You witnessed an incident of excellent customer service by an airline employee during a delayed flight. Write a letter to the airline customer relations department.',
    letterStyle: 'Formal',
    letterBullets: [
      'provide details of your flight number, date, and travel route',
      'describe the helpful actions taken by the specific member of staff',
      'explain why their behavior made a significant positive impression on passengers',
    ],
    essayPrompt:
      'Some people believe that university students should focus only on subjects that will directly lead to a well-paid career, such as science, engineering, or finance. Others think they should be free to study any subject they find rewarding. Discuss both views and give your opinion.',
    sampleLetter: `Dear Customer Relations Team,

I am writing to formally commend the extraordinary professionalism and compassion displayed by one of your ground operations staff members, Ms. Rachel Adams, during a severe weather disruption on Thursday, September 4th.

I was traveling as a passenger on Flight NS-442 scheduled to depart from Northgate International Airport to Edinburgh at 14:15. Due to heavy coastal storms, our departure suffered an unexpected four-hour delay at the boarding gate, causing understandable anxiety among passengers with tight onward connections. Throughout the entire wait, Ms. Adams remained remarkably calm, courteous, and proactive. She personally arranged complimentary bottled water, juice boxes, and snacks for families with young children, helped elderly travelers rebook missed connecting trains, and delivered honest, reassuring updates over the public address system every thirty minutes.

Her attentiveness completely diffused tension in the departure lounge and turned a frustrating ordeal into a well-managed experience. I sincerely hope your management team recognizes Ms. Adams for representing your airline with such admirable dedication and grace.

Yours faithfully,
Fiona Campbell`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `Buildings account for nearly 38 percent of global energy-related carbon emissions, largely due to mechanical heating and air conditioning. Passive solar architecture addresses this challenge not through complex mechanical gadgets, but by harnessing local solar geometry, thermal mass, and airtight insulation so a residence naturally stays warm in winter and cool in summer.`,
        },
        {
          id: 'B',
          text: `The cornerstone of passive solar design is strategic site orientation. In the northern hemisphere, primary living rooms and triple-glazed windows are positioned along the south-facing facade to welcome low-angled winter sunlight deep into the interior. Precisely calculated roof overhangs shade those exact same windows from the high-angled summer sun, preventing seasonal overheating without a single watt of electricity.`,
        },
        {
          id: 'C',
          text: `Once sunlight enters the home, dense interior materials such as polished concrete floors, rammed earth walls, or ceramic tiles act as thermal mass. These surfaces absorb radiant solar heat throughout the afternoon and release it slowly into living spaces after sunset, dampening indoor temperature swings by as much as 9 degrees Celsius over a 24-hour cycle.`,
        },
        {
          id: 'D',
          text: `Modern Passive House (Passivhaus) certification, pioneered in Darmstadt, Germany in 1990, elevates these principles with continuous thermal-bridge-free insulation and mechanical heat-recovery ventilation. Fresh outdoor air is filtered and pre-warmed by outgoing stale air with up to 92 percent thermal efficiency, slashing annual space-heating demand by roughly 80 percent compared with conventional code-built dwellings.`,
        },
        {
          id: 'E',
          text: `While upfront construction costs for certified passive solar homes typically run 5 to 8 percent higher than standard builds, lifecycle audits show homeowners recoup the premium within seven to ten years through dramatically lower utility bills. Architects emphasize that passive principles can also be retrofitted onto older brick residences through external cladding, triple glazing, and airtight door seals.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'Passive solar architecture relies mainly on complex mechanical air-conditioning systems.', correctAnswer: 'No', explanation: 'Paragraph A states it harnesses solar geometry, thermal mass, and insulation rather than complex mechanical gadgets.', targetParagraph: 'A' },
        { id: 29, type: 'yes-no-not-given', prompt: 'Properly sized roof overhangs can block high summer sunlight while still admitting low winter sun.', correctAnswer: 'Yes', explanation: 'Paragraph B explains overhangs shade south windows from high summer sun while welcoming low winter sunlight.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'Dense interior materials like concrete floors help stabilize indoor temperatures overnight.', correctAnswer: 'Yes', explanation: 'Paragraph C states thermal mass absorbs afternoon heat and releases it slowly after sunset.', targetParagraph: 'C' },
        { id: 31, type: 'yes-no-not-given', prompt: 'German law requires every new commercial skyscraper to earn Passivhaus certification.', correctAnswer: 'Not Given', explanation: 'Paragraph D mentions Passivhaus was pioneered in Darmstadt in 1990, without mentioning skyscraper laws.', targetParagraph: 'D' },
        { id: 32, type: 'yes-no-not-given', prompt: 'Heat-recovery ventilation systems use outgoing stale air to warm incoming fresh air.', correctAnswer: 'Yes', explanation: 'Paragraph D confirms fresh air is pre-warmed by outgoing stale air at up to 92% efficiency.', targetParagraph: 'D' },
        { id: 33, type: 'yes-no-not-given', prompt: 'Older brick houses are completely impossible to upgrade with passive energy-saving features.', correctAnswer: 'No', explanation: 'Paragraph E notes passive principles can be retrofitted onto older brick residences.', targetParagraph: 'E' },
        { id: 34, type: 'yes-no-not-given', prompt: 'Homeowners usually recover the higher initial build cost of passive homes within a decade.', correctAnswer: 'Yes', explanation: 'Paragraph E says homeowners recoup the premium within seven to ten years.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Share of global energy-related carbon emissions attributed to buildings: nearly _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['38'], explanation: 'Paragraph A states nearly 38 percent.', targetParagraph: 'A' },
        { id: 36, type: 'fill-blank', prompt: 'Reduction in 24-hour indoor temperature swings achieved by thermal mass: up to _______ degrees Celsius', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['9', 'nine'], explanation: 'Paragraph C cites up to 9 degrees Celsius.', targetParagraph: 'C' },
        { id: 37, type: 'fill-blank', prompt: 'Year Passivhaus certification was pioneered in Darmstadt: _______', instruction: 'Write ONE NUMBER / YEAR ONLY.', correctAnswer: ['1990'], explanation: 'Paragraph D specifies 1990.', targetParagraph: 'D' },
        { id: 38, type: 'fill-blank', prompt: 'Peak thermal efficiency of heat-recovery ventilation units: _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['92'], explanation: 'Paragraph D reports up to 92 percent thermal efficiency.', targetParagraph: 'D' },
        { id: 39, type: 'fill-blank', prompt: 'Approximate cut in annual space-heating demand in Passivhaus homes: _______ percent', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['80'], explanation: 'Paragraph D cites roughly 80 percent reduction.', targetParagraph: 'D' },
        { id: 40, type: 'fill-blank', prompt: 'Architectural feature positioned to shade windows from summer sun: roof _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['overhangs'], explanation: 'Paragraph B mentions precisely calculated roof overhangs.', targetParagraph: 'B' },
      ],
    },
    spCue: {
      topic: 'A Book or Article That Changed Your Perspective',
      prompt: 'Describe a memorable book or article that made a strong impression on you.',
      bullets: ['What the title was and who wrote it', 'What central ideas it discussed', 'How you discovered it', 'Explain why it changed your perspective on a topic'],
    },
  },
  {
    theme: 'Community Recycling, Staff Benefits & History of the Postage Stamp',
    socialTopic: 'Municipal Green Waste, Electronic Recycling & Bulky Item Collection',
    workTopic: 'Employee Health Insurance, Pension Contributions & Childcare Vouchers',
    generalTopic: 'Penny Black and the Democratization of Global Postal Communications',
    letterScenario:
      'You are organizing a charity sports event in your neighborhood and need to ask a local business owner for sponsorship or raffle prizes. Write a letter to the business owner.',
    letterStyle: 'Semi-Formal',
    letterBullets: [
      'introduce the charitable cause and describe the planned event',
      'explain how their donation or sponsorship would help the community',
      'describe the public recognition or advertising their business will receive',
    ],
    essayPrompt:
      'In many modern cities, green spaces and public parks are being replaced by new residential and commercial buildings. What problems does this cause, and what solutions can you suggest?',
    sampleLetter: `Dear Mr. Patel,

I hope business has been thriving at Oakwood Bakery this autumn. I am writing on behalf of the Oakwood Community Association to invite your business to partner with us for our upcoming Annual Charity Fun Run, taking place at Meadow Park on Saturday, November 15th.

This year, every penny raised through runner entry fees and our post-race raffle will be donated directly to the Northwood Children's Hospice to purchase specialized pediatric monitoring equipment. We expect more than 350 local runners, families, and volunteers to participate in the 5-kilometer community race.

We would be genuinely grateful if you could consider supporting the cause either by donating fresh pastries for our finish-line refreshment tent or by contributing a bakery gift hamper as a featured raffle prize. Your generosity would help us reduce event overheads so maximum funds go straight to local families in need. In appreciation, Oakwood Bakery's logo will be prominently printed on our start-line banners, runner certificates, and promoted across our neighborhood social media channels.

I will gladly stop by next Tuesday afternoon to answer any questions you may have.

Warm regards,
Arthur Pendelton`,
    section3: {
      paragraphs: [
        {
          id: 'A',
          text: `Before 1840, sending a private letter across Britain was a bewildering and expensive luxury. Postage charges were calculated according to both the distance traveled and the exact number of folded paper sheets, and—crucially—the fee was collected from the recipient upon delivery. Because working-class families often refused letters they could not afford, postal couriers wasted enormous time returning unpaid correspondence.`,
        },
        {
          id: 'B',
          text: `In 1837, schoolmaster and social reformer Rowland Hill published an influential pamphlet proposing a radical overhaul: a uniform low rate of one penny for any letter weighing under half an ounce anywhere in the kingdom, prepaid by the sender using a tiny adhesive label. Despite skeptical opposition from traditional treasury officials, Parliament enacted Hill's Uniform Penny Post in January 1840.`,
        },
        {
          id: 'C',
          text: `On May 6, 1840, the world's first adhesive postage stamp entered circulation—the iconic "Penny Black," bearing an engraved side profile of a young Queen Victoria. Printed in imperforate sheets that clerks cut apart with scissors, over 68 million Penny Blacks were produced during its single year of issue before red ink was adopted in 1841 so black cancellation marks would show up clearly.`,
        },
        {
          id: 'D',
          text: `The social and commercial consequences were immediate and breathtaking. Annual letter volume across Britain more than doubled from 76 million in 1839 to 169 million within twelve months, and surpassed 347 million by 1850. Affordable literacy-fueled correspondence knitted together families separated by industrial urbanization and allowed small merchants to place nationwide orders reliably for the first time.`,
        },
        {
          id: 'E',
          text: `Prepaid adhesive postage rapidly conquered the globe. Switzerland and Brazil issued their own stamps in 1843, followed by the United States in 1847, culminating in the foundation of the Universal Postal Union in 1874 to harmonize cross-border mail tariffs. Although digital messaging now dominates instant communication, the Penny Black remains celebrated as the catalyst that made everyday long-distance communication accessible to ordinary citizens.`,
        },
      ],
      questions: [
        { id: 28, type: 'yes-no-not-given', prompt: 'Before 1840, British letter senders normally paid the postage fee before mailing their letter.', correctAnswer: 'No', explanation: 'Paragraph A states the fee was collected from the recipient upon delivery.', targetParagraph: 'A' },
        { id: 29, type: 'yes-no-not-given', prompt: 'Rowland Hill proposed charging a uniform penny fee regardless of distance within the kingdom.', correctAnswer: 'Yes', explanation: 'Paragraph B states Hill proposed a uniform rate of one penny anywhere in the kingdom.', targetParagraph: 'B' },
        { id: 30, type: 'yes-no-not-given', prompt: 'Early Penny Black stamps had pre-punched perforations so they could be torn apart easily by hand.', correctAnswer: 'No', explanation: 'Paragraph C specifies they were printed in imperforate sheets that clerks cut apart with scissors.', targetParagraph: 'C' },
        { id: 31, type: 'yes-no-not-given', prompt: 'The switch to red ink in 1841 made black cancellation postmarks easier to inspect.', correctAnswer: 'Yes', explanation: 'Paragraph C states red ink was adopted in 1841 so black cancellation marks would show up clearly.', targetParagraph: 'C' },
        { id: 32, type: 'yes-no-not-given', prompt: 'Rowland Hill earned a personal royalty from every Penny Black stamp printed.', correctAnswer: 'Not Given', explanation: 'The passage discusses Hill’s reform pamphlet and Parliament’s approval but does not mention personal royalties.', targetParagraph: 'B' },
        { id: 33, type: 'yes-no-not-given', prompt: 'British letter volume more than doubled during the first year following the reform.', correctAnswer: 'Yes', explanation: 'Paragraph D states volume more than doubled from 76 million in 1839 to 169 million within twelve months.', targetParagraph: 'D' },
        { id: 34, type: 'yes-no-not-given', prompt: 'The Universal Postal Union was established in 1874 to coordinate international mail rates.', correctAnswer: 'Yes', explanation: 'Paragraph E confirms the Universal Postal Union was founded in 1874 to harmonize cross-border tariffs.', targetParagraph: 'E' },
        { id: 35, type: 'fill-blank', prompt: 'Year Rowland Hill published his postal reform pamphlet: _______', instruction: 'Write ONE NUMBER / YEAR ONLY.', correctAnswer: ['1837'], explanation: 'Paragraph B states Hill published his pamphlet in 1837.', targetParagraph: 'B' },
        { id: 36, type: 'fill-blank', prompt: 'Total number of Penny Black stamps produced in its year of issue: over _______ million', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['68'], explanation: 'Paragraph C cites over 68 million Penny Blacks.', targetParagraph: 'C' },
        { id: 37, type: 'fill-blank', prompt: 'Annual British letter volume reached by 1850: over _______ million', instruction: 'Write ONE NUMBER ONLY.', correctAnswer: ['347'], explanation: 'Paragraph D states volume surpassed 347 million by 1850.', targetParagraph: 'D' },
        { id: 38, type: 'fill-blank', prompt: 'Year the United States issued its own adhesive postage stamps: _______', instruction: 'Write ONE NUMBER / YEAR ONLY.', correctAnswer: ['1847'], explanation: 'Paragraph E notes the United States followed in 1847.', targetParagraph: 'E' },
        { id: 39, type: 'fill-blank', prompt: 'Maximum letter weight covered by Hill’s one-penny rate: under half an _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['ounce'], explanation: 'Paragraph B specifies under half an ounce.', targetParagraph: 'B' },
        { id: 40, type: 'fill-blank', prompt: 'Tool postal clerks used to separate imperforate Penny Black sheets: _______', instruction: 'Write ONE WORD ONLY.', correctAnswer: ['scissors'], explanation: 'Paragraph C states clerks cut sheets apart with scissors.', targetParagraph: 'C' },
      ],
    },
    spCue: {
      topic: 'A Community Event You Attended',
      prompt: 'Describe a festival, fair, or charity event in your neighborhood that you enjoyed.',
      bullets: ['What the event was', 'Where and when it took place', 'What activities or performances occurred', 'Explain why it was enjoyable or important for the community'],
    },
  },
];

/**
 * Generate all 500 General Training test specifications (Sets 501 to 1000)
 */
export function generate500GTSpecs(): GTSetSpec[] {
  const specs: GTSetSpec[] = [];
  const difficulties: ExamDifficulty[] = ['Standard', 'Challenging', 'Challenging GT'];
  const callerPool = [
    'Julian Sterling',
    'Sarah Jenkins',
    'Arthur Pendelton',
    'Clara Vance',
    'David Chen',
    'Hannah Gallagher',
    'Owen Pritchard',
    'Maya Patel',
    'Liam O’Connor',
    'Chloe Lindqvist',
  ];
  const agentPool = ['Rachel', 'Alistair', 'Emma', 'Mark', 'Sophie', 'Daniel', 'Grace', 'Oliver'];
  const guidePool = ['Dr. Stewart', 'Ms. Bennett', 'Mr. Donovan', 'Dr. Kapoor', 'Ms. Whitaker'];

  for (let i = 0; i < GT_SET_COUNT; i++) {
    const domain = GT_DOMAINS[i % GT_DOMAINS.length];
    const diff = difficulties[i % difficulties.length];
    const testNum = i + 1;
    const prefix3 = (100 + ((i * 7) % 900)).toString().padStart(3, '0');
    const suffix3 = (440 + ((i * 3) % 500)).toString().padStart(3, '0');
    const suffix2 = (12 + ((i * 11) % 87)).toString().padStart(2, '0');

    specs.push({
      title: `${domain.theme} (GT Test ${testNum})`,
      difficulty: diff,
      topics: [domain.theme, domain.socialTopic, domain.workTopic, domain.generalTopic],
      listeningTopic: `Daily Transactions & Workplace Orientation (${domain.theme})`,
      readingTopic: `Section 1: Social Survival • Section 2: Workplace Survival • Section 3: ${domain.generalTopic}`,
      writingTopic: `Task 1: Letter (${domain.letterStyle}) • Task 2: Discursive Essay`,
      speakingTopic: `Everyday Routines, Career Development & ${domain.theme}`,
      // Listening
      l1Title: `Customer Services & Booking: ${domain.socialTopic.split('&')[0].trim()}`,
      l1Context: 'A member of the public inquiring about services, pricing, and timetable bookings.',
      l1Caller: callerPool[i % callerPool.length],
      l1Agent: agentPool[i % agentPool.length],
      l1Phone: `079${prefix3} ${suffix3}${suffix2}`,
      l1Fee: (45 + (i % 12) * 5).toString(),
      l2Title: `Orientation Guide: ${domain.socialTopic.split('&')[1]?.trim() || domain.socialTopic}`,
      l2Context: 'Facility manager presenting opening hours, membership tiers, and visitor regulations.',
      l2Guide: guidePool[i % guidePool.length],
      l3Title: `Workplace Training Discussion: ${domain.workTopic}`,
      l3Context: 'Two colleagues discussing implementation of safety rules and employee feedback.',
      l4Title: `General Interest Talk: ${domain.generalTopic}`,
      l4Context: 'Public library lecture exploring historical milestones and modern developments.',
      // Reading
      r1Title: domain.socialTopic,
      r1Subtitle: 'Section 1: Social Survival — Everyday Information Notices & Essential Services',
      r1Notice1Title: domain.socialTopic.split('&')[0].trim(),
      r1Notice2Title: domain.socialTopic.split('&')[1]?.trim() || 'General Guidelines & Safety Rules',
      r2Title: domain.workTopic,
      r2Subtitle: 'Section 2: Workplace Survival — Company Policies, Employee Rights & Welfare',
      r2PolicyTitle: domain.workTopic,
      r3Title: domain.generalTopic,
      r3Subtitle: 'Section 3: General Reading — Comprehensive Cultural & Environmental Analysis',
      r3Paragraphs: domain.section3.paragraphs,
      r3Questions: domain.section3.questions,
      // Writing
      letterScenario: domain.letterScenario,
      letterStyle: domain.letterStyle,
      letterBullets: domain.letterBullets,
      w2Prompt: domain.essayPrompt,
      sampleLetter: domain.sampleLetter,
      // Speaking
      sp1Topic: 'Daily Routine, Neighborhood & Leisure Activities',
      sp2CueCard: domain.spCue,
      sp3Topic: 'Community Values, Modern Workplaces & Societal Development',
    });
  }

  return specs;
}

export const ALL_GT_SET_SPECS = generate500GTSpecs();

// Memoized summary list for instant O(1) catalog lookups across 500 GT sets
let cachedGTSummaries: ExamSetSummary[] | null = null;

// Bounded cache for materialized GT exam sets (501 to 1000) to keep memory footprint low
const MAX_CACHED_GT_SETS = 30;
const gtExamSetCache = new Map<number, IELTSExamSet>();

/**
 * Returns summary catalog of all 500 General Training practice test sets (id: 501 to 1000)
 */
export function getAllGeneralTrainingSummaries(): ExamSetSummary[] {
  if (cachedGTSummaries) return cachedGTSummaries;
  cachedGTSummaries = ALL_GT_SET_SPECS.map((spec, index) => {
    const gtNumber = index + 1; // 1 to 500
    const id = GT_ID_OFFSET + gtNumber; // 501 to 1000
    const volNum = Math.floor(index / 4) + 1;
    const testInVol = (index % 4) + 1;
    const padGt = padTestNumber(gtNumber);

    return {
      id,
      track: 'General Training',
      gtNumber,
      title: `General Training Test ${padGt}: ${spec.title}`,
      code: `GT-SET-${padGt}`,
      volume: `Practice Vol ${volNum} • Test ${testInVol}`,
      difficulty: spec.difficulty,
      focusTopics: spec.topics,
      listeningTopic: spec.listeningTopic,
      readingTopic: spec.readingTopic,
      writingTopic: spec.writingTopic,
      speakingTopic: spec.speakingTopic,
    };
  });
  return cachedGTSummaries;
}

/**
 * Returns summary for a single General Training test set (501 to 1000)
 */
export function getGeneralTrainingSummary(id: number): ExamSetSummary {
  const safeId = Math.max(GT_MIN_ID, Math.min(GT_MAX_ID, Math.round(Number(id) || GT_MIN_ID)));
  const all = getAllGeneralTrainingSummaries();
  return all[safeId - GT_MIN_ID] || all[0];
}

/**
 * Materializes and returns the complete IELTSExamSet for a General Training test (501 to 1000)
 */
export function getGeneralTrainingExamSet(id: number): IELTSExamSet {
  const safeId = Math.max(GT_MIN_ID, Math.min(GT_MAX_ID, Math.round(Number(id) || GT_MIN_ID)));
  if (gtExamSetCache.has(safeId)) {
    return gtExamSetCache.get(safeId)!;
  }

  const summary = getGeneralTrainingSummary(safeId);
  const specIndex = safeId - GT_MIN_ID;
  const spec = ALL_GT_SET_SPECS[specIndex];
  const [phonePrefix, phoneSuffix] = spec.l1Phone.split(' ');

  // 4 Listening Sections (40 questions total)
  const listeningSections: ListeningSection[] = [
    // Section 1: 10 questions (Everyday social transaction)
    {
      id: 1,
      title: `Section 1: ${spec.l1Title}`,
      context: spec.l1Context,
      audioDurationSeconds: 180,
      speakerAccents: ['British (Southern)', 'Australian'],
      audioTranscript: `Agent (${spec.l1Agent}): Good morning, ${spec.r1Notice1Title} helpdesk, ${spec.l1Agent} speaking. How can I help you today?
Caller (${spec.l1Caller}): Hello! I saw your notice regarding new memberships and I would like to register.
Agent: Wonderful! Let me take down your details. May I have your full name, please?
Caller: Yes, it is ${spec.l1Caller}.
Agent: Perfect. And what is your contact phone number?
Caller: It's ${spec.l1Phone}.
Agent: Got it. Which package were you interested in?
Caller: The standard monthly pass that includes weekend access.
Agent: Excellent. That comes to £${spec.l1Fee} per month. If you sign up before Friday the 15th, the induction session is completely free.
Caller: That sounds ideal. Where should I go for the induction?
Agent: It will be in Meeting Room 2A on the ground floor. Remember to bring comfortable clothing and photo identification.
Caller: Can I pay by card online?
Agent: Yes, you can complete the payment via our secure portal. We will email your confirmation within ten minutes.`,
      questions: [
        {
          id: 1,
          type: 'fill-blank',
          prompt: 'Caller full name: _______',
          instruction: 'Write ONE OR TWO WORDS for each answer.',
          correctAnswer: [spec.l1Caller, spec.l1Caller.split(' ')[0]],
          explanation: `The caller gives their name as ${spec.l1Caller}.`,
        },
        {
          id: 2,
          type: 'fill-blank',
          prompt: `Contact phone number: ${phonePrefix} _______`,
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: [phoneSuffix, spec.l1Phone, spec.l1Phone.replace(/\s+/g, '')],
          explanation: `The remaining digits of the phone number are ${phoneSuffix} (full number: ${spec.l1Phone}).`,
        },
        {
          id: 3,
          type: 'fill-blank',
          prompt: 'Monthly membership fee: £ _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: [spec.l1Fee],
          explanation: `The agent quotes £${spec.l1Fee} per month.`,
        },
        {
          id: 4,
          type: 'fill-blank',
          prompt: 'Induction session room: Room _______ (Ground floor)',
          instruction: 'Write ONE WORD AND/OR NUMBER.',
          correctAnswer: ['2A', '2-A'],
          explanation: 'The agent indicates Meeting Room 2A.',
        },
        {
          id: 5,
          type: 'fill-blank',
          prompt: 'Essential document to bring: photo _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['identification', 'ID'],
          explanation: 'Callers must bring photo identification.',
        },
        {
          id: 6,
          type: 'fill-blank',
          prompt: 'Induction fee is free if booked before Friday the _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['15', '15th'],
          explanation: 'Offer valid before Friday the 15th.',
        },
        {
          id: 7,
          type: 'multiple-choice',
          prompt: 'How will the caller make the monthly subscription payment?',
          options: [
            { id: 'A', text: 'Online payment portal via card' },
            { id: 'B', text: 'Cash at the front reception desk' },
            { id: 'C', text: 'Direct bank debit transfer in person' },
          ],
          correctAnswer: 'A',
          explanation: 'The caller confirms paying via the secure card portal.',
        },
        {
          id: 8,
          type: 'multiple-choice',
          prompt: 'What clothing is recommended for the induction session?',
          options: [
            { id: 'A', text: 'Formal business attire' },
            { id: 'B', text: 'Comfortable clothing' },
            { id: 'C', text: 'Waterproof protective gear' },
          ],
          correctAnswer: 'B',
          explanation: 'The agent reminds the caller to wear comfortable clothing.',
        },
        {
          id: 9,
          type: 'multiple-choice',
          prompt: 'When will the written email confirmation arrive?',
          options: [
            { id: 'A', text: 'Within ten minutes' },
            { id: 'B', text: 'By 5:00 PM tomorrow' },
            { id: 'C', text: 'After three business days' },
          ],
          correctAnswer: 'A',
          explanation: 'The agent says the confirmation email will be sent within ten minutes.',
        },
        {
          id: 10,
          type: 'fill-blank',
          prompt: 'Staff member who assisted the caller: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: [spec.l1Agent],
          explanation: `The agent introduces herself as ${spec.l1Agent}.`,
        },
      ],
    },
    // Section 2: 10 questions (Informational Monologue)
    {
      id: 2,
      title: `Section 2: ${spec.l2Title}`,
      context: spec.l2Context,
      audioDurationSeconds: 210,
      speakerAccents: ['British (Standard)'],
      audioTranscript: `Good morning everyone, welcome to our community orientation. My name is Simon, and I am the senior coordinator here at the center.
Our complex spans three floors. On the ground level, you will find our customer service desk, open from 08:00 until 20:00 every weekday.
To the west of the reception lies our newly refurbished sports hall, fitted with sprung maple flooring. All users must change into non-marking trainers before entering.
On the first floor, we have our quiet study zone and computer lab, offering 24 workstations with free high-speed broadband. Printing is available at 10 pence per black-and-white page.
Finally, the rooftop terrace hosts our community cafe, which sources 80 percent of its produce from local cooperative farms. Please note that parking is strictly restricted to designated bays with permits displayed on vehicle dashboards.`,
      questions: [
        {
          id: 11,
          type: 'fill-blank',
          prompt: 'Ground floor service desk closing time: _______ (weekdays)',
          instruction: 'Write ONE TIME / NUMBER.',
          correctAnswer: ['20:00', '8:00 PM', '8 PM'],
          explanation: 'Desk is open from 08:00 until 20:00.',
        },
        {
          id: 12,
          type: 'fill-blank',
          prompt: 'Sports hall flooring material: sprung _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['maple'],
          explanation: 'Fitted with sprung maple flooring.',
        },
        {
          id: 13,
          type: 'fill-blank',
          prompt: 'Footwear rule in sports hall: must wear _______ trainers',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['non-marking'],
          explanation: 'Must change into non-marking trainers.',
        },
        {
          id: 14,
          type: 'fill-blank',
          prompt: 'Cost of black-and-white printing: _______ pence per page',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['10'],
          explanation: 'Printing costs 10 pence per page.',
        },
        {
          id: 15,
          type: 'fill-blank',
          prompt: 'Café local produce share: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['80'],
          explanation: 'Sources 80 percent of produce locally.',
        },
        {
          id: 16,
          type: 'multiple-choice',
          prompt: 'Where is the quiet study zone located?',
          options: [
            { id: 'A', text: 'Ground floor west wing' },
            { id: 'B', text: 'First floor' },
            { id: 'C', text: 'Rooftop terrace' },
          ],
          correctAnswer: 'B',
          explanation: 'The coordinator states the quiet study zone is on the first floor.',
        },
        {
          id: 17,
          type: 'multiple-choice',
          prompt: 'How many workstations are available in the computer lab?',
          options: [
            { id: 'A', text: '12 workstations' },
            { id: 'B', text: '24 workstations' },
            { id: 'C', text: '50 workstations' },
          ],
          correctAnswer: 'B',
          explanation: 'The lab offers 24 workstations.',
        },
        {
          id: 18,
          type: 'multiple-choice',
          prompt: 'What requirement must motorists observe when parking?',
          options: [
            { id: 'A', text: 'Display parking permits on vehicle dashboards' },
            { id: 'B', text: 'Pay a cash deposit at the entrance gate' },
            { id: 'C', text: 'Leave vehicles for no more than 60 minutes' },
          ],
          correctAnswer: 'A',
          explanation: 'Permits must be displayed on vehicle dashboards.',
        },
        {
          id: 19,
          type: 'multiple-choice',
          prompt: 'What special feature is situated on the rooftop?',
          options: [
            { id: 'A', text: 'A community cafe' },
            { id: 'B', text: 'An outdoor swimming pool' },
            { id: 'C', text: 'A children’s adventure playground' },
          ],
          correctAnswer: 'A',
          explanation: 'The rooftop terrace hosts the community cafe.',
        },
        {
          id: 20,
          type: 'fill-blank',
          prompt: 'Name of the senior orientation coordinator: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Simon'],
          explanation: 'The speaker introduces himself as Simon.',
        },
      ],
    },
    // Section 3: 10 questions (Workplace Training / Apprenticeship Discussion)
    {
      id: 3,
      title: `Section 3: ${spec.l3Title}`,
      context: spec.l3Context,
      audioDurationSeconds: 240,
      speakerAccents: ['Australian', 'British'],
      audioTranscript: `Mentor (Helen): Welcome to your weekly supervision review, Liam. Today we need to discuss our workplace policy regarding ${spec.r2PolicyTitle}.
Liam: Thanks Helen. I have reviewed the draft handbook and summarized the three main safety priorities.
Helen: Good. What did you note about workstation ergonomics?
Liam: Employees spending more than 4 hours continuously on screen monitors are entitled to an ergonomic assessment and adjustable monitor stands.
Helen: Exactly. And what is our protocol for reporting near-miss incidents?
Liam: All incidents must be logged within 24 hours on the internal safety portal. Dr. Chen reviews submissions every Thursday.
Helen: Correct. Now, regarding annual leave booking, remember that requests for more than 10 consecutive working days require 4 weeks prior notice to team managers.
Liam: Understood. I will update our onboarding checklist accordingly.`,
      questions: [
        {
          id: 21,
          type: 'fill-blank',
          prompt: 'Threshold for ergonomic workstation review: more than _______ hours on monitors',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['4'],
          explanation: 'Applies to employees spending more than 4 hours on monitors.',
        },
        {
          id: 22,
          type: 'fill-blank',
          prompt: 'Equipment provided to staff: adjustable _______ stands',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['monitor'],
          explanation: 'Staff receive adjustable monitor stands.',
        },
        {
          id: 23,
          type: 'fill-blank',
          prompt: 'Incident report submission window: within _______ hours',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['24'],
          explanation: 'Incidents must be logged within 24 hours.',
        },
        {
          id: 24,
          type: 'fill-blank',
          prompt: 'Day Dr. Chen reviews safety reports: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Thursday'],
          explanation: 'Reviews occur every Thursday.',
        },
        {
          id: 25,
          type: 'fill-blank',
          prompt: 'Notice required for leave over 10 days: _______ weeks',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['4'],
          explanation: 'Requires 4 weeks prior notice.',
        },
        {
          id: 26,
          type: 'multiple-choice',
          prompt: 'Where must near-miss incidents be logged?',
          options: [
            { id: 'A', text: 'On the internal safety portal' },
            { id: 'B', text: 'In a paper ledger in the staff room' },
            { id: 'C', text: 'Via direct phone call to human resources' },
          ],
          correctAnswer: 'A',
          explanation: 'Incidents must be logged on the internal safety portal.',
        },
        {
          id: 27,
          type: 'multiple-choice',
          prompt: 'Who conducts the weekly supervision meeting with Liam?',
          options: [
            { id: 'A', text: 'Helen (Mentor)' },
            { id: 'B', text: 'Dr. Chen' },
            { id: 'C', text: 'The Operations Director' },
          ],
          correctAnswer: 'A',
          explanation: 'Helen is the mentor conducting the session.',
        },
        {
          id: 28,
          type: 'multiple-choice',
          prompt: 'What document will Liam update following this review?',
          options: [
            { id: 'A', text: 'The new staff onboarding checklist' },
            { id: 'B', text: 'The annual financial audit' },
            { id: 'C', text: 'The fire drill emergency roster' },
          ],
          correctAnswer: 'A',
          explanation: 'Liam states he will update the onboarding checklist.',
        },
        {
          id: 29,
          type: 'fill-blank',
          prompt: 'Leave exceeding _______ consecutive days needs manager sign-off',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['10'],
          explanation: 'Refers to leave exceeding 10 consecutive working days.',
        },
        {
          id: 30,
          type: 'fill-blank',
          prompt: 'Male apprentice researcher name: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Liam'],
          explanation: 'The supervisor addresses Liam.',
        },
      ],
    },
    // Section 4: 10 questions (General Lecture / Educational Monologue)
    {
      id: 4,
      title: `Section 4: ${spec.l4Title}`,
      context: spec.l4Context,
      audioDurationSeconds: 270,
      speakerAccents: ['North American'],
      audioTranscript: `Good evening. In tonight's public lecture, we explore the historical and environmental impact of ${spec.r3Title}.
When historians examine this development, they note that early initiatives emerged during the late nineteenth century.
First, early adopters faced significant skepticism from municipal planners, who believed road infrastructure should prioritize heavy freight.
Second, when dedicated infrastructure was separated from vehicular traffic, accident rates plummeted by 42 percent within three years.
Third, economic analysis reveals that for every £1 invested in municipal pedestrian and cycling corridors, the public healthcare system saves approximately £4.80 in long-term chronic illness treatment.
Cities like Copenhagen and Montreal have demonstrated that comprehensive green corridors not only reduce carbon emissions by 18 percent, but also foster stronger community social cohesion.`,
      questions: [
        {
          id: 31,
          type: 'fill-blank',
          prompt: 'Era when early initiatives emerged: late _______ century',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['nineteenth', '19th'],
          explanation: 'The speaker notes late nineteenth century.',
        },
        {
          id: 32,
          type: 'fill-blank',
          prompt: 'Decline in accident rates following separated infrastructure: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['42'],
          explanation: 'Accident rates plummeted by 42 percent.',
        },
        {
          id: 33,
          type: 'fill-blank',
          prompt: 'Healthcare savings per £1 invested: £ _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['4.80', '4.8'],
          explanation: 'Saves approximately £4.80 in long-term care.',
        },
        {
          id: 34,
          type: 'fill-blank',
          prompt: 'Reduction in carbon emissions achieved: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['18'],
          explanation: 'Carbon emissions dropped by 18 percent.',
        },
        {
          id: 35,
          type: 'fill-blank',
          prompt: 'Initial municipal planners prioritized road access for: heavy _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['freight'],
          explanation: 'Planners prioritized heavy freight.',
        },
        {
          id: 36,
          type: 'fill-blank',
          prompt: 'Secondary societal benefit highlighted: enhanced social _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['cohesion'],
          explanation: 'Fosters stronger community social cohesion.',
        },
        {
          id: 37,
          type: 'multiple-choice',
          prompt: 'Which two global cities were highlighted as successful examples?',
          options: [
            { id: 'A', text: 'Copenhagen and Montreal' },
            { id: 'B', text: 'London and Paris' },
            { id: 'C', text: 'Tokyo and Singapore' },
          ],
          correctAnswer: 'A',
          explanation: 'The lecturer mentions Copenhagen and Montreal.',
        },
        {
          id: 38,
          type: 'multiple-choice',
          prompt: 'How quickly did the 42% drop in accident rates occur?',
          options: [
            { id: 'A', text: 'Within three years' },
            { id: 'B', text: 'Over two decades' },
            { id: 'C', text: 'Within six months' },
          ],
          correctAnswer: 'A',
          explanation: 'Recorded within three years of implementation.',
        },
        {
          id: 39,
          type: 'multiple-choice',
          prompt: 'What was the primary argument made by early municipal planners?',
          options: [
            { id: 'A', text: 'Road infrastructure must prioritize industrial freight transport' },
            { id: 'B', text: 'Bicycles caused too much noise pollution' },
            { id: 'C', text: 'Pedestrian paths were too expensive to pave' },
          ],
          correctAnswer: 'A',
          explanation: 'Planners believed roads should prioritize heavy freight.',
        },
        {
          id: 40,
          type: 'fill-blank',
          prompt: 'Corridors directly alleviate long-term _______ illness',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['chronic'],
          explanation: 'Saves funds in chronic illness treatment.',
        },
      ],
    },
  ];

  // 3 Reading Passages (General Training Format: Section 1 Social, Section 2 Workplace, Section 3 General)
  const r1Paragraphs = [
    {
      id: 'A',
      text: `NOTICE 1: ${spec.r1Notice1Title}.
Our municipal community facility provides inclusive recreational and educational services for all residents. Annual memberships can be purchased online or at the reception desk. Adult memberships cost £65 per year, while concessions for full-time students and senior citizens over 60 are priced at £42. Members enjoy priority booking for weekend workshops and a 15 percent discount at the community cafe.`,
    },
    {
      id: 'B',
      text: `Booking Guidelines and Refund Policies:
All class registrations must be completed at least 48 hours prior to the scheduled start time. If a participant cancels their reservation more than 24 hours before a class, a full refund will be credited to their account. Cancellations within 24 hours are non-refundable unless supported by a verified medical certificate. Please note that lockers require a refundable £1 coin.`,
    },
    {
      id: 'C',
      text: `NOTICE 2: ${spec.r1Notice2Title}.
For the safety and hygiene of all patrons, appropriate sports footwear must be worn in all fitness studios and athletic halls. Outdoor shoes with muddy soles are strictly forbidden beyond the turnstiles. Personal belongings, including bags and jackets, must be secured in the designated changing-room lockers and are not permitted on the gym floor.`,
    },
    {
      id: 'D',
      text: `Operating Hours and Emergency Contacts:
The main building is open Monday to Friday from 06:30 to 22:00, and on weekends from 08:00 to 19:00. On statutory bank holidays, operating hours are adjusted to 09:00 to 17:00. In case of lost property or emergency inquiries, please visit the duty manager's office or call our 24-hour telephone helpline at 0800 452 990.`,
    },
  ];

  const r2Paragraphs = [
    {
      id: 'A',
      text: `EMPLOYEE POLICY: ${spec.r2PolicyTitle}.
Our organization is committed to maintaining a secure, productive, and healthy working environment for all team members. Staff members who work remotely or telecommute must ensure their designated home workstation complies with national display screen equipment (DSE) regulations. The company provides a one-time ergonomic stipend of £250 to subsidize the purchase of an approved orthopedic chair or external monitor.`,
    },
    {
      id: 'B',
      text: `Working Hours, Breaks, and Wellness:
Full-time personnel are contracted for 37.5 hours per week, with core operational hours between 10:00 and 16:00. To prevent eye strain and repetitive strain injury, employees are instructed to take a 5-minute break from screen work every 60 minutes. Team leaders must ensure that overtime does not exceed 8 hours in any rolling seven-day period without written authorization from the Human Resources Director.`,
    },
    {
      id: 'C',
      text: `Sickness Absence and Notification:
If an employee is unable to attend work due to illness, they must notify their line supervisor by telephone or email before 09:00 on the first day of absence. A doctor’s medical certificate (Fit Note) is legally required if the absence extends beyond seven consecutive calendar days. Self-certification forms are acceptable for short absences of seven days or fewer.`,
    },
    {
      id: 'D',
      text: `Professional Development and Mentorship:
Every employee is entitled to five paid development days per calendar year to attend conferences, technical certification courses, or industry workshops. Tuition fees for approved professional qualifications will be reimbursed up to a ceiling of £1,200 annually, provided the course is completed with a passing grade.`,
    },
  ];

  const readingPassages: ReadingPassage[] = [
    // Passage 1: Section 1 Social Survival (14 Questions: T/F/NG and Blanks)
    {
      id: 1,
      title: spec.r1Title,
      subtitle: spec.r1Subtitle,
      wordCount: countPassageWords(r1Paragraphs),
      paragraphs: r1Paragraphs,
      questions: [
        {
          id: 1,
          type: 'true-false-not-given',
          prompt: 'Full-time students are eligible for a discounted concession membership of £42.',
          correctAnswer: 'True',
          explanation: 'Paragraph A states concessions for full-time students and senior citizens are £42.',
          targetParagraph: 'A',
        },
        {
          id: 2,
          type: 'true-false-not-given',
          prompt: 'Community cafe discounts for members apply only to hot beverages.',
          correctAnswer: 'Not Given',
          explanation: 'Paragraph A mentions a 15% discount at the cafe but does not specify beverage restrictions.',
          targetParagraph: 'A',
        },
        {
          id: 3,
          type: 'true-false-not-given',
          prompt: 'Cancellations made 12 hours before a class are eligible for a full cash refund without conditions.',
          correctAnswer: 'False',
          explanation: 'Paragraph B states cancellations within 24 hours are non-refundable unless a medical certificate is provided.',
          targetParagraph: 'B',
        },
        {
          id: 4,
          type: 'true-false-not-given',
          prompt: 'Lockers require a £1 coin which is returned when the key is replaced.',
          correctAnswer: 'True',
          explanation: 'Paragraph B confirms lockers require a refundable £1 coin.',
          targetParagraph: 'B',
        },
        {
          id: 5,
          type: 'true-false-not-given',
          prompt: 'Patrons are permitted to carry sports bags directly onto the gym floor.',
          correctAnswer: 'False',
          explanation: 'Paragraph C states bags and personal belongings must be locked and are not permitted on the gym floor.',
          targetParagraph: 'C',
        },
        {
          id: 6,
          type: 'true-false-not-given',
          prompt: 'On public bank holidays, the facility remains open until 22:00.',
          correctAnswer: 'False',
          explanation: 'Paragraph D clarifies that bank holiday hours are 09:00 to 17:00.',
          targetParagraph: 'D',
        },
        {
          id: 7,
          type: 'true-false-not-given',
          prompt: 'Senior citizen discounts are available to anyone aged 55 and above.',
          correctAnswer: 'False',
          explanation: 'Paragraph A specifies senior citizens over 60 qualify for concessions.',
          targetParagraph: 'A',
        },
        {
          id: 8,
          type: 'fill-blank',
          prompt: 'Adult annual membership standard price: £ _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['65'],
          explanation: 'Paragraph A states adult memberships cost £65 per year.',
          targetParagraph: 'A',
        },
        {
          id: 9,
          type: 'fill-blank',
          prompt: 'Advance booking deadline for class registration: _______ hours',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['48'],
          explanation: 'Paragraph B requires registrations at least 48 hours in advance.',
          targetParagraph: 'B',
        },
        {
          id: 10,
          type: 'fill-blank',
          prompt: 'Exemption condition for late cancellation refund: a medical _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['certificate'],
          explanation: 'Paragraph B mentions verified medical certificate.',
          targetParagraph: 'B',
        },
        {
          id: 11,
          type: 'fill-blank',
          prompt: 'Shoes with _______ soles are prohibited beyond turnstiles',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['muddy'],
          explanation: 'Paragraph C states outdoor shoes with muddy soles are strictly forbidden.',
          targetParagraph: 'C',
        },
        {
          id: 12,
          type: 'fill-blank',
          prompt: 'Weekday opening time for the facility: _______',
          instruction: 'Write ONE TIME / NUMBER.',
          correctAnswer: ['06:30', '6:30', '6:30 AM'],
          explanation: 'Paragraph D states Monday to Friday opening at 06:30.',
          targetParagraph: 'D',
        },
        {
          id: 13,
          type: 'fill-blank',
          prompt: 'Weekend closing hour for the main building: _______',
          instruction: 'Write ONE TIME / NUMBER.',
          correctAnswer: ['19:00', '7:00 PM', '7 PM'],
          explanation: 'Paragraph D indicates weekend closing at 19:00.',
          targetParagraph: 'D',
        },
        {
          id: 14,
          type: 'fill-blank',
          prompt: 'Emergency helpline service operates for _______ hours daily',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['24'],
          explanation: 'Paragraph D highlights a 24-hour helpline.',
          targetParagraph: 'D',
        },
      ],
    },
    // Passage 2: Section 2 Workplace Survival (13 Questions: MCQs and Sentence Completion)
    {
      id: 2,
      title: spec.r2Title,
      subtitle: spec.r2Subtitle,
      wordCount: countPassageWords(r2Paragraphs),
      paragraphs: r2Paragraphs,
      questions: [
        {
          id: 15,
          type: 'multiple-choice',
          prompt: 'What is the value of the one-time ergonomic stipend provided to remote employees?',
          options: [
            { id: 'A', text: '£250' },
            { id: 'B', text: '£150' },
            { id: 'C', text: '£500' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph A explicitly states a one-time ergonomic stipend of £250.',
          targetParagraph: 'A',
        },
        {
          id: 16,
          type: 'multiple-choice',
          prompt: 'What are the designated core operational hours for staff?',
          options: [
            { id: 'A', text: '10:00 to 16:00' },
            { id: 'B', text: '08:00 to 17:00' },
            { id: 'C', text: '09:00 to 15:00' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph B identifies core hours between 10:00 and 16:00.',
          targetParagraph: 'B',
        },
        {
          id: 17,
          type: 'multiple-choice',
          prompt: 'How often should employees take a brief 5-minute screen rest break?',
          options: [
            { id: 'A', text: 'Every 60 minutes' },
            { id: 'B', text: 'Every 30 minutes' },
            { id: 'C', text: 'Every 120 minutes' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph B recommends a 5-minute break every 60 minutes.',
          targetParagraph: 'B',
        },
        {
          id: 18,
          type: 'multiple-choice',
          prompt: 'When is an official doctor’s Fit Note required for sickness absence?',
          options: [
            { id: 'A', text: 'When absence exceeds seven consecutive calendar days' },
            { id: 'B', text: 'On the very first day of illness' },
            { id: 'C', text: 'Only if hospital admission is involved' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph C states a Fit Note is required if absence extends beyond seven days.',
          targetParagraph: 'C',
        },
        {
          id: 19,
          type: 'multiple-choice',
          prompt: 'What is the maximum annual reimbursement for approved professional course tuition?',
          options: [
            { id: 'A', text: '£1,200' },
            { id: 'B', text: '£800' },
            { id: 'C', text: '£2,500' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph D specifies reimbursement up to a ceiling of £1,200 annually.',
          targetParagraph: 'D',
        },
        {
          id: 20,
          type: 'fill-blank',
          prompt: 'Weekly contracted work hours for full-time personnel: _______ hours',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['37.5'],
          explanation: 'Paragraph B states contracted hours are 37.5 per week.',
          targetParagraph: 'B',
        },
        {
          id: 21,
          type: 'fill-blank',
          prompt: 'Weekly overtime limit without special authorization: _______ hours',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['8'],
          explanation: 'Paragraph B caps overtime at 8 hours per seven-day period.',
          targetParagraph: 'B',
        },
        {
          id: 22,
          type: 'fill-blank',
          prompt: 'Officer who must authorize excess overtime: Human Resources _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Director'],
          explanation: 'Paragraph B names the Human Resources Director.',
          targetParagraph: 'B',
        },
        {
          id: 23,
          type: 'fill-blank',
          prompt: 'First-day sickness notice deadline: before _______ in the morning',
          instruction: 'Write ONE TIME / NUMBER.',
          correctAnswer: ['09:00', '9:00', '9:00 AM', '9 AM'],
          explanation: 'Paragraph C sets notification before 09:00.',
          targetParagraph: 'C',
        },
        {
          id: 24,
          type: 'fill-blank',
          prompt: 'Short absences of seven days or fewer require self-_______ forms',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['certification'],
          explanation: 'Paragraph C mentions self-certification forms.',
          targetParagraph: 'C',
        },
        {
          id: 25,
          type: 'fill-blank',
          prompt: 'Annual paid professional development allowance: _______ days',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['5', 'five'],
          explanation: 'Paragraph D awards five paid development days per year.',
          targetParagraph: 'D',
        },
        {
          id: 26,
          type: 'fill-blank',
          prompt: 'Tuition reimbursement requires completing the course with a _______ grade',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['passing'],
          explanation: 'Paragraph D requires a passing grade.',
          targetParagraph: 'D',
        },
        {
          id: 27,
          type: 'fill-blank',
          prompt: 'Equipment standard referenced for remote workers: _______ regulations',
          instruction: 'Write ONE WORD ONLY (acronym).',
          correctAnswer: ['DSE'],
          explanation: 'Paragraph A cites display screen equipment (DSE) regulations.',
          targetParagraph: 'A',
        },
      ],
    },
    // Passage 3: Section 3 General Reading (13 Questions: Yes/No/Not Given & Blanks, matched to spec.r3Title)
    {
      id: 3,
      title: spec.r3Title,
      subtitle: spec.r3Subtitle,
      wordCount: countPassageWords(spec.r3Paragraphs),
      paragraphs: spec.r3Paragraphs,
      questions: spec.r3Questions,
    },
  ];

  // 2 Writing Tasks (General Training Format: Task 1 Letter + Task 2 Discursive Essay)
  const writingTasks: WritingTask[] = [
    {
      id: 'task1',
      title: 'Writing Task 1: General Training Letter',
      type: 'general_task1_letter',
      prompt: `${spec.letterScenario}

In your letter:
${spec.letterBullets.map((b) => `• ${b}`).join('\n')}

Minimum length: 150 words.
Postal addresses are not required.
Open your message with a suitable greeting (for example, "Dear ...").`,
      minimumWords: 150,
      recommendedMinutes: 20,
      letterBulletPoints: spec.letterBullets,
      letterStyle: spec.letterStyle,
      sampleBand8Response: spec.sampleLetter,
    },
    {
      id: 'task2',
      title: 'Writing Task 2: Discursive Essay',
      type: 'general_task2_essay',
      prompt: `${spec.w2Prompt}

Support your argument with clear reasoning and specific examples drawn from your reading, study, or everyday experience.

Minimum length: 250 words.`,
      minimumWords: 250,
      recommendedMinutes: 40,
    },
  ];

  // Speaking Questions (Parts 1, 2, 3)
  const speakingQuestions: SpeakingQuestion[] = [
    {
      id: `gt${safeId}_p1_q1`,
      part: 1,
      topic: spec.sp1Topic,
      question: `Could you tell me a little about your local neighborhood? What public facilities do you use most frequently?`,
      speakTimeSeconds: 45,
    },
    {
      id: `gt${safeId}_p1_q2`,
      part: 1,
      topic: spec.sp1Topic,
      question: `How do you usually commute to work or study, and do you prefer driving or taking public transport?`,
      speakTimeSeconds: 45,
    },
    {
      id: `gt${safeId}_p1_q3`,
      part: 1,
      topic: spec.sp1Topic,
      question: `What kinds of leisure activities are most popular in your country for unwinding after a busy work week?`,
      speakTimeSeconds: 45,
    },
    {
      id: `gt${safeId}_p2_cue_card`,
      part: 2,
      topic: spec.sp2CueCard.topic,
      question: spec.sp2CueCard.prompt,
      bulletPoints: spec.sp2CueCard.bullets,
      prepTimeSeconds: 60,
      speakTimeSeconds: 120,
    },
    {
      id: `gt${safeId}_p3_q1`,
      part: 3,
      topic: spec.sp3Topic,
      question: `In modern society, why do many people struggle to maintain a healthy boundary between their working hours and personal life?`,
      speakTimeSeconds: 60,
    },
    {
      id: `gt${safeId}_p3_q2`,
      part: 3,
      topic: spec.sp3Topic,
      question: `How important is it for employers to invest in ongoing training and mental health support for their workforce?`,
      speakTimeSeconds: 60,
    },
    {
      id: `gt${safeId}_p3_q3`,
      part: 3,
      topic: spec.sp3Topic,
      question: `Do you believe municipal governments should allocate more urban land to public parks even if it reduces space for residential housing?`,
      speakTimeSeconds: 60,
    },
  ];

  const fullSet: IELTSExamSet = {
    ...summary,
    listeningSections,
    readingPassages,
    writingTasks,
    speakingQuestions,
  };

  if (gtExamSetCache.size >= MAX_CACHED_GT_SETS) {
    const oldestKey = gtExamSetCache.keys().next().value;
    if (oldestKey !== undefined) {
      gtExamSetCache.delete(oldestKey);
    }
  }
  gtExamSetCache.set(safeId, fullSet);
  return fullSet;
}
