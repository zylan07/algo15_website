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
      'Digital health platforms and clinical decision tools that expand early disease screening, rural triage, and continuous patient adherence.',
    prompts: [
      'AI-assisted rural symptom triage and primary-to-tertiary referral routing',
      'Low-bandwidth maternal, pediatric, and chronic medication adherence systems',
      'Accessible mental well-being early-risk screening and support tools',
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
      'Inclusive learning environments bridging regional language gaps, virtual laboratory access, and verified industry skill pathways.',
    prompts: [
      'Vernacular interactive STEM and programming sandboxes for underserved learners',
      'Assistive learning interfaces for visually impaired and neurodiverse students',
      'Automated skill-gap diagnostics paired with project-verified portfolios',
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
      'Predictive software and control systems accelerating renewable energy adoption, grid stability, and hyperlocal climate adaptation.',
    prompts: [
      'Campus and community solar microgrid load-forecasting and peak balancing',
      'Hyperlocal heatwave, flood, and air-quality early-warning alert networks',
      'Automated carbon footprint auditing for regional manufacturing and logistics',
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
      'Resource-efficient water quality monitoring, groundwater protection, and post-harvest supply tools for resilient agriculture.',
    prompts: [
      'Real-time groundwater depletion alerts and precision drip-irrigation scheduling',
      'Water contamination detection and municipal distribution leak analytics',
      'Cold-chain spoilage prevention and direct farm-to-market price transparency',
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
      'Dependable digital public infrastructure, fault-tolerant utility monitoring, and open data exchange protocols.',
    prompts: [
      'Predictive fault detection for public transit fleets and power utilities',
      'Consent-driven civic data interoperability and citizen service workflows',
      'Digital twin and supply-chain disruption resilience for small enterprises',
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
      'Circular resource systems improving municipal waste recovery, low-emission urban transit, and sustainable material lifecycles.',
    prompts: [
      'Computer-vision waste sorting and dynamic municipal collection routing',
      'First-and-last-mile public transit optimization and commuter safety mapping',
      'Industrial byproduct exchange and circular packaging lifecycle trackers',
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
      'Digital tools that strengthen workplace safety, micro-enterprise credit access, and verifiable public accountability.',
    prompts: [
      'Multilingual gig-worker wage, safety, and skill-credential verification',
      'Tamper-evident public procurement and community grievance tracking',
      'Accessible legal-aid and government scheme eligibility navigation',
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
      'An open track for original full-stack or hardware-software prototypes addressing any measurable UN Sustainable Development Goal target.',
    prompts: [
      'Biodiversity, forest-fire, or coastal ecosystem monitoring systems',
      'Women\u2019s safety, financial inclusion, and community health networks',
      'Original cross-cutting solutions tackling poverty alleviation and disaster relief',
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
    details:
      'Form a squad of 2 to 4 engineering students, select one of the eight UN SDG innovation tracks, and complete your online team enrollment.',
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
    details:
      'Download the standardized Algo15 presentation template outlining problem validation, technical architecture, and measurable SDG impact.',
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
    details:
      'Final cutoff to finalize your 2\u20134 member roster, complete fee payment, and lock your chosen SDG problem statement before Round 1 begins.',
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
    details:
      'Submit your completed SDG pitch deck (PPT), working software prototype, source repository link, and demo walkthrough video remotely.',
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
    details:
      'Jury evaluation results are published. Top-scoring squads receive official invitations and qualify for the on-campus grand finale.',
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
    details:
      'Shortlisted finalist teams report on campus at KPRIET, Coimbatore for the opening briefing and launch of the 24-hour non-stop build.',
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
    details:
      'Code, test, and refine your working solution across the night with scheduled technical and product reviews from faculty and industry mentors.',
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
    details:
      'Demonstrate your finished live prototype before the final judging panel, followed by merit honors and the \u20b930,000 cash prize ceremony.',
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
      'Every team must submit all four mandatory Round 1 deliverables\u2014official pitch deck (PPT), working MVP prototype, source code repository, and demo walkthrough video.',
    note: 'Incomplete entries are filtered prior to scoring.',
  },
  {
    num: '02',
    tag: 'THEME FIT',
    weight: '15%',
    title: 'Problem Relevance to SDG Theme',
    summary:
      "How accurately the chosen problem statement reflects a genuine, pressing challenge within the team's selected Algo15 UN SDG innovation track.",
    note: 'Grounded in clear domain context.',
  },
  {
    num: '03',
    tag: 'SOLUTION FIT',
    weight: '20%',
    title: 'Solution Relevance to Problem',
    summary:
      'How directly and practically the proposed system solves the actual root cause of the stated problem rather than offering generic or tangential features.',
    note: 'Clear problem-to-feature traceability.',
  },
  {
    num: '04',
    tag: 'ENGINEERING',
    weight: '20%',
    title: 'Efficiency of the Solution',
    summary:
      'Algorithmic efficiency, low-latency responsiveness, clean system architecture, and sensible compute or bandwidth footprint for real-world deployment.',
    note: 'Optimized resource and runtime design.',
  },
  {
    num: '05',
    tag: 'SDG IMPACT',
    weight: '15%',
    title: 'UN SDG Target Mapping',
    summary:
      'Explicit mapping of solution outcomes to measurable UN Sustainable Development Goal targets with realistic social, environmental, or economic impact metrics.',
    note: 'Quantifiable sustainability outcomes.',
  },
  {
    num: '06',
    tag: 'EXECUTION',
    weight: '15%',
    title: 'Working Prototype & Demo Proof',
    summary:
      'Functional end-to-end execution demonstrated in the live walkthrough video and verifiable repository commits\u2014slide-only concepts do not qualify.',
    note: 'Code-backed working MVP required.',
  },
  {
    num: '07',
    tag: 'ORIGINALITY',
    weight: '10%',
    title: 'Innovation & Technical Novelty',
    summary:
      'Originality of the engineering approach, thoughtful integration of algorithms or data workflows, and clear differentiation from existing off-the-shelf tools.',
    note: 'Creative problem-solving depth.',
  },
  {
    num: '08',
    tag: 'ADOPTION',
    weight: '05%',
    title: 'Usability & Practical Feasibility',
    summary:
      'Intuitive user workflow, accessibility across target user groups, and realistic path for field adoption by communities, institutions, or civic agencies.',
    note: 'Ready for real-world users.',
  },
];

export const FAQ_ITEMS = [
  {
    num: '01',
    category: 'ELIGIBILITY',
    filterGroup: 'ELIGIBILITY & FEES',
    question:
      'Who is eligible to participate in Algo15, and what is the required team size?',
    answer:
      'All undergraduate engineering students from any recognized college or university are eligible. Each squad must consist of 2 to 4 student builders. Inter-specialization teams are welcome, and every member must be registered under a single team entry on Unstop before February 12, 2027.',
  },
  {
    num: '02',
    category: 'FEES',
    filterGroup: 'ELIGIBILITY & FEES',
    question:
      'What is the registration fee, and is there any separate charge for the campus finale?',
    answer:
      'Round 1 carries a registration fee of \u20b9150 per participant, payable during team enrollment on Unstop. Squads shortlisted for the Round 2 24-hour on-campus grand finale at KPRIET, Coimbatore advance at zero additional fee (\u20b90).',
  },
  {
    num: '03',
    category: 'ROUND 01',
    filterGroup: 'ROUND 01 ONLINE',
    defaultOpen: true,
    question: 'How does Round 1 work, and what deliverables must our team submit?',
    answer:
      'Round 1 takes place 100% online on February 13\u201314, 2027. Every team must submit four mandatory deliverables: the official Algo15 pitch deck (PPT), a functional working MVP prototype, your source code repository link, and a short demo walkthrough video. Slide-only submissions without a working prototype will not qualify.',
  },
  {
    num: '04',
    category: 'THEMES',
    filterGroup: 'ROUND 01 ONLINE',
    question:
      'Can we build across multiple UN Sustainable Development Goals or bring our own problem statement?',
    answer:
      'Yes. You may select any of the seven dedicated UN SDG tracks or enter Track 08 (Open Cross-SDG Social Innovation) to propose an original engineering solution mapped to measurable UN SDG targets. All problem statements must clearly demonstrate relevance to the chosen track and real-world impact.',
  },
  {
    num: '05',
    category: 'ROUND 02',
    filterGroup: 'ROUND 02 FINALE',
    defaultOpen: true,
    question:
      'When and where is the Round 2 Grand Finale held, and how will judging work?',
    answer:
      'Shortlisted teams from Round 1 (announced February 18, 2027) will compete in a continuous 24-hour on-campus build on February 25\u201326, 2027 at KPRIET, Coimbatore. High-speed Wi-Fi, continuous power supply, and full food & refreshments are provided on campus, and the detailed Round 2 evaluation rubric and schedule will be shared directly with shortlisted squads.',
  },
  {
    num: '06',
    category: 'BUILD RULES',
    filterGroup: 'ROUND 01 ONLINE',
    question:
      'Are open-source libraries, APIs, and AI tools permitted during the hackathon?',
    answer:
      'Yes. Teams may use open-source frameworks, public datasets, cloud APIs, and AI developer tools to accelerate engineering, provided your core solution architecture and prototype are built by your team for Algo15 and all external dependencies are transparently documented in your repository and pitch.',
  },
  {
    num: '07',
    category: 'FINALE PREP',
    filterGroup: 'ROUND 02 FINALE',
    question:
      'What should shortlisted finalists bring to KPRIET for the 24-hour on-campus sprint?',
    answer:
      'All Round 2 finalists must bring their own laptops, chargers, and valid college student ID cards for campus check-in on February 25, 2027. High-speed Wi-Fi, dedicated power supply, and food & refreshments are provided throughout the 24-hour on-campus finale at KPRIET, Coimbatore.',
  },
  {
    num: '08',
    category: 'AWARDS',
    filterGroup: 'ROUND 02 FINALE',
    question: 'What prizes and certificates do participants receive?',
    answer:
      'Top-performing finalist teams share the \u20b930,000 cash prize pool and merit honors at the closing ceremony. Every team that submits a valid Round 1 entry receives official participation certification, and all Round 2 finalists receive on-campus finalist credentials from the Department of CSE, KPRIET.',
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
