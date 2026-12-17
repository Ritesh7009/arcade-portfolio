import { GAME_META } from '../games/arcade';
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

class ApiError extends Error {}

const TIMEOUT_MS = 4000;

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const headers: HeadersInit = {
      ...(init?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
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
      throw new ApiError(details.length > 0 ? `${message}: ${details.join('; ')}` : message);
    }
    if (body === null || typeof body !== 'object') {
      throw new ApiError('API returned an unexpected non-JSON response');
    }
    if (init?.method === 'POST' && res.status !== 201) {
      throw new ApiError('The server did not confirm storage. Please retry.');
    }
    return body as T;
  } catch (error) {
    if (controller.signal.aborted) throw new ApiError('Request timed out. Please retry.');
    if (error instanceof TypeError && init?.method === 'POST') {
      throw new ApiError('Connection lost. Storage unconfirmed. Please retry.');
    }
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
}

export interface Loaded<T> {
  data: T;
  source: DataSource;
  failure?: 'offline' | 'temporary';
}

async function loadWithFallback<Raw, T>(
  path: string,
  pick: (body: Raw) => T,
  fallback: T,
): Promise<Loaded<T>> {
  if (import.meta.env.VITE_STATIC === 'true') return { data: fallback, source: 'fallback' };
  try {
    const body = await fetchJson<Raw>(path);
    const data = pick(body);
    if (!Array.isArray(data)) throw new ApiError('Invalid response');
    // The bundled content usually matches production. Keep its identity to skip a second render.
    const unchanged = data.length > 0 && JSON.stringify(data) === JSON.stringify(fallback);
    return { data: unchanged ? fallback : data, source: 'api' };
  } catch (error) {
    return { data: fallback, source: 'fallback', failure: error instanceof ApiError ? 'temporary' : 'offline' };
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

const LOCAL_KEY = 'ritesh.arcade.scores.v1';

function localRows(): ScoreRow[] {
  const rows = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
  if (!Array.isArray(rows)) throw new Error('Unreadable local scores');
  return rows;
}
export const loadScores = (game?: ArcadeGame): Promise<Loaded<ScoreRow[]>> => {
  if (import.meta.env.VITE_STATIC === 'true') {
    try {
      const data = localRows()
        .filter(row => !game || game === row.game)
        .sort((a, b) => (game ? b.score - a.score :
          (b.normalizedScore ?? 0) - (a.normalizedScore ?? 0)) || b.id - a.id)
        .slice(0, 10);
      return Promise.resolve({ data, source: 'fallback' });
    } catch {
      return Promise.resolve({ data: [], source: 'fallback', failure: 'temporary' });
    }
  }
  const path = game ? `/api/scores?game=${game}` : '/api/scores';
  const fallback = game ? fallbackScores.filter((s) => s.game === game) : fallbackScores;
  return loadWithFallback<{ scores: ScoreRow[] }, ScoreRow[]>(path, (b) => b.scores, fallback);
};

export async function submitScore(
  name: string,
  score: number,
  game: ArcadeGame = 'pong',
): Promise<ScoreRow> {
  if (import.meta.env.VITE_STATIC === 'true') {
    const row = {
      id: Date.now(), name, score, game,
      normalizedScore: score * 100 / GAME_META[game].maxScore,
      createdAt: new Date().toISOString(),
    };
    try {
      const rows = localRows();
      const top = [row, ...rows.filter(r => r.game === game)]
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);
      if (!top.includes(row)) throw new ApiError('Outside this browser’s top 10. Score not saved.');
      localStorage.setItem(LOCAL_KEY, JSON.stringify([...rows.filter(r => r.game !== game), ...top]));
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new Error('Check browser storage to save your score.');
    }
    window.dispatchEvent(new CustomEvent('arcade:scores-updated', { detail: { game } }));
    return row;
  }
  const body = await fetchJson<{ score: ScoreRow }>('/api/scores', {
    method: 'POST',
    body: JSON.stringify({ name, score, game }),
  });
  if (!Number.isInteger(body.score?.id) || body.score.id <= 0 || body.score.score !== score ||
      body.score.game !== game) throw new ApiError('Score storage unconfirmed. Please retry.');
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
  const body = await fetchJson<{ ok: true; id: number }>('/api/contact', {
    method: 'POST',
    body: JSON.stringify({ name, email, message, website }),
  });
  if (body.ok !== true || !Number.isInteger(body.id) || body.id <= 0) {
    throw new ApiError('Message storage unconfirmed. Please retry.');
  }
}
