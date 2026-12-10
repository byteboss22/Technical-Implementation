// server/src/index.ts — applies migrations, then starts the API.
import { Pool } from 'pg';
import { createApp, DEFAULT_LIMITS } from './app';
import { runMigrations } from './migrate';

const port = Number(process.env.PORT || 5000);
const isProduction = process.env.NODE_ENV === 'production';
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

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

  const app = createApp({
    pool,
    adminToken: adminTokenFromEnv(),
    allowedOrigins: allowedOriginsFromEnv(),
    limits: {
      publicReads: intEnv('RATE_LIMIT_PUBLIC') ?? DEFAULT_LIMITS.publicReads,
    },
    // Behind nginx in production, so rate limits see the real client IP.
    trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  });
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
