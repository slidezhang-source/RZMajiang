import { randomInt } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const read = name => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const rounds = Number(read('--rounds') ?? 1000);
const output = read('--output');
if (!output || !Number.isInteger(rounds) || rounds <= 0) {
  throw new Error('Usage: node artifacts/generate-evaluation-plan.mjs --rounds 1000 --output plan.json');
}

const seeds = new Set();
while (seeds.size < rounds) seeds.add(randomInt(0, 0x1_0000_0000));

// Seats are randomised before the run, while counts stay balanced to avoid avoidable seat bias.
const seats = Array.from({ length: rounds }, (_, index) => index % 4);
for (let index = seats.length - 1; index > 0; index -= 1) {
  const selected = randomInt(0, index + 1);
  [seats[index], seats[selected]] = [seats[selected], seats[index]];
}

const plan = {
  format: 'rzmajiang-evaluation-plan',
  schemaVersion: 1,
  generatedAt: new Date().toISOString(),
  randomSource: 'node:crypto.randomInt',
  seatPolicy: 'balanced-random-permutation',
  rounds: [...seeds].map((seed, index) => ({
    round: index + 1,
    seed,
    targetSeat: seats[index],
  })),
};

// Refuse accidental replacement: this plan is the shared experimental input.
writeFileSync(output, `${JSON.stringify(plan, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
process.stdout.write(`${JSON.stringify({ output, rounds, seatCounts: seats.reduce((counts, seat) => {
  counts[seat] += 1;
  return counts;
}, [0, 0, 0, 0]) })}\n`);
