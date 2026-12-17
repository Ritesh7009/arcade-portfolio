import { isAbsolute } from 'node:path';

const localOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const localTesting = [...localOrigins, 'http://localhost:4173', 'http://127.0.0.1:4173'];

export function readConfig(env: NodeJS.ProcessEnv) {
  const mode = env.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(mode)) {
    throw new Error('NODE_ENV must be development, test or production.');
  }
  const production = mode === 'production';
  const rawPort = env.PORT ?? '4000';
  const port = Number(rawPort);
  if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  const dbPath = (env.DB_PATH ?? (production ? '' : './data/arcade.db')).trim();
  if (!dbPath || dbPath === ':memory:' || (production && !isAbsolute(dbPath))) {
    throw new Error('Set DB_PATH to a persistent file (absolute in production, e.g. /data/arcade.db).');
  }
  const fallback = env.ALLOW_JSON_FALLBACK ?? 'false';
  if (!['true', 'false'].includes(fallback) || (production && fallback !== 'false')) {
    throw new Error('ALLOW_JSON_FALLBACK must be true or false and must be false in production.');
  }
  const corsOrigins = (env.CORS_ORIGINS ?? (production ? '' : localOrigins.join(',')))
    .split(',').map(value => value.trim());
  for (const origin of corsOrigins) {
    const url = URL.parse(origin);
    const local = localTesting.includes(origin);
    if (!url || url.origin !== origin || !/^https?:$/.test(url.protocol) || origin.includes('*') ||
        (production && url.protocol !== 'https:' && !local)) {
      throw new Error('Set CORS_ORIGINS to explicit comma-separated origins without paths or wildcards. Public production origins require HTTPS.');
    }
  }
  const contactWebhookUrl = env.CONTACT_WEBHOOK_URL?.trim();
  if (contactWebhookUrl) {
    const url = URL.parse(contactWebhookUrl);
    if (!url || !/^https?:\/\//.test(contactWebhookUrl) || url.username || url.password ||
        url.hash || /\s/.test(contactWebhookUrl) || (production && url.protocol !== 'https:')) {
      throw new Error('CONTACT_WEBHOOK_URL must be an HTTP(S) endpoint without credentials in the authority or fragments. Production requires HTTPS.');
    }
  }
  return { port, dbPath, corsOrigins, contactWebhookUrl, requireSqlite: fallback !== 'true' };
}
