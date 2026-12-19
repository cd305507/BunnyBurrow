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
  { index: 1, worldNum: 1, stageNum: 1, code: '1-1', name: 'Clover Garden', theme: 'meadow', subtitle: 'Sunny meadow kickoff' },
  { index: 2, worldNum: 1, stageNum: 2, code: '1-2', name: 'Picket Fence Sprint', theme: 'meadow', subtitle: 'Rolling hills & berry crates' },
  { index: 3, worldNum: 1, stageNum: 3, code: '1-3', name: 'Toadstool Bounce', theme: 'meadow', subtitle: 'High trellis skyways' },
  { index: 4, worldNum: 1, stageNum: 4, code: '1-4', name: 'Roly-Poly Alley', theme: 'meadow', subtitle: 'Shell bowling bonanza' },
  { index: 5, worldNum: 1, stageNum: 5, code: '1-5', name: 'Sunburst Barn Fort', theme: 'meadow', subtitle: 'World 1 castle climb' },

  // WORLD 2 — WHISPERING WOODS
  { index: 6, worldNum: 2, stageNum: 1, code: '2-1', name: 'Mossy Trailhead', theme: 'woods', subtitle: 'Shady forest canopy' },
  { index: 7, worldNum: 2, stageNum: 2, code: '2-2', name: 'Canopy Shuttles', theme: 'woods', subtitle: 'Gliding wooden bridges' },
  { index: 8, worldNum: 2, stageNum: 3, code: '2-3', name: 'Sporecap Steps', theme: 'woods', subtitle: 'Double toadstool leaps' },
  { index: 9, worldNum: 2, stageNum: 4, code: '2-4', name: 'Root Cellar Maze', theme: 'woods', subtitle: 'Secret tunnels & vaults' },
  { index: 10, worldNum: 2, stageNum: 5, code: '2-5', name: 'Elder Oak Keep', theme: 'woods', subtitle: 'World 2 canopy fortress' },

  // WORLD 3 — BLOSSOM ORCHARD
  { index: 11, worldNum: 3, stageNum: 1, code: '3-1', name: 'Petal Promenade', theme: 'orchard', subtitle: 'Floating cherry blossoms' },
  { index: 12, worldNum: 3, stageNum: 2, code: '3-2', name: 'Terracotta Towers', theme: 'orchard', subtitle: 'Flower-pot vertical hops' },
  { index: 13, worldNum: 3, stageNum: 3, code: '3-3', name: 'Orchard Elevators', theme: 'orchard', subtitle: 'Rising & falling lifts' },
  { index: 14, worldNum: 3, stageNum: 4, code: '3-4', name: 'Cider Press Dash', theme: 'orchard', subtitle: 'Zoomie clover speedrun' },
  { index: 15, worldNum: 3, stageNum: 5, code: '3-5', name: 'Blossom Belltower', theme: 'orchard', subtitle: 'World 3 high-road finale' },

  // WORLD 4 — SUNBEAM CANYON
  { index: 16, worldNum: 4, stageNum: 1, code: '4-1', name: 'Amber Mesa Leap', theme: 'canyon', subtitle: 'Wide sunlit chasms' },
  { index: 17, worldNum: 4, stageNum: 2, code: '4-2', name: 'Canyon Ferryway', theme: 'canyon', subtitle: 'Chain moving ferries' },
  { index: 18, worldNum: 4, stageNum: 3, code: '4-3', name: 'Sandstone Pyramid', theme: 'canyon', subtitle: 'Multi-tier stone climbs' },
  { index: 19, worldNum: 4, stageNum: 4, code: '4-4', name: 'Beetle Stampede', theme: 'canyon', subtitle: 'Turbo roly-poly bowling' },
  { index: 20, worldNum: 4, stageNum: 5, code: '4-5', name: 'Sunbeam Citadel', theme: 'canyon', subtitle: 'World 4 cliffside keep' },

  // WORLD 5 — PINECREST FROST
  { index: 21, worldNum: 5, stageNum: 1, code: '5-1', name: 'Snowdrift Meadow', theme: 'frost', subtitle: 'Sparkling alpine air' },
  { index: 22, worldNum: 5, stageNum: 2, code: '5-2', name: 'Icicle Skybridge', theme: 'frost', subtitle: 'High narrow trellises' },
  { index: 23, worldNum: 5, stageNum: 3, code: '5-3', name: 'Glacier Lifts', theme: 'frost', subtitle: 'Synced vertical shuttles' },
  { index: 24, worldNum: 5, stageNum: 4, code: '5-4', name: 'Frostcap Bounceway', theme: 'frost', subtitle: 'Toadstool canyon chain' },
  { index: 25, worldNum: 5, stageNum: 5, code: '5-5', name: 'Summit Ice Spire', theme: 'frost', subtitle: 'World 5 alpine fortress' },

  // WORLD 6 — STARLIGHT SKY-KEEP
  { index: 26, worldNum: 6, stageNum: 1, code: '6-1', name: 'Moonbeam Crossing', theme: 'starlight', subtitle: 'Starry floating bridges' },
  { index: 27, worldNum: 6, stageNum: 2, code: '6-2', name: 'Aurora Trampolines', theme: 'starlight', subtitle: 'Sky-high toadstool leaps' },
  { index: 28, worldNum: 6, stageNum: 3, code: '6-3', name: 'Comet Speedway', theme: 'starlight', subtitle: 'Non-stop sprint & shells' },
  { index: 29, worldNum: 6, stageNum: 4, code: '6-4', name: 'Nebula Ramparts', theme: 'starlight', subtitle: 'Precision sky castle' },
  { index: 30, worldNum: 6, stageNum: 5, code: '6-5', name: 'Starlight Grand Finale', theme: 'starlight', subtitle: 'Ultimate bunny gauntlet!' },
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
  | 'castle_ramparts';

const LEVEL_BLUEPRINTS: Record<number, SegmentKind[]> = {
  // World 1: Clover Meadows
  2: ['crate_arch', 'flowerpot_alley', 'bowling_strip', 'crate_arch', 'stone_pyramid'],
  3: ['toadstool_highroad', 'sky_trellis_chain', 'flowerpot_alley', 'toadstool_highroad', 'double_pot_vault'],
  4: ['bowling_strip', 'crate_arch', 'bowling_strip', 'double_pot_vault', 'stone_pyramid'],
  5: ['flowerpot_alley', 'toadstool_highroad', 'stone_pyramid', 'bowling_strip', 'castle_ramparts'],

  // World 2: Whispering Woods
  6: ['toadstool_highroad', 'crate_arch', 'moving_ferry_gap', 'bowling_strip', 'sky_trellis_chain'],
  7: ['moving_ferry_gap', 'sky_trellis_chain', 'moving_ferry_gap', 'flowerpot_alley', 'double_pot_vault'],
  8: ['mushroom_chasm_chain', 'toadstool_highroad', 'double_pot_vault', 'mushroom_chasm_chain', 'stone_pyramid'],
  9: ['crate_arch', 'double_pot_vault', 'bowling_strip', 'moving_ferry_gap', 'zoomie_sprint_run', 'stone_pyramid'],
  10: ['toadstool_highroad', 'moving_ferry_gap', 'mushroom_chasm_chain', 'bowling_strip', 'castle_ramparts'],

  // World 3: Blossom Orchard
  11: ['sky_trellis_chain', 'crate_arch', 'vertical_lift_tower', 'flowerpot_alley', 'toadstool_highroad'],
  12: ['double_pot_vault', 'flowerpot_alley', 'vertical_lift_tower', 'stone_pyramid', 'double_pot_vault'],
  13: ['vertical_lift_tower', 'moving_ferry_gap', 'sky_trellis_chain', 'vertical_lift_tower', 'stone_pyramid'],
  14: ['zoomie_sprint_run', 'bowling_strip', 'toadstool_highroad', 'zoomie_sprint_run', 'moving_ferry_gap', 'double_pot_vault'],
  15: ['vertical_lift_tower', 'sky_trellis_chain', 'double_pot_vault', 'mushroom_chasm_chain', 'castle_ramparts'],

  // World 4: Sunbeam Canyon
  16: ['mushroom_chasm_chain', 'moving_ferry_gap', 'stone_pyramid', 'toadstool_highroad', 'moving_ferry_gap'],
  17: ['moving_ferry_gap', 'vertical_lift_tower', 'moving_ferry_gap', 'sky_trellis_chain', 'moving_ferry_gap'],
  18: ['stone_pyramid', 'double_pot_vault', 'stone_pyramid', 'vertical_lift_tower', 'castle_ramparts'],
  19: ['bowling_strip', 'zoomie_sprint_run', 'bowling_strip', 'mushroom_chasm_chain', 'bowling_strip', 'stone_pyramid'],
  20: ['moving_ferry_gap', 'stone_pyramid', 'mushroom_chasm_chain', 'vertical_lift_tower', 'castle_ramparts'],

  // World 5: Pinecrest Frost
  21: ['sky_trellis_chain', 'toadstool_highroad', 'moving_ferry_gap', 'double_pot_vault', 'zoomie_sprint_run', 'stone_pyramid'],
  22: ['sky_trellis_chain', 'moving_ferry_gap', 'sky_trellis_chain', 'vertical_lift_tower', 'mushroom_chasm_chain'],
  23: ['vertical_lift_tower', 'moving_ferry_gap', 'vertical_lift_tower', 'double_pot_vault', 'vertical_lift_tower', 'stone_pyramid'],
  24: ['mushroom_chasm_chain', 'toadstool_highroad', 'mushroom_chasm_chain', 'sky_trellis_chain', 'mushroom_chasm_chain'],
  25: ['vertical_lift_tower', 'mushroom_chasm_chain', 'sky_trellis_chain', 'bowling_strip', 'castle_ramparts'],

  // World 6: Starlight Sky-Keep
  26: ['moving_ferry_gap', 'sky_trellis_chain', 'vertical_lift_tower', 'moving_ferry_gap', 'mushroom_chasm_chain', 'double_pot_vault'],
  27: ['mushroom_chasm_chain', 'toadstool_highroad', 'vertical_lift_tower', 'mushroom_chasm_chain', 'sky_trellis_chain', 'stone_pyramid'],
  28: ['zoomie_sprint_run', 'bowling_strip', 'moving_ferry_gap', 'zoomie_sprint_run', 'mushroom_chasm_chain', 'castle_ramparts'],
  29: ['castle_ramparts', 'vertical_lift_tower', 'moving_ferry_gap', 'sky_trellis_chain', 'mushroom_chasm_chain', 'castle_ramparts'],
  30: ['toadstool_highroad', 'moving_ferry_gap', 'vertical_lift_tower', 'zoomie_sprint_run', 'mushroom_chasm_chain', 'sky_trellis_chain', 'castle_ramparts'],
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

  public addGround(x: number, w: number, kind: PlatformKind = 'ground'): void {
    if (w < 32) return;
    this.platforms.push({
      id: this.uid('gnd'),
      x,
      y: GROUND_Y,
      w,
      h: 480, // Extra deep so portrait mobile never exposes bottom edge!
      kind,
    });
  }

  public addPlatform(
    x: number,
    y: number,
    w: number,
    h: number,
    kind: PlatformKind,
    oneWay = false,
    motion?: { moveAxis: 'x' | 'y'; moveAmp: number; moveSpeed: number; movePhase?: number },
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
    };
    this.platforms.push(p);
    return p;
  }

  public addToadstool(x: number, y = GROUND_Y - 32): PlatformDef {
    return this.addPlatform(x, y, 74, 32, 'toadstool', true);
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
  ): void {
    const w = kind === 'rolypoly' ? 40 : 38;
    const h = kind === 'rolypoly' ? 36 : 32;
    const baseSpeed = kind === 'rolypoly' ? 72 : 60;
    this.enemies.push({
      id: this.uid(kind),
      kind,
      x,
      y: groundY - h,
      w,
      h,
      vx: -Math.round(baseSpeed * speedMult),
      patrolMinX: Math.min(patrolMinX, x - 20),
      patrolMaxX: Math.max(patrolMaxX, x + w + 20),
      state: 'walk',
    });
  }
}

function buildCellarRoom(
  levelIndex: number,
  returnX: number,
  rng: () => number,
): RoomData {
  const b = new RoomBuilder(`l${levelIndex}_cellar`);
  const cellarW = 2500;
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
  b.addEnemy('beetle', 860, 740, 960, 0.9);

  // Chamber 2 (x: 980..1780): Distinct subterranean centerpiece per cellar variant
  if (variant === 0) {
    // Vault A: Toadstool Mushroom Cavern + Gliding Subterranean Bridge
    b.addToadstool(1020);
    b.addPlatform(1115, GROUND_Y - 210, 210, 22, 'trellis', true);
    b.addCarrotArc(1135, GROUND_Y - 255, 6, 36, 18);
    b.addBlock(1205, GROUND_Y - 315, 'wicker_crate', 'carrots');
    b.addEnemy('rolypoly', 1210, 1080, 1440, 0.9);
    b.addEnemy('beetle', 1350, 1140, 1520, 0.9);

    b.addPlatform(1425, GROUND_Y - 155, 138, 22, 'trellis', true, {
      moveAxis: 'x',
      moveAmp: 82,
      moveSpeed: 1.25,
      movePhase: levelIndex * 0.7,
    });
    b.addCarrotArc(1395, GROUND_Y - 222, 6, 40, 22);
    b.addCarrotArc(1140, GROUND_Y - 40, 9, 46, 0);
    b.addToadstool(1655);
    b.addPlatform(1720, GROUND_Y - 225, 160, 22, 'trellis', true);
    b.addBlock(1780, GROUND_Y - 325, 'wicker_crate', rng() > 0.45 ? 'zoomie' : 'radish');
  } else if (variant === 1) {
    // Vault B: Roly-Poly Shell Bowling Tunnel + Double Brick Treasure Bank
    b.addPlatform(985, GROUND_Y - 76, 62, 76, 'flower_pot');
    b.addEnemy('rolypoly', 1105, 1060, 1240, 0.85);
    for (let i = 0; i < 4; i++) {
      b.addEnemy('beetle', 1280 + i * 74, 1180, 1650, 0.85);
    }
    for (let i = 0; i < 7; i++) {
      const bx = 1140 + i * BLOCK_SIZE;
      b.addBlock(
        bx,
        GROUND_Y - 144,
        i === 1 || i === 3 || i === 5 ? 'wicker_crate' : 'cracked_dirt',
        i === 3 ? 'zoomie' : 'carrots',
      );
    }
    b.addCarrotArc(1156, GROUND_Y - 204, 8, 40, 16);
    b.addCarrotArc(1156, GROUND_Y - 262, 8, 40, 16);
    b.addPlatform(1665, GROUND_Y - 84, 62, 84, 'flower_pot');
  } else {
    // Vault C: Rising & Falling Cellar Lift Shaft + Tiered Treasure Shelves
    b.addPlatform(1015, GROUND_Y - 115, 132, 22, 'trellis', true, {
      moveAxis: 'y',
      moveAmp: 78,
      moveSpeed: 1.3,
      movePhase: 0.4,
    });
    b.addCarrotArc(1035, GROUND_Y - 225, 3, 38, 14);
    b.addPlatform(1210, GROUND_Y - 205, 220, 22, 'trellis', true);
    b.addCarrotArc(1230, GROUND_Y - 252, 6, 36, 18);
    b.addBlock(1295, GROUND_Y - 315, 'wicker_crate', 'zoomie');
    b.addEnemy('beetle', 1240, 1140, 1490, 0.9);
    b.addEnemy('rolypoly', 1390, 1180, 1560, 0.9);
    b.addPlatform(1500, GROUND_Y - 135, 132, 22, 'trellis', true, {
      moveAxis: 'y',
      moveAmp: 74,
      moveSpeed: 1.35,
      movePhase: Math.PI + 0.4,
    });
    b.addPlatform(1675, GROUND_Y - 215, 165, 22, 'trellis', true);
    b.addCarrotArc(1692, GROUND_Y - 258, 4, 38, 14);
    b.addCarrotArc(1150, GROUND_Y - 40, 8, 48, 0);
  }

  // Chamber 3 (x: 1870..2440): Deep Treasure Dais, Bonus Crate Vault & Glowing Exit Burrow
  b.addPlatform(1915, GROUND_Y - 44, 56, 44, 'stone_wall', false);
  b.addPlatform(1971, GROUND_Y - 88, 56, 88, 'stone_wall', false);
  b.addPlatform(2027, GROUND_Y - 132, 120, 132, 'stone_wall', false);
  b.addBlock(2063, GROUND_Y - 265, 'wicker_crate', rng() > 0.4 ? 'zoomie' : 'radish');
  b.addCarrotArc(1930, GROUND_Y - 180, 7, 38, 28);
  b.addCarrotArc(2175, GROUND_Y - 42, 4, 38, 0);

  b.burrowHoles.push({
    id: `l${levelIndex}_cellar_exit`,
    x: 2295,
    y: GROUND_Y - 22,
    w: 76,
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
// Stage 1-1: Clover Garden (Welcoming Mario 1-1 opening course)
// ============================================================================
export function createWorld11Stage(): StageData {
  const meta = ROOT_LOOT_LEVEL_META[0];
  const s = new RoomBuilder('l1_surf');

  // Ground segments with forgiving starter gaps
  s.addGround(0, 1320);
  s.addGround(1445, 760);
  s.addGround(2325, 1140);
  s.addGround(3595, 1245);

  // Opening carrot arc & iconic crate row
  s.addCarrotArc(285, GROUND_Y - 52, 4, 38, 24);
  s.addBlock(410, GROUND_Y - 142, 'wicker_crate', 'carrots');
  s.addBlock(536, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(584, GROUND_Y - 142, 'wicker_crate', 'radish');
  s.addBlock(632, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(680, GROUND_Y - 142, 'wicker_crate', 'carrots');
  s.addBlock(608, GROUND_Y - 275, 'wicker_crate', 'carrots');
  s.addCarrotArc(542, GROUND_Y - 196, 5, 38, 24);

  s.addEnemy('beetle', 650, 480, 860);
  s.addEnemy('beetle', 880, 740, 1020);

  // Flower pots + secret cellar burrow hole
  s.addPlatform(960, GROUND_Y - 76, 68, 76, 'flower_pot');
  s.addPlatform(1115, GROUND_Y - 112, 68, 112, 'flower_pot');
  s.addEnemy('rolypoly', 1050, 1030, 1110);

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
  s.addCarrotArc(1335, GROUND_Y - 110, 4, 32, 40);

  // Toadstool High-Road (Clover #1)
  s.addToadstool(1515);
  s.addPlatform(1615, GROUND_Y - 215, 220, 22, 'trellis', true);
  s.addCarrotArc(1635, GROUND_Y - 258, 5, 38, 16);
  s.addClover(1725, GROUND_Y - 302, 0);

  s.addEnemy('beetle', 1700, 1580, 1920);
  s.addEnemy('beetle', 1860, 1650, 2060);
  s.addBlock(1940, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(1988, GROUND_Y - 142, 'wicker_crate', 'zoomie');
  s.addBlock(2036, GROUND_Y - 142, 'cracked_dirt', 'carrots');

  // Gap #2
  s.addCarrotArc(2215, GROUND_Y - 110, 4, 32, 42);

  // Checkpoint + Roly-Poly Bowling Alley (Clover #2)
  const checkpoint = { x: 2410, y: GROUND_Y, activated: false };
  s.addPlatform(2485, GROUND_Y - 80, 68, 80, 'flower_pot');
  s.addEnemy('rolypoly', 2625, 2565, 2940);
  s.addEnemy('beetle', 2740, 2600, 3050);
  s.addEnemy('beetle', 2815, 2600, 3050);
  s.addEnemy('beetle', 2890, 2600, 3050);

  s.addBlock(2720, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(2768, GROUND_Y - 142, 'wicker_crate', 'radish');
  s.addBlock(2816, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addPlatform(2925, GROUND_Y - 196, 225, 22, 'trellis', true);
  s.addCarrotArc(2948, GROUND_Y - 238, 5, 38, 18);
  s.addClover(3035, GROUND_Y - 282, 1);

  s.addToadstool(3165);
  s.addPlatform(3260, GROUND_Y - 235, 170, 22, 'trellis', true);
  s.addCarrotArc(3282, GROUND_Y - 278, 4, 38, 12);

  // Gap #3
  s.addCarrotArc(3478, GROUND_Y - 116, 4, 34, 44);

  // Final run + Clover #3 + Staircase to Sunflower Goal
  s.addEnemy('rolypoly', 3690, 3620, 3920);
  s.addEnemy('beetle', 3825, 3650, 3950);
  const cloverCracked = s.addBlock(3760, GROUND_Y - 142, 'cracked_dirt', 'carrots');
  s.addBlock(3808, GROUND_Y - 142, 'wicker_crate', 'carrots');
  s.addToadstool(3920);
  s.addClover(3956, GROUND_Y - 295, 2, undefined);
  void cloverCracked;

  // Classic terraced flower-pot / stone stair climb to Sunflower top!
  const stairStartX = 4035;
  for (let col = 0; col < 5; col++) {
    const h = (col + 1) * 44;
    s.addPlatform(stairStartX + col * 56, GROUND_Y - h, 56, h, 'stone_wall', false);
  }

  const goalX = 4520;
  const surface: RoomData = {
    id: 'surface',
    width: 4840,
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
    parTimeSec: 95,
    surface,
    cellar: buildCellarRoom(1, 3330, createRng(101)),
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
  const rng = createRng(levelIndex * 7919 + worldNum * 131 + stageNum * 37);
  const s = new RoomBuilder(`l${levelIndex}_surf`);

  const segments = LEVEL_BLUEPRINTS[levelIndex] ?? LEVEL_BLUEPRINTS[2];
  const speedScale = 1 + (worldNum - 1) * 0.095 + (stageNum - 1) * 0.02;

  let cursorX = 0;
  let groundStart = 0;
  const closeGround = (endX: number) => {
    if (endX > groundStart + 44) {
      s.addGround(groundStart, endX - groundStart);
    }
  };
  const makeGap = (gapWidth: number) => {
    closeGround(cursorX);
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
    closeGround(cursorX);
    cursorX += chasmWidth;
    groundStart = cursorX;
  };

  // Safe Mario-style opening runway with starter power-up box!
  s.addCarrotArc(285, GROUND_Y - 52, 3, 38, 18);
  s.addBlock(385, GROUND_Y - 142, 'wicker_crate', 'radish');
  s.addBlock(433, GROUND_Y - 142, 'cracked_dirt', 'none');
  s.addBlock(481, GROUND_Y - 142, 'wicker_crate', 'carrots');
  cursorX = 565;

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

  for (let sIdx = 0; sIdx < segments.length; sIdx++) {
    const kind = segments[sIdx];
    const placeClover = targetCloverSegs.has(sIdx) && cloversPlaced < 3;

    if (sIdx === checkpointSegIdx) {
      checkpointX = cursorX + 55;
      cursorX += 115;
    }

    if (!burrowInPlaced && sIdx === 1) {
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
        if (worldNum >= 2) s.addEnemy('rolypoly', bx + 235, start + 80, start + 500, speedScale);
        if (worldNum >= 4) s.addEnemy('beetle', bx + 340, start + 140, start + 520, speedScale);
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
        s.addEnemy('rolypoly', start + 385, start + 340, start + 468, speedScale);
        s.addBlock(start + 380, GROUND_Y - 205, 'wicker_crate', rng() > 0.5 ? 'radish' : 'carrots');
        s.addPlatform(start + 478, GROUND_Y - 88, 68, 88, 'flower_pot');
        if (worldNum >= 3) s.addEnemy('beetle', start + 580, start + 552, start + 650, speedScale);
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
        // Lower route enemies & crates
        s.addEnemy('beetle', start + 220, start + 155, start + 425, speedScale);
        s.addEnemy('rolypoly', start + 355, start + 170, start + 530, speedScale);
        s.addBlock(start + 255, GROUND_Y - 122, 'wicker_crate', 'carrots');
        // Second high sky-trellis
        s.addPlatform(start + 455, GROUND_Y - 252, 180, 22, 'trellis', true);
        s.addCarrotArc(start + 478, GROUND_Y - 294, 4, 38, 14);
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
          s.addEnemy('beetle', start + 320 + i * 64, start + 220, start + 640, speedScale);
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
        const chasmW = worldNum >= 4 ? 410 : 345;
        const chasmStart = cursorX;
        makeWideChasm(chasmW);

        const platW = worldNum >= 5 ? 122 : 142;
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
        if (placeClover) {
          s.addClover(chasmStart + chasmW * 0.5, GROUND_Y - 205, cloversPlaced as 0 | 1 | 2);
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
        s.addEnemy('rolypoly', start + 295, start + 225, start + 485, speedScale);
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
        s.addEnemy('beetle', start + 225, start + 120, start + 420, speedScale);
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
        s.addEnemy('beetle', afterX + 68, afterX + 18, afterX + 180, speedScale);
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
        s.addEnemy('beetle', start + 275, start + 138, start + 345, speedScale);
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
        s.addCarrotArc(start + 140, GROUND_Y - 54, 8, 50, 0);
        s.addEnemy('beetle', start + 235, start + 160, start + 640, speedScale);
        s.addEnemy('rolypoly', start + 325, start + 180, start + 660, speedScale);
        s.addEnemy('beetle', start + 415, start + 200, start + 680, speedScale);
        s.addEnemy('beetle', start + 500, start + 220, start + 690, speedScale);
        s.addEnemy('rolypoly', start + 585, start + 240, start + 700, speedScale);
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
        makeWideChasm(305);
        s.addPlatform(cStart + 88, GROUND_Y - 112, 128, 22, 'trellis', true, {
          moveAxis: 'x',
          moveAmp: 58,
          moveSpeed: 1.65 * speedScale,
          movePhase: 0.7,
        });
        s.addCarrotArc(cStart + 65, GROUND_Y - 178, 5, 42, 26);

        s.addPlatform(cursorX + 55, GROUND_Y - 122, 60, 122, 'stone_wall', false);
        s.addEnemy('beetle', cursorX + 165, cursorX + 122, cursorX + 305, speedScale);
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
  closeGround(totalWidth);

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
