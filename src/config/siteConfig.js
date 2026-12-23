export const HERO_BACKDROP_URL = '/images/algo15_hero_backdrop.webp';
export const HERO_BACKDROP_MOBILE_URL = '/images/algo15_hero_backdrop_mobile.webp';
export const MACRO_DESK_URL = '/images/algo15_macro_desk.webp';
export const MEADOW_SPRITE_ATLAS_URL = '';

export const PIGGY_EMPTY_URL = '/images/piggy_empty.webp';
export const PIGGY_FULL_URL = '/images/piggy_full.webp';

// Swap canonicalBaseUrl in one edit once KPRIET IT confirms the official college subdomain
export const CANONICAL_BASE_URL = 'https://algo15.kprcse.workers.dev';

// Centralized Site Configuration
export const SITE_CONFIG = {
  canonicalBaseUrl: CANONICAL_BASE_URL,
  unstopUrl:
    'https://unstop.com/p/algo15-24-hour-sdg-challenge-software-edition-kpr-institute-of-engineering-and-technology-kpriet-coimbatore-1882198',
  countdownTargetISO: '2027-02-12T19:07:00+05:30',
  contactEmail: 'algo15@kpriet.ac.in',
  mailtoUrl: 'mailto:algo15@kpriet.ac.in',
  whatsappUrl: 'https://chat.whatsapp.com/Gb6Ef43wdTvFJnhAlzYJ0Z',
  instagramUrl: 'https://www.instagram.com/algo15_codekaizen',
  deskAnchorX: 60.25,
  deskAnchorY: 68.8,
  eventSubtitle: '24-Hour Inter-College Software Hackathon',
  venueLabel: 'KPRIET, Coimbatore',
};

export const PROBLEM_STATEMENT_CONFIG = {
  isRevealed: false, // Flip to true on Feb 13, 2027 when Round 1 starts
  revealDateLabel: 'Feb 13, 2027',
  title: '', // Problem statement title when revealed
  summary: '', // Problem statement overview when revealed
  highlights: [], // Array of key requirements/constraints when revealed
  problemPdfUrl: '', // e.g. '/docs/algo15-problem-statement.pdf'
  reportGuidelinesPdfUrl: '', // e.g. '/docs/algo15-report-guidelines.pdf'
};

export function isRegistrationLive() {
  return Boolean(SITE_CONFIG.unstopUrl && SITE_CONFIG.unstopUrl.trim());
}

export function getRegistrationTarget() {
  const live = isRegistrationLive();
  return {
    live,
    href: live ? SITE_CONFIG.unstopUrl : '',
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
      ? 'Register a same-college team of 2\u20134 on the official Unstop portal.'
      : 'Register a same-college team of 2\u20134 on Unstop (link opening soon).',
    spec1Label: 'TEAM SIZE',
    spec1Value: '2\u20134 Students',
    spec2Label: 'ROUND 1 FEE',
    spec2Value: '\u20b9150 per person',
  },
  {
    id: 1,
    lane: 1,
    date: 'FEB 12, 2027 \u2022 7:07 PM IST',
    shortDate: 'FEB 12',
    phase: 'DEADLINE',
    accent: 'gold',
    title: 'Registration Close & Team Roster Cutoff',
    details:
      'Team registrations close at 7:07 PM IST; team rosters are locked after cutoff.',
    spec1Label: 'CUTOFF TIME',
    spec1Value: '7:07 PM IST',
    spec2Label: 'RULE',
    spec2Value: 'Same-College Teams',
  },
  {
    id: 2,
    lane: -1,
    date: 'FEB 13, 2027',
    shortDate: 'FEB 13',
    phase: 'CHALLENGE',
    accent: 'gold',
    title: 'Problem Statement Reveal',
    details:
      'One shared software problem statement and Report Guidelines PDF go live on Hackathon Day.',
    spec1Label: 'FORMAT',
    spec1Value: 'Single Shared Challenge',
    spec2Label: 'RESOURCES',
    spec2Value: 'Problem & Report PDFs',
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
      'Submit code.zip, report.pdf (with screenshots), and chat_transcripts.zip by Feb 14, 7:07 PM IST.',
    spec1Label: 'CLOSES SHARPLY',
    spec1Value: 'Feb 14, 7:07 PM IST',
    spec2Label: 'DELIVERABLES',
    spec2Value: '3 Required Files',
  },
  {
    id: 4,
    lane: -1,
    date: 'WITHIN 2 DAYS OF CLOSE',
    shortDate: 'FEB 16',
    phase: 'AI EVALUATION & RESULTS',
    accent: 'blue',
    title: 'Automated Evaluation & Results Portal',
    details:
      'Automated AI-assisted evaluation runs post-close; scores, feedback, shortlists & certificates release within 2 days.',
    spec1Label: 'DELIVERY',
    spec1Value: 'Results Portal (2 Days)',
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
  '7:07 PM IST',
  'REVEAL',
  '3 FILES',
  '2-DAY RESULTS',
  'KPRIET',
  '24 HOURS',
  'FINALE',
];

export const ROUND1_CRITERIA = [
  {
    num: '01',
    tag: 'ENGINEERING',
    weight: '35%',
    title: 'Technical Implementation & Code Quality',
    summary:
      'Working core logic, clean architecture, modularity, and code quality inside code.zip.',
    note: 'Core code functionality and clean structure.',
  },
  {
    num: '02',
    tag: 'AI WORKFLOW',
    weight: '25%',
    title: 'AI Orchestration & Chat Workflow',
    summary:
      'Problem decomposition, prompt steering, iterative debugging, and multi-tool workflow logged in chat_transcripts.zip + general.txt.',
    note: 'Clear multi-tool prompting and general.txt trail.',
  },
  {
    num: '03',
    tag: 'PROBLEM FIT',
    weight: '20%',
    title: 'Problem Fit & Solution Depth',
    summary:
      'How accurately and thoroughly the solution satisfies the shared brief and its core constraints.',
    note: 'Direct coverage of shared challenge goals.',
  },
  {
    num: '04',
    tag: 'INNOVATION',
    weight: '10%',
    title: 'Innovation & Practical Feasibility',
    summary:
      'Smart, realistic technical approach delivering real value without over-engineered fluff.',
    note: 'Grounded and buildable engineering.',
  },
  {
    num: '05',
    tag: 'PROOF & DOCS',
    weight: '10%',
    title: 'Report Clarity & Execution Proof',
    summary:
      'Clear architecture, setup steps, and mandatory working screenshots in report.pdf matching the code.',
    note: 'Screenshots must match code.zip execution.',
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
      '\u20b9150 per person for Round 1. Shortlisted teams pay nothing for the 24-hour on-campus finale at KPRIET.',
  },
  {
    num: '03',
    category: 'ROUND 01',
    filterGroup: 'ROUND 01 ONLINE',
    question: 'What are the 3 Round 1 files we submit?',
    answer:
      'Submit three files before Feb 14, 7:07 PM IST: (1) code.zip with clean source code (excluding node_modules, .venv, .git, and build artifacts), (2) report.pdf following the Report Guidelines PDF with mandatory working screenshots, and (3) chat_transcripts.zip containing .txt AI chat transcripts plus a general.txt workflow summary.',
  },
  {
    num: '04',
    category: 'EVALUATION',
    filterGroup: 'ROUND 01 ONLINE',
    question: 'How does automated evaluation work and when do results come out?',
    answer:
      'After Round 1 closes on Feb 14 at 7:07 PM IST, automated AI-assisted evaluation scores all valid 3-file submissions (there is no live leaderboard). Within 2 days, teams receive their score breakdown, strengths and improvements feedback, shortlist status, and participation certificates on the centralized results portal.',
  },
  {
    num: '05',
    category: 'CHALLENGE',
    filterGroup: 'ROUND 01 ONLINE',
    question: 'Do all teams build for the same Round 1 problem statement?',
    answer:
      'Yes. One shared problem statement goes live on Hackathon Day (Feb 13, 2027) so every team competes fairly on the same challenge. Never include personal API keys, passwords, or secrets inside code.zip or chat logs.',
  },
  {
    num: '06',
    category: 'PRIZES',
    filterGroup: 'ROUND 02 FINALE',
    question: 'What do we win?',
    answer:
      'A \u20b930,000 total cash prize pool, plus Round 1 participation certificates issued via the results portal.',
  },
  {
    num: '07',
    category: 'CAMPUS & OD',
    filterGroup: 'ROUND 02 FINALE',
    question: 'What about travel, stay, food, and OD letters?',
    answer:
      'Food, refreshments, Wi-Fi, and power are provided on campus during the 24-hour finale; reach out on the WhatsApp group (for Unstop-registered teams) or algo15@kpriet.ac.in for travel, accommodation, or OD letter queries.',
  },
  {
    num: '08',
    category: 'ROUND 02',
    filterGroup: 'ROUND 02 FINALE',
    question: 'When are Round 2 timings and shortlist details shared?',
    answer:
      'Shortlist decisions release within 2 days of Round 1 close on the results portal, with Round 2 check-in timings and campus instructions shared via Unstop and the approved WhatsApp group.',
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
    label: 'Eligibility',
    text: 'Open to all college departments; teams of 2\u20134 from the same college only (no mixed-college teams).',
  },
  {
    num: '02',
    label: 'Original Work & AI Logs',
    text: 'Build during the sprint; submit AI transcripts + general.txt; plagiarism disqualifies.',
  },
  {
    num: '03',
    label: 'Clean Code & Security',
    text: 'Exclude node_modules/.venv/.git from code.zip; never include personal API keys or secrets.',
  },
  {
    num: '04',
    label: 'Entry Fee & IP',
    text: '\u20b9150 per person for Round 1 (non-refundable unless cancelled); Round 2 is free; teams keep code IP.',
  },
  {
    num: '05',
    label: 'Evaluation & Support',
    text: 'Automated AI evaluation; results in 2 days. Contact algo15@kpriet.ac.in for queries.',
    email: 'algo15@kpriet.ac.in',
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
