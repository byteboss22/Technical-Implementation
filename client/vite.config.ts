import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// In Docker, ../shared is bind-mounted to /app/shared (inside the client root).
// On the host it lives one level up. Docker also leaves an empty client/shared
// mountpoint on the host, so test for the file, not the folder.
const local = fileURLToPath(new URL('./shared', import.meta.url));
const sibling = fileURLToPath(new URL('../shared', import.meta.url));
const sharedDir = existsSync(`${local}/types.ts`) ? local : sibling;

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@shared': sharedDir },
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
    watch: {
      usePolling: true, // Guarantees file update pickup on all host OS Docker mounts
    },
  },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
