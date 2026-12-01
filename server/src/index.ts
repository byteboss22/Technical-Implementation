// server/src/index.ts — applies migrations, then starts the API.
import { Pool } from 'pg';
import { createApp } from './app';
import { runMigrations } from './migrate';

const port = Number(process.env.PORT || 5000);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

async function main() {
  const applied = await runMigrations(pool);
  if (applied.length) console.log(`Applied migrations: ${applied.join(', ')}`);

  const app = createApp({
    pool,
    adminToken: process.env.ADMIN_TOKEN || undefined,
    // Behind nginx in production, so rate limits see the real client IP.
    trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  });
  app.listen(port, () => console.log(`Server running on port ${port}`));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
