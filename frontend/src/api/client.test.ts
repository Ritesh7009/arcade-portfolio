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

it('allows a retry after timeout and rejects ambiguous success responses', async () => {
  vi.useFakeTimers();
  try {
    const mock = vi.spyOn(globalThis, 'fetch').mockImplementationOnce((_path, init) =>
      new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error()))));
    const send = () => submitContact('Reena', 'test@example.org', 'Hi!\n\nनमस्ते');
    const timedOut = expect(send()).rejects.toThrow(/timed out/);
    await vi.advanceTimersByTimeAsync(4001);
    await timedOut;
    mock.mockResolvedValueOnce(Response.json({ ok: true, id: 1 }, { status: 201 }));
    await expect(send()).resolves.toBeUndefined();
    mock.mockResolvedValueOnce(Response.json({ ok: true, id: 0 }, { status: 201 }));
    await expect(send()).rejects.toThrow(/unconfirmed/);
    mock.mockResolvedValueOnce(Response.json({ ok: true }, { status: 200 }));
    await expect(send()).rejects.toThrow(/confirm/);
    mock.mockResolvedValueOnce(Response.json({}, { status: 201 }));
    await expect(submitScore('Reena', 11)).rejects.toThrow(/unconfirmed/);
  } finally {
    vi.useRealTimers();
  }
});

it('requires an explicit hosted HTTPS base and supports same-origin local builds', async () => {
  const { apiBase } = await import('../apiBase');
  expect(apiBase(undefined)).toBe('');
  expect(apiBase('https://api.ritesh.dev/', true)).toBe('https://api.ritesh.dev');
  for (const value of [undefined, '', '*', 'http://api.example.org', 'https://x/path', 'https://a:b@x']) {
    expect(() => apiBase(value, true)).toThrow(/VITE_API_URL/);
  }
});
