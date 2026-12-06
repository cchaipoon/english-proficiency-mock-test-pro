import { ListeningSection, ReadingPassage, WritingTask, SpeakingQuestion } from '../types';

export const mockListeningSections: ListeningSection[] = [
  {
    id: 1,
    title: 'Section 1: Community Center Workshop Registration',
    context: 'A conversation between a member of the public and an administrative coordinator at the Riverdale Community Arts Center.',
    audioDurationSeconds: 180,
    speakerAccents: ['British (Southern)', 'Australian'],
    audioTranscript: `Coordinator: Good morning, Riverdale Community Arts Center, Clara speaking. How may I assist you today?
Caller: Hello! I came across your brochure about weekend courses and workshops, and I'd like to sign up for the digital photography masterclass.
Coordinator: Excellent choice! That course is particularly popular. Before I secure your spot, I just need to record some basic details. May I have your full name, please?
Caller: Yes, it's Julian Sterling. That is S-T-E-R-L-I-N-G.
Coordinator: Wonderful, Julian. And what is the best contact telephone number for you?
Caller: You can reach me on 07892 441098.
Coordinator: Got it. 07892 441098. Now, which session date were you looking to book?
Caller: I was hoping for the session beginning on the 14th of October.
Coordinator: Let me check availability... Yes, we have two seats left for Saturday, the 14th of October. The workshop takes place in Room 4B, which is situated on the second floor of the West Wing.
Caller: Perfect. And what equipment am I expected to bring?
Coordinator: You will need your own digital SLR camera with a fully charged battery. We provide memory cards, but you must bring a sturdy tripod for the outdoor landscape session.
Caller: A tripod, right. What about the fees?
Coordinator: The standard registration fee is £85, but if you have a student ID or local resident card, it qualifies for a discount, bringing it down to £68.
Caller: Oh, I'm a resident here in Riverdale!
Coordinator: Marvelous. In that case, £68 it is. Payment can be made online via debit card, or by cash on the morning of the workshop. Most participants prefer card transfer.
Caller: I will pay by card right now. Thank you so much!
Coordinator: You are most welcome, Julian. We look forward to seeing you on the 14th!`,
    questions: [
      {
        id: 1,
        type: 'fill-blank',
        prompt: 'Caller first name (Surname: Sterling): _______',
        instruction: 'Write ONE WORD ONLY AND/OR A NUMBER for each answer.',
        correctAnswer: ['Julian', 'Julian Sterling'],
        explanation: 'The caller states his full name is Julian Sterling.',
      },
      {
        id: 2,
        type: 'fill-blank',
        prompt: 'Contact telephone number: 07892 _______',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['441098'],
        explanation: 'Julian confirms his phone number is 07892 441098.',
      },
      {
        id: 3,
        type: 'fill-blank',
        prompt: 'Workshop starting date: 14th of _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['October'],
        explanation: 'Julian books the session beginning on the 14th of October.',
      },
      {
        id: 4,
        type: 'fill-blank',
        prompt: 'Room location: Room _______ (West Wing)',
        instruction: 'Write ONE WORD AND/OR A NUMBER.',
        correctAnswer: ['4B', '4-B'],
        explanation: 'The coordinator specifies Room 4B on the second floor of the West Wing.',
      },
      {
        id: 5,
        type: 'fill-blank',
        prompt: 'Essential personal equipment to bring: a camera and a sturdy _______',
        instruction: 'Write NO MORE THAN TWO WORDS.',
        correctAnswer: ['tripod'],
        explanation: 'The coordinator highlights that participants must bring a sturdy tripod for landscape work.',
      },
      {
        id: 6,
        type: 'fill-blank',
        prompt: 'Discounted resident fee: £ _______',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['68'],
        explanation: 'Local resident discount reduces the £85 standard fee down to £68.',
      },
      {
        id: 7,
        type: 'multiple-choice',
        prompt: 'Which payment method did Julian choose to complete his booking?',
        options: [
          { id: 'A', text: 'Cash payment on the morning of arrival' },
          { id: 'B', text: 'Direct card transfer right now' },
          { id: 'C', text: 'Cheque mailed to the administration' },
        ],
        correctAnswer: 'B',
        explanation: 'Julian states: "I will pay by card right now."',
      },
      {
        id: 8,
        type: 'multiple-choice',
        prompt: 'What item does the center provide for the participants?',
        options: [
          { id: 'A', text: 'Rechargeable spare batteries' },
          { id: 'B', text: 'Digital memory cards' },
          { id: 'C', text: 'Tripod mounts and lenses' },
        ],
        correctAnswer: 'B',
        explanation: 'Coordinator states: "We provide memory cards, but you must bring a sturdy tripod."',
      },
      {
        id: 9,
        type: 'multiple-choice',
        prompt: 'How many available seats were remaining for the 14th of October?',
        options: [
          { id: 'A', text: 'Only two seats' },
          { id: 'B', text: 'Four seats' },
          { id: 'C', text: 'Over ten seats' },
        ],
        correctAnswer: 'A',
        explanation: 'Coordinator checks availability: "Yes, we have two seats left for Saturday, the 14th of October."',
      },
      {
        id: 10,
        type: 'fill-blank',
        prompt: 'Name of the member of staff assisting Julian: _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['Clara'],
        explanation: 'The coordinator introduces herself: "Riverdale Community Arts Center, Clara speaking."',
      },
    ],
  },
  {
    id: 2,
    title: 'Section 2: Riverside Heritage & Nature Reserve Guide',
    context: 'A talk given by a senior ranger to new volunteers at the Millbrook Wetlands and Wildlife Sanctuary.',
    audioDurationSeconds: 210,
    speakerAccents: ['British (Received Pronunciation)'],
    audioTranscript: `Ranger: Welcome everyone to Millbrook Wetlands. My name is Arthur Vance, and I am the head conservator here.
As volunteer wardens, you'll be playing an indispensable role in maintaining biodiversity across our 250-hectare wetland.
Before we start our orientation walk, let me highlight some crucial zones on your site map.
Starting here at the Visitor Pavilion, right beside the main entrance car park, if you take the gravel path northwards, you will immediately notice the newly refurbished Bird Hide overlooking Marshland Basin. It is equipped with one-way mirrored glass so visitors do not startle migratory waterfowl.
Continuing past the hide along the wooden boardwalk, you will reach the Dragonfly Observatory. This area requires daily water quality monitoring between 8:00 and 9:30 AM before the public arrives.
Now, looking eastward from the Visitor Pavilion, the pathway leads down towards the Ancient Oak Copse. This grove is over 300 years old. Due to root erosion, bikes and pets are strictly prohibited in this sector.
Finally, near the southern boundary, we have our Education Barn, where school groups assemble. This autumn, our primary conservation focus is on eradicating invasive Himalayan Balsam, which threatens native willow herbs.
Volunteers will be supplied with waterproof high-visibility jackets, heavy-duty gloves, and calibrated water test kits. Please ensure all equipment is returned to Locker Block C by 4:30 PM each day.`,
    questions: [
      {
        id: 11,
        type: 'fill-blank',
        prompt: 'Total area of Millbrook Wetlands: _______ hectares',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['250'],
        explanation: 'Arthur Vance mentions the sanctuary covers 250 hectares.',
      },
      {
        id: 12,
        type: 'fill-blank',
        prompt: 'The Bird Hide features one-way _______ glass to protect migratory birds.',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['mirrored'],
        explanation: 'Ranger notes it is equipped with one-way mirrored glass.',
      },
      {
        id: 13,
        type: 'fill-blank',
        prompt: 'Water quality checks at Dragonfly Observatory must be completed by _______ AM.',
        instruction: 'Write A TIME / NUMBER.',
        correctAnswer: ['9:30', '9.30'],
        explanation: 'Water quality monitoring is done between 8:00 and 9:30 AM.',
      },
      {
        id: 14,
        type: 'multiple-choice',
        prompt: 'Why are bicycles and pets prohibited in the Ancient Oak Copse?',
        options: [
          { id: 'A', text: 'Because of dangerous wildlife nesting grounds' },
          { id: 'B', text: 'To prevent further tree root erosion' },
          { id: 'C', text: 'Because paths are flooded year-round' },
        ],
        correctAnswer: 'B',
        explanation: 'Arthur Vance explicitly states: "Due to root erosion, bikes and pets are strictly prohibited."',
      },
      {
        id: 15,
        type: 'fill-blank',
        prompt: 'Current invasive weed targeted for eradication: Himalayan _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['Balsam'],
        explanation: 'The invasive species is identified as Himalayan Balsam.',
      },
      {
        id: 16,
        type: 'fill-blank',
        prompt: 'All volunteer gear must be returned to Locker Block _______ by 4:30 PM.',
        instruction: 'Write ONE LETTER ONLY.',
        correctAnswer: ['C'],
        explanation: 'Returned to Locker Block C.',
      },
      {
        id: 17,
        type: 'multiple-choice',
        prompt: 'Where is the newly refurbished Bird Hide situated relative to the Visitor Pavilion?',
        options: [
          { id: 'A', text: 'Directly north along the gravel path' },
          { id: 'B', text: 'To the far eastern edge past the copse' },
          { id: 'C', text: 'South near the Education Barn' },
        ],
        correctAnswer: 'A',
        explanation: 'Ranger explains: "if you take the gravel path northwards, you will immediately notice the Bird Hide".',
      },
      {
        id: 18,
        type: 'multiple-choice',
        prompt: 'Which native plant species is currently threatened by the invasive weed?',
        options: [
          { id: 'A', text: 'Water lilies' },
          { id: 'B', text: 'Native willow herbs' },
          { id: 'C', text: 'Reed grasses' },
        ],
        correctAnswer: 'B',
        explanation: 'Ranger mentions it threatens native willow herbs.',
      },
      {
        id: 19,
        type: 'multiple-choice',
        prompt: 'Who gathers at the Education Barn near the southern boundary?',
        options: [
          { id: 'A', text: 'Scientific researchers only' },
          { id: 'B', text: 'Visiting school groups' },
          { id: 'C', text: 'Maintenance contractors' },
        ],
        correctAnswer: 'B',
        explanation: 'Ranger says "where school groups assemble".',
      },
      {
        id: 20,
        type: 'fill-blank',
        prompt: 'Name of the Head Conservator giving the orientation: Arthur _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['Vance'],
        explanation: 'Ranger states: "My name is Arthur Vance".',
      },
    ],
  },
  {
    id: 3,
    title: 'Section 3: Academic Tutorial on Microplastic Research Methodology',
    context: 'An environmental science student, Liam, discussing his honors dissertation methodology with his faculty supervisor, Professor Harrison.',
    audioDurationSeconds: 240,
    speakerAccents: ['Scottish', 'English (RP)'],
    audioTranscript: `Prof. Harrison: Good afternoon, Liam. Come on in. I reviewed the draft outline of your research proposal on microplastic contamination in freshwater riverbeds. It is a timely topic, but your sampling methodology requires sharper focus.
Liam: Thanks Professor Harrison. I was originally planning to collect silt samples across twelve different river locations along the River Thames basin.
Prof. Harrison: Twelve sites over a three-month period is overly ambitious for an undergraduate project. You run a serious risk of analytical bottleneck in the laboratory when performing FTIR spectroscopy.
Liam: I see. Would narrowing it down to four distinct sample sites provide statistically valid data?
Prof. Harrison: Four sites is far more manageable, provided you choose them strategically. For instance, two urban sites downstream from industrial wastewater discharge points, and two rural control sites upstream in the Cotswold catchment area.
Liam: That makes great sense. What about depth stratification? Should I sample both surface sediment and cores at 30 centimeters depth?
Prof. Harrison: Definitely. Microplastics degrade at markedly different rates depending on light exposure and oxygen penetration. Analyzing core samples at 30 cm will give you historical deposition data over the past two decades.
Liam: And for chemical extraction, should I use standard density separation with saturated sodium chloride solution?
Prof. Harrison: Sodium chloride is cost-effective, but its density—1.2 grams per cubic centimeter—is insufficient to float denser polymers like PET and PVC. I strongly urge you to use zinc chloride solution instead, which achieves a density of 1.6 to 1.8 grams per cubic centimeter.
Liam: Right, zinc chloride. I will revise the safety protocols for the lab. Regarding the submission date, when is the final ethics committee clearance due?
Prof. Harrison: The deadline is the 22nd of November. Ensure you submit your chemical disposal risk assessment by then.`,
    questions: [
      {
        id: 21,
        type: 'multiple-choice',
        prompt: 'Why did Professor Harrison advise Liam against sampling twelve river sites?',
        options: [
          { id: 'A', text: 'Funding for transport is currently exhausted' },
          { id: 'B', text: 'He would face severe analytical delays during laboratory spectroscopy' },
          { id: 'C', text: 'Permission from regional water authorities takes six months' },
        ],
        correctAnswer: 'B',
        explanation: 'Harrison highlights: "You run a serious risk of analytical bottleneck in the laboratory when performing FTIR spectroscopy."',
      },
      {
        id: 22,
        type: 'fill-blank',
        prompt: 'Revised number of recommended sampling sites: _______ distinct locations',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['4', 'four'],
        explanation: 'Both agree that narrowing it down to four distinct sites is far more manageable.',
      },
      {
        id: 23,
        type: 'multiple-choice',
        prompt: 'Why is taking core samples at 30 centimeters depth recommended?',
        options: [
          { id: 'A', text: 'It prevents contamination from wild fowl' },
          { id: 'B', text: 'It reveals historical deposition data across two decades' },
          { id: 'C', text: 'Sediment is easier to filter at that depth' },
        ],
        correctAnswer: 'B',
        explanation: 'Harrison notes: "Analyzing core samples at 30 cm will give you historical deposition data over the past two decades."',
      },
      {
        id: 24,
        type: 'fill-blank',
        prompt: 'Recommended extraction chemical: _______ chloride solution',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['zinc'],
        explanation: 'Harrison recommends zinc chloride because its density floats heavy polymers like PET and PVC.',
      },
      {
        id: 25,
        type: 'fill-blank',
        prompt: 'Zinc chloride achieves a density between 1.6 and _______ grams per cubic centimeter.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['1.8'],
        explanation: 'Harrison states it achieves a density of 1.6 to 1.8 g/cm³.',
      },
      {
        id: 26,
        type: 'fill-blank',
        prompt: 'Ethics clearance deadline: the 22nd of _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['November'],
        explanation: 'Harrison confirms: "The deadline is the 22nd of November."',
      },
      {
        id: 27,
        type: 'multiple-choice',
        prompt: 'Why is sodium chloride solution considered inadequate for dense polymers?',
        options: [
          { id: 'A', text: 'Its density is too low at 1.2 g/cm³' },
          { id: 'B', text: 'It causes rapid chemical decomposition of plastics' },
          { id: 'C', text: 'It corrodes laboratory glassware' },
        ],
        correctAnswer: 'A',
        explanation: 'Harrison mentions sodium chloride density is only 1.2 g/cm³, insufficient to float PET and PVC.',
      },
      {
        id: 28,
        type: 'multiple-choice',
        prompt: 'Where are the two recommended rural control sites situated?',
        options: [
          { id: 'A', text: 'Downstream near the estuary mouth' },
          { id: 'B', text: 'Upstream in the Cotswold catchment area' },
          { id: 'C', text: 'Adjacent to agricultural irrigation canals' },
        ],
        correctAnswer: 'B',
        explanation: 'Harrison points out: "two rural control sites upstream in the Cotswold catchment area".',
      },
      {
        id: 29,
        type: 'fill-blank',
        prompt: 'Liam must include a chemical _______ risk assessment with his ethics filing.',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['disposal'],
        explanation: 'Harrison urges him to submit a chemical disposal risk assessment.',
      },
      {
        id: 30,
        type: 'fill-blank',
        prompt: 'Laboratory diagnostic method mentioned for polymer analysis: _______ spectroscopy',
        instruction: 'Write ONE WORD / ACRONYM ONLY.',
        correctAnswer: ['FTIR'],
        explanation: 'Harrison references FTIR spectroscopy.',
      },
    ],
  },
  {
    id: 4,
    title: 'Section 4: Academic Lecture on Biophilic Urban Architecture',
    context: 'An excerpt from an urban planning lecture exploring the physiological and environmental impacts of biophilic architecture.',
    audioDurationSeconds: 270,
    speakerAccents: ['Australian Academic'],
    audioTranscript: `Lecturer: Good morning class. Today we turn our attention to biophilic architecture—the deliberate integration of natural elements into high-density built environments.
Coined by biologist Edward O. Wilson in the 1980s, the biophilia hypothesis asserts that humans harbor an innate evolutionary affinity for nature.
In contemporary urban design, biophilic strategies extend far beyond mere ornamental potted plants.
Firstly, let us consider thermal regulation. Concrete and asphalt create what urban climatologists designate as the 'urban heat island effect', elevating central metropolitan temperatures by up to 4.5 degrees Celsius compared to surrounding countryside.
Extensive green roofs—composed of sedum mats and drought-tolerant succulents—act as living thermal insulation, slashing building cooling costs by approximately 35 percent during summer peaks.
Furthermore, green facades absorb particulate matter (specifically PM2.5 and PM10), which are responsible for chronic respiratory illnesses.
On a neurological level, research conducted at the Pacific Cognitive Research Center demonstrated that just 40 seconds of gazing at a vegetative canopy triggers a measurable decrease in salivary cortisol levels, indicative of reduced physiological stress.
In office environments incorporating circadian biodynamic lighting and living moss walls, employee absenteeism dropped by 15 percent, while cognitive problem-solving metrics improved by 8 percent.
However, developers frequently cite structural load capacity and sustained irrigation costs as major obstacles. Recent innovations in greywater recycling and lightweight volcanic substrate soils are overcoming these engineering hurdles, enabling cities from Singapore to Copenhagen to reimagine the urban skyline.`,
    questions: [
      {
        id: 31,
        type: 'fill-blank',
        prompt: 'The biophilia concept was originally coined by biologist Edward O. _______ in the 1980s.',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['Wilson'],
        explanation: 'Coined by biologist Edward O. Wilson.',
      },
      {
        id: 32,
        type: 'fill-blank',
        prompt: 'Urban heat island effect elevates metropolitan temperatures by up to _______ degrees Celsius.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['4.5'],
        explanation: 'Elevating central metropolitan temperatures by up to 4.5 degrees Celsius.',
      },
      {
        id: 33,
        type: 'fill-blank',
        prompt: 'Green roofs reduce summer peak building cooling expenses by approximately _______ percent.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['35'],
        explanation: 'Slashing building cooling costs by approximately 35 percent.',
      },
      {
        id: 34,
        type: 'fill-blank',
        prompt: 'Green facades trap harmful particulate matter, notably PM2.5 and _______',
        instruction: 'Write ONE CODE / NUMBER.',
        correctAnswer: ['PM10', 'PM 10', '10'],
        explanation: 'Specifically PM2.5 and PM10.',
      },
      {
        id: 35,
        type: 'fill-blank',
        prompt: 'A 40-second micro-break viewing nature causes a decrease in salivary _______ levels.',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['cortisol'],
        explanation: 'Triggers a measurable decrease in salivary cortisol levels.',
      },
      {
        id: 36,
        type: 'fill-blank',
        prompt: 'Workplace biophilic design led to a _______ percent decline in employee absenteeism.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['15'],
        explanation: 'Employee absenteeism dropped by 15 percent.',
      },
      {
        id: 37,
        type: 'fill-blank',
        prompt: 'Cognitive problem-solving scores enhanced by _______ percent.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['8'],
        explanation: 'Cognitive problem-solving metrics improved by 8 percent.',
      },
      {
        id: 38,
        type: 'multiple-choice',
        prompt: 'What plant types are typically utilized on extensive green roofs for thermal insulation?',
        options: [
          { id: 'A', text: 'Tall coniferous saplings' },
          { id: 'B', text: 'Sedum mats and drought-tolerant succulents' },
          { id: 'C', text: 'Ornamental flowering roses' },
        ],
        correctAnswer: 'B',
        explanation: 'Lecturer notes: "Extensive green roofs—composed of sedum mats and drought-tolerant succulents".',
      },
      {
        id: 39,
        type: 'multiple-choice',
        prompt: 'What engineering development helps address structural weight constraints in green architecture?',
        options: [
          { id: 'A', text: 'Reinforced titanium framework' },
          { id: 'B', text: 'Lightweight volcanic substrate soils' },
          { id: 'C', text: 'Hydroponic chemical gel pumps' },
        ],
        correctAnswer: 'B',
        explanation: 'Lecturer highlights innovations in lightweight volcanic substrate soils.',
      },
      {
        id: 40,
        type: 'multiple-choice',
        prompt: 'Which two global cities were highlighted as pioneering examples of biophilic integration?',
        options: [
          { id: 'A', text: 'Singapore and Copenhagen' },
          { id: 'B', text: 'London and Tokyo' },
          { id: 'C', text: 'Sydney and New York' },
        ],
        correctAnswer: 'A',
        explanation: 'Lecturer mentions: "enabling cities from Singapore to Copenhagen to reimagine the urban skyline".',
      },
    ],
  },
];

export const mockReadingPassages: ReadingPassage[] = [
  {
    id: 1,
    title: 'The Architecture of Optical Lattice Atomic Clocks',
    subtitle: 'How laser-trapped optical atoms and frequency combs are redefining timekeeping and geodesy',
    wordCount: 548,
    paragraphs: [
      {
        id: 'A',
        text: 'Since 1967, the International System of Units (SI) has anchored the definition of the second to the microwave resonance of cesium-133 atoms, oscillating at exactly 9,192,631,770 cycles per second. Although cesium fountain standards enabled global satellite navigation and synchronized telecommunications, their microwave frequency ceiling imposes an inherent limit on measurement resolution. In response, metrologists have developed optical lattice atomic clocks built around neutral strontium or ytterbium atoms, whose electronic transitions oscillate at over 400 trillion hertz—more than forty thousand times faster than cesium microwaves—dividing every second into correspondingly finer temporal intervals.',
      },
      {
        id: 'B',
        text: 'Harnessing such extreme frequencies requires suppressing thermal atomic motion, which would otherwise blur spectral readings through Doppler shifts. Inside an ultra-high-vacuum chamber, counter-propagating laser beams cool a cloud of several thousand strontium atoms to just a few microkelvins above absolute zero. Once slowed nearly to a standstill, the atoms are loaded into an optical lattice: a microscopic grid of standing light waves resembling an egg carton made of laser interference patterns. Holding thousands of atoms simultaneously allows researchers to average quantum measurements across the entire ensemble, sharply reducing statistical noise compared with single-ion clocks.',
      },
      {
        id: 'C',
        text: 'For decades, physicists worried that confining atoms inside intense laser light would distort their energy levels and ruin clock accuracy. That barrier fell with the discovery of the "magic wavelength"—a finely tuned laser color at which the light field shifts both the ground state and the excited clock state by the exact same amount. Because the two shifts cancel identically, the transition frequency between them remains undisturbed by the trapping beam. Operating at this magic wavelength lets an interrogation laser probe the locked atoms with extraordinary spectral purity.',
      },
      {
        id: 'D',
        text: 'Even with a perfectly quiet optical pendulum, no conventional electronic circuit can directly count 400 trillion optical ticks per second. Bridging optical frequencies down to countable radio signals became practical only after the invention of the femtosecond optical frequency comb. Acting like a photonic gearbox with hundreds of thousands of evenly spaced spectral teeth, the frequency comb locks onto the optical clock laser and translates its ultra-fast oscillation into a stable, countable microwave pulse train without losing phase fidelity.',
      },
      {
        id: 'E',
        text: 'Modern optical lattice clocks have achieved fractional stabilities so refined that they would neither gain nor lose a single second over more than 15 billion years—longer than the estimated age of the universe. At this precision, time ceases to behave uniformly across a laboratory bench: Albert Einstein’s general relativity predicts that gravity slows time slightly closer to Earth’s center. Optical clocks can now detect gravitational redshift across elevation differences as small as one millimeter, inaugurating a discipline called chronometric geodesy, in which portable optical clocks map subterranean magma chambers, sea-level rise, and tectonic uplift.',
      },
      {
        id: 'F',
        text: 'Because optical standards now surpass cesium fountains by roughly two orders of magnitude, international metrology committees have drafted a formal roadmap to redefine the SI second using optical transitions in the early 2030s. Before the transition is ratified, national laboratories must establish resilient fiber-optic and satellite comparison links across continents and verify continuous, automated uptime over months rather than hours. Once adopted, an optical second will underpin next-generation deep-space navigation, encrypted financial timing networks, and experimental tests of whether fundamental physical constants drift over cosmic timescales.',
      },
    ],
    questions: [
      {
        id: 1,
        type: 'true-false-not-given',
        prompt: 'Optical transitions in strontium or ytterbium atoms oscillate at more than 400 trillion hertz.',
        correctAnswer: 'True',
        explanation: 'Paragraph A states that neutral strontium or ytterbium atoms have electronic transitions oscillating at over 400 trillion hertz.',
        targetParagraph: 'A',
      },
      {
        id: 2,
        type: 'true-false-not-given',
        prompt: 'Optical lattice clocks interrogate only a single isolated atom at a time to eliminate statistical noise.',
        correctAnswer: 'False',
        explanation: 'Paragraph B explains that optical lattices hold several thousand atoms simultaneously so measurements can be averaged across the ensemble, sharply reducing statistical noise compared with single-ion clocks.',
        targetParagraph: 'B',
      },
      {
        id: 3,
        type: 'true-false-not-given',
        prompt: 'At the magic wavelength, the trapping laser shifts the ground and excited atomic states by identical amounts.',
        correctAnswer: 'True',
        explanation: 'Paragraph C describes the magic wavelength as a laser color at which the light field shifts both the ground state and the excited clock state by the exact same amount so the shifts cancel identically.',
        targetParagraph: 'C',
      },
      {
        id: 4,
        type: 'true-false-not-given',
        prompt: 'Standard silicon microchips can directly count optical clock ticks without optical conversion hardware.',
        correctAnswer: 'False',
        explanation: 'Paragraph D states that no conventional electronic circuit can directly count 400 trillion optical ticks per second, requiring a femtosecond optical frequency comb.',
        targetParagraph: 'D',
      },
      {
        id: 5,
        type: 'true-false-not-given',
        prompt: 'Portable optical lattice clocks have already replaced all tide gauges along European coastlines.',
        correctAnswer: 'Not Given',
        explanation: 'Paragraph E mentions that chronometric geodesy can map sea-level rise using portable optical clocks, but does not say they have replaced all European tide gauges.',
        targetParagraph: 'E',
      },
      {
        id: 6,
        type: 'true-false-not-given',
        prompt: 'International metrology bodies plan to transition the SI second to an optical standard during the early 2030s.',
        correctAnswer: 'True',
        explanation: 'Paragraph F notes that international metrology committees have drafted a formal roadmap to redefine the SI second using optical transitions in the early 2030s.',
        targetParagraph: 'F',
      },
      {
        id: 7,
        type: 'fill-blank',
        prompt: 'Since _______, the SI second has been defined by the microwave resonance of cesium-133 atoms.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['1967'],
        explanation: 'Paragraph A opens with: "Since 1967, the International System of Units (SI) has anchored the definition of the second to the microwave resonance of cesium-133 atoms."',
        targetParagraph: 'A',
      },
      {
        id: 8,
        type: 'fill-blank',
        prompt: 'Laser cooling lowers strontium atoms to a few _______ above absolute zero.',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['microkelvins'],
        explanation: 'Paragraph B states that laser beams cool the strontium cloud to just a few microkelvins above absolute zero.',
        targetParagraph: 'B',
      },
      {
        id: 9,
        type: 'fill-blank',
        prompt: 'Modern optical lattice clocks would neither gain nor lose one second over more than _______ billion years.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['15'],
        explanation: 'Paragraph E states they would neither gain nor lose a single second over more than 15 billion years.',
        targetParagraph: 'E',
      },
      {
        id: 10,
        type: 'multiple-choice',
        prompt: 'Why is the femtosecond optical frequency comb compared to a "photonic gearbox"?',
        options: [
          { id: 'A', text: 'It mechanically rotates mirrors inside the vacuum chamber' },
          { id: 'B', text: 'It translates ultra-fast optical oscillations into countable microwave pulses' },
          { id: 'C', text: 'It increases the thermal energy of trapped strontium atoms' },
        ],
        correctAnswer: 'B',
        explanation: 'Paragraph D explains that the frequency comb translates the ultra-fast optical oscillation into a stable, countable microwave pulse train without losing phase fidelity.',
        targetParagraph: 'D',
      },
      {
        id: 11,
        type: 'multiple-choice',
        prompt: 'How small an elevation difference can optical lattice clocks detect through gravitational redshift?',
        options: [
          { id: 'A', text: 'One millimeter' },
          { id: 'B', text: 'Ten meters' },
          { id: 'C', text: 'One kilometer' },
        ],
        correctAnswer: 'A',
        explanation: 'Paragraph E states: "Optical clocks can now detect gravitational redshift across elevation differences as small as one millimeter."',
        targetParagraph: 'E',
      },
      {
        id: 12,
        type: 'multiple-choice',
        prompt: 'What prerequisite must national laboratories satisfy before the optical SI second is ratified?',
        options: [
          { id: 'A', text: 'Eliminating all microwave communication satellites' },
          { id: 'B', text: 'Building resilient cross-continental comparison links and proving months-long uptime' },
          { id: 'C', text: 'Replacing strontium with radioactive uranium isotopes' },
        ],
        correctAnswer: 'B',
        explanation: 'Paragraph F notes laboratories must establish resilient fiber-optic and satellite comparison links across continents and verify continuous, automated uptime over months.',
        targetParagraph: 'F',
      },
      {
        id: 13,
        type: 'fill-blank',
        prompt: 'Using portable optical clocks to measure elevation and subsurface mass changes is called chronometric _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['geodesy'],
        explanation: 'Paragraph E introduces the discipline called chronometric geodesy.',
        targetParagraph: 'E',
      },
    ],
  },
  {
    id: 2,
    title: 'Neuroplasticity and the Architecture of Multilingualism',
    subtitle: 'Investigating how bilingual and polyglot cognition reshapes neural networks across the lifespan',
    wordCount: 890,
    paragraphs: [
      {
        id: 'A',
        text: 'Throughout much of the twentieth century, conventional pedagogical doctrine cautioned against raising children in multilingual environments. Early psychological literature postulated that managing competing linguistic codes would induce cognitive confusion, impair lexical acquisition, and retard intellectual maturation. However, modern functional neuroimaging—particularly functional Magnetic Resonance Imaging (fMRI) and Diffusion Tensor Imaging (DTI)—has dismantled this misconception, illuminating that the ongoing cognitive exertion of negotiating two or more languages operates as a potent form of mental calisthenics, structurally fortifying brain architecture.',
      },
      {
        id: 'B',
        text: 'The core neural consequence of bilingualism lies in enhanced executive function—the cognitive command center residing in the prefrontal cortex responsible for working memory, inhibitory control, cognitive flexibility, and attentional shifting. When a bilingual individual speaks, both linguistic systems remain perpetually active simultaneously. For example, when an English-Spanish speaker perceives the word "apple," the Spanish equivalent "manzana" is also partially primed in parallel. To communicate coherently without intrusive code-switching, the speaker’s brain must actively suppress the competing lexical alternative. This perpetual inhibition continually exercises the anterior cingulate cortex and dorsolateral prefrontal cortex.',
      },
      {
        id: 'C',
        text: 'Neuroanatomical examinations reveal measurable structural alterations in multilingual brains. Neuroscientists have documented increased grey matter volume—the tissue containing neuronal cell bodies, dendrites, and synapses—specifically within the left inferior parietal cortex, a region intimately linked with vocabulary acquisition and phonetic parsing. Intriguingly, structural plasticity is not restricted to early childhood learners; adult second-language acquisition induces significant neurogenesis and increases the integrity of white matter tracts (the myelin-sheathed axonal conduits that facilitate rapid inter-hemispheric communication).',
      },
      {
        id: 'D',
        text: 'Perhaps the most socially consequential finding concerns cognitive reserve—the brain’s resilience against neurological neuropathology. Pioneering longitudinal clinical studies across major North American university memory clinics revealed that lifelong bilingualism delays the clinical manifestation of Alzheimer’s disease and other forms of dementia by an average of 4.5 to 5 years compared to monolinguals. Crucially, post-mortem brain scans show that bilingual brains exhibit equal or even greater degrees of physical amyloid plaque accumulation and tau neurofibrillary tangles; nevertheless, their reinforced executive networks enable them to compensate and sustain normal cognitive function long after monolingual circuits collapse.',
      },
      {
        id: 'E',
        text: 'The benefits extend into socioeconomic and interpersonal dimensions. Cognitive flexibility enables multilingual individuals to demonstrate heightened theory of mind—the socio-cognitive capacity to infer the mental states, beliefs, and perspectives of other individuals. Because bilingual children must discern which language interlocutors comprehend from an early age, their perspective-taking apparatus is primed earlier than that of their monolingual peers. This cognitive agility also translates to superior performance in task-switching experiments and greater resistance to sensory distractors in noisy environments.',
      },
    ],
    questions: [
      {
        id: 14,
        type: 'true-false-not-given',
        prompt: 'Mid-twentieth-century educators largely believed that bilingualism accelerated a child’s intellectual development.',
        correctAnswer: 'False',
        explanation: 'Paragraph A indicates early psychological literature cautioned against multilingualism, believing it would "induce cognitive confusion, impair lexical acquisition, and retard intellectual maturation."',
        targetParagraph: 'A',
      },
      {
        id: 15,
        type: 'true-false-not-given',
        prompt: 'In bilingual individuals, the inactive language is completely shut down during speech production.',
        correctAnswer: 'False',
        explanation: 'Paragraph B explicitly states: "both linguistic systems remain perpetually active simultaneously."',
        targetParagraph: 'B',
      },
      {
        id: 16,
        type: 'true-false-not-given',
        prompt: 'Adults who learn a second language show measurable improvements in white matter tract integrity.',
        correctAnswer: 'True',
        explanation: 'Paragraph C states: "adult second-language acquisition induces significant neurogenesis and increases the integrity of white matter tracts".',
        targetParagraph: 'C',
      },
      {
        id: 17,
        type: 'true-false-not-given',
        prompt: 'Bilingual Alzheimer’s patients exhibit significantly fewer amyloid plaques than monolingual patients.',
        correctAnswer: 'False',
        explanation: 'Paragraph D notes that post-mortem scans show bilingual brains exhibit "equal or even greater degrees of physical amyloid plaque accumulation."',
        targetParagraph: 'D',
      },
      {
        id: 18,
        type: 'true-false-not-given',
        prompt: 'The longitudinal clinical studies in North American memory clinics were financed by European government grants.',
        correctAnswer: 'Not Given',
        explanation: 'Paragraph D references longitudinal clinical studies across major North American university memory clinics, but does not provide information about European government grant funding.',
        targetParagraph: 'D',
      },
      {
        id: 19,
        type: 'fill-blank',
        prompt: 'Lifelong bilingualism delays dementia onset by an average of 4.5 to _______ years.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['5'],
        explanation: 'Paragraph D notes a delay of 4.5 to 5 years.',
        targetParagraph: 'D',
      },
      {
        id: 20,
        type: 'fill-blank',
        prompt: 'Multilingual brains show increased grey matter density in the left inferior _______ cortex.',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['parietal'],
        explanation: 'Paragraph C states: "within the left inferior parietal cortex".',
        targetParagraph: 'C',
      },
      {
        id: 21,
        type: 'fill-blank',
        prompt: 'The socio-cognitive capacity to understand others’ perspectives is known as theory of _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['mind'],
        explanation: 'Paragraph E references "theory of mind".',
        targetParagraph: 'E',
      },
      {
        id: 22,
        type: 'multiple-choice',
        prompt: 'Which prefrontal brain region is exercised when suppressing a competing language code?',
        options: [
          { id: 'A', text: 'Occipital visual lobe' },
          { id: 'B', text: 'Anterior cingulate and dorsolateral prefrontal cortex' },
          { id: 'C', text: 'Cerebellar motor nucleus' },
        ],
        correctAnswer: 'B',
        explanation: 'Paragraph B explicitly names the anterior cingulate cortex and dorsolateral prefrontal cortex.',
        targetParagraph: 'B',
      },
      {
        id: 23,
        type: 'multiple-choice',
        prompt: 'Why do bilingual children often develop earlier perspective-taking abilities?',
        options: [
          { id: 'A', text: 'They have formal philosophy classes at an earlier age' },
          { id: 'B', text: 'They must constantly assess which language conversational partners understand' },
          { id: 'C', text: 'Their hearing acuity is biologically superior' },
        ],
        correctAnswer: 'B',
        explanation: 'Paragraph E explains: "Because bilingual children must discern which language interlocutors comprehend from an early age".',
        targetParagraph: 'E',
      },
      {
        id: 24,
        type: 'multiple-choice',
        prompt: 'What constitutes white matter tracts in the human brain?',
        options: [
          { id: 'A', text: 'Myelin-sheathed axonal conduits' },
          { id: 'B', text: 'Clusters of neuronal cell bodies and synapses' },
          { id: 'C', text: 'Cerebrospinal fluid reservoirs' },
        ],
        correctAnswer: 'A',
        explanation: 'Paragraph C defines white matter tracts as "the myelin-sheathed axonal conduits that facilitate rapid inter-hemispheric communication".',
        targetParagraph: 'C',
      },
      {
        id: 25,
        type: 'fill-blank',
        prompt: 'Neuroimaging acronym for Diffusion Tensor Imaging: _______',
        instruction: 'Write ONE ACRONYM ONLY.',
        correctAnswer: ['DTI'],
        explanation: 'Paragraph A mentions Diffusion Tensor Imaging (DTI).',
        targetParagraph: 'A',
      },
      {
        id: 26,
        type: 'fill-blank',
        prompt: 'The brain resilience against disease pathology is described as cognitive _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['reserve'],
        explanation: 'Paragraph D discusses cognitive reserve.',
        targetParagraph: 'D',
      },
    ],
  },
  {
    id: 3,
    title: 'Bio-Inspired Autonomous Drones in Forest Ecology',
    subtitle: 'How biomimetic micro-aerial vehicles are revolutionizing biodiversity conservation and canopy monitoring',
    wordCount: 880,
    paragraphs: [
      {
        id: 'A',
        text: 'Forest canopies harbor upwards of fifty percent of terrestrial plant and animal species, yet their sheer verticality has historically relegated them among the most scientifically impenetrable biomes on Earth. Traditional canopy exploration demanded grueling physical rigging, precarious tree-climbing spurs, or costly, localized crane booms. In recent years, however, the intersection of biomimetic engineering and autonomous robotic aviation has yielded a new vanguard of micro-aerial vehicles (MAVs) designed to navigate and monitor complex tropical foliage with the agility of flying fauna.',
      },
      {
        id: 'B',
        text: 'Standard commercial multirotor drones have demonstrated severe limitations in dense woodland environments. Their rigid, unshielded propeller blades are prone to catastrophic entanglement when contacting twigs or hanging lianas. Furthermore, turbulent micro-drafts beneath the forest crown destabilize standard gyroscopic flight controllers. To overcome these constraints, bio-roboticists at the Alpine Robotics Laboratory (ARL) looked to nature’s master fliers: insects and avian raptors. By studying the collision tolerance of beetles and the folding wing kinematics of swifts, engineers have fabricated drones encapsulated within compliant, rotating carbon-fiber icosahedron cages.',
      },
      {
        id: 'C',
        text: 'These resilient aerial platforms are capable of bouncing off tree trunks and branches without loss of altitude. Equipped with bio-inspired visual sensors that replicate the compound ommatidia eyes of dragonflies, the drones process optical flow algorithms locally on ultra-low-power neuromorphic chips. Unlike conventional cameras that produce sequential rectangular frames at 30 or 60 hertz, event-based neuromorphic sensors record asynchronous illumination changes at microsecond resolution. This enables real-time obstacle avoidance at flight speeds exceeding 8 meters per second in zero-GPS subterranean and sub-canopy voids.',
      },
      {
        id: 'D',
        text: 'Beyond visual surveillance, bio-inspired drones are executing direct ecological sample acquisition. In the primary rainforests of Costa Rica and Borneo, autonomous MAVs armed with soft robotic micro-spines and electrostatic adhesive pads can perch silently on canopy branches, mirroring the perching behavior of passerine birds. While stationary, the drone powers down its noisy propulsion motors to record baseline acoustic soundscapes—capturing the vocalizations of elusive amphibians and nocturnal primates without human disturbance. Furthermore, lightweight vacuum micro-centrifuges aboard the drones collect environmental DNA (eDNA) from foliage surfaces, allowing geneticists to detect endangered species from shedding cells and salivary residue.',
      },
      {
        id: 'E',
        text: 'Despite these triumphant breakthroughs, significant technical hurdles persist. Battery energy density remains the preeminent bottleneck; high-payload micro-drones rarely achieve flight endurances exceeding 25 minutes. Additionally, tropical precipitation and humidity jeopardize delicate electronic circuitry. In response, research consortia are pioneering solar-scavenging photovoltaic wing skins and deploying biodegradable fungal mycelium chassis that decompose naturally should a drone become permanently irretrievable. As these technological synergies mature, autonomous bio-drones will transition from experimental novelties into essential guardians of planetary biodiversity.',
      },
    ],
    questions: [
      {
        id: 27,
        type: 'yes-no-not-given',
        prompt: 'Tropical forest canopies contain over half of the world’s terrestrial species.',
        correctAnswer: 'Yes',
        explanation: 'Paragraph A confirms: "Forest canopies harbor upwards of fifty percent of terrestrial plant and animal species".',
        targetParagraph: 'A',
      },
      {
        id: 28,
        type: 'yes-no-not-given',
        prompt: 'Standard commercial drones fly reliably in dense forest canopies without propeller guards.',
        correctAnswer: 'No',
        explanation: 'Paragraph B highlights that standard commercial drones have severe limitations because their unshielded blades entangle easily in twigs and lianas.',
        targetParagraph: 'B',
      },
      {
        id: 29,
        type: 'yes-no-not-given',
        prompt: 'Event-based neuromorphic sensors capture images in fixed 30-frames-per-second intervals.',
        correctAnswer: 'No',
        explanation: 'Paragraph C states that unlike conventional cameras that produce frames at 30 or 60 Hz, event-based neuromorphic sensors record asynchronous illumination changes at microsecond resolution.',
        targetParagraph: 'C',
      },
      {
        id: 30,
        type: 'yes-no-not-given',
        prompt: 'Costa Rican research teams received more financial support than researchers in Borneo.',
        correctAnswer: 'Not Given',
        explanation: 'Paragraph D mentions Costa Rica and Borneo as field test locations, but offers no comparison regarding their financial funding.',
        targetParagraph: 'D',
      },
      {
        id: 31,
        type: 'yes-no-not-given',
        prompt: 'Environmental DNA (eDNA) allows scientists to verify species presence from cellular residue on leaves.',
        correctAnswer: 'Yes',
        explanation: 'Paragraph D notes eDNA collection allows geneticists "to detect endangered species from shedding cells and salivary residue."',
        targetParagraph: 'D',
      },
      {
        id: 32,
        type: 'fill-blank',
        prompt: 'ARL engineers designed drones enclosed in rotating _______ icosahedron cages.',
        instruction: 'Write NO MORE THAN TWO WORDS.',
        correctAnswer: ['carbon-fiber', 'carbon fiber'],
        explanation: 'Paragraph B references compliant, rotating carbon-fiber icosahedron cages.',
        targetParagraph: 'B',
      },
      {
        id: 33,
        type: 'fill-blank',
        prompt: 'The drone visual sensors replicate the compound ommatidia eyes of _______',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['dragonflies', 'dragonfly'],
        explanation: 'Paragraph C states they replicate the compound ommatidia eyes of dragonflies.',
        targetParagraph: 'C',
      },
      {
        id: 34,
        type: 'fill-blank',
        prompt: 'Drone flight speeds can exceed _______ meters per second without GPS.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['8'],
        explanation: 'Paragraph C indicates flight speeds exceeding 8 meters per second.',
        targetParagraph: 'C',
      },
      {
        id: 35,
        type: 'fill-blank',
        prompt: 'Drones use soft robotic micro-spines and _______ adhesive pads to perch on branches.',
        instruction: 'Write ONE WORD ONLY.',
        correctAnswer: ['electrostatic'],
        explanation: 'Paragraph D describes electrostatic adhesive pads.',
        targetParagraph: 'D',
      },
      {
        id: 36,
        type: 'fill-blank',
        prompt: 'Current high-payload micro-drone flight endurance is usually limited to _______ minutes.',
        instruction: 'Write ONE NUMBER ONLY.',
        correctAnswer: ['25'],
        explanation: 'Paragraph E states endurances rarely exceed 25 minutes.',
        targetParagraph: 'E',
      },
      {
        id: 37,
        type: 'multiple-choice',
        prompt: 'Why do drones power down their propulsion motors after perching in the canopy?',
        options: [
          { id: 'A', text: 'To record acoustic vocalizations of wildlife without noise interference' },
          { id: 'B', text: 'To allow internal cooling water to circulate' },
          { id: 'C', text: 'To download satellite navigational maps' },
        ],
        correctAnswer: 'A',
        explanation: 'Paragraph D explains: "powers down its noisy propulsion motors to record baseline acoustic soundscapes... without human disturbance."',
        targetParagraph: 'D',
      },
      {
        id: 38,
        type: 'multiple-choice',
        prompt: 'What biodegradable material is being researched for drone chassis construction in case of loss?',
        options: [
          { id: 'A', text: 'Fungal mycelium' },
          { id: 'B', text: 'Recycled ocean polyethylene' },
          { id: 'C', text: 'Pressed bamboo pulp' },
        ],
        correctAnswer: 'A',
        explanation: 'Paragraph E highlights "deploying biodegradable fungal mycelium chassis".',
        targetParagraph: 'E',
      },
      {
        id: 39,
        type: 'multiple-choice',
        prompt: 'Which creature’s folding wing kinematics inspired drone design at ARL?',
        options: [
          { id: 'A', text: 'Swifts' },
          { id: 'B', text: 'Hummingbirds' },
          { id: 'C', text: 'Fruit bats' },
        ],
        correctAnswer: 'A',
        explanation: 'Paragraph B explicitly mentions studying "the folding wing kinematics of swifts".',
        targetParagraph: 'B',
      },
      {
        id: 40,
        type: 'fill-blank',
        prompt: 'Acronym for micro-aerial vehicles: _______',
        instruction: 'Write ONE ACRONYM ONLY.',
        correctAnswer: ['MAVs', 'MAV'],
        explanation: 'Paragraph A defines micro-aerial vehicles (MAVs).',
        targetParagraph: 'A',
      },
    ],
  },
];

export const mockWritingTasks: WritingTask[] = [
  {
    id: 'task1',
    title: 'Writing Task 1: Academic Data Report',
    type: 'academic_task1_chart',
    prompt: `The chart below illustrates the proportion of total electricity generated from renewable energy sources (wind, solar, and hydroelectricity) in five European countries between 2015 and 2025.

Summarize the chart by highlighting the main trends, key figures, and notable comparisons across the data.
Minimum length: 150 words.`,
    minimumWords: 150,
    recommendedMinutes: 20,
    chartData: {
      type: 'bar',
      title: 'Renewable Electricity Generation (% of total output, 2015 vs 2025)',
      unit: '% of total electricity',
      labels: ['Germany', 'Sweden', 'Spain', 'United Kingdom', 'Italy'],
      datasets: [
        {
          label: '2015 Actual',
          data: [31, 57, 35, 25, 33],
          color: '#3b82f6',
        },
        {
          label: '2025 Projected/Actual',
          data: [52, 74, 58, 48, 46],
          color: '#10b981',
        },
      ],
    },
  },
  {
    id: 'task2',
    title: 'Writing Task 2: Discursive Academic Essay',
    type: 'academic_task2_essay',
    prompt: `In recent years, the rapid advancement of artificial intelligence and telecommuting technologies has led many organizations to replace traditional office-based work with remote working models.

Some people believe that this trend erodes workplace collaboration and organizational culture, while others argue that it significantly enhances employee well-being, productivity, and work-life balance.

Discuss both views and give your own opinion. Support your argument with clear reasoning and specific examples drawn from your reading, study, or everyday experience.

Minimum length: 250 words.`,
    minimumWords: 250,
    recommendedMinutes: 40,
  },
];

export const mockSpeakingQuestions: SpeakingQuestion[] = [
  // Part 1
  {
    id: 'p1_q1',
    part: 1,
    topic: 'Hometown & Living Environment',
    question: 'Could you tell me a little bit about your hometown? What do you find most appealing about living there?',
    speakTimeSeconds: 45,
  },
  {
    id: 'p1_q2',
    part: 1,
    topic: 'Daily Habits & Work/Study',
    question: 'Do you prefer working or studying early in the morning or late at night? Why does that suit you better?',
    speakTimeSeconds: 45,
  },
  {
    id: 'p1_q3',
    part: 1,
    topic: 'Reading Habits & Modern Media',
    question: 'How often do you read books, and do you prefer physical paper books or reading digitally on a screen?',
    speakTimeSeconds: 45,
  },
  // Part 2 Cue Card
  {
    id: 'p2_cue_card',
    part: 2,
    topic: 'A Significant Personal Achievement',
    question: 'Describe a challenging project or goal you successfully accomplished.',
    bulletPoints: [
      'What the project or goal was',
      'When you undertook it and what obstacles you encountered',
      'Who supported or collaborated with you (if anyone)',
      'And explain why this achievement was meaningful or pivotal for you',
    ],
    prepTimeSeconds: 60,
    speakTimeSeconds: 120,
  },
  // Part 3
  {
    id: 'p3_q1',
    part: 3,
    topic: 'Societal Metrics of Success',
    question: 'In modern society, why do many cultures tend to measure personal success predominantly through material wealth rather than personal contentment or community contribution?',
    speakTimeSeconds: 60,
  },
  {
    id: 'p3_q2',
    part: 3,
    topic: 'Education and Resilience',
    question: 'How can educational institutions better prepare young people to embrace constructive failure and develop long-term perseverance?',
    speakTimeSeconds: 60,
  },
  {
    id: 'p3_q3',
    part: 3,
    topic: 'Technology and Collaboration',
    question: 'Has digital connectivity made it easier or more challenging for diverse international teams to achieve complex collective goals?',
    speakTimeSeconds: 60,
  },
];
