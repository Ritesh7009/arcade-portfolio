import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadAchievements, loadProjects, loadScores, loadStack, submitContact, submitScore } from './client';
import { fallbackAchievements, fallbackProjects, fallbackStack } from '../data/fallback';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('API client fallback & validation errors', () => {
  it('falls back to bundled portfolio content when backend is offline', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network down'));

    const [proj, st, ach, scores] = await Promise.all([
      loadProjects(),
      loadStack(),
      loadAchievements(),
      loadScores('pong'),
    ]);

    expect(proj.source).toBe('fallback');
    expect(proj.data.length).toBe(fallbackProjects.length);
    expect(st.source).toBe('fallback');
    expect(st.data.length).toBe(fallbackStack.length);
    expect(ach.source).toBe('fallback');
    expect(ach.data.length).toBe(fallbackAchievements.length);
    expect(scores.source).toBe('fallback');
    expect(scores.data).toEqual([]);
  });

  it('surfaces backend validation details cleanly on POST /api/scores and /api/contact failures', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      async () =>
        new Response(
          JSON.stringify({ error: 'Validation failed', details: ['score must be a whole number'] }),
          { status: 400, headers: { 'Content-Type': 'application/json' } },
        ),
    );

    await expect(submitScore('PLAYER', 999999, 'pong')).rejects.toThrow(/Validation failed/);
    await expect(submitContact('Test', 'bad', 'hi')).rejects.toThrow(/Validation failed/);
  });
});
