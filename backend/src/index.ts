import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createStore } from './db.js';
import { createRouter } from './routes.js';

// Load backend/.env if present (built into Node 20.6+, no dotenv needed).
try {
  process.loadEnvFile();
} catch {
  // No .env file — defaults below apply. See .env.example.
}

const isProduction = process.env.NODE_ENV === 'production';
const rawPort = process.env.PORT ?? '4000';
const port = Number(rawPort);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT "${rawPort}". Expected an integer between 1 and 65535.`);
}

const dbPath = (process.env.DB_PATH ?? './data/arcade.db').trim();
if (!dbPath) {
  throw new Error('DB_PATH must not be empty.');
}

const contactWebhookUrl = (process.env.CONTACT_WEBHOOK_URL ?? '').trim();
if (contactWebhookUrl && !/^https?:\/\//.test(contactWebhookUrl)) {
  throw new Error('CONTACT_WEBHOOK_URL must start with http:// or https:// when set.');
}

const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
if (isProduction && corsOrigins.length === 0) {
  throw new Error('CORS_ORIGINS must include at least one allowed origin in production.');
}

const requireSqlite = isProduction && process.env.ALLOW_JSON_FALLBACK !== 'true';
const store = createStore(dbPath, { requireSqlite });

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback, linklocal, uniquelocal');
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});
app.use((req: Request, res: Response, next: NextFunction) => {
  const startedAt = Date.now();
  res.on('finish', () => {
    // Log only non-PII metadata (never log contact/score bodies or email addresses).
    console.log(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - startedAt}ms`);
  });
  next();
});
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (curl, health checks) and listed origins.
      if (!origin || corsOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      }
    },
  }),
);
app.use(express.json({ limit: '64kb' }));

app.use('/api', createRouter(store, { contactWebhookUrl }));

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof Error && err.message.includes('not allowed by CORS')) {
    res.status(403).json({ error: err.message });
    return;
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'Request body must be valid JSON' });
    return;
  }
  console.error('Unhandled request error:', err instanceof Error ? err.message : 'unknown error');
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(port, () => {
  console.log(`Arcade portfolio API listening on http://localhost:${port}`);
  console.log(`Storage: ${store.kind} (${dbPath})`);
});

const shutdown = () => {
  server.close(() => {
    store.close();
    process.exit(0);
  });
  server.closeIdleConnections?.();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
