import { readConfig } from './config.js';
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

const { port, dbPath, corsOrigins, contactWebhookUrl, requireSqlite } = readConfig(process.env);
process.umask(0o077);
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
    console.log(`${req.method} ${req.route?.path ?? 'unmatched'} ${res.statusCode} ${Date.now() - startedAt}ms`);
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
        callback(new Error('Origin not allowed by CORS'));
      }
    },
  }),
);
app.use(express.json({ limit: '64kb' }));

app.use('/api', createRouter(store, { contactWebhookUrl }));

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Not found' });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof Error && err.message.includes('not allowed by CORS')) {
    res.status(403).json({ error: err.message });
    return;
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'Request body must be valid JSON' });
    return;
  }
  console.error('Unhandled request error');
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(port, () => {
  console.log(`Arcade portfolio API listening on http://localhost:${port}`);
  console.log(`Storage: ${store.kind} (${dbPath})`);
});

const shutdown = () => {
  const deadline = setTimeout(() => server.closeAllConnections(), 8000);
  deadline.unref();
  server.close(() => {
    store.close();
    process.exit(0);
  });
  server.closeIdleConnections?.();
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
