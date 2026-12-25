import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: { 'cloudflare:workers': resolve('tests/support/worker.ts') }
  },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20_000 }
});
