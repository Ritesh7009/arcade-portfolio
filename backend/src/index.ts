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

const port = Number(process.env.PORT) || 4000;
const dbPath = process.env.DB_PATH ?? './data/arcade.db';
const contactWebhookUrl = process.env.CONTACT_WEBHOOK_URL ?? '';
const corsOrigins = (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const store = createStore(dbPath);

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback, linklocal, uniquelocal');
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
  console.error(err);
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
