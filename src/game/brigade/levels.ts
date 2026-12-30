/**
 * The ten road levels. Hand-tuned and play-tested by scripts/brigadeLevels.check.ts:
 * change one number at a time and run `bun run check:brigade` afterwards.
 *
 * Each entry is "seconds what lane".
 *   c4      4 normal critters        t2      2 tough critters      B260  boss with 260 health
 *   b10:+2  barrel, 10 hits, 2 bunnies inside
 *   b18:pop barrel with the Popper   b30:blast barrel with the Blaster
 *   +4      blue gate                -12     red gate
 */
export type Lane = 'L' | 'C' | 'R';
export type CarrotTool = 'toss' | 'pop' | 'blast';

export type RoadSpawn = { at: number; u: number } & (
  | { what: 'critters'; count: number; tough: boolean }
  | { what: 'boss'; health: number }
  | { what: 'barrel'; hits: number; prize: number | CarrotTool }
  | { what: 'gate'; value: number }
);

export interface RoadLevel {
  num: number;
  name: string;
  startBunnies: number;
  critterHealth: number;
  boss: 'badger' | 'goose' | null;
  spawns: RoadSpawn[];
  total: number;
}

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

function parseSpawn(entry: string): RoadSpawn {
  const [atText, code, laneText] = entry.trim().split(' ');
  const at = Number(atText);
  const lane = laneText as Lane;
  const u = LANE_U[lane];
  const head = code[0];
  if (head === 'c' || head === 't') {
    return { at, u, what: 'critters', count: Number(code.slice(1)), tough: head === 't' };
  }
  if (head === 'B') return { at, u, what: 'boss', health: Number(code.slice(1)) };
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

export const ROAD_LEVELS: ReadonlyArray<RoadLevel> = RAW.map(([name, startBunnies, text], i) => {
  const spawns = text.split(';').map(parseSpawn);
  const num = i + 1;
  return {
    num,
    name,
    startBunnies,
    critterHealth: CRITTER_HEALTH[i],
    boss: num === 5 ? 'badger' : num === 10 ? 'goose' : null,
    spawns,
    total: spawns.reduce(
      (sum, s) => sum + (s.what === 'critters' ? s.count : s.what === 'boss' ? 1 : 0),
      0,
    ),
  };
});

export const LEVEL_COUNT = ROAD_LEVELS.length;
