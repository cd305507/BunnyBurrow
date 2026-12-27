import {
  HopRunCollectibleDef,
  HopRunObstacleDef,
  HopRunObstacleKind,
  HopRunThemeId,
} from './types';

interface ObstacleSpec {
  height: number;
  halfWidth: number;
  halfDepth: number;
  jumpable: boolean;
  isMud?: boolean;
}

export const OBSTACLE_SPECS: Record<HopRunObstacleKind, ObstacleSpec> = {
  hurdle: { height: 1.05, halfWidth: 1.02, halfDepth: 0.28, jumpable: true },
  hay_bale: { height: 1.08, halfWidth: 0.95, halfDepth: 0.62, jumpable: true },
  garden_fence: { height: 1.12, halfWidth: 1.08, halfDepth: 0.26, jumpable: true },
  crate_stack: { height: 1.16, halfWidth: 0.92, halfDepth: 0.56, jumpable: true },
  carrot_cart: { height: 2.8, halfWidth: 1.08, halfDepth: 1.32, jumpable: false },
  hedge_wall: { height: 2.9, halfWidth: 1.14, halfDepth: 0.72, jumpable: false },
  trophy_banner: { height: 3.1, halfWidth: 1.12, halfDepth: 0.42, jumpable: false },
  rolling_wheel: { height: 1.32, halfWidth: 0.85, halfDepth: 0.55, jumpable: true },
  mud_patch: { height: 0.14, halfWidth: 1.1, halfDepth: 1.9, jumpable: true, isMud: true },
  // Section-themed obstacles:
  // 1. Sunny Fairground: tall striped popcorn booth (lane blocker, clear sightline to steer around)
  popcorn_stand: { height: 2.95, halfWidth: 1.08, halfDepth: 0.82, jumpable: false },
  // 2. Blossom Orchard: low rounded cider barrel with apples & blossoms (cleanly jumpable!)
  orchard_barrel: { height: 1.08, halfWidth: 1.02, halfDepth: 0.54, jumpable: true },
  // 3. Starlight Finale: low glowing golden lantern rail (cleanly jumpable in twilight!)
  lantern_hurdle: { height: 1.1, halfWidth: 1.06, halfDepth: 0.32, jumpable: true },
};

export interface SpawnedWave {
  obstacles: HopRunObstacleDef[];
  collectibles: HopRunCollectibleDef[];
  nextDist: number;
}

/**
 * Guarantees that no row of obstacles ever blocks all 3 lanes with non-jumpable obstacles.
 * If 3 non-jumpable obstacles ever cluster within 2.5m of each other across all 3 lanes,
 * converts one lane into a jumpable obstacle matching the section theme.
 */
function enforceSafeLaneInvariant(obstacles: HopRunObstacleDef[], theme: HopRunThemeId): void {
  const checked = new Set<number>();
  for (let i = 0; i < obstacles.length; i++) {
    if (checked.has(i)) continue;
    const base = obstacles[i];
    const clusterIndices: number[] = [i];
    for (let j = i + 1; j < obstacles.length; j++) {
      if (Math.abs(obstacles[j].dist - base.dist) <= 2.5) {
        clusterIndices.push(j);
        checked.add(j);
      }
    }
    const blockedLanes = new Set<number>();
    for (const idx of clusterIndices) {
      if (!obstacles[idx].jumpable) {
        blockedLanes.add(obstacles[idx].lane);
      }
    }
    if (blockedLanes.size >= 3) {
      // Convert one obstacle in this cluster to a clean jumpable themed hurdle
      const victim = obstacles[clusterIndices[clusterIndices.length - 1]];
      const replacementKind: HopRunObstacleKind =
        theme === 'orchard'
          ? 'orchard_barrel'
          : theme === 'starlight'
            ? 'lantern_hurdle'
            : 'hurdle';
      const spec = OBSTACLE_SPECS[replacementKind];
      victim.kind = replacementKind;
      victim.height = spec.height;
      victim.halfWidth = spec.halfWidth;
      victim.halfDepth = spec.halfDepth;
      victim.jumpable = spec.jumpable;
      victim.isMud = spec.isMud;
    }
  }
}

/**
 * Pattern-based fair obstacle wave generator:
 * - Guarantees at least 1 open or cleanly jumpable lane on EVERY row (never an impossible 3-lane wall).
 * - Scales reaction spacing smoothly with difficulty/speed phase.
 * - Weaves each section's signature obstacle (popcorn_stand, orchard_barrel, lantern_hurdle) naturally into runs.
 * - Places golden carrots & ribbons along satisfying jump arcs and risky slalom lanes!
 */
export class HopRunPatternSpawner {
  private nextObsId = 1;
  private nextColId = 1;
  private lastPatternIdx = -1;
  private wavesSinceThemeFeature = 0;

  public reset(): void {
    this.nextObsId = 1;
    this.nextColId = 1;
    this.lastPatternIdx = -1;
    this.wavesSinceThemeFeature = 0;
  }

  private pushObs(
    out: HopRunObstacleDef[],
    kind: HopRunObstacleKind,
    lane: 0 | 1 | 2,
    dist: number,
    extra?: Partial<HopRunObstacleDef>,
  ): void {
    const spec = OBSTACLE_SPECS[kind];
    out.push({
      id: this.nextObsId++,
      kind,
      lane,
      dist,
      height: spec.height,
      halfWidth: spec.halfWidth,
      halfDepth: spec.halfDepth,
      jumpable: spec.jumpable,
      isMud: spec.isMud,
      ...extra,
    });
  }

  private pushCol(
    out: HopRunCollectibleDef[],
    kind: 'golden_carrot' | 'ribbon',
    lane: 0 | 1 | 2,
    dist: number,
    yOffset = 0.85,
  ): void {
    out.push({
      id: this.nextColId++,
      kind,
      lane,
      dist,
      yOffset,
    });
  }

  private pushJumpArc(
    out: HopRunCollectibleDef[],
    lane: 0 | 1 | 2,
    centerDist: number,
    rewardAtPeak = true,
  ): void {
    this.pushCol(out, 'golden_carrot', lane, centerDist - 2.6, 1.45);
    this.pushCol(out, rewardAtPeak ? 'ribbon' : 'golden_carrot', lane, centerDist, 2.35);
    this.pushCol(out, 'golden_carrot', lane, centerDist + 2.6, 1.45);
  }

  private pickPattern(difficulty: number): number {
    // 10 = signature themed wave (guaranteed frequently so each section shines!)
    if (this.wavesSinceThemeFeature >= 2 || (this.wavesSinceThemeFeature >= 1 && Math.random() < 0.45)) {
      this.wavesSinceThemeFeature = 0;
      this.lastPatternIdx = 10;
      return 10;
    }
    this.wavesSinceThemeFeature += 1;

    // 0: single hurdle arc, 1: hay-bale hop line, 2: carrot cart slalom, 3: double hurdle rhythm,
    // 4: hedge gate + ribbon choice, 5: mud shortcut risk/reward, 6: trophy banner weave,
    // 7: rolling wheel lane hazard, 8: crate jump double-line, 9: championship sprint gauntlet
    const maxIdx = difficulty < 0.22 ? 4 : difficulty < 0.5 ? 7 : 9;
    let idx = Math.floor(Math.random() * (maxIdx + 1));
    if (idx === this.lastPatternIdx) {
      idx = (idx + 1) % (maxIdx + 1);
    }
    this.lastPatternIdx = idx;
    return idx;
  }

  public spawnNextWave(
    startDist: number,
    difficulty: number,
    targetDistanceM: number | null,
    theme: HopRunThemeId = 'fairground',
  ): SpawnedWave {
    const obstacles: HopRunObstacleDef[] = [];
    const collectibles: HopRunCollectibleDef[] = [];
    // Reaction spacing scales smoothly with speed so jumps always feel snappy & fair
    const step = 17.5 + difficulty * 6.5;

    // Never crowd the finish line arch
    if (targetDistanceM !== null && startDist > targetDistanceM - 24) {
      // Celebratory golden ribbon runway right before the finish line!
      for (let i = 0; i < 3; i++) {
        this.pushCol(collectibles, i === 1 ? 'ribbon' : 'golden_carrot', 1, startDist + i * 4.5, 0.95);
      }
      return { obstacles, collectibles, nextDist: targetDistanceM + 999 };
    }

    const pattern = this.pickPattern(difficulty);
    const randLane = (): 0 | 1 | 2 => (Math.floor(Math.random() * 3) as 0 | 1 | 2);

    const finalize = (nextDist: number): SpawnedWave => {
      enforceSafeLaneInvariant(obstacles, theme);
      return { obstacles, collectibles, nextDist };
    };

    switch (pattern) {
      case 10: {
        // Signature section-themed wave!
        if (theme === 'fairground') {
          // Sunny Fairground: Popcorn Stand showcase — 1 or 2 bright striped popcorn booths
          // with a wide-open lane + optional jumpable hurdle bonus lane!
          const openLane = randLane();
          const jumpLane = ((openLane + 1) % 3) as 0 | 1 | 2;
          const boothLane = ((openLane + 2) % 3) as 0 | 1 | 2;
          this.pushObs(obstacles, 'popcorn_stand', boothLane, startDist);
          if (difficulty > 0.12) {
            this.pushObs(obstacles, 'hurdle', jumpLane, startDist + 1.4);
            this.pushJumpArc(collectibles, jumpLane, startDist + 1.4, true);
          } else {
            this.pushCol(collectibles, 'ribbon', jumpLane, startDist, 0.95);
          }
          this.pushCol(collectibles, 'golden_carrot', openLane, startDist - 1.5, 0.85);
          this.pushCol(collectibles, 'golden_carrot', openLane, startDist + 2.2, 0.85);
          return finalize(startDist + step * 1.25);
        }

        if (theme === 'orchard') {
          // Blossom Orchard: Cider Barrel Hop Line — rounded apple barrels with juicy jump arcs + open lane!
          const openLane = randLane();
          const barrelA = ((openLane + 1) % 3) as 0 | 1 | 2;
          const barrelB = ((openLane + 2) % 3) as 0 | 1 | 2;
          this.pushObs(obstacles, 'orchard_barrel', barrelA, startDist);
          this.pushObs(obstacles, 'orchard_barrel', barrelB, startDist);
          this.pushJumpArc(collectibles, barrelA, startDist, true);
          this.pushCol(collectibles, 'golden_carrot', openLane, startDist + 1.2, 0.85);
          // Staggered follow-up barrel in the open lane with generous landing space
          const d2 = startDist + 12.6 + difficulty * 3.0;
          this.pushObs(obstacles, 'orchard_barrel', openLane, d2);
          this.pushJumpArc(collectibles, openLane, d2, false);
          return finalize(startDist + step * 1.95);
        }

        // Starlight Finale: Glowing Lantern Hurdle Rhythm — shimmering lantern hurdles with safe weave lane!
        const jumpLane = randLane();
        const blockLane = ((jumpLane + 1) % 3) as 0 | 1 | 2;
        const safeLane = ((jumpLane + 2) % 3) as 0 | 1 | 2;
        this.pushObs(obstacles, 'lantern_hurdle', jumpLane, startDist);
        this.pushObs(obstacles, 'trophy_banner', blockLane, startDist + 1.2);
        this.pushJumpArc(collectibles, jumpLane, startDist, true);
        this.pushCol(collectibles, 'golden_carrot', safeLane, startDist, 0.85);

        const d2 = startDist + 13.0 + difficulty * 3.0;
        this.pushObs(obstacles, 'lantern_hurdle', safeLane, d2);
        this.pushObs(obstacles, 'lantern_hurdle', jumpLane, d2);
        this.pushJumpArc(collectibles, safeLane, d2, true);
        return finalize(startDist + step * 2.05);
      }

      case 0: {
        // Single jumpable obstacle with rewarding jump arc + safe side lane
        const lane = randLane();
        const kind: HopRunObstacleKind =
          theme === 'orchard'
            ? 'orchard_barrel'
            : theme === 'starlight'
              ? 'lantern_hurdle'
              : 'hurdle';
        this.pushObs(obstacles, kind, lane, startDist);
        this.pushJumpArc(collectibles, lane, startDist, false);
        const sideLane = ((lane + 1) % 3) as 0 | 1 | 2;
        this.pushCol(collectibles, 'golden_carrot', sideLane, startDist, 0.85);
        return finalize(startDist + step * 1.15);
      }

      case 1: {
        // Hop Line (2 lanes jumpable, 1 wide open)
        const openLane = randLane();
        const lowKind: HopRunObstacleKind = theme === 'orchard' ? 'orchard_barrel' : 'hay_bale';
        ([0, 1, 2] as const).forEach((l) => {
          if (l !== openLane) {
            this.pushObs(obstacles, lowKind, l, startDist);
          }
        });
        this.pushJumpArc(collectibles, ((openLane + 1) % 3) as 0 | 1 | 2, startDist, true);
        this.pushCol(collectibles, 'golden_carrot', openLane, startDist + 1.5, 0.85);
        return finalize(startDist + step * 1.2);
      }

      case 2: {
        // Tall Cart / Booth Slalom (two tall blockers staggered, crisp steering rhythm)
        const firstSide: 0 | 2 = Math.random() < 0.5 ? 0 : 2;
        const otherSide: 0 | 2 = firstSide === 0 ? 2 : 0;
        const tallKind: HopRunObstacleKind =
          theme === 'fairground' && Math.random() < 0.55 ? 'popcorn_stand' : 'carrot_cart';
        this.pushObs(obstacles, tallKind, firstSide, startDist);
        this.pushObs(obstacles, 'carrot_cart', 1, startDist + step * 0.82);
        this.pushObs(
          obstacles,
          theme === 'starlight' ? 'lantern_hurdle' : 'garden_fence',
          otherSide,
          startDist + step * 0.82,
        );
        this.pushCol(collectibles, 'golden_carrot', otherSide, startDist, 0.85);
        this.pushCol(collectibles, 'golden_carrot', otherSide, startDist + 3.2, 0.85);
        this.pushCol(collectibles, 'ribbon', firstSide, startDist + step * 0.82, 0.9);
        return finalize(startDist + step * 2.0);
      }

      case 3: {
        // Double Hurdle Rhythm (2 consecutive jumpable fences with fair landing gap)
        const lane = randLane();
        const kind: HopRunObstacleKind =
          theme === 'starlight'
            ? 'lantern_hurdle'
            : theme === 'orchard'
              ? 'orchard_barrel'
              : Math.random() < 0.5
                ? 'hurdle'
                : 'garden_fence';
        this.pushObs(obstacles, kind, lane, startDist);
        this.pushObs(
          obstacles,
          theme === 'starlight' ? 'lantern_hurdle' : 'hurdle',
          lane,
          startDist + 12.2 + difficulty * 3.0,
        );
        this.pushObs(obstacles, 'hedge_wall', ((lane + 1) % 3) as 0 | 1 | 2, startDist + 6.0);
        this.pushJumpArc(collectibles, lane, startDist, false);
        this.pushJumpArc(collectibles, lane, startDist + 12.2 + difficulty * 3.0, true);
        return finalize(startDist + step * 2.0);
      }

      case 4: {
        // Tall Gate + High-Value Ribbon Choice (always 1 open lane)
        const openLane = randLane();
        const wallKind: HopRunObstacleKind =
          theme === 'fairground' ? 'popcorn_stand' : 'hedge_wall';
        ([0, 1, 2] as const).forEach((l) => {
          if (l !== openLane) {
            this.pushObs(obstacles, wallKind, l, startDist);
          }
        });
        for (let i = -1; i <= 1; i++) {
          this.pushCol(collectibles, i === 0 ? 'ribbon' : 'golden_carrot', openLane, startDist + i * 3.6, 0.9);
        }
        return finalize(startDist + step * 1.25);
      }

      case 5: {
        // Mud Shortcut Risk/Reward (mud patch in middle with juicy ribbon arc above it!)
        this.pushObs(obstacles, 'mud_patch', 1, startDist);
        this.pushJumpArc(collectibles, 1, startDist, true);
        const sideKind: HopRunObstacleKind =
          theme === 'orchard' ? 'orchard_barrel' : Math.random() < 0.5 ? 'crate_stack' : 'hay_bale';
        this.pushObs(obstacles, sideKind, 0, startDist + 2.0);
        this.pushCol(collectibles, 'golden_carrot', 2, startDist, 0.85);
        this.pushCol(collectibles, 'golden_carrot', 2, startDist + 3.2, 0.85);
        return finalize(startDist + step * 1.3);
      }

      case 6: {
        // Trophy Banner Weave (tall festival banner in center, side jumps flanking)
        this.pushObs(obstacles, theme === 'fairground' ? 'popcorn_stand' : 'trophy_banner', 1, startDist);
        this.pushObs(obstacles, theme === 'orchard' ? 'orchard_barrel' : 'crate_stack', 0, startDist + 2.2);
        this.pushObs(obstacles, theme === 'starlight' ? 'lantern_hurdle' : 'hurdle', 2, startDist + 2.2);
        this.pushCol(collectibles, 'ribbon', 0, startDist + 2.2, 2.25);
        this.pushCol(collectibles, 'ribbon', 2, startDist + 2.2, 2.25);
        return finalize(startDist + step * 1.35);
      }

      case 7: {
        // Rolling Hay-Wheel Hazard (moves laterally across adjacent lanes — super readable!)
        const startLane: 0 | 1 | 2 = Math.random() < 0.5 ? 0 : 2;
        this.pushObs(obstacles, 'rolling_wheel', 1, startDist, {
          moveAmp: 1.55,
          moveSpeed: 1.85 + difficulty * 0.8,
          movePhase: Math.random() * Math.PI * 2,
        });
        this.pushCol(collectibles, 'golden_carrot', startLane, startDist + 1.5, 0.85);
        this.pushCol(collectibles, 'ribbon', 1, startDist + 0.2, 2.4);
        return finalize(startDist + step * 1.35);
      }

      case 8: {
        // Crate / Barrel Jump Double-Line (jump then weave past cart)
        const dodgeLane = randLane();
        const cartLane = ((dodgeLane + 1) % 3) as 0 | 1 | 2;
        const jumpKind: HopRunObstacleKind =
          theme === 'orchard'
            ? 'orchard_barrel'
            : theme === 'starlight'
              ? 'lantern_hurdle'
              : 'crate_stack';
        this.pushObs(obstacles, jumpKind, dodgeLane, startDist);
        this.pushObs(obstacles, jumpKind, cartLane, startDist);
        this.pushObs(obstacles, 'carrot_cart', dodgeLane, startDist + step * 0.78);
        this.pushJumpArc(collectibles, dodgeLane, startDist, false);
        this.pushCol(collectibles, 'ribbon', ((dodgeLane + 2) % 3) as 0 | 1 | 2, startDist + step * 0.78, 0.9);
        return finalize(startDist + step * 1.9);
      }

      default: {
        // Championship Finale Gauntlet: sweeping hurdle -> mud dodge -> rolling wheel!
        const hopKind: HopRunObstacleKind =
          theme === 'starlight'
            ? 'lantern_hurdle'
            : theme === 'orchard'
              ? 'orchard_barrel'
              : 'hurdle';
        this.pushObs(obstacles, hopKind, 0, startDist);
        this.pushObs(obstacles, hopKind, 1, startDist);
        this.pushObs(obstacles, 'hedge_wall', 2, startDist);
        this.pushJumpArc(collectibles, 1, startDist, true);

        const d2 = startDist + step * 0.9;
        this.pushObs(obstacles, 'mud_patch', 0, d2);
        this.pushObs(obstacles, theme === 'fairground' ? 'popcorn_stand' : 'carrot_cart', 1, d2);
        this.pushCol(collectibles, 'golden_carrot', 2, d2, 0.85);
        this.pushCol(collectibles, 'ribbon', 2, d2 + 3.6, 0.9);

        const d3 = startDist + step * 1.85;
        this.pushObs(obstacles, 'rolling_wheel', 1, d3, {
          moveAmp: 1.65,
          moveSpeed: 2.15 + difficulty * 0.9,
          movePhase: Math.random() * Math.PI * 2,
        });
        this.pushCol(collectibles, 'ribbon', 1, d3, 2.45);
        return finalize(startDist + step * 3.05);
      }
    }
  }
}
