import { isPointInRiverOrLake, RIVER_BRIDGES, RIVER_DOCKS } from './riverData';
import {
  BUILDINGS,
  CELEBRATION_CAKE_POS,
  getStreamDepth,
  HOUSE_DOORS,
  MECHANIC_DRIVEWAY_POS,
  MECHANIC_SHOP_POS,
  OUTDOOR_ACTIVITY_SPOTS,
  POND_CENTER,
  POND_RADIUS,
} from './worldData';

export interface WorldFootprint {
  id: string;
  x: number;
  z: number;
  radius: number;
  /** Optional parent door id to ignore when checking a building against its own doorway */
  ownDoorId?: string;
  /** True for decorative upgrades built directly onto an existing landmark/walkway */
  isOverlay?: boolean;
}

export interface WorldClearanceViolation {
  kind: 'bridge_entrance' | 'doorway' | 'water' | 'dock' | 'overlap';
  structureId: string;
  targetId: string;
  detail: string;
}

/**
 * Checks whether a circular footprint overlaps any river bridge deck or either
 * bridge entrance approach corridor.
 */
export function findBridgeCorridorViolations(
  fp: WorldFootprint,
  approachLen = 9.0,
  sidePad = 2.6,
): WorldClearanceViolation[] {
  const out: WorldClearanceViolation[] = [];
  for (const br of RIVER_BRIDGES) {
    const dx = fp.x - br.x;
    const dz = fp.z - br.z;
    const cos = Math.cos(br.yaw);
    const sin = Math.sin(br.yaw);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    const inCorridor =
      Math.abs(lx) <= br.span + approachLen + fp.radius &&
      Math.abs(lz) <= br.halfWidth + sidePad + fp.radius;
    if (inCorridor) {
      out.push({
        kind: 'bridge_entrance',
        structureId: fp.id,
        targetId: br.id,
        detail: `${fp.id} (${fp.x.toFixed(1)}, ${fp.z.toFixed(1)}, r=${fp.radius}) intrudes into ${br.name} corridor (lx=${lx.toFixed(1)}, lz=${lz.toFixed(1)})`,
      });
    }
  }
  return out;
}

/**
 * Audits all major outdoor world structures against river bridge entrances,
 * house doorways, water bodies, docks, and each other so moving or adding
 * buildings never accidentally blocks a bridge, door, or walkway.
 */
export function auditWorldClearance(
  extraStructures: WorldFootprint[] = [],
): WorldClearanceViolation[] {
  const structures: WorldFootprint[] = [
    { id: 'mechanic_shop', x: MECHANIC_SHOP_POS.x, z: MECHANIC_SHOP_POS.z, radius: 3.6 },
    { id: 'mechanic_driveway', x: MECHANIC_DRIVEWAY_POS.x, z: MECHANIC_DRIVEWAY_POS.z, radius: 2.2 },
    { id: 'carpenter_workshop', x: 15.5, z: 9.5, radius: 2.4 },
    { id: 'celebration_cake', x: CELEBRATION_CAKE_POS.x, z: CELEBRATION_CAKE_POS.z, radius: 2.2 },
    ...BUILDINGS.map((b, idx): WorldFootprint => {
      const r =
        b.kind === 'burrow'
          ? 4.2
          : b.kind === 'cottage' || b.kind === 'windmill'
            ? 3.4
            : b.kind === 'well' || b.kind === 'signpost' || b.kind === 'regrow_bell'
              ? 1.4
              : 2.4;
      return { id: `building:${b.kind}#${idx}`, x: b.x, z: b.z, radius: r };
    }),
    ...OUTDOOR_ACTIVITY_SPOTS.map(
      (s): WorldFootprint => ({
        id: `activity:${s.id}`,
        x: s.x,
        z: s.z,
        radius: Math.max(1.8, s.colliderRadius),
      }),
    ),
    ...extraStructures,
  ];

  const violations: WorldClearanceViolation[] = [];

  for (const fp of structures) {
    // 1. Bridge decks & both ramp approach corridors
    violations.push(...findBridgeCorridorViolations(fp));

    // 2. Water bodies (river, stream, village pond)
    if (
      isPointInRiverOrLake(fp.x, fp.z, 0.4) ||
      getStreamDepth(fp.x, fp.z) > 0.08 ||
      Math.hypot(fp.x - POND_CENTER.x, fp.z - POND_CENTER.z) < POND_RADIUS + 0.5
    ) {
      violations.push({
        kind: 'water',
        structureId: fp.id,
        targetId: 'water_body',
        detail: `${fp.id} (${fp.x.toFixed(1)}, ${fp.z.toFixed(1)}) overlaps water`,
      });
    }

    // 3. River dock aprons
    for (const dk of RIVER_DOCKS) {
      const d = Math.hypot(fp.x - dk.x, fp.z - dk.z);
      if (d < 4.5 + fp.radius) {
        violations.push({
          kind: 'dock',
          structureId: fp.id,
          targetId: dk.id,
          detail: `${fp.id} is too close (${d.toFixed(1)}m) to dock ${dk.name}`,
        });
      }
    }

    // 4. Outdoor house doorways (ignore a cottage's own front door or walkway overlays)
    if (!fp.isOverlay) {
      for (const door of HOUSE_DOORS) {
        if (Math.abs(door.outsideX) > 400 || Math.abs(door.outsideZ) > 400) continue;
        if (fp.ownDoorId === door.id) continue;
        if (fp.id.startsWith('building:burrow') && door.id === 'player_burrow') continue;
        if (fp.id.startsWith('building:cottage') || fp.id.startsWith('building:windmill')) {
          const dOwn = Math.hypot(fp.x - door.outsideX, fp.z - door.outsideZ);
          if (dOwn <= 6.2) continue;
        }
        const d = Math.hypot(fp.x - door.outsideX, fp.z - door.outsideZ);
        if (d < 4.2 + fp.radius) {
          violations.push({
            kind: 'doorway',
            structureId: fp.id,
            targetId: door.id,
            detail: `${fp.id} is too close (${d.toFixed(1)}m) to doorway ${door.name}`,
          });
        }
      }
    }
  }

  // 5. Pairwise structure overlap check (skip overlays and driveway paired with mechanic_shop)
  for (let i = 0; i < structures.length; i++) {
    for (let j = i + 1; j < structures.length; j++) {
      const a = structures[i];
      const b = structures[j];
      if (a.isOverlay || b.isOverlay) continue;
      if (
        (a.id === 'mechanic_shop' && b.id === 'mechanic_driveway') ||
        (b.id === 'mechanic_shop' && a.id === 'mechanic_driveway')
      ) {
        continue;
      }
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if (d < a.radius + b.radius + 1.5) {
        violations.push({
          kind: 'overlap',
          structureId: a.id,
          targetId: b.id,
          detail: `${a.id} and ${b.id} overlap (${d.toFixed(1)}m apart, need ${(a.radius + b.radius + 1.5).toFixed(1)}m)`,
        });
      }
    }
  }

  return violations;
}
