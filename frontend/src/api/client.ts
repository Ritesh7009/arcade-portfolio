import { API_BASE } from '../config';
import {
  fallbackAchievements,
  fallbackProjects,
  fallbackScores,
  fallbackStack,
} from '../data/fallback';
import type { Achievement, ArcadeGame, DataSource, Project, ScoreRow, Skill } from '../types';

/**
 * API client with graceful fallback.
 *
 * Reads (projects, stack, achievements, scores) fall back to bundled
 * data when the backend is unreachable, so the page never looks broken.
 * Writes (score submit, contact form) never fake success — they throw
 * with a human-readable message the UI can show honestly.
 */

const TIMEOUT_MS = 4000;

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers: HeadersInit = {
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    };
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: controller.signal,
      headers,
    });
    const body: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const message =
        body !== null &&
        typeof body === 'object' &&
        'error' in body &&
        typeof (body as { error: unknown }).error === 'string'
          ? (body as { error: string }).error
          : `Request failed (${res.status})`;
      const details =
        body !== null &&
        typeof body === 'object' &&
        'details' in body &&
        Array.isArray((body as { details: unknown }).details)
          ? ((body as { details: string[] }).details as string[])
          : [];
      throw new Error(details.length > 0 ? `${message}: ${details.join('; ')}` : message);
    }
    if (body === null || typeof body !== 'object') {
      throw new Error('API returned an unexpected non-JSON response');
    }
    return body as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface Loaded<T> {
  data: T;
  source: DataSource;
}

async function loadWithFallback<Raw, T>(
  path: string,
  pick: (body: Raw) => T,
  fallback: T,
): Promise<Loaded<T>> {
  try {
    const body = await fetchJson<Raw>(path);
    return { data: pick(body), source: 'api' };
  } catch {
    return { data: fallback, source: 'fallback' };
  }
}

export const loadProjects = (): Promise<Loaded<Project[]>> =>
  loadWithFallback<{ projects: Project[] }, Project[]>(
    '/api/projects',
    (b) => b.projects,
    fallbackProjects,
  );

export const loadStack = (): Promise<Loaded<Skill[]>> =>
  loadWithFallback<{ stack: Skill[] }, Skill[]>('/api/stack', (b) => b.stack, fallbackStack);

export const loadAchievements = (): Promise<Loaded<Achievement[]>> =>
  loadWithFallback<{ achievements: Achievement[] }, Achievement[]>(
    '/api/achievements',
    (b) => b.achievements,
    fallbackAchievements,
  );

export const loadScores = (game?: ArcadeGame): Promise<Loaded<ScoreRow[]>> => {
  const path = game ? `/api/scores?game=${game}` : '/api/scores';
  const fallback = game ? fallbackScores.filter((s) => s.game === game) : fallbackScores;
  return loadWithFallback<{ scores: ScoreRow[] }, ScoreRow[]>(path, (b) => b.scores, fallback);
};

export async function submitScore(
  name: string,
  score: number,
  game: ArcadeGame = 'pong',
): Promise<ScoreRow> {
  const body = await fetchJson<{ score: ScoreRow }>('/api/scores', {
    method: 'POST',
    body: JSON.stringify({ name, score, game }),
  });
  // Let the HighScores section know to refresh.
  window.dispatchEvent(new CustomEvent('arcade:scores-updated', { detail: { game } }));
  return body.score;
}

export async function submitContact(
  name: string,
  email: string,
  message: string,
  website = '',
): Promise<void> {
  await fetchJson<{ ok: true; id: number }>('/api/contact', {
    method: 'POST',
    body: JSON.stringify({ name, email, message, website }),
  });
}
