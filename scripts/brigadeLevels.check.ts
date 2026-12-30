/**
 * Plays every Bunny Brigade level with simple computer players. Run: bun run check:brigade
 * Fails if the first ten levels change, if standing still wins level 3 or later, or if a level
 * is close to impossible, or far off its intended difficulty, for a casual player.
 */
import { getRoadLevel } from '../src/game/brigade/levels';
import { LEVEL_COUNT, MAX_HELP, getHelp } from '../src/game/brigade/types';
import { WORLDS } from '../src/game/brigade/worlds';
import { getLikelyUpgrades, getTargetWinRate, winRate } from './brigadePlayer';

const TOTALS = [25, 71, 52, 82, 87, 152, 176, 226, 245, 254];
const RUNS = Number(process.argv[2] ?? 40);
const FROM = Number(process.argv[3] ?? 1);
const TO = Number(process.argv[4] ?? LEVEL_COUNT);

let failed = false;
const fail = (text: string) => {
  failed = true;
  console.error('  FAIL ' + text);
};

const names = new Set<string>();
for (const w of WORLDS.slice(1)) {
  if (w.names.length !== 8) fail(`${w.name} needs 8 level names`);
  for (const n of w.names) {
    if (names.has(n)) fail(`level name used twice: ${n}`);
    names.add(n);
  }
}
if (WORLDS.length * 10 !== LEVEL_COUNT) fail('worlds and levels do not match');

for (let num = FROM; num <= TO; num++) {
  const level = getRoadLevel(num);
  const still = winRate(level, null, getLikelyUpgrades(num), 10);
  // Fresh random numbers, not the ones the tuning script used
  const casual = winRate(level, 'mixed', getLikelyUpgrades(num), RUNS, 20000);
  // Someone who never buys anything, but gets the extra bunnies that come with repeated tries
  const bare = winRate(level, 'mixed', {}, 20, 20000);
  const helped = winRate(level, 'mixed', getHelp(MAX_HELP), 20, 20000);
  console.log(
    `${String(num).padStart(3)} ${level.name.padEnd(22)} critters ${String(level.total).padStart(3)} most at once ${String(casual.most).padStart(3)} health ${level.critterHealth}  still ${still.pct}%  casual ${Math.round(casual.pct)}% (${Math.round(casual.secs)}s)  no upgrades ${Math.round(bare.pct)}%, after losing a lot ${Math.round(helped.pct)}%`,
  );
  if (num <= 10 && level.total !== TOTALS[num - 1]) fail(`critter total should be ${TOTALS[num - 1]}`);
  if (num >= 3 && still.pct > 0) fail('standing still should lose');
  if (helped.pct < 70) fail('repeated tries should get anyone through');
  if (casual.pct < 40) fail('too hard for a casual player');
  if (num > 10 && casual.pct < getTargetWinRate(num) - 25) fail('much harder than intended');
}
if (failed) process.exit(1);
