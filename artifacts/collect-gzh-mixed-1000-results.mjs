import { readFileSync, writeFileSync } from 'node:fs';

const tempDirectory = '/private/tmp';
const variants = [
  'guizhou-conservative-v2',
  'guizhou-high_variance',
  'guizhou-aggressive',
];
const load = path => JSON.parse(readFileSync(path, 'utf8'));
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const sampleStd = values => {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
};
const round4 = value => Math.round(value * 10_000) / 10_000;
const summarize = values => {
  const average = mean(values);
  const standardError = sampleStd(values) / Math.sqrt(values.length);
  return {
    sampleSize: values.length,
    meanScoreDelta: round4(average),
    meanScoreDeltaCi95: [
      round4(average - 1.96 * standardError),
      round4(average + 1.96 * standardError),
    ],
  };
};

const outcomeExperiment = variants.map(variant => (
  load(`${tempDirectory}/rz-mixed1000-${variant}.json`)
));
const latencyCalibration = variants.map(variant => (
  load(`${tempDirectory}/rz-mixed1000-latency-${variant}.json`)
));
const scoresByVariant = new Map(outcomeExperiment.map(result => [
  result.variant,
  new Map(result.pairedScores.map(record => [`${record.seed}:${record.targetSeat}`, record.netScore])),
]));

const pairedComparisons = [];
for (let leftIndex = 0; leftIndex < variants.length; leftIndex += 1) {
  for (let rightIndex = leftIndex + 1; rightIndex < variants.length; rightIndex += 1) {
    const left = variants[leftIndex];
    const right = variants[rightIndex];
    const leftScores = scoresByVariant.get(left);
    const rightScores = scoresByVariant.get(right);
    const gameDeltas = [];
    const deltasBySeed = new Map();
    for (const [key, leftScore] of leftScores) {
      const rightScore = rightScores.get(key);
      if (rightScore === undefined) throw new Error(`Missing paired score for ${right} ${key}`);
      const delta = leftScore - rightScore;
      gameDeltas.push(delta);
      const seed = Number(key.split(':')[0]);
      const seedDeltas = deltasBySeed.get(seed) ?? [];
      seedDeltas.push(delta);
      deltasBySeed.set(seed, seedDeltas);
    }
    pairedComparisons.push({
      left,
      right,
      gameLevel: summarize(gameDeltas),
      seedClustered: summarize([...deltasBySeed.values()].map(mean)),
    });
  }
}

const artifact = {
  format: 'rzmajiang-guizhou-mixed-opponents-1000-game-evaluation',
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    architecture: process.arch,
    platform: process.platform,
  },
  opponentLineup: [
    'guizhou-conservative-v2',
    'guizhou-high_variance',
    'guizhou-aggressive',
  ],
  outcomeExperiment,
  pairedComparisons,
  latencyCalibration,
};

writeFileSync(
  'artifacts/decision-algorithm-gzh-mixed-1000-results.json',
  `${JSON.stringify(artifact, null, 2)}\n`,
  'utf8',
);
