export const HERO_BACKDROP_URL = '/images/algo15_hero_backdrop.webp';
export const HERO_BACKDROP_MOBILE_URL = '/images/algo15_hero_backdrop_mobile.webp';
export const MACRO_DESK_URL = '/images/algo15_macro_desk.webp';
export const MEADOW_SPRITE_ATLAS_URL = '';

export const THEME_01_IMG = '/images/theme_01_healthcare.webp';
export const THEME_02_IMG = '/images/theme_02_education.webp';
export const THEME_03_IMG = '/images/theme_03_energy.webp';
export const THEME_04_IMG = '/images/theme_04_water_agritech.webp';
export const THEME_05_IMG = '/images/theme_05_infrastructure.webp';
export const THEME_06_IMG = '/images/theme_06_cities.webp';
export const THEME_07_IMG = '/images/theme_07_livelihoods.webp';
export const THEME_08_IMG = '/images/theme_08_open_sdg.webp';

export const PIGGY_EMPTY_URL = '/images/piggy_empty.webp';
export const PIGGY_FULL_URL = '/images/piggy_full.webp';

// Swap canonicalBaseUrl in one edit once KPRIET IT confirms the official college subdomain
export const CANONICAL_BASE_URL = 'https://algo15-website.kprcse.workers.dev';

// Centralized Site Configuration
export const SITE_CONFIG = {
  canonicalBaseUrl: CANONICAL_BASE_URL,
  unstopUrl: '',
  pptTemplateUrl: '',
  countdownTargetISO: '2027-02-12T23:59:59+05:30',
  contactEmail: 'algo15@kpriet.ac.in',
  mailtoUrl: 'mailto:algo15@kpriet.ac.in',
  whatsappUrl: 'https://chat.whatsapp.com/Gb6Ef43wdTvFJnhAlzYJ0Z',
  instagramUrl: 'https://www.instagram.com/algo15_codekaizen',
  deskAnchorX: 60.25,
  deskAnchorY: 68.8,
  eventSubtitle: '24-Hour SDG Software Hackathon',
  venueLabel: 'KPRIET, Coimbatore',
};

export function isRegistrationLive() {
  return Boolean(SITE_CONFIG.unstopUrl && SITE_CONFIG.unstopUrl.trim());
}

export function getRegistrationTarget() {
  const live = isRegistrationLive();
  return {
    live,
    href: live ? SITE_CONFIG.unstopUrl : SITE_CONFIG.whatsappUrl,
  };
}

export const SPONSORS_DATA = [
  {
    tierLabel: 'POWERED BY',
    featured: true,
    partners: [
      {
        id: 'unstop',
        name: 'Unstop',
        role: 'Official Hackathon & Registration Platform Partner',
        logo: '/images/unstop-logo.webp',
      },
    ],
  },
];

export const SDG_TRACKS = [
  {
    id: 0,
    sdgCode: 'SDG 3 & 10',
    sdgGoals: [
      'SDG 3: Good Health and Well-Being',
      'SDG 10: Reduced Inequalities',
    ],
    labelSummary: 'SDG 3: Good Health \u2022 SDG 10: Reduced Inequalities',
    title: 'Healthcare & Clinical Access',
    subtitle: 'Preventive Diagnostics & Rural Care Delivery',
    summary:
      'Preventive diagnostics, rural triage, and continuous patient care.',
    prompts: [
      'AI-assisted rural symptom triage and referral routing',
      'Low-bandwidth maternal and chronic care adherence tools',
      'Accessible early-risk mental health screening apps',
    ],
    evaluation:
      'Clinical safety guardrails, offline-first reliability, and inclusive patient usability.',
    imgUrl: THEME_01_IMG,
  },
  {
    id: 1,
    sdgCode: 'SDG 4 & 8',
    sdgGoals: [
      'SDG 4: Quality Education',
      'SDG 8: Decent Work and Economic Growth',
    ],
    labelSummary: 'SDG 4: Quality Education \u2022 SDG 8: Decent Work',
    title: 'Equitable Education & Skill Pathways',
    subtitle: 'Adaptive Learning & Practical Employability',
    summary:
      'Regional-language STEM sandboxes and inclusive skill-building platforms.',
    prompts: [
      'Vernacular STEM and coding sandboxes for learners',
      'Assistive interfaces for visually impaired and neurodiverse students',
      'Skill-gap diagnostics paired with verified project portfolios',
    ],
    evaluation:
      'Pedagogical clarity, multilingual accessibility, and lightweight device performance.',
    imgUrl: THEME_02_IMG,
  },
  {
    id: 2,
    sdgCode: 'SDG 7 & 13',
    sdgGoals: [
      'SDG 7: Affordable and Clean Energy',
      'SDG 13: Climate Action',
    ],
    labelSummary: 'SDG 7: Clean Energy \u2022 SDG 13: Climate Action',
    title: 'Clean Energy & Climate Resilience',
    subtitle: 'Microgrid Intelligence & Hazard Readiness',
    summary:
      'Solar microgrid forecasting and hyperlocal climate risk alerts.',
    prompts: [
      'Campus solar microgrid load-forecasting and peak balancing',
      'Hyperlocal heatwave, flood, and air-quality alert networks',
      'Carbon footprint auditing for regional logistics and plants',
    ],
    evaluation:
      'Forecasting accuracy, live telemetry integration, and measurable emission reduction.',
    imgUrl: THEME_03_IMG,
  },
  {
    id: 3,
    sdgCode: 'SDG 6 & 2',
    sdgGoals: [
      'SDG 6: Clean Water and Sanitation',
      'SDG 2: Zero Hunger',
    ],
    labelSummary: 'SDG 6: Clean Water \u2022 SDG 2: Zero Hunger',
    title: 'Clean Water & Sustainable Agritech',
    subtitle: 'Precision Irrigation & Food Supply Security',
    summary:
      'Water-quality analytics, groundwater alerts, and farm supply tracking.',
    prompts: [
      'Groundwater depletion alerts and drip-irrigation scheduling',
      'Water contamination detection and distribution leak analytics',
      'Cold-chain spoilage prevention and farm-to-market price transparency',
    ],
    evaluation:
      'Field deployability, water/crop resource savings, and farmer usability.',
    imgUrl: THEME_04_IMG,
  },
  {
    id: 4,
    sdgCode: 'SDG 9 & 17',
    sdgGoals: [
      'SDG 9: Industry, Innovation and Infrastructure',
      'SDG 17: Partnerships for the Goals',
    ],
    labelSummary: 'SDG 9: Industry & Infrastructure \u2022 SDG 17: Partnerships',
    title: 'Resilient Industry & Civic Infrastructure',
    subtitle: 'Interoperable Public Systems & Predictive Maintenance',
    summary:
      'Predictive utility maintenance and interoperable civic data workflows.',
    prompts: [
      'Predictive fault detection for transit fleets and power grids',
      'Consent-driven civic data exchange and citizen service workflows',
      'Supply-chain disruption resilience for small regional enterprises',
    ],
    evaluation:
      'System architecture robustness, API standards compliance, and security.',
    imgUrl: THEME_05_IMG,
  },
  {
    id: 5,
    sdgCode: 'SDG 11 & 12',
    sdgGoals: [
      'SDG 11: Sustainable Cities and Communities',
      'SDG 12: Responsible Consumption and Production',
    ],
    labelSummary: 'SDG 11: Sustainable Cities \u2022 SDG 12: Circularity',
    title: 'Sustainable Cities & Circular Economy',
    subtitle: 'Zero-Waste Urban Loops & Smart Mobility',
    summary:
      'Smart waste sorting, urban transit loops, and circular material tracking.',
    prompts: [
      'Vision-based waste sorting and municipal collection routing',
      'First-and-last-mile public transit and commuter safety mapping',
      'Industrial byproduct exchange and packaging lifecycle trackers',
    ],
    evaluation:
      'Circularity impact, urban scalability, and operational cost reduction.',
    imgUrl: THEME_06_IMG,
  },
  {
    id: 6,
    sdgCode: 'SDG 8 & 16',
    sdgGoals: [
      'SDG 8: Decent Work and Economic Growth',
      'SDG 16: Peace, Justice and Strong Institutions',
    ],
    labelSummary: 'SDG 8: Decent Work \u2022 SDG 16: Strong Institutions',
    title: 'Inclusive Livelihoods & Transparent Institutions',
    subtitle: 'Worker Protection, Fair Access & Civic Trust',
    summary:
      'Worker safety credentials, fair credit, and civic accountability tools.',
    prompts: [
      'Multilingual gig-worker wage, safety, and skill verification',
      'Tamper-evident public procurement and grievance tracking',
      'Accessible legal-aid and public scheme eligibility navigation',
    ],
    evaluation:
      'Auditability, user trust, and barrier-free access across literacy levels.',
    imgUrl: THEME_07_IMG,
  },
  {
    id: 7,
    sdgCode: 'SDG 1, 5, 14 & 15',
    sdgGoals: [
      'SDG 1: No Poverty',
      'SDG 5: Gender Equality',
      'SDG 14 & 15: Life Below Water & On Land',
    ],
    labelSummary: 'SDG 1, 5, 14 & 15: Cross-Goal Social Impact',
    title: 'Open Cross-SDG Social Innovation',
    subtitle: 'Multi-Goal Engineering for Measurable Impact',
    summary:
      'Original software prototypes tackling any measurable UN SDG target.',
    prompts: [
      'Biodiversity, forest-fire, or coastal monitoring software',
      'Safety, financial inclusion, and community health networks',
      'Cross-cutting software tools for poverty and disaster relief',
    ],
    evaluation:
      'Problem originality, working prototype completeness, and clear UN SDG target mapping.',
    imgUrl: THEME_08_IMG,
  },
];

const registrationLive = isRegistrationLive();

export const TIMELINE_EVENTS = [
  {
    id: 0,
    lane: 0,
    date: registrationLive ? 'OPEN NOW' : 'COMING SOON',
    shortDate: registrationLive ? 'OPEN' : 'SOON',
    phase: 'REGISTRATION',
    accent: 'gold',
    title: 'Registration on Unstop',
    details: registrationLive
      ? 'Register a same-college team of 2\u20134 under any UN SDG track.'
      : 'Join WhatsApp for registration opening alerts (teams of 2\u20134).',
    spec1Label: 'TEAM SIZE',
    spec1Value: '2\u20134 Students',
    spec2Label: 'ROUND 1 FEE',
    spec2Value: '\u20b9150 / Person',
  },
  {
    id: 1,
    lane: -1,
    date: 'JAN 15, 2027',
    shortDate: 'JAN 15',
    phase: 'RESOURCES',
    accent: 'gold',
    title: 'Official Pitch Deck Template',
    details: 'Download the standardized Round 1 presentation deck template.',
    spec1Label: 'DELIVERABLE',
    spec1Value: 'Official PPT Format',
    spec2Label: 'ACCESS',
    spec2Value: 'Unstop & WhatsApp',
  },
  {
    id: 2,
    lane: 1,
    date: 'FEB 12, 2027 \u2022 11:59 PM IST',
    shortDate: 'FEB 12',
    phase: 'DEADLINE',
    accent: 'gold',
    title: 'Registration Close & Track Cutoff',
    details:
      "You can't change your track or team members after this cutoff.",
    spec1Label: 'CUTOFF TIME',
    spec1Value: '11:59 PM IST',
    spec2Label: 'RULE',
    spec2Value: 'Track & Team Final',
  },
  {
    id: 3,
    lane: 0,
    date: 'FEB 13\u201314, 2027 \u2022 CLOSES 7:07 PM IST',
    shortDate: 'FEB 13\u201314',
    phase: 'ROUND 01 \u2022 ONLINE',
    accent: 'gold',
    title: 'Online Round 1 Submissions',
    details:
      'Submit PPT, prototype, repo, and demo video before Feb 14, 7:07 PM IST.',
    spec1Label: 'CLOSES SHARPLY',
    spec1Value: 'Feb 14, 7:07 PM IST',
    spec2Label: 'MODE',
    spec2Value: '100% Online Remote',
  },
  {
    id: 4,
    lane: -1,
    date: 'FEB 18, 2027',
    shortDate: 'FEB 18',
    phase: 'SELECTION',
    accent: 'blue',
    title: 'Finalist Shortlist Announcement',
    details:
      'Shortlist announced on Unstop and WhatsApp; finalists pay no finale fee.',
    spec1Label: 'ANNOUNCEMENT',
    spec1Value: 'Unstop & WhatsApp',
    spec2Label: 'FINALE FEE',
    spec2Value: 'Free (\u20b90) for Finalists',
  },
  {
    id: 5,
    lane: 1,
    date: 'FEB 25, 2027',
    shortDate: 'FEB 25',
    phase: 'ROUND 02 \u2022 DAY 01',
    accent: 'blue',
    title: '24-Hour On-Campus Kickoff',
    details: 'Shortlisted teams check in at KPRIET, Coimbatore to build.',
    spec1Label: 'VENUE',
    spec1Value: 'KPRIET, Coimbatore',
    spec2Label: 'FACILITIES',
    spec2Value: 'Wi-Fi, Power & Food',
  },
  {
    id: 6,
    lane: -1,
    date: 'FEB 25\u201326, 2027',
    shortDate: 'FEB 25\u201326',
    phase: 'MENTORSHIP',
    accent: 'blue',
    title: 'Overnight Build & Checkpoints',
    details: 'Overnight software sprint with live mentor checkpoints.',
    spec1Label: 'REVIEWS',
    spec1Value: 'Live Mentor Feedback',
    spec2Label: 'FOCUS',
    spec2Value: 'Working Software',
  },
  {
    id: 7,
    lane: 0,
    date: 'FEB 26, 2027',
    shortDate: 'FEB 26',
    phase: 'CHAMPIONSHIP',
    accent: 'gold',
    title: 'Final Jury Pitch & \u20b930,000 Prize Pool',
    details: 'Live demo pitch to the jury and \u20b930,000 total cash prize pool.',
    spec1Label: 'PRIZE POOL',
    spec1Value: '\u20b930,000 Cash',
    spec2Label: 'VENUE',
    spec2Value: 'KPRIET, Coimbatore',
  },
];

export const TIMELINE_BADGES = [
  registrationLive ? 'OPEN' : 'SOON',
  'TEMPLATE',
  '11:59 PM IST',
  '7:07 PM IST',
  'SHORTLIST',
  'KPRIET',
  '24 HOURS',
  'FINALE',
];

export const ROUND1_CRITERIA = [
  {
    num: '01',
    tag: 'MANDATORY GATE',
    weight: 'Required',
    title: 'Complete Required Submissions',
    summary:
      'Submit all four: official PPT, working prototype, code repo, and demo video.',
    note: 'Incomplete entries are filtered before scoring.',
  },
  {
    num: '02',
    tag: 'THEME FIT',
    weight: '15%',
    title: 'Problem Relevance to SDG Theme',
    summary:
      'Clear alignment with a genuine challenge inside your chosen SDG track.',
    note: 'Grounded in real domain context.',
  },
  {
    num: '03',
    tag: 'SOLUTION FIT',
    weight: '20%',
    title: 'Solution Relevance to Problem',
    summary:
      'Directly addresses the root problem with focused software features.',
    note: 'Clear problem-to-feature traceability.',
  },
  {
    num: '04',
    tag: 'ENGINEERING',
    weight: '20%',
    title: 'Efficiency of the Solution',
    summary:
      'Clean architecture, responsive execution, and sensible compute use.',
    note: 'Optimized runtime and data design.',
  },
  {
    num: '05',
    tag: 'SDG IMPACT',
    weight: '15%',
    title: 'UN SDG Target Mapping',
    summary:
      'Measurable outcomes mapped cleanly to UN Sustainable Development Goals.',
    note: 'Quantifiable sustainability impact.',
  },
  {
    num: '06',
    tag: 'EXECUTION',
    weight: '15%',
    title: 'Working Prototype & Demo Proof',
    summary:
      'Live working prototype shown in your demo video and source repository.',
    note: 'Code-backed software required.',
  },
  {
    num: '07',
    tag: 'ORIGINALITY',
    weight: '10%',
    title: 'Innovation & Technical Novelty',
    summary:
      'Original engineering depth beyond generic templates or wrappers.',
    note: 'Thoughtful technical differentiation.',
  },
  {
    num: '08',
    tag: 'ADOPTION',
    weight: '5%',
    title: 'Usability & Practical Feasibility',
    summary:
      'Accessible interface built for realistic field or community adoption.',
    note: 'Ready for target users.',
  },
];

export const FAQ_ITEMS = [
  {
    num: '01',
    category: 'ELIGIBILITY',
    filterGroup: 'ELIGIBILITY & FEES',
    question: 'Who can take part?',
    answer:
      'Any college student from any department or stream in teams of 2\u20134. Inter-department teams from the same college are allowed; mixed teams across different colleges are not allowed.',
  },
  {
    num: '02',
    category: 'FEES',
    filterGroup: 'ELIGIBILITY & FEES',
    question: 'What does it cost?',
    answer:
      '\u20b9150 per person for Round 1 (\u20b9300\u2013\u20b9600 per team). Shortlisted teams pay nothing for the 24-hour on-campus finale at KPRIET.',
  },
  {
    num: '03',
    category: 'ROUND 01',
    filterGroup: 'ROUND 01 ONLINE',
    question: 'What do we submit and when?',
    answer:
      'Submit your official PPT, working prototype, code repository, and demo video. Round 1 submissions close sharply on Feb 14, 2027 at 7:07 PM IST (template and detailed guidelines shared via Unstop and the WhatsApp group).',
  },
  {
    num: '04',
    category: 'PRIZES',
    filterGroup: 'ROUND 02 FINALE',
    question: 'What do we win?',
    answer:
      'A \u20b930,000 total cash prize pool, plus participation certificates for every team completing a valid Round 1 submission.',
  },
  {
    num: '05',
    category: 'CAMPUS & OD',
    filterGroup: 'ROUND 02 FINALE',
    question: 'What about travel, stay, food, and OD letters?',
    answer:
      'Food and refreshments are provided on campus during the 24-hour finale along with Wi-Fi and power; reach out on the WhatsApp group or algo15@kpriet.ac.in for travel, accommodation, or OD letter queries.',
  },
  {
    num: '06',
    category: 'THEMES',
    filterGroup: 'ROUND 01 ONLINE',
    question:
      'Can we combine multiple UN SDGs or pitch an original problem?',
    answer:
      'Yes. Pick any of the 7 SDG tracks or Track 08 (Open Cross-SDG) to tackle a real-world UN Sustainable Development Goal challenge.',
  },
  {
    num: '07',
    category: 'BUILD RULES',
    filterGroup: 'ROUND 01 ONLINE',
    question: 'Are open-source libraries, APIs, and AI tools allowed?',
    answer:
      'Yes. Public open-source packages, APIs, and AI tools are allowed when your team authors the core solution and discloses tool usage.',
  },
  {
    num: '08',
    category: 'ROUND 02',
    filterGroup: 'ROUND 02 FINALE',
    question: 'When are Round 2 timings and shortlist details shared?',
    answer:
      'Shortlist notices, Round 2 check-in timings, and campus instructions will be announced via Unstop and the official WhatsApp group.',
  },
];

export const FAQ_FILTER_TABS = [
  'ALL',
  'ELIGIBILITY & FEES',
  'ROUND 01 ONLINE',
  'ROUND 02 FINALE',
];

export const RULES_DATA = [
  {
    num: '01',
    title: 'Eligibility & Same-College Teams',
    items: [
      'Open to college students from any department or academic stream in teams of 2\u20134 members.',
      'Inter-department teams within the same college are permitted.',
      'Mixed inter-college teams (combining members from different colleges) are not allowed.',
      "You can't change your track or team members after registration closes on Feb 12, 2027 (11:59 PM IST).",
    ],
  },
  {
    num: '02',
    title: 'Originality, Code & AI Disclosure',
    items: [
      'Submit original software built specifically for your chosen Algo15 SDG challenge.',
      'Public open-source frameworks, APIs, and AI coding assistants are allowed with clear attribution.',
      'All third-party libraries and AI assistance must be disclosed honestly; core architecture must be yours.',
      'Plagiarism, copied repositories, or fabricated demos result in immediate disqualification.',
    ],
  },
  {
    num: '03',
    title: 'Entry Fee & Refund Policy',
    items: [
      'Round 1 online entry is \u20b9150 per participant (\u20b9300\u2013\u20b9600 per team) via Unstop.',
      'Round 2 on-campus finale at KPRIET is completely free (\u20b90) for shortlisted finalist teams.',
      'Registration fees are non-refundable unless the organizers cancel the event.',
    ],
  },
  {
    num: '04',
    title: 'Project IP, Conduct & Appeals',
    items: [
      'Teams retain full intellectual property ownership of their ideas, prototypes, and source code.',
      'All participants must uphold respectful, harassment-free conduct online and on campus.',
      'Registration and coordination details are handled through Unstop and the official WhatsApp group.',
      'Questions, disputes, or appeals may be sent to algo15@kpriet.ac.in for organizer review.',
    ],
  },
];

export const COORDINATORS_DATA = [
  {
    groupLabel: 'FACULTY COORDINATORS',
    badgeLabel: 'FACULTY ADVISOR',
    dotColor: '#FFBE55',
    labelColor: 'text-[#FDE6B8]',
    cardBorder: 'border-[#FFD68C]/30 hover:border-[#FFBE55]/65',
    badgeStyle: 'bg-[#FFBE55]/15 border-[#FFD68C]/40 text-[#FDE6B8]',
    ringStyle: 'border-[#FFD68C]/35 text-[#FFBE55]',
    members: [
      {
        id: 'fac-1',
        initials: 'PV',
        name: 'Dr. Priya V',
        role: 'Associate Professor',
        dept: 'Computer Science and Engineering',
        displayPhone: '99654 18490',
        dialHref: 'tel:+919965418490',
        copyValue: '9965418490',
      },
      {
        id: 'fac-2',
        initials: 'AM',
        name: 'Dr. Ambika M',
        role: 'Assistant Professor III',
        dept: 'Computer Science and Engineering',
        displayPhone: '87546 06290',
        dialHref: 'tel:+918754606290',
        copyValue: '8754606290',
      },
    ],
  },
  {
    groupLabel: 'STUDENT COORDINATORS',
    badgeLabel: 'STUDENT LEAD',
    dotColor: '#93C5FD',
    labelColor: 'text-[#93C5FD]',
    cardBorder: 'border-[#93C5FD]/30 hover:border-[#FFBE55]/65',
    badgeStyle: 'bg-[#93C5FD]/15 border-[#93C5FD]/35 text-[#C8DCEF]',
    ringStyle: 'border-[#93C5FD]/35 text-[#93C5FD]',
    members: [
      {
        id: 'stu-1',
        initials: 'SR',
        name: 'Sathya R V',
        role: 'Student Coordinator',
        dept: 'Computer Science and Engineering',
        displayPhone: '76049 03115',
        dialHref: 'tel:+917604903115',
        copyValue: '7604903115',
      },
      {
        id: 'stu-2',
        initials: 'VR',
        name: 'Vigasvel R',
        role: 'Student Coordinator',
        dept: 'Computer Science and Engineering',
        displayPhone: '90473 15372',
        dialHref: 'tel:+919047315372',
        copyValue: '9047315372',
      },
    ],
  },
];
