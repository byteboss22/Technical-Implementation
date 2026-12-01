import { Pool } from 'pg';
import { runMigrations } from '../migrate';

/**
 * Integration tests need a disposable Postgres database:
 *   TEST_DATABASE_URL=postgres://postgres:postgres_secure_pass@localhost:5432/real_estate_test
 * CI provides one as a service container. Locally, tests are skipped without it,
 * but CI fails instead of silently skipping.
 */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;

if (!TEST_DATABASE_URL && process.env.CI) {
  throw new Error('TEST_DATABASE_URL must be set in CI');
}

export function testPool() {
  return new Pool({ connectionString: TEST_DATABASE_URL, max: 4 });
}

/** Wipes the test database and re-applies every migration (including demo seed data). */
export async function resetDb(pool: Pool) {
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await runMigrations(pool);
}
