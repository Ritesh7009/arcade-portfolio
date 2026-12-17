/**
 * Regenerates frontend/src/data/fallback.ts from the backend seed data
 * (src/data.ts) so the bundled offline copy can never drift from what
 * the API serves.
 *
 *   cd backend && npm run gen:fallback
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { achievements, projects, seedScores, stack } from '../src/data.js';

const here = dirname(fileURLToPath(import.meta.url));
const outPath = join(here, '..', '..', 'frontend', 'src', 'data', 'fallback.ts');

const fallbackScores = seedScores.map((seed, i) => ({
  id: i + 1,
  name: seed.name,
  score: seed.score,
  game: 'pong' as const,
  createdAt: 'seed',
}));

const body = `/**
 * Bundled offline copy of the API content.
 *
 * GENERATED from backend/src/data.ts — do not edit by hand. Regenerate
 * after changing seed content:
 *
 *   cd backend && npm run gen:fallback
 *
 * The API client uses this when the backend is unreachable so the page
 * never looks broken.
 */
import type { Achievement, Project, ScoreRow, Skill } from '../types';

export const fallbackProjects: Project[] = ${JSON.stringify(projects, null, 2)};

export const fallbackStack: Skill[] = ${JSON.stringify(stack, null, 2)};

export const fallbackAchievements: Achievement[] = ${JSON.stringify(achievements, null, 2)};

export const fallbackScores: ScoreRow[] = ${JSON.stringify(fallbackScores, null, 2)};
`;

writeFileSync(outPath, body, 'utf8');
console.log(`Wrote ${outPath}`);
