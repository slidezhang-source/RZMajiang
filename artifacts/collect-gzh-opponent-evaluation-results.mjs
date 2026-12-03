import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const tempDirectory = '/private/tmp';
const load = name => JSON.parse(readFileSync(`${tempDirectory}/${name}`, 'utf8'));
const byVariant = (left, right) => left.variant.localeCompare(right.variant);
const mean = values => values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);

function sampleStd(values) {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
}

const outcomes = readdirSync(tempDirectory)
  .filter(name => /^rz-gzh-opponents-guizhou-.+\.json$/.test(name))
  .map(load)
  .filter(result => result.protocol.expectedGames === 200)
  .sort(byVariant);

const latencyCalibration = readdirSync(tempDirectory)
  .filter(name => /^rz-gzh-latency-guizhou-.+\.json$/.test(name))
  .map(load)
  .filter(result => result.protocol.expectedGames === 16)
  .sort(byVariant);

const baseline = outcomes.find(result => result.variant === 'guizhou-high_variance');
if (!baseline) throw new Error('Missing guizhou-high_variance baseline');
const baselineScores = new Map(
  baseline.pairedScores.map(record => [`${record.seed}:${record.targetSeat}`, record.netScore]),
);

const pairedComparisons = outcomes.map(result => {
  const deltas = result.pairedScores.map(record => {
    const baselineScore = baselineScores.get(`${record.seed}:${record.targetSeat}`);
    if (baselineScore === undefined) throw new Error('Paired baseline score is missing');
    return record.netScore - baselineScore;
  });
  const average = mean(deltas);
  const standardError = sampleStd(deltas) / Math.sqrt(deltas.length);
  return {
    variant: result.variant,
    baseline: 'guizhou-high_variance',
    sampleSize: deltas.length,
    meanScoreDelta: Math.round(average * 10_000) / 10_000,
    meanScoreDeltaCi95: [
      Math.round((average - 1.96 * standardError) * 10_000) / 10_000,
      Math.round((average + 1.96 * standardError) * 10_000) / 10_000,
    ],
  };
});

const artifact = {
  format: 'rzmajiang-guizhou-high-variance-opponent-evaluation',
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    architecture: process.arch,
    platform: process.platform,
  },
  outcomeExperiment: outcomes,
  pairedComparisons,
  latencyCalibration,
};

writeFileSync(
  'artifacts/decision-algorithm-gzh-opponents-results.json',
  `${JSON.stringify(artifact, null, 2)}\n`,
  'utf8',
);
