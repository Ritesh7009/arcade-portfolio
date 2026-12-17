/**
 * Builds the generated fallback TypeScript module string from backend/src/data.ts.
 * Shared by gen-fallback.ts and check-fallback.ts so CI detects drift cleanly.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { achievements, projects, seedScores, stack } from '../src/data.js';

export function buildFallbackSource(): string {
  const fallbackScores = seedScores.map((seed, i) => ({
    id: i + 1,
    name: seed.name,
    score: seed.score,
    game: 'pong' as const,
    createdAt: 'seed',
  }));

  return `/**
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
}

export const fallbackOutPath = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  'frontend',
  'src',
  'data',
  'fallback.ts',
);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(fallbackOutPath, buildFallbackSource(), 'utf8');
  console.log(`Wrote ${fallbackOutPath}`);
}
