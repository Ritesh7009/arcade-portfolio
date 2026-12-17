import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  achievements,
  ARCADE_GAMES,
  GAME_MAX_SCORE,
  projects,
  stack,
  type ArcadeGame,
} from './data.js';
import type { ContactRow, Store } from './db.js';

/**
 * API routes. Every response is JSON; errors always look like
 * `{ error: string, details?: string[] }` so the frontend can show
 * something honest instead of breaking.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isArcadeGame(value: unknown): value is ArcadeGame {
  return typeof value === 'string' && (ARCADE_GAMES as readonly string[]).includes(value);
}

export interface RouterOptions {
  contactWebhookUrl?: string;
  rateLimitWindowMs?: number;
  scoreLimit?: number;
  contactLimit?: number;
}

function readString(body: unknown, field: string): string {
  if (body !== null && typeof body === 'object' && field in body) {
    const value = (body as Record<string, unknown>)[field];
    if (typeof value === 'string') return value.trim();
  }
  return '';
}

function badRequest(res: Response, details: string[]): void {
  res.status(400).json({ error: 'Validation failed', details });
}

// shortcut: single-process in-memory limiter; upgrade to Redis if running multiple backend replicas
function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    const key = req.ip || 'unknown';
    const recent = (hits.get(key) ?? []).filter((ts) => now - ts < windowMs);
    if (recent.length >= max) {
      res.status(429).json({ error: 'Too many requests — try again in a few minutes.' });
      return;
    }
    recent.push(now);
    hits.set(key, recent);
    // Keep map bounded if many unique IPs hit the server.
    if (hits.size > 5000) {
      for (const [ip, times] of hits) {
        if (times.every((ts) => now - ts >= windowMs)) hits.delete(ip);
      }
    }
    next();
  };
}

function notifyWebhook(url: string, row: ContactRow): void {
  const summary = `New portfolio message from ${row.name} (${row.email}): ${row.message}`;
  void fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: summary,
      text: summary,
      contact: row,
    }),
    signal: AbortSignal.timeout(5000),
  }).catch((err: unknown) => {
    console.error('Contact webhook failed:', err);
  });
}

export function createRouter(store: Store, options: RouterOptions = {}): Router {
  const router = Router();
  const windowMs = options.rateLimitWindowMs ?? 10 * 60 * 1000;
  const scoreLimiter = rateLimit(options.scoreLimit ?? 10, windowMs);
  const contactLimiter = rateLimit(options.contactLimit ?? 5, windowMs);
  const webhookUrl = options.contactWebhookUrl?.trim() || '';

  router.get('/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', store: store.kind, time: new Date().toISOString() });
  });

  router.get('/projects', (_req: Request, res: Response) => {
    res.json({ projects });
  });

  router.get('/stack', (_req: Request, res: Response) => {
    res.json({ stack });
  });

  router.get('/achievements', (_req: Request, res: Response) => {
    res.json({ achievements });
  });

  router.get('/scores', (req: Request, res: Response) => {
    const rawGame = req.query['game'];
    if (rawGame !== undefined) {
      if (!isArcadeGame(rawGame)) {
        badRequest(res, [`game must be one of: ${ARCADE_GAMES.join(', ')}`]);
        return;
      }
      res.json({ scores: store.topScores(10, rawGame) });
      return;
    }
    res.json({ scores: store.topScores(10) });
  });

  router.post('/scores', scoreLimiter, (req: Request, res: Response) => {
    const name = readString(req.body, 'name');
    const bodyObj = req.body !== null && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : null;
    const rawScore = bodyObj ? bodyObj['score'] : undefined;
    const rawGame = bodyObj ? bodyObj['game'] : undefined;
    const score = typeof rawScore === 'number' ? rawScore : Number.NaN;
    const game: ArcadeGame = rawGame === undefined ? 'pong' : isArcadeGame(rawGame) ? rawGame : 'pong';

    const details: string[] = [];
    if (rawGame !== undefined && !isArcadeGame(rawGame)) {
      details.push(`game must be one of: ${ARCADE_GAMES.join(', ')}`);
    }
    if (name.length < 1 || name.length > 24) {
      details.push('name must be 1-24 characters');
    }
    const maxScore = GAME_MAX_SCORE[game];
    if (!Number.isInteger(score) || score < 0 || score > maxScore) {
      details.push(`score must be a whole number between 0 and ${maxScore}`);
    }
    if (details.length > 0) {
      badRequest(res, details);
      return;
    }

    const row = store.addScore(name, score, game);
    res.status(201).json({ score: row });
  });

  router.post('/contact', contactLimiter, (req: Request, res: Response) => {
    // Hidden honeypot field: drop automated bot fills without storing or notifying.
    if (readString(req.body, 'website').length > 0) {
      res.status(201).json({ ok: true, id: 0 });
      return;
    }

    const name = readString(req.body, 'name');
    const email = readString(req.body, 'email');
    const message = readString(req.body, 'message');

    const details: string[] = [];
    if (name.length < 1 || name.length > 80) {
      details.push('name must be 1-80 characters');
    }
    if (!EMAIL_RE.test(email) || email.length > 254) {
      details.push('email must be a valid email address');
    }
    if (message.length < 1 || message.length > 2000) {
      details.push('message must be 1-2000 characters');
    }
    if (details.length > 0) {
      badRequest(res, details);
      return;
    }

    const row = store.addContact(name, email, message);
    if (webhookUrl) notifyWebhook(webhookUrl, row);
    res.status(201).json({ ok: true, id: row.id });
  });

  return router;
}
