import { accessSync, constants, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { seedScores, type ArcadeGame } from './data.js';

/**
 * Storage layer with zero external setup.
 *
 * On Node 22.5+ this uses the built-in `node:sqlite` module (a real
 * SQLite database file, no native dependency to install). On older Node
 * versions it transparently falls back to a JSON file behind the exact
 * same interface, so the API behaves identically either way.
 */

export interface ScoreRow {
  id: number;
  name: string;
  score: number;
  game: ArcadeGame;
  createdAt: string;
}

export interface ContactRow {
  id: number;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export interface Store {
  kind: 'sqlite' | 'json';
  topScores(limit: number, game?: ArcadeGame): ScoreRow[];
  addScore(name: string, score: number, game?: ArcadeGame): ScoreRow;
  addContact(name: string, email: string, message: string): ContactRow;
  listContacts(): ContactRow[];
  close(): void;
}

export interface StoreOptions {
  /** Throw instead of falling back to JSON if node:sqlite is unavailable. */
  requireSqlite?: boolean;
  /** Dependency hook for testing unavailable SQLite scenarios. */
  sqliteLoader?: () => DatabaseSyncCtor | null;
}

function ensureWritableDirectory(dir: string): void {
  mkdirSync(dir, { recursive: true });
  accessSync(dir, constants.W_OK);
}

/* ------------------------------------------------------------------ */
/* SQLite implementation (node:sqlite)                                 */
/* ------------------------------------------------------------------ */

interface SqliteStatement {
  run(...params: unknown[]): { lastInsertRowid: number | bigint };
  all(...params: unknown[]): unknown[];
  get(...params: unknown[]): unknown;
}

interface SqliteDatabase {
  prepare(sql: string): SqliteStatement;
  exec(sql: string): void;
  close(): void;
}

type DatabaseSyncCtor = new (path: string) => SqliteDatabase;

function loadSqlite(): DatabaseSyncCtor | null {
  try {
    const require = createRequire(import.meta.url);
    const mod = require('node:sqlite') as { DatabaseSync?: DatabaseSyncCtor };
    return mod.DatabaseSync ?? null;
  } catch {
    return null;
  }
}

function createSqliteStore(DatabaseSync: DatabaseSyncCtor, dbPath: string): Store {
  mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      score INTEGER NOT NULL,
      game TEXT NOT NULL DEFAULT 'pong',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  const scoreCols = db.prepare('PRAGMA table_info(scores)').all() as Array<{ name: string }>;
  if (!scoreCols.some((c) => c.name === 'game')) {
    db.exec("ALTER TABLE scores ADD COLUMN game TEXT NOT NULL DEFAULT 'pong'");
  }

  const countRow = db.prepare('SELECT COUNT(*) AS n FROM scores').get() as { n: number };
  if (countRow.n === 0) {
    const insert = db.prepare('INSERT INTO scores (name, score, game, created_at) VALUES (?, ?, ?, ?)');
    for (const seed of seedScores) {
      insert.run(seed.name, seed.score, 'pong', new Date().toISOString());
    }
  }

  return {
    kind: 'sqlite',
    topScores(limit, game) {
      const rows = (
        game
          ? db
              .prepare(
                'SELECT id, name, score, game, created_at FROM scores WHERE game = ? ORDER BY score DESC, id DESC LIMIT ?',
              )
              .all(game, limit)
          : db
              .prepare(
                'SELECT id, name, score, game, created_at FROM scores ORDER BY score DESC, id DESC LIMIT ?',
              )
              .all(limit)
      ) as Array<{ id: number; name: string; score: number; game: ArcadeGame; created_at: string }>;
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        score: r.score,
        game: r.game ?? 'pong',
        createdAt: r.created_at,
      }));
    },
    addScore(name, score, game = 'pong') {
      const createdAt = new Date().toISOString();
      const result = db
        .prepare('INSERT INTO scores (name, score, game, created_at) VALUES (?, ?, ?, ?)')
        .run(name, score, game, createdAt);
      return { id: Number(result.lastInsertRowid), name, score, game, createdAt };
    },
    addContact(name, email, message) {
      const createdAt = new Date().toISOString();
      const result = db
        .prepare('INSERT INTO contacts (name, email, message, created_at) VALUES (?, ?, ?, ?)')
        .run(name, email, message, createdAt);
      return { id: Number(result.lastInsertRowid), name, email, message, createdAt };
    },
    listContacts() {
      const rows = db
        .prepare('SELECT id, name, email, message, created_at FROM contacts ORDER BY id DESC')
        .all() as Array<{
        id: number;
        name: string;
        email: string;
        message: string;
        created_at: string;
      }>;
      return rows.map((r) => ({
        id: r.id,
        name: r.name,
        email: r.email,
        message: r.message,
        createdAt: r.created_at,
      }));
    },
    close() {
      db.close();
    },
  };
}

/* ------------------------------------------------------------------ */
/* JSON-file fallback (older Node without node:sqlite)                 */
/* ------------------------------------------------------------------ */

interface JsonData {
  nextScoreId: number;
  nextContactId: number;
  scores: ScoreRow[];
  contacts: ContactRow[];
}

function createJsonStore(dbPath: string): Store {
  const filePath = `${dbPath}.json`;
  mkdirSync(dirname(filePath), { recursive: true });

  let data: JsonData;
  if (existsSync(filePath)) {
    data = JSON.parse(readFileSync(filePath, 'utf8')) as JsonData;
    data.scores = data.scores.map((r) => ({ ...r, game: r.game ?? 'pong' }));
  } else {
    data = { nextScoreId: 1, nextContactId: 1, scores: [], contacts: [] };
    for (const seed of seedScores) {
      data.scores.push({
        id: data.nextScoreId++,
        name: seed.name,
        score: seed.score,
        game: 'pong',
        createdAt: new Date().toISOString(),
      });
    }
    persist();
  }

  function persist(): void {
    const tmp = `${filePath}.tmp`;
    writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    renameSync(tmp, filePath);
  }

  return {
    kind: 'json',
    topScores(limit, game) {
      const list = game ? data.scores.filter((s) => s.game === game) : data.scores;
      return [...list].sort((a, b) => b.score - a.score || b.id - a.id).slice(0, limit);
    },
    addScore(name, score, game = 'pong') {
      const row: ScoreRow = {
        id: data.nextScoreId++,
        name,
        score,
        game,
        createdAt: new Date().toISOString(),
      };
      data.scores.push(row);
      persist();
      return row;
    },
    addContact(name, email, message) {
      const row: ContactRow = {
        id: data.nextContactId++,
        name,
        email,
        message,
        createdAt: new Date().toISOString(),
      };
      data.contacts.push(row);
      persist();
      return row;
    },
    listContacts() {
      return [...data.contacts].reverse();
    },
    close() {},
  };
}

export function createStore(dbPath: string, options: StoreOptions = {}): Store {
  ensureWritableDirectory(dirname(dbPath));
  const load = options.sqliteLoader ?? loadSqlite;
  const DatabaseSync = load();
  if (DatabaseSync) {
    return createSqliteStore(DatabaseSync, dbPath);
  }
  if (options.requireSqlite) {
    throw new Error(
      'SQLite persistence is required in production (node:sqlite unavailable). Set ALLOW_JSON_FALLBACK=true only for ephemeral testing.',
    );
  }
  return createJsonStore(dbPath);
}
