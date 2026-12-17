import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import express from 'express';
import { achievements, GAME_MAX_SCORE, projects, stack } from '../src/data.js';
import { createStore, type Store } from '../src/db.js';
import { createRouter } from '../src/routes.js';

describe('arcade portfolio API', () => {
  let tmpDir: string;
  let store: Store;
  let baseUrl: string;
  let server: ReturnType<express.Express['listen']>;

  before(async () => {
    tmpDir = mkdtempSync(join(tmpdir(), 'arcade-test-'));
    store = createStore(join(tmpDir, 'test.db'));

    const app = express();
    app.use(express.json());
    app.use('/api', createRouter(store, { scoreLimit: 5, contactLimit: 4, rateLimitWindowMs: 60_000 }));

    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    store.close();
    rmSync(tmpDir, { recursive: true, force: true });
  });

  it('starts with an empty real leaderboard before any player submits', () => {
    assert.deepEqual(store.topScores(10), []);
  });

  it('validates score bounds and puts an 11-point win at #1', async () => {
    const tooHigh = await fetch(`${baseUrl}/api/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'HACKER', score: GAME_MAX_SCORE.pong + 1 }),
    });
    assert.equal(tooHigh.status, 400);

    const win = await fetch(`${baseUrl}/api/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'PLAYER1', score: 11 }),
    });
    assert.equal(win.status, 201);

    const win2 = await fetch(`${baseUrl}/api/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'PLAYER2', score: 11 }),
    });
    assert.equal(win2.status, 201);

    const list = await fetch(`${baseUrl}/api/scores`);
    assert.equal(list.status, 200);
    const body = (await list.json()) as { scores: Array<{ name: string; score: number }> };
    assert.equal(body.scores[0]?.name, 'PLAYER2');
    assert.equal(body.scores[0]?.score, 11);
    assert.equal(body.scores[1]?.name, 'PLAYER1');

    const snakeScore = await fetch(`${baseUrl}/api/scores`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'SERPENT', score: 80, game: 'snake' }),
    });
    assert.equal(snakeScore.status, 201);

    const snakeOnly = await fetch(`${baseUrl}/api/scores?game=snake`);
    assert.equal(snakeOnly.status, 200);
    const snakeBody = (await snakeOnly.json()) as {
      scores: Array<{ name: string; score: number; game: string }>;
    };
    assert.equal(snakeBody.scores.length, 1);
    assert.equal(snakeBody.scores[0]?.name, 'SERPENT');
    assert.equal(snakeBody.scores[0]?.game, 'snake');

    const badGame = await fetch(`${baseUrl}/api/scores?game=tetris`);
    assert.equal(badGame.status, 400);
  });

  it('validates contacts, ignores honeypot fills, and stores real messages', async () => {
    const bad = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'not-an-email', message: 'hi' }),
    });
    assert.equal(bad.status, 400);

    const bot = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot',
        email: 'bot@example.com',
        message: 'spam',
        website: 'https://spam.example',
      }),
    });
    assert.equal(bot.status, 201);
    assert.equal(store.listContacts().length, 0);

    const real = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rohan',
        email: 'rohan@example.com',
        message: 'Let us build something.',
      }),
    });
    assert.equal(real.status, 201);
    const saved = store.listContacts();
    assert.equal(saved.length, 1);
    assert.equal(saved[0]?.email, 'rohan@example.com');
  });

  it('rate-limits rapid POST bursts', async () => {
    const second = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'B', email: 'b@example.com', message: 'msg 2' }),
    });
    assert.equal(second.status, 201);

    const third = await fetch(`${baseUrl}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'C', email: 'c@example.com', message: 'msg 3' }),
    });
    assert.equal(third.status, 429);
  });

  it('keeps frontend fallback data in sync with backend seed data', () => {
    const fallbackSrc = readFileSync(
      new URL('../../frontend/src/data/fallback.ts', import.meta.url),
      'utf8',
    );
    assert.ok(fallbackSrc.includes(JSON.stringify(projects, null, 2)));
    assert.ok(fallbackSrc.includes(JSON.stringify(stack, null, 2)));
    assert.ok(fallbackSrc.includes(JSON.stringify(achievements, null, 2)));
    assert.ok(fallbackSrc.includes('export const fallbackScores: ScoreRow[] = [];'));
  });
});
