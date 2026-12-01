import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Integration tests share one Postgres test database; run files one at a time.
    fileParallelism: false,
    hookTimeout: 30_000,
  },
});
