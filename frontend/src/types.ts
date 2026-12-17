/** Shapes returned by the backend API (see backend/src/data.ts). */

export interface Project {
  id: string;
  name: string;
  meta: string;
  description: string;
  tech: string[];
  liveUrl: string | null;
  repoUrl?: string | null;
  cta: 'press-start' | 'case-study';
  panelLines: string[];
  panelFooter: string;
  highlights?: string[];
}

export interface Skill {
  id: string;
  name: string;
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

export type ArcadeGame = 'pong' | 'snake' | 'breakout' | 'dodge';

export interface ScoreRow {
  id: number;
  name: string;
  score: number;
  game: ArcadeGame;
  createdAt: string;
}

/** Where a piece of content came from — live API or bundled fallback. */
export type DataSource = 'api' | 'fallback';
