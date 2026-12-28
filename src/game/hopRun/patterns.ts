import {
  HopRunCollectibleDef,
  HopRunObstacleDef,
  HopRunObstacleKind,
} from './types';

interface ObstacleSpec {
  height: number;
  halfWidth: number;
  halfDepth: number;
  jumpable: boolean;
  isMud?: boolean;
  isSpring?: boolean;
  isBoost?: boolean;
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
  spring_pad: { height: 0.48, halfWidth: 1.05, halfDepth: 0.9, jumpable: false, isSpring: true },
  boost_pad: { height: 0.16, halfWidth: 1.05, halfDepth: 1.75, jumpable: false, isBoost: true },
};

export interface SpawnedWave {
  obstacles: HopRunObstacleDef[];
  collectibles: HopRunCollectibleDef[];
  nextDist: number;
}

/**
 * Pattern-based fair obstacle wave generator:
 * - Guarantees at least 1 open or cleanly jumpable lane on EVERY row (never an impossible 3-lane wall).
 * - Scales reaction spacing smoothly with difficulty/speed phase.
 * - Places golden carrots & ribbons along satisfying jump arcs and risky slalom lanes!
 */
export class HopRunPatternSpawner {
  private nextObsId = 1;
  private nextColId = 1;
  private lastPatternIdx = -1;

  public reset(): void {
    this.nextObsId = 1;
    this.nextColId = 1;
    this.lastPatternIdx = -1;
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
      isSpring: spec.isSpring,
      isBoost: spec.isBoost,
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
    // 0..12 varied exciting waves including Spring Vaults & Turbo Dash lanes right from the start!
    const maxIdx = difficulty < 0.16 ? 11 : 12;
    const pool =
      difficulty < 0.18
        ? [0, 1, 2, 4, 10, 11]
        : difficulty < 0.48
          ? [0, 1, 2, 3, 4, 5, 6, 7, 10, 11, 12]
          : [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12];
    let idx = pool[Math.floor(Math.random() * pool.length)];
    if (idx === this.lastPatternIdx) {
      idx = pool[(pool.indexOf(idx) + 1) % pool.length];
    }
    this.lastPatternIdx = idx;
    void maxIdx;
    return idx;
  }

  public spawnNextWave(startDist: number, difficulty: number, targetDistanceM: number | null): SpawnedWave {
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

    switch (pattern) {
      case 0: {
        // Single Wooden Hurdle with rewarding jump arc + safe side lane
        const lane = randLane();
        this.pushObs(obstacles, 'hurdle', lane, startDist);
        this.pushJumpArc(collectibles, lane, startDist, false);
        const sideLane = ((lane + 1) % 3) as 0 | 1 | 2;
        this.pushCol(collectibles, 'golden_carrot', sideLane, startDist, 0.85);
        return { obstacles, collectibles, nextDist: startDist + step * 1.15 };
      }

      case 1: {
        // Hay Bale Hop Line (2 lanes blocked by low hay bales, 1 wide open)
        const openLane = randLane();
        ([0, 1, 2] as const).forEach((l) => {
          if (l !== openLane) {
            this.pushObs(obstacles, 'hay_bale', l, startDist);
          }
        });
        this.pushJumpArc(collectibles, ((openLane + 1) % 3) as 0 | 1 | 2, startDist, true);
        this.pushCol(collectibles, 'golden_carrot', openLane, startDist + 1.5, 0.85);
        return { obstacles, collectibles, nextDist: startDist + step * 1.2 };
      }

      case 2: {
        // Carrot Cart Slalom (two tall carts staggered, crisp steering rhythm)
        const firstSide: 0 | 2 = Math.random() < 0.5 ? 0 : 2;
        const otherSide: 0 | 2 = firstSide === 0 ? 2 : 0;
        this.pushObs(obstacles, 'carrot_cart', firstSide, startDist);
        this.pushObs(obstacles, 'carrot_cart', 1, startDist + step * 0.82);
        this.pushObs(obstacles, 'garden_fence', otherSide, startDist + step * 0.82);
        this.pushCol(collectibles, 'golden_carrot', otherSide, startDist, 0.85);
        this.pushCol(collectibles, 'golden_carrot', otherSide, startDist + 3.2, 0.85);
        this.pushCol(collectibles, 'ribbon', firstSide, startDist + step * 0.82, 0.9);
        return { obstacles, collectibles, nextDist: startDist + step * 2.0 };
      }

      case 3: {
        // Double Hurdle Rhythm (2 consecutive jumpable fences with fair landing gap)
        const lane = randLane();
        const kind: HopRunObstacleKind = Math.random() < 0.5 ? 'hurdle' : 'garden_fence';
        this.pushObs(obstacles, kind, lane, startDist);
        this.pushObs(obstacles, 'hurdle', lane, startDist + 12.2 + difficulty * 3.0);
        this.pushObs(obstacles, 'hedge_wall', ((lane + 1) % 3) as 0 | 1 | 2, startDist + 6.0);
        this.pushJumpArc(collectibles, lane, startDist, false);
        this.pushJumpArc(collectibles, lane, startDist + 12.2 + difficulty * 3.0, true);
        return { obstacles, collectibles, nextDist: startDist + step * 2.0 };
      }

      case 4: {
        // Tall Hedge Gate + High-Value Ribbon Choice
        const openLane = randLane();
        ([0, 1, 2] as const).forEach((l) => {
          if (l !== openLane) {
            this.pushObs(obstacles, 'hedge_wall', l, startDist);
          }
        });
        for (let i = -1; i <= 1; i++) {
          this.pushCol(collectibles, i === 0 ? 'ribbon' : 'golden_carrot', openLane, startDist + i * 3.6, 0.9);
        }
        return { obstacles, collectibles, nextDist: startDist + step * 1.25 };
      }

      case 5: {
        // Mud Shortcut Risk/Reward (mud patch in middle with juicy ribbon arc above it!)
        this.pushObs(obstacles, 'mud_patch', 1, startDist);
        this.pushJumpArc(collectibles, 1, startDist, true);
        this.pushObs(obstacles, Math.random() < 0.5 ? 'crate_stack' : 'hay_bale', 0, startDist + 2.0);
        this.pushCol(collectibles, 'golden_carrot', 2, startDist, 0.85);
        this.pushCol(collectibles, 'golden_carrot', 2, startDist + 3.2, 0.85);
        return { obstacles, collectibles, nextDist: startDist + step * 1.3 };
      }

      case 6: {
        // Trophy Banner Weave (tall festival banner in center, side jumps flanking)
        this.pushObs(obstacles, 'trophy_banner', 1, startDist);
        this.pushObs(obstacles, 'crate_stack', 0, startDist + 2.2);
        this.pushObs(obstacles, 'hurdle', 2, startDist + 2.2);
        this.pushCol(collectibles, 'ribbon', 0, startDist + 2.2, 2.25);
        this.pushCol(collectibles, 'ribbon', 2, startDist + 2.2, 2.25);
        return { obstacles, collectibles, nextDist: startDist + step * 1.35 };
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
        return { obstacles, collectibles, nextDist: startDist + step * 1.35 };
      }

      case 8: {
        // Crate Jump Double-Line (jump crates then weave past cart)
        const dodgeLane = randLane();
        const cartLane = ((dodgeLane + 1) % 3) as 0 | 1 | 2;
        this.pushObs(obstacles, 'crate_stack', dodgeLane, startDist);
        this.pushObs(obstacles, 'crate_stack', cartLane, startDist);
        this.pushObs(obstacles, 'carrot_cart', dodgeLane, startDist + step * 0.78);
        this.pushJumpArc(collectibles, dodgeLane, startDist, false);
        this.pushCol(collectibles, 'ribbon', ((dodgeLane + 2) % 3) as 0 | 1 | 2, startDist + step * 0.78, 0.9);
        return { obstacles, collectibles, nextDist: startDist + step * 1.9 };
      }

      case 10: {
        // Spring Mushroom Sky-Vault! Bounce OVER a tall carrot cart & collect a high golden arc!
        const lane = randLane();
        const sideLane = ((lane + 1) % 3) as 0 | 1 | 2;
        const estSpeed = 16.2 + difficulty * 10.5;
        const cartOffset = 6.8 + difficulty * 3.8;
        this.pushObs(obstacles, 'spring_pad', lane, startDist);
        this.pushObs(obstacles, 'carrot_cart', lane, startDist + cartOffset);
        this.pushObs(obstacles, 'hedge_wall', sideLane, startDist + cartOffset);
        // Align aerial rewards to the exact spring parabola: y(t) = 0.82 + 15.38*t - 16.75*t^2
        const arcTimes = [0.24, 0.4, 0.56, 0.72];
        arcTimes.forEach((t, i) => {
          const arcY = 0.82 + 15.38 * t - 16.75 * t * t;
          this.pushCol(
            collectibles,
            i === 2 ? 'ribbon' : 'golden_carrot',
            lane,
            startDist - 0.9 + estSpeed * t,
            arcY + 0.55,
          );
        });
        // Guarantee a clean, open landing runway well past the vault touchdown (even while boosted)
        return { obstacles, collectibles, nextDist: startDist + 30 + difficulty * 14 };
      }

      case 11: {
        // Turbo Boost Dash Lane! High-speed glowing chevron strip straight into a ribbon line!
        const boostLane = randLane();
        const wallLane = ((boostLane + 1) % 3) as 0 | 1 | 2;
        this.pushObs(obstacles, 'boost_pad', boostLane, startDist);
        this.pushObs(obstacles, 'hay_bale', wallLane, startDist + 4.5);
        this.pushObs(obstacles, 'mud_patch', ((boostLane + 2) % 3) as 0 | 1 | 2, startDist + 4.5);
        for (let i = 0; i < 3; i++) {
          this.pushCol(
            collectibles,
            i === 2 ? 'ribbon' : 'golden_carrot',
            boostLane,
            startDist + 3.2 + i * 3.4,
            0.95,
          );
        }
        return { obstacles, collectibles, nextDist: startDist + step * 1.55 };
      }

      case 12: {
        // Spring + Boost Double-Thrill Gauntlet!
        const sLane: 0 | 2 = Math.random() < 0.5 ? 0 : 2;
        const bLane: 0 | 2 = sLane === 0 ? 2 : 0;
        const estSpeed = 16.2 + difficulty * 10.5;
        const midOffset = 6.8 + difficulty * 3.8;
        this.pushObs(obstacles, 'spring_pad', sLane, startDist);
        this.pushObs(obstacles, 'boost_pad', bLane, startDist);
        this.pushObs(obstacles, 'trophy_banner', 1, startDist + midOffset);
        this.pushObs(obstacles, 'crate_stack', sLane, startDist + midOffset);
        const vaultTimes = [0.3, 0.48, 0.66];
        vaultTimes.forEach((t, i) => {
          const arcY = 0.82 + 15.38 * t - 16.75 * t * t;
          this.pushCol(
            collectibles,
            i === 1 ? 'ribbon' : 'golden_carrot',
            sLane,
            startDist - 0.9 + estSpeed * t,
            arcY + 0.55,
          );
        });
        this.pushCol(collectibles, 'golden_carrot', bLane, startDist + 4.0, 0.9);
        this.pushCol(collectibles, 'golden_carrot', bLane, startDist + 7.2, 0.9);
        // Place the rolling wheel cleanly past the mushroom jump landing zone
        const wheelDist = startDist + 30 + difficulty * 14;
        this.pushObs(obstacles, 'rolling_wheel', 1, wheelDist, {
          moveAmp: 1.75,
          moveSpeed: 2.1 + difficulty * 0.8,
          movePhase: Math.random() * Math.PI * 2,
        });
        this.pushCol(collectibles, 'ribbon', 1, wheelDist, 2.35);
        return { obstacles, collectibles, nextDist: wheelDist + step * 1.15 };
      }

      default: {
        // Championship Finale Gauntlet: sweeping hurdle -> mud dodge -> rolling wheel -> trophy arch!
        this.pushObs(obstacles, 'hurdle', 0, startDist);
        this.pushObs(obstacles, 'hurdle', 1, startDist);
        this.pushObs(obstacles, 'hedge_wall', 2, startDist);
        this.pushJumpArc(collectibles, 1, startDist, true);

        const d2 = startDist + step * 0.9;
        this.pushObs(obstacles, 'mud_patch', 0, d2);
        this.pushObs(obstacles, 'carrot_cart', 1, d2);
        this.pushCol(collectibles, 'golden_carrot', 2, d2, 0.85);
        this.pushCol(collectibles, 'ribbon', 2, d2 + 3.6, 0.9);

        const d3 = startDist + step * 1.85;
        this.pushObs(obstacles, 'rolling_wheel', 1, d3, {
          moveAmp: 1.65,
          moveSpeed: 2.15 + difficulty * 0.9,
          movePhase: Math.random() * Math.PI * 2,
        });
        this.pushCol(collectibles, 'ribbon', 1, d3, 2.45);
        return { obstacles, collectibles, nextDist: startDist + step * 3.05 };
      }
    }
  }
}
