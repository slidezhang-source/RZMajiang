import { readFileSync, writeFileSync } from 'node:fs';

const directory = 'artifacts/exp-09111140';
const variants = [
  'guizhou-conservative-v2',
  'guizhou-aggressive',
  'guizhou-high_variance',
];
const load = variant => JSON.parse(readFileSync(
  `${directory}/exp-09111140-${variant}.json`,
  'utf8',
));
const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
const sampleStd = values => {
  if (values.length < 2) return 0;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1));
};
const round = (value, digits = 4) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};
const summarize = values => {
  const average = mean(values);
  const standardError = sampleStd(values) / Math.sqrt(values.length);
  return {
    sampleSize: values.length,
    meanScoreDelta: round(average),
    meanScoreDeltaCi95: [
      round(average - 1.96 * standardError),
      round(average + 1.96 * standardError),
    ],
  };
};

const experiments = variants.map(load);
const scoreMaps = new Map(experiments.map(experiment => [
  experiment.variant,
  new Map(experiment.pairedScores.map(record => [
    `${record.seed}:${record.targetSeat}`,
    record.netScore,
  ])),
]));
const expectedKeys = [...scoreMaps.get(variants[0]).keys()];
for (const variant of variants.slice(1)) {
  const keys = scoreMaps.get(variant);
  if (keys.size !== expectedKeys.length || expectedKeys.some(key => !keys.has(key))) {
    throw new Error(`Paired seed/seat keys do not match for ${variant}`);
  }
}

const pairedComparisons = [];
for (let leftIndex = 0; leftIndex < variants.length; leftIndex += 1) {
  for (let rightIndex = leftIndex + 1; rightIndex < variants.length; rightIndex += 1) {
    const left = variants[leftIndex];
    const right = variants[rightIndex];
    const gameDeltas = [];
    const seedDeltas = new Map();
    let wins = 0;
    let ties = 0;
    let losses = 0;
    for (const key of expectedKeys) {
      const delta = scoreMaps.get(left).get(key) - scoreMaps.get(right).get(key);
      gameDeltas.push(delta);
      if (delta > 0) wins += 1;
      else if (delta < 0) losses += 1;
      else ties += 1;
      const seed = Number(key.split(':')[0]);
      const values = seedDeltas.get(seed) ?? [];
      values.push(delta);
      seedDeltas.set(seed, values);
    }
    pairedComparisons.push({
      left,
      right,
      gameLevel: summarize(gameDeltas),
      seedClustered: summarize([...seedDeltas.values()].map(mean)),
      wins,
      ties,
      losses,
    });
  }
}

const artifact = {
  format: 'rzmajiang-exp-09111140-mixed-opponents-evaluation',
  schemaVersion: 2,
  generatedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    architecture: process.arch,
    platform: process.platform,
    executionLocation: 'local',
  },
  protocol: {
    seedStart: experiments[0].protocol.seedStart,
    seedCount: experiments[0].protocol.seedCount,
    seatRotations: experiments[0].protocol.seatRotations,
    targetSamplesPerStrategy: experiments[0].protocol.expectedGames,
    opponentLineup: [
      'guizhou-conservative-v2',
      'guizhou-aggressive',
      'guizhou-high_variance',
    ],
  },
  experiments,
  pairedComparisons,
};

writeFileSync(
  `${directory}/exp-09111140-results.json`,
  `${JSON.stringify(artifact, null, 2)}\n`,
  'utf8',
);
