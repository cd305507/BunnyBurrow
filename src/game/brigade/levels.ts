import { seededRandom } from './random';
import { LEVEL_LAYOUT, LEVEL_TOUGHNESS } from './tuning';
import { BossKind, LEVEL_COUNT } from './types';
import { LEVELS_PER_WORLD, WORLDS, World } from './worlds';

/**
 * All 300 road levels. The first ten are written by hand. The other 290 are laid out by the rules in
 * `buildLevel`, always the same way for the same level number, and each one's critter health comes
 * from tuning.ts, which scripts/brigadeTune.ts finds by having computer players try the level.
 * After changing anything here run `bun run tune:brigade`, then `bun run check:brigade`.
 *
 * Hand-written entries are "seconds what lane".
 *   c4      4 normal critters        t2      2 tough critters      B260  boss with 260 health
 *   b10:+2  barrel, 10 hits, 2 bunnies inside
 *   b18:pop barrel with the Popper   b30:blast barrel with the Blaster
 *   +4      blue gate                -12     red gate
 */
export type Lane = 'L' | 'C' | 'R';
export type CarrotTool = 'toss' | 'pop' | 'blast' | 'melon';
/** zoomer: fast but weak. hopper: bounces side to side. tower: three gnomes stacked, splits into three. */
export type WalkerKind = 'normal' | 'tough' | 'zoomer' | 'hopper' | 'tower';

export type RoadSpawn = { at: number; u: number } & (
  | { what: 'critters'; count: number; kind: WalkerKind; /** Share of the level's critter health. Early waves are softer. */ soft?: number }
  | { what: 'boss'; health: number; boss: BossKind }
  | { what: 'barrel'; hits: number; prize: number | CarrotTool }
  | { what: 'gate'; value: number; sway?: boolean }
  /** Golden gate that doubles the squad. */
  | { what: 'double'; sway?: boolean }
);

export interface RoadLevel {
  num: number;
  name: string;
  startBunnies: number;
  critterHealth: number;
  spawns: RoadSpawn[];
  total: number;
  /** One line shown at the start, when something new appears. */
  news?: string;
}

/** Critters that a wave adds to the counter. A tower breaks into three more. */
const countCritters = (spawns: RoadSpawn[]) =>
  spawns.reduce((sum, s) => sum + (s.what === 'critters' ? s.count * (s.kind === 'tower' ? 4 : 1) : s.what === 'boss' ? 1 : 0), 0);

const LANE_U: Record<Lane, number> = { L: -0.5, C: 0, R: 0.5 };
const BARREL_U: Record<Lane, number> = { L: -0.6, C: 0, R: 0.6 };

const RAW: ReadonlyArray<[name: string, start: number, spawns: string]> = [
  [
    'First Hop',
    1,
    '0 b5:+1 L; 4 c1 C; 7 c2 C; 9 b8:+1 R; 12 c2 C; ' +
      '16 c3 L; 19 c3 C; 22 c4 R; 26 c4 C; 30 c6 C',
  ],
  [
    'The Big Crowd',
    1,
    '0 +6 C; 4 c4 L; 6 c4 C; 8 b18:pop L; 9 c6 R; 13 c6 C; ' +
      '14 b20:+1 R; 17 c8 L; 20 c8 C; 23 c9 R; 25 c8 L; 28 c8 C; 30 c10 R',
  ],
  [
    'Thorn Gate',
    3,
    '0 +3 R; 1 c3 L; 5 b10:+1 L; 6 c4 C; 10 -12 C; 11 c5 L; ' +
      '13 c4 R; 15 b24:+2 R; 17 c6 C; 20 c7 L; 23 c6 R; 26 c8 C; 30 c9 L',
  ],
  [
    'Carrot Blaster',
    2,
    '0 b8:+1 L; 2 c3 C; 5 b12:+2 R; 7 c4 C; 11 b26:blast L; 13 c6 R; 17 -60 C; ' +
      '20 c10 L; 23 c10 R; 26 c11 C; 28 b50:+3 L; 30 c12 R; 33 c12 C; 36 c14 L',
  ],
  [
    'Boss Badger',
    2,
    '0 +3 L; 1 c4 R; 5 c5 C; 8 b16:+2 R; 9 c5 L; 13 b18:pop L; 14 c7 C; ' +
      '18 c8 R; 22 b50:+3 R; 23 c14 L; 27 c15 C; 31 B260 C; 33 c14 L; 36 c14 R',
  ],
  [
    'Double Trouble',
    3,
    '0 +2 L; 0 -8 R; 3 c5 C; 7 b16:+2 L; 8 c6 R; 12 t1 C; 14 c7 L; 17 b30:blast R; ' +
      '18 c8 C; 22 t2 L; 25 -120 C; 27 c27 R; 30 c27 L; 33 t5 C; 35 c30 R; 38 c34 C',
  ],
  [
    'Popcorn Hill',
    3,
    '0 b10:+2 R; 2 c4 L; 5 +4 C; 7 c5 R; 10 c6 L; 12 c7 C; 15 b40:pop R; 17 c11 L; ' +
      '20 -20 L; 20 +4 R; 22 c12 C; 26 t5 R; 28 c23 L; 31 b80:+4 L; 32 c27 C; 36 c34 R; 39 c42 L',
  ],
  [
    'The Long Road',
    5,
    '0 -15 C; 1 c4 L; 4 c5 R; 7 b28:+3 L; 9 c8 C; 13 t1 R; 15 c9 L; 18 b46:blast L; 20 c10 R; ' +
      '23 -150 C; 25 c27 L; 28 t8 R; 31 c30 C; 34 b120:+4 R; 35 c34 L; 39 t10 C; 41 c38 R; 44 c42 C',
  ],
  [
    'Critter Parade',
    5,
    '0 +3 R; 1 c5 L; 5 c6 C; 8 b28:+3 L; 10 c9 R; 13 t1 C; 16 b60:pop R; 18 c10 L; 21 c11 C; ' +
      '24 -30 R; 24 +6 L; 26 c27 R; 30 t8 L; 32 c30 C; 35 b120:+5 R; 37 c34 L; 40 t13 C; 42 c42 R; 45 c49 L',
  ],
  [
    'Grumpy Goose',
    4,
    '0 +4 L; 0 -20 R; 3 c6 C; 7 b20:+3 R; 9 c8 L; 12 t1 C; 14 c10 R; 17 b40:blast L; 19 c12 C; 22 -200 L; ' +
      '23 c14 R; 26 t8 C; 29 b160:+4 R; 31 c34 L; 34 c38 C; 38 B1300 C; 41 c27 L; 44 c27 R; 47 c34 L; 50 c34 R',
  ],
];

/** Hits a normal critter takes, level by level. Tough critters take 7 times as many. */
const CRITTER_HEALTH = [1, 2, 3, 3, 4, 6, 5, 5, 6, 6];

function parseSpawn(entry: string, boss: BossKind): RoadSpawn {
  const [atText, code, laneText] = entry.trim().split(' ');
  const at = Number(atText);
  const lane = laneText as Lane;
  const u = LANE_U[lane];
  const head = code[0];
  if (head === 'c' || head === 't') {
    return { at, u, what: 'critters', count: Number(code.slice(1)), kind: head === 't' ? 'tough' : 'normal' };
  }
  if (head === 'B') return { at, u, what: 'boss', health: Number(code.slice(1)), boss };
  if (head === 'b') {
    const [hits, prize] = code.slice(1).split(':');
    return {
      at,
      u: BARREL_U[lane],
      what: 'barrel',
      hits: Number(hits),
      prize: prize === 'pop' || prize === 'blast' ? prize : Number(prize),
    };
  }
  return { at, u, what: 'gate', value: Number(code) };
}

const HAND_MADE: RoadLevel[] = RAW.map(([name, startBunnies, text], i) => {
  const spawns = text.split(';').map((entry) => parseSpawn(entry, i === 4 ? 'badger' : 'goose'));
  return { num: i + 1, name, startBunnies, critterHealth: CRITTER_HEALTH[i], spawns, total: countCritters(spawns) };
});

// --- Levels 11 to 300 ------------------------------------------------------------------------

/** What a level is mostly about, so neighbors never feel the same. */
type Flavor = 'crowd' | 'zoom' | 'heavy' | 'gates' | 'barrels' | 'hop' | 'towers' | 'parade' | 'boss';

/** First world (counted from 1) where each new thing turns up. It gets level 1 of that world to itself. */
const DEBUTS: Record<number, { flavor: Flavor; news: string }> = {
  2: { flavor: 'zoom', news: 'New: Zoomers! They run fast.' },
  3: { flavor: 'gates', news: 'New: gates that slide side to side!' },
  4: { flavor: 'hop', news: 'New: Hoppers! They bounce around.' },
  5: { flavor: 'gates', news: 'New: golden gates double your bunnies!' },
  6: { flavor: 'crowd', news: 'New: the Melon Popper splashes crowds!' },
  7: { flavor: 'towers', news: 'New: Gnome Towers! They split into three.' },
  15: { flavor: 'parade', news: 'World bosses now come in pairs!' },
};

const BOSS_NAMES: Record<BossKind, [string, string]> = {
  badger: ['Badger Trouble', 'King Badger'],
  goose: ['Honk Honk', 'The Grumpy Goose'],
  snail: ['Slow and Steady', 'The Great Snail'],
  owl: ['Hoot Hoot', 'The Sleepy Owl'],
};

const LANES: Lane[] = ['L', 'C', 'R'];

function getFlavor(world: World, slot: number): Flavor {
  if (slot === 5 || slot === 10) return 'boss';
  const debut = DEBUTS[world.num];
  const open: Flavor[] = ['crowd', 'heavy', 'gates', 'barrels', 'zoom'];
  if (world.num >= 4) open.push('hop');
  if (world.num >= 7) open.push('towers');
  open.push('parade');
  // Shuffle once per world, then deal them out in order
  const random = seededRandom(world.num * 977 + 5);
  for (let i = open.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [open[i], open[j]] = [open[j], open[i]];
  }
  if (debut) {
    const at = open.indexOf(debut.flavor);
    [open[0], open[at]] = [open[at], open[0]];
  }
  const turn = slot < 5 ? slot - 1 : slot - 2;
  return open[turn % open.length];
}

/** Exported for the tuning script. The game itself uses getRoadLevel. */
export function buildLevel(num: number, health = LEVEL_TOUGHNESS[num - 11] ?? 6, layout = Number(LEVEL_LAYOUT[num - 11] ?? 0)): RoadLevel {
  const world = WORLDS[Math.floor((num - 1) / LEVELS_PER_WORLD)];
  const w = world.num;
  const slot = ((num - 1) % LEVELS_PER_WORLD) + 1;
  const flavor = getFlavor(world, slot);
  const random = seededRandom(num * 7919 + 13 + layout * 104729);
  const between = (a: number, b: number) => a + random() * (b - a);
  const pick = <T>(list: ReadonlyArray<T>): T => list[Math.floor(random() * list.length)];
  const spawns: RoadSpawn[] = [];
  const debut = slot === 1 ? DEBUTS[w] : undefined;

  const length = flavor === 'boss' ? (slot === 10 ? 40 : 34) : between(33, 41);
  const sway = () => w >= 3 && random() < (debut && w === 3 ? 0.9 : flavor === 'gates' ? 0.5 : 0.2);
  const other = (...taken: Lane[]) => pick(LANES.filter((l) => !taken.includes(l)));

  // Critters
  const special: Partial<Record<Flavor, WalkerKind>> = { zoom: 'zoomer', heavy: 'tough', hop: 'hopper', towers: 'tower' };
  const mixed: WalkerKind[] = ['normal', 'tough', 'zoomer'];
  if (w >= 4) mixed.push('hopper');
  if (w >= 7) mixed.push('tower');
  const share: Record<WalkerKind, number> = { normal: 1, zoomer: 0.5, hopper: 0.7, tough: 0.2, tower: 0.26 };
  const waves: Array<{ at: number; lane: Lane }> = [];
  let last: Lane = 'C';
  let turn = 0;
  for (let at = 2; at < length; at += between(2.5, 3.3)) {
    const p = at / length;
    const lane = other(last);
    last = lane;
    let kind: WalkerKind = 'normal';
    if (flavor === 'parade') kind = turn < 2 ? 'normal' : pick(mixed);
    else if (flavor === 'boss') kind = turn % 3 === 2 ? pick(mixed) : 'normal';
    else if (special[flavor] && turn % 2 === 1) kind = special[flavor]!;
    else if (turn > 3 && turn % 4 === 3) kind = pick(mixed);
    const size = (4 + 32 * Math.pow(p, 1.35)) * between(0.85, 1.15) * (flavor === 'crowd' ? 1.2 : flavor === 'boss' ? 0.75 : 1);
    spawns.push({ at, u: LANE_U[lane], what: 'critters', kind, soft: Math.min(1, 0.3 + p * 1.1), count: Math.max(1, Math.min(42, Math.round(size * share[kind]))) });
    waves.push({ at, lane });
    turn++;
  }

  // Help: barrels and gates, always in a lane that no crowd is using at that moment
  const freeLane = (at: number, ...taken: Lane[]) => {
    const near = waves.filter((v) => Math.abs(v.at - at) < 1.3).map((v) => v.lane);
    const left = LANES.filter((l) => !near.includes(l) && !taken.includes(l));
    return left.length ? pick(left) : other(...taken);
  };
  const addBarrel = (at: number, lane: Lane, prize: number | CarrotTool) => {
    const hits = (8 + at * 1.5 + (at / 10) ** 2 * 6) * between(0.85, 1.15) * (typeof prize === 'number' ? 1 : 0.8);
    spawns.push({ at, u: BARREL_U[lane], what: 'barrel', hits: Math.round(hits), prize });
  };
  const addBlue = (at: number, lane: Lane) =>
    spawns.push({ at, u: LANE_U[lane], what: 'gate', value: Math.round(between(2, 4) + at / 14), sway: sway() });
  const addRed = (at: number, lane: Lane) =>
    spawns.push({ at, u: LANE_U[lane], what: 'gate', value: -Math.round((14 + at * 5.5 + at * at * 0.04) * between(0.85, 1.2)) });

  const tools: CarrotTool[] = w >= 6 ? ['pop', 'blast', 'melon'] : ['pop', 'blast'];
  const firstTool = debut && w === 6 ? 'melon' : pick(tools);
  const toolAt = between(8, 13);
  const secondToolAt = between(23, 28);
  let toolsGiven = 0;
  let boosts = 0;
  // Good things stay at the sides and red gates love the middle, so standing still never pays
  const sideLane = (at: number, ...taken: Lane[]) => {
    const lane = freeLane(at, 'C', ...taken);
    return lane === 'C' ? pick<Lane>(['L', 'R']) : lane;
  };
  for (let at = 0; at < length - 4; at += flavor === 'gates' || flavor === 'barrels' ? between(4, 5) : between(5, 6.4)) {
    const lane = at < 3 ? freeLane(at) : sideLane(at);
    if ((toolsGiven === 0 && at >= toolAt) || (toolsGiven === 1 && at >= secondToolAt)) {
      addBarrel(at, lane, toolsGiven === 0 ? firstTool : pick(tools.filter((t) => t !== firstTool)));
      toolsGiven++;
      continue;
    }
    boosts++;
    const useGate = flavor === 'gates' ? true : flavor === 'barrels' ? boosts === 1 : boosts % 2 === 1;
    if (!useGate) {
      addBarrel(at, lane, Math.min(5, 2 + Math.floor(at / 13)));
      if (boosts === 4 || boosts === 6) addRed(at, 'C');
      if (flavor === 'barrels' && at > 12 && random() < 0.5) addBarrel(at, lane === 'L' ? 'R' : 'L', 1);
      continue;
    }
    const golden = w >= 5 && at > 3 && random() < (debut && w === 5 ? 0.6 : flavor === 'gates' ? 0.35 : 0.14);
    if (golden) spawns.push({ at, u: LANE_U[lane], what: 'double', sway: sway() });
    else addBlue(at, lane);
    if (at < 3) continue;
    if (golden || boosts % 4 === 3 || random() < (flavor === 'gates' ? 0.75 : 0.4)) addRed(at, random() < 0.75 ? 'C' : lane === 'L' ? 'R' : 'L');
  }

  // Bosses
  if (flavor === 'boss') {
    const [mid, big] = world.bosses;
    const boss = (at: number, kind: BossKind, times: number) =>
      spawns.push({ at, u: 0, what: 'boss', boss: kind, health: Math.round(health * times) });
    if (slot === 5) boss(24, mid, 65);
    else if (w >= 15) {
      boss(19, mid, 50);
      boss(29, big, 85);
    } else boss(27, big, 105);
  }

  spawns.sort((a, b) => a.at - b.at);
  const names = [...world.names.slice(0, 4), BOSS_NAMES[world.bosses[0]][0], ...world.names.slice(4), BOSS_NAMES[world.bosses[1]][1]];
  return {
    num,
    name: names[slot - 1],
    startBunnies: 3,
    critterHealth: health,
    spawns,
    total: countCritters(spawns),
    news: debut?.news,
  };
}

const built = new Map<number, RoadLevel>();

/** Level 1 to 300. Built the first time it is asked for. */
export function getRoadLevel(num: number): RoadLevel {
  const safe = Math.max(1, Math.min(LEVEL_COUNT, Math.round(num)));
  if (safe <= HAND_MADE.length) return HAND_MADE[safe - 1];
  let level = built.get(safe);
  if (!level) built.set(safe, (level = buildLevel(safe)));
  return level;
}
