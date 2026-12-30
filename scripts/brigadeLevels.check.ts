/**
 * Plays every Bunny Brigade level with simple computer players. Run: bun run check:brigade
 * Fails if critter totals change, if standing still wins level 3 or later, or if a level
 * becomes close to impossible for a casual player.
 */
import { ROAD_LEVELS, RoadLevel } from '../src/game/brigade/levels';
import { RoadSimulation, RoadSimOptions, STEP } from '../src/game/brigade/simulation';
import { PLAYER_Z } from '../src/game/brigade/types';

const TOTALS = [25, 71, 52, 82, 87, 152, 176, 226, 245, 254];
const RUNS = Number(process.argv[2] ?? 60);

let seed = 7;
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

type Player = { every: number; noise: number } | null;

/** Scores 15 spots across the road and heads for the best one. */
function pickSpot(sim: RoadSimulation, noise: number): number {
  const speed = PLAYER_Z / 8.5;
  const rate = sim.bunnies.length * (sim.tool === 'blast' ? 6 : sim.tool === 'pop' ? 3 : 2);
  let best = 0;
  let bestScore = -Infinity;
  for (let u = -0.7; u <= 0.71; u += 0.1) {
    let score = -Math.abs(u - sim.squadU) * 1.2 + noise * (random() - 0.5) * 8;
    for (const c of sim.critters) {
      const d = Math.abs(c.u - u);
      const near = 0.2 + Math.pow(Math.max(0, c.z) / PLAYER_Z, 3) * 3;
      if (d < 0.22) score += (c.kind === 'boss' ? 8 : c.kind === 'tough' ? 4 : 1) * near * (1 - d / 0.35);
    }
    for (const b of sim.barrels) {
      const d = Math.abs(b.u - u);
      const secs = (PLAYER_Z - b.z) / speed;
      const reach = Math.min(secs, (PLAYER_Z - 0.3) / speed);
      const worth = typeof b.prize === 'number' ? 7 * b.prize : 16;
      if (d < 0.2 && b.hits < rate * 0.6 * reach) score += worth * (b.z > 0.1 ? 1 : 0.3) * (1 - d);
      if (secs < 1 && d < 0.35) score -= 6;
    }
    for (const g of sim.gates) {
      const d = Math.abs(g.u - u);
      const secs = (PLAYER_Z - g.z) / speed;
      if (g.value > 0) score += d < 0.25 ? (secs < 2.2 ? g.value * 7 : g.z > 0.22 ? 9 : 0) : 0;
      else if (secs < 1.6 && d < 0.34) score -= 60;
      else if (d < 0.25 && -g.value < rate * secs * 0.6) score += 5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = u;
    }
  }
  return best;
}

function play(level: RoadLevel, player: Player, options: RoadSimOptions = {}) {
  const sim = new RoadSimulation(level, { ...options, random });
  let think = 0;
  while (!sim.outcome && sim.time < 150) {
    think -= STEP;
    if (player && think <= 0) {
      think = player.every;
      sim.setTarget(pickSpot(sim, player.noise));
    }
    sim.step();
    sim.events.length = 0;
  }
  return sim;
}

let failed = false;
const fail = (text: string) => {
  failed = true;
  console.error('  FAIL ' + text);
};

for (const level of ROAD_LEVELS) {
  const winRate = (player: Player, options?: RoadSimOptions) => {
    let wins = 0;
    let time = 0;
    for (let i = 0; i < RUNS; i++) {
      const sim = play(level, player, options);
      if (sim.outcome === 'win') wins++;
      time += sim.time;
    }
    return { pct: Math.round((100 * wins) / RUNS), secs: Math.round(time / RUNS) };
  };
  const still = winRate(null);
  const casual = winRate({ every: 0.6, noise: 1 });
  const clumsy = winRate({ every: 1, noise: 2.5 });
  const half = winRate({ every: 0.6, noise: 1 }, { volley: 2, power: 2, extraBunnies: 2 });
  const upgraded = winRate({ every: 0.6, noise: 1 }, { volley: 5, power: 5, extraBunnies: 5 });
  console.log(
    `${String(level.num).padStart(2)} ${level.name.padEnd(16)} critters ${level.total}  still ${still.pct}%  casual ${casual.pct}% (${casual.secs}s)  clumsy ${clumsy.pct}%  some upgrades ${half.pct}%  all upgrades ${upgraded.pct}%`,
  );
  if (level.total !== TOTALS[level.num - 1]) fail(`critter total should be ${TOTALS[level.num - 1]}`);
  if (level.num >= 3 && still.pct > 0) fail('standing still should lose');
  if (casual.pct < 45) fail('too hard for a casual player');
}
if (failed) process.exit(1);
