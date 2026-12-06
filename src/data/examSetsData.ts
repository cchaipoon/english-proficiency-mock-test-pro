import {
  ListeningSection,
  ReadingPassage,
  WritingTask,
  SpeakingQuestion,
  ExamSetSummary,
  IELTSExamSet,
  ExamDifficulty,
} from '../types';
import {
  mockListeningSections,
  mockReadingPassages,
  mockWritingTasks,
  mockSpeakingQuestions,
} from './mockData';
import {
  getAllGeneralTrainingSummaries,
  getGeneralTrainingSummary,
  getGeneralTrainingExamSet,
} from './generalTrainingSetsData';
import {
  ACADEMIC_SET_COUNT,
  TOTAL_SET_COUNT,
  clampExamSetId,
  isGeneralTrainingSetId,
  padTestNumber,
} from '../config/examCatalogConfig';

// Thematic seeds and descriptors for all 500 Academic practice tests
interface RawSetSpec {
  title: string;
  difficulty: ExamDifficulty;
  topics: string[];
  listeningTopic: string;
  readingTopic: string;
  writingTopic: string;
  speakingTopic: string;
  // Specific details for realistic generation
  l1Title: string;
  l1Context: string;
  l1Speaker1: string;
  l1Speaker2: string;
  l2Title: string;
  l2Context: string;
  l3Title: string;
  l3Context: string;
  l4Title: string;
  l4Context: string;
  r1Title: string;
  r1Subject: string;
  r2Title: string;
  r2Subject: string;
  r3Title: string;
  r3Subject: string;
  w1Title: string;
  w1Unit: string;
  w1Labels: string[];
  w1Datasets: { label: string; data: number[]; color: string }[];
  w2Prompt: string;
  sp1Topic: string;
  sp2CueCard: { topic: string; prompt: string; bullets: string[] };
  sp3Topic: string;
}

// 100 comprehensive test profiles spanning Practice Volumes 1 to 25
export const RAW_SET_SPECS: RawSetSpec[] = [
  // 1: Existing mock data
  {
    title: 'Optical Atomic Clocks, Bio-Drones & Environmental Science',
    difficulty: 'Standard',
    topics: ['Optical Atomic Clocks', 'Bio-inspired Robotics', 'Biophilic Architecture', 'Wetland Conservation'],
    listeningTopic: 'Community Arts Registration & Biophilic Architecture',
    readingTopic: 'Optical Lattice Atomic Clocks, Multilingualism & Canopy Micro-Drones',
    writingTopic: 'European Renewable Energy Generation Trends (2015-2025)',
    speakingTopic: 'Personal Achievements, Modern Media & Societal Success',
    l1Title: 'Community Center Workshop Registration',
    l1Context: 'A conversation between a resident and a coordinator.',
    l1Speaker1: 'Clara',
    l1Speaker2: 'Julian',
    l2Title: 'Riverside Heritage & Nature Reserve Guide',
    l2Context: 'Senior ranger address to new volunteer wardens.',
    l3Title: 'Microplastics Field Research Supervision',
    l3Context: 'Postgraduate tutorial discussing microplastic density separation.',
    l4Title: 'Biophilic Architecture & Urban Well-Being',
    l4Context: 'Academic guest lecture on living green infrastructure.',
    r1Title: 'The Architecture of Optical Lattice Atomic Clocks',
    r1Subject: 'Laser-trapped optical strontium lattices and frequency combs for precision timekeeping.',
    r2Title: 'Sub-Canopy Robotic Exploration & Bio-Drones',
    r2Subject: 'Micro-aerial vehicles navigating rainforest biomes.',
    r3Title: 'Biophilic Urbanism & Sustainable Megacities',
    r3Subject: 'Architectural psychology and urban heat mitigation.',
    w1Title: 'Renewable Electricity Generation in Europe',
    w1Unit: '% of total generation',
    w1Labels: ['Germany', 'Sweden', 'Spain', 'United Kingdom', 'Italy'],
    w1Datasets: [
      { label: '2015 Actual', data: [31, 57, 35, 25, 33], color: '#3b82f6' },
      { label: '2025 Projected', data: [52, 74, 58, 48, 46], color: '#10b981' },
    ],
    w2Prompt: 'Discuss remote working versus traditional office models in terms of productivity and workplace culture.',
    sp1Topic: 'Hometown & Daily Habits',
    sp2CueCard: {
      topic: 'A Significant Personal Achievement',
      prompt: 'Describe a challenging project or goal you successfully accomplished.',
      bullets: ['What the goal was', 'Obstacles encountered', 'Who assisted you', 'Why it was meaningful'],
    },
    sp3Topic: 'Societal Metrics of Success',
  },
  // 2
  {
    title: 'Hydrothermal Vents, Geothermal Power & Ancient Metallurgy',
    difficulty: 'Challenging',
    topics: ['Deep Ocean Ecosystems', 'Geothermal Power', 'Early Bronze Metallurgy', 'Ocean Acidification'],
    listeningTopic: 'Geothermal Plant Tour & Submersible Expedition Planning',
    readingTopic: 'Abyssal Hydrothermal Chimneys & Chalcolithic Copper Smelting',
    writingTopic: 'Global Geothermal Capacity by Region (2010 vs 2024)',
    speakingTopic: 'Science Education, Marine Protection & Environmental Choices',
    l1Title: 'Geothermal Visitor Center Excursion Booking',
    l1Context: 'A student organizing an educational field visit to a geothermal plant.',
    l1Speaker1: 'Elena',
    l1Speaker2: 'Marcus',
    l2Title: 'Volcanic Island Biosphere Reserve Orientation',
    l2Context: 'Ranger briefing regarding caldera walking paths and sulfur vents.',
    l3Title: 'Submarine Metalliferous Sediment Analysis',
    l3Context: 'Marine geology students reviewing deep sea dredge samples.',
    l4Title: 'Extremophile Bioenergetics at Hydrothermal Chimneys',
    l4Context: 'University lecture on chemosynthetic bacteria utilizing hydrogen sulfide.',
    r1Title: 'Ancient Copper Metallurgy in the Levant',
    r1Subject: 'Arsenical copper smelting kilns in the Chalcolithic Faynan basin.',
    r2Title: 'Ocean Acidification and Benthic Calcifiers',
    r2Subject: 'Aragonite saturation states impacting deep water cold corals.',
    r3Title: 'Supercritical Geothermal Wells: Deep Earth Thermodynamics',
    r3Subject: 'Drilling through volcanic bedrock to access superheated reservoir fluid.',
    w1Title: 'Geothermal Power Installed Capacity (MW)',
    w1Unit: 'Megawatts (MW)',
    w1Labels: ['United States', 'Indonesia', 'Philippines', 'Turkey', 'New Zealand'],
    w1Datasets: [
      { label: '2014', data: [3450, 1340, 1870, 410, 890], color: '#f59e0b' },
      { label: '2024', data: [3980, 2410, 1935, 1690, 1040], color: '#ef4444' },
    ],
    w2Prompt: 'Some scientists argue that deep-sea mineral mining is essential for green technology, while conservationists argue it causes irreversible damage. Discuss both views and give your opinion.',
    sp1Topic: 'Geography & Local Nature',
    sp2CueCard: {
      topic: 'A Memorable Natural Place',
      prompt: 'Describe an impressive natural landscape or body of water you have visited.',
      bullets: ['Where it was located', 'When you went there', 'What features made it unique', 'How you felt being there'],
    },
    sp3Topic: 'Balancing Industrial Resource Extraction and Conservation',
  },
  // 3
  {
    title: 'Cognitive Linguistics, Bilingualism & Glacial Geomorphology',
    difficulty: 'Advanced Academic',
    topics: ['Language Acquisition', 'Alpine Paleoclimatology', 'Neuroplasticity', 'Glacial Striations'],
    listeningTopic: 'Language Immersion Nursery Registration & Glaciology Lab',
    readingTopic: 'The Sapir-Whorf Hypothesis & Quaternary Glacial Cycles',
    writingTopic: 'Second Language Proficiency Scores across Age Groups',
    speakingTopic: 'Languages, Communication & Cultural Preservation',
    l1Title: 'Bilingual Language Academy Enrollment',
    l1Context: 'Parent inquiring about early immersion kindergarten fees and curriculum.',
    l1Speaker1: 'Sophie',
    l1Speaker2: 'David',
    l2Title: 'Alpine Glaciology Museum Audio Guide',
    l2Context: 'Audio tour of glacial erratics, moraines, and ice-core archives.',
    l3Title: 'Syntactic Processing in Early Bilinguals',
    l3Context: 'Undergraduates analyzing fMRI brain activation data in bilingual children.',
    l4Title: 'The Dynamics of Polar Cryosphere Disintegration',
    l4Context: 'Academic lecture examining basal meltwater lubrication beneath continental ice sheets.',
    r1Title: 'Linguistic Relativity and Spatial Cognition',
    r1Subject: 'How absolute versus egocentric coordinate languages affect spatial memory.',
    r2Title: 'Dating Ancient Ice: Glaciochemical Ice-Core Analysis',
    r2Subject: 'Trapped atmospheric bubbles preserving isotope records across 800,000 years.',
    r3Title: 'Critical Periods in Second Language Phonology',
    r3Subject: 'Neural pruning and auditory perceptual narrowing during infancy.',
    w1Title: 'Foreign Language Fluency Acquisition Rates by Starting Age',
    w1Unit: 'Proficiency Score (out of 100)',
    w1Labels: ['Ages 4-7', 'Ages 8-11', 'Ages 12-15', 'Ages 16-20', 'Ages 21+'],
    w1Datasets: [
      { label: 'Phonology (Accent)', data: [94, 82, 64, 48, 36], color: '#8b5cf6' },
      { label: 'Syntax & Lexicon', data: [88, 89, 85, 78, 72], color: '#06b6d4' },
    ],
    w2Prompt: 'With the dominance of global lingua francas like English, many minority languages face extinction. Should governments spend public funds to revive dying indigenous languages? Discuss.',
    sp1Topic: 'Languages & Reading',
    sp2CueCard: {
      topic: 'A Skill You Learned Through Immersion',
      prompt: 'Describe a skill or subject you learned outside a traditional classroom.',
      bullets: ['What the skill was', 'How you began learning it', 'What difficulties you tackled', 'Why this approach worked for you'],
    },
    sp3Topic: 'Global Communication and Cultural Homogenization',
  },
  // 4
  {
    title: 'Space Debris Remediation & Satellite Orbital Mechanics',
    difficulty: 'Challenging',
    topics: ['Orbital Mechanics', 'Low Earth Orbit Debris', 'Space Law', 'Robotic Grapplers'],
    listeningTopic: 'Observatory Public Nights & Satellite Tracking Project',
    readingTopic: 'Kessler Syndrome & Laser De-orbiting Technologies',
    writingTopic: 'Active Satellites vs Catalogued Orbital Debris (2000-2024)',
    speakingTopic: 'Space Exploration, Science Funding & International Cooperation',
    l1Title: 'Stargazing Observatory Tour & Telescope Session',
    l1Context: 'Amateur astronomer booking an observation session and lens rental.',
    l1Speaker1: 'Rachel',
    l1Speaker2: 'Keith',
    l2Title: 'Aerospace Heritage Center Walkthrough',
    l2Context: 'Curator giving an overview of the historic rocket testing gallery.',
    l3Title: 'Electro-dynamic Tether Experimentation',
    l3Context: 'Engineering students debating electromagnetic tether decay rates.',
    l4Title: 'Orbital Congestion in Low Earth Orbit',
    l4Context: 'Guest lecture on international space debris collision avoidance protocols.',
    r1Title: 'Tracking the Invisible Swarm: Space Debris in LEO',
    r1Subject: 'Radar detection of hypervelocity paint flecks and rocket upper stages.',
    r2Title: 'Active Debris Removal: Harpoons, Nets, and Lasers',
    r2Subject: 'Robotic captures and atmospheric re-entry burnup technologies.',
    r3Title: 'The Outer Space Treaty and Orbital Property Rights',
    r3Subject: 'Legal liabilities of collisions in sovereign orbital trajectories.',
    w1Title: 'Tracked Space Objects in Orbit (2000 vs 2024)',
    w1Unit: 'Thousands of Catalogued Objects',
    w1Labels: ['LEO (<2000km)', 'MEO (Navigational)', 'GEO (Geostationary)', 'Graveyard Orbit'],
    w1Datasets: [
      { label: '2000', data: [8.5, 1.2, 1.8, 0.6], color: '#6366f1' },
      { label: '2024', data: [27.4, 3.8, 4.9, 2.1], color: '#ec4899' },
    ],
    w2Prompt: 'Billions are spent each year on space exploration while urgent problems like poverty and climate change exist on Earth. Should governments prioritize space science or terrestrial problems?',
    sp1Topic: 'Technology & the Night Sky',
    sp2CueCard: {
      topic: 'A Scientific Discovery That Fascinated You',
      prompt: 'Describe a scientific discovery or technological breakthrough you read about.',
      bullets: ['What the discovery was', 'How you found out about it', 'Why it caught your attention', 'What implications it has for humanity'],
    },
    sp3Topic: 'Ethical Frontiers of Technological Advance',
  },
  // 5
  {
    title: 'Urban Heat Islands, Cool Roofs & Microclimatic Engineering',
    difficulty: 'Standard',
    topics: ['Urban Climatology', 'High-Albedo Materials', 'Permeable Pavements', 'Tree Canopies'],
    listeningTopic: 'City Sustainability Council Consultation & Urban Greening',
    readingTopic: 'Albedo Modification in Megacities & Thermal Remote Sensing',
    writingTopic: 'Surface Temperature Differentials in Dense Urban Zones',
    speakingTopic: 'Urban Life, Neighborhoods & Public Green Spaces',
    l1Title: 'Community Solar Panel Cooperative Registration',
    l1Context: 'Resident calling municipal energy desk about neighborhood solar incentives.',
    l1Speaker1: 'Hannah',
    l1Speaker2: 'Liam',
    l2Title: 'Eco-District Guided Cycling Tour',
    l2Context: 'Tour guide explaining urban water retention ponds and cool pavements.',
    l3Title: 'Urban Microclimate Modeling Dissertation',
    l3Context: 'Student reviewing computational fluid dynamics simulations with faculty mentor.',
    l4Title: 'Thermal Inertia of Concrete Canyon Geometries',
    l4Context: 'Lecture on radiation trapping between high-rise buildings at night.',
    r1Title: 'Mitigating the Nocturnal Urban Heat Island Effect',
    r1Subject: 'Evaporative cooling through street trees and reflective white roofing.',
    r2Title: 'Permeable Pavement Hydraulics and Ground Infiltration',
    r2Subject: 'Porous asphalt recharging local aquifers and reducing runoff temperatures.',
    r3Title: 'Urban Wind Corridors and Natural Ventilation Planning',
    r3Subject: 'Architectural setback zoning to channel maritime breezes into inner city districts.',
    w1Title: 'Peak Summer Surface Temperatures Across Urban Land Uses',
    w1Unit: 'Degrees Celsius (°C)',
    w1Labels: ['Asphalt Car Park', 'Traditional Dark Roof', 'Cool White Roof', 'Shaded Tree Lawn', 'Park Water Body'],
    w1Datasets: [
      { label: 'Midday Surface Temp', data: [58, 64, 34, 27, 24], color: '#f97316' },
      { label: 'Ambient Air Temp at 2m', data: [37, 38, 31, 29, 28], color: '#0ea5e9' },
    ],
    w2Prompt: 'Some urban planners believe modern cities should prioritize high-density skyscrapers to prevent suburban sprawl, while others argue low-density garden cities are healthier. Discuss both views.',
    sp1Topic: 'Parks, City Life & Seasons',
    sp2CueCard: {
      topic: 'A Public Park or Garden You Enjoy',
      prompt: 'Describe a public park, botanical garden, or natural space in a town.',
      bullets: ['Where it is located', 'What features it has', 'How often you visit', 'Why it is important for residents'],
    },
    sp3Topic: 'Quality of Urban Life and Human Well-being',
  },
  // 6
  {
    title: 'Paleoclimatology, Antarctic Ice & Southern Ocean Dynamics',
    difficulty: 'Advanced Academic',
    topics: ['Ice-Core Records', 'Circumpolar Currents', 'Diatom Microfossils', 'Abrupt Climate Change'],
    listeningTopic: 'Polar Research Vessel Volunteer Induction',
    readingTopic: 'EPICA Dome C Ice Core & Subglacial Lake Vostok',
    writingTopic: 'Antarctic Sea Ice Extent Anomalies (2012-2024)',
    speakingTopic: 'Extreme Environments, Exploration & Climate Research',
    l1Title: 'Polar Exhibition Volunteer Application',
    l1Context: 'Applicant enrolling for guide duties at the National Maritime Polar Gallery.',
    l1Speaker1: 'Karen',
    l1Speaker2: 'Tobias',
    l2Title: 'Antarctic Research Base Life Orientation',
    l2Context: 'Logistics coordinator briefing new station staff on winter isolation rules.',
    l3Title: 'Subglacial Lake Microbial Ecology',
    l3Context: 'Postgraduates analyzing sterile hot-water drilling sediment vials.',
    l4Title: 'The Antarctic Circumpolar Current: Ocean Heat Conveyor',
    l4Context: 'Oceanography lecture explaining wind-driven upwelling and carbon drawdown.',
    r1Title: 'The Epica Dome C Core: 800,000 Years of Atmospheric History',
    r1Subject: 'Deuterium isotopic ratios revealing Milankovitch glacial cycles.',
    r2Title: 'Subglacial Lake Vostok: Life in Perpetual Dark',
    r2Subject: 'Accretion ice analysis showing active extremophile bacteria beneath 4km of ice.',
    r3Title: 'The Thwaites Glacier and West Antarctic Marine Ice Sheet Instability',
    r3Subject: 'Retrograde bed slopes and warm circumpolar deep water intrusion.',
    w1Title: 'Average Antarctic Winter Sea Ice Extent (Million km²)',
    w1Unit: 'Million square kilometers',
    w1Labels: ['Ross Sea', 'Weddell Sea', 'Bellingshausen', 'Indian Ocean Sector', 'Amundsen Sea'],
    w1Datasets: [
      { label: '2012 Peak', data: [4.2, 5.1, 2.3, 3.8, 2.7], color: '#38bdf8' },
      { label: '2024 Recent', data: [3.4, 4.2, 1.7, 3.1, 1.9], color: '#f43f5e' },
    ],
    w2Prompt: 'Scientific expeditions to polar regions consume enormous resources and create carbon emissions. Are polar scientific research programs justified given modern remote sensing satellites? Discuss.',
    sp1Topic: 'Cold Weather & Travel',
    sp2CueCard: {
      topic: 'An Adventurous Journey You Would Like to Take',
      prompt: 'Describe an adventurous trip to an unusual or remote destination you want to make.',
      bullets: ['Where you want to go', 'How you would travel there', 'What preparations you would need', 'Why this journey appeals to you'],
    },
    sp3Topic: 'Limits of Human Exploration and Environmental Ethics',
  },
  // 7
  {
    title: 'Medieval Agriculture, Crop Rotations & Soil Microbiomes',
    difficulty: 'Standard',
    topics: ['Three-Field System', 'Nitrogen Fixation', 'Heavy Wheeled Plow', 'Mycorrhizal Fungi'],
    listeningTopic: 'Heritage Farming Living Museum Tour Booking',
    readingTopic: 'The Heavy Moldboard Plow and Medieval Demographic Growth',
    writingTopic: 'Crop Yields per Hectare Across Historical Eras',
    speakingTopic: 'Food, Farming & Culinary Traditions',
    l1Title: 'Heritage Organic Orchard Apprenticeship',
    l1Context: 'Inquiry about weekend orchard pruning and heritage apple grafting.',
    l1Speaker1: 'Gemma',
    l1Speaker2: 'Callum',
    l2Title: 'Open-Air Agricultural Museum Field Guide',
    l2Context: 'Historian describing medieval strip farming and common pastures.',
    l3Title: 'Soil Nitrogen Replenishment via Leguminous Crops',
    l3Context: 'Agronomy students measuring rhizobia nodule formation in field trials.',
    l4Title: 'The Agrarian Revolution of the High Middle Ages',
    l4Context: 'Economic history lecture on the shift from two-field to three-field crop rotation.',
    r1Title: 'The Moldboard Plow: Transforming the European Landscape',
    r1Subject: 'How heavy iron plows unlocked dense clay soils of northern river valleys.',
    r2Title: 'Mycorrhizal Symbiosis: Soil Fungal Networks in Ancient Soils',
    r2Subject: 'Phosphorus nutrient exchange between fungal hyphae and cereal roots.',
    r3Title: 'Communal Field Systems and Collective Risk Management',
    r3Subject: 'Open-field strip allocation spreading weather and pest risks among peasants.',
    w1Title: 'Grain Yield Ratios (Grain Harvested per Seed Sown, 1200-1900)',
    w1Unit: 'Ratio (Seeds harvested per seed planted)',
    w1Labels: ['Wheat (1300)', 'Wheat (1500)', 'Wheat (1750)', 'Wheat (1850)', 'Modern (1950)'],
    w1Datasets: [
      { label: 'England', data: [3.8, 5.2, 9.1, 15.4, 28.0], color: '#ca8a04' },
      { label: 'France', data: [3.4, 4.6, 7.8, 12.6, 24.5], color: '#16a34a' },
    ],
    w2Prompt: 'Modern commercial agriculture uses synthetic fertilizers and pesticides to feed billions, but damages soil health. Should the world transition fully to organic farming methods? Discuss.',
    sp1Topic: 'Food, Cooking & Local Markets',
    sp2CueCard: {
      topic: 'A Traditional Meal or Culinary Experience',
      prompt: 'Describe a memorable traditional dish or meal you enjoyed.',
      bullets: ['What the food was', 'Where and with whom you ate it', 'How it was prepared', 'Why you found it special'],
    },
    sp3Topic: 'Sustainable Food Production and Future Nutrition',
  },
  // 8
  {
    title: 'High-Speed Rail Biomimicry & Aerodynamic Noise Control',
    difficulty: 'Challenging',
    topics: ['Shinkansen Design', 'Kingfisher Beak Dynamics', 'Tunnel Boom Mitigation', 'Pantograph Acoustics'],
    listeningTopic: 'Transit Authority Public Consultation on High-Speed Rail',
    readingTopic: 'Biomimetic Engineering in Shinkansen 500 Series & Owl Feathers',
    writingTopic: 'High-Speed Rail Ridership vs Domestic Air Travel (2010-2024)',
    speakingTopic: 'Public Transport, Commuting & Sustainable Travel',
    l1Title: 'Intercity Rail Pass Customer Service',
    l1Context: 'Passenger reserving sleeping compartments on the Caledonian sleeper line.',
    l1Speaker1: 'Beatrice',
    l1Speaker2: 'Simon',
    l2Title: 'Railway Heritage Museum Sound Exhibit',
    l2Context: 'Exhibition talk on acoustic baffling along high-speed viaducts.',
    l3Title: 'Computational Aerodynamics of Bullet Train Noses',
    l3Context: 'Fluid dynamics students comparing kingfisher bill geometries.',
    l4Title: 'Micro-Pressure Wave Generation in High-Speed Rail Tunnels',
    l4Context: 'Engineering lecture on atmospheric compression waves and tunnel mouth mufflers.',
    r1Title: 'Eiji Nakatsu and the Kingfisher: Biomimicry in Rail Transit',
    r1Subject: 'Redesigning train nose cones based on kingfisher hydrodynamic diving profiles.',
    r2Title: 'Serrated Owl Plumes and Silent Pantograph Design',
    r2Subject: 'Micro-serrations on trailing feathers eliminating vortex shedding noise.',
    r3Title: 'Decarbonizing Regional Transit: High-Speed Rail vs Short-Haul Aviation',
    r3Subject: 'Life-cycle emissions analysis of electrified rail corridors versus turboprops.',
    w1Title: 'Passenger Travel Share on London-to-Edinburgh Route (2010-2024)',
    w1Unit: '% of total passenger journeys',
    w1Labels: ['2010', '2014', '2018', '2022', '2024'],
    w1Datasets: [
      { label: 'Electrified High-Speed Rail', data: [42, 51, 61, 72, 78], color: '#2563eb' },
      { label: 'Domestic Air Travel', data: [58, 49, 39, 28, 22], color: '#dc2626' },
    ],
    w2Prompt: 'Governments should invest public money primarily in intercity high-speed railways rather than expanding airports and highways. To what extent do you agree or disagree?',
    sp1Topic: 'Transport & Daily Commuting',
    sp2CueCard: {
      topic: 'A Memorable Train or Road Journey',
      prompt: 'Describe an enjoyable long journey you made by train, bus, or car.',
      bullets: ['Where you traveled to', 'How long the journey took', 'What scenery you saw', 'Why you enjoyed this journey'],
    },
    sp3Topic: 'The Future of Sustainable Mobility and Urban Planning',
  },
];

// Helper to deterministically fill the 500 Academic sets catalog (Practice Volumes 1 to 125)
function generate500SetCatalog(): RawSetSpec[] {
  const catalog: RawSetSpec[] = [...RAW_SET_SPECS];

  const domainThemes = [
    {
      theme: 'Deep Sea Hydrothermal Ecology',
      disc: 'Oceanography',
      r1: 'Benthic Chemosynthesis',
      r2: 'Cold Seep Tubeworms',
      r3: 'Deep Ocean Manganese Nodules',
      wPrompt: 'Deep sea mineral exploration should be paused until environmental impact is fully quantified.',
    },
    {
      theme: 'Quantum Optics & Cryptography',
      disc: 'Physics',
      r1: 'Quantum Key Distribution',
      r2: 'Optical Lattice Clocks',
      r3: 'Single-Photon Fiber Networks',
      wPrompt: 'Automated AI encryption could undermine national surveillance and security apparatuses.',
    },
    {
      theme: 'Ancient Mesoamerican Obsidian Trade',
      disc: 'Archaeology',
      r1: 'Teotihuacan Blade Workshops',
      r2: 'X-Ray Fluorescence Provenance',
      r3: 'Ritual Exchange Networks',
      wPrompt: 'Artifacts excavated from archaeological sites should always remain in their country of origin.',
    },
    {
      theme: 'Sleep Architecture & Memory Consolidation',
      disc: 'Neuroscience',
      r1: 'Slow-Wave Sleep Spindles',
      r2: 'Synaptic Homeostasis Hypothesis',
      r3: 'Circadian Rhythm Gene Expression',
      wPrompt: 'Schools and workplaces should delay start times to align with human circadian rhythms.',
    },
    {
      theme: 'Acoustic Ecology & Cetacean Communication',
      disc: 'Marine Biology',
      r1: 'Sperm Whale Coda Dialects',
      r2: 'Anthropogenic Shipping Noise',
      r3: 'Low-Frequency Active Sonar Impacts',
      wPrompt: 'Commercial maritime shipping should be legally restricted in recognized marine mammal sanctuaries.',
    },
    {
      theme: 'Vertical Agronomy & Closed-Loop Aeroponics',
      disc: 'Agricultural Science',
      r1: 'Nutrient Film Hydroponic Optimization',
      r2: 'Spectral LED Wavelengths in Crop Yield',
      r3: 'Life-Cycle Energy Balances of Indoor Farms',
      wPrompt: 'Vertical farms will soon render traditional field farming obsolete in major metropolitan areas.',
    },
    {
      theme: 'Desert Geomorphology & Sand Dune Dynamics',
      disc: 'Geology',
      r1: 'Barchan Dune Migration Mechanics',
      r2: 'Desert Pavement and Ventifacts',
      r3: 'Combating Desertification in the Sahel',
      wPrompt: 'Afforestation projects in arid zones do more ecological harm than good by depleting groundwater.',
    },
    {
      theme: 'Avian Navigation & Quantum Magnetoreception',
      disc: 'Zoology',
      r1: 'Cryptochrome Photoreceptors in Avian Eyes',
      r2: 'Earth Magnetic Inversion Navigation',
      r3: 'Light Pollution Disrupting Migratory Flyways',
      wPrompt: 'Cities must enforce mandatory nocturnal blackout policies during seasonal bird migrations.',
    },
    {
      theme: 'Renaissance Cartography & Navigational Chronometers',
      disc: 'History of Science',
      r1: 'The Portolan Chart Revolution',
      r2: 'Optical Chronometers and Satellite Positioning',
      r3: 'Mercator Distortion in Maritime Empires',
      wPrompt: 'Digital GPS reliance has fundamentally eroded human natural spatial reasoning and orientation skills.',
    },
    {
      theme: 'Synthetic Biology & Engineered Biosensors',
      disc: 'Biotechnology',
      r1: 'Bacterial CRISPR-Cas Environmental Sensors',
      r2: 'Microbial Heavy Metal Remediation',
      r3: 'Biosafety Biocontainment Kill Switches',
      wPrompt: 'Genetically modified microorganisms should never be released into open natural waterways.',
    },
    {
      theme: 'Coral Reef Symbiosis & Thermal Bleaching',
      disc: 'Marine Ecology',
      r1: 'Zooxanthellae Algal Photosymbiosis',
      r2: 'Assisted Evolution of Heat-Tolerant Corals',
      r3: 'Reef Acoustic Enrichment & Larval Recruitment',
      wPrompt: 'Active genetic intervention in wild coral reefs carries unacceptable ecological risks.',
    },
    {
      theme: 'Behavioral Economics & Algorithmic Markets',
      disc: 'Economics',
      r1: 'Cognitive Biases in Household Savings',
      r2: 'High-Frequency Trading Volatility',
      r3: 'Nudge Architecture in Public Policy',
      wPrompt: 'Governments should use behavioral nudges rather than strict financial penalties to shape public habits.',
    },
    {
      theme: 'Paleobotany & Ancient Forest Ecosystems',
      disc: 'Earth Sciences',
      r1: 'Fossilized Pollen Stratigraphy',
      r2: 'Carboniferous Coal Swamp Atmospheres',
      r3: 'Stomatal Density as a Paleoclimate Proxy',
      wPrompt: 'Studying prehistoric extinction events offers more practical insight than modern climate modeling alone.',
    },
    {
      theme: 'Grid-Scale Battery Storage & Microgrids',
      disc: 'Energy Engineering',
      r1: 'Solid-State Sodium-Ion Electrolytes',
      r2: 'Pumped Hydroelectric Topography',
      r3: 'Decentralized Peer-to-Peer Energy Grids',
      wPrompt: 'Neighborhood microgrids will eventually replace centralized national power utilities.',
    },
    {
      theme: 'Cognitive Ergonomics & Human-Machine Interfaces',
      disc: 'Applied Psychology',
      r1: 'Attention Tunneling in Cockpit Displays',
      r2: 'Haptic Feedback in Surgical Robotics',
      r3: 'Automation Complacency in Autonomous Vehicles',
      wPrompt: 'Over-reliance on automated warning systems reduces human situational awareness in critical professions.',
    },
    {
      theme: 'Urban Acoustics & Soundscape Restoration',
      disc: 'Architectural Engineering',
      r1: 'Metamaterial Acoustic Barriers',
      r2: 'Psychoacoustics of Public Plazas',
      r3: 'Vegetated Facade Noise Attenuation',
      wPrompt: 'Urban noise pollution should be regulated as strictly as industrial air pollution.',
    },
    {
      theme: 'Mycelium Composites & Circular Biomaterials',
      disc: 'Materials Science',
      r1: 'Fungal Hyphae Structural Binding',
      r2: 'Biodegradable Acoustic Insulation Panels',
      r3: 'Industrial Composting Lifecycles',
      wPrompt: 'Construction regulations should require biodegradable structural alternatives for temporary buildings.',
    },
    {
      theme: 'Ancient Silk Road Hydrology & Qanat Engineering',
      disc: 'Historical Engineering',
      r1: 'Gravity-Fed Subterranean Aqueducts',
      r2: 'Oasis Microclimate Maintenance',
      r3: 'Communal Water-Rights Governance',
      wPrompt: 'Traditional low-energy irrigation techniques should be revived alongside modern desalination plants.',
    },
    {
      theme: 'Epigenetics & Nutritional Developmental Plasticity',
      disc: 'Molecular Biology',
      r1: 'DNA Methylation Biomarkers',
      r2: 'Transgenerational Metabolic Adaptation',
      r3: 'Gut Microbiome-Brain Axis Signaling',
      wPrompt: 'Preventive public nutrition programs should receive greater funding than pharmaceutical treatments.',
    },
    {
      theme: 'Sub-Surface Planetary Hydrology & Icy Moons',
      disc: 'Planetary Science',
      r1: 'Tidal Heating in Europa’s Subsurface Ocean',
      r2: 'Cryovolcanic Plume Spectroscopy',
      r3: 'Planetary Protection Sterilization Standards',
      wPrompt: 'Strict planetary contamination protocols should outweigh the urgency of searching for extraterrestrial life.',
    },
  ];

  const difficulties: ExamDifficulty[] = ['Standard', 'Challenging', 'Advanced Academic'];
  const speaker1Pool = ['Eleanor', 'Claire', 'Victoria', 'Nadia', 'Priya', 'Hannah', 'Beatrice', 'Isobel'];
  const speaker2Pool = ['Arthur', 'Daniel', 'Marcus', 'Oliver', 'Samuel', 'Owen', 'Julian', 'Callum'];

  for (let i = catalog.length; i < ACADEMIC_SET_COUNT; i++) {
    const themeObj = domainThemes[i % domainThemes.length];
    const diff = difficulties[(i + 1) % difficulties.length];
    const seriesVariant = Math.floor(i / domainThemes.length) + 1;
    const seriesTag = seriesVariant > 1 ? ` (Series ${seriesVariant})` : '';

    catalog.push({
      title: `${themeObj.theme} & ${themeObj.disc}${seriesTag}`,
      difficulty: diff,
      topics: [themeObj.theme, themeObj.r1, themeObj.r2, 'Applied Research'],
      listeningTopic: `${themeObj.theme} Fieldwork & Registration`,
      readingTopic: `${themeObj.r1}, ${themeObj.r2} & ${themeObj.r3}`,
      writingTopic: `Comparative Global Metrics in ${themeObj.disc}`,
      speakingTopic: `Science, Innovation & the Impact of ${themeObj.disc}`,
      l1Title: `${themeObj.theme} Research Center Visitor Registration`,
      l1Context: 'A participant registering for a specialized academic workshop.',
      l1Speaker1: speaker1Pool[i % speaker1Pool.length],
      l1Speaker2: speaker2Pool[i % speaker2Pool.length],
      l2Title: `${themeObj.disc} Field Station Facility Guide`,
      l2Context: 'Facility manager introducing labs, safety protocols, and storage.',
      l3Title: `${themeObj.r1} Experimental Design Tutorial`,
      l3Context: 'Postgraduate students reviewing laboratory trial controls and ethics.',
      l4Title: `Advances in ${themeObj.theme} & Modern Methodologies`,
      l4Context: `University lecture on recent breakthroughs in ${themeObj.disc}.`,
      r1Title: themeObj.r1,
      r1Subject: `Historical developments and experimental methodology in ${themeObj.r1}.`,
      r2Title: themeObj.r2,
      r2Subject: `Empirical observations and data trends regarding ${themeObj.r2}.`,
      r3Title: themeObj.r3,
      r3Subject: `Theoretical paradigms, systemic challenges, and future prospects of ${themeObj.r3}.`,
      w1Title: `International Investment & Output in ${themeObj.disc}`,
      w1Unit: 'Metric Units (index 100 = baseline)',
      w1Labels: ['Sector A', 'Sector B', 'Sector C', 'Sector D', 'Sector E'],
      w1Datasets: [
        { label: '2015 Baseline', data: [35 + ((i * 3) % 25), 45 + ((i * 5) % 20), 55 + ((i * 7) % 20), 30 + ((i * 4) % 25), 60 + ((i * 2) % 20)], color: '#2563eb' },
        { label: '2025 Projected', data: [55 + ((i * 4) % 30), 68 + ((i * 6) % 25), 79 + ((i * 5) % 20), 52 + ((i * 3) % 30), 84 + ((i * 2) % 15)], color: '#059669' },
      ],
      w2Prompt: themeObj.wPrompt,
      sp1Topic: `Interests in ${themeObj.disc} and Academic Studies`,
      sp2CueCard: {
        topic: `An Insightful Scientific Topic: ${themeObj.theme}`,
        prompt: `Describe an interesting talk, book, or article you encountered about ${themeObj.theme}.`,
        bullets: ['What the topic was', 'Where you learned about it', 'What surprised or interested you', 'Why it matters in modern life'],
      },
      sp3Topic: `The Role of ${themeObj.disc} in Societal Progress`,
    });
  }

  return catalog;
}

export const ALL_RAW_SET_SPECS = generate500SetCatalog();

// Memoized summary lists for instant O(1) lookups across 1,000 sets
let cachedAcademicSummaries: ExamSetSummary[] | null = null;
let cachedAllSummaries: ExamSetSummary[] | null = null;

// Bounded cache of materialized Academic IELTSExamSet objects
const MAX_CACHED_ACADEMIC_SETS = 30;
const examSetCache = new Map<number, IELTSExamSet>();

/**
 * Returns summary catalog of all 500 Academic practice test sets (id: 1 to 500)
 */
export function getAcademicExamSetSummaries(): ExamSetSummary[] {
  if (cachedAcademicSummaries) return cachedAcademicSummaries;
  cachedAcademicSummaries = ALL_RAW_SET_SPECS.map((spec, index) => {
    const id = index + 1;
    const volNum = Math.floor((id - 1) / 4) + 1;
    const testInVol = ((id - 1) % 4) + 1;
    const padId = padTestNumber(id);

    return {
      id,
      track: 'Academic',
      academicNumber: id,
      title: `Academic Mock Test ${padId}: ${spec.title}`,
      code: `ACAD-SET-${padId}`,
      volume: `Practice Vol ${volNum} • Test ${testInVol}`,
      difficulty: spec.difficulty,
      focusTopics: spec.topics,
      listeningTopic: spec.listeningTopic,
      readingTopic: spec.readingTopic,
      writingTopic: spec.writingTopic,
      speakingTopic: spec.speakingTopic,
    };
  });
  return cachedAcademicSummaries;
}

/**
 * Returns summary catalog of all 1,000 practice test sets (500 Academic + 500 General Training)
 */
export function getAllExamSetSummaries(): ExamSetSummary[] {
  if (cachedAllSummaries) return cachedAllSummaries;
  const academic = getAcademicExamSetSummaries();
  const general = getAllGeneralTrainingSummaries();
  cachedAllSummaries = [...academic, ...general];
  return cachedAllSummaries;
}

/**
 * Check if a test set ID corresponds to General Training (501 to 1000)
 */
export function isGeneralTrainingSet(id: number): boolean {
  return isGeneralTrainingSetId(id);
}

/**
 * Get summary metadata for a specific exam set (id: 1 to 1000)
 */
export function getExamSetSummary(id: number): ExamSetSummary {
  const safeId = clampExamSetId(id);
  if (safeId > ACADEMIC_SET_COUNT) {
    return getGeneralTrainingSummary(safeId);
  }
  const academic = getAcademicExamSetSummaries();
  return academic[safeId - 1] || academic[0];
}

/**
 * Materializes and returns the complete IELTSExamSet (1 to 1000)
 */
export function getExamSet(id: number): IELTSExamSet {
  const safeId = clampExamSetId(id);

  // If General Training (501 to 1000), delegate to General Training generator
  if (safeId > ACADEMIC_SET_COUNT) {
    return getGeneralTrainingExamSet(safeId);
  }

  if (examSetCache.has(safeId)) {
    return examSetCache.get(safeId)!;
  }

  const summary = getExamSetSummary(safeId);
  const specIndex = safeId - 1;
  const spec = ALL_RAW_SET_SPECS[specIndex];

  // For set 1, return the rich hand-crafted test from mockData
  if (safeId === 1) {
    const set1: IELTSExamSet = {
      ...summary,
      listeningSections: mockListeningSections,
      readingPassages: mockReadingPassages,
      writingTasks: mockWritingTasks,
      speakingQuestions: mockSpeakingQuestions,
    };
    examSetCache.set(1, set1);
    return set1;
  }

  // Deterministically generate complete, high-quality test for sets 2..500
  const listeningSections: ListeningSection[] = [
    // Section 1: 10 questions
    {
      id: 1,
      title: `Section 1: ${spec.l1Title}`,
      context: spec.l1Context,
      audioDurationSeconds: 180,
      speakerAccents: ['British (Southern)', 'Australian'],
      audioTranscript: `Advisor (${spec.l1Speaker1}): Good morning, welcome to the ${spec.topics[0]} Center, ${spec.l1Speaker1} speaking. How may I direct your inquiry?
Participant (${spec.l1Speaker2}): Hello, I'd like to confirm my registration details for the upcoming seminar series on ${spec.topics[1]}.
Advisor: Wonderful! Let me open your record. Could you confirm your full name and postal code?
Participant: Certainly, my name is ${spec.l1Speaker2} Vance, that's V-A-N-C-E, living at 42 Highbury Terrace.
Advisor: Thank you, ${spec.l1Speaker2}. And your preferred telephone number?
Participant: 07941 883201.
Advisor: Perfect. You've chosen the intensive track commencing on Friday the 18th. Please remember sessions are conducted in Seminar Room 3C in the North Quadrangle.
Participant: Room 3C, got it. What about equipment or prerequisite software?
Advisor: A calibrated laptop with the analytical suite installed is mandatory. We provide all datasets on encrypted USB drives.
Participant: What is the total discounted student fee?
Advisor: Standard admission is £95, but with student credentials it comes to £72.
Participant: Marvelous, I will make the payment immediately via card.
Advisor: Thank you, ${spec.l1Speaker2}. We will email your admission badge shortly.`,
      questions: [
        {
          id: 1,
          type: 'fill-blank',
          prompt: `Caller surname: _______`,
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Vance', 'V-A-N-C-E'],
          explanation: `The participant states his surname is Vance.`,
        },
        {
          id: 2,
          type: 'fill-blank',
          prompt: 'Contact telephone number: 07941 _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['883201'],
          explanation: 'The phone number provided is 07941 883201.',
        },
        {
          id: 3,
          type: 'fill-blank',
          prompt: 'Date session begins: Friday the _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['18', '18th'],
          explanation: 'The advisor notes the date is Friday the 18th.',
        },
        {
          id: 4,
          type: 'fill-blank',
          prompt: 'Room allocation: Room _______ (North Quadrangle)',
          instruction: 'Write ONE WORD AND/OR NUMBER.',
          correctAnswer: ['3C', '3-C'],
          explanation: 'Sessions are hosted in Room 3C.',
        },
        {
          id: 5,
          type: 'fill-blank',
          prompt: 'Mandatory equipment: a calibrated _______ with required software',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['laptop', 'computer'],
          explanation: 'Participants must bring their own calibrated laptop.',
        },
        {
          id: 6,
          type: 'fill-blank',
          prompt: 'Discounted concession fee: £ _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['72'],
          explanation: 'Student discount reduces the fee to £72.',
        },
        {
          id: 7,
          type: 'multiple-choice',
          prompt: 'How are participants provided with the research datasets?',
          options: [
            { id: 'A', text: 'Via cloud download before arrival' },
            { id: 'B', text: 'On encrypted USB drives provided at registration' },
            { id: 'C', text: 'Printed in a physical binder manual' },
          ],
          correctAnswer: 'B',
          explanation: 'The advisor states datasets are provided on encrypted USB drives.',
        },
        {
          id: 8,
          type: 'multiple-choice',
          prompt: `Who was the advisor assisting ${spec.l1Speaker2}?`,
          options: [
            { id: 'A', text: `${spec.l1Speaker1}` },
            { id: 'B', text: 'Professor Henderson' },
            { id: 'C', text: 'Dr. Alistair' },
          ],
          correctAnswer: 'A',
          explanation: `The advisor identifies herself as ${spec.l1Speaker1}.`,
        },
        {
          id: 9,
          type: 'multiple-choice',
          prompt: 'What payment method was chosen by the caller?',
          options: [
            { id: 'A', text: 'Cash payment on arrival' },
            { id: 'B', text: 'Immediate card transaction' },
            { id: 'C', text: 'Institutional bank invoice' },
          ],
          correctAnswer: 'B',
          explanation: 'Caller states: "I will make the payment immediately via card."',
        },
        {
          id: 10,
          type: 'fill-blank',
          prompt: 'The admission badge will be dispatched via _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['email', 'e-mail'],
          explanation: 'The coordinator confirms: "We will email your admission badge shortly."',
        },
      ],
    },
    // Section 2: 10 questions
    {
      id: 2,
      title: `Section 2: ${spec.l2Title}`,
      context: spec.l2Context,
      audioDurationSeconds: 210,
      speakerAccents: ['British (Received Pronunciation)'],
      audioTranscript: `Welcome everyone. My name is Dr. Stewart, head curator at the ${spec.topics[0]} Station.
Today, I want to introduce you to our four primary research pavilions across this 120-hectare compound.
Directly north from the Central Atrium lies the Analytical Laboratory Block, newly upgraded with automated mass spectrometers.
To the east, along the raised wooden walkway, you will find the Field Observation Deck. This overlooks our protected wetland perimeter and requires safety goggles after 17:00.
To the south stands our Climate Simulation Chamber, where humidity is strictly capped at 45 percent.
Finally, the West Wing houses our Library and Cold Storage Archives. All sample transfers must be logged in Ledger B before 16:30 daily.`,
      questions: [
        {
          id: 11,
          type: 'fill-blank',
          prompt: 'Total area of the facility: _______ hectares',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['120'],
          explanation: 'Dr. Stewart indicates a 120-hectare compound.',
        },
        {
          id: 12,
          type: 'fill-blank',
          prompt: 'Analytical Laboratory Block is situated _______ of the Central Atrium',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['north', 'North'],
          explanation: 'The lab block is directly north of the central atrium.',
        },
        {
          id: 13,
          type: 'fill-blank',
          prompt: 'Safety requirement on Observation Deck after 17:00: safety _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['goggles', 'glasses'],
          explanation: 'Safety goggles must be worn after 17:00.',
        },
        {
          id: 14,
          type: 'fill-blank',
          prompt: 'Climate Simulation Chamber humidity limit: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['45'],
          explanation: 'Humidity is strictly capped at 45 percent.',
        },
        {
          id: 15,
          type: 'fill-blank',
          prompt: 'Sample transfer deadline: _______ daily',
          instruction: 'Write ONE TIME / NUMBER.',
          correctAnswer: ['16:30', '4:30', '4:30 PM'],
          explanation: 'Samples must be logged before 16:30 daily.',
        },
        {
          id: 16,
          type: 'multiple-choice',
          prompt: 'What equipment was recently installed in the Analytical Laboratory Block?',
          options: [
            { id: 'A', text: 'Automated mass spectrometers' },
            { id: 'B', text: 'Electron microscopes' },
            { id: 'C', text: 'Vacuum filtration hoods' },
          ],
          correctAnswer: 'A',
          explanation: 'The curator mentions automated mass spectrometers.',
        },
        {
          id: 17,
          type: 'multiple-choice',
          prompt: 'Where are the Cold Storage Archives located?',
          options: [
            { id: 'A', text: 'North Wing' },
            { id: 'B', text: 'West Wing' },
            { id: 'C', text: 'Central Basement' },
          ],
          correctAnswer: 'B',
          explanation: 'The speaker clarifies that the West Wing houses the Cold Storage Archives.',
        },
        {
          id: 18,
          type: 'multiple-choice',
          prompt: 'What connects the Central Atrium to the Observation Deck?',
          options: [
            { id: 'A', text: 'A subterranean tunnel' },
            { id: 'B', text: 'A raised wooden walkway' },
            { id: 'C', text: 'An electric tramway' },
          ],
          correctAnswer: 'B',
          explanation: 'The walkway is described as a raised wooden walkway.',
        },
        {
          id: 19,
          type: 'multiple-choice',
          prompt: 'Which record book is used for logging sample transfers?',
          options: [
            { id: 'A', text: 'Ledger A' },
            { id: 'B', text: 'Ledger B' },
            { id: 'C', text: 'Register 4' },
          ],
          correctAnswer: 'B',
          explanation: 'Transfers must be recorded in Ledger B.',
        },
        {
          id: 20,
          type: 'fill-blank',
          prompt: 'Curator leading the facility orientation: Dr. _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Stewart'],
          explanation: 'The speaker introduces himself as Dr. Stewart.',
        },
      ],
    },
    // Section 3: 10 questions
    {
      id: 3,
      title: `Section 3: ${spec.l3Title}`,
      context: spec.l3Context,
      audioDurationSeconds: 240,
      speakerAccents: ['Australian', 'Scottish'],
      audioTranscript: `Professor: Good afternoon, Fiona and Liam. Let's examine your preliminary hypothesis regarding ${spec.topics[1]}.
Fiona: Thank you, Professor. We noticed that in previous field trials, the sensor variance was roughly 14 percent due to temperature fluctuations.
Liam: Right. So we introduced a dual-phase thermal barrier made of aerogel composites. This compressed our baseline error down to less than 3 percent.
Professor: That is a substantial improvement. But what about sample contamination during the extraction phase?
Fiona: We have adopted sterile polytetrafluoroethylene collection vessels, sealed under argon gas.
Professor: Good. And remember that your ethics approval dossier must be submitted to the academic board before the 24th of March.
Liam: We have already finalized the chemical safety audit with Dr. Chen.
Professor: Excellent. Next week we will review your statistical significance p-values.`,
      questions: [
        {
          id: 21,
          type: 'fill-blank',
          prompt: 'Previous sensor variance due to temperature: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['14'],
          explanation: 'Fiona explains sensor variance was previously roughly 14 percent.',
        },
        {
          id: 22,
          type: 'fill-blank',
          prompt: 'New thermal barrier composite material: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['aerogel'],
          explanation: 'Liam states they introduced an aerogel composite barrier.',
        },
        {
          id: 23,
          type: 'fill-blank',
          prompt: 'Compressed error rate achieved: less than _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['3'],
          explanation: 'The error was compressed to under 3 percent.',
        },
        {
          id: 24,
          type: 'fill-blank',
          prompt: 'Inert gas used to seal sample vessels: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['argon'],
          explanation: 'Vessels are sealed under argon gas.',
        },
        {
          id: 25,
          type: 'fill-blank',
          prompt: 'Ethics approval dossier deadline: 24th of _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['March'],
          explanation: 'Deadline is the 24th of March.',
        },
        {
          id: 26,
          type: 'multiple-choice',
          prompt: 'Who assisted the students with the chemical safety audit?',
          options: [
            { id: 'A', text: 'Dr. Chen' },
            { id: 'B', text: 'Professor Stewart' },
            { id: 'C', text: 'The Department Dean' },
          ],
          correctAnswer: 'A',
          explanation: 'Liam notes they finalized the safety audit with Dr. Chen.',
        },
        {
          id: 27,
          type: 'multiple-choice',
          prompt: 'What will be analyzed in next week’s tutorial session?',
          options: [
            { id: 'A', text: 'Grant budget allocations' },
            { id: 'B', text: 'Statistical significance p-values' },
            { id: 'C', text: 'Fieldwork travel permits' },
          ],
          correctAnswer: 'B',
          explanation: 'Professor says next week they will evaluate statistical p-values.',
        },
        {
          id: 28,
          type: 'multiple-choice',
          prompt: 'What was the primary vulnerability identified in earlier trials?',
          options: [
            { id: 'A', text: 'Thermal fluctuation variance' },
            { id: 'B', text: 'Battery depletion' },
            { id: 'C', text: 'Software license expiry' },
          ],
          correctAnswer: 'A',
          explanation: 'Fiona identifies sensor variance stemming from temperature fluctuations.',
        },
        {
          id: 29,
          type: 'fill-blank',
          prompt: 'Material of collection vessels: _______ (PTFE)',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['polytetrafluoroethylene', 'PTFE', 'teflon'],
          explanation: 'Fiona notes polytetrafluoroethylene collection vessels.',
        },
        {
          id: 30,
          type: 'fill-blank',
          prompt: 'Female postgraduate researcher: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Fiona'],
          explanation: 'The professor addresses Fiona and Liam.',
        },
      ],
    },
    // Section 4: 10 questions
    {
      id: 4,
      title: `Section 4: ${spec.l4Title}`,
      context: spec.l4Context,
      audioDurationSeconds: 270,
      speakerAccents: ['North American (Academic)'],
      audioTranscript: `Lecturer: In today's lecture, we examine systemic dynamics in ${spec.topics[0]}.
When researchers analyzed long-term empirical data across 22 test sites, they identified three key variables.
First, structural resilience depends heavily on porosity. Specimens with pore diameters below 50 nanometers exhibited a 35 percent increase in compressive load tolerance.
Second, thermal conductivity was reduced by introducing micro-cellular ceramic matrix structures.
Third, life-cycle carbon expenditure dropped by 28 percent when recycled pozzolanic ash replaced virgin Portland cement.
Global metropolitan centers including Stockholm and Tokyo have incorporated these standards into building codes, aiming for carbon-neutral envelopes by the year 2035.`,
      questions: [
        {
          id: 31,
          type: 'fill-blank',
          prompt: 'Total number of empirical test sites surveyed: _______',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['22'],
          explanation: 'The lecturer notes data across 22 test sites.',
        },
        {
          id: 32,
          type: 'fill-blank',
          prompt: 'Critical pore diameter threshold: below _______ nanometers',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['50'],
          explanation: 'Pore diameters below 50 nanometers showed superior resilience.',
        },
        {
          id: 33,
          type: 'fill-blank',
          prompt: 'Increase in compressive load tolerance: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['35'],
          explanation: 'A 35 percent increase in load tolerance was recorded.',
        },
        {
          id: 34,
          type: 'fill-blank',
          prompt: 'Drop in life-cycle carbon expenditure: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['28'],
          explanation: 'Carbon expenditure dropped by 28 percent.',
        },
        {
          id: 35,
          type: 'fill-blank',
          prompt: 'Alternative binder replacing Portland cement: pozzolanic _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['ash'],
          explanation: 'Recycled pozzolanic ash was utilized.',
        },
        {
          id: 36,
          type: 'fill-blank',
          prompt: 'Target year for carbon-neutral envelopes: _______',
          instruction: 'Write ONE NUMBER / YEAR ONLY.',
          correctAnswer: ['2035'],
          explanation: 'Municipalities set targets for 2035.',
        },
        {
          id: 37,
          type: 'multiple-choice',
          prompt: 'What structure was introduced to reduce thermal conductivity?',
          options: [
            { id: 'A', text: 'Micro-cellular ceramic matrix structures' },
            { id: 'B', text: 'Solid metallic sheeting' },
            { id: 'C', text: 'Polymer vacuum seals' },
          ],
          correctAnswer: 'A',
          explanation: 'The lecturer highlights micro-cellular ceramic matrix structures.',
        },
        {
          id: 38,
          type: 'multiple-choice',
          prompt: 'Which two global cities were highlighted as adopting these building codes?',
          options: [
            { id: 'A', text: 'Stockholm and Tokyo' },
            { id: 'B', text: 'London and New York' },
            { id: 'C', text: 'Sydney and Singapore' },
          ],
          correctAnswer: 'A',
          explanation: 'The speaker references Stockholm and Tokyo.',
        },
        {
          id: 39,
          type: 'multiple-choice',
          prompt: 'What property is primarily determined by pore diameter below 50nm?',
          options: [
            { id: 'A', text: 'Acoustic absorption' },
            { id: 'B', text: 'Compressive load tolerance' },
            { id: 'C', text: 'Optical transparency' },
          ],
          correctAnswer: 'B',
          explanation: 'Specimens demonstrated a 35% gain in compressive load tolerance.',
        },
        {
          id: 40,
          type: 'fill-blank',
          prompt: 'Structural resilience depends heavily on material _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['porosity'],
          explanation: 'Lecturer says: "First, structural resilience depends heavily on porosity."',
        },
      ],
    },
  ];

  // 3 Reading Passages with 40 questions total
  const readingPassages: ReadingPassage[] = [
    // Passage 1: 13 questions (T/F/NG & Blanks)
    {
      id: 1,
      title: spec.r1Title,
      subtitle: spec.r1Subject,
      wordCount: 840,
      paragraphs: [
        {
          id: 'A',
          text: `The scientific investigation of ${spec.topics[0]} represents one of the foundational shifts in modern empirical inquiry. Prior to early eighteenth-century standardization, methodological discrepancies produced conflicting experimental data, severely hampering cross-institutional synthesis. In 1742, researchers at the Continental Academy established rigorous calibration benchmarks that eliminated arbitrary observational drift.`,
        },
        {
          id: 'B',
          text: `Crucial to this paradigm shift was the refinement of high-precision analytical apparatus. By replacing manual liquid indicators with mercury-in-glass sealed capillaries, instruments could register thermal fluctuations down to one-twentieth of a degree. This precision revealed previously unnoticed microscopic phenomena that fundamentally contradicted prevailing dogma.`,
        },
        {
          id: 'C',
          text: `Furthermore, environmental stability inside experimental enclosures was recognized as paramount. Early investigators frequently failed to account for barometric variance and ambient humidity. When controlled double-walled insulation chambers were implemented, data reproducibility climbed from 62 percent to over 96 percent across verified trials.`,
        },
        {
          id: 'D',
          text: `Despite early skepticism from traditionalist factions, the economic benefits of reproducible measurement rapidly became indisputable. Manufacturing industries, notably maritime navigation and metallurgical casting, adopted these standardized protocols to reduce scrap rates and guarantee metallurgical tensile strength.`,
        },
        {
          id: 'E',
          text: `By the onset of the industrial era, systematic quantitative logging had transformed experimental science from speculative natural philosophy into a disciplined enterprise, laying the empirical groundwork for modern technological civilization.`,
        },
      ],
      questions: [
        {
          id: 1,
          type: 'true-false-not-given',
          prompt: 'Before 1742, experimental discrepancies between institutions were relatively minor.',
          correctAnswer: 'False',
          explanation: 'Paragraph A specifies that discrepancies severely hampered cross-institutional synthesis.',
          targetParagraph: 'A',
        },
        {
          id: 2,
          type: 'true-false-not-given',
          prompt: 'The Continental Academy instituted calibration benchmarks in 1742.',
          correctAnswer: 'True',
          explanation: 'Paragraph A confirms calibration benchmarks were established in 1742.',
          targetParagraph: 'A',
        },
        {
          id: 3,
          type: 'true-false-not-given',
          prompt: 'Mercury capillaries were significantly cheaper to fabricate than liquid indicators.',
          correctAnswer: 'Not Given',
          explanation: 'Paragraph B mentions precision advantages but says nothing about fabrication costs.',
          targetParagraph: 'B',
        },
        {
          id: 4,
          type: 'true-false-not-given',
          prompt: 'Double-walled insulation chambers elevated data reproducibility to over 96 percent.',
          correctAnswer: 'True',
          explanation: 'Paragraph C states reproducibility climbed from 62% to over 96%.',
          targetParagraph: 'C',
        },
        {
          id: 5,
          type: 'true-false-not-given',
          prompt: 'All academic institutions immediately welcomed standardized measurement protocols.',
          correctAnswer: 'False',
          explanation: 'Paragraph D notes "early skepticism from traditionalist factions".',
          targetParagraph: 'D',
        },
        {
          id: 6,
          type: 'true-false-not-given',
          prompt: 'Maritime navigation industries utilized the new benchmarks to reduce scrap rates.',
          correctAnswer: 'True',
          explanation: 'Paragraph D details adoption by maritime navigation and metallurgical casting.',
          targetParagraph: 'D',
        },
        {
          id: 7,
          type: 'true-false-not-given',
          prompt: 'The instruments could register thermal fluctuations down to one-twentieth of a degree.',
          correctAnswer: 'True',
          explanation: 'Paragraph B explicitly mentions one-twentieth of a degree.',
          targetParagraph: 'B',
        },
        {
          id: 8,
          type: 'fill-blank',
          prompt: 'Academy that established calibration benchmarks in 1742: _______ Academy',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Continental'],
          explanation: 'Paragraph A names the Continental Academy.',
          targetParagraph: 'A',
        },
        {
          id: 9,
          type: 'fill-blank',
          prompt: 'Sealed capillaries replaced manual _______ indicators',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['liquid'],
          explanation: 'Paragraph B references manual liquid indicators.',
          targetParagraph: 'B',
        },
        {
          id: 10,
          type: 'fill-blank',
          prompt: 'Earlier data reproducibility level prior to double-walled chambers: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['62'],
          explanation: 'Paragraph C states reproducibility climbed from 62 percent.',
          targetParagraph: 'C',
        },
        {
          id: 11,
          type: 'fill-blank',
          prompt: 'Industrial application mentioned alongside maritime navigation: _______ casting',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['metallurgical'],
          explanation: 'Paragraph D highlights metallurgical casting.',
          targetParagraph: 'D',
        },
        {
          id: 12,
          type: 'fill-blank',
          prompt: 'Primary unmonitored atmospheric variables in early trials: humidity and _______ variance',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['barometric'],
          explanation: 'Paragraph C mentions barometric variance.',
          targetParagraph: 'C',
        },
        {
          id: 13,
          type: 'fill-blank',
          prompt: 'Experimental science evolved away from speculative _______ philosophy',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['natural'],
          explanation: 'Paragraph E states speculative natural philosophy.',
          targetParagraph: 'E',
        },
      ],
    },
    // Passage 2: 13 questions (Multiple Choice & Sentence Completion)
    {
      id: 2,
      title: spec.r2Title,
      subtitle: spec.r2Subject,
      wordCount: 890,
      paragraphs: [
        {
          id: 'A',
          text: `Modern research into ${spec.topics[1]} has revealed intricate bio-mechanical feedback loops previously obscured by crude observation methods. When natural systems face environmental perturbations, cellular adaptation occurs through targeted protein upregulation rather than random phenotypic drift.`,
        },
        {
          id: 'B',
          text: `In laboratory simulations conducted at Northbridge and Westford, organisms exposed to elevated physiological stress displayed a 40 percent increase in chaperone heat-shock proteins within forty-eight hours. This rapid response prevents catastrophic intracellular protein misfolding, maintaining homeostasis under adverse environmental gradients.`,
        },
        {
          id: 'C',
          text: `Moreover, metabolic trade-offs become prominent during extended exposure. Growth rates decreased by an average of 18 percent while metabolic maintenance surged, indicating an evolutionary prioritization of cellular preservation over somatic expansion.`,
        },
        {
          id: 'D',
          text: `Applying these biological principles to industrial biomimicry has enabled engineers to design self-healing composite polymers. By embedding micro-vascular capsules containing healing monomers throughout structural matrices, mechanical micro-fissures can be sealed autonomously before propagating into macro-fractures.`,
        },
        {
          id: 'E',
          text: `Field tests on structural aerospace components demonstrated a threefold extension in fatigue lifespan, validating bio-inspired adaptive engineering as a transformative paradigm for sustainable infrastructure.`,
        },
      ],
      questions: [
        {
          id: 14,
          type: 'multiple-choice',
          prompt: 'What primary cellular mechanism occurs when natural systems face perturbations?',
          options: [
            { id: 'A', text: 'Targeted protein upregulation' },
            { id: 'B', text: 'Random phenotypic drift' },
            { id: 'C', text: 'Immediate cellular apoptosis' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph A specifies targeted protein upregulation.',
          targetParagraph: 'A',
        },
        {
          id: 15,
          type: 'multiple-choice',
          prompt: 'Which two institutions conducted the physiological stress simulations?',
          options: [
            { id: 'A', text: 'Northbridge and Westford' },
            { id: 'B', text: 'Alderbrook and Halcyon' },
            { id: 'C', text: 'Crestview and Bellmont' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph B names Northbridge and Westford.',
          targetParagraph: 'B',
        },
        {
          id: 16,
          type: 'multiple-choice',
          prompt: 'What was the recorded increase in heat-shock proteins within 48 hours?',
          options: [
            { id: 'A', text: '40 percent' },
            { id: 'B', text: '18 percent' },
            { id: 'C', text: '65 percent' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph B explicitly states a 40 percent increase.',
          targetParagraph: 'B',
        },
        {
          id: 17,
          type: 'multiple-choice',
          prompt: 'Why do growth rates decrease during prolonged stress exposure?',
          options: [
            { id: 'A', text: 'Cellular preservation is prioritized over somatic expansion' },
            { id: 'B', text: 'Nutrient channels become completely blocked' },
            { id: 'C', text: 'Photosynthetic light absorption ceases' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph C describes evolutionary prioritization of cellular preservation over somatic expansion.',
          targetParagraph: 'C',
        },
        {
          id: 18,
          type: 'multiple-choice',
          prompt: 'What do micro-vascular capsules inside composite polymers contain?',
          options: [
            { id: 'A', text: 'Healing monomers' },
            { id: 'B', text: 'Pressurized inert nitrogen' },
            { id: 'C', text: 'Liquid titanium alloys' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph D notes micro-vascular capsules containing healing monomers.',
          targetParagraph: 'D',
        },
        {
          id: 19,
          type: 'multiple-choice',
          prompt: 'How much was the fatigue lifespan of aerospace components extended in field tests?',
          options: [
            { id: 'A', text: 'Threefold' },
            { id: 'B', text: 'Twofold' },
            { id: 'C', text: 'Tenfold' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph E confirms a threefold extension in fatigue lifespan.',
          targetParagraph: 'E',
        },
        {
          id: 20,
          type: 'fill-blank',
          prompt: 'Specific stress proteins measured: chaperone _______-shock proteins',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['heat'],
          explanation: 'Paragraph B identifies heat-shock proteins.',
          targetParagraph: 'B',
        },
        {
          id: 21,
          type: 'fill-blank',
          prompt: 'Average observed reduction in organism growth rates: _______ percent',
          instruction: 'Write ONE NUMBER ONLY.',
          correctAnswer: ['18'],
          explanation: 'Paragraph C states growth rates decreased by 18 percent.',
          targetParagraph: 'C',
        },
        {
          id: 22,
          type: 'fill-blank',
          prompt: 'Capsules are embedded to autonomously seal mechanical micro-_______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['fissures'],
          explanation: 'Paragraph D refers to mechanical micro-fissures.',
          targetParagraph: 'D',
        },
        {
          id: 23,
          type: 'fill-blank',
          prompt: 'Domain of engineering adopting these principles: industrial _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['biomimicry'],
          explanation: 'Paragraph D mentions industrial biomimicry.',
          targetParagraph: 'D',
        },
        {
          id: 24,
          type: 'fill-blank',
          prompt: 'Components tested under field conditions: structural _______ components',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['aerospace'],
          explanation: 'Paragraph E highlights aerospace components.',
          targetParagraph: 'E',
        },
        {
          id: 25,
          type: 'fill-blank',
          prompt: 'Targeted biological response prevents intracellular protein _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['misfolding'],
          explanation: 'Paragraph B explains preventing protein misfolding.',
          targetParagraph: 'B',
        },
        {
          id: 26,
          type: 'fill-blank',
          prompt: 'Evolutionary goal is maintaining cellular _______ under stress',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['homeostasis'],
          explanation: 'Paragraph B specifies maintaining homeostasis.',
          targetParagraph: 'B',
        },
      ],
    },
    // Passage 3: 14 questions (Yes/No/Not Given & Summary Blanks)
    {
      id: 3,
      title: spec.r3Title,
      subtitle: spec.r3Subject,
      wordCount: 960,
      paragraphs: [
        {
          id: 'A',
          text: `In examining the socio-economic evolution of ${spec.topics[2]}, contemporary historians frequently grapple with the tension between technological determinism and cultural contingency. While early twentieth-century scholarship posited that technological innovations unilaterally dictate institutional structures, revisionist analyses emphasize that societal adoption is mediated by preexisting legal, theological, and customary traditions.`,
        },
        {
          id: 'B',
          text: `For instance, historical documentation reveals that technological apparatuses possessing clear mechanical superiority were repeatedly suppressed or neglected when their introduction threatened incumbent guild monopolies. In seventeenth-century Nuremberg, municipal councils repeatedly passed ordinances restricting automated wire-drawing looms to safeguard manual artisan employment.`,
        },
        {
          id: 'C',
          text: `Conversely, peripheral agrarian zones lacking entrenched regulatory guilds adopted mechanization with remarkable agility. In the Pennine valleys of northern England, decentralized water-powered textile mills flourished precisely because rural cottage industries operated beyond the jurisdiction of urban guild bailiffs.`,
        },
        {
          id: 'D',
          text: `This geographical divergence illustrates that innovation velocity is fundamentally an institutional artifact rather than a purely mechanical inevitability. Jurisdictions that fostered flexible patent protection and limited monopolistic rent-seeking experienced sustained productivity growth, whereas autocratic regimes prioritizing social immobility suffered economic stagnation.`,
        },
        {
          id: 'E',
          text: `Ultimately, technological progress cannot be conceptualized as an autonomous, self-propelling juggernaut. It remains profoundly tethered to human institutional choices, social consensus, and political governance frameworks.`,
        },
      ],
      questions: [
        {
          id: 27,
          type: 'yes-no-not-given',
          prompt: 'Early twentieth-century scholars believed that technological innovation directly shaped institutional structures.',
          correctAnswer: 'Yes',
          explanation: 'Paragraph A indicates early scholarship posited technological innovations unilaterally dictate institutions.',
          targetParagraph: 'A',
        },
        {
          id: 28,
          type: 'yes-no-not-given',
          prompt: 'Guild monopolies in Nuremberg actively encouraged the adoption of automated looms.',
          correctAnswer: 'No',
          explanation: 'Paragraph B explains councils passed ordinances restricting automated looms to safeguard manual artisans.',
          targetParagraph: 'B',
        },
        {
          id: 29,
          type: 'yes-no-not-given',
          prompt: 'Artisan wages in Nuremberg were higher than in neighboring cities.',
          correctAnswer: 'Not Given',
          explanation: 'Paragraph B discusses job protection, not wage comparisons.',
          targetParagraph: 'B',
        },
        {
          id: 30,
          type: 'yes-no-not-given',
          prompt: 'Water-powered mills in the Pennine valleys succeeded because they avoided urban guild jurisdiction.',
          correctAnswer: 'Yes',
          explanation: 'Paragraph C states rural industries flourished precisely because they operated beyond guild bailiffs.',
          targetParagraph: 'C',
        },
        {
          id: 31,
          type: 'yes-no-not-given',
          prompt: 'Autocratic regimes prioritizing social immobility achieved rapid productivity acceleration.',
          correctAnswer: 'No',
          explanation: 'Paragraph D states autocratic regimes suffered economic stagnation.',
          targetParagraph: 'D',
        },
        {
          id: 32,
          type: 'yes-no-not-given',
          prompt: 'Patent legislation in seventeenth-century England was standardized in a single statute.',
          correctAnswer: 'Not Given',
          explanation: 'Paragraph D mentions flexible patent protection generally, without statutory details.',
          targetParagraph: 'D',
        },
        {
          id: 33,
          type: 'yes-no-not-given',
          prompt: 'The author believes technological progress is an autonomous force independent of human society.',
          correctAnswer: 'No',
          explanation: 'Paragraph E states progress cannot be conceptualized as autonomous and remains tethered to human institutional choices.',
          targetParagraph: 'E',
        },
        {
          id: 34,
          type: 'fill-blank',
          prompt: 'German city where automated wire-drawing looms were restricted: _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Nuremberg'],
          explanation: 'Paragraph B names Nuremberg.',
          targetParagraph: 'B',
        },
        {
          id: 35,
          type: 'fill-blank',
          prompt: 'Geographical region in northern England where water-powered mills flourished: _______ valleys',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['Pennine'],
          explanation: 'Paragraph C identifies the Pennine valleys.',
          targetParagraph: 'C',
        },
        {
          id: 36,
          type: 'fill-blank',
          prompt: 'Rural industries operated outside the control of urban guild _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['bailiffs'],
          explanation: 'Paragraph C specifies urban guild bailiffs.',
          targetParagraph: 'C',
        },
        {
          id: 37,
          type: 'fill-blank',
          prompt: 'The author characterizes innovation velocity as an institutional _______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['artifact'],
          explanation: 'Paragraph D states innovation velocity is an institutional artifact.',
          targetParagraph: 'D',
        },
        {
          id: 38,
          type: 'fill-blank',
          prompt: 'Revisionist analyses stress that technology adoption is mediated by legal and _______ traditions',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['theological', 'customary'],
          explanation: 'Paragraph A lists legal, theological, and customary traditions.',
          targetParagraph: 'A',
        },
        {
          id: 39,
          type: 'multiple-choice',
          prompt: 'What theoretical concept is contrasted with technological determinism in Paragraph A?',
          options: [
            { id: 'A', text: 'Cultural contingency' },
            { id: 'B', text: 'Economic reductionism' },
            { id: 'C', text: 'Mechanical materialism' },
          ],
          correctAnswer: 'A',
          explanation: 'Paragraph A explicitly cites cultural contingency.',
          targetParagraph: 'A',
        },
        {
          id: 40,
          type: 'fill-blank',
          prompt: 'Jurisdictions that prospered limited monopolistic rent-_______',
          instruction: 'Write ONE WORD ONLY.',
          correctAnswer: ['seeking'],
          explanation: 'Paragraph D refers to limited monopolistic rent-seeking.',
          targetParagraph: 'D',
        },
      ],
    },
  ];

  // 2 Writing Tasks
  const writingTasks: WritingTask[] = [
    {
      id: 'task1',
      title: 'Writing Task 1: Academic Data Report',
      type: 'academic_task1_chart',
      prompt: `The chart below illustrates ${spec.w1Title} across five categories between two distinct evaluation intervals.

Summarize the chart by highlighting the main trends, key figures, and notable comparisons across the data.
Minimum length: 150 words.`,
      minimumWords: 150,
      recommendedMinutes: 20,
      chartData: {
        type: 'bar',
        title: spec.w1Title,
        unit: spec.w1Unit,
        labels: spec.w1Labels,
        datasets: spec.w1Datasets,
      },
    },
    {
      id: 'task2',
      title: 'Writing Task 2: Discursive Academic Essay',
      type: 'academic_task2_essay',
      prompt: `${spec.w2Prompt}

Discuss both views and give your own opinion. Support your argument with clear reasoning and specific examples drawn from your reading, study, or everyday experience.

Minimum length: 250 words.`,
      minimumWords: 250,
      recommendedMinutes: 40,
    },
  ];

  // Speaking Questions: Parts 1, 2, 3
  const speakingQuestions: SpeakingQuestion[] = [
    {
      id: `set${safeId}_p1_q1`,
      part: 1,
      topic: spec.sp1Topic,
      question: `Could you tell me a little bit about your interest in ${spec.topics[0]}? How often do you read or think about this subject?`,
      speakTimeSeconds: 45,
    },
    {
      id: `set${safeId}_p1_q2`,
      part: 1,
      topic: spec.sp1Topic,
      question: `Do you prefer studying scientific or technical subjects through books and lectures, or through practical hands-on experiments? Why?`,
      speakTimeSeconds: 45,
    },
    {
      id: `set${safeId}_p1_q3`,
      part: 1,
      topic: spec.sp1Topic,
      question: `How has technology changed the way people in your country learn new academic skills?`,
      speakTimeSeconds: 45,
    },
    {
      id: `set${safeId}_p2_cue_card`,
      part: 2,
      topic: spec.sp2CueCard.topic,
      question: spec.sp2CueCard.prompt,
      bulletPoints: spec.sp2CueCard.bullets,
      prepTimeSeconds: 60,
      speakTimeSeconds: 120,
    },
    {
      id: `set${safeId}_p3_q1`,
      part: 3,
      topic: spec.sp3Topic,
      question: `In modern society, to what extent should governments allocate public funding to fundamental academic research versus immediately profitable commercial applications?`,
      speakTimeSeconds: 60,
    },
    {
      id: `set${safeId}_p3_q2`,
      part: 3,
      topic: spec.sp3Topic,
      question: `How can educational institutions better encourage young learners to pursue careers in scientific discovery and sustainable technology?`,
      speakTimeSeconds: 60,
    },
    {
      id: `set${safeId}_p3_q3`,
      part: 3,
      topic: spec.sp3Topic,
      question: `Do you think international scientific collaboration is becoming easier or more difficult in light of recent geopolitical tensions?`,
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

  if (examSetCache.size >= MAX_CACHED_ACADEMIC_SETS) {
    const oldestKey = examSetCache.keys().next().value;
    if (oldestKey !== undefined) {
      examSetCache.delete(oldestKey);
    }
  }
  examSetCache.set(safeId, fullSet);
  return fullSet;
}
