// ============================================================================
// Root & Loot — 30 Distinct Mario-Style Progressive Stages (World 1-1 to 6-5)
// Every stage features unique architecture, themed visuals, moving platforms,
// toadstool high-roads, secret root cellars, 3 Golden Clovers, and a grand
// Sunflower Goal ceremony!
// ============================================================================

import {
  BlockDef,
  BlockKind,
  BlockRewardKind,
  BurrowHoleDef,
  CarrotSliceDef,
  EnemyDef,
  EnemyKind,
  GoldenCloverDef,
  LevelMeta,
  PlatformDef,
  PlatformKind,
  RoomData,
  StageData,
  WorldThemeMeta,
} from './types';

export const GROUND_Y = 486;
export const BLOCK_SIZE = 48;
export const TOTAL_ROOT_LOOT_LEVELS = 30;

export const WORLD_THEME_META: WorldThemeMeta[] = [
  { worldNum: 1, theme: 'meadow', title: 'Clover Meadows', accent: '#22c55e' },
  { worldNum: 2, theme: 'woods', title: 'Whispering Woods', accent: '#10b981' },
  { worldNum: 3, theme: 'orchard', title: 'Blossom Orchard', accent: '#f472b6' },
  { worldNum: 4, theme: 'canyon', title: 'Sunbeam Canyon', accent: '#f59e0b' },
  { worldNum: 5, theme: 'frost', title: 'Pinecrest Frost', accent: '#38bdf8' },
  { worldNum: 6, theme: 'starlight', title: 'Starlight Sky-Keep', accent: '#a78bfa' },
];

export const ROOT_LOOT_LEVEL_META: LevelMeta[] = [
  // WORLD 1 — CLOVER MEADOWS
  { index: 1, worldNum: 1, stageNum: 1, code: '1-1', name: 'Clover Garden', theme: 'meadow', subtitle: 'Sunny hills, toadstools & boost dash' },
  { index: 2, worldNum: 1, stageNum: 2, code: '1-2', name: 'Picket Fence Sprint', theme: 'meadow', subtitle: 'Turbo boost pads & meadow hoppers' },
  { index: 3, worldNum: 1, stageNum: 3, code: '1-3', name: 'Toadstool Bounce', theme: 'meadow', subtitle: 'Wind updrafts & bumble skyways' },
  { index: 4, worldNum: 1, stageNum: 4, code: '1-4', name: 'Roly-Poly Alley', theme: 'meadow', subtitle: 'Shell bowling & crumbling bridges' },
  { index: 5, worldNum: 1, stageNum: 5, code: '1-5', name: 'Sunburst Barn Fort', theme: 'meadow', subtitle: 'World 1 fort climb & glider bridge' },

  // WORLD 2 — WHISPERING WOODS
  { index: 6, worldNum: 2, stageNum: 1, code: '2-1', name: 'Mossy Trailhead', theme: 'woods', subtitle: 'Raised forest hills & hoppers' },
  { index: 7, worldNum: 2, stageNum: 2, code: '2-2', name: 'Canopy Shuttles', theme: 'woods', subtitle: 'Gliding ferries & crumble planks' },
  { index: 8, worldNum: 2, stageNum: 3, code: '2-3', name: 'Sporecap Steps', theme: 'woods', subtitle: 'Bumble air-chains & toadstools' },
  { index: 9, worldNum: 2, stageNum: 4, code: '2-4', name: 'Root Cellar Maze', theme: 'woods', subtitle: 'Updraft shafts & spiky patrols' },
  { index: 10, worldNum: 2, stageNum: 5, code: '2-5', name: 'Elder Oak Keep', theme: 'woods', subtitle: 'World 2 treetop fortress' },

  // WORLD 3 — BLOSSOM ORCHARD
  { index: 11, worldNum: 3, stageNum: 1, code: '3-1', name: 'Petal Promenade', theme: 'orchard', subtitle: 'Breezy updrafts & petal terraces' },
  { index: 12, worldNum: 3, stageNum: 2, code: '3-2', name: 'Terracotta Towers', theme: 'orchard', subtitle: 'Flower-pot climbs & bumble hops' },
  { index: 13, worldNum: 3, stageNum: 3, code: '3-3', name: 'Orchard Elevators', theme: 'orchard', subtitle: 'Rising lifts & crumbling catwalks' },
  { index: 14, worldNum: 3, stageNum: 4, code: '3-4', name: 'Cider Press Dash', theme: 'orchard', subtitle: 'Turbo boost speedway & zoomies' },
  { index: 15, worldNum: 3, stageNum: 5, code: '3-5', name: 'Blossom Belltower', theme: 'orchard', subtitle: 'World 3 high-road sky finale' },

  // WORLD 4 — SUNBEAM CANYON
  { index: 16, worldNum: 4, stageNum: 1, code: '4-1', name: 'Amber Mesa Leap', theme: 'canyon', subtitle: 'Stepped mesas & crumble canyons' },
  { index: 17, worldNum: 4, stageNum: 2, code: '4-2', name: 'Canyon Ferryway', theme: 'canyon', subtitle: 'Wind thermals & moving ferries' },
  { index: 18, worldNum: 4, stageNum: 3, code: '4-3', name: 'Sandstone Pyramid', theme: 'canyon', subtitle: 'Spiky bridges & pyramid climbs' },
  { index: 19, worldNum: 4, stageNum: 4, code: '4-4', name: 'Beetle Stampede', theme: 'canyon', subtitle: 'Turbo strips & shell cascades' },
  { index: 20, worldNum: 4, stageNum: 5, code: '4-5', name: 'Sunbeam Citadel', theme: 'canyon', subtitle: 'World 4 cliffside gauntlet' },

  // WORLD 5 — PINECREST FROST
  { index: 21, worldNum: 5, stageNum: 1, code: '5-1', name: 'Snowdrift Meadow', theme: 'frost', subtitle: 'Icy glide hills & snow hoppers' },
  { index: 22, worldNum: 5, stageNum: 2, code: '5-2', name: 'Icicle Skybridge', theme: 'frost', subtitle: 'Crumbling ice spans & bumbles' },
  { index: 23, worldNum: 5, stageNum: 3, code: '5-3', name: 'Glacier Lifts', theme: 'frost', subtitle: 'Alpine updrafts & synced lifts' },
  { index: 24, worldNum: 5, stageNum: 4, code: '5-4', name: 'Frostcap Bounceway', theme: 'frost', subtitle: 'Icy boost chutes & toadstools' },
  { index: 25, worldNum: 5, stageNum: 5, code: '5-5', name: 'Summit Ice Spire', theme: 'frost', subtitle: 'World 5 glacial fortress' },

  // WORLD 6 — STARLIGHT SKY-KEEP
  { index: 26, worldNum: 6, stageNum: 1, code: '6-1', name: 'Moonbeam Crossing', theme: 'starlight', subtitle: 'Starlight updrafts & sky ferries' },
  { index: 27, worldNum: 6, stageNum: 2, code: '6-2', name: 'Aurora Trampolines', theme: 'starlight', subtitle: 'Bumble bounce-chains & chasms' },
  { index: 28, worldNum: 6, stageNum: 3, code: '6-3', name: 'Comet Speedway', theme: 'starlight', subtitle: 'Turbo boost sprint & shell bowling' },
  { index: 29, worldNum: 6, stageNum: 4, code: '6-4', name: 'Nebula Ramparts', theme: 'starlight', subtitle: 'Crumble drawbridges & spiky guards' },
  { index: 30, worldNum: 6, stageNum: 5, code: '6-5', name: 'Starlight Grand Finale', theme: 'starlight', subtitle: 'Every mechanic in one epic run!' },
];

type SegmentKind =
  | 'crate_arch'
  | 'flowerpot_alley'
  | 'toadstool_highroad'
  | 'bowling_strip'
  | 'moving_ferry_gap'
  | 'vertical_lift_tower'
  | 'sky_trellis_chain'
  | 'stone_pyramid'
  | 'mushroom_chasm_chain'
  | 'double_pot_vault'
  | 'zoomie_sprint_run'
  | 'castle_ramparts'
  | 'boost_sprint_run'
  | 'updraft_sky_garden'
  | 'crumble_canyon'
  | 'hopper_terrace'
  | 'bumble_gauntlet'
  | 'spiky_bridge_run'
  | 'frost_glide_chute';

const LEVEL_BLUEPRINTS: Record<number, SegmentKind[]> = {
  // World 1: Clover Meadows (each stage introduces a signature new thrill!)
  2: ['boost_sprint_run', 'hopper_terrace', 'crate_arch', 'crumble_canyon', 'bowling_strip'],
  3: ['toadstool_highroad', 'updraft_sky_garden', 'bumble_gauntlet', 'sky_trellis_chain', 'double_pot_vault'],
  4: ['bowling_strip', 'crumble_canyon', 'hopper_terrace', 'bowling_strip', 'stone_pyramid'],
  5: ['hopper_terrace', 'moving_ferry_gap', 'crumble_canyon', 'updraft_sky_garden', 'castle_ramparts'],

  // World 2: Whispering Woods
  6: ['hopper_terrace', 'toadstool_highroad', 'bumble_gauntlet', 'moving_ferry_gap', 'spiky_bridge_run'],
  7: ['moving_ferry_gap', 'crumble_canyon', 'updraft_sky_garden', 'moving_ferry_gap', 'double_pot_vault'],
  8: ['mushroom_chasm_chain', 'bumble_gauntlet', 'toadstool_highroad', 'crumble_canyon', 'stone_pyramid'],
  9: ['updraft_sky_garden', 'spiky_bridge_run', 'bowling_strip', 'boost_sprint_run', 'zoomie_sprint_run'],
  10: ['crumble_canyon', 'moving_ferry_gap', 'bumble_gauntlet', 'spiky_bridge_run', 'castle_ramparts'],

  // World 3: Blossom Orchard
  11: ['updraft_sky_garden', 'hopper_terrace', 'vertical_lift_tower', 'bumble_gauntlet', 'toadstool_highroad'],
  12: ['double_pot_vault', 'bumble_gauntlet', 'vertical_lift_tower', 'crumble_canyon', 'stone_pyramid'],
  13: ['vertical_lift_tower', 'crumble_canyon', 'moving_ferry_gap', 'updraft_sky_garden', 'spiky_bridge_run'],
  14: ['boost_sprint_run', 'zoomie_sprint_run', 'bowling_strip', 'boost_sprint_run', 'bumble_gauntlet'],
  15: ['vertical_lift_tower', 'updraft_sky_garden', 'crumble_canyon', 'mushroom_chasm_chain', 'castle_ramparts'],

  // World 4: Sunbeam Canyon
  16: ['hopper_terrace', 'crumble_canyon', 'mushroom_chasm_chain', 'moving_ferry_gap', 'stone_pyramid'],
  17: ['updraft_sky_garden', 'moving_ferry_gap', 'vertical_lift_tower', 'bumble_gauntlet', 'moving_ferry_gap'],
  18: ['spiky_bridge_run', 'stone_pyramid', 'crumble_canyon', 'vertical_lift_tower', 'castle_ramparts'],
  19: ['boost_sprint_run', 'bowling_strip', 'zoomie_sprint_run', 'spiky_bridge_run', 'bowling_strip'],
  20: ['crumble_canyon', 'updraft_sky_garden', 'mushroom_chasm_chain', 'spiky_bridge_run', 'castle_ramparts'],

  // World 5: Pinecrest Frost
  21: ['frost_glide_chute', 'hopper_terrace', 'moving_ferry_gap', 'bumble_gauntlet', 'stone_pyramid'],
  22: ['crumble_canyon', 'frost_glide_chute', 'bumble_gauntlet', 'vertical_lift_tower', 'crumble_canyon'],
  23: ['updraft_sky_garden', 'vertical_lift_tower', 'frost_glide_chute', 'spiky_bridge_run', 'vertical_lift_tower'],
  24: ['frost_glide_chute', 'mushroom_chasm_chain', 'boost_sprint_run', 'toadstool_highroad', 'mushroom_chasm_chain'],
  25: ['frost_glide_chute', 'crumble_canyon', 'spiky_bridge_run', 'updraft_sky_garden', 'castle_ramparts'],

  // World 6: Starlight Sky-Keep
  26: ['updraft_sky_garden', 'moving_ferry_gap', 'bumble_gauntlet', 'crumble_canyon', 'vertical_lift_tower'],
  27: ['mushroom_chasm_chain', 'bumble_gauntlet', 'updraft_sky_garden', 'mushroom_chasm_chain', 'sky_trellis_chain'],
  28: ['boost_sprint_run', 'zoomie_sprint_run', 'spiky_bridge_run', 'boost_sprint_run', 'crumble_canyon', 'castle_ramparts'],
  29: ['castle_ramparts', 'crumble_canyon', 'spiky_bridge_run', 'updraft_sky_garden', 'bumble_gauntlet', 'castle_ramparts'],
  30: ['boost_sprint_run', 'updraft_sky_garden', 'crumble_canyon', 'bumble_gauntlet', 'frost_glide_chute', 'spiky_bridge_run', 'castle_ramparts'],
};

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

class RoomBuilder {
  public platforms: PlatformDef[] = [];
  public blocks: BlockDef[] = [];
  public carrots: CarrotSliceDef[] = [];
  public clovers: GoldenCloverDef[] = [];
  public enemies: EnemyDef[] = [];
  public burrowHoles: BurrowHoleDef[] = [];
  private seq = 1;
  private prefix: string;

  constructor(prefix: string) {
    this.prefix = prefix;
  }

  private uid(tag: string): string {
    return `${this.prefix}_${tag}_${this.seq++}`;
  }

  public addGround(x: number, w: number, kind: PlatformKind = 'ground', slippery = false): void {
    if (w < 32) return;
    this.platforms.push({
      id: this.uid('gnd'),
      x,
      y: GROUND_Y,
      w,
      h: 480, // Extra deep so portrait mobile never exposes bottom edge!
      kind,
      ...(slippery ? { slippery: true } : {}),
    });
  }

  public addTerrace(
    x: number,
    topY: number,
    w: number,
    kind: PlatformKind = 'ground',
    slippery = false,
  ): PlatformDef {
    const p: PlatformDef = {
      id: this.uid('terrace'),
      x,
      y: topY,
      w,
      h: GROUND_Y - topY + 24,
      kind,
      oneWay: true,
      ...(slippery ? { slippery: true } : {}),
    };
    this.platforms.push(p);
    return p;
  }

  public addPlatform(
    x: number,
    y: number,
    w: number,
    h: number,
    kind: PlatformKind,
    oneWay = false,
    motion?: { moveAxis: 'x' | 'y'; moveAmp: number; moveSpeed: number; movePhase?: number },
    extra?: { slippery?: boolean; boostDir?: 1 | -1; updraftHeight?: number },
  ): PlatformDef {
    const p: PlatformDef = {
      id: this.uid(kind),
      x,
      y,
      w,
      h,
      kind,
      oneWay,
      ...(motion
        ? {
            moveAxis: motion.moveAxis,
            moveAmp: motion.moveAmp,
            moveSpeed: motion.moveSpeed,
            movePhase: motion.movePhase ?? 0,
            baseX: x,
            baseY: y,
            prevX: x,
            prevY: y,
          }
        : {}),
      ...(extra ?? {}),
    };
    this.platforms.push(p);
    return p;
  }

  public addToadstool(x: number, y = GROUND_Y - 32): PlatformDef {
    return this.addPlatform(x, y, 74, 32, 'toadstool', true);
  }

  public addCrumbleBridge(x: number, y: number, w = 88): PlatformDef {
    return this.addPlatform(x, y, w, 22, 'crumble_bridge', true);
  }

  public addBoostPad(x: number, y = GROUND_Y - 12, w = 116, dir: 1 | -1 = 1): PlatformDef {
    return this.addPlatform(x, y, w, 14, 'boost_pad', true, undefined, { boostDir: dir });
  }

  public addUpdraft(x: number, y = GROUND_Y - 18, w = 78, updraftHeight = 275): PlatformDef {
    return this.addPlatform(x, y, w, 18, 'updraft', true, undefined, { updraftHeight });
  }

  public addBlock(
    x: number,
    y: number,
    kind: BlockKind,
    reward: BlockRewardKind = 'none',
  ): BlockDef {
    const b: BlockDef = {
      id: this.uid(kind),
      x,
      y,
      w: BLOCK_SIZE,
      h: BLOCK_SIZE,
      kind,
      reward,
    };
    this.blocks.push(b);
    return b;
  }

  public addCarrotArc(
    startX: number,
    baseY: number,
    count: number,
    spacing = 38,
    arcLift = 0,
  ): void {
    for (let i = 0; i < count; i++) {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const lift = arcLift * 4 * t * (1 - t);
      this.carrots.push({
        id: this.uid('c'),
        x: startX + i * spacing,
        y: baseY - lift,
      });
    }
  }

  public addClover(
    x: number,
    y: number,
    slotIndex: 0 | 1 | 2,
    hiddenUntilBlockId?: string,
  ): void {
    this.clovers.push({
      id: `${this.prefix}_clover_${slotIndex + 1}`,
      x,
      y,
      slotIndex,
      hiddenUntilBlockId,
    });
  }

  public addEnemy(
    kind: EnemyKind,
    x: number,
    patrolMinX: number,
    patrolMaxX: number,
    speedMult = 1,
    groundY = GROUND_Y,
    hoverAmp = 24,
  ): void {
    const w =
      kind === 'rolypoly'
        ? 40
        : kind === 'bumble'
          ? 38
          : kind === 'hopper'
            ? 38
            : kind === 'spiky'
              ? 40
              : 38;
    const h =
      kind === 'rolypoly'
        ? 36
        : kind === 'bumble'
          ? 32
          : kind === 'hopper'
            ? 34
            : kind === 'spiky'
              ? 34
              : 32;
    const baseSpeed =
      kind === 'rolypoly'
        ? 72
        : kind === 'bumble'
          ? 84
          : kind === 'hopper'
            ? 92
            : kind === 'spiky'
              ? 64
              : 60;
    const spawnY = kind === 'bumble' ? groundY : groundY - h;
    this.enemies.push({
      id: this.uid(kind),
      kind,
      x,
      y: spawnY,
      w,
      h,
      vx: -Math.round(baseSpeed * speedMult),
      vy: 0,
      patrolMinX: Math.min(patrolMinX, x - 20),
      patrolMaxX: Math.max(patrolMaxX, x + w + 20),
      state: 'walk',
      baseY: spawnY,
      hopTimer: kind === 'hopper' ? 0.55 + ((x % 70) / 100) : undefined,
      hoverAmp: kind === 'bumble' ? hoverAmp : undefined,
    });
  }
}

function buildCellarRoom(
  levelIndex: number,
  returnX: number,
  rng: () => number,
): RoomData {
  const b = new RoomBuilder(`l${levelIndex}_cellar`);
  // Extra right margin beyond the elevated exit dais so the exit is NEVER tucked behind bottom-right touch buttons!
  const cellarW = 2660;
  b.addGround(0, cellarW, 'cellar_floor');
  b.addPlatform(0, 60, 44, GROUND_Y - 60, 'stone_wall', false);
  b.addPlatform(cellarW - 44, 60, 44, GROUND_Y - 60, 'stone_wall', false);

  const variant = levelIndex % 3;

  // Chamber 1 (x: 290..940): Welcoming underground entry gallery with crates, carrots & easy stomps
  b.addCarrotArc(300, GROUND_Y - 46, 6, 40, 12);
  for (let i = 0; i < 5; i++) {
    const bx = 430 + i * BLOCK_SIZE;
    b.addBlock(
      bx,
      GROUND_Y - 140,
      i === 1 || i === 3 ? 'wicker_crate' : 'cracked_dirt',
      i === 1 ? 'carrots' : i === 3 ? 'radish' : 'carrots',
    );
  }
  b.addCarrotArc(444, GROUND_Y - 202, 5, 42, 16);
  b.addEnemy('beetle', 610, 440, 820, 0.9);
  b.addPlatform(740, GROUND_Y - 96, 155, 22, 'trellis', true);
  b.addCarrotArc(758, GROUND_Y - 138, 4, 36, 14);
  b.addEnemy('bumble', 835, 720, 960, 0.85, GROUND_Y - 195, 18);

  // Chamber 2 (x: 980..1820): Distinct subterranean centerpiece per cellar variant
  if (variant === 0) {
    // Vault A: Toadstool Mushroom Cavern + Crumble Treasure Catwalk
    b.addToadstool(1015);
    b.addPlatform(1110, GROUND_Y - 210, 195, 22, 'trellis', true);
    b.addCarrotArc(1130, GROUND_Y - 255, 6, 36, 18);
    b.addBlock(1195, GROUND_Y - 315, 'wicker_crate', 'carrots');
    b.addEnemy('rolypoly', 1210, 1080, 1440, 0.9);
    b.addEnemy('hopper', 1370, 1140, 1560, 0.9);

    b.addCrumbleBridge(1365, GROUND_Y - 196, 92);
    b.addCrumbleBridge(1490, GROUND_Y - 196, 92);
    b.addCarrotArc(1375, GROUND_Y - 242, 6, 38, 16);
    b.addCarrotArc(1140, GROUND_Y - 40, 9, 46, 0);
    b.addToadstool(1640);
    b.addPlatform(1710, GROUND_Y - 220, 155, 22, 'trellis', true);
    b.addBlock(1765, GROUND_Y - 320, 'wicker_crate', rng() > 0.45 ? 'zoomie' : 'radish');
  } else if (variant === 1) {
    // Vault B: Turbo Boost Strip + Roly-Poly Shell Bowling Tunnel
    b.addBoostPad(990, GROUND_Y - 12, 120, 1);
    b.addEnemy('rolypoly', 1145, 1100, 1280, 0.85);
    for (let i = 0; i < 4; i++) {
      b.addEnemy('beetle', 1310 + i * 74, 1200, 1680, 0.85);
    }
    for (let i = 0; i < 7; i++) {
      const bx = 1150 + i * BLOCK_SIZE;
      b.addBlock(
        bx,
        GROUND_Y - 144,
        i === 1 || i === 3 || i === 5 ? 'wicker_crate' : 'cracked_dirt',
        i === 3 ? 'zoomie' : 'carrots',
      );
    }
    b.addCarrotArc(1166, GROUND_Y - 204, 8, 40, 16);
    b.addCarrotArc(1166, GROUND_Y - 262, 8, 40, 16);
    b.addPlatform(1690, GROUND_Y - 84, 62, 84, 'flower_pot');
  } else {
    // Vault C: Subterranean Wind Updraft Shaft + Rising Lifts
    b.addUpdraft(1015, GROUND_Y - 18, 86, 265);
    b.addCarrotArc(1030, GROUND_Y - 235, 3, 38, 16);
    b.addPlatform(1185, GROUND_Y - 210, 225, 22, 'trellis', true);
    b.addCarrotArc(1205, GROUND_Y - 255, 6, 36, 18);
    b.addBlock(1275, GROUND_Y - 315, 'wicker_crate', 'zoomie');
    b.addEnemy('bumble', 1270, 1160, 1480, 0.9, GROUND_Y - 145, 20);
    b.addEnemy('rolypoly', 1390, 1180, 1560, 0.9);
    b.addPlatform(1490, GROUND_Y - 135, 132, 22, 'trellis', true, {
      moveAxis: 'y',
      moveAmp: 74,
      moveSpeed: 1.35,
      movePhase: Math.PI + 0.4,
    });
    b.addPlatform(1675, GROUND_Y - 215, 165, 22, 'trellis', true);
    b.addCarrotArc(1692, GROUND_Y - 258, 4, 38, 14);
    b.addCarrotArc(1150, GROUND_Y - 40, 8, 48, 0);
  }

  // Chamber 3 (x: 1875..2615): Elevated Exit Dais WELL ABOVE & LEFT of the bottom-right Jump button!
  b.addPlatform(1905, GROUND_Y - 44, 56, 44, 'stone_wall', false);
  b.addPlatform(1961, GROUND_Y - 84, 56, 84, 'stone_wall', false);
  b.addPlatform(2017, GROUND_Y - 120, 260, 120, 'stone_wall', false);
  b.addBlock(2042, GROUND_Y - 254, 'wicker_crate', rng() > 0.4 ? 'zoomie' : 'radish');
  b.addCarrotArc(1920, GROUND_Y - 172, 6, 38, 26);
  // Bonus treasure alcove past the exit dais so the camera frames the Exit cleanly in open mid-right space!
  b.addPlatform(2355, GROUND_Y - 90, 180, 22, 'trellis', true);
  b.addCarrotArc(2375, GROUND_Y - 132, 4, 38, 12);

  b.burrowHoles.push({
    id: `l${levelIndex}_cellar_exit`,
    x: 2155,
    y: GROUND_Y - 120 - 22,
    w: 80,
    h: 22,
    targetRoom: 'surface',
    targetX: returnX,
    targetY: GROUND_Y - 96,
    isExit: true,
  });

  return {
    id: 'cellar',
    width: cellarW,
    pitKillY: GROUND_Y + 220,
    spawnX: 215,
    spawnY: GROUND_Y - 165,
    platforms: b.platforms,
    blocks: b.blocks,
    carrots: b.carrots,
    clovers: b.clovers,
    enemies: b.enemies,
    burrowHoles: b.burrowHoles,
  };
}

// ============================================================================
// Stage 1-1: Clover Garden (Dynamic Act 1 -> Act 2 -> Act 3 Showcase!)
// ============================================================================
export function createWorld11Stage(): StageData {
  const meta = ROOT_LOOT_LEVEL_META[0];
  const s = new RoomBuilder('l1_surf');

  // Ground segments with forgiving starter gaps & varied chasm thrills
  s.addGround(0, 1340);
  s.addGround(1465, 860);
  s.addGround(2595, 1180);
  s.addGround(3895, 1180);

  // ACT 1: Welcoming meadow crates, raised grassy terrace, bumblebee arc & Secret Cellar!
  s.addCarrotArc(285, GROUND_Y - 52, 4, 38, 24);
  s.addBlock(410, GROUND_Y - 142, 'wicker_crate', 'carrots');
  s.addBlock(536, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(584, GROUND_Y - 142, 'wicker_crate', 'radish');
  s.addBlock(632, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(680, GROUND_Y - 142, 'wicker_crate', 'carrots');
  s.addBlock(608, GROUND_Y - 275, 'wicker_crate', 'carrots');
  s.addCarrotArc(542, GROUND_Y - 196, 5, 38, 24);

  s.addEnemy('beetle', 650, 480, 860);
  // Gentle elevated meadow terrace with a hovering bumblebee!
  s.addTerrace(835, GROUND_Y - 76, 175, 'ground');
  s.addCarrotArc(860, GROUND_Y - 120, 4, 36, 14);
  s.addEnemy('bumble', 910, 815, 1085, 0.85, GROUND_Y - 185, 20);

  // Flower pot + secret cellar burrow hole
  s.addPlatform(1085, GROUND_Y - 96, 68, 96, 'flower_pot');
  s.burrowHoles.push({
    id: 'l1_burrow_in',
    x: 1215,
    y: GROUND_Y - 22,
    w: 76,
    h: 22,
    targetRoom: 'cellar',
    targetX: 215,
    targetY: GROUND_Y - 165,
  });

  // Gap #1
  s.addCarrotArc(1355, GROUND_Y - 110, 4, 32, 40);

  // ACT 2: Toadstool High-Road (Clover #1) + First Crumble Bridge Thrill!
  s.addToadstool(1535);
  s.addPlatform(1635, GROUND_Y - 215, 225, 22, 'trellis', true);
  s.addCarrotArc(1655, GROUND_Y - 258, 5, 38, 16);
  s.addClover(1745, GROUND_Y - 302, 0);

  s.addEnemy('hopper', 1730, 1590, 1945, 0.85);
  s.addEnemy('beetle', 1930, 1760, 2140);
  s.addBlock(1995, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(2043, GROUND_Y - 142, 'wicker_crate', 'zoomie');
  s.addBlock(2091, GROUND_Y - 142, 'cracked_dirt', 'carrots');

  // Exciting Crumble Bridge Crossing over Gap #2!
  s.addCrumbleBridge(2365, GROUND_Y - 48, 92);
  s.addCrumbleBridge(2480, GROUND_Y - 68, 92);
  s.addCarrotArc(2375, GROUND_Y - 122, 5, 42, 26);

  // ACT 3: Checkpoint + Turbo Clover Boost Strip into Roly-Poly Bowling Alley (Clover #2)!
  const checkpoint = { x: 2665, y: GROUND_Y, activated: false };
  s.addBoostPad(2745, GROUND_Y - 12, 120, 1);
  s.addCarrotArc(2785, GROUND_Y - 56, 6, 46, 0);

  s.addEnemy('rolypoly', 2985, 2910, 3260);
  s.addEnemy('beetle', 3110, 2960, 3360);
  s.addEnemy('beetle', 3190, 2960, 3360);
  s.addEnemy('beetle', 3270, 2960, 3360);

  s.addBlock(3080, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(3128, GROUND_Y - 142, 'wicker_crate', 'radish');
  s.addBlock(3176, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addPlatform(3265, GROUND_Y - 196, 225, 22, 'trellis', true);
  s.addCarrotArc(3288, GROUND_Y - 238, 5, 38, 18);
  s.addClover(3375, GROUND_Y - 282, 1);

  // Gentle Wind Updraft lifting you over Gap #3!
  s.addUpdraft(3630, GROUND_Y - 18, 82, 250);
  s.addCarrotArc(3675, GROUND_Y - 210, 5, 44, 34);

  // Finale + Clover #3 + Staircase to Sunflower Goal
  s.addEnemy('rolypoly', 3990, 3920, 4210);
  s.addEnemy('hopper', 4130, 3960, 4240, 0.9);
  s.addBlock(4045, GROUND_Y - 142, 'cracked_dirt', 'carrots');
  s.addBlock(4093, GROUND_Y - 142, 'wicker_crate', 'carrots');
  s.addToadstool(4205);
  s.addClover(4242, GROUND_Y - 295, 2, undefined);

  // Classic terraced stone stair climb to Sunflower top!
  const stairStartX = 4315;
  for (let col = 0; col < 5; col++) {
    const h = (col + 1) * 44;
    s.addPlatform(stairStartX + col * 56, GROUND_Y - h, 56, h, 'stone_wall', false);
  }

  const goalX = 4780;
  const surface: RoomData = {
    id: 'surface',
    width: 5075,
    pitKillY: GROUND_Y + 190,
    spawnX: 225,
    spawnY: GROUND_Y - 56,
    platforms: s.platforms,
    blocks: s.blocks,
    carrots: s.carrots,
    clovers: s.clovers,
    enemies: s.enemies,
    burrowHoles: s.burrowHoles,
    checkpoint,
    goal: { x: goalX, baseY: GROUND_Y, height: 315 },
  };

  return {
    levelIndex: 1,
    worldNum: 1,
    stageNum: 1,
    theme: meta.theme,
    code: `WORLD ${meta.code}`,
    name: meta.name,
    parTimeSec: 98,
    surface,
    cellar: buildCellarRoom(1, 3550, createRng(101)),
  };
}

// ============================================================================
// Progressive Mario-Style Stage Builder (Levels 2 through 30)
// ============================================================================
export function createStageByIndex(rawLevelIndex: number): StageData {
  const levelIndex = Math.min(TOTAL_ROOT_LOOT_LEVELS, Math.max(1, Math.floor(rawLevelIndex)));
  if (levelIndex === 1) return createWorld11Stage();

  const meta = ROOT_LOOT_LEVEL_META[levelIndex - 1];
  const worldNum = meta.worldNum; // 1..6
  const stageNum = meta.stageNum; // 1..5
  const isFrostWorld = meta.theme === 'frost';
  const rng = createRng(levelIndex * 7919 + worldNum * 131 + stageNum * 37);
  const s = new RoomBuilder(`l${levelIndex}_surf`);

  const segments = LEVEL_BLUEPRINTS[levelIndex] ?? LEVEL_BLUEPRINTS[2];
  const speedScale = 1 + (worldNum - 1) * 0.085 + (stageNum - 1) * 0.02;

  let cursorX = 0;
  let groundStart = 0;
  const closeGround = (endX: number, slippery = false) => {
    if (endX > groundStart + 44) {
      s.addGround(groundStart, endX - groundStart, 'ground', slippery);
    }
  };
  const makeGap = (gapWidth: number) => {
    closeGround(cursorX, isFrostWorld && rng() > 0.55);
    const safeGap = Math.min(136, Math.max(92, gapWidth));
    s.addCarrotArc(
      cursorX + 12,
      GROUND_Y - 108,
      4,
      Math.max(24, Math.floor((safeGap - 20) / 3)),
      38,
    );
    cursorX += safeGap;
    groundStart = cursorX;
  };
  const makeWideChasm = (chasmWidth: number) => {
    closeGround(cursorX, isFrostWorld && rng() > 0.6);
    cursorX += chasmWidth;
    groundStart = cursorX;
  };

  // Distinct Stage Opening per stageNum (1..5) so every course feels immediately fresh!
  if (stageNum === 1) {
    s.addCarrotArc(285, GROUND_Y - 52, 4, 38, 22);
    s.addBlock(395, GROUND_Y - 142, 'wicker_crate', 'radish');
    s.addBlock(443, GROUND_Y - 142, 'cracked_dirt', 'none');
    s.addBlock(491, GROUND_Y - 142, 'wicker_crate', 'carrots');
    cursorX = 585;
  } else if (stageNum === 2) {
    // Turbo launch opening!
    s.addBoostPad(295, GROUND_Y - 12, 118, 1);
    s.addCarrotArc(330, GROUND_Y - 56, 5, 44, 16);
    s.addBlock(485, GROUND_Y - 142, 'wicker_crate', 'radish');
    cursorX = 590;
  } else if (stageNum === 3) {
    // Sky-breeze updraft opening!
    s.addUpdraft(315, GROUND_Y - 18, 82, 235);
    s.addPlatform(430, GROUND_Y - 185, 145, 22, 'trellis', true);
    s.addBlock(478, GROUND_Y - 290, 'wicker_crate', 'radish');
    s.addCarrotArc(445, GROUND_Y - 225, 4, 36, 12);
    cursorX = 605;
  } else if (stageNum === 4) {
    // Raised terrace hill intro!
    s.addTerrace(300, GROUND_Y - 78, 225, 'ground', isFrostWorld);
    s.addBlock(385, GROUND_Y - 210, 'wicker_crate', 'radish');
    s.addCarrotArc(325, GROUND_Y - 124, 5, 38, 18);
    cursorX = 590;
  } else {
    // Fortress gatehouse opening with bouncy toadstool!
    s.addPlatform(300, GROUND_Y - 82, 58, 82, 'stone_wall', false);
    s.addToadstool(390);
    s.addBlock(475, GROUND_Y - 225, 'wicker_crate', 'radish');
    s.addCarrotArc(430, GROUND_Y - 165, 4, 38, 24);
    cursorX = 600;
  }

  let cloversPlaced = 0;
  const targetCloverSegs = new Set<number>([
    0,
    Math.floor(segments.length / 2),
    segments.length - 1,
  ]);
  const checkpointSegIdx = Math.floor(segments.length / 2);
  let checkpointX = 2000;
  let burrowInPlaced = false;
  let burrowReturnX = 2800;
  const burrowTargetSeg = stageNum % 2 === 0 ? 2 : 1;

  for (let sIdx = 0; sIdx < segments.length; sIdx++) {
    const kind = segments[sIdx];
    const placeClover = targetCloverSegs.has(sIdx) && cloversPlaced < 3;

    if (sIdx === checkpointSegIdx) {
      checkpointX = cursorX + 55;
      cursorX += 115;
    }

    if (!burrowInPlaced && sIdx === Math.min(burrowTargetSeg, segments.length - 2)) {
      s.burrowHoles.push({
        id: `l${levelIndex}_burrow_in`,
        x: cursorX + 24,
        y: GROUND_Y - 22,
        w: 76,
        h: 22,
        targetRoom: 'cellar',
        targetX: 215,
        targetY: GROUND_Y - 165,
      });
      burrowInPlaced = true;
      cursorX += 135;
    }

    switch (kind) {
      case 'crate_arch': {
        const start = cursorX;
        const bx = start + 80;
        s.addBlock(bx, GROUND_Y - 142, 'cracked_dirt', 'none');
        s.addBlock(bx + BLOCK_SIZE, GROUND_Y - 142, 'wicker_crate', 'carrots');
        s.addBlock(bx + BLOCK_SIZE * 2, GROUND_Y - 142, 'cracked_dirt', 'none');
        s.addBlock(bx + BLOCK_SIZE * 3, GROUND_Y - 142, 'wicker_crate', rng() > 0.5 ? 'radish' : 'carrots');
        s.addBlock(bx + BLOCK_SIZE * 4, GROUND_Y - 142, 'cracked_dirt', 'none');
        s.addBlock(bx + BLOCK_SIZE * 2, GROUND_Y - 274, 'wicker_crate', 'carrots');
        s.addCarrotArc(bx + 14, GROUND_Y - 198, 5, 42, 22);
        if (placeClover) {
          s.addClover(bx + BLOCK_SIZE * 2 + 24, GROUND_Y - 332, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addEnemy('beetle', bx + 75, start + 40, start + 460, speedScale);
        if (worldNum >= 2) s.addEnemy('hopper', bx + 235, start + 80, start + 500, speedScale);
        if (worldNum >= 4) s.addEnemy('bumble', bx + 220, start + 90, start + 480, speedScale, GROUND_Y - 210, 22);
        cursorX = start + 560;
        makeGap(96 + worldNum * 5);
        break;
      }

      case 'flowerpot_alley': {
        const start = cursorX;
        s.addPlatform(start + 75, GROUND_Y - 76, 68, 76, 'flower_pot');
        s.addEnemy('beetle', start + 190, start + 150, start + 255, speedScale);
        s.addPlatform(start + 265, GROUND_Y - 112, 68, 112, 'flower_pot');
        s.addCarrotArc(start + 158, GROUND_Y - 148, 3, 38, 24);
        if (placeClover) {
          s.addClover(start + 299, GROUND_Y - 186, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addEnemy('hopper', start + 385, start + 340, start + 468, speedScale);
        s.addBlock(start + 380, GROUND_Y - 205, 'wicker_crate', rng() > 0.5 ? 'radish' : 'carrots');
        s.addPlatform(start + 478, GROUND_Y - 88, 68, 88, 'flower_pot');
        if (worldNum >= 3) s.addEnemy('bumble', start + 520, start + 420, start + 650, speedScale, GROUND_Y - 180, 24);
        cursorX = start + 675;
        makeGap(100 + worldNum * 4);
        break;
      }

      case 'toadstool_highroad': {
        const start = cursorX;
        s.addToadstool(start + 65);
        s.addPlatform(start + 165, GROUND_Y - 215, 225, 22, 'trellis', true);
        s.addCarrotArc(start + 188, GROUND_Y - 258, 5, 38, 16);
        if (placeClover) {
          s.addClover(start + 276, GROUND_Y - 304, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addEnemy('beetle', start + 220, start + 155, start + 425, speedScale);
        s.addEnemy('rolypoly', start + 355, start + 170, start + 530, speedScale);
        s.addBlock(start + 255, GROUND_Y - 122, 'wicker_crate', 'carrots');
        s.addPlatform(start + 455, GROUND_Y - 252, 180, 22, 'trellis', true);
        s.addCarrotArc(start + 478, GROUND_Y - 294, 4, 38, 14);
        s.addEnemy('bumble', start + 495, start + 390, start + 650, speedScale, GROUND_Y - 175, 20);
        s.addBlock(start + 520, GROUND_Y - 142, 'cracked_dirt', 'carrots');
        s.addBlock(start + 568, GROUND_Y - 142, 'wicker_crate', 'carrots');
        cursorX = start + 720;
        makeGap(104 + worldNum * 4);
        break;
      }

      case 'bowling_strip': {
        const start = cursorX;
        s.addPlatform(start + 45, GROUND_Y - 80, 66, 80, 'flower_pot');
        s.addEnemy('rolypoly', start + 185, start + 125, start + 300, speedScale);
        const count = Math.min(5, 2 + Math.floor((worldNum + 1) / 2));
        for (let i = 0; i < count; i++) {
          s.addEnemy(
            worldNum >= 3 && i === count - 1 ? 'spiky' : 'beetle',
            start + 320 + i * 64,
            start + 220,
            start + 640,
            speedScale,
          );
        }
        for (let i = 0; i < 4; i++) {
          s.addBlock(
            start + 265 + i * BLOCK_SIZE,
            GROUND_Y - 150,
            i === 2 ? 'wicker_crate' : 'cracked_dirt',
            i === 2 ? 'radish' : 'none',
          );
        }
        s.addCarrotArc(start + 280, GROUND_Y - 208, 5, 38, 16);
        if (placeClover) {
          s.addToadstool(start + 125);
          s.addClover(start + 358, GROUND_Y - 285, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addPlatform(start + 665, GROUND_Y - 94, 66, 94, 'flower_pot');
        cursorX = start + 795;
        makeGap(100 + worldNum * 4);
        break;
      }

      case 'moving_ferry_gap': {
        const start = cursorX;
        s.addBlock(start + 52, GROUND_Y - 142, 'wicker_crate', 'carrots');
        cursorX = start + 145;
        const chasmW = worldNum >= 4 ? 415 : 350;
        const chasmStart = cursorX;
        makeWideChasm(chasmW);

        const platW = worldNum >= 5 ? 124 : 144;
        const centerX = chasmStart + chasmW * 0.5 - platW * 0.5;
        const amp = Math.max(46, Math.floor((chasmW - platW - 108) * 0.5));
        s.addPlatform(centerX, GROUND_Y - 46, platW, 22, 'trellis', true, {
          moveAxis: 'x',
          moveAmp: amp,
          moveSpeed: 1.35 * speedScale,
          movePhase: sIdx * 1.1,
        });
        s.addCarrotArc(
          chasmStart + 58,
          GROUND_Y - 128,
          5,
          Math.floor((chasmW - 120) / 4),
          36,
        );
        if (worldNum >= 2) {
          s.addEnemy('bumble', chasmStart + chasmW * 0.5, chasmStart + 70, chasmStart + chasmW - 70, speedScale, GROUND_Y - 190, 22);
        }
        if (placeClover) {
          s.addClover(chasmStart + chasmW * 0.5, GROUND_Y - 225, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addEnemy('beetle', cursorX + 120, cursorX + 36, cursorX + 210, speedScale);
        cursorX += 235;
        break;
      }

      case 'vertical_lift_tower': {
        const start = cursorX;
        s.addPlatform(start + 75, GROUND_Y - 112, 124, 22, 'trellis', true, {
          moveAxis: 'y',
          moveAmp: 82,
          moveSpeed: 1.45 * speedScale,
          movePhase: sIdx * 0.8,
        });
        s.addCarrotArc(start + 95, GROUND_Y - 224, 3, 38, 16);
        s.addPlatform(start + 255, GROUND_Y - 212, 215, 22, 'trellis', true);
        s.addBlock(start + 332, GROUND_Y - 325, 'wicker_crate', rng() > 0.45 ? 'zoomie' : 'carrots');
        s.addCarrotArc(start + 278, GROUND_Y - 254, 5, 38, 12);
        if (placeClover) {
          s.addClover(start + 356, GROUND_Y - 385, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addEnemy('hopper', start + 295, start + 225, start + 485, speedScale);
        s.addEnemy('beetle', start + 425, start + 260, start + 505, speedScale);
        s.addPlatform(start + 520, GROUND_Y - 135, 124, 22, 'trellis', true, {
          moveAxis: 'y',
          moveAmp: 74,
          moveSpeed: 1.55 * speedScale,
          movePhase: Math.PI + sIdx * 0.8,
        });
        cursorX = start + 715;
        makeGap(102 + worldNum * 4);
        break;
      }

      case 'sky_trellis_chain': {
        const start = cursorX;
        s.addPlatform(start + 60, GROUND_Y - 96, 134, 22, 'trellis', true);
        s.addCarrotArc(start + 80, GROUND_Y - 138, 3, 36, 12);
        s.addPlatform(start + 245, GROUND_Y - 178, 148, 22, 'trellis', true);
        s.addCarrotArc(start + 264, GROUND_Y - 220, 4, 36, 16);
        s.addPlatform(start + 445, GROUND_Y - 248, 158, 22, 'trellis', true);
        if (placeClover) {
          s.addClover(start + 524, GROUND_Y - 306, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        } else {
          s.addCarrotArc(start + 465, GROUND_Y - 290, 4, 36, 14);
        }
        s.addEnemy('bumble', start + 275, start + 150, start + 470, speedScale, GROUND_Y - 130, 22);
        s.addEnemy('rolypoly', start + 400, start + 260, start + 620, speedScale);
        s.addBlock(start + 345, GROUND_Y - 102, 'wicker_crate', 'carrots');
        s.addPlatform(start + 650, GROUND_Y - 155, 134, 22, 'trellis', true);
        cursorX = start + 835;
        makeGap(104 + worldNum * 4);
        break;
      }

      case 'stone_pyramid': {
        const start = cursorX;
        const steps = worldNum >= 4 ? 4 : 3;
        for (let c = 0; c < steps; c++) {
          const h = (c + 1) * 44;
          s.addPlatform(start + 65 + c * 52, GROUND_Y - h, 52, h, 'stone_wall', false);
        }
        const pitStart = start + 65 + steps * 52 + 10;
        cursorX = pitStart;
        makeGap(92 + worldNum * 4);
        const rightStart = cursorX + 8;
        if (placeClover) {
          s.addClover(pitStart + 46, GROUND_Y - (steps + 2) * 44, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        } else {
          s.addCarrotArc(pitStart + 8, GROUND_Y - (steps + 1.3) * 44, 3, 36, 22);
        }
        for (let c = 0; c < steps; c++) {
          const h = (steps - c) * 44;
          s.addPlatform(rightStart + c * 52, GROUND_Y - h, 52, h, 'stone_wall', false);
        }
        const afterX = rightStart + steps * 52;
        s.addEnemy('hopper', afterX + 68, afterX + 18, afterX + 180, speedScale);
        cursorX = afterX + 210;
        break;
      }

      case 'mushroom_chasm_chain': {
        const start = cursorX;
        s.addToadstool(start + 60);
        cursorX = start + 150;
        const chasmW = worldNum >= 4 ? 450 : 380;
        const cStart = cursorX;
        makeWideChasm(chasmW);

        const midX = cStart + chasmW * 0.5 - 52;
        s.addPlatform(midX, GROUND_Y - 72, 104, 72, 'flower_pot', false);
        s.addToadstool(midX + 15, GROUND_Y - 104);
        s.addCarrotArc(cStart + 28, GROUND_Y - 210, 4, 34, 32);
        s.addCarrotArc(midX + 95, GROUND_Y - 245, 4, 34, 36);
        if (placeClover) {
          s.addClover(midX + 52, GROUND_Y - 312, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addPlatform(cursorX + 42, GROUND_Y - 205, 148, 22, 'trellis', true);
        s.addBlock(cursorX + 92, GROUND_Y - 310, 'wicker_crate', 'radish');
        s.addEnemy('rolypoly', cursorX + 130, cursorX + 35, cursorX + 230, speedScale);
        cursorX += 265;
        break;
      }

      case 'double_pot_vault': {
        const start = cursorX;
        s.addPlatform(start + 60, GROUND_Y - 82, 68, 82, 'flower_pot');
        s.addBlock(start + 178, GROUND_Y - 155, 'cracked_dirt', 'none');
        s.addBlock(start + 226, GROUND_Y - 155, 'wicker_crate', 'carrots');
        s.addBlock(start + 274, GROUND_Y - 155, 'cracked_dirt', 'carrots');
        s.addEnemy('beetle', start + 200, start + 138, start + 345, speedScale);
        s.addEnemy('hopper', start + 275, start + 138, start + 345, speedScale);
        s.addPlatform(start + 365, GROUND_Y - 118, 68, 118, 'flower_pot');
        if (placeClover) {
          s.addClover(start + 399, GROUND_Y - 210, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addCarrotArc(start + 180, GROUND_Y - 212, 4, 38, 16);
        s.addEnemy('rolypoly', start + 505, start + 445, start + 585, speedScale);
        s.addPlatform(start + 600, GROUND_Y - 94, 68, 94, 'flower_pot');
        cursorX = start + 735;
        makeGap(98 + worldNum * 4);
        break;
      }

      case 'zoomie_sprint_run': {
        const start = cursorX;
        s.addBlock(start + 55, GROUND_Y - 142, 'wicker_crate', 'zoomie');
        s.addBoostPad(start + 125, GROUND_Y - 12, 110, 1);
        s.addCarrotArc(start + 150, GROUND_Y - 54, 8, 50, 0);
        s.addEnemy('beetle', start + 245, start + 160, start + 640, speedScale);
        s.addEnemy('rolypoly', start + 335, start + 180, start + 660, speedScale);
        s.addEnemy(worldNum >= 2 ? 'spiky' : 'beetle', start + 425, start + 200, start + 680, speedScale);
        s.addEnemy('hopper', start + 510, start + 220, start + 690, speedScale);
        s.addEnemy('rolypoly', start + 595, start + 240, start + 700, speedScale);
        s.addPlatform(start + 265, GROUND_Y - 188, 245, 22, 'trellis', true);
        if (placeClover) {
          s.addClover(start + 388, GROUND_Y - 252, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        } else {
          s.addCarrotArc(start + 286, GROUND_Y - 230, 6, 38, 14);
        }
        cursorX = start + 745;
        makeGap(108 + worldNum * 4);
        break;
      }

      case 'boost_sprint_run': {
        // Exhilarating Turbo Clover Strip runway with aerial jump & elevated terrace!
        const start = cursorX;
        s.addBoostPad(start + 48, GROUND_Y - 12, 126, 1);
        s.addCarrotArc(start + 85, GROUND_Y - 54, 6, 46, 0);
        s.addTerrace(start + 285, GROUND_Y - 76, 190, 'ground', isFrostWorld);
        s.addBoostPad(start + 320, GROUND_Y - 88, 118, 1);
        s.addCarrotArc(start + 315, GROUND_Y - 134, 5, 42, 26);
        s.addEnemy('bumble', start + 495, start + 410, start + 640, speedScale, GROUND_Y - 175, 20);
        if (placeClover) {
          s.addClover(start + 545, GROUND_Y - 255, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addBlock(start + 545, GROUND_Y - 142, 'wicker_crate', 'carrots');
        s.addEnemy('beetle', start + 600, start + 495, start + 725, speedScale);
        cursorX = start + 755;
        makeGap(110 + worldNum * 4);
        break;
      }

      case 'updraft_sky_garden': {
        // Shimmering Wind / Starlight Updraft columns lifting bunny across high cloud islands!
        const start = cursorX;
        s.addUpdraft(start + 58, GROUND_Y - 18, 86, 285);
        s.addCarrotArc(start + 74, GROUND_Y - 210, 3, 32, 34);
        s.addPlatform(start + 190, GROUND_Y - 235, 190, 22, 'trellis', true);
        s.addBlock(start + 260, GROUND_Y - 340, 'wicker_crate', rng() > 0.45 ? 'radish' : 'carrots');
        s.addCarrotArc(start + 206, GROUND_Y - 278, 4, 38, 14);
        if (placeClover) {
          s.addClover(start + 450, GROUND_Y - 320, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addEnemy('bumble', start + 425, start + 340, start + 560, speedScale, GROUND_Y - 245, 22);
        s.addEnemy('beetle', start + 265, start + 165, start + 460, speedScale);
        s.addUpdraft(start + 420, GROUND_Y - 18, 84, 295);
        s.addPlatform(start + 545, GROUND_Y - 215, 170, 22, 'trellis', true);
        s.addCarrotArc(start + 565, GROUND_Y - 258, 4, 38, 14);
        cursorX = start + 760;
        makeGap(100 + worldNum * 4);
        break;
      }

      case 'crumble_canyon': {
        // Exciting chain of shaking Crumble Bridges spanning a canyon with optional high toadstool!
        const start = cursorX;
        s.addToadstool(start + 48);
        cursorX = start + 145;
        const chasmW = worldNum >= 4 ? 470 : 410;
        const cStart = cursorX;
        makeWideChasm(chasmW);

        const count = worldNum >= 4 ? 4 : 3;
        const step = Math.floor((chasmW - 60) / count);
        for (let i = 0; i < count; i++) {
          const bx = cStart + 26 + i * step;
          const by = GROUND_Y - 42 - (i % 2) * 34;
          s.addCrumbleBridge(bx, by, 90);
          s.addCarrotArc(bx + 10, by - 46, 2, 42, 8);
        }
        if (placeClover) {
          s.addClover(cStart + chasmW * 0.5, GROUND_Y - 225, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addBlock(cursorX + 68, GROUND_Y - 142, 'wicker_crate', 'carrots');
        s.addEnemy('hopper', cursorX + 140, cursorX + 42, cursorX + 230, speedScale);
        cursorX += 255;
        break;
      }

      case 'hopper_terrace': {
        // Multi-elevation grassy hills / mesas with lively Meadow Hoppers & split routes!
        const start = cursorX;
        s.addTerrace(start + 55, GROUND_Y - 72, 210, 'ground', isFrostWorld);
        s.addCarrotArc(start + 80, GROUND_Y - 118, 4, 38, 14);
        s.addEnemy('hopper', start + 145, start + 70, start + 245, speedScale, GROUND_Y - 72);
        s.addTerrace(start + 295, GROUND_Y - 134, 225, 'ground', isFrostWorld);
        s.addBlock(start + 382, GROUND_Y - 262, 'wicker_crate', rng() > 0.5 ? 'radish' : 'carrots');
        s.addCarrotArc(start + 322, GROUND_Y - 180, 5, 38, 18);
        if (placeClover) {
          s.addClover(start + 406, GROUND_Y - 320, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addEnemy('beetle', start + 355, start + 260, start + 555, speedScale);
        s.addTerrace(start + 555, GROUND_Y - 78, 175, 'ground', isFrostWorld);
        s.addEnemy('hopper', start + 625, start + 565, start + 715, speedScale, GROUND_Y - 78);
        cursorX = start + 775;
        makeGap(98 + worldNum * 4);
        break;
      }

      case 'bumble_gauntlet': {
        // Aerial bounce-chain across hovering Bumble Wasps with high-road platforms!
        const start = cursorX;
        s.addToadstool(start + 54);
        s.addPlatform(start + 150, GROUND_Y - 180, 125, 22, 'trellis', true);
        s.addEnemy('bumble', start + 325, start + 265, start + 425, speedScale * 0.9, GROUND_Y - 185, 24);
        s.addEnemy('bumble', start + 475, start + 410, start + 585, speedScale * 0.9, GROUND_Y - 220, 26);
        s.addCarrotArc(start + 295, GROUND_Y - 255, 6, 44, 24);
        if (placeClover) {
          s.addClover(start + 455, GROUND_Y - 315, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        // Safe lower path with blocks & beetle so it's always fair!
        s.addBlock(start + 355, GROUND_Y - 122, 'wicker_crate', 'carrots');
        s.addEnemy('beetle', start + 415, start + 260, start + 580, speedScale);
        s.addPlatform(start + 595, GROUND_Y - 175, 145, 22, 'trellis', true);
        cursorX = start + 785;
        makeGap(100 + worldNum * 4);
        break;
      }

      case 'spiky_bridge_run': {
        // Tactical vault & Roly-Poly counterplay against Spiky critters!
        const start = cursorX;
        s.addEnemy('rolypoly', start + 95, start + 40, start + 210, speedScale);
        s.addEnemy('spiky', start + 290, start + 215, start + 425, speedScale);
        s.addPlatform(start + 225, GROUND_Y - 148, 175, 22, 'trellis', true);
        s.addCarrotArc(start + 245, GROUND_Y - 190, 4, 38, 16);
        s.addCrumbleBridge(start + 440, GROUND_Y - 165, 96);
        s.addEnemy('spiky', start + 520, start + 435, start + 655, speedScale);
        if (placeClover) {
          s.addClover(start + 488, GROUND_Y - 245, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addBlock(start + 550, GROUND_Y - 148, 'wicker_crate', 'radish');
        cursorX = start + 715;
        makeGap(104 + worldNum * 4);
        break;
      }

      case 'frost_glide_chute': {
        // Exhilarating icy downhill terraced slide with boost pads & high jump finish!
        const start = cursorX;
        s.addUpdraft(start + 48, GROUND_Y - 18, 78, 225);
        s.addTerrace(start + 150, GROUND_Y - 164, 185, 'ground', true);
        s.addBoostPad(start + 185, GROUND_Y - 176, 112, 1);
        s.addCarrotArc(start + 175, GROUND_Y - 216, 4, 38, 12);
        s.addTerrace(start + 375, GROUND_Y - 102, 195, 'ground', true);
        s.addCarrotArc(start + 398, GROUND_Y - 150, 5, 36, 16);
        s.addEnemy('hopper', start + 465, start + 385, start + 555, speedScale, GROUND_Y - 102);
        if (placeClover) {
          s.addClover(start + 615, GROUND_Y - 220, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }
        s.addBoostPad(start + 615, GROUND_Y - 12, 115, 1);
        s.addEnemy('bumble', start + 650, start + 555, start + 760, speedScale, GROUND_Y - 165, 20);
        cursorX = start + 785;
        makeGap(112 + worldNum * 4);
        break;
      }

      case 'castle_ramparts': {
        const start = cursorX;
        s.addPlatform(start + 55, GROUND_Y - 90, 58, 90, 'stone_wall', false);
        s.addToadstool(start + 145);
        s.addPlatform(start + 245, GROUND_Y - 196, 165, 22, 'trellis', true);
        s.addEnemy('rolypoly', start + 285, start + 210, start + 420, speedScale);
        s.addBlock(start + 305, GROUND_Y - 308, 'wicker_crate', 'radish');
        if (placeClover) {
          s.addClover(start + 329, GROUND_Y - 372, cloversPlaced as 0 | 1 | 2);
          cloversPlaced++;
        }

        cursorX = start + 445;
        const cStart = cursorX;
        makeWideChasm(335);
        s.addCrumbleBridge(cStart + 28, GROUND_Y - 110, 86);
        s.addPlatform(cStart + 150, GROUND_Y - 116, 128, 22, 'trellis', true, {
          moveAxis: 'x',
          moveAmp: 46,
          moveSpeed: 1.65 * speedScale,
          movePhase: 0.7,
        });
        s.addCarrotArc(cStart + 65, GROUND_Y - 184, 5, 46, 26);

        s.addPlatform(cursorX + 55, GROUND_Y - 122, 60, 122, 'stone_wall', false);
        s.addEnemy(worldNum >= 2 ? 'spiky' : 'beetle', cursorX + 165, cursorX + 122, cursorX + 305, speedScale);
        s.addEnemy('rolypoly', cursorX + 245, cursorX + 122, cursorX + 305, speedScale);
        s.addPlatform(cursorX + 318, GROUND_Y - 96, 60, 96, 'stone_wall', false);
        cursorX += 440;
        break;
      }
    }

    if (sIdx === Math.max(1, segments.length - 2)) {
      burrowReturnX = cursorX + 45;
      cursorX += 90;
    }
  }

  // Guarantee 3 Golden Clovers on every single level
  while (cloversPlaced < 3) {
    s.addToadstool(cursorX + 35);
    s.addClover(cursorX + 72, GROUND_Y - 290, cloversPlaced as 0 | 1 | 2);
    cloversPlaced++;
    cursorX += 145;
  }

  // Classic Mario Staircase & Sunflower Goal Finale
  const stairSteps = Math.min(6, 4 + Math.floor(worldNum / 2));
  const stairStartX = cursorX + 70;
  for (let col = 0; col < stairSteps; col++) {
    const h = (col + 1) * 44;
    s.addPlatform(stairStartX + col * 54, GROUND_Y - h, 54, h, 'stone_wall', false);
  }

  const goalX = stairStartX + stairSteps * 54 + 195;
  const totalWidth = goalX + 320;
  closeGround(totalWidth, false);

  const surface: RoomData = {
    id: 'surface',
    width: totalWidth,
    pitKillY: GROUND_Y + 190,
    spawnX: 225,
    spawnY: GROUND_Y - 56,
    platforms: s.platforms,
    blocks: s.blocks,
    carrots: s.carrots,
    clovers: s.clovers,
    enemies: s.enemies,
    burrowHoles: s.burrowHoles,
    checkpoint: { x: checkpointX, y: GROUND_Y, activated: false },
    goal: { x: goalX, baseY: GROUND_Y, height: 315 },
  };

  return {
    levelIndex,
    worldNum,
    stageNum,
    theme: meta.theme,
    code: `WORLD ${meta.code}`,
    name: meta.name,
    parTimeSec: Math.round(totalWidth / 46),
    surface,
    cellar: buildCellarRoom(levelIndex, burrowReturnX, rng),
  };
}
