/** Simple computer players for Bunny Brigade, shared by the tuning and checking scripts. */
import { RoadLevel } from '../src/game/brigade/levels';
import { RoadSimulation, RoadSimOptions, STEP } from '../src/game/brigade/simulation';
import { PLAYER_Z } from '../src/game/brigade/types';

let seed = 7;
export const setSeed = (n: number) => {
  seed = (n * 48271 + 11) % 2147483647;
};
const random = () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Someone who looks up every 0.6 seconds and doesn't always pick the best spot. */
export const CASUAL: Player = { every: 0.6, noise: 1 };

/** A mix of careful and careless players. */
const getPlayer = (i: number): Player => ({ every: 0.45 + (i % 4) * 0.1, noise: 0.4 + (i % 5) * 0.4 });

/** Upgrades most players will have bought by this level. It assumes less than they can afford. */
export function getLikelyUpgrades(level: number): RoadSimOptions {
  if (level <= 10) return {};
  const boost = Math.min(5, Math.floor((level - 1) / 12));
  return { volley: boost, power: boost, extraBunnies: level <= 20 ? 1 : level <= 40 ? 2 : level <= 70 ? 3 : level <= 100 ? 4 : 5 };
}

/** How often a casual player should win: easy at the start of a world, a real test at its boss. */
export function getTargetWinRate(level: number): number {
  const bySlot = [97, 93, 90, 86, 76, 93, 88, 84, 80, 66];
  return bySlot[(level - 1) % 10] - Math.min(7, level / 40);
}

export function winRate(level: RoadLevel, player: Player | 'mixed', options: RoadSimOptions, runs: number, firstSeed = 1) {
  let wins = 0;
  let time = 0;
  let most = 0;
  for (let i = 0; i < runs; i++) {
    setSeed(firstSeed + i);
    const sim = play(level, player === 'mixed' ? getPlayer(i) : player, options, (n) => (most = Math.max(most, n)));
    if (sim.outcome === 'win') wins++;
    time += sim.time;
  }
  return { pct: (100 * wins) / runs, secs: time / runs, most };
}

export type Player = { every: number; noise: number } | null;

/** Scores 15 spots across the road and heads for the best one. */
function pickSpot(sim: RoadSimulation, noise: number): number {
  const speed = PLAYER_Z / 8.5;
  const rate = sim.bunnies.length * (sim.tool === 'blast' ? 6 : sim.tool === 'pop' ? 3 : sim.tool === 'melon' ? 2.5 : 2);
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
      const value = g.double ? sim.bunnies.length : g.value;
      const secs = (PLAYER_Z - g.z) / speed;
      const d = Math.abs((secs < 2.2 ? g.home : g.u) - u);
      if (value > 0) score += d < 0.25 ? (secs < 2.2 ? value * 7 : g.z > 0.22 ? 9 : 0) : 0;
      else if (secs < 1.6 && d < 0.34) score -= 60;
      else if (d < 0.25 && -value < rate * secs * 0.6) score += 5;
    }
    if (score > bestScore) {
      bestScore = score;
      best = u;
    }
  }
  return best;
}

export function play(level: RoadLevel, player: Player, options: RoadSimOptions = {}, onCrowd?: (n: number) => void) {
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
    onCrowd?.(sim.critters.length);
  }
  return sim;
}
