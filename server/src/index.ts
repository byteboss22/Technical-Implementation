// server/src/index.ts — applies migrations, then starts the API.
import { Pool } from 'pg';
import { createApp, DEFAULT_LIMITS } from './app';
import { runMigrations } from './migrate';
import { createSyncService } from './ingestion/syncWorker';

const port = Number(process.env.PORT || 5000);
const isProduction = process.env.NODE_ENV === 'production';
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 3000,
  query_timeout: 5000,
});
// Idle connections emit errors when PostgreSQL stops. A listener prevents an
// unhandled EventEmitter error from terminating the API during the outage.
pool.on('error', () => console.error('[database] Idle connection lost; reconnecting on next request.'));

/** Admin token from ADMIN_TOKEN (or ADMIN_API_KEY, the name the course uses). */
function adminTokenFromEnv(): string | undefined {
  const token = process.env.ADMIN_TOKEN || process.env.ADMIN_API_KEY || undefined;
  if (!token) return undefined;
  // In production, never accept a placeholder or a short token: admin routes stay off.
  if (isProduction && (token.length < 24 || /change-me/i.test(token))) {
    console.warn('[security] ADMIN_TOKEN is a placeholder or shorter than 24 characters: admin API disabled.');
    return undefined;
  }
  return token;
}

/** FRONTEND_URL may list several origins, comma-separated. */
function allowedOriginsFromEnv(): string[] {
  const raw = process.env.FRONTEND_URL ?? (isProduction ? '' : 'http://localhost:3000');
  return raw
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

const intEnv = (name: string) => {
  const v = Number(process.env[name]);
  return Number.isInteger(v) && v > 0 ? v : undefined;
};

async function main() {
  if (isProduction && /postgres_secure_pass/.test(process.env.DATABASE_URL ?? '')) {
    console.warn('[security] DATABASE_URL uses the example password. Generate real credentials: scripts/generate-prod-env.sh');
  }

  const applied = await runMigrations(pool);
  if (applied.length) console.log(`Applied migrations: ${applied.join(', ')}`);

  const sync = process.env.REDIS_HOST ? createSyncService() : undefined;
  const app = createApp({
    enqueueSync: sync ? () => sync.enqueue() : undefined,
    pool,
    adminToken: adminTokenFromEnv(),
    allowedOrigins: allowedOriginsFromEnv(),
    limits: {
      publicReads: intEnv('RATE_LIMIT_PUBLIC') ?? DEFAULT_LIMITS.publicReads,
    },
    // Behind nginx in production, so rate limits see the real client IP.
    trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  });
  const server = app.listen(port, () => console.log(`Server running on port ${port}`));
  const shutdown = () => {
    server.close(() => {
      void (async () => {
        await sync?.close();
        await pool.end();
      })().catch(() => { process.exitCode = 1; });
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
