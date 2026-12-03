import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const tempDirectory = '/private/tmp';
const load = name => JSON.parse(readFileSync(`${tempDirectory}/${name}`, 'utf8'));
const byVariant = (left, right) => left.variant.localeCompare(right.variant);

const outcomes = readdirSync(tempDirectory)
  .filter(name => /^rz-eval-(?!smoke).+\.json$/.test(name))
  .map(load)
  .filter(result => result.protocol.expectedGames === 200)
  .sort(byVariant);

const latencyCalibration = readdirSync(tempDirectory)
  .filter(name => /^rz-latency-.+\.json$/.test(name))
  .map(load)
  .sort(byVariant);

const artifact = {
  format: 'rzmajiang-decision-algorithm-evaluation',
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    architecture: process.arch,
    platform: process.platform,
  },
  outcomeExperiment: outcomes,
  latencyCalibration,
};

writeFileSync(
  'artifacts/decision-algorithm-evaluation-results.json',
  `${JSON.stringify(artifact, null, 2)}\n`,
  'utf8',
);
