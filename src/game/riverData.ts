import {
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatTypeId,
  RegionId,
} from './types';

export const RIVER_WATER_Y = -0.55;

export interface RiverSample {
  u: number; // 0..1 around closed loop
  x: number;
  z: number;
  tx: number; // unit downstream tangent
  tz: number;
  nx: number; // unit right-hand bank normal (-tz, tx)
  nz: number;
  halfWidth: number;
  currentSpeed: number;
  inRapids: boolean;
  inTunnel: boolean;
  inLake: boolean;
  isSandbar: boolean;
}

export interface RiverQueryResult {
  dist: number;
  signedDist: number; // + right bank, - left bank
  halfWidth: number;
  u: number;
  sampleIndex: number;
  centerX: number;
  centerZ: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  waterY: number;
  bedDepth: number; // > 0 when inside water channel/lake/pond channel
  currentSpeed: number;
  inRapids: boolean;
  inTunnel: boolean;
  inLake: boolean;
  isSandbar: boolean;
  inWater: boolean;
  isDeep: boolean;
  inSideChannel: boolean;
  inSunbeamLake: boolean;
  inSunbeamCreek: boolean;
  onRiverIsland: boolean;
}

export interface RiverDockDef {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  z: number;
  waterX: number;
  waterZ: number;
  dockYaw: number;
  boatYaw: number;
  defaultBoatType: BoatTypeId;
  isBeach?: boolean;
  isHomeDock?: boolean;
}

export interface RiverBridgeDef {
  id: string;
  name: string;
  x: number;
  z: number;
  yaw: number; // direction across bridge (deck local +X spans river width)
  span: number; // half-length from center to each bank ramp end
  halfWidth: number; // walkable deck half-width
  deckHeightAboveWater: number;
  style: 'stone' | 'fallen_log' | 'timber' | 'blossom';
}

export interface RiverJumpRampDef {
  id: string;
  name: string;
  x: number;
  z: number;
  yaw: number; // downstream facing direction
  radius: number;
  launchVy: number;
  isWaterfallDrop?: boolean;
}

export interface RiverRingTrailDef {
  id: string;
  name: string;
  region: RegionId;
  xpReward: number;
  scoreReward: number;
  carrotReward: number;
  rings: Array<{ x: number; z: number; yOffset: number; yaw: number }>;
}

export interface SunkenChestDef {
  id: string;
  name: string;
  x: number;
  z: number;
  carrots: number;
  goldenCarrots: number;
  xpReward: number;
}

export interface RiverRaceCheckpointDef {
  index: number;
  u: number;
  x: number;
  z: number;
  yaw: number;
  radius: number;
}

export interface BoatSpec {
  id: BoatTypeId;
  name: string;
  tagline: string;
  maxSpeed: number;
  boostSpeed: number;
  turnRate: number;
  acceleration: number;
  rapidsStability: number; // 0..1 (higher = smoother in rapids)
  bounciness: number;
  passengerSeats: number;
  hasBoost: boolean;
  unlockCostCarrots: number;
  unlockLevel?: number;
  accentHex: string;
}

export interface BoatPaintDef {
  id: BoatPaintId;
  name: string;
  hullHex: string;
  trimHex: string;
  costCarrots: number;
  questUnlockId?: string;
}

export interface BoatFlagDef {
  id: BoatFlagId;
  name: string;
  primaryHex: string;
  accentHex: string;
  costCarrots: number;
  questUnlockId?: string;
}

export interface BoatDecorDef {
  id: BoatDecorId;
  name: string;
  description: string;
  costCarrots: number;
  questUnlockId?: string;
}

export interface RiverQuestDef {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  scoreReward: number;
  carrotReward: number;
  unlockRewardLabel?: string;
  unlockPaint?: BoatPaintId;
  unlockFlag?: BoatFlagId;
  unlockDecor?: BoatDecorId;
}

// Key scenic world anchors tied directly to the Bramble River & Pinecrest Mountain Town
export const PINECREST_LAKE_CENTER = { x: -102, z: -108 };
export const PINECREST_LAKE_RADIUS = 23.5;
export const PINECREST_TOWN_POS = { x: -134, z: -116 };

export const WATERFALL_START_POS = { x: -58, z: -146 };
export const TOAD_TACKLE_POS = { x: 20.5, z: 24.5 };
export const TOAD_TACKLE_ROT = -Math.PI * 0.68;
export const RIVER_ISLAND_POS = { x: 44, z: 80 };
export const RIVER_ISLAND_RADIUS = 5.4;

// Side channel joining Bramble River south bend to Starlight Pond (10, 42)
export const POND_CHANNEL_START = { x: 10, z: 68 };
export const POND_CHANNEL_END = { x: 10, z: 48 };
export const POND_CHANNEL_HALF_WIDTH = 4.6;

// Starlight Pond reference constants (aligned with worldData.ts for unified fishing queries)
export const STARLIGHT_POND_CENTER = { x: 10, z: 42 };
export const STARLIGHT_POND_RADIUS = 10.6;
export const STARLIGHT_POND_ISLAND_RADIUS = 3.75;

// New Scenic Lake: Sunbeam Mirror Lake in southeast Buttercup Meadows, linked via Sunbeam Creek!
export const SUNBEAM_LAKE_CENTER = { x: 128, z: 102 };
export const SUNBEAM_LAKE_RADIUS = 23.5;
export const SUNBEAM_CREEK_START = { x: 68, z: 58 };
export const SUNBEAM_CREEK_END = { x: 112, z: 90 };
export const SUNBEAM_CREEK_HALF_WIDTH = 4.6;

// Control points for the closed Bramble River Catmull-Rom spline (downstream order!)
// 0.00 Highland Waterfall -> Pinecrest Lake -> Whispering Woods -> Fallen-Log Bridge ->
// Glowing Mushroom Tunnel -> Blossom Rapids -> Orchard Bridge -> Village Waterwheel ->
// Stone Village Bridge -> Village Home Dock -> Meadow Sandbars -> Meadow Picnic ->
// River Island Basin -> Pond Channel Junction -> Starlight Ridge -> Western Canyon -> Pinecrest Lake
interface ControlNode {
  x: number;
  z: number;
  halfWidth: number;
  currentSpeed: number;
  inRapids?: boolean;
  inTunnel?: boolean;
  inLake?: boolean;
  isSandbar?: boolean;
}

const CONTROL_NODES: ControlNode[] = [
  // 0: Highland Waterfall basin in northern hills
  { x: -58, z: -146, halfWidth: 6.8, currentSpeed: 4.8, inRapids: true },
  // 1: Upper waterfall canyon sweeping south-west into Pinecrest Lake
  { x: -68, z: -118, halfWidth: 6.2, currentSpeed: 4.4 },
  // 2: Pinecrest Lake north-east bay
  { x: -100, z: -110, halfWidth: 11.5, currentSpeed: 1.6, inLake: true },
  // 3: Pinecrest Lake south exit
  { x: -100, z: -86, halfWidth: 6.5, currentSpeed: 3.4 },
  // 4: Whispering Woods upper bend
  { x: -92, z: -64, halfWidth: 5.5, currentSpeed: 4.2 },
  // 5: Under Mossy Fallen-Log Bridge (-72, -56)
  { x: -72, z: -56, halfWidth: 5.2, currentSpeed: 4.6 },
  // 6: Tunnel entrance under mossy hill
  { x: -50, z: -68, halfWidth: 4.9, currentSpeed: 5.4, inTunnel: true },
  // 7: Glowing Mushroom River Tunnel middle
  { x: -28, z: -76, halfWidth: 4.9, currentSpeed: 5.8, inTunnel: true },
  // 8: Tunnel exit into Blossom Rapids
  { x: -4, z: -76, halfWidth: 4.8, currentSpeed: 7.0, inRapids: true },
  // 9: Fast Rapids + Waterfall Drop Jump
  { x: 14, z: -68, halfWidth: 4.7, currentSpeed: 7.4, inRapids: true },
  // 10: Under Blossom Orchard Bridge (25, -46)
  { x: 25, z: -46, halfWidth: 5.4, currentSpeed: 4.6 },
  // 11: Cloverfield Village Waterwheel & Market Dock
  { x: 28.5, z: -22, halfWidth: 5.6, currentSpeed: 3.6 },
  // 12: Under Stone Village Bridge (29.5, -4)
  { x: 29.5, z: -4, halfWidth: 5.6, currentSpeed: 3.4 },
  // 13: Village Home Dock & Toad's Tackle Shop waterfront
  { x: 30.0, z: 14, halfWidth: 5.8, currentSpeed: 3.2 },
  // 14: Shallow Meadow Sandbars
  { x: 30.0, z: 34, halfWidth: 6.4, currentSpeed: 3.4, isSandbar: true },
  // 15: Under Meadow Footbridge (48, 48)
  { x: 48, z: 48, halfWidth: 5.8, currentSpeed: 3.8 },
  // 16: Meadow Picnic Dock bend (Hazel's Pie Ferry destination!)
  { x: 68, z: 54, halfWidth: 6.4, currentSpeed: 3.0, isSandbar: true },
  // 17: Wide River Island Basin (island sits at (44, 80))
  { x: 52, z: 80, halfWidth: 12.2, currentSpeed: 2.4 },
  // 18: River Island west channel
  { x: 32, z: 80, halfWidth: 11.2, currentSpeed: 2.5 },
  // 19: Starlight Pond Side Channel Junction
  { x: 10, z: 70, halfWidth: 6.2, currentSpeed: 2.8, isSandbar: true },
  // 20: Under Starlight Timber Footbridge (-24, 90)
  { x: -24, z: 90, halfWidth: 5.5, currentSpeed: 4.0 },
  // 21: Starlight Ridge Rapids
  { x: -64, z: 92, halfWidth: 5.0, currentSpeed: 6.6, inRapids: true },
  // 22: Starlight Cascade Curve
  { x: -96, z: 76, halfWidth: 5.2, currentSpeed: 6.2, inRapids: true },
  // 23: Western Pine Canyon south
  { x: -116, z: 42, halfWidth: 5.6, currentSpeed: 4.8 },
  // 24: Western Pine Canyon mid
  { x: -124, z: 0, halfWidth: 5.8, currentSpeed: 4.2, isSandbar: true },
  // 25: Under Pinecrest Inlet Bridge (-122, -48)
  { x: -122, z: -48, halfWidth: 5.5, currentSpeed: 4.4 },
  // 26: Returning into Pinecrest Lake west shore
  { x: -116, z: -90, halfWidth: 7.4, currentSpeed: 2.6, inLake: true },
  // 27: Northern Highland Loopback sweeping behind Pinecrest Lake
  { x: -102, z: -142, halfWidth: 6.2, currentSpeed: 3.8 },
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

const TOTAL_SAMPLES = 280;

export const RIVER_SPLINE_SAMPLES: RiverSample[] = (() => {
  const n = CONTROL_NODES.length;
  const raw: Array<{
    u: number;
    x: number;
    z: number;
    halfWidth: number;
    currentSpeed: number;
    inRapids: boolean;
    inTunnel: boolean;
    inLake: boolean;
    isSandbar: boolean;
  }> = [];

  for (let i = 0; i < TOTAL_SAMPLES; i++) {
    const u = i / TOTAL_SAMPLES;
    const scaled = u * n;
    const idx = Math.floor(scaled) % n;
    const t = scaled - Math.floor(scaled);
    const n0 = CONTROL_NODES[(idx - 1 + n) % n];
    const n1 = CONTROL_NODES[idx];
    const n2 = CONTROL_NODES[(idx + 1) % n];
    const n3 = CONTROL_NODES[(idx + 2) % n];

    const x = catmullRom(n0.x, n1.x, n2.x, n3.x, t);
    const z = catmullRom(n0.z, n1.z, n2.z, n3.z, t);
    const halfWidth = Math.max(4.4, catmullRom(n0.halfWidth, n1.halfWidth, n2.halfWidth, n3.halfWidth, t));
    const currentSpeed = Math.max(
      1.2,
      catmullRom(n0.currentSpeed, n1.currentSpeed, n2.currentSpeed, n3.currentSpeed, t),
    );
    const nearest = t < 0.5 ? n1 : n2;

    raw.push({
      u,
      x,
      z,
      halfWidth,
      currentSpeed,
      inRapids: Boolean(nearest.inRapids),
      inTunnel: Boolean(nearest.inTunnel),
      inLake: Boolean(nearest.inLake),
      isSandbar: Boolean(nearest.isSandbar),
    });
  }

  return raw.map((pt, i) => {
    const prev = raw[(i - 1 + TOTAL_SAMPLES) % TOTAL_SAMPLES];
    const next = raw[(i + 1) % TOTAL_SAMPLES];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const tx = dx / len;
    const tz = dz / len;
    return {
      ...pt,
      tx,
      tz,
      nx: -tz,
      nz: tx,
    };
  });
})();

export function sampleRiverPoint(u: number): RiverSample {
  const wrapped = ((u % 1) + 1) % 1;
  const f = wrapped * TOTAL_SAMPLES;
  const i0 = Math.floor(f) % TOTAL_SAMPLES;
  const i1 = (i0 + 1) % TOTAL_SAMPLES;
  const t = f - Math.floor(f);
  const a = RIVER_SPLINE_SAMPLES[i0];
  const b = RIVER_SPLINE_SAMPLES[i1];
  const tx = a.tx + (b.tx - a.tx) * t;
  const tz = a.tz + (b.tz - a.tz) * t;
  const len = Math.hypot(tx, tz) || 1;
  const utx = tx / len;
  const utz = tz / len;
  return {
    u: wrapped,
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    tx: utx,
    tz: utz,
    nx: -utz,
    nz: utx,
    halfWidth: a.halfWidth + (b.halfWidth - a.halfWidth) * t,
    currentSpeed: a.currentSpeed + (b.currentSpeed - a.currentSpeed) * t,
    inRapids: t < 0.5 ? a.inRapids : b.inRapids,
    inTunnel: t < 0.5 ? a.inTunnel : b.inTunnel,
    inLake: t < 0.5 ? a.inLake : b.inLake,
    isSandbar: t < 0.5 ? a.isSandbar : b.isSandbar,
  };
}

function distToPondChannel(x: number, z: number): { dist: number; t: number } {
  const dx = POND_CHANNEL_END.x - POND_CHANNEL_START.x;
  const dz = POND_CHANNEL_END.z - POND_CHANNEL_START.z;
  const lenSq = dx * dx + dz * dz;
  const t = Math.max(
    0,
    Math.min(1, ((x - POND_CHANNEL_START.x) * dx + (z - POND_CHANNEL_START.z) * dz) / lenSq),
  );
  const cx = POND_CHANNEL_START.x + dx * t;
  const cz = POND_CHANNEL_START.z + dz * t;
  return { dist: Math.hypot(x - cx, z - cz), t };
}

function distToSunbeamCreek(x: number, z: number): { dist: number; t: number } {
  const dx = SUNBEAM_CREEK_END.x - SUNBEAM_CREEK_START.x;
  const dz = SUNBEAM_CREEK_END.z - SUNBEAM_CREEK_START.z;
  const lenSq = dx * dx + dz * dz;
  const t = Math.max(
    0,
    Math.min(1, ((x - SUNBEAM_CREEK_START.x) * dx + (z - SUNBEAM_CREEK_START.z) * dz) / lenSq),
  );
  const cx = SUNBEAM_CREEK_START.x + dx * t;
  const cz = SUNBEAM_CREEK_START.z + dz * t;
  return { dist: Math.hypot(x - cx, z - cz), t };
}

// Fast exact nearest-point query against the Bramble River spline, Pinecrest Lake, and Pond Side Channel
export function getRiverQuery(x: number, z: number): RiverQueryResult {
  // Coarse stride 2 scan then refine +/- 3 samples (zero allocations, prevents branch skipping!)
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < TOTAL_SAMPLES; i += 2) {
    const s = RIVER_SPLINE_SAMPLES[i];
    const dx = x - s.x;
    const dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = i;
    }
  }
  const baseIdx = bestIdx;
  for (let off = -3; off <= 3; off++) {
    const idx = (baseIdx + off + TOTAL_SAMPLES) % TOTAL_SAMPLES;
    const s = RIVER_SPLINE_SAMPLES[idx];
    const dx = x - s.x;
    const dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestIdx = idx;
    }
  }

  const s = RIVER_SPLINE_SAMPLES[bestIdx];
  const relX = x - s.x;
  const relZ = z - s.z;
  const dist = Math.sqrt(bestDistSq);
  const signedDist = relX * s.nx + relZ * s.nz;

  // Check Pinecrest Lake circular basin
  const dLake = Math.hypot(x - PINECREST_LAKE_CENTER.x, z - PINECREST_LAKE_CENTER.z);
  const lakeFactor = Math.max(0, 1 - dLake / PINECREST_LAKE_RADIUS);
  const inLake = dLake < PINECREST_LAKE_RADIUS;

  // Check Pond Side Channel
  const chan = distToPondChannel(x, z);
  const inSideChannel = chan.dist < POND_CHANNEL_HALF_WIDTH;

  // Check Sunbeam Mirror Lake & connecting Sunbeam Creek
  const dSunbeam = Math.hypot(x - SUNBEAM_LAKE_CENTER.x, z - SUNBEAM_LAKE_CENTER.z);
  const inSunbeamLake = dSunbeam < SUNBEAM_LAKE_RADIUS;
  const sunbeamCreek = distToSunbeamCreek(x, z);
  const inSunbeamCreek = sunbeamCreek.dist < SUNBEAM_CREEK_HALF_WIDTH;

  // Check River Island dry grassy landmass in the wide Meadow Basin
  const dIsland = Math.hypot(x - RIVER_ISLAND_POS.x, z - RIVER_ISLAND_POS.z);
  const onRiverIsland = dIsland < RIVER_ISLAND_RADIUS;

  // Compute effective bed depth (smoothly carved beneath RIVER_WATER_Y)
  let bedDepth = 0;
  if (dist < s.halfWidth + 2.8) {
    const edgeT = Math.max(0, 1 - dist / (s.halfWidth + 2.8));
    const channelMax = s.isSandbar ? 1.15 : 1.75;
    bedDepth = Math.max(bedDepth, edgeT * edgeT * (3 - 2 * edgeT) * channelMax);
  }
  if (dLake < PINECREST_LAKE_RADIUS + 3.2) {
    const lakeT = Math.max(0, 1 - dLake / (PINECREST_LAKE_RADIUS + 3.2));
    bedDepth = Math.max(bedDepth, lakeT * lakeT * (3 - 2 * lakeT) * 2.05);
  }
  if (chan.dist < POND_CHANNEL_HALF_WIDTH + 2.2) {
    const chanT = Math.max(0, 1 - chan.dist / (POND_CHANNEL_HALF_WIDTH + 2.2));
    bedDepth = Math.max(bedDepth, chanT * chanT * (3 - 2 * chanT) * 1.45);
  }
  if (dSunbeam < SUNBEAM_LAKE_RADIUS + 3.4) {
    const sbT = Math.max(0, 1 - dSunbeam / (SUNBEAM_LAKE_RADIUS + 3.4));
    bedDepth = Math.max(bedDepth, sbT * sbT * (3 - 2 * sbT) * 2.1);
  }
  if (sunbeamCreek.dist < SUNBEAM_CREEK_HALF_WIDTH + 2.2) {
    const crT = Math.max(0, 1 - sunbeamCreek.dist / (SUNBEAM_CREEK_HALF_WIDTH + 2.2));
    bedDepth = Math.max(bedDepth, crT * crT * (3 - 2 * crT) * 1.45);
  }

  // Carve River Island up out of the water
  if (dIsland < RIVER_ISLAND_RADIUS + 2.6) {
    const islT = Math.max(0, 1 - dIsland / (RIVER_ISLAND_RADIUS + 2.6));
    const smooth = islT * islT * (3 - 2 * islT);
    bedDepth = Math.max(0, bedDepth * (1 - smooth));
  }

  const anyLake = inLake || inSunbeamLake;
  const inWater = !onRiverIsland && (dist < s.halfWidth || anyLake || inSideChannel || inSunbeamCreek);
  const isDeep = !onRiverIsland && bedDepth > 0.72;

  return {
    dist,
    signedDist,
    halfWidth: inSunbeamLake
      ? Math.max(s.halfWidth, SUNBEAM_LAKE_RADIUS - dSunbeam + 4)
      : inLake
        ? Math.max(s.halfWidth, PINECREST_LAKE_RADIUS - dLake + 4)
        : s.halfWidth,
    u: s.u,
    sampleIndex: bestIdx,
    centerX: s.x,
    centerZ: s.z,
    tx: anyLake && (lakeFactor > 0.35 || inSunbeamLake) ? s.tx * 0.25 : s.tx,
    tz: anyLake && (lakeFactor > 0.35 || inSunbeamLake) ? s.tz * 0.25 : s.tz,
    nx: s.nx,
    nz: s.nz,
    waterY: RIVER_WATER_Y,
    bedDepth,
    currentSpeed: anyLake ? 0.9 : inSideChannel || inSunbeamCreek ? 0.95 : s.currentSpeed,
    inRapids: !anyLake && !inSunbeamCreek && s.inRapids,
    inTunnel: s.inTunnel,
    inLake: anyLake,
    isSandbar: s.isSandbar,
    inWater,
    isDeep,
    inSideChannel,
    inSunbeamLake,
    inSunbeamCreek,
    onRiverIsland,
  };
}

export function getRiverDepthAt(x: number, z: number): number {
  return getRiverQuery(x, z).bedDepth;
}

export function isPointInRiverOrLake(x: number, z: number, margin = 0): boolean {
  const q = getRiverQuery(x, z);
  if (q.onRiverIsland) return false;
  if (q.dist < q.halfWidth + margin) return true;
  if (Math.hypot(x - PINECREST_LAKE_CENTER.x, z - PINECREST_LAKE_CENTER.z) < PINECREST_LAKE_RADIUS + margin) {
    return true;
  }
  if (Math.hypot(x - SUNBEAM_LAKE_CENTER.x, z - SUNBEAM_LAKE_CENTER.z) < SUNBEAM_LAKE_RADIUS + margin) {
    return true;
  }
  const chan = distToPondChannel(x, z);
  if (chan.dist < POND_CHANNEL_HALF_WIDTH + margin) return true;
  const creek = distToSunbeamCreek(x, z);
  if (creek.dist < SUNBEAM_CREEK_HALF_WIDTH + margin) return true;
  return false;
}

export type FishingWaterBody = 'sunbeam_lake' | 'pinecrest_lake' | 'pond' | 'river';

/**
 * Checks whether (x, z) lies in any fishable body of water across Bunnyburrow:
 * Sunbeam Mirror Lake, Pinecrest Mountain Lake, Starlight Pond, Sunbeam Creek,
 * Pond Channel, or anywhere along the Bramble River loop.
 */
export function getWaterBodyAt(x: number, z: number): FishingWaterBody | null {
  const dSunbeam = Math.hypot(x - SUNBEAM_LAKE_CENTER.x, z - SUNBEAM_LAKE_CENTER.z);
  if (dSunbeam < SUNBEAM_LAKE_RADIUS - 0.35) return 'sunbeam_lake';

  const dPine = Math.hypot(x - PINECREST_LAKE_CENTER.x, z - PINECREST_LAKE_CENTER.z);
  if (dPine < PINECREST_LAKE_RADIUS - 0.35) return 'pinecrest_lake';

  const dPond = Math.hypot(x - STARLIGHT_POND_CENTER.x, z - STARLIGHT_POND_CENTER.z);
  if (dPond < STARLIGHT_POND_RADIUS - 0.35 && dPond > STARLIGHT_POND_ISLAND_RADIUS + 0.3) {
    return 'pond';
  }

  const q = getRiverQuery(x, z);
  if (q.inWater) {
    if (q.inSunbeamCreek) return 'sunbeam_lake';
    if (q.inSideChannel) return 'pond';
    return 'river';
  }
  return null;
}

export function isFishingWaterAt(x: number, z: number): boolean {
  return getWaterBodyAt(x, z) !== null;
}

// Helper to align a bridge perpendicular to the nearest river spline tangent
function makeBridgeFromPoint(
  id: string,
  name: string,
  x: number,
  z: number,
  style: RiverBridgeDef['style'],
  extraSpan = 3.6,
  halfWidth = 3.15,
): RiverBridgeDef {
  const q = getRiverQuery(x, z);
  // Deck runs across normal (nx, nz), so local +X = (nx, nz) => yaw = atan2(-nz, nx)
  const yaw = Math.atan2(-q.nz, q.nx);
  return {
    id,
    name,
    x: q.centerX,
    z: q.centerZ,
    yaw,
    span: q.halfWidth + extraSpan,
    halfWidth,
    deckHeightAboveWater: 2.75,
    style,
  };
}

// 6 wide walkable & drivable bridges spanning the Bramble River (high enough for boats to zoom underneath, wide enough for cute themed cars!)
export const RIVER_BRIDGES: RiverBridgeDef[] = [
  // Classic Stone Village Bridge at z = -4
  {
    id: 'village_stone_bridge',
    name: 'Cloverfield Stone Bridge',
    x: 29.5,
    z: -4.0,
    yaw: 0,
    span: 9.2,
    halfWidth: 3.45,
    deckHeightAboveWater: 2.75,
    style: 'stone',
  },
  // Classic North Blossom Orchard Bridge at z = -46
  {
    id: 'orchard_bridge',
    name: 'Blossom Orchard Bridge',
    x: 25.0,
    z: -46.0,
    yaw: -0.18,
    span: 9.0,
    halfWidth: 3.35,
    deckHeightAboveWater: 2.75,
    style: 'blossom',
  },
  // Mossy Fallen-Log Bridge in Whispering Woods
  makeBridgeFromPoint('woods_log_bridge', 'Mossy Fallen-Log Bridge', -72, -56, 'fallen_log', 3.8, 3.15),
  // Buttercup Meadow Footbridge
  makeBridgeFromPoint('meadow_footbridge', 'Buttercup Meadow Bridge', 48, 48, 'timber', 3.6, 3.2),
  // Starlight Ridge Timber Footbridge
  makeBridgeFromPoint('ridge_footbridge', 'Starlight Ridge Bridge', -24, 90, 'timber', 3.6, 3.2),
  // Pinecrest Western Inlet Footbridge
  makeBridgeFromPoint('pinecrest_bridge', 'Pinecrest Inlet Bridge', -122, -48, 'fallen_log', 3.6, 3.1),
];

// Helper to build a dock anchored on a riverbank facing out into the channel
function makeDockAtSample(
  id: string,
  name: string,
  region: RegionId,
  xHint: number,
  zHint: number,
  side: -1 | 1, // -1 left bank, +1 right bank
  defaultBoatType: BoatTypeId,
  opts?: { isBeach?: boolean; isHomeDock?: boolean },
): RiverDockDef {
  const q = getRiverQuery(xHint, zHint);
  const bankDist = q.halfWidth + 0.6;
  const dockX = q.centerX + q.nx * side * bankDist;
  const dockZ = q.centerZ + q.nz * side * bankDist;
  // For wooden piers, park the boat cleanly BESIDE the pier in open water (never underneath the pier deck!)
  const waterDist = opts?.isBeach
    ? Math.max(0.5, q.halfWidth - 2.3)
    : Math.max(0.4, q.halfWidth - 3.1);
  const tangentOffset = opts?.isBeach ? 0 : 4.25;
  const waterX = q.centerX + q.nx * side * waterDist + q.tx * tangentOffset;
  const waterZ = q.centerZ + q.nz * side * waterDist + q.tz * tangentOffset;
  // Dock points from bank toward water center
  const toWaterX = -q.nx * side;
  const toWaterZ = -q.nz * side;
  const dockYaw = Math.atan2(toWaterX, toWaterZ);
  // Boat points downstream along tangent
  const boatYaw = Math.atan2(q.tx, q.tz);
  return {
    id,
    name,
    region,
    x: dockX,
    z: dockZ,
    waterX,
    waterZ,
    dockYaw,
    boatYaw,
    defaultBoatType,
    isBeach: opts?.isBeach,
    isHomeDock: opts?.isHomeDock,
  };
}

// 10 Boat Docks & Beaches around Bramble River & Pinecrest Lake
export const RIVER_DOCKS: RiverDockDef[] = [
  makeDockAtSample('village_home_dock', 'Cloverfield Home Dock', 'village', 30, 14, 1, 'leaf', {
    isHomeDock: true,
  }),
  makeDockAtSample('village_market_dock', 'Riverside Market Dock', 'village', 28.5, -20, 1, 'carrot_cruiser'),
  makeDockAtSample('orchard_dock', 'Apple Orchard Beach', 'orchard', 22, -56, -1, 'lilypad', {
    isBeach: true,
  }),
  makeDockAtSample('waterfall_dock', 'Highland Waterfall Dock', 'mountain', -58, -140, 1, 'walnut'),
  {
    id: 'pinecrest_dock',
    name: 'Pinecrest Lake Boardwalk',
    region: 'mountain',
    x: PINECREST_LAKE_CENTER.x - PINECREST_LAKE_RADIUS + 0.5,
    z: PINECREST_LAKE_CENTER.z - 2,
    // Moored cleanly beside the boardwalk pier (south side) in deep lake water
    waterX: PINECREST_LAKE_CENTER.x - PINECREST_LAKE_RADIUS + 3.6,
    waterZ: PINECREST_LAKE_CENTER.z + 3.0,
    dockYaw: Math.PI / 2,
    boatYaw: Math.PI * 0.25,
    defaultBoatType: 'canoe',
  },
  makeDockAtSample('woods_dock', 'Whispering Woods Landing', 'woods', -92, -68, -1, 'leaf'),
  makeDockAtSample('meadow_picnic_dock', 'Meadow Picnic Dock', 'meadows', 68, 54, -1, 'lilypad'),
  makeDockAtSample('pond_channel_dock', 'Starlight Pond Cove', 'meadows', 12, 70, 1, 'walnut', {
    isBeach: true,
  }),
  makeDockAtSample('ridge_dock', 'Starlight Ridge Beach', 'ridge', -64, 92, 1, 'carrot_speedboat', {
    isBeach: true,
  }),
  makeDockAtSample('canyon_dock', 'West Pine Landing', 'woods', -124, 2, -1, 'leaf', {
    isBeach: true,
  }),
  {
    id: 'sunbeam_lake_dock',
    name: 'Sunbeam Mirror Pier',
    region: 'meadows',
    x: SUNBEAM_LAKE_CENTER.x - SUNBEAM_LAKE_RADIUS + 0.5,
    z: SUNBEAM_LAKE_CENTER.z + 2,
    waterX: SUNBEAM_LAKE_CENTER.x - SUNBEAM_LAKE_RADIUS + 3.6,
    waterZ: SUNBEAM_LAKE_CENTER.z + 7.2,
    dockYaw: Math.PI / 2,
    boatYaw: Math.PI * 0.15,
    defaultBoatType: 'lilypad',
  },
];

/**
 * Structural sand-mound surface height for river beach landings so bunnies
 * walk cleanly ON TOP of every sandbar instead of clipping underneath!
 */
export function getBeachMoundHeight(x: number, z: number): number | null {
  let maxY: number | null = null;
  for (let i = 0; i < RIVER_DOCKS.length; i++) {
    const dk = RIVER_DOCKS[i];
    if (!dk.isBeach) continue;
    // Beach patch center matches riverWorld.ts local offset (0, 0, -0.4) rotated by dk.dockYaw
    const cx = dk.x - Math.sin(dk.dockYaw) * 0.4;
    const cz = dk.z - Math.cos(dk.dockYaw) * 0.4;
    const d = Math.hypot(x - cx, z - cz);
    if (d < 5.3) {
      const topR = 4.15;
      const edge = d <= topR ? 1 : Math.max(0, 1 - (d - topR) / (5.3 - topR));
      const smooth = edge * edge * (3 - 2 * edge);
      const y = RIVER_WATER_Y + 0.04 + smooth * 0.36;
      if (maxY === null || y > maxY) maxY = y;
    }
  }
  return maxY;
}

/**
 * Solid colliders for river structures that must block walking through sides:
 * - Whispering Woods River Tunnel side walls (keeps water open inside, blocks land side-entry!)
 * - Highland Waterfall cliff ledges
 */
export const RIVER_WORLD_COLLIDERS: Array<{ x: number; z: number; radius: number }> = (() => {
  const list: Array<{ x: number; z: number; radius: number }> = [];
  // River Tunnel outer side walls
  const tunnelSamples = RIVER_SPLINE_SAMPLES.filter((s) => s.inTunnel);
  for (let i = 0; i < tunnelSamples.length; i += 2) {
    const s = tunnelSamples[i];
    const wallDist = s.halfWidth + 2.35;
    list.push({ x: s.x + s.nx * wallDist, z: s.z + s.nz * wallDist, radius: 2.35 });
    list.push({ x: s.x - s.nx * wallDist, z: s.z - s.nz * wallDist, radius: 2.35 });
  }
  // Highland Waterfall cliff rock shoulders (matches rebuilt cliff in riverWorld.ts)
  const wfBaseX = WATERFALL_START_POS.x + 13.5;
  const wfBaseZ = WATERFALL_START_POS.z - 13.5;
  list.push({ x: wfBaseX, z: wfBaseZ, radius: 6.2 });
  list.push({ x: wfBaseX - 6.8, z: wfBaseZ - 3.6, radius: 4.4 });
  list.push({ x: wfBaseX + 6.4, z: wfBaseZ + 4.4, radius: 4.4 });
  // Pinecrest Town cabins (solid bounds around non-door walls)
  list.push({ x: PINECREST_TOWN_POS.x + 2, z: PINECREST_TOWN_POS.z + 9, radius: 3.1 });
  list.push({ x: PINECREST_TOWN_POS.x - 10, z: PINECREST_TOWN_POS.z + 6, radius: 3.0 });
  return list;
})();

export const MEADOW_PICNIC_DOCK = RIVER_DOCKS.find((d) => d.id === 'meadow_picnic_dock')!;
export const VILLAGE_HOME_DOCK = RIVER_DOCKS.find((d) => d.id === 'village_home_dock')!;
export const WATERFALL_DOCK = RIVER_DOCKS.find((d) => d.id === 'waterfall_dock')!;

export interface ScatteredBoatDef {
  id: string;
  boatType: BoatTypeId;
  x: number;
  z: number;
  yaw: number;
}

function makeShoreBoatAtSample(
  id: string,
  xHint: number,
  zHint: number,
  side: -1 | 1,
  boatType: BoatTypeId,
): ScatteredBoatDef {
  const q = getRiverQuery(xHint, zHint);
  // Park in calm shallows right next to the bank so players can walk right up and hop in!
  const shoreDist = Math.max(0.8, q.halfWidth - 1.55);
  const bx = q.centerX + q.nx * side * shoreDist;
  const bz = q.centerZ + q.nz * side * shoreDist;
  const yaw = Math.atan2(q.tx, q.tz) + side * 0.22;
  return { id, boatType, x: bx, z: bz, yaw };
}

// 5 scenic abandoned shore boats spaced cleanly around the world (in addition to the 10 dock boats)
// so players can hop in along quiet shores without cluttering the riverbanks!
export const SCATTERED_SHORE_BOATS: ScatteredBoatDef[] = [
  // East bank near Village Stone Bridge
  makeShoreBoatAtSample('shore_village_east_meadow', 29.5, -1.5, -1, 'carrot_cruiser'),
  // Blossom Orchard sunny shore
  makeShoreBoatAtSample('shore_orchard_bridge_s', 26.5, -35.0, -1, 'leaf'),
  // Buttercup Meadows south bend
  makeShoreBoatAtSample('shore_meadow_south', 28.0, 78.0, 1, 'walnut'),
  // Pinecrest Lake sandy east shore
  {
    id: 'shore_pinecrest_east',
    boatType: 'lilypad',
    x: PINECREST_LAKE_CENTER.x + PINECREST_LAKE_RADIUS - 5.4,
    z: PINECREST_LAKE_CENTER.z + 4.0,
    yaw: -Math.PI * 0.65,
  },
  // Starlight Pond north shore
  {
    id: 'shore_starlight_pond',
    boatType: 'leaf',
    x: 15.2,
    z: 35.5,
    yaw: Math.PI * 0.85,
  },
];

// River Jump Ramps (ramp rocks + waterfall drop!)
function makeJumpAt(
  id: string,
  name: string,
  xHint: number,
  zHint: number,
  launchVy: number,
  isWaterfallDrop = false,
): RiverJumpRampDef {
  const q = getRiverQuery(xHint, zHint);
  return {
    id,
    name,
    x: q.centerX,
    z: q.centerZ,
    yaw: Math.atan2(q.tx, q.tz),
    radius: 3.6,
    launchVy,
    isWaterfallDrop,
  };
}

export const RIVER_JUMP_RAMPS: RiverJumpRampDef[] = [
  makeJumpAt('waterfall_drop', 'Highland Waterfall Drop', -66, -138, 10.6, true),
  makeJumpAt('rapids_jump_north', 'Blossom Rapids Ramp', 10, -71, 9.6, true),
  makeJumpAt('ridge_jump_south', 'Starlight Cascade Ramp', -82, 84, 9.4, false),
  makeJumpAt('canyon_jump_west', 'Pine Canyon Ramp', -118, 30, 8.8, false),
];

// 3 Golden River Ring Trails (passing through every ring in a trail grants bonus reward!)
function buildRingTrail(
  id: string,
  name: string,
  region: RegionId,
  startU: number,
  endU: number,
  count: number,
  xpReward: number,
  scoreReward: number,
  carrotReward: number,
): RiverRingTrailDef {
  const rings: RiverRingTrailDef['rings'] = [];
  for (let i = 0; i < count; i++) {
    const f = count > 1 ? i / (count - 1) : 0;
    const u = startU + (endU - startU) * f;
    const pt = sampleRiverPoint(u);
    const sway = Math.sin(i * 1.45) * Math.min(1.6, pt.halfWidth * 0.25);
    rings.push({
      x: pt.x + pt.nx * sway,
      z: pt.z + pt.nz * sway,
      yOffset: 1.55,
      yaw: Math.atan2(pt.tx, pt.tz),
    });
  }
  return { id, name, region, xpReward, scoreReward, carrotReward, rings };
}

export const RIVER_RING_TRAILS: RiverRingTrailDef[] = [
  buildRingTrail('trail_tunnel', 'Glowing Mushroom Tunnel Rings', 'woods', 0.205, 0.295, 5, 110, 340, 25),
  buildRingTrail('trail_rapids', 'Blossom Rapids Slalom', 'orchard', 0.305, 0.385, 5, 120, 380, 30),
  buildRingTrail('trail_starlight', 'Starlight Cascade Rings', 'ridge', 0.72, 0.83, 6, 140, 440, 35),
];

// 6 Sunken Treasure Chests glinting in shallow sandbars & coves
function makeChestAt(
  id: string,
  name: string,
  xHint: number,
  zHint: number,
  sideOffset: number,
  carrots: number,
  goldenCarrots: number,
  xpReward: number,
): SunkenChestDef {
  const q = getRiverQuery(xHint, zHint);
  const off = sideOffset * (q.halfWidth * 0.45);
  return {
    id,
    name,
    x: q.centerX + q.nx * off,
    z: q.centerZ + q.nz * off,
    carrots,
    goldenCarrots,
    xpReward,
  };
}

export const SUNKEN_CHESTS: SunkenChestDef[] = [
  makeChestAt('chest_sandbar_meadow', 'Meadow Sandbar Chest', 30, 34, -0.6, 25, 1, 65),
  makeChestAt('chest_picnic_bend', 'Picnic Shallows Chest', 68, 54, 0.5, 30, 1, 70),
  makeChestAt('chest_pond_cove', 'Starlight Pond Channel Chest', 10, 62, 0.2, 25, 1, 65),
  {
    id: 'chest_pinecrest_lake',
    name: 'Pinecrest Sunken Strongbox',
    x: PINECREST_LAKE_CENTER.x + 11,
    z: PINECREST_LAKE_CENTER.z - 9,
    carrots: 40,
    goldenCarrots: 2,
    xpReward: 95,
  },
  makeChestAt('chest_canyon_shallows', 'West Canyon Shoal Chest', -124, 0, 0.55, 35, 1, 80),
  makeChestAt('chest_island_lagoon', 'River Island Lagoon Chest', 44, 71, 0.0, 45, 2, 100),
];

// Bramble River Race: Waterfall (u = 0.01) downstream to Village Home Dock (u = 0.475)
export const RIVER_RACE_BRONZE_SEC = 68;
export const RIVER_RACE_SILVER_SEC = 54;
export const RIVER_RACE_GOLD_SEC = 44;

export const RIVER_RACE_CHECKPOINTS: RiverRaceCheckpointDef[] = (() => {
  const count = 10;
  const startU = 0.015;
  const endU = 0.475;
  const list: RiverRaceCheckpointDef[] = [];
  for (let i = 0; i < count; i++) {
    const u = startU + ((endU - startU) * i) / (count - 1);
    const pt = sampleRiverPoint(u);
    list.push({
      index: i,
      u,
      x: pt.x,
      z: pt.z,
      yaw: Math.atan2(pt.tx, pt.tz),
      radius: Math.max(5.8, pt.halfWidth + 0.8),
    });
  }
  return list;
})();

// 5 Drivable Boats Catalog
export const BOAT_CATALOG: Record<BoatTypeId, BoatSpec> = {
  leaf: {
    id: 'leaf',
    name: 'Leaf Boat',
    tagline: 'Tiny, nimble, turns on a clover! Ready from the start.',
    maxSpeed: 12.6,
    boostSpeed: 18.0,
    turnRate: 3.75,
    acceleration: 15.5,
    rapidsStability: 0.78,
    bounciness: 0.35,
    passengerSeats: 0,
    hasBoost: true,
    unlockCostCarrots: 0,
    accentHex: '#43b859',
  },
  walnut: {
    id: 'walnut',
    name: 'Walnut Shell Tub',
    tagline: 'Bouncy, giggly spin-tub built to conquer white-water rapids!',
    maxSpeed: 14.2,
    boostSpeed: 20.2,
    turnRate: 3.9,
    acceleration: 16.8,
    rapidsStability: 0.96,
    bounciness: 0.78,
    passengerSeats: 1,
    hasBoost: true,
    unlockCostCarrots: 120,
    unlockLevel: 2,
    accentHex: '#a36535',
  },
  lilypad: {
    id: 'lilypad',
    name: 'Lily Pad Raft',
    tagline: 'Wide, steady floating raft with cozy seats for 3 baby bunnies!',
    maxSpeed: 13.6,
    boostSpeed: 19.2,
    turnRate: 3.15,
    acceleration: 14.2,
    rapidsStability: 0.92,
    bounciness: 0.25,
    passengerSeats: 3,
    hasBoost: true,
    unlockCostCarrots: 200,
    unlockLevel: 3,
    accentHex: '#35a67c',
  },
  canoe: {
    id: 'canoe',
    name: 'Wooden Canoe',
    tagline: 'Sleek, agile river cruiser with smooth carving paddles.',
    maxSpeed: 16.8,
    boostSpeed: 23.2,
    turnRate: 3.55,
    acceleration: 17.5,
    rapidsStability: 0.88,
    bounciness: 0.3,
    passengerSeats: 1,
    hasBoost: true,
    unlockCostCarrots: 300,
    unlockLevel: 4,
    accentHex: '#c47b40',
  },
  carrot_speedboat: {
    id: 'carrot_speedboat',
    name: 'Carrot Speedboat',
    tagline: 'Turbo orange carrot hull with a buzzing rear motor! Unlocks at Lv 6 or 500 Carrots.',
    maxSpeed: 20.8,
    boostSpeed: 29.2,
    turnRate: 3.75,
    acceleration: 23.5,
    rapidsStability: 0.96,
    bounciness: 0.42,
    passengerSeats: 1,
    hasBoost: true,
    unlockCostCarrots: 500,
    unlockLevel: 6,
    accentHex: '#ff7a1f',
  },
  carrot_cruiser: {
    id: 'carrot_cruiser',
    name: 'Googly Carrot Cruiser',
    tagline: 'Ridiculously funny giant carrot boat with pilot goggles, floppy ears & buttery-smooth gliding!',
    maxSpeed: 18.6,
    boostSpeed: 26.4,
    turnRate: 4.35,
    acceleration: 22.0,
    rapidsStability: 0.99,
    bounciness: 0.28,
    passengerSeats: 1,
    hasBoost: true,
    unlockCostCarrots: 0,
    accentHex: '#ff8528',
  },
};

export const BOAT_ORDER: BoatTypeId[] = [
  'leaf',
  'carrot_cruiser',
  'walnut',
  'lilypad',
  'canoe',
  'carrot_speedboat',
];

export const BOAT_PAINTS: Record<BoatPaintId, BoatPaintDef> = {
  natural: {
    id: 'natural',
    name: 'Woodland Natural',
    hullHex: '#c47b40',
    trimHex: '#f5e2c0',
    costCarrots: 0,
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset Coral',
    hullHex: '#f26a50',
    trimHex: '#ffd89b',
    costCarrots: 45,
    questUnlockId: 'river_first_ride',
  },
  ocean: {
    id: 'ocean',
    name: 'Pinecrest Teal',
    hullHex: '#2596a8',
    trimHex: '#c7f3fa',
    costCarrots: 60,
    questUnlockId: 'river_rapids_clean',
  },
  berry: {
    id: 'berry',
    name: 'Wild Berry',
    hullHex: '#d4457c',
    trimHex: '#ffd4e6',
    costCarrots: 65,
  },
  mint: {
    id: 'mint',
    name: 'Clover Mint',
    hullHex: '#42b883',
    trimHex: '#e3ffe8',
    costCarrots: 65,
  },
  lavender: {
    id: 'lavender',
    name: 'Starlight Lavender',
    hullHex: '#8b6bc4',
    trimHex: '#eee6ff',
    costCarrots: 75,
  },
  coral: {
    id: 'coral',
    name: 'Peach Blossom',
    hullHex: '#fb7185',
    trimHex: '#fff1f2',
    costCarrots: 75,
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight Mariner',
    hullHex: '#273854',
    trimHex: '#fde047',
    costCarrots: 110,
  },
  gold: {
    id: 'gold',
    name: 'Golden Regatta',
    hullHex: '#eab308',
    trimHex: '#fff7cc',
    costCarrots: 140,
    questUnlockId: 'river_race_gold',
  },
};

export const BOAT_FLAGS: Record<BoatFlagId, BoatFlagDef> = {
  none: { id: 'none', name: 'No Flag', primaryHex: '#cbd5e1', accentHex: '#94a3b8', costCarrots: 0 },
  carrot: {
    id: 'carrot',
    name: 'Carrot Pennant',
    primaryHex: '#ff8224',
    accentHex: '#56c951',
    costCarrots: 35,
    questUnlockId: 'river_first_ride',
  },
  clover: {
    id: 'clover',
    name: 'Clover Banner',
    primaryHex: '#2ea853',
    accentHex: '#d4ffd9',
    costCarrots: 45,
  },
  acorn: {
    id: 'acorn',
    name: 'Woodland Acorn',
    primaryHex: '#92400e',
    accentHex: '#fef3c7',
    costCarrots: 55,
  },
  rainbow: {
    id: 'rainbow',
    name: 'Sunbeam Prism',
    primaryHex: '#ec4899',
    accentHex: '#fde047',
    costCarrots: 70,
  },
  bunny_pirate: {
    id: 'bunny_pirate',
    name: 'Bunny Corsair',
    primaryHex: '#272c38',
    accentHex: '#ffffff',
    costCarrots: 85,
    questUnlockId: 'river_waterfall_air',
  },
  starlight: {
    id: 'starlight',
    name: 'Starlight Pennant',
    primaryHex: '#6366f1',
    accentHex: '#fde047',
    costCarrots: 85,
    questUnlockId: 'river_all_rings',
  },
  checkered: {
    id: 'checkered',
    name: 'Champion Checkered',
    primaryHex: '#18181b',
    accentHex: '#f8fafc',
    costCarrots: 120,
    questUnlockId: 'river_race_gold',
  },
};

export const BOAT_DECORS: Record<BoatDecorId, BoatDecorDef> = {
  none: {
    id: 'none',
    name: 'No Decoration',
    description: 'Clean, streamlined hull.',
    costCarrots: 0,
  },
  garland: {
    id: 'garland',
    name: 'Flower Garland',
    description: 'Festive pink & buttercup petals draped along the bow.',
    costCarrots: 60,
    questUnlockId: 'river_hazel_pies',
  },
  lantern: {
    id: 'lantern',
    name: 'Brass Bow Lantern',
    description: 'Warm glowing river lantern that lights up the mushroom tunnel!',
    costCarrots: 75,
    questUnlockId: 'river_all_rings',
  },
  umbrella: {
    id: 'umbrella',
    name: 'Tiny Sun Umbrella',
    description: 'Cute striped parasol shading your bunny on sunny cruises.',
    costCarrots: 90,
    questUnlockId: 'river_waterfall_air',
  },
  pinwheel: {
    id: 'pinwheel',
    name: 'Breezy Bow Pinwheel',
    description: 'Colorful spinning pinwheel that whirls faster as you cruise!',
    costCarrots: 70,
  },
  bubbles: {
    id: 'bubbles',
    name: 'Bubble Trail Ring',
    description: 'Iridescent stern ring trailing shimmering soap bubbles across the water!',
    costCarrots: 95,
  },
};

// All 6 River Quests
export const RIVER_QUESTS: RiverQuestDef[] = [
  {
    id: 'river_first_ride',
    title: 'Take your first boat ride',
    description: 'Walk up to any boat along Bramble River and hop aboard.',
    xpReward: 65,
    scoreReward: 200,
    carrotReward: 20,
    unlockRewardLabel: 'Unlocks Sunset Coral Paint & Carrot Pennant',
    unlockPaint: 'sunset',
    unlockFlag: 'carrot',
  },
  {
    id: 'river_rapids_clean',
    title: 'Ride the rapids without bumping the bank',
    description: 'Clear a full rapids stretch smoothly without bumping either riverbank.',
    xpReward: 110,
    scoreReward: 340,
    carrotReward: 35,
    unlockRewardLabel: 'Unlocks Pinecrest Teal Paint',
    unlockPaint: 'ocean',
  },
  {
    id: 'river_all_rings',
    title: 'Collect all the golden river rings',
    description: 'Steer through every golden ring across all 3 river ring trails.',
    xpReward: 160,
    scoreReward: 500,
    carrotReward: 50,
    unlockRewardLabel: 'Unlocks Brass Bow Lantern & Starlight Flag',
    unlockFlag: 'starlight',
    unlockDecor: 'lantern',
  },
  {
    id: 'river_waterfall_air',
    title: 'Get Big Air off the waterfall',
    description: 'Launch your boat off the Highland Waterfall or Rapids Drop!',
    xpReward: 120,
    scoreReward: 360,
    carrotReward: 35,
    unlockRewardLabel: 'Unlocks Tiny Sun Umbrella & Bunny Corsair Flag',
    unlockFlag: 'bunny_pirate',
    unlockDecor: 'umbrella',
  },
  {
    id: 'river_hazel_pies',
    title: "Deliver Hazel's pies downstream",
    description: 'Start Hazel’s Pie Ferry at Village Dock and reach Meadow Picnic Dock before they cool!',
    xpReward: 135,
    scoreReward: 420,
    carrotReward: 40,
    unlockRewardLabel: 'Unlocks Flower Garland Decoration',
    unlockDecor: 'garland',
  },
  {
    id: 'river_race_gold',
    title: 'Win gold in the River Race',
    description: `Finish the Highland Waterfall to Village Dock race in under ${RIVER_RACE_GOLD_SEC}s!`,
    xpReward: 220,
    scoreReward: 750,
    carrotReward: 80,
    unlockRewardLabel: 'Unlocks Captain Hat, Golden Regatta Paint & Checkered Flag',
    unlockPaint: 'gold',
    unlockFlag: 'checkered',
  },
];
