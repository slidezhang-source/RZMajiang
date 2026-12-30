import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { json5TextPlugin } from './build/json5TextPlugin';

export default defineConfig({
  plugins: [json5TextPlugin()],
  resolve: {
    alias: {
      '@engine': path.resolve(__dirname, 'Engine'),
    },
  },
  test: {
    include: [
      'Agent/**/*.test.ts',
      'Engine/tests/**/*.test.{ts,mjs}',
      'Client/src/**/*.test.{ts,tsx}',
      'Client/vite/**/*.test.ts',
      'Server/**/*.test.ts',
    ],
  },
});
