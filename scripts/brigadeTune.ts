/**
 * Finds critter health for levels 11 to 300, so each level is as hard as it should be.
 * Run: bun run tune:brigade            (writes src/game/brigade/tuning.ts; takes several minutes)
 * It splits the work over the computer's processors.
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cpus } from 'node:os';
import { writeFileSync } from 'node:fs';
import { buildLevel } from '../src/game/brigade/levels';
import { LEVEL_COUNT } from '../src/game/brigade/types';
import { getLikelyUpgrades, getTargetWinRate, winRate } from './brigadePlayer';

const RUNS = 30;
const LAYOUTS = 7;
/** How far off the intended win rate a level may be, in points. */
const CLOSE = 13;

function findHealth(num: number, layout: number): number {
  const target = getTargetWinRate(num);
  let low = Math.log(2);
  let high = Math.log(50);
  for (let i = 0; i < 6; i++) {
    const mid = (low + high) / 2;
    const level = buildLevel(num, Math.exp(mid), layout);
    if (winRate(level, 'mixed', getLikelyUpgrades(num), RUNS).pct > target) low = mid;
    else high = mid;
  }
  return Math.round(Math.exp((low + high) / 2) * 10) / 10;
}

/** Tries different layouts until one is fair: near its target, not won by standing still, no paper-thin critters. */
function tune(num: number): { health: number; layout: number } {
  let best = { health: 6, layout: 0 };
  let bestOff = Infinity;
  for (let layout = 0; layout < LAYOUTS; layout++) {
    const health = findHealth(num, layout);
    const level = buildLevel(num, health, layout);
    const options = getLikelyUpgrades(num);
    const stillWins = winRate(level, null, options, 8, 5000).pct;
    // Fresh random numbers, so a level can't pass by luck
    const pct = winRate(level, 'mixed', options, 40, 9000).pct;
    const off = Math.abs(pct - getTargetWinRate(num)) + stillWins + (health < 5 ? 40 : 0);
    if (off < bestOff) {
      bestOff = off;
      best = { health, layout };
    }
    if (off <= CLOSE) break;
  }
  return best;
}

const part = process.argv[2];
if (part) {
  const [mine, of] = part.split('/').map(Number);
  for (let num = 11; num <= LEVEL_COUNT; num++) {
    if (num % of !== mine) continue;
    const { health, layout } = tune(num);
    console.log(`${num} ${health} ${layout}`);
  }
} else {
  const of = cpus().length;
  const jobs = Array.from({ length: of }, (_, i) => promisify(execFile)('npx', ['tsx', process.argv[1], `${i}/${of}`]));
  const lines = (await Promise.all(jobs.map(async (j) => (await j).stdout))).join('').trim().split('\n');
  const found = new Map(lines.map((l) => l.split(' ').map(Number) as [number, number, number]).map(([num, health, layout]) => [num, { health, layout }]));
  const values = Array.from({ length: LEVEL_COUNT - 10 }, (_, i) => found.get(i + 11)!);
  if (values.some((v) => !v)) throw new Error('Some levels were not tuned');
  const rows = Array.from({ length: values.length / 10 }, (_, i) => `  ${values.slice(i * 10, i * 10 + 10).map((v) => v.health).join(', ')}, // ${i * 10 + 11} to ${i * 10 + 20}`);
  writeFileSync(
    new URL('../src/game/brigade/tuning.ts', import.meta.url),
    `/** Critter health for levels 11 to ${LEVEL_COUNT}. Written by scripts/brigadeTune.ts, so don't edit by hand. */\nexport const LEVEL_TOUGHNESS: ReadonlyArray<number> = [\n${rows.join('\n')}\n];\n\n/** Which layout of each level was fairest, one digit per level. */\nexport const LEVEL_LAYOUT = '${values.map((v) => v.layout).join('')}';\n`,
  );
  console.log('Wrote tuning.ts');
}
