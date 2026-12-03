import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

await build({
  entryPoints: ['artifacts/decision-algorithm-evaluation.ts'],
  outfile: process.env.EVAL_BUNDLE_PATH ?? '/tmp/rz-decision-algorithm-evaluation.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  plugins: [{
    name: 'json5-as-text',
    setup(builder) {
      builder.onLoad({ filter: /\.json5$/ }, async ({ path }) => ({
        contents: `export default ${JSON.stringify(await readFile(path, 'utf8'))};`,
        loader: 'js',
      }));
    },
  }],
});
