/**
 * Seed content served by the API.
 *
 * Everything here is a verified fact about Ritesh's work. Edit freely —
 * the frontend renders whatever this file (via the API) provides, and
 * falls back to a bundled copy in frontend/src/data/fallback.ts when
 * the backend is unreachable. After editing, regenerate the fallback so
 * the two cannot drift:
 *
 *   cd backend && npm run gen:fallback
 */

export interface Project {
  id: string;
  /** Display name; rendered uppercase by the UI. */
  name: string;
  /** Mono category line shown on the list row, e.g. "React · TypeScript". */
  meta: string;
  description: string;
  tech: string[];
  /** Live site URL, or null for case-study-only entries. */
  liveUrl: string | null;
  /** Source repository URL when public. */
  repoUrl?: string | null;
  /** Row button: press-start opens liveUrl, case-study selects the row. */
  cta: 'press-start' | 'case-study';
  /** Mono lines shown in the detail panel's terminal block. */
  panelLines: string[];
  /** Small line under the terminal block in the detail panel. */
  panelFooter: string;
  /** Short technical highlights rendered in the detail panel. */
  highlights?: string[];
}

export interface Skill {
  id: string;
  name: string;
  /** One honest line about where this is actually used. */
  description: string;
}

export interface Achievement {
  id: string;
  rank: string;
  title: string;
  detail: string;
  status: string;
  tone: 'red' | 'blue' | 'yellow';
  isNew: boolean;
}

export const projects: Project[] = [
  {
    id: 'netawatch',
    name: 'NetaWatch',
    meta: 'React · Spring Boot · PostgreSQL · JWT',
    description:
      'Deployed civic-tech platform tracking India’s 543 Lok Sabha MPs: financial disclosures, judicial declarations, parliamentary attendance, dynasty mapping, and constituency GIS data.',
    tech: ['React 18', 'TypeScript', 'Tailwind', 'Spring Boot', 'PostgreSQL', 'JWT'],
    liveUrl: 'https://netawatch.ai.studio',
    repoUrl: 'https://github.com/Ritesh7009/netawatch',
    cta: 'press-start',
    panelLines: [
      'AUDIT » DISCOVER » VERIFY',
      '543 LOK SABHA DOSSIERS',
      'SPRING BOOT + POSTGRESQL + JWT',
    ],
    panelFooter: 'PRESS START TO LAUNCH →',
    highlights: [
      'Spring Boot REST API with PostgreSQL and JWT-secured routes.',
      '543 Lok Sabha MP dossiers with financial, judicial, and GIS data.',
      'Frontend prepared for WebMCP agentic tooling.',
    ],
  },
  {
    id: 'kisansarthi',
    name: 'KisanSarthi',
    meta: 'Java · Spring Boot · WebSocket · React',
    description:
      'Farmer-centric procurement system for Smart India Hackathon 2026: compares centers by distance, queue, and predicted wait, with AI slot allocation and live digital tokens.',
    tech: ['Java 17', 'Spring Boot', 'WebSocket', 'Spring Security', 'PostgreSQL', 'Redis', 'React'],
    liveUrl: 'https://kisansarthi.ai.studio',
    repoUrl: 'https://github.com/Ritesh7009/KisanSarthi',
    cta: 'press-start',
    panelLines: [
      'QUEUE » TOKEN » TURN',
      'LIVE WAIT PREDICTION',
      'SIH 2026 · SIH26032',
    ],
    panelFooter: 'PRESS START TO LAUNCH →',
    highlights: [
      'Spring Boot REST + WebSocket backend with Redis live queue state.',
      'Python scikit-learn microservice for wait-time prediction.',
      'Digital token issuance and AI slot allocation.',
    ],
  },
  {
    id: 'nicsys-tea',
    name: 'NICSYS Tea',
    meta: 'Client Project · E-commerce · Razorpay',
    description:
      'Custom e-commerce site for a tea brand built directly with the owner — order placement, Razorpay payment integration, new brand identity, and packaging shipped together.',
    tech: ['E-commerce', 'Custom Backend', 'Razorpay', 'Brand Identity'],
    liveUrl: 'https://nicsys.ai.studio',
    cta: 'press-start',
    panelLines: [
      'BRAND » STOREFRONT » CHECKOUT',
      'CLIENT PROJECT · RAZORPAY',
      'IDENTITY + PACKAGING',
    ],
    panelFooter: 'PRESS START TO LAUNCH →',
    highlights: [
      'End-to-end order placement and Razorpay checkout integration.',
      'Shipped storefront, brand identity, and physical packaging together.',
    ],
  },
  {
    id: 'shopaura',
    name: 'ShopAura',
    meta: 'UI/UX Case Study',
    description:
      'Shopping app concept helping users discover viral fits from social media sites — completed full UI/UX design.',
    tech: ['UI/UX', 'Figma', 'Mobile App'],
    liveUrl: null,
    cta: 'case-study',
    panelLines: [
      'DISCOVER » CURATE » SHOP',
      'VIRAL FITS CONCEPT',
      'UI/UX COMPLETED',
    ],
    panelFooter: 'UI/UX CASE STUDY',
    highlights: [
      'Social-to-shop discovery flow and product curation screens in Figma.',
    ],
  },
];

/**
 * The 16 character-select skills, in display order (the UI lays them
 * out as a two-column table, row by row).
 */
export const stack: Skill[] = [
  { id: 'java', name: 'Java', description: 'Backend APIs and application logic.' },
  {
    id: 'spring-boot',
    name: 'Spring Boot',
    description: 'REST services, security and data access for NetaWatch and KisanSarthi.',
  },
  {
    id: 'spring-security-jwt',
    name: 'Spring Security & JWT',
    description: 'Token-based authentication securing NetaWatch’s API routes.',
  },
  {
    id: 'react',
    name: 'React',
    description: 'Component frontends for NetaWatch, KisanSarthi and this cabinet.',
  },
  {
    id: 'javascript-typescript',
    name: 'JavaScript / TypeScript',
    description: 'Typed frontend code, plus this portfolio’s Express API.',
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    description: 'Relational store behind NetaWatch and KisanSarthi.',
  },
  {
    id: 'sql',
    name: 'SQL',
    description: 'Queries, joins and schema design across both backends.',
  },
  {
    id: 'maven',
    name: 'Maven',
    description: 'Build and dependency management for the Spring Boot services.',
  },
  {
    id: 'vite',
    name: 'Vite',
    description: 'Dev server and bundler for the React frontends, this one included.',
  },
  {
    id: 'tailwind',
    name: 'Tailwind',
    description: 'Utility-first styling for shipped UIs, NetaWatch included.',
  },
  {
    id: 'git',
    name: 'Git',
    description: 'Version control for every project, solo and in teams.',
  },
  {
    id: 'docker',
    name: 'Docker',
    description: 'Containerised local setups and deployment images.',
  },
  {
    id: 'intellij',
    name: 'IntelliJ',
    description: 'Daily-driver IDE for the Java services.',
  },
  {
    id: 'dbeaver',
    name: 'DBeaver',
    description: 'Database inspection and query work against PostgreSQL.',
  },
  {
    id: 'linux',
    name: 'Linux',
    description: 'Development environment and server administration basics.',
  },
  {
    id: 'dsa',
    name: 'DSA',
    description: 'Data structures, algorithms, OOP, and DBMS fundamentals.',
  },
];

export const achievements: Achievement[] = [
  {
    id: 'algoverse-2024',
    rank: '01',
    title: 'Algoverse 2024 Finalist',
    detail: 'Microsoft Office, Noida · with GigIdentity',
    status: 'Finalist',
    tone: 'red',
    isNew: false,
  },
  {
    id: 'smart-india-hackathon',
    rank: '02',
    title: 'Smart India Hackathon',
    detail: 'Participant · 2026 · Problem Statement SIH26032',
    status: 'SIH 2026',
    tone: 'blue',
    isNew: true,
  },
  {
    id: 'hackathons-5plus',
    rank: '03',
    title: '5+ Hackathons',
    detail: 'Built and shipped full-stack prototypes across 5+ hackathons.',
    status: 'Active',
    tone: 'blue',
    isNew: false,
  },
  {
    id: 'vessel',
    rank: '04',
    title: 'Vessel',
    detail:
      'AI-powered emotional wellness platform (Figma) using wearable signals and behavioral patterns to estimate emotional depletion and suggest recovery steps.',
    status: 'In Progress',
    tone: 'yellow',
    isNew: false,
  },
  {
    id: 'gigidentity',
    rank: '05',
    title: 'GigIdentity',
    detail:
      'Platform helping gig workers and freelancers organize, manage, and retrieve their professional records via a structured digital identity.',
    status: 'Concept',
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

/**
 * Real leaderboard only — starts empty until visitors play and submit scores.
 */
export const seedScores: Array<{ name: string; score: number }> = [];
