import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { it, type TestContext } from 'node:test';
import express from 'express';
import { readConfig } from '../src/config.js';
import { createStore } from '../src/db.js';
import { createRouter, type RouterOptions } from '../src/routes.js';

function temporaryFile(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'arcade-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'test.db');
}

async function fixture(t: TestContext, options: RouterOptions = {}) {
  const store = createStore(temporaryFile(t));
  const app = express();
  app.use(express.json(), createRouter(store, { contactLimit: 50, scoreLimit: 50, ...options }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => { server.close(); store.close(); });
  const api = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  const request = fetch;
  const post = (path: string, body: unknown) => request(api + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(r => r.status);
  return { store, post, api };
}

const contact = { name: '  रीना  ', email: ' hello+work@example.org ', message: 'Hi!\r\n\r\nनमस्ते, दुनिया 🌏\u0000' };
const message = 'Hi!\n\nनमस्ते, दुनिया 🌏';
const score = { game: 'pong', name: 'Arcade', score: 11 };

for (const [path, method, body, ttl] of [
  ['/contact', 'addContact', contact, 300000],
  ['/scores', 'addScore', score, 30000],
] as const) {
  it(path + ' allows failed retries, coalesces concurrent writes and expires successes', async t => {
    let now = 0;
    const { store, post } = await fixture(t, { now: () => now });
    t.mock.method(store, method, () => { throw new Error('busy'); }, { times: 1 });
    assert.equal(await post(path, body), 503);
    assert.deepEqual((await Promise.all([post(path, body), post(path, body)])).sort(), [201, 409]);
    assert.equal(path === '/contact' ? store.listContacts().length : store.topScores(10).length, 1);
    assert.equal(await post(path, { ...body, name: 'Different', email: 'second@example.org' }), 201);
    now = ttl - 1;
    assert.equal(await post(path, body), 409);
    now++;
    assert.equal(await post(path, body), 201);
  });
}

it('preserves multiline Unicode through storage and webhook, even if notification fails', async t => {
  const endpoint = 'https://example.invalid/mock';
  const { store, post, api } = await fixture(t, { contactWebhookUrl: endpoint });
  const notifications: unknown[] = [];
  const logs = t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async (url: string, init: RequestInit) => {
    assert.equal(url, endpoint);
    assert.ok(init.signal);
    const saved = store.listContacts()[0];
    assert.deepEqual(JSON.parse(String(init.body)).contact, saved);
    notifications.push(saved);
    if (notifications.length === 2) throw new Error('private token');
    return new Response('', { status: notifications.length === 1 ? 502 : 200 });
  });
  assert.equal(await post('/contact', contact), 201);
  assert.equal(await post('/contact', { ...contact, message }), 409);
  assert.equal(store.listContacts()[0].message, message);
  assert.equal(store.listContacts()[0].name, 'रीना');
  assert.equal(store.listContacts()[0].email, 'hello+work@example.org');
  for (const text of ['two', 'three']) assert.equal(await post('/contact', { ...contact, message: text }), 201);
  assert.equal(notifications.length, 3);
  assert.equal(logs.mock.calls.length, 2);
  assert.doesNotMatch(JSON.stringify(logs.mock.calls.map(c => c.arguments)), /token|hello|नमस्ते|mock/);
  t.mock.restoreAll();
  for (const fields of [{ name: 'A\nB' }, { email: 'a\r@b.org' }, { message: ' \t\n' }, { message: 'a'.repeat(2001) }]) {
    assert.equal(await post('/contact', { ...contact, ...fields }), 400);
  }
  assert.equal((await fetch(api + '/contacts')).status, 404);
  t.mock.method(store, 'checkHealth', () => { throw new Error(); });
  assert.equal((await fetch(api + '/health')).status, 503);
});

it('checks game increments, bounds and integers, then ranks all games before limiting', async t => {
  const { post, store, api } = await fixture(t);
  for (const [game, max] of Object.entries({ pong: 11, snake: 500, breakout: 500, dodge: 5000 })) {
    for (const value of [-1, 0, 0.5, '10', max + 1]) {
      assert.equal(await post('/scores', { ...score, game, score: value }), 400);
    }
    assert.equal(await post('/scores', { ...score, game, score: max }), 201);
  }
  assert.equal(await post('/scores', { ...score, score: 10 }), 400);
  for (const game of ['snake', 'breakout', 'other']) {
    assert.equal(await post('/scores', { ...score, game, score: 19 }), 400);
  }
  for (let n = 0; n < 12; n++) store.addScore('runner', 4000 + n, 'dodge');
  const { scores } = await (await fetch(api + '/scores')).json();
  assert.equal(scores.length, 10);
  assert.deepEqual(scores.slice(0, 4).map((r: any) => r.game), ['dodge', 'breakout', 'snake', 'pong']);
  assert.equal(scores[3].score, 11);
  assert.equal(scores[3].normalizedScore, 100);
  assert.equal(scores[4].normalizedScore, 80.22);
  assert.equal(store.topScores(1, 'dodge')[0].score, 5000);
});

it('validates development, container and public configuration without leaking URLs', () => {
  const prod = { NODE_ENV: 'production', DB_PATH: '/data/arcade.db' };
  assert.throws(() => readConfig(prod), /CORS_ORIGINS/);
  for (const origin of ['', ' ', '*', 'https://*.example.org', 'bad', 'https://host/path',
    'https://user@host', 'http://example.org', 'https://ritesh.dev,']) {
    assert.throws(() => readConfig({ ...prod, CORS_ORIGINS: origin }), /CORS_ORIGINS/);
  }
  const env = { ...prod, CORS_ORIGINS: 'https://ritesh.dev,https://www.ritesh.dev' };
  assert.equal(readConfig(env).requireSqlite, true);
  assert.deepEqual(readConfig({ ...prod, CORS_ORIGINS: readConfig({}).corsOrigins.join(',') }).corsOrigins,
    ['http://localhost:5173', 'http://127.0.0.1:5173']);
  for (const fields of [{ NODE_ENV: 'prod' }, { DB_PATH: '' }, { PORT: '65536' },
    { ALLOW_JSON_FALLBACK: 'true' }, { ALLOW_JSON_FALLBACK: 'yes' }, { CONTACT_WEBHOOK_URL: 'http://secret' }]) {
    assert.throws(() => readConfig({ ...env, ...fields }), e => !String(e).includes('secret'));
  }
});

it('upgrades legacy Pong rows without losing data and detects closed SQLite', t => {
  const path = temporaryFile(t);
  const db = new DatabaseSync(path);
  db.exec("CREATE TABLE scores(id INTEGER PRIMARY KEY, name TEXT, score INTEGER, created_at TEXT); INSERT INTO scores VALUES (1,'OLD',7,'2024');");
  db.close();
  const store = createStore(path);
  assert.equal(store.topScores(1, 'pong')[0].score, 7);
  store.close();
  assert.throws(() => store.checkHealth());
});
