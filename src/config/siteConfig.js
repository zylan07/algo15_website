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

// Centralized Site Configuration
export const SITE_CONFIG = {
  unstopUrl: '#register',
  pptTemplateUrl: '',
  countdownTargetISO: '2027-02-12T23:59:59+05:30',
  round1HighlightUntilISO: '2026-12-14T18:00:00+05:30',
  contactEmail: 'algo15@kpriet.ac.in',
  mailtoUrl: 'mailto:algo15@kpriet.ac.in',
  // Replace with official Algo15 WhatsApp community/contact link (final link pasted later)
  whatsappUrl: 'https://chat.whatsapp.com/',
  // Replace with official Algo15 Instagram profile link (final link pasted later)
  instagramUrl: 'https://www.instagram.com/',
  deskAnchorX: 60.25,
  deskAnchorY: 68.8,
  eventSubtitle: '24-Hour SDG-Based Inter-College Hackathon',
  venueLabel: 'KPRIET, Coimbatore',
};

export const UNSTOP_URL = SITE_CONFIG.unstopUrl;

export const SPONSORS_DATA = [
  {
    tierLabel: 'POWERED BY',
    featured: true,
    partners: [
      {
        id: 'unstop',
        name: 'Unstop',
        role: 'Official Hackathon & Registration Platform Partner',
        url: SITE_CONFIG.unstopUrl,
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

export const TIMELINE_EVENTS = [
  {
    id: 0,
    lane: 0,
    date: 'DEC 2026 \u2022 LIVE NOW',
    shortDate: 'DEC 2026',
    phase: 'REGISTRATION',
    accent: 'gold',
    title: 'Registrations Open on Unstop',
    details: 'Register a 2\u20134 student squad under any UN SDG track.',
    spec1Label: 'TEAM SIZE',
    spec1Value: '2\u20134 Students',
    spec2Label: 'ROUND 1 FEE',
    spec2Value: '\u20b9150 / Participant',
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
    spec2Value: 'All Registered Squads',
  },
  {
    id: 2,
    lane: 1,
    date: 'FEB 12, 2027 \u2022 23:59 IST',
    shortDate: 'FEB 12',
    phase: 'DEADLINE',
    accent: 'gold',
    title: 'Registration & Track Lock',
    details: 'Finalize 2\u20134 member roster, \u20b9150 fee, and track lock.',
    spec1Label: 'CUTOFF TIME',
    spec1Value: '11:59 PM IST',
    spec2Label: 'STATUS',
    spec2Value: 'Roster & Track Locked',
  },
  {
    id: 3,
    lane: 0,
    date: 'FEB 13\u201314, 2027',
    shortDate: 'FEB 13\u201314',
    phase: 'ROUND 01 \u2022 ONLINE',
    accent: 'gold',
    title: 'Online Prototype & Deck Sprint',
    details: 'Submit PPT, working MVP, source repo, and demo video online.',
    spec1Label: 'SUBMISSION',
    spec1Value: 'PPT + MVP + Video',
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
    details: 'Jury shortlist published; finalists advance at \u20b90 fee.',
    spec1Label: 'EVALUATION',
    spec1Value: 'Merit Jury Review',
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
    details: 'Shortlisted squads check in at KPRIET, Coimbatore to build.',
    spec1Label: 'VENUE',
    spec1Value: 'KPRIET, Coimbatore',
    spec2Label: 'DURATION',
    spec2Value: '24 Hours Non-Stop',
  },
  {
    id: 6,
    lane: -1,
    date: 'FEB 25\u201326, 2027',
    shortDate: 'FEB 25\u201326',
    phase: 'MENTORSHIP',
    accent: 'blue',
    title: 'Overnight Build & Checkpoints',
    details: 'Overnight software sprint with live mentor reviews.',
    spec1Label: 'REVIEWS',
    spec1Value: 'Live Mentor Audits',
    spec2Label: 'REQUIREMENT',
    spec2Value: 'Working Prototype',
  },
  {
    id: 7,
    lane: 0,
    date: 'FEB 26, 2027',
    shortDate: 'FEB 26',
    phase: 'CHAMPIONSHIP',
    accent: 'gold',
    title: 'Final Jury Pitch & \u20b930,000 Awards',
    details: 'Live demo pitch to the jury and \u20b930,000 cash awards.',
    spec1Label: 'PRIZE POOL',
    spec1Value: '\u20b930,000 Cash',
    spec2Label: 'VENUE',
    spec2Value: 'KPRIET, Coimbatore',
  },
];

export const TIMELINE_BADGES = [
  'OPEN',
  'TEMPLATE',
  '23:59 IST',
  'REMOTE',
  'MERIT',
  'KPRIET',
  '24 HOURS',
  'FINALE',
];

export const PRIZE_PILLARS = [
  {
    kicker: 'MERIT AWARDS',
    title: 'Cash Prize Pool \u2014 \u20b930,000',
    body: 'Distributed across top-performing finalist teams and standout SDG engineering solutions at the KPRIET campus finale.',
  },
  {
    kicker: 'FINALIST PERKS',
    title: 'Zero Finale Fee & Certificates',
    body: 'All Round 1 shortlisted squads receive free Round 2 entry, live mentorship, and official KPRIET participation credentials.',
  },
  {
    kicker: 'JURY EVALUATION',
    title: 'Four Judging Pillars',
    body: 'Evaluated on UN SDG Impact (30%), Working Prototype Execution (30%), Technical Architecture (25%), and Live Pitch Clarity (15%).',
  },
];

export const ROUND1_CRITERIA = [
  {
    num: '01',
    tag: 'MANDATORY GATE',
    weight: 'REQUIRED',
    title: 'Complete Required Submissions',
    summary:
      'Submit official PPT, working MVP, repo link, and short demo video.',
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
      'Live working MVP shown in the demo video and repo commits.',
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
    weight: '05%',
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
    question:
      'Who is eligible to participate in Algo15, and what is the team size?',
    answer:
      'Any undergraduate engineering team of 2 to 4 builders may participate. Register together on Unstop before February 12, 2027.',
  },
  {
    num: '02',
    category: 'FEES',
    filterGroup: 'ELIGIBILITY & FEES',
    question:
      'What is the registration fee, and does Round 2 cost extra?',
    answer:
      'Round 1 costs \u20b9150 per participant on Unstop. Round 2 is completely free (\u20b90) for shortlisted finalists.',
  },
  {
    num: '03',
    category: 'ROUND 01',
    filterGroup: 'ROUND 01 ONLINE',
    question: 'How does Round 1 work, and what deliverables are required?',
    answer:
      'Round 1 runs online on February 13\u201314, 2027. Submit the official PPT, working MVP, source repo link, and a short demo video.',
  },
  {
    num: '04',
    category: 'THEMES',
    filterGroup: 'ROUND 01 ONLINE',
    question:
      'Can we address multiple UN SDGs or pitch an original problem?',
    answer:
      'Yes. Choose any of the 7 SDG tracks or Track 08 (Open Cross-SDG) to map your software prototype to measurable UN SDG targets.',
  },
  {
    num: '05',
    category: 'ROUND 02',
    filterGroup: 'ROUND 02 FINALE',
    question:
      'When and where is the Round 2 Grand Finale held?',
    answer:
      'Shortlisted squads compete in a 24-hour sprint on February 25\u201326, 2027 at KPRIET, Coimbatore. Wi-Fi, power, food & refreshments are provided; the Round 2 rubric is shared with qualifiers.',
  },
  {
    num: '06',
    category: 'BUILD RULES',
    filterGroup: 'ROUND 01 ONLINE',
    question:
      'Are open-source libraries, APIs, and AI tools allowed?',
    answer:
      'Yes. Open-source tools, public APIs, and AI assistants are allowed when core architecture is built by your team and documented.',
  },
  {
    num: '07',
    category: 'FINALE PREP',
    filterGroup: 'ROUND 02 FINALE',
    question:
      'What should shortlisted finalists bring to KPRIET?',
    answer:
      'Bring laptops, chargers, and college ID cards. High-speed Wi-Fi, continuous power supply, and full food & refreshments are provided on campus.',
  },
  {
    num: '08',
    category: 'AWARDS',
    filterGroup: 'ROUND 02 FINALE',
    question: 'What prizes and certificates are awarded?',
    answer:
      'Top finalists share the \u20b930,000 cash prize pool. All valid Round 1 squads earn participation certificates and finalists receive CSE, KPRIET credentials.',
  },
];

export const FAQ_FILTER_TABS = [
  'ALL',
  'ELIGIBILITY & FEES',
  'ROUND 01 ONLINE',
  'ROUND 02 FINALE',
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
        name: 'Dr. PRIYA V',
        role: 'Associate Professor',
        dept: 'Computer Science and Engineering',
        displayPhone: '99654 18490',
        dialHref: 'tel:+919965418490',
        copyValue: '9965418490',
      },
      {
        id: 'fac-2',
        initials: 'AM',
        name: 'Dr. AMBIKA M',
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
