import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vitest/config';
import { compactWordsCsv } from './build/compactWordsCsv.ts';

// Osobno od vite.config.ts: testy nie potrzebują certyfikatu HTTPS ani proxy do Fliq.Server
export default defineConfig({
  plugins: [compactWordsCsv()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
