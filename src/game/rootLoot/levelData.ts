import { CarrotSliceDef, StageData } from './types';

function makeCarrotArc(
  prefix: string,
  cx: number,
  topY: number,
  width: number,
  drop: number,
  count: number,
): CarrotSliceDef[] {
  const list: CarrotSliceDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const nx = t * 2 - 1;
    list.push({
      id: `${prefix}_${i}`,
      x: cx + nx * (width * 0.5),
      y: topY + nx * nx * drop,
    });
  }
  return list;
}

function makeCarrotRow(
  prefix: string,
  startX: number,
  y: number,
  stepX: number,
  count: number,
): CarrotSliceDef[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}_${i}`,
    x: startX + i * stepX,
    y,
  }));
}

/**
 * Hand-crafted, data-driven World 1-1 ("Clover Garden").
 * Every ledge step (<= 110px) and pit width (<= 150px) sits comfortably inside
 * the bunny's jump arc (~122px vertical peak, ~210px on bouncy toadstools).
 */
export function createWorld11Stage(): StageData {
  const GROUND_Y = 500;
  const CELLAR_FLOOR_Y = 470;

  return {
    id: 'world_1_1',
    code: 'WORLD 1-1',
    name: 'Clover Garden',
    parTimeSec: 75,
    surface: {
      id: 'surface',
      width: 4540,
      height: 620,
      spawnX: 110,
      spawnY: GROUND_Y - 56,
      pitKillY: 690,
      platforms: [
        // 1. Safe Garden Welcome lawn
        { id: 'g1', x: -60, y: GROUND_Y, w: 1080, h: 190, kind: 'ground' },
        // Small gap (115px) — super inviting first hop
        // 2. High/Low Split lawn
        { id: 'g2', x: 1135, y: GROUND_Y, w: 1180, h: 190, kind: 'ground' },
        // Low garden wall along the lower road
        { id: 'wall_low1', x: 1290, y: GROUND_Y - 58, w: 190, h: 58, kind: 'stone_wall' },
        // Bouncy Toadstool launching up to Trellis High Road (Golden Clover #1!)
        { id: 'shroom1', x: 1195, y: GROUND_Y - 34, w: 88, h: 34, kind: 'toadstool', oneWay: true },
        { id: 'trellis_hi1', x: 1300, y: 270, w: 230, h: 24, kind: 'trellis', oneWay: true },
        { id: 'trellis_hi2', x: 1600, y: 225, w: 210, h: 24, kind: 'trellis', oneWay: true },

        // Gap after Burrow Hole plateau (125px)
        // 3. Checkpoint + Roly-Poly Bowling Alley straightaway
        { id: 'g3', x: 2440, y: GROUND_Y, w: 1280, h: 190, kind: 'ground' },
        // High trellis path over the Bowling Alley (Golden Clover #3!)
        { id: 'shroom2', x: 2710, y: GROUND_Y - 34, w: 88, h: 34, kind: 'toadstool', oneWay: true },
        { id: 'trellis_b1', x: 2845, y: 268, w: 220, h: 24, kind: 'trellis', oneWay: true },
        { id: 'shroom3', x: 3115, y: 246, w: 82, h: 32, kind: 'toadstool', oneWay: true },
        { id: 'trellis_b2', x: 3255, y: 195, w: 190, h: 24, kind: 'trellis', oneWay: true },

        // 4. Final Stair-Step Ascent & Sunflower Lawn
        { id: 'g4', x: 3820, y: GROUND_Y, w: 780, h: 190, kind: 'ground' },
        // Terracotta flower-pot stepping stairs leading to soaring Sunflower leap!
        { id: 'pot1', x: 3875, y: GROUND_Y - 46, w: 56, h: 46, kind: 'flower_pot' },
        { id: 'pot2', x: 3935, y: GROUND_Y - 92, w: 56, h: 92, kind: 'flower_pot' },
        { id: 'pot3', x: 3995, y: GROUND_Y - 138, w: 56, h: 138, kind: 'flower_pot' },
        { id: 'pot4', x: 4055, y: GROUND_Y - 184, w: 62, h: 184, kind: 'flower_pot' },
      ],
      blocks: [
        // Welcome Wicker Crates
        { id: 'b_w1', x: 410, y: 365, w: 50, h: 50, kind: 'wicker_crate', reward: 'carrots' },
        { id: 'b_w2', x: 540, y: 365, w: 50, h: 50, kind: 'wicker_crate', reward: 'radish' },
        { id: 'b_w3', x: 590, y: 365, w: 50, h: 50, kind: 'cracked_dirt', reward: 'none' },
        { id: 'b_w4', x: 640, y: 365, w: 50, h: 50, kind: 'wicker_crate', reward: 'carrots' },

        // Low-road crate hiding a spare Giant Crisp Radish
        { id: 'b_lo1', x: 1580, y: 365, w: 50, h: 50, kind: 'wicker_crate', reward: 'radish' },
        { id: 'b_lo2', x: 1630, y: 365, w: 50, h: 50, kind: 'cracked_dirt', reward: 'none' },

        // Bowling Alley cracked blocks & bonus Zoomie Clover crate!
        { id: 'b_al1', x: 2940, y: GROUND_Y - 50, w: 50, h: 50, kind: 'cracked_dirt', reward: 'none' },
        { id: 'b_al2', x: 2990, y: GROUND_Y - 50, w: 50, h: 50, kind: 'cracked_dirt', reward: 'none' },
        { id: 'b_al3', x: 3040, y: GROUND_Y - 50, w: 50, h: 50, kind: 'cracked_dirt', reward: 'none' },
        { id: 'b_al4', x: 3420, y: 365, w: 50, h: 50, kind: 'wicker_crate', reward: 'zoomie' },
        { id: 'b_al5', x: 3500, y: GROUND_Y - 50, w: 50, h: 50, kind: 'cracked_dirt', reward: 'none' },
        // Thumper-smashable block on the upper bonus trellis revealing bonus carrots
        { id: 'b_hi_thump', x: 3325, y: 120, w: 50, h: 50, kind: 'cracked_dirt', reward: 'carrots' },
      ],
      carrots: [
        ...makeCarrotRow('cw1', 240, 452, 40, 3),
        ...makeCarrotArc('cw_arc', 760, 360, 150, 58, 5),
        ...makeCarrotArc('c_gap1', 1078, 355, 160, 62, 5),
        ...makeCarrotArc('c_sh1', 1245, 225, 110, 45, 4),
        ...makeCarrotRow('c_hi1', 1335, 230, 44, 4),
        ...makeCarrotRow('c_lo1', 1320, 400, 42, 4),
        ...makeCarrotArc('c_bur', 2020, 395, 110, 32, 3),
        ...makeCarrotRow('c_cp', 2530, 450, 42, 4),
        ...makeCarrotRow('c_bowl', 3090, 452, 40, 6),
        ...makeCarrotArc('c_hi2', 2955, 210, 140, 38, 5),
        ...makeCarrotArc('c_gap2', 3770, 355, 130, 55, 4),
        ...makeCarrotArc('c_fin', 4185, 230, 130, 48, 5),
      ],
      clovers: [
        // Golden Clover #1 — risky high trellis route
        { id: 'clover_1', slotIndex: 0, x: 1705, y: 172 },
        // Golden Clover #3 — upper bowling alley trellis reward (slam or hop!)
        { id: 'clover_3', slotIndex: 2, x: 3350, y: 145 },
      ],
      enemies: [
        // First friendly patrolling beetle
        {
          id: 'e_b1',
          kind: 'beetle',
          x: 820,
          y: GROUND_Y - 32,
          w: 40,
          h: 32,
          patrolMinX: 690,
          patrolMaxX: 960,
          vx: -78,
          state: 'walk',
        },
        // Low-road patrol
        {
          id: 'e_b2',
          kind: 'beetle',
          x: 1750,
          y: GROUND_Y - 32,
          w: 40,
          h: 32,
          patrolMinX: 1520,
          patrolMaxX: 1920,
          vx: -85,
          state: 'walk',
        },
        // Roly-Poly ready to stomp-curl & kick down the Bowling Alley!
        {
          id: 'e_rp1',
          kind: 'roly_poly',
          x: 2660,
          y: GROUND_Y - 34,
          w: 42,
          h: 34,
          patrolMinX: 2560,
          patrolMaxX: 2820,
          vx: 62,
          state: 'walk',
        },
        // Pin-row of Grumpy Beetles waiting to get bowled!
        {
          id: 'e_b3',
          kind: 'beetle',
          x: 3140,
          y: GROUND_Y - 32,
          w: 40,
          h: 32,
          patrolMinX: 3090,
          patrolMaxX: 3360,
          vx: -72,
          state: 'walk',
        },
        {
          id: 'e_b4',
          kind: 'beetle',
          x: 3260,
          y: GROUND_Y - 32,
          w: 40,
          h: 32,
          patrolMinX: 3180,
          patrolMaxX: 3460,
          vx: -84,
          state: 'walk',
        },
        {
          id: 'e_b5',
          kind: 'beetle',
          x: 3380,
          y: GROUND_Y - 32,
          w: 40,
          h: 32,
          patrolMinX: 3280,
          patrolMaxX: 3560,
          vx: 80,
          state: 'walk',
        },
        // Second Roly-Poly near end of alley
        {
          id: 'e_rp2',
          kind: 'roly_poly',
          x: 3600,
          y: GROUND_Y - 34,
          w: 42,
          h: 34,
          patrolMinX: 3480,
          patrolMaxX: 3690,
          vx: -70,
          state: 'walk',
        },
      ],
      burrowHoles: [
        // Secret Underground Root Cellar entrance!
        {
          id: 'hole_enter_cellar',
          x: 1995,
          y: GROUND_Y - 24,
          w: 88,
          h: 24,
          targetRoom: 'cellar',
          targetX: 135,
          targetY: 130,
        },
      ],
      checkpoint: {
        x: 2495,
        y: GROUND_Y,
        activated: false,
        animProgress: 0,
      },
      goal: {
        x: 4285,
        baseY: GROUND_Y,
        height: 295,
      },
    },
    cellar: {
      id: 'cellar',
      width: 1120,
      height: 580,
      spawnX: 135,
      spawnY: 130,
      pitKillY: 690,
      platforms: [
        { id: 'c_floor', x: 0, y: CELLAR_FLOOR_Y, w: 1120, h: 160, kind: 'cellar_floor' },
        { id: 'c_wall_l', x: -40, y: 0, w: 68, h: 580, kind: 'stone_wall' },
        { id: 'c_wall_r', x: 1092, y: 0, w: 68, h: 580, kind: 'stone_wall' },
        // Cozy root shelves holding extra carrot rows and Golden Clover #2
        { id: 'c_sh1', x: 310, y: 350, w: 180, h: 22, kind: 'trellis', oneWay: true },
        { id: 'c_sh2', x: 560, y: 290, w: 190, h: 22, kind: 'trellis', oneWay: true },
        { id: 'c_shroom', x: 205, y: CELLAR_FLOOR_Y - 34, w: 84, h: 34, kind: 'toadstool', oneWay: true },
      ],
      blocks: [
        { id: 'c_b1', x: 420, y: 230, w: 50, h: 50, kind: 'wicker_crate', reward: 'zoomie' },
        { id: 'c_b2', x: 640, y: 420, w: 50, h: 50, kind: 'cracked_dirt', reward: 'carrots' },
        { id: 'c_b3', x: 690, y: 420, w: 50, h: 50, kind: 'cracked_dirt', reward: 'carrots' },
      ],
      carrots: [
        ...makeCarrotRow('cc_1', 330, 312, 38, 4),
        ...makeCarrotRow('cc_2', 580, 252, 38, 4),
        ...makeCarrotRow('cc_3', 310, 422, 42, 7),
        ...makeCarrotArc('cc_arc', 815, 290, 120, 46, 5),
      ],
      clovers: [
        // Golden Clover #2 — tucked inside the secret underground Root Cellar!
        { id: 'clover_2', slotIndex: 1, x: 655, y: 215 },
      ],
      enemies: [],
      burrowHoles: [
        // Exit tunnel returning further ahead on the surface right before the checkpoint!
        {
          id: 'hole_exit_cellar',
          x: 940,
          y: CELLAR_FLOOR_Y - 24,
          w: 88,
          h: 24,
          targetRoom: 'surface',
          targetX: 2480,
          targetY: 425,
          isExit: true,
        },
      ],
    },
  };
}
