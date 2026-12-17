/**
 * Single source of truth for portfolio content served by the API.
 * After editing, regenerate the frontend's offline fallback:
 *
 *   cd backend && npm run gen:fallback
 */

export interface Project {
  id: string;
  name: string;
  meta: string;
  shortDescription: string;
  problem: string;
  contribution: string;
  tech: string[];
  challenges: string[];
  highlights: string[];
  outcomes: string[];
  screenshotUrl: string | null;
  screenshotAlt: string | null;
  liveUrl: string | null;
  repoUrl: string | null;
  cta: 'press-start' | 'case-study';
  panelLines: string[];
  panelFooter: string;
  featured: boolean;
}

export type SkillCategory =
  | 'Languages'
  | 'Backend'
  | 'Frontend'
  | 'Databases'
  | 'Tools & Infrastructure';

export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
  status: 'used' | 'learning';
  description: string;
  projects: string[];
}

export type AchievementCategory =
  | 'Winner'
  | 'Finalist'
  | 'Selected participant'
  | 'Participant'
  | 'Submitted project'
  | 'Personal project';

export interface Achievement {
  id: string;
  rank: string;
  title: string;
  detail: string;
  category: AchievementCategory;
  tone: 'red' | 'blue' | 'yellow';
  isNew: boolean;
}

export const projects: Project[] = [
  {
    id: 'mandisaathi',
    name: 'MandiSaathi',
    meta: 'Java 21 · Spring Boot · PostgreSQL · PWA · Gnani AI',
    shortDescription:
      'Voice-first multilingual agricultural market intelligence platform enabling Indian farmers to query official APMC mandi prices in Hindi, Punjabi, and English.',
    problem:
      'Smallholder farmers face language barriers on text-heavy government portals and lose margin to inter-mandi price dispersion without timely local rate comparisons.',
    contribution:
      'Built the Spring Boot backend, Agmarknet ingestion scheduler, Gnani speech integration, district-aware market resolution, grievance intake flow, and PWA offline caching.',
    tech: [
      'Java 21',
      'Spring Boot 3',
      'PostgreSQL 16',
      'Flyway',
      'React 19',
      'TypeScript',
      'Tailwind CSS',
      'TanStack Query',
      'PWA / IndexedDB',
      'Gnani AI',
      'Docker',
    ],
    challenges: [
      'Preventing silent market substitution when a spoken district query maps to only one reporting APMC yard.',
      'Bounding concurrent upstream voice STT/TTS calls with semaphore permits, timeouts, and 429 retry backoff.',
      'Keeping public price lookup functional on unstable rural connections via Service Worker allowlists and IndexedDB.',
    ],
    highlights: [
      'Gnani Prisma STT and Timbre TTS voice pipeline across Hindi, Punjabi, and Indian English.',
      'Nightly delta ingestion from data.gov.in Agmarknet feeds with Flyway V1–V6 PostgreSQL migrations.',
      'Same-date cross-mandi arbitrage guard and MS-2026 grievance tracking workflow.',
    ],
    outcomes: [
      'Deployed live web application with offline PWA shell and synthetic audio sandbox fallback for local development.',
    ],
    screenshotUrl: '/projects/mandisaathi.webp',
    screenshotAlt: 'MandiSaathi live interface showing multilingual voice search and live APMC mandi prices',
    liveUrl: 'https://mandisaathi.ai.studio/',
    repoUrl: 'https://github.com/Ritesh7009/MandiSaathi',
    cta: 'press-start',
    panelLines: [
      'VOICE » GROUND » COMPARE',
      'GNANI AI STT/TTS · AGMARKNET',
      'SPRING BOOT + POSTGRESQL + PWA',
    ],
    panelFooter: 'OPEN CASE STUDY OR LIVE APP',
    featured: true,
  },
  {
    id: 'netawatch',
    name: 'NetaWatch',
    meta: 'React 19 · TypeScript · Express · D3 · WebMCP',
    shortDescription:
      'Civic intelligence observatory tracking India’s 543 Lok Sabha MPs across financial disclosures, judicial records, parliamentary attendance, and constituency GIS data.',
    problem:
      'Public parliamentary attendance, election affidavits, and constituency records live across fragmented filings that are hard for citizens to compare.',
    contribution:
      'Built the interactive frontend modules, Express API gateway with rate limiting, D3/TopoJSON constituency visualizations, and ARIA-anchored WebMCP navigation hooks.',
    tech: [
      'React 19',
      'TypeScript',
      'Vite 6',
      'Tailwind CSS',
      'Express.js',
      'D3',
      'TopoJSON',
      'Recharts',
      'GSAP',
      'WebMCP',
    ],
    challenges: [
      'Structuring multi-tab dossier state with explicit ARIA tab/selection contracts so WebMCP browser agents can navigate reliably.',
      'Rendering 543-constituency vector maps and comparative financial ledgers without layout jank.',
    ],
    highlights: [
      '543 Lok Sabha MP dossiers spanning disclosures, judicial ledgers, attendance, and dynasty radar.',
      'Express.js backend gateway with express-rate-limit protection.',
      'WebMCP-ready semantic controls exposing structured deck navigation.',
    ],
    outcomes: [
      'Live civic intelligence deployment serving public constituency and parliamentary comparison views.',
    ],
    screenshotUrl: '/projects/netawatch.webp',
    screenshotAlt: 'NetaWatch live parliamentary evidence dashboard showing 543 MP search and audit cards',
    liveUrl: 'https://netawatch.ai.studio/',
    repoUrl: 'https://github.com/Ritesh7009/netawatch',
    cta: 'press-start',
    panelLines: [
      'AUDIT » DISCOVER » VERIFY',
      '543 LOK SABHA DOSSIERS',
      'EXPRESS + D3 + WEBMCP',
    ],
    panelFooter: 'OPEN CASE STUDY OR LIVE APP',
    featured: true,
  },
  {
    id: 'kisansarthi',
    name: 'KisanSarthi',
    meta: 'Java 21 · Spring Boot · PostgreSQL · Redis · WebSocket',
    shortDescription:
      'Smart APMC procurement and dynamic queue management platform for digital farmer slot booking, live token updates, and weighbridge workflows.',
    problem:
      'Manual grain procurement centers suffer from multi-hour truck queues, distress sales, and opaque weighbridge deductions.',
    contribution:
      'Designed the Spring Boot procurement backend, PostgreSQL + Flyway schema, Redis hot cache/locks, Express WebSocket proxy, and offline-capable React portal.',
    tech: [
      'Java 21',
      'Spring Boot 3',
      'Spring Security',
      'JWT',
      'PostgreSQL 16',
      'Redis 7',
      'Flyway',
      'Express.js',
      'WebSockets',
      'React 19',
      'Docker',
    ],
    challenges: [
      'Coordinating concurrent token issuance and weighbridge state transitions without double-booking mandi capacity.',
      'Keeping gate verification functional in intermittent connectivity zones with IndexedDB caching.',
    ],
    highlights: [
      'Kisan ID + OTP authentication, QR gate passes, and real-time queue updates over WebSockets.',
      'Redis-backed queue throttling paired with PostgreSQL + Flyway migrations.',
      'Two-stage weighment and Fair Average Quality (FAQ) deduction ledger.',
    ],
    outcomes: [
      'Built and submitted for Smart India Hackathon 2026 (Problem Statement SIH26032) with live demo deployment.',
    ],
    screenshotUrl: '/projects/kisansarthi.webp',
    screenshotAlt: 'KisanSarthi live farmer login and APMC digital token portal',
    liveUrl: 'https://kisansarthi.ai.studio/',
    repoUrl: 'https://github.com/Ritesh7009/KisanSarthi',
    cta: 'press-start',
    panelLines: [
      'SLOT » TOKEN » WEIGHBRIDGE',
      'REDIS + WEBSOCKET QUEUES',
      'SIH 2026 · SIH26032',
    ],
    panelFooter: 'OPEN CASE STUDY OR LIVE APP',
    featured: true,
  },
  {
    id: 'reposentry-ai',
    name: 'RepoSentry AI',
    meta: 'Developer Tooling · Static Analysis · GitLab CI',
    shortDescription:
      'Developer tooling project combining automated code analysis, static analysis integration, and AI-assisted remediation suggestions inside GitLab workflows.',
    problem:
      'Reviewing pull/merge requests manually often misses recurring static-analysis issues or slows down developer remediation.',
    contribution:
      'Built the automated code inspection pipeline connecting static analysis checks with structured remediation feedback in GitLab CI.',
    tech: ['Developer Tooling', 'Static Analysis', 'AI Remediation', 'GitLab CI'],
    challenges: [
      'Surfacing actionable remediation hints directly from static analysis findings without drowning developers in noise.',
      'Integrating analysis checks cleanly into automated GitLab workflow stages.',
    ],
    highlights: [
      'Automated static analysis execution integrated into GitLab merge-request workflows.',
      'Structured AI-assisted remediation suggestions grounded in flagged code findings.',
    ],
    outcomes: [
      'Repository and live deployment are private/unlinked; architectural summary provided.',
    ],
    screenshotUrl: null,
    screenshotAlt: null,
    liveUrl: null,
    repoUrl: null,
    cta: 'case-study',
    panelLines: [
      'SCAN » ANALYZE » REMEDIATE',
      'STATIC ANALYSIS + AI HINTS',
      'GITLAB WORKFLOW TOOLING',
    ],
    panelFooter: 'CASE STUDY — PRIVATE REPOSITORY',
    featured: true,
  },
  {
    id: 'nicsys-tea',
    name: 'NICSYS Tea',
    meta: 'Client E-commerce · Product Storefront · Razorpay',
    shortDescription:
      'Client e-commerce storefront built directly with the tea brand owner, covering product presentation, order flow, and Razorpay checkout integration.',
    problem:
      'The tea brand needed a dedicated online storefront and cohesive product identity to handle direct customer orders instead of relying solely on offline sales.',
    contribution:
      'Worked directly with the owner to translate business requirements into the product storefront, order placement flow, Razorpay payment integration, and packaging.',
    tech: ['E-commerce', 'Frontend', 'Order Management', 'Razorpay'],
    challenges: [
      'Aligning online product variants, pack sizing, and checkout expectations with the owner’s physical packaging workflow.',
    ],
    highlights: [
      'Storefront product presentation, order placement, and Razorpay payment integration.',
      'Shipped storefront and brand packaging requirements directly with the client.',
    ],
    outcomes: [
      'Live client storefront deployed at nicsys.ai.studio.',
    ],
    screenshotUrl: '/projects/nicsys-tea.webp',
    screenshotAlt: 'NICSYS Tea live e-commerce hero storefront displaying product showcase and shop actions',
    liveUrl: 'https://nicsys.ai.studio/',
    repoUrl: null,
    cta: 'press-start',
    panelLines: [
      'STOREFRONT » ORDER » CHECKOUT',
      'CLIENT PROJECT · RAZORPAY',
      'IDENTITY + PACKAGING',
    ],
    panelFooter: 'OPEN CASE STUDY OR LIVE APP',
    featured: true,
  },
  {
    id: 'shopaura',
    name: 'ShopAura',
    meta: 'Additional Project · UI/UX Concept',
    shortDescription:
      'UI/UX concept for a social shopping app helping users discover viral outfits and curated looks from social feeds.',
    problem:
      'Finding exact apparel items spotted in short-form social feeds usually requires manual screenshot searching across multiple stores.',
    contribution:
      'Designed the end-to-end mobile discovery, outfit curation, and product flow in Figma.',
    tech: ['UI/UX', 'Figma', 'Mobile App'],
    challenges: [
      'Keeping outfit discovery fast without cluttering mobile product cards.',
    ],
    highlights: [
      'Completed UI/UX screens for social-to-shop discovery and product browsing.',
    ],
    outcomes: [
      'UI/UX design complete; no public repository or live deployment.',
    ],
    screenshotUrl: null,
    screenshotAlt: null,
    liveUrl: null,
    repoUrl: null,
    cta: 'case-study',
    panelLines: [
      'DISCOVER » CURATE » SHOP',
      'VIRAL FITS CONCEPT',
      'UI/UX DESIGN COMPLETE',
    ],
    panelFooter: 'ADDITIONAL PROJECT',
    featured: false,
  },
];

export const stack: Skill[] = [
  // Languages
  {
    id: 'python',
    name: 'Python',
    category: 'Languages',
    status: 'learning',
    description: 'Currently exploring Python for backend services, scripting, and AI-powered backend workflows.',
    projects: ['Current learning focus'],
  },
  {
    id: 'java',
    name: 'Java',
    category: 'Languages',
    status: 'used',
    description: 'Primary backend language (Java 21) powering domain services, ingestion jobs, and DSA practice.',
    projects: ['MandiSaathi', 'KisanSarthi'],
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'Languages',
    status: 'used',
    description: 'Used across full-stack internship tasks, Express proxy gateways, and interactive browser apps.',
    projects: ['3skill Internship', 'NetaWatch'],
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    category: 'Languages',
    status: 'used',
    description: 'Strict typed React frontends, Express APIs, and 2D canvas game engines.',
    projects: ['MandiSaathi', 'NetaWatch', 'KisanSarthi', 'arcade-portfolio'],
  },
  {
    id: 'sql',
    name: 'SQL',
    category: 'Languages',
    status: 'used',
    description: 'Schema design, Flyway migrations, analytical queries, and indexed relational lookups.',
    projects: ['MandiSaathi', 'KisanSarthi', 'arcade-portfolio'],
  },

  // Backend
  {
    id: 'fastapi',
    name: 'FastAPI',
    category: 'Backend',
    status: 'learning',
    description: 'Currently learning FastAPI for building typed Python REST APIs and async AI service endpoints.',
    projects: ['Current learning focus'],
  },
  {
    id: 'spring-boot',
    name: 'Spring Boot',
    category: 'Backend',
    status: 'used',
    description: 'Production REST APIs, scheduled ingestion, Spring Security, and JPA persistence in Java 21.',
    projects: ['MandiSaathi', 'KisanSarthi'],
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    category: 'Backend',
    status: 'used',
    description: 'Backend runtime for this portfolio API, proxy servers, and 3skill internship services.',
    projects: ['arcade-portfolio', '3skill Internship', 'NetaWatch'],
  },
  {
    id: 'expressjs',
    name: 'Express.js',
    category: 'Backend',
    status: 'used',
    description: 'REST APIs, rate-limiting middleware, validation, and reverse-proxy gateways.',
    projects: ['arcade-portfolio', 'NetaWatch', 'KisanSarthi'],
  },
  {
    id: 'rest-apis',
    name: 'REST APIs',
    category: 'Backend',
    status: 'used',
    description: 'Versioned JSON APIs, structured error contracts, input validation, and pagination.',
    projects: ['MandiSaathi', 'KisanSarthi', 'arcade-portfolio'],
  },
  {
    id: 'websockets',
    name: 'WebSockets',
    category: 'Backend',
    status: 'used',
    description: 'Real-time procurement token updates and live queue synchronization.',
    projects: ['KisanSarthi'],
  },

  // Frontend
  {
    id: 'react',
    name: 'React',
    category: 'Frontend',
    status: 'used',
    description: 'Component-driven UIs, accessible dialogs, and interactive dashboards in React 19.',
    projects: ['MandiSaathi', 'NetaWatch', 'KisanSarthi', 'arcade-portfolio'],
  },
  {
    id: 'tailwind',
    name: 'Tailwind CSS',
    category: 'Frontend',
    status: 'used',
    description: 'Design-token styling and responsive layouts across all shipped web applications.',
    projects: ['MandiSaathi', 'NetaWatch', 'KisanSarthi', 'arcade-portfolio'],
  },
  {
    id: 'html',
    name: 'HTML',
    category: 'Frontend',
    status: 'used',
    description: 'Semantic landmarks, accessible forms, ARIA states, and SEO structured metadata.',
    projects: ['3skill Internship', 'arcade-portfolio'],
  },
  {
    id: 'css',
    name: 'CSS',
    category: 'Frontend',
    status: 'used',
    description: 'Custom themes, keyframe animations, reduced-motion guards, and responsive grids.',
    projects: ['3skill Internship', 'arcade-portfolio'],
  },

  // Databases
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    category: 'Databases',
    status: 'used',
    description: 'Primary relational database with Flyway versioned migrations and transactional writes.',
    projects: ['MandiSaathi', 'KisanSarthi'],
  },
  {
    id: 'redis',
    name: 'Redis',
    category: 'Databases',
    status: 'used',
    description: 'Hot queue caching and distributed coordination for live procurement centers.',
    projects: ['KisanSarthi'],
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    category: 'Databases',
    status: 'used',
    description: 'Embedded persistent storage via Node’s built-in node:sqlite in this portfolio backend.',
    projects: ['arcade-portfolio'],
  },

  // Tools & Infrastructure
  {
    id: 'git',
    name: 'Git',
    category: 'Tools & Infrastructure',
    status: 'used',
    description: 'Branch workflows, clean commits, and release management across solo and team repos.',
    projects: ['All repositories'],
  },
  {
    id: 'github',
    name: 'GitHub',
    category: 'Tools & Infrastructure',
    status: 'used',
    description: 'Source hosting, issue tracking, and GitHub Actions CI workflows.',
    projects: ['MandiSaathi', 'NetaWatch', 'KisanSarthi', 'arcade-portfolio'],
  },
  {
    id: 'docker',
    name: 'Docker',
    category: 'Tools & Infrastructure',
    status: 'used',
    description: 'Multi-stage Dockerfiles and Docker Compose stacks for backend, DB, and frontend services.',
    projects: ['MandiSaathi', 'KisanSarthi', 'arcade-portfolio'],
  },
  {
    id: 'linux',
    name: 'Linux',
    category: 'Tools & Infrastructure',
    status: 'used',
    description: 'Daily Ubuntu development environment, shell scripting, and container runtime debugging.',
    projects: ['Development & Deployment'],
  },
  {
    id: 'postman',
    name: 'Postman',
    category: 'Tools & Infrastructure',
    status: 'used',
    description: 'Testing REST endpoints, auth headers, validation errors, and rate-limit edge cases.',
    projects: ['MandiSaathi', 'KisanSarthi', 'arcade-portfolio'],
  },
];

export const achievements: Achievement[] = [
  {
    id: 'algoverse-2024',
    rank: '01',
    title: 'Algoverse 2024 — Finalist',
    detail: 'Microsoft Office, Noida · Built the GigIdentity digital identity concept.',
    category: 'Finalist',
    tone: 'red',
    isNew: false,
  },
  {
    id: 'smart-india-hackathon',
    rank: '02',
    title: 'Smart India Hackathon 2026',
    detail: 'Problem Statement SIH26032 · Built the KisanSarthi APMC procurement platform.',
    category: 'Participant',
    tone: 'blue',
    isNew: true,
  },
  {
    id: 'hackathons-5plus',
    rank: '03',
    title: '5+ Hackathons',
    detail: 'Built and shipped full-stack prototypes across 5+ hackathon events.',
    category: 'Participant',
    tone: 'blue',
    isNew: false,
  },
  {
    id: 'gigidentity',
    rank: '04',
    title: 'GigIdentity',
    detail:
      'Submitted concept platform helping gig workers and freelancers organize and retrieve verified records.',
    category: 'Submitted project',
    tone: 'yellow',
    isNew: false,
  },
  {
    id: 'vessel',
    rank: '05',
    title: 'Vessel',
    detail:
      'AI-assisted emotional wellness concept (Figma) estimating emotional depletion from wearable and behavioral signals.',
    category: 'Personal project',
    tone: 'yellow',
    isNew: false,
  },
];

export const ARCADE_GAMES = ['pong', 'snake', 'breakout', 'dodge'] as const;
export type ArcadeGame = (typeof ARCADE_GAMES)[number];

export const GAME_MAX_SCORE: Record<ArcadeGame, number> = {
  pong: 11,
  snake: 500,
  breakout: 500,
  dodge: 5000,
};

/** Real leaderboard only — starts empty until visitors play and submit scores. */
export const seedScores: Array<{ name: string; score: number }> = [];
