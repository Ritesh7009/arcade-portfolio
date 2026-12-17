/** Shapes returned by the backend API (see backend/src/data.ts). */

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

export type ArcadeGame = 'pong' | 'snake' | 'breakout' | 'dodge';

export interface ScoreRow {
  id: number;
  name: string;
  score: number;
  normalizedScore?: number;
  game: ArcadeGame;
  createdAt: string;
}

/** Where a piece of content came from — live API or bundled fallback. */
export type DataSource = 'api' | 'fallback';
