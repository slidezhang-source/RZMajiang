import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'Engine/index.ts',
    cli: 'Client/cli.ts',
    'agent-server': 'Agent/server.ts',
    server: 'Server/server.ts',
    'server-index': 'Server/index.ts',
  },
  format: ['esm'],
  dts: true,
  clean: true,
  sourcemap: true,
  splitting: false,
  loader: {
    '.json5': 'text',
  },
});
