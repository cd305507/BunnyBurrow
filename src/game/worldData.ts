import {
  BabyBunnyDef,
  CollectibleDef,
  CountrysideQuestDef,
  LandmarkDef,
  NpcDef,
  QuestCost,
  RegionId,
  TrialCourseDef,
} from './types';
import {
  getBeachMoundHeight,
  getRiverDepthAt,
  getRiverQuery,
  isPointInRiverOrLake,
  PINECREST_LAKE_CENTER,
  PINECREST_LAKE_RADIUS,
  PINECREST_TOWN_POS,
  RIVER_BRIDGES,
  RIVER_DOCKS,
  RIVER_ISLAND_POS,
  RIVER_ISLAND_RADIUS,
  RIVER_WATER_Y,
  RIVER_WORLD_COLLIDERS,
  SUNBEAM_LAKE_CENTER,
  SUNBEAM_LAKE_RADIUS,
  TOAD_TACKLE_POS,
  WATERFALL_START_POS,
} from './riverData';
import { getMushroomCourseWalkableHeight } from './mushroomCourse';
import {
  GRAND_LODGE_ID,
  GRAND_LODGE_INTERIOR_CENTER,
  GRAND_LODGE_INTERIOR_HEIGHT,
  GRAND_LODGE_OUTSIDE_DOOR,
  GRAND_LODGE_POS,
  GRAND_LODGE_ROTATION,
} from './grandLodge';
import {
  GRAND_LODGE_BATHHOUSE_ID,
  GRAND_LODGE_CELLAR_ID,
  GRAND_LODGE_COSTUME_ATTIC_ID,
  GRAND_LODGE_GUESTS_ID,
  GRAND_LODGE_KITCHEN_ID,
  GRAND_LODGE_LIBRARY_ID,
  GRAND_LODGE_OBSERVATORY_ID,
  GRAND_LODGE_TOY_WORKSHOP_ID,
  GRAND_LODGE_WING_ROOMS,
} from './grandLodgeRooms';

export const WORLD_PLAYABLE_RADIUS = 236;
export const WORLD_MESH_SIZE = 576;

export interface StaticCollider {
  x: number;
  z: number;
  radius: number;
  jumpable?: boolean;
}

export interface BuildingPlacement {
  id: string;
  kind:
    | 'burrow'
    | 'cottage'
    | 'stall'
    | 'well'
    | 'signpost'
    | 'windmill'
    | 'order_board'
    | 'regrow_bell'
    | 'brigade_post'
    | 'hop_run_booth'
    | 'hare_vester_booth'
    | 'root_loot_arch'
    | 'burrow_bedtime_table';
  x: number;
  z: number;
  rotation: number;
  scale?: number;
  roofColor?: string;
  label?: string;
}

export interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  kind: 'oak' | 'pine' | 'blossom';
  tint: number;
}

export interface RockPlacement {
  x: number;
  z: number;
  scale: number;
  rotY: number;
}

export interface MushroomPlacement {
  id: string;
  x: number;
  z: number;
  scale: number;
  color: 'red' | 'amber' | 'cream';
}

export interface ShrubPlacement {
  x: number;
  z: number;
  scale: number;
  hasBerries: boolean;
  tint: number;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth stream centerline X (kept aligned with Bramble River waterfront through Cloverfield)
export function getStreamCenterX(z: number): number {
  const q = getRiverQuery(28, z);
  return q.centerX;
}

// Main Stone Village Bridge at z = -4 and Northern Blossom Orchard Bridge at z = -46
export const BRIDGE_Z = -4;
export const BRIDGE_X = 29.5;

export const NORTH_BRIDGE_Z = -46;
export const NORTH_BRIDGE_X = 25.0;

// Standalone North-Central Cloverfield location for Wrench & Whiskers Garage
// Faces west-southwest onto the North Village Road, ~39m away from the West Arcade Row
// and well clear of the Blossom Orchard Bridge entrance and approach corridor.
export const MECHANIC_SHOP_POS = { x: 1.5, z: -40.5 };
export const MECHANIC_SHOP_ROT = Math.atan2(-36, 8);
export const MECHANIC_DRIVEWAY_POS = {
  x: Number((MECHANIC_SHOP_POS.x + Math.sin(MECHANIC_SHOP_ROT) * 5.2).toFixed(2)),
  z: Number((MECHANIC_SHOP_POS.z + Math.cos(MECHANIC_SHOP_ROT) * 5.2).toFixed(2)),
  yaw: Number((MECHANIC_SHOP_ROT + 0.14).toFixed(2)),
};

function distToSegment(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.0001) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

// Signed distance factor to main dirt paths (returns 1 on center of path, 0 away)
export function getPathFactor(x: number, z: number): number {
  const dVillage = Math.hypot(x - 0, z - -7);
  const pathToSquare =
    Math.abs(x) < 3.8 && z >= -36 && z <= 30 ? Math.max(0, 1 - Math.abs(x) / 3.8) : 0;

  const meadowSplineZ = -5 + Math.sin(x * 0.08) * 3.2;
  const distToEastWestPath =
    x >= -44 && x <= 84 ? Math.abs(z - meadowSplineZ) : 999;
  const pathEastWest = Math.max(0, 1 - distToEastWestPath / 3.2);

  // Wide organized village avenues to Downtown Arcade Row, Workshop (15.5, 9.5), Hazel's Bakery (4, -48), and Oliver's Den (-46, -38)
  const dArcadeSpur = distToSegment(x, z, -12, -5, -26.5, -3.25);
  const dArcadeRow1 = distToSegment(x, z, -34.0, -24.0, -36.5, -10.5);
  const dArcadeRow2 = distToSegment(x, z, -36.5, -10.5, -35.5, 3.5);
  const dArcadeRow3 = distToSegment(x, z, -35.5, 3.5, -32.0, 17.5);
  const dArcadeRow4 = distToSegment(x, z, -32.0, 17.5, -33.2, 28.8);
  const pathBrigade = Math.max(
    0,
    1 - Math.min(dArcadeSpur, dArcadeRow1, dArcadeRow2, dArcadeRow3, dArcadeRow4) / 3.1,
  );
  const dWorkshopSpur = distToSegment(x, z, 2, 1, 15.5, 9.5);
  const pathWorkshop = Math.max(0, 1 - dWorkshopSpur / 2.6);
  const dBakerySpur = distToSegment(x, z, 0, -16, -8, -52);
  const pathBakery = Math.max(0, 1 - dBakerySpur / 2.6);
  const dGarageSpur = distToSegment(x, z, -5.2, -39.1, MECHANIC_SHOP_POS.x, MECHANIC_SHOP_POS.z);
  const pathGarage = Math.max(0, 1 - dGarageSpur / 2.8);
  const dGardenSpur = distToSegment(x, z, -12.0, 34.0, -18.0, 51.5);
  const pathGarden = Math.max(0, 1 - dGardenSpur / 2.6);

  const dx = -38;
  const dz = -44;
  const lenSq = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((x - -8) * dx + (z - -12) * dz) / lenSq));
  const px = -8 + dx * t + Math.sin(t * Math.PI * 2) * 2.5;
  const pz = -12 + dz * t;
  const distWoodsPath = Math.hypot(x - px, z - pz);
  const pathWoods = Math.max(0, 1 - distWoodsPath / 2.7);

  // Path 4: Northeast scenic path across North Bridge into spacious Blossom Orchard, Millhouse & Windmill Hill
  const dOrchard1 = distToSegment(x, z, 11, -16, NORTH_BRIDGE_X, NORTH_BRIDGE_Z);
  const dOrchard2 = distToSegment(x, z, NORTH_BRIDGE_X, NORTH_BRIDGE_Z, 74, -44);
  const dOrchard3 = distToSegment(x, z, 74, -44, 114, -64);
  const dOrchard4 = distToSegment(x, z, 74, -44, 86, -86);
  const pathOrchard = Math.max(0, 1 - Math.min(dOrchard1, dOrchard2, dOrchard3, dOrchard4) / 2.7);

  // Path 5: Southwest path from village toward Starlight Ridge & Observatory
  const dRidge = distToSegment(x, z, -14, 16, -54, 62);
  const pathRidge = Math.max(0, 1 - dRidge / 2.7);

  // Path 6: Scenic meadow footpath to Sunbeam Mirror Lake pier
  const dSunbeamTrail = distToSegment(x, z, 74, 48, SUNBEAM_LAKE_CENTER.x - SUNBEAM_LAKE_RADIUS - 3, SUNBEAM_LAKE_CENTER.z + 2);
  const pathSunbeam = Math.max(0, 1 - dSunbeamTrail / 2.6);

  // Path 7: Farm lane connecting Red Barn, Bunny Hut, and Horse Corral
  const dFarmLane1 = distToSegment(x, z, 84, 36, 102, 45);
  const dFarmLane2 = distToSegment(x, z, 84, 36, 124, 12);
  const pathFarm = Math.max(0, 1 - Math.min(dFarmLane1, dFarmLane2) / 2.5);

  // Wide, airy Cloverfield Square cobblestone plaza around the Stone Well (0, -7)
  const villagePlaza = Math.max(0, 1 - Math.max(0, dVillage - 16.0) / 4.6);

  return Math.min(
    1,
    Math.max(
      pathToSquare,
      pathEastWest,
      pathBrigade,
      pathWorkshop,
      pathBakery,
      pathGarage,
      pathGarden,
      pathWoods,
      pathOrchard,
      pathRidge,
      pathSunbeam,
      pathFarm,
      villagePlaza,
    ),
  );
}

export const POND_CENTER = { x: 10, z: 42 };
export const POND_RADIUS = 10.6;
export const POND_ISLAND_RADIUS = 3.75;
export const POND_WATER_DROP = -0.18;
export const POND_STEPPING_STONES: Array<{ x: number; z: number; radius: number }> = [
  { x: 10.0, z: 33.4, radius: 1.25 },
  { x: 10.7, z: 36.0, radius: 1.25 },
];

export const ROCK_PILLAR = {
  x: -46,
  z: -34,
  radius: 2.35,
  extraHeight: 3.25,
};

export const HOP_ROCKS: Array<{ x: number; z: number; radius: number; height: number }> = [
  { x: 59.5, z: 34.5, radius: 1.65, height: 1.15 },
  { x: 66.5, z: -62.0, radius: 1.65, height: 1.15 },
  { x: -70.0, z: 72.0, radius: 1.75, height: 1.25 },
  // Optional scenic casting boulders along Sunbeam Mirror Lake shoreline
  { x: SUNBEAM_LAKE_CENTER.x + 14.5, z: SUNBEAM_LAKE_CENTER.z - 19.2, radius: 1.85, height: 0.72 },
  { x: SUNBEAM_LAKE_CENTER.x + 22.8, z: SUNBEAM_LAKE_CENTER.z + 8.5, radius: 1.9, height: 0.68 },
];

export const BABY_HIDING_BUSHES: Array<{ x: number; z: number; scale: number; hasBerries: boolean }> = [
  { x: -14.5, z: 19.5, scale: 1.35, hasBerries: true },
  { x: 38.0, z: 26.0, scale: 1.4, hasBerries: true },
  { x: -31.0, z: -56.0, scale: 1.4, hasBerries: false },
  { x: 57.0, z: -31.5, scale: 1.38, hasBerries: true },
  { x: -39.0, z: 58.0, scale: 1.4, hasBerries: true },
];

export interface WaterfallDef {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  z: number;
  rotation: number; // Direction the waterfall curtain faces (+Z local)
  alcoveX: number; // Walkable hollow cove right behind the falling water curtain
  alcoveZ: number;
  poolX: number;
  poolZ: number;
}

export const WATERFALLS: WaterfallDef[] = [
  {
    id: 'brook_falls',
    name: 'Brook Falls',
    region: 'meadows',
    x: 56.5,
    z: 25.0,
    rotation: -Math.PI * 0.65,
    alcoveX: 56.5 - Math.sin(-Math.PI * 0.65) * 0.4,
    alcoveZ: 25.0 - Math.cos(-Math.PI * 0.65) * 0.4,
    poolX: 56.5 + Math.sin(-Math.PI * 0.65) * 3.1,
    poolZ: 25.0 + Math.cos(-Math.PI * 0.65) * 3.1,
  },
  {
    id: 'starlight_falls',
    name: 'Starlight Cascade',
    region: 'ridge',
    x: -44.5,
    z: 73.5,
    rotation: Math.PI * 0.78,
    alcoveX: -44.5 - Math.sin(Math.PI * 0.78) * 0.4,
    alcoveZ: 73.5 - Math.cos(Math.PI * 0.78) * 0.4,
    poolX: -44.5 + Math.sin(Math.PI * 0.78) * 3.1,
    poolZ: 73.5 + Math.cos(Math.PI * 0.78) * 3.1,
  },
];

export const HOLLOW_LOG = {
  x: -56.0,
  z: -38.0,
  rotation: 0.42,
  length: 7.4,
  radius: 1.65,
};

export interface RooftopPadDef {
  id: string;
  buildingId: string;
  x: number;
  z: number;
  radius: number;
  roofHeight: number;
}

export const ROOFTOP_PADS: RooftopPadDef[] = [
  { id: 'roof_burrow', buildingId: 'player_burrow', x: 0, z: 22.6, radius: 3.1, roofHeight: 3.85 },
  { id: 'roof_poppy', buildingId: 'poppy_cottage', x: -64.0, z: 2.0, radius: 2.75, roofHeight: 6.25 },
  { id: 'roof_hazel', buildingId: 'hazel_bakery', x: -8.0, z: -56.0, radius: 2.9, roofHeight: 6.55 },
  { id: 'roof_millhouse', buildingId: 'millhouse_loft', x: 74, z: -44, radius: 2.9, roofHeight: 6.55 },
  {
    id: 'roof_observatory',
    buildingId: 'starlight_observatory',
    x: -54,
    z: 62,
    radius: 2.9,
    roofHeight: 6.45,
  },
];

export interface BreakablePropDef {
  id: string;
  kind: 'crate' | 'barrel';
  x: number;
  z: number;
  rotY: number;
  carrots: number;
}

export const BREAKABLE_CRATES: BreakablePropDef[] = [];

export function getStreamDepth(x: number, z: number): number {
  return getRiverDepthAt(x, z);
}

export function getPondOffset(x: number, z: number): number {
  const d = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z);
  if (d >= POND_RADIUS) return 0;
  // Outer rim slope down into pond basin
  const outerT = Math.min(1, Math.max(0, (POND_RADIUS - d) / 3.0));
  const basinDepth = outerT * outerT * (3 - 2 * outerT) * 1.25;
  // Central grassy island rising gently out of the water
  const islandT = Math.min(1, Math.max(0, (POND_ISLAND_RADIUS + 1.5 - d) / 1.9));
  const islandLift = islandT * islandT * (3 - 2 * islandT) * 1.68;
  return -basinDepth + islandLift;
}

// Base smooth countryside height without pond carve (used to anchor flat pond water surface)
function getBaseTerrainHeight(x: number, z: number): number {
  const distOrigin = Math.hypot(x, z);
  // Generous smooth valley floor across expanded Downtown Cloverfield (-54..20, -48..38)
  const distDowntown = Math.hypot(x + 12, z + 3);
  const villageFlatten = Math.min(1, Math.max(0, (distDowntown - 44) / 22));

  const rolling =
    Math.sin(x * 0.042) * Math.cos(z * 0.042) * 2.1 +
    Math.sin(x * 0.09 + 1.2) * Math.sin(z * 0.075) * 0.75 +
    Math.cos((x + z) * 0.025) * 1.3;

  // Buttercup Meadows sunny overlook hill on east
  const eastHillDist = Math.hypot(x - 66, z - 24);
  const eastHill = Math.max(0, 1 - eastHillDist / 28);
  const hillBump = eastHill * eastHill * 5.2;

  // Whispering Woods elevated mossy ridge on northwest
  const woodsDist = Math.hypot(x - -52, z - -56);
  const woodsBump = Math.max(0, 1 - woodsDist / 34) * 3.4;

  // Starlight Ridge scenic overlook plateau on southwest
  const ridgeDist = Math.hypot(x - -56, z - 66);
  const ridgeHill = Math.max(0, 1 - ridgeDist / 36);
  const ridgeBump = ridgeHill * ridgeHill * 6.2;

  // Blossom Orchard gentle sunlit terrace on northeast + spacious Windmill Hill crest
  const orchardDist = Math.hypot(x - 94, z - -74);
  const orchardHill = Math.max(0, 1 - orchardDist / 48);
  const orchardBump = orchardHill * orchardHill * 2.5;

  const windmillCrestDist = Math.hypot(x - 116, z - -64);
  const windmillCrest = Math.max(0, 1 - windmillCrestDist / 16.0);
  const windmillCrestBump = windmillCrest * windmillCrest * 3.85;

  // Northern Alpine Highlands framing Pinecrest Lake & Highland Waterfall
  const alpineDist = Math.hypot(x - -58, z - -158);
  const alpineHill = Math.max(0, 1 - alpineDist / 38);
  const alpineBump = alpineHill * alpineHill * 8.5;

  const pinePeakDist = Math.hypot(x - -152, z - -138);
  const pinePeak = Math.max(0, 1 - pinePeakDist / 42);
  const pinePeakBump = pinePeak * pinePeak * 7.8;

  // Outer valley rim rising smoothly into undulating foothills outside playable radius
  // (tapers softly beyond r=292 so the 4 square mesh corners tuck cleanly behind the sculpted mountain rings)
  const rimStart = WORLD_PLAYABLE_RADIUS - 8;
  const rimDist = Math.max(0, distOrigin - rimStart);
  let rimHeight = 0;
  if (rimDist > 0) {
    const rimAngle = Math.atan2(z, x);
    const rimRidge =
      1.0 +
      0.22 * Math.sin(rimAngle * 5.0 + 0.6) +
      0.15 * Math.cos(rimAngle * 11.0 - 1.1) +
      0.09 * Math.sin(rimAngle * 17.0 + 2.3);
    const rimRaw = Math.pow(rimDist * 0.14, 1.48) * 1.65;
    const cornerTaper = distOrigin > 292 ? Math.max(0.35, 1 - (distOrigin - 292) / 145) : 1;
    rimHeight = (rimRaw / (1 + rimRaw / 22)) * rimRidge * cornerTaper;
  }

  return (
    rolling * villageFlatten +
    hillBump +
    woodsBump +
    ridgeBump +
    orchardBump +
    windmillCrestBump +
    alpineBump +
    pinePeakBump +
    rimHeight
  );
}

export function getPondWaterY(): number {
  return RIVER_WATER_Y;
}

// Smooth level plateaus under hillside houses, windmill, barn, burrow garden, tackle shop, buildable project plots, and Pinecrest town
export const BUILDING_TERRACES: Array<{ x: number; z: number; innerR: number; outerR: number }> = [
  { x: 0, z: 22, innerR: 6.2, outerR: 12.5 }, // Home Burrow
  { x: -18.0, z: 58.0, innerR: 9.8, outerR: 18.0 }, // Your Burrow Garden (expanded sunny clearing!)
  { x: -64.0, z: 2.0, innerR: 5.8, outerR: 12.0 }, // Poppy's Garden Cottage
  { x: -8.0, z: -56.0, innerR: 5.8, outerR: 12.0 }, // Hazel's Bakery
  { x: -46.0, z: -38.0, innerR: 7.4, outerR: 14.2 }, // Oliver's Den
  { x: -24.0, z: -52.0, innerR: 6.2, outerR: 12.0 }, // Oliver's Seed Shop
  // Organized Downtown Cloverfield Arcade Row (5 evenly spaced booths along West Village Promenade)
  { x: -34.0, z: -24.0, innerR: 5.2, outerR: 10.0 }, // Hare-vester Corn Derby Booth (Downtown)
  { x: -36.5, z: -10.5, innerR: 5.2, outerR: 10.0 }, // Root & Loot Burrow Arch (Downtown)
  { x: -35.5, z: 3.5, innerR: 5.6, outerR: 10.8 }, // Bunny Brigade Rally Arena (Downtown)
  { x: -32.0, z: 17.5, innerR: 5.2, outerR: 10.0 }, // Hop-Run Registration Booth (Downtown)
  { x: -33.2, z: 28.8, innerR: 5.2, outerR: 10.0 }, // Burrow Bedtime Cozy Game Table (Downtown)
  // Companion Map-Side Mini-Game Booths
  { x: 164.5, z: 6.5, innerR: 6.2, outerR: 12.0 }, // Hare-vester Booth (Golden Cornfield)
  { x: 112.0, z: -26.0, innerR: 6.2, outerR: 12.0 }, // Hop-Run Booth (Horse Jumping Arena)
  { x: 106.0, z: 62.0, innerR: 6.8, outerR: 13.0 }, // Bunny Brigade Post (Buttercup Farm Bunny Hut)
  { x: 15.5, z: 9.5, innerR: 5.6, outerR: 10.8 }, // Carpenter's Village Workshop
  { x: 17.5, z: -14.5, innerR: 5.2, outerR: 10.0 }, // Delivery Market Pavilion
  // Generous Lv.1->Lv.20 Expansion Terraces for all 10 Village Projects (exact match to VILLAGE_PROJECTS!)
  { x: -21.0, z: -39.0, innerR: 7.4, outerR: 14.2 }, // Baby Bunny Playground Plot
  { x: 10.0, z: -35.5, innerR: 7.5, outerR: 14.5 }, // Hazel's Bakery Cafe Patio Plot (set back from river)
  { x: -48.0, z: 28.0, innerR: 7.4, outerR: 14.2 }, // Butterfly Conservatory Plot
  { x: 60.0, z: 26.0, innerR: 8.0, outerR: 15.5 }, // Buttercup Meadow Bandstand Plot
  { x: -102.0, z: 22.0, innerR: 7.8, outerR: 15.0 }, // Westbank Riverside Gazebo Plot (set back on dry bank)
  { x: 86.0, z: -86.0, innerR: 8.0, outerR: 15.5 }, // Orchard Apple Cider Press Plot
  { x: -82.0, z: 62.0, innerR: 8.5, outerR: 16.0 }, // Starlight Stargazing Pavilion Plot (dry ridge hilltop)
  { x: TOAD_TACKLE_POS.x, z: TOAD_TACKLE_POS.z, innerR: 4.5, outerR: 9.2 }, // Toad's Tackle Shop
  { x: PINECREST_TOWN_POS.x, z: PINECREST_TOWN_POS.z, innerR: 15.0, outerR: 26.0 }, // Pinecrest Mountain Town
  { x: 74, z: -44, innerR: 6.6, outerR: 13.5 }, // Windmill Millhouse
  { x: -54, z: 62, innerR: 7.4, outerR: 15.5 }, // Barnaby's Observatory & front terrace
  { x: 116, z: -64, innerR: 6.5, outerR: 14.0 }, // Distant Windmill
  { x: 84, z: 36, innerR: 8.5, outerR: 17.0 }, // Meadow Barn & Silo
  { x: 102, z: 45, innerR: 6.5, outerR: 13.0 }, // Farm Bunny Hut
  { x: 128, z: 4, innerR: 8.5, outerR: 15.0 }, // Farm Horse Corral
  { x: 132, z: 36, innerR: 6.5, outerR: 12.5 }, // Farm Duck Pond
  { x: 116, z: 18, innerR: 6.2, outerR: 13.5 }, // Buttercup Meadow Cottage
  { x: -108, z: 108, innerR: 6.5, outerR: 14.5 }, // Starlight Alpine Chalet
  { x: HOLLOW_LOG.x, z: HOLLOW_LOG.z, innerR: 5.0, outerR: 10.2 }, // Hollow Mossy Log glade
  // 8 Outer Borderland Landmark Pads
  { x: -168, z: -102, innerR: 6.5, outerR: 14.0 }, // Alpine Summit Gazebo
  { x: -24, z: -188, innerR: 6.5, outerR: 14.0 }, // Crystal Waterfall Shrine
  { x: 122, z: -158, innerR: 6.5, outerR: 14.0 }, // Blossom Koi Pagoda
  { x: 188, z: -36, innerR: 6.5, outerR: 14.0 }, // Kite-Flying Cliffs
  { x: 184, z: 86, innerR: 6.5, outerR: 14.0 }, // Sunbeam Lighthouse
  { x: 26, z: 188, innerR: 7.0, outerR: 15.0 }, // Ancient Sun-Circle
  { x: -124, z: 162, innerR: 7.0, outerR: 15.0 }, // Starlight Meteor Crater
  { x: -190, z: 16, innerR: 6.5, outerR: 14.0 }, // Redwood Treehouse Lookout
  { x: MECHANIC_SHOP_POS.x, z: MECHANIC_SHOP_POS.z, innerR: 6.4, outerR: 12.2 }, // Wrench & Whiskers Mechanic Shop & Driveway
  { x: -94.0, z: -13.5, innerR: 15.5, outerR: 22.5 }, // Whispering Woods Toadstool Hop Glade
  { x: GRAND_LODGE_POS.x, z: GRAND_LODGE_POS.z, innerR: 35.0, outerR: 47.0 }, // Grand Hare Lodge alpine terrace
];

// Precomputed terrace pad heights & squared radii so getTerrainHeight never recomputes base terrain height inside hot loops
const TERRACE_CACHE = BUILDING_TERRACES.map((pad) => ({
  x: pad.x,
  z: pad.z,
  innerR: pad.innerR,
  outerR: pad.outerR,
  outerRSq: pad.outerR * pad.outerR,
  padH: pad.x === PINECREST_TOWN_POS.x ? RIVER_WATER_Y + 1.05 : getBaseTerrainHeight(pad.x, pad.z),
}));

// Continuous world terrain height function
export function getTerrainHeight(x: number, z: number): number {
  let h = getBaseTerrainHeight(x, z);

  // Smoothly level hillside pads beneath cottages, observatory, windmill, barn & Pinecrest town
  for (let i = 0; i < TERRACE_CACHE.length; i++) {
    const pad = TERRACE_CACHE[i];
    const dx = x - pad.x;
    const dz = z - pad.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < pad.outerRSq) {
      const d = Math.sqrt(dSq);
      const padH = pad.padH;
      if (d <= pad.innerR) {
        h = padH;
      } else {
        const t = (pad.outerR - d) / (pad.outerR - pad.innerR);
        const smooth = t * t * (3 - 2 * t);
        h = h * (1 - smooth) + padH * smooth;
      }
    }
  }

  // Blend Starlight Pond cleanly to shared RIVER_WATER_Y so boats can enter via the side channel!
  const dPond = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z);
  if (dPond < POND_RADIUS + 3.5) {
    const pondBankH = RIVER_WATER_Y + 0.55;
    const blend = Math.max(0, 1 - Math.max(0, dPond - POND_RADIUS) / 3.5);
    const smooth = blend * blend * (3 - 2 * blend);
    h = h * (1 - smooth) + pondBankH * smooth + getPondOffset(x, z);
  }

  // Smooth Bramble River + Pinecrest Lake + Side Channel corridor leveling & carving
  const rq = getRiverQuery(x, z);
  const bankOuter = rq.halfWidth + 7.2;
  let corridorBlend = 0;
  if (rq.dist < bankOuter) {
    const t = Math.max(0, 1 - Math.max(0, rq.dist - rq.halfWidth) / 7.2);
    corridorBlend = Math.max(corridorBlend, t * t * (3 - 2 * t));
  }
  const dLake = Math.hypot(x - PINECREST_LAKE_CENTER.x, z - PINECREST_LAKE_CENTER.z);
  if (dLake < PINECREST_LAKE_RADIUS + 8.5) {
    const t = Math.max(0, 1 - Math.max(0, dLake - PINECREST_LAKE_RADIUS) / 8.5);
    corridorBlend = Math.max(corridorBlend, t * t * (3 - 2 * t));
  }
  const dSunbeam = Math.hypot(x - SUNBEAM_LAKE_CENTER.x, z - SUNBEAM_LAKE_CENTER.z);
  if (dSunbeam < SUNBEAM_LAKE_RADIUS + 9.5) {
    const t = Math.max(0, 1 - Math.max(0, dSunbeam - SUNBEAM_LAKE_RADIUS) / 9.5);
    corridorBlend = Math.max(corridorBlend, t * t * (3 - 2 * t));
  }
  if (rq.inSideChannel || rq.inSunbeamCreek || rq.bedDepth > 0) {
    corridorBlend = Math.max(corridorBlend, Math.min(1, rq.bedDepth * 1.1));
  }

  if (corridorBlend > 0.001) {
    const bankTargetY = RIVER_WATER_Y + 0.52;
    h = h * (1 - corridorBlend) + bankTargetY * corridorBlend;
    if (rq.bedDepth > 0) {
      h = Math.min(h, RIVER_WATER_Y + 0.35 - rq.bedDepth);
    }
  }

  // Lift grassy River Island gently out of the Meadow River Basin (boat-only rescue island!)
  const dIsland = Math.hypot(x - RIVER_ISLAND_POS.x, z - RIVER_ISLAND_POS.z);
  if (dIsland < RIVER_ISLAND_RADIUS + 2.5) {
    const t = Math.max(0, 1 - dIsland / (RIVER_ISLAND_RADIUS + 2.5));
    const smooth = t * t * (3 - 2 * t);
    const islandTop = RIVER_WATER_Y + 1.08;
    h = h * (1 - smooth) + islandTop * smooth;
  }

  return h;
}

export function getRockPillarTopY(): number {
  return getTerrainHeight(ROCK_PILLAR.x, ROCK_PILLAR.z) + ROCK_PILLAR.extraHeight;
}

// Effective walkable ground height (includes all 6 river bridges, wooden docks, pond stepping stones, hop rocks, bounce pillar, and rooftops)
export function getWalkableHeight(x: number, z: number, actorY?: number): number {
  let h = getTerrainHeight(x, z);

  // All 6 Bramble River walkable bridges (only elevate actor if above boat-clearance height or static prop query)
  for (let i = 0; i < RIVER_BRIDGES.length; i++) {
    const br = RIVER_BRIDGES[i];
    const dx = x - br.x;
    const dz = z - br.z;
    const cosY = Math.cos(br.yaw);
    const sinY = Math.sin(br.yaw);
    // Rotate world offset into bridge local space (+X across span, +Z along bridge width)
    const lx = dx * cosY - dz * sinY;
    const lz = dx * sinY + dz * cosY;
    if (Math.abs(lx) <= br.span + 1.4 && Math.abs(lz) <= br.halfWidth + 0.25) {
      const normX = Math.min(1, Math.abs(lx) / (br.span + 1.4));
      const arch = Math.cos(normX * Math.PI * 0.5);
      const bankY = RIVER_WATER_Y + 0.52;
      const centerDeckY = RIVER_WATER_Y + br.deckHeightAboveWater;
      const deckY = bankY + (centerDeckY - bankY) * Math.pow(arch, 0.72);
      // Let boats glide right underneath when actorY is near water level; let bunnies walk smoothly up from either bank!
      if (actorY === undefined || actorY >= deckY - 1.35 || normX > 0.72) {
        h = Math.max(h, deckY);
      }
    }
  }

  // Wooden Boat Docks walkable decks & smooth bank entry ramps
  for (let i = 0; i < RIVER_DOCKS.length; i++) {
    const dk = RIVER_DOCKS[i];
    if (dk.isBeach) continue;
    const dx = x - dk.x;
    const dz = z - dk.z;
    // Exact inverse of Three.js Y-rotation by dk.dockYaw so +lz points straight out along the pier over the water
    const cosD = Math.cos(dk.dockYaw);
    const sinD = Math.sin(dk.dockYaw);
    const lx = dx * cosD - dz * sinD;
    const lz = dx * sinD + dz * cosD;
    if (Math.abs(lx) <= 2.38 && lz >= -3.85 && lz <= 4.4) {
      if (lz < -1.8) {
        const rampT = Math.max(0, Math.min(1, (lz - -3.85) / 2.05));
        h = Math.max(h, RIVER_WATER_Y + 0.48 + rampT * 0.2);
      } else {
        h = Math.max(h, RIVER_WATER_Y + 0.68);
      }
    }
  }

  // Pond Stepping Stones
  const waterY = getPondWaterY();
  for (const st of POND_STEPPING_STONES) {
    if (Math.hypot(x - st.x, z - st.z) <= st.radius) {
      h = Math.max(h, waterY + 0.18);
    }
  }

  // Hoppable Scenic Rocks
  for (const hr of HOP_ROCKS) {
    const d = Math.hypot(x - hr.x, z - hr.z);
    if (d <= hr.radius) {
      const dome = Math.sqrt(Math.max(0, 1 - (d / (hr.radius + 0.15)) ** 2));
      h = Math.max(h, getTerrainHeight(hr.x, hr.z) + hr.height * (0.45 + 0.55 * dome));
    }
  }

  // Whispering Woods Bounce Rock Pillar
  if (Math.hypot(x - ROCK_PILLAR.x, z - ROCK_PILLAR.z) <= ROCK_PILLAR.radius) {
    h = Math.max(h, getRockPillarTopY());
  }

  // Walkable Cottage & Burrow Rooftop Pads
  for (const pad of ROOFTOP_PADS) {
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d <= pad.radius) {
      const roofTop = getTerrainHeight(pad.x, pad.z) + pad.roofHeight - (d / pad.radius) * 0.38;
      if (actorY === undefined || actorY >= roofTop - 1.15) {
        h = Math.max(h, roofTop);
      }
    }
  }

  // Structural Sand Mounds along Bramble River & Pinecrest beaches (bunnies walk ON TOP of sand!)
  const sandMoundY = getBeachMoundHeight(x, z);
  if (sandMoundY !== null) {
    h = Math.max(h, sandMoundY);
  }

  // Walkable mossy outer arch top of Hollow Mossy Log (so jumping onto the log stands cleanly on top, never clipping through!)
  {
    const hdx = x - HOLLOW_LOG.x;
    const hdz = z - HOLLOW_LOG.z;
    const cosH = Math.cos(-HOLLOW_LOG.rotation);
    const sinH = Math.sin(-HOLLOW_LOG.rotation);
    const localLogX = hdx * cosH - hdz * sinH;
    const localLogZ = hdx * sinH + hdz * cosH;
    if (Math.abs(localLogX) <= HOLLOW_LOG.length * 0.5 + 0.15 && Math.abs(localLogZ) <= HOLLOW_LOG.radius + 0.42) {
      const logBaseY = getTerrainHeight(HOLLOW_LOG.x, HOLLOW_LOG.z);
      const archNorm = Math.min(1, Math.abs(localLogZ) / (HOLLOW_LOG.radius + 0.45));
      const logTopY = logBaseY + 0.56 + Math.sqrt(Math.max(0.05, 1 - archNorm * archNorm)) * (HOLLOW_LOG.radius + 0.42);
      if (actorY !== undefined && actorY >= logBaseY + 1.55) {
        h = Math.max(h, logTopY);
      }
    }
  }

  // Walkable giant bouncy mushroom caps in Whispering Woods Toadstool Hop course
  const mushroomCapY = getMushroomCourseWalkableHeight(x, z, actorY);
  if (mushroomCapY !== null) {
    h = Math.max(h, mushroomCapY);
  }

  return h;
}

function smoothStep(edge0: number, edge1: number, v: number): number {
  const t = Math.max(0, Math.min(1, (v - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Organic procedural snow coverage (0..1) across Pinecrest Mountain Town, Northern Alpine Highlands, high Starlight Ridge peaks & outer mountain crests. */
export function getSnowWeight(x: number, z: number, y?: number): number {
  const h = y ?? getTerrainHeight(x, z);
  const warp =
    Math.sin(x * 0.036 + 0.8) * 10.5 +
    Math.cos(z * 0.041 - 0.5) * 9.5 +
    Math.sin((x + z) * 0.075) * 4.5;

  // 1. Pinecrest Mountain Town & Northern Alpine Highlands (snowy pine wonderland!)
  const northAlpine = smoothStep(-82, -118, z + warp * 0.85) * smoothStep(48, -18, x + warp * 0.6);
  // 2. Pinecrest Lake snowy basin halo
  const dPineTown = Math.hypot(x - PINECREST_TOWN_POS.x, z - PINECREST_TOWN_POS.z);
  const pineTownSnow = 1 - smoothStep(34, 66, dPineTown + warp * 0.45);
  // 3. Upper Starlight Alpine Chalet & SW Snowy Peak
  const dChalet = Math.hypot(x - -114, z - 122);
  const chaletSnow = 1 - smoothStep(26, 62, dChalet + warp * 0.5);
  // 4. High elevation snowy crests ONLY in northern alpine & SW Starlight cold sectors
  // (prevents warm eastern/southern valley foothills from turning solid white!)
  const coldSector = Math.max(
    smoothStep(-18, -78, z + warp * 0.55),
    smoothStep(-24, -84, x + warp * 0.5) * smoothStep(26, 82, z + warp * 0.5),
  );
  const highPeakSnow = smoothStep(9.4, 15.0, h + warp * 0.1) * coldSector;
  // 5. Gentle winter snow patches dusting the northern Whispering Woods edge
  const northWoodsFrost = smoothStep(-68, -108, z + warp) * smoothStep(-10, -52, x);

  return Math.min(1, Math.max(northAlpine, pineTownSnow, chaletSnow, highPeakSnow, northWoodsFrost * 0.82));
}

export function getRegionAt(x: number, z: number): { id: RegionId; name: string } {
  if ((x < -64 && z < -82) || Math.hypot(x - PINECREST_LAKE_CENTER.x, z - PINECREST_LAKE_CENTER.z) < 42) {
    return { id: 'mountain', name: 'Pinecrest Mountain Town' };
  }
  if (x < -26 && z > 36) {
    return { id: 'ridge', name: 'Starlight Ridge' };
  }
  if ((x < -52 && z <= 36) || (x < -28 && z < -48)) {
    return { id: 'woods', name: 'Whispering Woods' };
  }
  if (x > 22 && z < -24) {
    return { id: 'orchard', name: 'Blossom Orchard' };
  }
  if (x > 26 || (z > 39 && x >= -26)) {
    return { id: 'meadows', name: 'Buttercup Meadows' };
  }
  return { id: 'village', name: 'Cloverfield Village' };
}

export const MIN_STRUCTURE_SEPARATION = 16.0;

export const ORDER_BOARD_POS = { x: 17.5, z: -14.5 };
export const REGROW_BELL_POS = { x: -16.0, z: 4.0 };

/**
 * Dual-Location Arcade Booth Architecture:
 * Every mini-game ALWAYS has TWO physical booths:
 *  1) 'downtown' — neatly lined up along the West Cloverfield Arcade Promenade (~14m spacing)
 *  2) 'map'      — placed out in the valley right beside its related activity/area
 */
export interface ArcadeBoothLocation {
  id: string;
  game: 'brigade' | 'hop_run' | 'hare_vester' | 'root_loot' | 'burrow_bedtime';
  buildingKind:
    | 'brigade_post'
    | 'hop_run_booth'
    | 'hare_vester_booth'
    | 'root_loot_arch'
    | 'burrow_bedtime_table';
  placement: 'downtown' | 'map';
  label: string;
  areaHint: string;
  x: number;
  z: number;
  rotation: number;
}

export const DOWNTOWN_ARCADE_ARCH_POS = {
  x: -23.8,
  z: -3.25,
  rotation: Math.atan2(0 - -23.8, -7 - -3.25),
};

export const DOWNTOWN_ARCADE_GUIDE_POS = {
  x: -25.8,
  z: -8.2,
  rotation: Math.atan2(0 - -25.8, -7 - -8.2),
};

export const ARCADE_BOOTH_LOCATIONS: ArcadeBoothLocation[] = [
  // --- Organized Downtown Cloverfield Arcade Row (4 evenly spaced booths) ---
  {
    id: 'hare_vester_booth_downtown',
    game: 'hare_vester',
    buildingKind: 'hare_vester_booth',
    placement: 'downtown',
    label: 'Hare-vester Tractor Derby (Downtown)',
    areaHint: 'Cloverfield Arcade Row',
    x: -34.0,
    z: -24.0,
    rotation: Math.PI * 0.44,
  },
  {
    id: 'root_loot_arch_downtown',
    game: 'root_loot',
    buildingKind: 'root_loot_arch',
    placement: 'downtown',
    label: 'Root & Loot Burrow Arch (Downtown)',
    areaHint: 'Cloverfield Arcade Row',
    x: -36.5,
    z: -10.5,
    rotation: Math.PI * 0.44,
  },
  {
    id: 'brigade_post_downtown',
    game: 'brigade',
    buildingKind: 'brigade_post',
    placement: 'downtown',
    label: 'Bunny Brigade Arena (Downtown)',
    areaHint: 'Cloverfield Arcade Row',
    x: -35.5,
    z: 3.5,
    rotation: Math.PI * 0.48,
  },
  {
    id: 'hop_run_booth_downtown',
    game: 'hop_run',
    buildingKind: 'hop_run_booth',
    placement: 'downtown',
    label: 'Hop-Run Registration Booth (Downtown)',
    areaHint: 'Cloverfield Arcade Row',
    x: -32.0,
    z: 17.5,
    rotation: Math.PI * 0.44,
  },
  {
    id: 'burrow_bedtime_table_downtown',
    game: 'burrow_bedtime',
    buildingKind: 'burrow_bedtime_table',
    placement: 'downtown',
    label: 'Burrow Bedtime Table (Downtown)',
    areaHint: 'Cloverfield Arcade Row',
    x: -33.2,
    z: 28.8,
    rotation: Math.PI * 0.44,
  },
  // --- Map-Side Related Activity Booths ---
  {
    id: 'hare_vester_booth_cornfield',
    game: 'hare_vester',
    buildingKind: 'hare_vester_booth',
    placement: 'map',
    label: 'Hare-vester Cornfield Booth',
    areaHint: 'Golden Cornfield & Tractor',
    x: 164.5,
    z: 6.5,
    rotation: Math.PI * 0.14,
  },
  {
    id: 'hop_run_booth_arena',
    game: 'hop_run',
    buildingKind: 'hop_run_booth',
    placement: 'map',
    label: 'Hop-Run Equestrian Booth',
    areaHint: 'Horse Show-Jumping Arena',
    x: 112.0,
    z: -26.0,
    rotation: Math.PI * 0.42,
  },
  {
    id: 'brigade_post_farm',
    game: 'brigade',
    buildingKind: 'brigade_post',
    placement: 'map',
    label: 'Bunny Brigade Farm Rally Post',
    areaHint: 'Buttercup Farm Bunny Hut',
    x: 106.0,
    z: 62.0,
    rotation: -Math.PI * 0.14,
  },
];

// Primary convenience positions (backward-compatible references)
export const BRIGADE_POST_POS = { x: -35.5, z: 3.5 };
export const HOP_RUN_BOOTH_POS = { x: -32.0, z: 17.5 };
export const ROOT_LOOT_ARCH_POS = { x: -36.5, z: -10.5 };
export const HARE_VESTER_BOOTH_POS = { x: 164.5, z: 6.5 };
export const CELEBRATION_CAKE_POS = { x: 0.0, z: -24.0 };
export const RIDGE_CRYSTAL_ARCH_POS = { x: -62, z: 74 };
export const MEADOW_BARN_POS = { x: 84, z: 36 };
export const MEADOW_BARN_ROT = -0.55;
export const MEADOW_COTTAGE_POS = { x: 116, z: 18 };
export const PINECREST_CABIN_POS = { x: -138, z: -122 };
export const RIDGE_CHALET_POS = { x: -108, z: 108 };
export const WINDMILL_POS = { x: 116, z: -64 };
// Buttercup Farm expanded landmarks & interactive mini-game stations
export const FARM_BUNNY_HUT_POS = { x: 102, z: 45 };
// Wide-open, flat 48x44m Golden Cornfield well east of Duck Pond (132,36) — verified 0 water/building overlap!
export const CORNFIELD_ZONE = { x: 176, z: 32, halfW: 24, halfD: 22 };
export const FARM_TRACTOR_POS = { x: 176, z: 12.5 };
export const FARM_DUCK_POND_POS = { x: 132, z: 36 };
export const FARM_HORSE_CORRAL_POS = { x: 128, z: 4 };
// Spacious 52x36m Equestrian Show-Jumping Arena directly north of the Horse Corral exit!
export const HORSE_ARENA_ZONE = { x: 146, z: -30, halfW: 26, halfD: 18 };
export const FARM_EGG_GAME_POS = { x: 82, z: 48 };
export const FARM_SHEEP_GAME_POS = { x: 98, z: 34 };

/**
 * Guard helper to verify any proposed world zone stays completely clear of ponds,
 * rivers, buildings, landmarks, the horse corral, and the outer playable rim.
 */
export function isZoneClearOfWaterAndFeatures(
  cx: number,
  cz: number,
  halfW: number,
  halfD: number,
  margin = 3,
): { clear: boolean; reasons: string[] } {
  const reasons: string[] = [];
  for (let x = cx - halfW - margin; x <= cx + halfW + margin; x += 2) {
    for (let z = cz - halfD - margin; z <= cz + halfD + margin; z += 2) {
      if (Math.hypot(x, z) > WORLD_PLAYABLE_RADIUS - 6) {
        reasons.push('playable_rim');
        break;
      }
      if (Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < POND_RADIUS + 4) {
        reasons.push('main_pond');
        break;
      }
      if (Math.hypot(x - FARM_DUCK_POND_POS.x, z - FARM_DUCK_POND_POS.z) < 10) {
        reasons.push('duck_pond');
        break;
      }
      if (getRiverDepthAt(x, z) > 0.05) {
        reasons.push('river');
        break;
      }
    }
  }
  for (const b of BUILDINGS) {
    const pad = (b.scale ?? 1) * 4.5 + 4;
    if (Math.abs(b.x - cx) < halfW + pad && Math.abs(b.z - cz) < halfD + pad) {
      reasons.push(`building:${b.id}`);
    }
  }
  return { clear: reasons.length === 0, reasons: Array.from(new Set(reasons)) };
}

export interface AppleTreeDef {
  id: string;
  x: number;
  z: number;
  scale: number;
}

export const APPLE_ORCHARD_TREES: AppleTreeDef[] = [
  // Row 1 (South-West & Central Blossom Orchard — generously spaced away from Millhouse 74,-44 & Windmill 116,-64!)
  { id: 'apple_tree_0', x: 54, z: -62, scale: 1.04 },
  { id: 'apple_tree_1', x: 68, z: -66, scale: 0.98 },
  { id: 'apple_tree_2', x: 92, z: -56, scale: 1.08 },
  { id: 'apple_tree_3', x: 104, z: -44, scale: 1.0 },
  // Row 2 (Mid Blossom Orchard flanking Cider Press 86,-86 with wide breathing room)
  { id: 'apple_tree_4', x: 58, z: -82, scale: 1.02 },
  { id: 'apple_tree_5', x: 70, z: -96, scale: 1.12 },
  { id: 'apple_tree_6', x: 102, z: -86, scale: 0.98 },
  { id: 'apple_tree_7', x: 124, z: -86, scale: 1.06 },
  // Row 3 (Upper Northern Orchard terraces stretching out into outer NE!)
  { id: 'apple_tree_8', x: 64, z: -112, scale: 1.08 },
  { id: 'apple_tree_9', x: 84, z: -114, scale: 1.02 },
  { id: 'apple_tree_10', x: 104, z: -112, scale: 1.1 },
  { id: 'apple_tree_11', x: 124, z: -112, scale: 1.0 },
  // Row 4 (Outer Eastern Orchard vistas)
  { id: 'apple_tree_12', x: 138, z: -52, scale: 0.98 },
  { id: 'apple_tree_13', x: 142, z: -74, scale: 1.06 },
  { id: 'apple_tree_14', x: 140, z: -94, scale: 1.04 },
  { id: 'apple_tree_15', x: 112, z: -130, scale: 1.08 },
];

export interface LandChestDef {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  z: number;
  rotY: number;
  reward: QuestCost;
  xpReward: number;
  scoreReward: number;
}

export const LAND_CHESTS: LandChestDef[] = [
  { id: 'chest_village_south', name: 'Cloverfield Trail Chest', region: 'village', x: -10.5, z: 42.5, rotY: 0.4, reward: { carrots: 6, clovers: 2 }, xpReward: 45, scoreReward: 150 },
  { id: 'chest_meadow_barn', name: 'Red Barn Hayloft Chest', region: 'meadows', x: 94.0, z: 42.0, rotY: -0.6, reward: { carrots: 8, berries: 4 }, xpReward: 55, scoreReward: 180 },
  { id: 'chest_meadow_cottage', name: 'Buttercup Porch Chest', region: 'meadows', x: 126.0, z: 24.0, rotY: 1.2, reward: { goldenCarrots: 1, clovers: 3 }, xpReward: 70, scoreReward: 220 },
  { id: 'chest_meadow_south', name: 'Sunflower Glade Chest', region: 'meadows', x: 86.0, z: 86.0, rotY: 0.8, reward: { carrots: 10, berries: 3 }, xpReward: 60, scoreReward: 200 },
  { id: 'chest_woods_log', name: 'Hollow Log Stash', region: 'woods', x: -64.0, z: -42.0, rotY: -0.4, reward: { mushrooms: 5, clovers: 2 }, xpReward: 55, scoreReward: 180 },
  { id: 'chest_woods_deep', name: 'Deep Grove Reliquary', region: 'woods', x: -86.0, z: -78.0, rotY: 0.9, reward: { goldenCarrots: 1, mushrooms: 4 }, xpReward: 75, scoreReward: 240 },
  { id: 'chest_orchard_north', name: 'Orchard Cider Chest', region: 'orchard', x: 106.0, z: -62.0, rotY: -0.8, reward: { apples: 6, berries: 4 }, xpReward: 65, scoreReward: 210 },
  { id: 'chest_orchard_hill', name: 'Windmill Crest Chest', region: 'orchard', x: 86.0, z: -98.0, rotY: 0.3, reward: { goldenCarrots: 1, apples: 4 }, xpReward: 75, scoreReward: 230 },
  { id: 'chest_ridge_west', name: 'West River Bluff Chest', region: 'ridge', x: -102.0, z: 46.0, rotY: 1.5, reward: { clovers: 4, mushrooms: 4 }, xpReward: 65, scoreReward: 210 },
  { id: 'chest_ridge_chalet', name: 'Alpine Chalet Chest', region: 'ridge', x: -116.0, z: 118.0, rotY: 0.5, reward: { goldenCarrots: 2, clovers: 3 }, xpReward: 85, scoreReward: 280 },
  { id: 'chest_pinecrest_dock', name: 'Pinecrest Cabin Trunk', region: 'mountain', x: -146.0, z: -124.0, rotY: -0.7, reward: { goldenCarrots: 1, apples: 5 }, xpReward: 80, scoreReward: 260 },
  { id: 'chest_far_west', name: 'Far-Bank Explorer Chest', region: 'woods', x: -108.0, z: -26.0, rotY: 0.2, reward: { carrots: 12, goldenCarrots: 1 }, xpReward: 80, scoreReward: 250 },
  // 8 Outer Borderland Rim Treasure Chests (20 total, safely within Firestore limits)
  { id: 'chest_rim_nw', name: 'Alpine Summit Strongbox', region: 'mountain', x: -178.0, z: -90.0, rotY: 0.5, reward: { goldenCarrots: 2, mushrooms: 5 }, xpReward: 105, scoreReward: 340 },
  { id: 'chest_rim_n', name: 'Crystal Shrine Coffer', region: 'mountain', x: -12.0, z: -194.0, rotY: -0.3, reward: { goldenCarrots: 2, clovers: 5 }, xpReward: 105, scoreReward: 340 },
  { id: 'chest_rim_ne', name: 'Pagoda Blossom Chest', region: 'orchard', x: 136.0, z: -150.0, rotY: -0.9, reward: { apples: 8, goldenCarrots: 1, berries: 5 }, xpReward: 100, scoreReward: 320 },
  { id: 'chest_rim_e', name: 'Kite Cliff Windbox', region: 'orchard', x: 194.0, z: -22.0, rotY: -1.4, reward: { carrots: 16, goldenCarrots: 1, clovers: 4 }, xpReward: 100, scoreReward: 320 },
  { id: 'chest_rim_se', name: 'Lighthouse Keeper Trunk', region: 'meadows', x: 192.0, z: 72.0, rotY: -2.0, reward: { goldenCarrots: 2, berries: 6 }, xpReward: 110, scoreReward: 350 },
  { id: 'chest_rim_s', name: 'Sun-Circle Relic Chest', region: 'meadows', x: 40.0, z: 192.0, rotY: 2.8, reward: { carrots: 18, goldenCarrots: 2 }, xpReward: 110, scoreReward: 350 },
  { id: 'chest_rim_sw', name: 'Meteor Stardust Vault', region: 'ridge', x: -136.0, z: 152.0, rotY: 1.9, reward: { goldenCarrots: 2, mushrooms: 6 }, xpReward: 115, scoreReward: 360 },
  { id: 'chest_rim_w', name: 'Redwood Lookout Satchel', region: 'woods', x: -196.0, z: 28.0, rotY: 1.1, reward: { carrots: 15, apples: 6, goldenCarrots: 1 }, xpReward: 105, scoreReward: 340 },
];

export interface FarmAnimalDef {
  id: string;
  name: string;
  kind: 'cow' | 'sheep' | 'chicken' | 'pig' | 'horse' | 'goat' | 'duck';
  x: number;
  z: number;
  rotY: number;
  soundHint: string;
}

export const MEADOW_HAY_COORDS: Array<[number, number, number]> = [
  [74, 32, 0.3],
  [77, 45, 1.1],
  [92, 30, -0.5],
  [54, 42, 0.7],
  [68, 52, 0.2],
  [109, 53, -0.8],
  [48, 66, 0.45],
  [82, 74, 1.4],
  [108, 28, 0.5],
];

export const FARM_ANIMALS: FarmAnimalDef[] = [
  { id: 'animal_cow_bella', name: 'Bella the Cow', kind: 'cow', x: 71.0, z: 43.0, rotY: 0.8, soundHint: 'Mooo!' },
  { id: 'animal_cow_clover', name: 'Clover the Calf', kind: 'cow', x: 87.5, z: 14.5, rotY: -1.1, soundHint: 'Mooo!' },
  { id: 'animal_sheep_cotton', name: 'Cotton the Sheep', kind: 'sheep', x: 69.5, z: 34.0, rotY: 1.4, soundHint: 'Baaa!' },
  { id: 'animal_sheep_cloud', name: 'Cloud the Lamb', kind: 'sheep', x: 112.5, z: 35.0, rotY: -0.6, soundHint: 'Baaa!' },
  { id: 'animal_chicken_peep', name: 'Peep the Hen', kind: 'chicken', x: 73.5, z: 35.5, rotY: 0.3, soundHint: 'Cluck cluck!' },
  { id: 'animal_chicken_sunny', name: 'Sunny the Chick', kind: 'chicken', x: 75.0, z: 56.0, rotY: 2.1, soundHint: 'Cheep!' },
  { id: 'animal_chicken_henny', name: 'Henny Penny', kind: 'chicken', x: 111.5, z: 26.5, rotY: -0.9, soundHint: 'Bawk bawk!' },
  { id: 'animal_pig_rosie', name: 'Rosie the Piglet', kind: 'pig', x: 90.0, z: 50.5, rotY: -2.2, soundHint: 'Oink oink!' },
  // Buttercup Farm rideable horses, goats & pond ducks (strictly separated from all Hop Dash gates & stalls!)
  // Both horses neatly inside the Horse Corral facing NORTH straight out the wide exit toward the Arena!
  { id: 'animal_horse_maple', name: 'Maple the Pony', kind: 'horse', x: 125.5, z: 2.5, rotY: Math.PI, soundHint: 'Neigh!' },
  { id: 'animal_horse_chestnut', name: 'Chestnut the Shire', kind: 'horse', x: 130.5, z: 2.5, rotY: Math.PI, soundHint: 'Whinny!' },
  { id: 'animal_goat_bramble', name: 'Bramble the Billy Goat', kind: 'goat', x: 103.5, z: 11.5, rotY: 0.9, soundHint: 'Meeeh!' },
  { id: 'animal_goat_clover', name: 'Sprout the Kid Goat', kind: 'goat', x: 109.5, z: 7.5, rotY: -1.4, soundHint: 'Baa-bleat!' },
  { id: 'animal_duck_puddles', name: 'Puddles the Duck', kind: 'duck', x: 127.5, z: 33.5, rotY: 0.5, soundHint: 'Quack quack!' },
  { id: 'animal_duck_quackers', name: 'Quackers the Duckling', kind: 'duck', x: 136.0, z: 39.5, rotY: -1.8, soundHint: 'Quack!' },
  { id: 'animal_pig_truffle', name: 'Truffle the Spotted Pig', kind: 'pig', x: 88.5, z: 25.5, rotY: 1.7, soundHint: 'Snort oink!' },
  { id: 'animal_rooster_barnaby', name: 'Barnaby the Rooster', kind: 'chicken', x: 73.5, z: 48.0, rotY: -0.4, soundHint: 'Cock-a-doodle-doo!' },
  // Expanded open-farmland herd spread across Northern, Eastern, and Southern Buttercup Meadows pastures
  { id: 'animal_cow_buttercup', name: 'Buttercup the Dairy Cow', kind: 'cow', x: 64.0, z: -4.0, rotY: 0.65, soundHint: 'Moooo!' },
  { id: 'animal_sheep_daisy', name: 'Daisy the Merino Sheep', kind: 'sheep', x: 76.0, z: -10.0, rotY: -0.8, soundHint: 'Baaa!' },
  { id: 'animal_goat_pip', name: 'Pip the Meadow Goat', kind: 'goat', x: 92.0, z: -14.0, rotY: 1.2, soundHint: 'Meeeh!' },
  { id: 'animal_chicken_nugget', name: 'Nugget the Bantam Hen', kind: 'chicken', x: 56.0, z: 10.0, rotY: -0.45, soundHint: 'Cluck cluck!' },
  { id: 'animal_cow_moochi', name: 'Moochi the Spotted Cow', kind: 'cow', x: 95.0, z: 6.0, rotY: 2.3, soundHint: 'Mooo!' },
  { id: 'animal_sheep_woolly', name: 'Woolly the Fluff Ram', kind: 'sheep', x: 144.0, z: 18.0, rotY: -1.6, soundHint: 'Baaa!' },
  { id: 'animal_pig_waffles', name: 'Waffles the Farm Pig', kind: 'pig', x: 138.0, z: 52.0, rotY: 0.4, soundHint: 'Oink oink!' },
  { id: 'animal_duck_waddles', name: 'Waddles the Mallard', kind: 'duck', x: 126.0, z: 44.0, rotY: -2.1, soundHint: 'Quack quack!' },
  { id: 'animal_chicken_cluckers', name: 'Cluckers the Red Rooster', kind: 'chicken', x: 146.0, z: 44.0, rotY: 1.9, soundHint: 'Cock-a-doodle-doo!' },
  { id: 'animal_cow_marigold', name: 'Marigold the Pasture Cow', kind: 'cow', x: 72.0, z: 114.0, rotY: -0.5, soundHint: 'Mooo!' },
  { id: 'animal_sheep_marshmallow', name: 'Marshmallow the Lamb', kind: 'sheep', x: 86.0, z: 126.0, rotY: 1.1, soundHint: 'Baaa!' },
  { id: 'animal_goat_biscuit', name: 'Biscuit the Pygmy Goat', kind: 'goat', x: 58.0, z: 132.0, rotY: 0.3, soundHint: 'Baa-bleat!' },
  { id: 'animal_pig_snuffles', name: 'Snuffles the Truffle Pig', kind: 'pig', x: 102.0, z: 142.0, rotY: -1.4, soundHint: 'Snort oink!' },
  { id: 'animal_horse_cloverfield', name: 'Clover the Meadow Pony', kind: 'horse', x: 66.0, z: 148.0, rotY: 0.4, soundHint: 'Neigh!' },
  { id: 'animal_cow_honeybell', name: 'Honeybell the Jersey Cow', kind: 'cow', x: 168.0, z: 68.0, rotY: -2.4, soundHint: 'Moooo!' },
  { id: 'animal_sheep_puff', name: 'Puff the Meadow Sheep', kind: 'sheep', x: 180.0, z: 72.0, rotY: 1.6, soundHint: 'Baaa!' },
  { id: 'animal_chicken_dottie', name: 'Dottie the Speckled Hen', kind: 'chicken', x: 158.0, z: 82.0, rotY: -0.7, soundHint: 'Bawk bawk!' },
  { id: 'animal_goat_acorn', name: 'Acorn the Sunbeam Goat', kind: 'goat', x: 174.0, z: 104.0, rotY: 2.5, soundHint: 'Meeeh!' },
];

export const LANDMARKS: LandmarkDef[] = [
  {
    id: 'home_burrow',
    name: 'Your Home Burrow',
    region: 'village',
    x: 0,
    z: 30,
    radius: 10.0,
    xpReward: 75,
    description: 'Home sweet burrow, nestled into a mossy clover hill with a warm lantern, mailbox, and your very own garden.',
    interactHint: 'Step onto the mat to enter your cozy burrow',
  },
  {
    id: 'village_square',
    name: 'Cloverfield Square',
    region: 'village',
    x: 0,
    z: -7,
    radius: 15,
    xpReward: 50,
    description: 'The spacious sunlit heart of Cloverfield Village framed by the Delivery Market, Carpenter Workshop, and Brigade Arena.',
  },
  {
    id: 'brook_bridge',
    name: 'Babbling Brook Bridge',
    region: 'meadows',
    x: BRIDGE_X,
    z: BRIDGE_Z,
    radius: 7.5,
    xpReward: 50,
    description: 'An arched timber bridge linking Cloverfield Village to the sunny meadows.',
  },
  {
    id: 'carrot_patch',
    name: 'Sunny Carrot Gardens',
    region: 'meadows',
    x: 46,
    z: 10,
    radius: 10,
    xpReward: 50,
    description: 'Rows of freshly tended garden beds overflowing with crisp orange carrots.',
  },
  {
    id: 'sunflower_overlook',
    name: 'Buttercup Hill Overlook',
    region: 'meadows',
    x: 66,
    z: 24,
    radius: 11,
    xpReward: 75,
    description: 'A breezy hilltop carpeted in buttercups with a view across the whole valley.',
  },
  {
    id: 'whispering_edge',
    name: 'Whispering Woods Gate',
    region: 'woods',
    x: -36,
    z: -50,
    radius: 11,
    xpReward: 75,
    description: 'Towering mossy pines and giant glowing mushrooms mark the edge of Whispering Woods.',
  },
  {
    id: 'blossom_orchard',
    name: 'Blossom Orchard Bridge',
    region: 'orchard',
    x: NORTH_BRIDGE_X + 6,
    z: NORTH_BRIDGE_Z,
    radius: 10,
    xpReward: 75,
    description: 'Pink cherry-blossom petals drift across the northern brook crossing.',
  },
  {
    id: 'windmill_mill',
    name: 'Old Windmill Millhouse',
    region: 'orchard',
    x: 78,
    z: -42,
    radius: 11,
    xpReward: 90,
    description: 'A turning countryside windmill and warm timber millhouse smelling of cinnamon.',
  },
  {
    id: 'starlight_trail',
    name: 'Starlight Ridge Trail',
    region: 'ridge',
    x: -32,
    z: 38,
    radius: 10,
    xpReward: 75,
    description: 'A breezy mountain path lined with lavender wildflowers and crystal lanterns.',
  },
  {
    id: 'observatory_peak',
    name: "Barnaby's Observatory Peak",
    region: 'ridge',
    x: -54,
    z: 62,
    radius: 11,
    xpReward: 100,
    description: 'High atop Starlight Ridge stands Barnaby’s cozy stargazing cottage.',
  },
  {
    id: 'toads_tackle',
    name: "Toad's Tackle & Boat Shop",
    region: 'village',
    x: TOAD_TACKLE_POS.x,
    z: TOAD_TACKLE_POS.z,
    radius: 10,
    xpReward: 75,
    description: 'Cloverfield’s waterfront boathouse for boat paints, flags, decorations, and upcoming fishing gear!',
  },
  {
    id: 'apple_orchard',
    name: 'Sunny Apple Orchard',
    region: 'orchard',
    x: 68,
    z: -67,
    radius: 14,
    xpReward: 80,
    description: 'Rows of crisp red apple trees brimming with harvestable wooden apple baskets.',
  },
  {
    id: 'pinecrest_town',
    name: 'Pinecrest Mountain Town',
    region: 'mountain',
    x: PINECREST_TOWN_POS.x,
    z: PINECREST_TOWN_POS.z,
    radius: 22,
    xpReward: 120,
    description: 'A chill alpine lakeside village nestled by Pinecrest Lake with cozy cabins and boardwalk docks.',
  },
  {
    id: 'highland_waterfall',
    name: 'Highland Waterfall',
    region: 'mountain',
    x: WATERFALL_START_POS.x,
    z: WATERFALL_START_POS.z,
    radius: 14,
    xpReward: 95,
    description: 'Where the Bramble River tumbles out of the northern peaks — starting gate of the River Race!',
  },
  {
    id: 'mushroom_tunnel',
    name: 'Glowing Mushroom Tunnel',
    region: 'woods',
    x: -32,
    z: -74,
    radius: 14,
    xpReward: 95,
    description: 'A luminous mossy river cavern glittering with glowing mushrooms and hidden golden rings.',
  },
  {
    id: 'river_island',
    name: 'Bramble River Island',
    region: 'meadows',
    x: RIVER_ISLAND_POS.x,
    z: RIVER_ISLAND_POS.z,
    radius: 10,
    xpReward: 110,
    description: 'A peaceful grassy islet surrounded by deep water — reachable by boat!',
  },
  {
    id: 'meadow_barn',
    name: 'Buttercup Red Barn & Farm',
    region: 'meadows',
    x: MEADOW_BARN_POS.x,
    z: MEADOW_BARN_POS.z,
    radius: 14,
    xpReward: 90,
    description: 'A bustling countryside red barn with friendly cows, fluffy sheep, chickens, and cozy indoor farm chores!',
    interactHint: 'Step up to the red barn doors to head inside',
  },
  {
    id: 'meadow_cottage',
    name: 'Buttercup Flower Cottage',
    region: 'meadows',
    x: MEADOW_COTTAGE_POS.x,
    z: MEADOW_COTTAGE_POS.z,
    radius: 12,
    xpReward: 95,
    description: 'A sunlit eastern meadow cottage surrounded by towering sunflowers and wildflowers.',
    interactHint: 'Step onto the welcome mat to explore inside',
  },
  {
    id: 'ridge_chalet',
    name: 'Starlight Alpine Chalet',
    region: 'ridge',
    x: RIDGE_CHALET_POS.x,
    z: RIDGE_CHALET_POS.z,
    radius: 13,
    xpReward: 110,
    description: 'A warm mountain lodge overlooking the western canyons and Bramble River bend.',
    interactHint: 'Step onto the porch mat to warm up inside',
  },
  {
    id: 'sunbeam_lake',
    name: 'Sunbeam Mirror Lake',
    region: 'meadows',
    x: SUNBEAM_LAKE_CENTER.x,
    z: SUNBEAM_LAKE_CENTER.z,
    radius: 28,
    xpReward: 115,
    description: 'A sunlit emerald-blue lakeside haven fed by Sunbeam Creek, with wide sandy shores, lily coves, and trophy fish!',
    interactHint: 'Cast your fishing rod from any shore or the wooden pier',
  },
  {
    id: 'meadow_apiary',
    name: 'Buttercup Honeybee Apiary',
    region: 'meadows',
    x: 56,
    z: -8,
    radius: 10,
    xpReward: 70,
    description: 'Striped wooden beehives humming with friendly meadow bees and a wildflower honey press.',
    interactHint: 'Harvest golden honey jars right from the hive bench',
  },
  {
    id: 'meadow_ring_toss',
    name: 'Carrot-Hoop Toss Carnival',
    region: 'meadows',
    x: 78,
    z: 18,
    radius: 11,
    xpReward: 75,
    description: 'A cheerful striped meadow carnival booth with giant wooden carrot pegs for hoop-tossing!',
    interactHint: 'Play Carrot-Hoop Toss for bonus carrots & XP',
  },
  {
    id: 'meadow_pumpkin_patch',
    name: 'Scarecrow Pumpkin Patch',
    region: 'meadows',
    x: 116,
    z: 48,
    radius: 12,
    xpReward: 80,
    description: 'A sunny harvest patch guarded by a smiling bunny-eared scarecrow and giant bouncy pumpkins.',
    interactHint: 'Bounce on the giant prize pumpkin!',
  },
  {
    id: 'outskirt_balloon',
    name: 'Starlight Hot Air Balloon Pad',
    region: 'ridge',
    x: -144,
    z: 92,
    radius: 13,
    xpReward: 95,
    description: 'A colorful tethered hot air balloon moored on the breezy southwestern overlook.',
    interactHint: 'Fire the burner to lift the balloon skyward!',
  },
  {
    id: 'outskirt_fairy_ring',
    name: 'Whispering Fairy Music Ring',
    region: 'woods',
    x: -144,
    z: -66,
    radius: 12,
    xpReward: 90,
    description: 'Seven musical pastel toadstools arranged around a sparkling crystal woodland harp.',
    interactHint: 'Play the musical fairy toadstool melody',
  },
  {
    id: 'outskirt_cider_stand',
    name: 'Orchard Cider & Harvest Stand',
    region: 'orchard',
    x: 140,
    z: -96,
    radius: 12,
    xpReward: 90,
    description: 'A rustic orchard press stand stocked with oak cider barrels and sparkling apple mugs.',
    interactHint: 'Pour a sparkling mug of fresh apple cider',
  },
  {
    id: 'outskirt_campfire_lookout',
    name: 'Pinecrest Marshmallow Lookout',
    region: 'mountain',
    x: 20,
    z: -140,
    radius: 13,
    xpReward: 95,
    description: 'A northern ridge firepit with cozy log benches, marshmallow sticks, and valley views.',
    interactHint: 'Roast a golden marshmallow over the dancing flames',
  },
  {
    id: 'outskirt_sandcastle_cove',
    name: 'Sunbeam Sandcastle Cove',
    region: 'meadows',
    x: 148,
    z: 136,
    radius: 13,
    xpReward: 95,
    description: 'A warm sunny cove with a striped beach umbrella and a towering buildable sandcastle!',
    interactHint: 'Build and upgrade the 3-tier sandcastle tower',
  },
  {
    id: 'farm_bunny_hut',
    name: 'Buttercup Farm Bunny Hut',
    region: 'meadows',
    x: FARM_BUNNY_HUT_POS.x,
    z: FARM_BUNNY_HUT_POS.z,
    radius: 11,
    xpReward: 90,
    description: 'A cozy carrot-roofed farmhouse sanctuary where rescued bunnies beyond the 20 downtown residents relax and snack!',
    interactHint: 'Say hello to the bunnies living inside the Farm Bunny Hut',
  },
  // 8 New Outer Borderland Landmarks populating the far edges of Bunnyburrow!
  {
    id: 'border_alpine_gazebo',
    name: 'Alpine Summit Spyglass Gazebo',
    region: 'mountain',
    x: -168,
    z: -102,
    radius: 14,
    xpReward: 120,
    description: 'A timber lookout gazebo perched on the northwest mountain rim with a gleaming brass spyglass.',
    interactHint: 'Peer through the brass summit spyglass',
  },
  {
    id: 'border_crystal_shrine',
    name: 'Northern Crystal Chime Shrine',
    region: 'mountain',
    x: -24,
    z: -188,
    radius: 14,
    xpReward: 120,
    description: 'A serene stone arch framing glowing turquoise alpine crystals at the northernmost edge of the valley.',
    interactHint: 'Chime the resonating alpine crystals',
  },
  {
    id: 'border_koi_pagoda',
    name: 'Blossom Koi Pagoda',
    region: 'orchard',
    x: 122,
    z: -158,
    radius: 14,
    xpReward: 120,
    description: 'A tiered vermilion-and-gold cherry blossom pagoda overlooking a tranquil lotus stone basin.',
    interactHint: 'Light the floating pagoda lanterns',
  },
  {
    id: 'border_kite_cliffs',
    name: 'Breezy Kite-Flying Cliffs',
    region: 'orchard',
    x: 188,
    z: -36,
    radius: 14,
    xpReward: 115,
    description: 'Windy eastern bluffs decked with colorful ribbon streamers and launch reels for giant bunny kites!',
    interactHint: 'Launch a giant fluttering ribbon kite!',
  },
  {
    id: 'border_sunbeam_lighthouse',
    name: 'Sunbeam Rim Lighthouse',
    region: 'meadows',
    x: 184,
    z: 86,
    radius: 14,
    xpReward: 125,
    description: 'A cheerful red-and-cream striped countryside lighthouse spinning a golden sunbeam over the eastern hills.',
    interactHint: 'Supercharge the spinning lighthouse beam!',
  },
  {
    id: 'border_sun_circle',
    name: 'Ancient Stone Sun-Circle',
    region: 'meadows',
    x: 26,
    z: 188,
    radius: 15,
    xpReward: 125,
    description: 'Mossy carved standing stones encircling a glowing golden sundial on the far southern downs.',
    interactHint: 'Activate the Golden Sundial Blessing!',
  },
  {
    id: 'border_meteor_crater',
    name: 'Starlight Meteor Crater',
    region: 'ridge',
    x: -124,
    z: 162,
    radius: 15,
    xpReward: 130,
    description: 'A sparkling amethyst crater where a friendly shooting star landed, floating violet geodes in midair!',
    interactHint: 'Scoop shimmering shooting-star dust!',
  },
  {
    id: 'border_redwood_lookout',
    name: 'Redwood Treehouse Lookout',
    region: 'woods',
    x: -190,
    z: 16,
    radius: 14,
    xpReward: 125,
    description: 'A towering ancient redwood trunk wrapped in a wooden lookout deck, rope pulley, and brass ranger bell.',
    interactHint: 'Ring the Redwood Ranger Bell!',
  },
  {
    id: 'mechanic_shop',
    name: 'Wrench & Whiskers Garage',
    region: 'village',
    x: MECHANIC_SHOP_POS.x,
    z: MECHANIC_SHOP_POS.z,
    radius: 11,
    xpReward: 85,
    description: 'A cheerful downtown bunny mechanic shop with a spinning golden wrench where you can upgrade and summon themed cars!',
    interactHint: 'Open the Mechanic Shop to upgrade or summon themed cars',
  },
  {
    id: 'mushroom_glade',
    name: 'Toadstool Hop Glade',
    region: 'woods',
    x: -94.0,
    z: -13.5,
    radius: 15,
    xpReward: 95,
    description: 'A mossy Whispering Woods clearing filled with giant bouncy polka-dot toadstools for a timed mushroom-hopping mini-course!',
    interactHint: 'Step through the Toadstool Arch to start the Mushroom Hop course',
  },
];

export interface OutdoorActivitySpotDef {
  id:
    | 'meadow_apiary'
    | 'meadow_ring_toss'
    | 'meadow_pumpkin_patch'
    | 'outskirt_balloon'
    | 'outskirt_fairy_ring'
    | 'outskirt_cider_stand'
    | 'outskirt_campfire_lookout'
    | 'outskirt_sandcastle_cove'
    | 'farm_tractor'
    | 'border_alpine_gazebo'
    | 'border_crystal_shrine'
    | 'border_koi_pagoda'
    | 'border_kite_cliffs'
    | 'border_sunbeam_lighthouse'
    | 'border_sun_circle'
    | 'border_meteor_crater'
    | 'border_redwood_lookout';
  name: string;
  actionLabel: string;
  region: RegionId;
  x: number;
  z: number;
  rotY: number;
  interactRadius: number;
  colliderRadius: number;
}

export const OUTDOOR_ACTIVITY_SPOTS: OutdoorActivitySpotDef[] = [
  {
    id: 'meadow_apiary',
    name: 'Buttercup Honeybee Apiary',
    actionLabel: 'Harvest Golden Honey',
    region: 'meadows',
    x: 58,
    z: -26,
    rotY: -0.4,
    interactRadius: 5.4,
    colliderRadius: 2.2,
  },
  {
    id: 'meadow_ring_toss',
    name: 'Carrot-Hoop Toss Booth',
    actionLabel: 'Play Carrot-Hoop Toss!',
    region: 'meadows',
    x: 78,
    z: 18,
    rotY: -0.75,
    interactRadius: 5.8,
    colliderRadius: 2.4,
  },
  {
    id: 'meadow_pumpkin_patch',
    name: 'Giant Pumpkin Patch',
    actionLabel: 'Bounce on Giant Pumpkin!',
    region: 'meadows',
    x: 116,
    z: 48,
    rotY: -1.1,
    interactRadius: 5.6,
    colliderRadius: 2.1,
  },
  {
    id: 'outskirt_balloon',
    name: 'Hot Air Balloon Pad',
    actionLabel: 'Fire Balloon Burner!',
    region: 'ridge',
    x: -144,
    z: 92,
    rotY: 0.6,
    interactRadius: 6.4,
    colliderRadius: 2.3,
  },
  {
    id: 'outskirt_fairy_ring',
    name: 'Fairy Music Ring',
    actionLabel: 'Play Fairy Melody',
    region: 'woods',
    x: -144,
    z: -66,
    rotY: 0.35,
    interactRadius: 5.8,
    colliderRadius: 1.5,
  },
  {
    id: 'outskirt_cider_stand',
    name: 'Orchard Cider Stand',
    actionLabel: 'Pour Sparkling Cider',
    region: 'orchard',
    x: 152,
    z: -106,
    rotY: -2.2,
    interactRadius: 5.6,
    colliderRadius: 2.3,
  },
  {
    id: 'outskirt_campfire_lookout',
    name: 'Marshmallow Lookout',
    actionLabel: 'Roast Marshmallow',
    region: 'mountain',
    x: 20,
    z: -140,
    rotY: 0.1,
    interactRadius: 5.8,
    colliderRadius: 1.7,
  },
  {
    id: 'outskirt_sandcastle_cove',
    name: 'Sunbeam Sandcastle Cove',
    actionLabel: 'Build Sandcastle Tower!',
    region: 'meadows',
    x: 148,
    z: 136,
    rotY: -2.5,
    interactRadius: 6.0,
    colliderRadius: 2.2,
  },
  // Buttercup Farm Drivable Red Tractor
  {
    id: 'farm_tractor',
    name: 'Buttercup Red Farm Tractor',
    actionLabel: 'Drive Red Farm Tractor!',
    region: 'meadows',
    x: FARM_TRACTOR_POS.x,
    z: FARM_TRACTOR_POS.z,
    rotY: -0.65,
    interactRadius: 5.8,
    colliderRadius: 0,
  },
  // 8 Borderland Activity Spots
  {
    id: 'border_alpine_gazebo',
    name: 'Alpine Summit Gazebo',
    actionLabel: 'Peer Through Spyglass',
    region: 'mountain',
    x: -168,
    z: -102,
    rotY: 0.65,
    interactRadius: 6.2,
    colliderRadius: 2.5,
  },
  {
    id: 'border_crystal_shrine',
    name: 'Crystal Chime Shrine',
    actionLabel: 'Chime Alpine Crystals',
    region: 'mountain',
    x: -24,
    z: -188,
    rotY: 0.12,
    interactRadius: 6.2,
    colliderRadius: 2.3,
  },
  {
    id: 'border_koi_pagoda',
    name: 'Blossom Koi Pagoda',
    actionLabel: 'Light Pagoda Lanterns',
    region: 'orchard',
    x: 122,
    z: -158,
    rotY: -0.6,
    interactRadius: 6.4,
    colliderRadius: 2.8,
  },
  {
    id: 'border_kite_cliffs',
    name: 'Kite-Flying Cliffs',
    actionLabel: 'Launch Giant Bunny Kite!',
    region: 'orchard',
    x: 188,
    z: -36,
    rotY: -1.45,
    interactRadius: 6.0,
    colliderRadius: 1.9,
  },
  {
    id: 'border_sunbeam_lighthouse',
    name: 'Sunbeam Rim Lighthouse',
    actionLabel: 'Supercharge Beacon Beam!',
    region: 'meadows',
    x: 184,
    z: 86,
    rotY: -2.1,
    interactRadius: 6.6,
    colliderRadius: 2.9,
  },
  {
    id: 'border_sun_circle',
    name: 'Ancient Stone Sun-Circle',
    actionLabel: 'Activate Sundial Blessing',
    region: 'meadows',
    x: 26,
    z: 188,
    rotY: 3.0,
    interactRadius: 6.5,
    colliderRadius: 1.6,
  },
  {
    id: 'border_meteor_crater',
    name: 'Starlight Meteor Crater',
    actionLabel: 'Scoop Shooting-Star Dust',
    region: 'ridge',
    x: -124,
    z: 162,
    rotY: 2.2,
    interactRadius: 6.5,
    colliderRadius: 1.9,
  },
  {
    id: 'border_redwood_lookout',
    name: 'Redwood Treehouse Lookout',
    actionLabel: 'Ring Redwood Ranger Bell',
    region: 'woods',
    x: -190,
    z: 16,
    rotY: 1.5,
    interactRadius: 6.6,
    colliderRadius: 2.9,
  },
];

export const BUILDINGS: BuildingPlacement[] = [
  {
    id: 'player_burrow',
    kind: 'burrow',
    x: 0,
    z: 22,
    rotation: Math.PI,
    scale: 1.05,
    label: 'Home Burrow',
  },
  {
    id: 'poppy_cottage',
    kind: 'cottage',
    x: -64.0,
    z: 2.0,
    rotation: Math.PI * 0.44,
    scale: 1,
    roofColor: '#c96f4b',
    label: "Poppy's Garden Cottage",
  },
  {
    id: 'hazel_bakery',
    kind: 'cottage',
    x: -8.0,
    z: -56.0,
    rotation: -Math.PI * 0.08,
    scale: 1.05,
    roofColor: '#b55650',
    label: "Hazel's Bakery",
  },
  {
    id: 'oliver_cottage',
    kind: 'cottage',
    x: -46.0,
    z: -38.0,
    rotation: Math.PI * 0.24,
    scale: 0.95,
    roofColor: '#568c69',
    label: "Oliver's Den",
  },
  {
    id: 'millhouse_loft',
    kind: 'cottage',
    x: 74,
    z: -44,
    rotation: -Math.PI * 0.72,
    scale: 1.05,
    roofColor: '#d47c4a',
    label: 'Windmill Millhouse',
  },
  {
    id: 'starlight_observatory',
    kind: 'cottage',
    x: -54,
    z: 62,
    rotation: Math.PI * 0.72,
    scale: 1.05,
    roofColor: '#5a6cb5',
    label: "Barnaby's Observatory",
  },
  {
    id: 'market_stall',
    kind: 'stall',
    x: -24.0,
    z: -52.0,
    rotation: 0.12,
    scale: 1,
  },
  {
    id: 'village_well',
    kind: 'well',
    x: 0,
    z: -7,
    rotation: 0,
    scale: 1,
  },
  {
    id: 'village_signpost',
    kind: 'signpost',
    x: -9.0,
    z: -15.0,
    rotation: 0.35,
    scale: 1,
  },
  {
    id: 'order_board',
    kind: 'order_board',
    x: ORDER_BOARD_POS.x,
    z: ORDER_BOARD_POS.z,
    rotation: -Math.PI * 0.44,
    scale: 1,
  },
  {
    id: 'regrow_bell',
    kind: 'regrow_bell',
    x: REGROW_BELL_POS.x,
    z: REGROW_BELL_POS.z,
    rotation: 0.45,
    scale: 1,
  },
  // All Dual-Location Mini-Game Arcade Booths (1 Downtown Arcade Row + 1 Map-Side Related Activity)
  ...ARCADE_BOOTH_LOCATIONS.map((booth) => ({
    id: booth.id,
    kind: booth.buildingKind,
    x: booth.x,
    z: booth.z,
    rotation: booth.rotation,
    scale: 1,
    label: booth.label,
  })),
  {
    id: 'distant_windmill',
    kind: 'windmill',
    x: WINDMILL_POS.x,
    z: WINDMILL_POS.z,
    rotation: -0.6,
    scale: 1.35,
  },
  {
    id: 'meadow_cottage',
    kind: 'cottage',
    x: MEADOW_COTTAGE_POS.x,
    z: MEADOW_COTTAGE_POS.z,
    rotation: -Math.PI * 0.52,
    scale: 1.0,
    roofColor: '#e09b3d',
    label: 'Buttercup Cottage',
  },
  {
    id: 'ridge_chalet',
    kind: 'cottage',
    x: RIDGE_CHALET_POS.x,
    z: RIDGE_CHALET_POS.z,
    rotation: Math.PI * 0.78,
    scale: 1.06,
    roofColor: '#4e6c96',
    label: 'Starlight Chalet',
  },
];

function getBuildingDoorWorld(b: BuildingPlacement, localDoorZ: number) {
  const s = b.scale ?? 1;
  const x = b.x + Math.sin(b.rotation) * localDoorZ * s;
  const z = b.z + Math.cos(b.rotation) * localDoorZ * s;
  return { x, z };
}

const burrowDoor = getBuildingDoorWorld(BUILDINGS[0], 5.35);
const poppyDoor = getBuildingDoorWorld(BUILDINGS[1], 3.65);
const hazelDoor = getBuildingDoorWorld(BUILDINGS[2], 3.65);
const oliverDoor = getBuildingDoorWorld(BUILDINGS[3], 3.65);
const millhouseDoor = getBuildingDoorWorld(BUILDINGS[4], 3.65);
const observatoryDoor = getBuildingDoorWorld(BUILDINGS[5], 3.65);

const meadowCottageBuilding = BUILDINGS.find((b) => b.id === 'meadow_cottage')!;
const ridgeChaletBuilding = BUILDINGS.find((b) => b.id === 'ridge_chalet')!;
const meadowCottageDoor = getBuildingDoorWorld(meadowCottageBuilding, 3.65);
const ridgeChaletDoor = getBuildingDoorWorld(ridgeChaletBuilding, 3.65);

// Meadow Red Barn front door (rotY = -0.55, local front door at z = +3.55)
const meadowBarnDoor = {
  x: MEADOW_BARN_POS.x + Math.sin(-0.55) * 3.85,
  z: MEADOW_BARN_POS.z + Math.cos(-0.55) * 3.85,
};
// Pinecrest Lakeside Cabin 0 front porch door (matches riverWorld.ts: rotY = 0.9, scale = 1.06, door local x = -0.85, mat z = 2.95)
export const PINECREST_CABINS: Array<{ x: number; z: number; rotation: number; scale: number; openable: boolean }> = [
  { x: PINECREST_TOWN_POS.x - 4, z: PINECREST_TOWN_POS.z - 6, rotation: 0.9, scale: 1.06, openable: true },
  { x: PINECREST_TOWN_POS.x + 2, z: PINECREST_TOWN_POS.z + 9, rotation: 1.45, scale: 0.98, openable: false },
  { x: PINECREST_TOWN_POS.x - 10, z: PINECREST_TOWN_POS.z + 6, rotation: 0.6, scale: 0.94, openable: false },
];
const _pc0 = PINECREST_CABINS[0];
const pinecrestCabinDoor = {
  x: _pc0.x + (-0.85 * Math.cos(_pc0.rotation) + 3.25 * Math.sin(_pc0.rotation)) * _pc0.scale,
  z: _pc0.z + (0.85 * Math.sin(_pc0.rotation) + 3.25 * Math.cos(_pc0.rotation)) * _pc0.scale,
  yaw: _pc0.rotation,
};

export interface HouseDoorDef {
  id: string;
  name: string;
  description: string;
  outsideX: number;
  outsideZ: number;
  outsideYaw: number;
  interiorCenterX: number;
  interiorCenterZ: number;
  spawnX: number;
  spawnZ: number;
  exitDoorX: number;
  exitDoorZ: number;
  theme:
    | 'burrow'
    | 'garden'
    | 'bakery'
    | 'explorer'
    | 'millhouse'
    | 'observatory'
    | 'barn'
    | 'meadow_cottage'
    | 'cabin'
    | 'chalet'
    | 'grand_lodge';
  region: RegionId;
  /** Optional parent interior ID when this doorway lives inside another multi-room interior (e.g. Grand Hare Lodge wing rooms). */
  parentInteriorId?: string;
  /** Optional Y height of the doorway inside the parent interior (e.g. Level 1 balcony door at y=5.4). */
  outsideY?: number;
  /** Optional custom multi-level interior configuration (defaults preserve standard houses unchanged). */
  customInterior?: boolean;
  interiorHalfWidth?: number;
  interiorHalfDepth?: number;
  interiorHeight?: number;
  floorHeight?: number;
  cameraMinY?: number;
  cameraMaxY?: number;
  cameraMaxDist?: number;
  lightHeight?: number;
  lightIntensity?: number;
  lightDistance?: number;
  lightDecay?: number;
  lightColor?: number;
}

export const HOUSE_DOORS: HouseDoorDef[] = [
  {
    id: 'player_burrow',
    name: 'Your Burrow Mansion',
    description: 'A vast cozy underground bunny mansion with a grand hearth hall and diggable rooms.',
    outsideX: burrowDoor.x,
    outsideZ: burrowDoor.z,
    outsideYaw: BUILDINGS[0].rotation,
    interiorCenterX: 1400,
    interiorCenterZ: 0,
    spawnX: 1400,
    spawnZ: 13.6,
    exitDoorX: 1400,
    exitDoorZ: 16.5,
    theme: 'burrow',
    region: 'village',
    customInterior: true,
    interiorHalfWidth: 18,
    interiorHalfDepth: 18,
    interiorHeight: 12,
    floorHeight: 0,
    cameraMinY: 1.6,
    cameraMaxY: 11.4,
    cameraMaxDist: 10.6,
    lightHeight: 9.6,
    lightIntensity: 32,
    lightDistance: 68,
    lightDecay: 1.25,
    lightColor: 0xffe4b2,
  },
  {
    id: 'poppy_cottage',
    name: "Poppy's Garden Cottage",
    description: 'Sunlit potting benches, terracotta flower pots, and sweet garden aromas.',
    outsideX: poppyDoor.x,
    outsideZ: poppyDoor.z,
    outsideYaw: BUILDINGS[1].rotation,
    interiorCenterX: 440,
    interiorCenterZ: 0,
    spawnX: 440,
    spawnZ: 4.5,
    exitDoorX: 440,
    exitDoorZ: 7.8,
    theme: 'garden',
    region: 'village',
  },
  {
    id: 'hazel_bakery',
    name: "Hazel's Bakery",
    description: 'A glowing brick bread oven, warm carrot pastries, and rustic pastry tables.',
    outsideX: hazelDoor.x,
    outsideZ: hazelDoor.z,
    outsideYaw: BUILDINGS[2].rotation,
    interiorCenterX: 480,
    interiorCenterZ: 0,
    spawnX: 480,
    spawnZ: 4.5,
    exitDoorX: 480,
    exitDoorZ: 7.8,
    theme: 'bakery',
    region: 'village',
  },
  {
    id: 'oliver_cottage',
    name: "Oliver's Den",
    description: 'Maps, lanterns, compasses, and crates from adventures across the valley.',
    outsideX: oliverDoor.x,
    outsideZ: oliverDoor.z,
    outsideYaw: BUILDINGS[3].rotation,
    interiorCenterX: 520,
    interiorCenterZ: 0,
    spawnX: 520,
    spawnZ: 4.5,
    exitDoorX: 520,
    exitDoorZ: 7.8,
    theme: 'explorer',
    region: 'village',
  },
  {
    id: 'millhouse_loft',
    name: 'Windmill Millhouse',
    description: 'Warm timber flour sacks, jam kettles, and orchard harvest shelves.',
    outsideX: millhouseDoor.x,
    outsideZ: millhouseDoor.z,
    outsideYaw: BUILDINGS[4].rotation,
    interiorCenterX: 560,
    interiorCenterZ: 0,
    spawnX: 560,
    spawnZ: 4.5,
    exitDoorX: 560,
    exitDoorZ: 7.8,
    theme: 'millhouse',
    region: 'orchard',
  },
  {
    id: 'starlight_observatory',
    name: "Barnaby's Observatory",
    description: 'Brass telescopes, glowing star charts, and cozy mountain lanterns.',
    outsideX: observatoryDoor.x,
    outsideZ: observatoryDoor.z,
    outsideYaw: BUILDINGS[5].rotation,
    interiorCenterX: 600,
    interiorCenterZ: 0,
    spawnX: 600,
    spawnZ: 4.5,
    exitDoorX: 600,
    exitDoorZ: 7.8,
    theme: 'observatory',
    region: 'ridge',
  },
  {
    id: 'meadow_barn',
    name: 'Buttercup Red Barn',
    description: 'Golden hay stalls, a butter churn, warm chick coop, and harvest loft.',
    outsideX: meadowBarnDoor.x,
    outsideZ: meadowBarnDoor.z,
    outsideYaw: -0.55,
    interiorCenterX: 640,
    interiorCenterZ: 0,
    spawnX: 640,
    spawnZ: 4.5,
    exitDoorX: 640,
    exitDoorZ: 7.8,
    theme: 'barn',
    region: 'meadows',
  },
  {
    id: 'meadow_cottage',
    name: 'Buttercup Flower Cottage',
    description: 'Sunlit floral weaving table, vintage upright piano, and honey jars.',
    outsideX: meadowCottageDoor.x,
    outsideZ: meadowCottageDoor.z,
    outsideYaw: meadowCottageBuilding.rotation,
    interiorCenterX: 680,
    interiorCenterZ: 0,
    spawnX: 680,
    spawnZ: 4.5,
    exitDoorX: 680,
    exitDoorZ: 7.8,
    theme: 'meadow_cottage',
    region: 'meadows',
  },
  {
    id: 'pinecrest_cabin',
    name: 'Pinecrest Lakeside Cabin',
    description: 'Crackling pinewood hearth, alpine cocoa kettle, and lake boat charts.',
    outsideX: pinecrestCabinDoor.x,
    outsideZ: pinecrestCabinDoor.z,
    outsideYaw: pinecrestCabinDoor.yaw,
    interiorCenterX: 720,
    interiorCenterZ: 0,
    spawnX: 720,
    spawnZ: 4.5,
    exitDoorX: 720,
    exitDoorZ: 7.8,
    theme: 'cabin',
    region: 'mountain',
  },
  {
    id: 'ridge_chalet',
    name: 'Starlight Alpine Chalet',
    description: 'Warm timber lodge with spiced cider kettle, canyon map, and star globes.',
    outsideX: ridgeChaletDoor.x,
    outsideZ: ridgeChaletDoor.z,
    outsideYaw: ridgeChaletBuilding.rotation,
    interiorCenterX: 760,
    interiorCenterZ: 0,
    spawnX: 760,
    spawnZ: 4.5,
    exitDoorX: 760,
    exitDoorZ: 7.8,
    theme: 'chalet',
    region: 'ridge',
  },
  {
    id: GRAND_LODGE_ID,
    name: 'Grand Hare Lodge',
    description: 'A towering five-storey alpine timber lodge with twin hare-ear towers and a grand hearth hall.',
    outsideX: GRAND_LODGE_OUTSIDE_DOOR.x,
    outsideZ: GRAND_LODGE_OUTSIDE_DOOR.z,
    outsideYaw: GRAND_LODGE_ROTATION,
    interiorCenterX: GRAND_LODGE_INTERIOR_CENTER.x,
    interiorCenterZ: GRAND_LODGE_INTERIOR_CENTER.z,
    spawnX: GRAND_LODGE_INTERIOR_CENTER.x,
    spawnZ: GRAND_LODGE_INTERIOR_CENTER.z + 12.6,
    exitDoorX: GRAND_LODGE_INTERIOR_CENTER.x,
    exitDoorZ: GRAND_LODGE_INTERIOR_CENTER.z + 18.2,
    theme: 'grand_lodge',
    region: 'mountain',
    customInterior: true,
    interiorHalfWidth: 27.1,
    interiorHalfDepth: 19.1,
    interiorHeight: GRAND_LODGE_INTERIOR_HEIGHT,
    floorHeight: 0,
    cameraMinY: 1.15,
    cameraMaxY: GRAND_LODGE_INTERIOR_HEIGHT + 2.0,
    cameraMaxDist: 10.6,
    lightHeight: 14.5,
    lightIntensity: 26,
    lightDistance: 84,
    lightDecay: 1.38,
    lightColor: 0xffc882,
  },
  ...GRAND_LODGE_WING_ROOMS.map(
    (room): HouseDoorDef => ({
      id: room.id,
      name: room.name,
      description: room.description,
      outsideX: room.hallDoorX,
      outsideZ: room.hallDoorZ,
      outsideY: room.hallDoorY,
      outsideYaw: room.returnYaw,
      parentInteriorId: GRAND_LODGE_ID,
      interiorCenterX: room.centerX,
      interiorCenterZ: room.centerZ,
      spawnX: room.centerX,
      spawnZ: room.centerZ + room.halfD - 2.3,
      exitDoorX: room.centerX,
      exitDoorZ: room.centerZ + room.halfD - 0.85,
      theme: 'grand_lodge',
      region: 'mountain',
      customInterior: true,
      interiorHalfWidth: room.halfW - 0.65,
      interiorHalfDepth: room.halfD - 0.65,
      interiorHeight: room.height,
      floorHeight: 0,
      cameraMinY: 1.05,
      cameraMaxY: room.height - 0.6,
      cameraMaxDist: 7.4,
      lightHeight: room.lightHeight,
      lightIntensity: room.lightIntensity,
      lightDistance: room.lightDistance,
      lightDecay: 1.35,
      lightColor: room.lightColor,
    }),
  ),
];

export const QUESTS: CountrysideQuestDef[] = [
  {
    id: 'market_restock',
    title: 'Restock Cloverfield Market',
    stationName: 'Cloverfield Square Stall',
    actionLabel: 'Restock Market Basket',
    animKind: 'restock',
    xpReward: 70,
    scoreReward: 220,
    cost: { carrots: 8 },
    targetX: -19.8,
    targetZ: -13.6,
    landmarkId: 'village_square',
    completionMessage: 'The Cloverfield Market baskets are brimming with crisp carrots!',
  },
  {
    id: 'brook_wish',
    title: 'Make a Brook Wish',
    stationName: 'Babbling Brook Bridge',
    actionLabel: 'Toss Clover Into Brook',
    animKind: 'wish',
    xpReward: 65,
    scoreReward: 200,
    cost: { clovers: 2 },
    targetX: BRIDGE_X,
    targetZ: BRIDGE_Z,
    landmarkId: 'brook_bridge',
    completionMessage: 'Golden ripples shimmer across the brook from your lucky clovers!',
  },
  {
    id: 'hazel_tart',
    title: "Bake Hazel's Carrot-Berry Tart",
    stationName: "Hazel's Bakery Counter",
    actionLabel: 'Bake Carrot-Berry Tart',
    animKind: 'bake',
    xpReward: 100,
    scoreReward: 320,
    cost: { carrots: 6, berries: 4 },
    targetX: hazelDoor.x,
    targetZ: hazelDoor.z,
    interiorId: 'hazel_bakery',
    stationX: 480 + 2.5,
    stationZ: -2.8,
    completionMessage: 'A warm golden carrot-berry tart now sits steaming on Hazel’s counter!',
  },
  {
    id: 'poppy_bouquet',
    title: "Plant Poppy's Clover Bouquet",
    stationName: "Poppy's Potting Bench",
    actionLabel: 'Arrange Garden Bouquet',
    animKind: 'garden',
    xpReward: 95,
    scoreReward: 300,
    cost: { clovers: 3, berries: 3 },
    targetX: poppyDoor.x,
    targetZ: poppyDoor.z,
    interiorId: 'poppy_cottage',
    stationX: 440,
    stationZ: -5.4,
    completionMessage: 'Poppy’s potting bench bursts into bloom with clover & blossom vases!',
  },
  {
    id: 'oliver_tonic',
    title: "Brew Oliver's Forest Tonic",
    stationName: "Oliver's Explorer Desk",
    actionLabel: 'Brew Woodland Tonic',
    animKind: 'brew',
    xpReward: 110,
    scoreReward: 340,
    cost: { mushrooms: 4, berries: 3 },
    targetX: oliverDoor.x,
    targetZ: oliverDoor.z,
    interiorId: 'oliver_cottage',
    stationX: 520 + 0.6,
    stationZ: -4.8,
    completionMessage: 'Oliver’s glowing woodland lantern cauldron sparkles with emerald magic!',
  },
  {
    id: 'hilltop_bell',
    title: 'Ring the Overlook Sunbell',
    stationName: 'Buttercup Hill Overlook',
    actionLabel: 'Ring Overlook Sunbell',
    animKind: 'ring',
    xpReward: 80,
    scoreReward: 250,
    cost: { carrots: 5 },
    targetX: 66,
    targetZ: 24,
    landmarkId: 'sunflower_overlook',
    completionMessage: 'The golden sunbell rings out warmly across all of Bunnyburrow!',
  },
  {
    id: 'woods_ring',
    title: 'Awaken the Toadstool Ring',
    stationName: 'Whispering Woods Gate',
    actionLabel: 'Awaken Toadstool Ring',
    animKind: 'brew',
    xpReward: 90,
    scoreReward: 280,
    cost: { mushrooms: 3 },
    targetX: -36,
    targetZ: -50,
    landmarkId: 'whispering_edge',
    completionMessage: 'The giant toadstools shimmer with emerald forest magic!',
  },
  {
    id: 'burrow_feast',
    title: 'Host the Burrow Hearth Feast',
    stationName: 'Your Cozy Burrow Hearth',
    actionLabel: 'Prepare Hearth Feast',
    animKind: 'feast',
    xpReward: 150,
    scoreReward: 480,
    cost: { goldenCarrots: 1, carrots: 10 },
    targetX: burrowDoor.x,
    targetZ: burrowDoor.z,
    interiorId: 'player_burrow',
    stationX: 1400,
    stationZ: -11.4,
    completionMessage: 'Your cozy burrow glows with a grand countryside feast spread!',
  },
  {
    id: 'orchard_jam',
    title: 'Simmer Orchard Berry Jam',
    stationName: 'Windmill Millhouse Hearth',
    actionLabel: 'Simmer Orchard Jam',
    animKind: 'mill',
    xpReward: 120,
    scoreReward: 380,
    cost: { berries: 5, clovers: 2 },
    targetX: millhouseDoor.x,
    targetZ: millhouseDoor.z,
    interiorId: 'millhouse_loft',
    stationX: 560,
    stationZ: -4.8,
    completionMessage: 'Sweet bubbling orchard berry jam jars line the Millhouse shelf!',
  },
  {
    id: 'windmill_sails',
    title: 'Bless the Windmill Harvest',
    stationName: 'Old Windmill Courtyard',
    actionLabel: 'Hang Harvest Ribbons',
    animKind: 'restock',
    xpReward: 105,
    scoreReward: 340,
    cost: { carrots: 8, clovers: 2 },
    targetX: 84,
    targetZ: -46,
    landmarkId: 'windmill_mill',
    completionMessage: 'Golden harvest ribbons flutter from the turning Windmill!',
  },
  {
    id: 'ridge_lanterns',
    title: "Align Barnaby's Starlight Lens",
    stationName: "Barnaby's Telescope Desk",
    actionLabel: 'Polish Starlight Lens',
    animKind: 'stargaze',
    xpReward: 135,
    scoreReward: 420,
    cost: { clovers: 3, mushrooms: 3 },
    targetX: observatoryDoor.x,
    targetZ: observatoryDoor.z,
    interiorId: 'starlight_observatory',
    stationX: 600,
    stationZ: -4.8,
    completionMessage: 'Barnaby’s brass telescope projects a shimmering constellation halo!',
  },
  {
    id: 'ridge_crystals',
    title: 'Chime the Ridge Crystal Arch',
    stationName: 'Starlight Ridge Overlook',
    actionLabel: 'Chime Ridge Crystals',
    animKind: 'ring',
    xpReward: 125,
    scoreReward: 400,
    cost: { goldenCarrots: 1, berries: 4 },
    targetX: -62,
    targetZ: 74,
    landmarkId: 'observatory_peak',
    completionMessage: 'Harmonic crystal chimes echo across Starlight Ridge!',
  },
  {
    id: 'find_3_babies',
    title: 'Find 3 Lost Baby Bunnies',
    stationName: 'Countryside Rescue',
    actionLabel: 'Rescue 3 Lost Baby Bunnies',
    animKind: 'restock',
    xpReward: 60,
    scoreReward: 200,
    cost: {},
    targetX: 0,
    targetZ: -6,
    autoCompleteOnBabies: 3,
    completionMessage: 'Three little bunnies are safely hopping back to Cloverfield Village!',
  },
  {
    id: 'hazel_celebration_cake',
    title: "Hazel's Celebration Cake",
    stationName: 'Cloverfield Celebration Table',
    actionLabel: 'Bake Grand Celebration Cake',
    animKind: 'bake',
    xpReward: 180,
    scoreReward: 550,
    cost: { carrots: 5, berries: 4 },
    targetX: CELEBRATION_CAKE_POS.x,
    targetZ: CELEBRATION_CAKE_POS.z,
    landmarkId: 'village_square',
    minRescuedBabies: 18,
    completionMessage:
      'Hazel bakes a towering strawberry-carrot Celebration Cake for all the rescued babies!',
  },
  {
    id: 'find_3_costumes',
    title: 'Find 3 Costume Bubbles',
    stationName: 'Countryside Wardrobe Hunt',
    actionLabel: 'Pop 3 Glowing Costume Bubbles',
    animKind: 'restock',
    xpReward: 75,
    scoreReward: 240,
    cost: {},
    targetX: 19.5,
    targetZ: -16.5,
    autoCompleteOnCostumes: 3,
    completionMessage: 'Stylish explorer! Three hidden costume bubbles popped across Bunnyburrow!',
  },
  {
    id: 'garden_first_carrot',
    title: 'Plant Your First Carrot',
    stationName: 'Your Burrow Garden',
    actionLabel: 'Plant a Carrot Seed in Your Garden',
    animKind: 'garden',
    xpReward: 40,
    scoreReward: 140,
    cost: {},
    targetX: -18.0,
    targetZ: 54.0,
    completionMessage: 'First carrot planted! Earned +1 rare Golden Carrot Seed!',
  },
  {
    id: 'garden_harvest_10',
    title: 'Harvest 10 Crops',
    stationName: 'Your Burrow Garden',
    actionLabel: 'Harvest 10 Grown Garden Crops',
    animKind: 'garden',
    xpReward: 100,
    scoreReward: 320,
    cost: {},
    targetX: -18.0,
    targetZ: 54.0,
    completionMessage: 'Master grower! Earned +2 rare Golden Carrot Seeds!',
  },
  {
    id: 'garden_giant_crop',
    title: 'Grow a Giant Crop',
    stationName: 'Your Burrow Garden',
    actionLabel: 'Harvest a Lucky Giant (2×) Crop',
    animKind: 'garden',
    xpReward: 120,
    scoreReward: 380,
    cost: {},
    targetX: -18.0,
    targetZ: 54.0,
    completionMessage: 'Enormous harvest! Earned +2 rare Golden Carrot Seeds!',
  },
  {
    id: 'meadow_barn_butter',
    title: 'Churn Meadow Barn Butter',
    stationName: 'Buttercup Red Barn Table',
    actionLabel: 'Churn Golden Farm Butter',
    animKind: 'mill',
    xpReward: 130,
    scoreReward: 420,
    cost: { carrots: 6, clovers: 2 },
    targetX: meadowBarnDoor.x,
    targetZ: meadowBarnDoor.z,
    interiorId: 'meadow_barn',
    stationX: 640,
    stationZ: -4.8,
    completionMessage: 'Fresh golden farm butter and sweet cream jugs fill the Red Barn table!',
  },
  {
    id: 'meadow_cottage_wreath',
    title: 'Weave Sunflower Wreath',
    stationName: 'Buttercup Cottage Bench',
    actionLabel: 'Weave Sunflower Wreath',
    animKind: 'garden',
    xpReward: 125,
    scoreReward: 400,
    cost: { berries: 4, clovers: 3 },
    targetX: meadowCottageDoor.x,
    targetZ: meadowCottageDoor.z,
    interiorId: 'meadow_cottage',
    stationX: 680,
    stationZ: -4.8,
    completionMessage: 'A bright sunflower-and-clover wreath now shines inside Buttercup Cottage!',
  },
  {
    id: 'pinecrest_cabin_cocoa',
    title: 'Steep Pinecrest Lake Cocoa',
    stationName: 'Pinecrest Cabin Hearth',
    actionLabel: 'Steep Alpine Cocoa',
    animKind: 'feast',
    xpReward: 145,
    scoreReward: 460,
    cost: { berries: 5, apples: 3 },
    targetX: pinecrestCabinDoor.x,
    targetZ: pinecrestCabinDoor.z,
    interiorId: 'pinecrest_cabin',
    stationX: 720,
    stationZ: -4.8,
    completionMessage: 'Steaming spiced apple-berry cocoa warms the Pinecrest Lakeside Cabin!',
  },
  {
    id: 'ridge_chalet_constellation',
    title: 'Light the Alpine Star Globe',
    stationName: 'Starlight Chalet Map Desk',
    actionLabel: 'Illuminate Star Globe',
    animKind: 'stargaze',
    xpReward: 155,
    scoreReward: 490,
    cost: { goldenCarrots: 1, mushrooms: 4 },
    targetX: ridgeChaletDoor.x,
    targetZ: ridgeChaletDoor.z,
    interiorId: 'ridge_chalet',
    stationX: 760,
    stationZ: -4.8,
    completionMessage: 'The Chalet star globe illuminates the entire western river canyon!',
  },
  {
    id: 'orchard_apple_harvest',
    title: 'Press Crisp Orchard Cider',
    stationName: 'Sunny Apple Orchard',
    actionLabel: 'Press Fresh Apple Cider',
    animKind: 'mill',
    xpReward: 130,
    scoreReward: 410,
    cost: { apples: 6, carrots: 4 },
    targetX: 68,
    targetZ: -67,
    landmarkId: 'apple_orchard',
    completionMessage: 'Sweet autumn cider jugs sparkle beneath the Blossom Orchard boughs!',
  },
  {
    id: 'west_bank_picnic',
    title: 'Host West-Bank River Picnic',
    stationName: 'Far-Bank Meadow Overlook',
    actionLabel: 'Set Riverbank Picnic',
    animKind: 'feast',
    xpReward: 120,
    scoreReward: 380,
    cost: { carrots: 6, apples: 3, berries: 3 },
    targetX: -112,
    targetZ: 28,
    completionMessage: 'A cheerful picnic blanket awaits travelers on the far bank of Bramble River!',
  },
  {
    id: 'pinecrest_lantern_light',
    title: 'Light Pinecrest Pier Lantern',
    stationName: 'Pinecrest Mountain Town',
    actionLabel: 'Kindle Lakeside Lantern',
    animKind: 'ring',
    xpReward: 140,
    scoreReward: 440,
    cost: { clovers: 3, apples: 3 },
    targetX: PINECREST_TOWN_POS.x + 4,
    targetZ: PINECREST_TOWN_POS.z + 2,
    landmarkId: 'pinecrest_town',
    completionMessage: 'Warm amber harbor light glimmers across Pinecrest Lake!',
  },
  {
    id: 'meadow_flower_picnic',
    title: 'Deck Out the Meadow Farm',
    stationName: 'Buttercup Red Barn Yard',
    actionLabel: 'Hang Farm Ribbons',
    animKind: 'restock',
    xpReward: 115,
    scoreReward: 360,
    cost: { carrots: 8, berries: 3 },
    targetX: MEADOW_BARN_POS.x - 5,
    targetZ: MEADOW_BARN_POS.z + 6,
    landmarkId: 'meadow_barn',
    completionMessage: 'The cows, sheep, and chicks cheer as Buttercup Farm shines!',
  },
  {
    id: 'starlight_summit_chime',
    title: 'Bless the Western Canyon',
    stationName: 'Starlight Chalet Vista',
    actionLabel: 'Ring Alpine Windchime',
    animKind: 'wish',
    xpReward: 150,
    scoreReward: 470,
    cost: { goldenCarrots: 1, clovers: 4 },
    targetX: RIDGE_CHALET_POS.x + 8,
    targetZ: RIDGE_CHALET_POS.z - 6,
    landmarkId: 'ridge_chalet',
    completionMessage: 'Silver windchimes sing across Starlight Ridge and the western canyon!',
  },
  {
    id: 'find_10_babies',
    title: 'Rescue 10 Lost Baby Bunnies',
    stationName: 'Countryside Rescue',
    actionLabel: 'Rescue 10 Lost Baby Bunnies',
    animKind: 'restock',
    xpReward: 110,
    scoreReward: 340,
    cost: {},
    targetX: 0,
    targetZ: -6,
    autoCompleteOnBabies: 10,
    completionMessage: 'Ten baby bunnies are safely bouncing through Cloverfield Village!',
  },
  {
    id: 'find_25_babies',
    title: 'Rescue 25 Lost Baby Bunnies',
    stationName: 'Countryside Rescue',
    actionLabel: 'Rescue 25 Lost Baby Bunnies',
    animKind: 'restock',
    xpReward: 180,
    scoreReward: 550,
    cost: {},
    targetX: 0,
    targetZ: -6,
    autoCompleteOnBabies: 25,
    completionMessage: 'Twenty-five rescued babies! Cloverfield Square is bursting with joy!',
  },
  {
    id: 'find_35_babies',
    title: 'Rescue 35 Lost Baby Bunnies',
    stationName: 'Countryside Rescue',
    actionLabel: 'Rescue 35 Lost Baby Bunnies',
    animKind: 'restock',
    xpReward: 240,
    scoreReward: 720,
    cost: {},
    targetX: 0,
    targetZ: -6,
    autoCompleteOnBabies: 35,
    completionMessage: 'Thirty-five baby bunnies home safe! Only a few explorers left to find!',
  },
  {
    id: 'find_45_babies',
    title: 'Reunite All 45 Baby Bunnies',
    stationName: 'Countryside Rescue',
    actionLabel: 'Rescue All 45 Baby Bunnies',
    animKind: 'feast',
    xpReward: 400,
    scoreReward: 1200,
    cost: {},
    targetX: 0,
    targetZ: -6,
    autoCompleteOnBabies: 45,
    completionMessage: 'Every single one of the 45 baby bunnies is safe and sound in Bunnyburrow!',
  },
  {
    id: 'find_8_costumes',
    title: 'Pop 8 Costume Bubbles',
    stationName: 'Countryside Wardrobe Hunt',
    actionLabel: 'Pop 8 Glowing Costume Bubbles',
    animKind: 'restock',
    xpReward: 140,
    scoreReward: 420,
    cost: {},
    targetX: 19.5,
    targetZ: -16.5,
    autoCompleteOnCostumes: 8,
    completionMessage: 'Trendsetter bunny! Eight shimmering costume bubbles popped!',
  },
];

export const TRIAL_COURSES: TrialCourseDef[] = [
  {
    id: 'trial_meadow',
    name: 'Buttercup Meadow Dash',
    region: 'meadows',
    startX: 78,
    startZ: 122,
    timeLimitSec: 48,
    xpReward: 85,
    scoreReward: 350,
    rings: [
      { x: 92, z: 118, yOffset: 1.3 },
      { x: 108, z: 124, yOffset: 1.35 },
      { x: 116, z: 138, yOffset: 1.35 },
      { x: 108, z: 152, yOffset: 1.35 },
      { x: 92, z: 156, yOffset: 1.35 },
      { x: 76, z: 148, yOffset: 1.3 },
      { x: 72, z: 134, yOffset: 1.3 },
    ],
  },
  {
    id: 'trial_orchard',
    name: 'Blossom Windmill Sprint',
    region: 'orchard',
    startX: 68,
    startZ: -62,
    timeLimitSec: 54,
    xpReward: 95,
    scoreReward: 400,
    rings: [
      { x: 82, z: -56, yOffset: 1.35 },
      { x: 98, z: -62, yOffset: 1.4 },
      { x: 110, z: -76, yOffset: 1.5 },
      { x: 104, z: -94, yOffset: 1.5 },
      { x: 88, z: -104, yOffset: 1.45 },
      { x: 70, z: -94, yOffset: 1.4 },
      { x: 64, z: -76, yOffset: 1.35 },
    ],
  },
  {
    id: 'trial_ridge',
    name: 'Starlight Ridge Leap',
    region: 'ridge',
    startX: -26,
    startZ: 36,
    timeLimitSec: 50,
    xpReward: 110,
    scoreReward: 450,
    rings: [
      { x: -34, z: 44, yOffset: 1.4 },
      { x: -42, z: 54, yOffset: 1.5 },
      { x: -48, z: 66, yOffset: 1.7 },
      { x: -60, z: 72, yOffset: 1.8 },
      { x: -68, z: 60, yOffset: 1.6 },
      { x: -58, z: 46, yOffset: 1.4 },
      { x: -42, z: 38, yOffset: 1.3 },
    ],
  },
  {
    id: 'trial_woods',
    name: 'Whispering Woods Slalom',
    region: 'woods',
    startX: -162,
    startZ: 58,
    timeLimitSec: 54,
    xpReward: 115,
    scoreReward: 460,
    rings: [
      { x: -174, z: 48, yOffset: 1.4 },
      { x: -182, z: 32, yOffset: 1.5 },
      { x: -176, z: 16, yOffset: 1.5 },
      { x: -160, z: 12, yOffset: 1.4 },
      { x: -146, z: 22, yOffset: 1.4 },
      { x: -144, z: 40, yOffset: 1.5 },
      { x: -152, z: 54, yOffset: 1.4 },
    ],
  },
  {
    id: 'trial_farm_agility',
    name: 'Barnyard Hay-Bale Agility',
    region: 'meadows',
    startX: 105,
    startZ: 22,
    timeLimitSec: 50,
    xpReward: 115,
    scoreReward: 460,
    rings: [
      { x: 110, z: 8, yOffset: 1.4 },
      { x: 126, z: 12, yOffset: 1.5 },
      { x: 138, z: 24, yOffset: 1.5 },
      { x: 136, z: 46, yOffset: 1.6 },
      { x: 118, z: 60, yOffset: 1.5 },
      { x: 104, z: 54, yOffset: 1.4 },
      { x: 102, z: 34, yOffset: 1.4 },
    ],
  },
];

export const NPCS: NpcDef[] = [
  {
    id: 'poppy',
    name: 'Poppy',
    role: 'Village Gardener',
    region: 'village',
    appearance: {
      furColor: 'peach',
      earStyle: 'lop',
      scarfColor: 'clover',
      hatStyle: 'flower_crown',
      packStyle: 'none',
      eyeColor: 'emerald',
    },
    waypoints: [
      { x: -53.0, z: 5.0 },
      { x: -52.0, z: -2.0 },
      { x: -55.0, z: -4.5 },
      { x: -55.0, z: 8.5 },
    ],
    gift: { clovers: 2 },
    giftLabel: '+2 Lucky Clovers',
    greetings: [
      'Hi neighbor! Look at the four-leaf clovers sprouting all over the valley today—here, take a couple lucky ones for your pack!',
    ],
    friendLines: [
      'If you ever run short on clovers or berries, ring the green Springtime Bell in Cloverfield Square to regrow the fields!',
      'Inside my Flower Shop you can arrange a Clover Bouquet—check your Backpack anytime to see what you still need!',
      'Notice the glowing light beams above clovers? I sprinkled extra morning dew so they are easier to spot!',
    ],
  },
  {
    id: 'hazel',
    name: 'Hazel',
    role: 'Countryside Baker',
    region: 'village',
    appearance: {
      furColor: 'cinnamon',
      earStyle: 'relaxed',
      scarfColor: 'berry',
      hatStyle: 'beret',
      packStyle: 'honey',
      eyeColor: 'amber',
    },
    waypoints: [
      { x: 5.5, z: -30.5 },
      { x: 10.5, z: -25.0 },
      { x: 4.5, z: -20.5 },
      { x: 9.5, z: -27.5 },
    ],
    gift: { carrots: 3 },
    giftLabel: '+3 Crisp Carrots',
    greetings: [
      'Welcome to Cloverfield Square! Nothing smells better than warm carrot-berry tarts. Take these fresh carrots for the trail!',
    ],
    friendLines: [
      'Stop by my Bakery with 6 Carrots and 4 Wild Berries whenever you want to bake a steaming tart together!',
      'Check the Village Order Board right beside me—delivering orders keeps earning points and XP forever!',
      'Tip from a baker: wild berries love growing around leafy shrubs in Buttercup Meadows and Blossom Orchard.',
    ],
  },
  {
    id: 'pip',
    name: 'Scout Pip',
    role: 'Meadow Dash Coach',
    region: 'meadows',
    appearance: {
      furColor: 'honey',
      earStyle: 'perky',
      scarfColor: 'sky',
      hatStyle: 'straw',
      packStyle: 'explorer',
      eyeColor: 'sky',
    },
    waypoints: [
      { x: 50, z: 2 },
      { x: 55, z: 7 },
      { x: 54, z: 13 },
      { x: 48, z: 9 },
    ],
    gift: { berries: 3 },
    giftLabel: '+3 Wild Berries',
    greetings: [
      'Hey speed-hopper! I set up the checkered Hop Dash gates across the meadows, orchard, and ridge. Grab these berries for energy!',
    ],
    friendLines: [
      'Hold Shift (or tap Run/Fast on touch) during a Hop Dash to sprint through all 7 emerald rings with seconds to spare!',
      'Climb up to Buttercup Hill Overlook to ring the Sunbell and spot a shiny Golden Carrot!',
      'You can see every Hop Dash ring circuit on the Map by switching to the Dash Routes tab.',
    ],
  },
  {
    id: 'oliver',
    name: 'Oliver',
    role: 'Woods Ranger',
    region: 'woods',
    appearance: {
      furColor: 'charcoal',
      earStyle: 'upright',
      scarfColor: 'sunflower',
      hatStyle: 'bandana',
      packStyle: 'explorer',
      eyeColor: 'amber',
    },
    waypoints: [
      { x: -29, z: -38 },
      { x: -34, z: -45 },
      { x: -40, z: -46 },
      { x: -33, z: -41 },
    ],
    gift: { mushrooms: 2 },
    giftLabel: '+2 Forest Mushrooms',
    greetings: [
      'Greetings, fellow explorer! Whispering Woods is packed with bouncy toadstools and forest mushrooms—here are two for your satchel!',
    ],
    friendLines: [
      'Try hopping onto the giant red and amber toadstools around the woods—they bounce you sky-high!',
      'Drop by my log cabin in Cloverfield Village anytime to brew a Forest Tonic at my explorer desk.',
      'Mushrooms love shady pine clearings here in Whispering Woods and up on Starlight Ridge.',
    ],
  },
  {
    id: 'mochi',
    name: 'Miller Mochi',
    role: 'Orchard Keeper',
    region: 'orchard',
    appearance: {
      furColor: 'snowdrop',
      earStyle: 'lop',
      scarfColor: 'coral',
      hatStyle: 'straw',
      packStyle: 'honey',
      eyeColor: 'espresso',
    },
    waypoints: [
      { x: 72, z: -36 },
      { x: 78, z: -33 },
      { x: 84, z: -37 },
      { x: 83, z: -45 },
    ],
    gift: { carrots: 2, clovers: 1 },
    giftLabel: '+2 Carrots + 1 Clover',
    greetings: [
      'Isn’t Blossom Orchard peaceful under the cherry blossoms? Welcome to the Windmill! Here’s a sweet harvest gift for you!',
    ],
    friendLines: [
      'Step inside the Windmill Millhouse behind me to simmer bubbling Orchard Berry Jam!',
      'Have you tried the Blossom Windmill Sprint? Those glowing rings weave right around the cherry trees.',
      'Golden harvest ribbons look wonderful on the Windmill once you bring 8 Carrots and 2 Clovers!',
    ],
  },
  {
    id: 'barnaby',
    name: 'Barnaby',
    role: 'Ridge Astronomer',
    region: 'ridge',
    appearance: {
      furColor: 'lilac',
      earStyle: 'upright',
      scarfColor: 'lavender',
      hatStyle: 'beret',
      packStyle: 'mushroom',
      eyeColor: 'sky',
    },
    waypoints: [
      { x: -46, z: 56 },
      { x: -45, z: 63 },
      { x: -50, z: 69 },
      { x: -48, z: 61 },
    ],
    gift: { goldenCarrots: 1 },
    giftLabel: '+1 Golden Carrot',
    greetings: [
      'Bravo making it all the way up Starlight Ridge! The view from up here is magical—accept this rare Golden Carrot as a mountain welcome!',
    ],
    friendLines: [
      'Come inside my Observatory dome whenever you have 3 Clovers and 3 Mushrooms to align the brass sky telescope!',
      'Every time you sign in with Google in the Menu, your score climbs the live Valley Scoreboard!',
      'Listen closely near the Ridge Crystal Arch—chime it with a Golden Carrot and Berries for an echo across the valley.',
    ],
  },
];

export const BABY_BUNNIES: BabyBunnyDef[] = [
  // Cloverfield Village (4)
  {
    id: 'baby_pipkin',
    name: 'Pipkin',
    personality: 'Pipkin, scared of butterflies',
    thankYouLine: 'Thank you for finding me! Even the village butterflies look friendly now!',
    region: 'village',
    difficulty: 'easy',
    spotHint: 'Behind your Home Burrow',
    x: -2.2,
    z: 26.8,
    furColor: 'cinnamon',
    scarfColor: 'clover',
  },
  {
    id: 'baby_clover',
    name: 'Clover',
    personality: 'Clover, counts every four-leaf sprout',
    thankYouLine: 'Yay! Now I can count four-leaf sprouts right beside Cloverfield Square!',
    region: 'village',
    difficulty: 'easy',
    spotHint: "Behind Poppy's Garden Cottage",
    x: -67.2,
    z: 2.5,
    furColor: 'snowdrop',
    scarfColor: 'berry',
  },
  {
    id: 'baby_biscuit',
    name: 'Biscuit',
    personality: 'Biscuit, follows bakery cinnamon trails',
    thankYouLine: 'Sniff sniff—thank you! Hazel promised warm carrot crumbs for everyone!',
    region: 'village',
    difficulty: 'easy',
    spotHint: "Behind Hazel's Bakery",
    x: -8.0,
    z: -61.5,
    furColor: 'honey',
    scarfColor: 'sunflower',
  },
  {
    id: 'baby_misty',
    name: 'Misty',
    personality: 'Misty, hides whenever acorns drop',
    thankYouLine: 'I’m so glad you spotted me in that berry bush! The square is much cozier!',
    region: 'village',
    difficulty: 'medium',
    spotHint: 'Inside a south village berry bush',
    x: -14.5,
    z: 19.5,
    furColor: 'lilac',
    scarfColor: 'sky',
  },

  // Buttercup Meadows (6)
  {
    id: 'baby_bramble',
    name: 'Bramble',
    personality: 'Bramble, listens to river pebbles hum',
    thankYouLine: 'Thank you! I liked the brook song, though I missed playing by the stone well!',
    region: 'meadows',
    difficulty: 'medium',
    spotHint: 'Beside Cloverfield Stone Bridge bank',
    x: BRIDGE_X - 7.8,
    z: BRIDGE_Z + 2.8,
    furColor: 'pebble',
    scarfColor: 'coral',
  },
  {
    id: 'baby_daisy',
    name: 'Daisy',
    personality: 'Daisy, naps beside daisy chains',
    thankYouLine: 'Oh! Thank you for waking me by the path—let’s nap in sunny Cloverfield!',
    region: 'meadows',
    difficulty: 'easy',
    spotHint: 'Next to the eastern meadow path',
    x: 42.5,
    z: -6.5,
    furColor: 'cream',
    scarfColor: 'clover',
  },
  {
    id: 'baby_nutmeg',
    name: 'Nutmeg',
    personality: 'Nutmeg, nibbles baby carrot tops',
    thankYouLine: 'Thanks for rescuing me! Those Sunny Carrot Gardens made me super sleepy!',
    region: 'meadows',
    difficulty: 'easy',
    spotHint: 'Behind the Carrot Gardens',
    x: 51.5,
    z: 14.5,
    furColor: 'peach',
    scarfColor: 'lavender',
  },
  {
    id: 'baby_pebble',
    name: 'Pebble',
    personality: 'Pebble, collects smooth river stones',
    thankYouLine: 'Whoa, nice hop up that boulder! Thank you for bringing me safely home!',
    region: 'meadows',
    difficulty: 'medium',
    spotHint: 'On a hoppable meadow boulder',
    x: 59.5,
    z: 34.5,
    yOffset: 1.15,
    furColor: 'charcoal',
    scarfColor: 'sunbeam',
  },
  {
    id: 'baby_sunny',
    name: 'Sunny',
    personality: 'Sunny, chases warm dandelion fluff',
    thankYouLine: 'Yay, you found my hiding bush! Let’s race back to the village!',
    region: 'meadows',
    difficulty: 'medium',
    spotHint: 'Inside a Buttercup Meadows bush',
    x: 38.0,
    z: 26.0,
    furColor: 'honey',
    scarfColor: 'coral',
  },
  {
    id: 'baby_lilypad',
    name: 'Lilypad',
    personality: 'Lilypad, watches dragonflies skim the pond',
    thankYouLine: 'You hopped across the stepping stones for me! You’re the bravest bunny ever!',
    region: 'meadows',
    difficulty: 'hard',
    spotHint: 'On the sunny Pond Island',
    x: POND_CENTER.x,
    z: POND_CENTER.z,
    furColor: 'snowdrop',
    scarfColor: 'sky',
  },

  // Whispering Woods (5)
  {
    id: 'baby_sprout',
    name: 'Sprout',
    personality: 'Sprout, tiptoes past tall pine cones',
    thankYouLine: 'Whew! The woods felt so big—thank you for walking me home!',
    region: 'woods',
    difficulty: 'easy',
    spotHint: 'Next to the Whispering Woods trail',
    x: -20.5,
    z: -29.5,
    furColor: 'cream',
    scarfColor: 'clover',
  },
  {
    id: 'baby_twig',
    name: 'Twig',
    personality: 'Twig, wears tiny twigs like antlers',
    thankYouLine: 'Thank you for peeking inside that forest bush! Cloverfield feels so warm!',
    region: 'woods',
    difficulty: 'medium',
    spotHint: 'Inside a Whispering Woods bush',
    x: -31.0,
    z: -56.0,
    furColor: 'espresso',
    scarfColor: 'sunflower',
  },
  {
    id: 'baby_acorn',
    name: 'Acorn',
    personality: 'Acorn, bounced too high and got stuck',
    thankYouLine: 'Best toadstool bounce ever!! Thank you for rescuing me off that tall rock pillar!',
    region: 'woods',
    difficulty: 'hard',
    spotHint: 'Atop the Woods Rock Pillar (bounce up!)',
    x: ROCK_PILLAR.x,
    z: ROCK_PILLAR.z,
    yOffset: ROCK_PILLAR.extraHeight,
    furColor: 'cinnamon',
    scarfColor: 'berry',
  },
  {
    id: 'baby_truffle',
    name: 'Truffle',
    personality: 'Truffle, whispers secrets to glowing toadstools',
    thankYouLine: 'You braved the deep Mushroom Grove for me! Thank you so much!',
    region: 'woods',
    difficulty: 'hard',
    spotHint: 'Deep in the Mushroom Grove',
    x: -68.0,
    z: -78.0,
    furColor: 'charcoal',
    scarfColor: 'lavender',
  },
  {
    id: 'baby_mossy',
    name: 'Mossy',
    personality: 'Mossy, sleeps on soft velvet moss',
    thankYouLine: 'Thank you! The glowing mushrooms were pretty, but home with friends is better!',
    region: 'woods',
    difficulty: 'hard',
    spotHint: 'Deep Mushroom Grove western edge',
    x: -62.0,
    z: -45.0,
    furColor: 'pebble',
    scarfColor: 'clover',
  },

  // Blossom Orchard (5)
  {
    id: 'baby_petal',
    name: 'Petal',
    personality: 'Petal, catches falling pink blossoms',
    thankYouLine: 'A pink petal landed right on my nose when you arrived! Thank you!',
    region: 'orchard',
    difficulty: 'easy',
    spotHint: 'Beside the Blossom Orchard trail',
    x: 36.5,
    z: -43.5,
    furColor: 'peach',
    scarfColor: 'berry',
  },
  {
    id: 'baby_cinnamon',
    name: 'Cinnamon',
    personality: 'Cinnamon, loves warm apple-pie breezes',
    thankYouLine: 'Thank you! The Millhouse smelled wonderful, and the square is even nicer!',
    region: 'orchard',
    difficulty: 'easy',
    spotHint: 'Behind the Windmill Millhouse',
    x: 82.5,
    z: -39.0,
    furColor: 'cinnamon',
    scarfColor: 'coral',
  },
  {
    id: 'baby_maple',
    name: 'Maple',
    personality: 'Maple, curls up under cherry petals',
    thankYouLine: 'How did you spot my ears sticking out of that blossom bush?! Thank you!',
    region: 'orchard',
    difficulty: 'medium',
    spotHint: 'Inside a Blossom Orchard shrub',
    x: 57.0,
    z: -31.5,
    furColor: 'honey',
    scarfColor: 'obsidian',
  },
  {
    id: 'baby_puff',
    name: 'Puff',
    personality: 'Puff, watches clouds above the orchard',
    thankYouLine: 'That rock was comfy, yet bouncing with everyone in the village is best!',
    region: 'orchard',
    difficulty: 'medium',
    spotHint: 'On top of an Orchard boulder',
    x: 66.5,
    z: -62.0,
    yOffset: 1.15,
    furColor: 'cream',
    scarfColor: 'sky',
  },
  {
    id: 'baby_gale',
    name: 'Gale',
    personality: 'Gale, watches the giant windmill sails spin',
    thankYouLine: 'Whoosh! You climbed all the way to the top of Windmill Hill for me! Thank you!',
    region: 'orchard',
    difficulty: 'hard',
    spotHint: 'Atop Windmill Hill crest',
    x: 96.0,
    z: -60.0,
    furColor: 'snowdrop',
    scarfColor: 'sunbeam',
  },

  // Starlight Ridge (4)
  {
    id: 'baby_thistle',
    name: 'Thistle',
    personality: 'Thistle, hums along with mountain wind',
    thankYouLine: 'Brrr, it was breezy on the trail—thank you for bringing me back!',
    region: 'ridge',
    difficulty: 'easy',
    spotHint: 'Next to Starlight Ridge trail',
    x: -22.5,
    z: 31.5,
    furColor: 'lilac',
    scarfColor: 'lavender',
  },
  {
    id: 'baby_fern',
    name: 'Fern',
    personality: 'Fern, peeks through brass telescope lenses',
    thankYouLine: "Thanks! Barnaby's stars were sparkly, yet I missed hopping near the well!",
    region: 'ridge',
    difficulty: 'easy',
    spotHint: "Behind Barnaby's Observatory",
    x: -58.5,
    z: 65.5,
    furColor: 'pebble',
    scarfColor: 'clover',
  },
  {
    id: 'baby_spark',
    name: 'Spark',
    personality: 'Spark, counts shooting stars before dusk',
    thankYouLine: 'Thank you for finding my ridge bush! Now we can stargaze from the village!',
    region: 'ridge',
    difficulty: 'medium',
    spotHint: 'Inside a Starlight Ridge bush',
    x: -39.0,
    z: 58.0,
    furColor: 'peach',
    scarfColor: 'sunflower',
  },
  {
    id: 'baby_nova',
    name: 'Nova',
    personality: 'Nova, sings to shimmering ridge crystals',
    thankYouLine: 'You climbed the highest ridge rock to rescue me—thank you, hero bunny!',
    region: 'ridge',
    difficulty: 'hard',
    spotHint: 'Atop the high Starlight Ridge rock',
    x: -70.0,
    z: 72.0,
    yOffset: 1.25,
    furColor: 'lilac',
    scarfColor: 'sky',
  },
  {
    id: 'baby_splash',
    name: 'Splash',
    personality: 'Splash, marooned on River Island waiting for a boat rescue!',
    thankYouLine: 'Ahoy!! Thank you for sailing out to River Island to bring me home!',
    region: 'meadows',
    difficulty: 'hard',
    spotHint: 'Marooned on Bramble River Island — sail there by boat!',
    x: RIVER_ISLAND_POS.x,
    z: RIVER_ISLAND_POS.z,
    furColor: 'cream',
    scarfColor: 'sky',
  },

  // --- 20 NEW RESCUE BUNNIES (Total: 45!) ---
  // Buttercup Meadows & Farm (5)
  {
    id: 'baby_buttercup',
    name: 'Buttercup',
    personality: 'Buttercup, naps beside the Red Barn hay bales',
    thankYouLine: 'Yay! The cows kept me company, and now I can hop home with you!',
    region: 'meadows',
    difficulty: 'easy',
    spotHint: 'Beside the Buttercup Red Barn',
    x: 80.5,
    z: 27.5,
    furColor: 'honey',
    scarfColor: 'sunflower',
  },
  {
    id: 'baby_marigold',
    name: 'Marigold',
    personality: 'Marigold, hides behind Buttercup Flower Cottage',
    thankYouLine: 'The giant sunflowers are so tall! Thank you for finding me!',
    region: 'meadows',
    difficulty: 'easy',
    spotHint: 'Near Buttercup Flower Cottage',
    x: 121.0,
    z: 14.0,
    furColor: 'peach',
    scarfColor: 'coral',
  },
  {
    id: 'baby_barley',
    name: 'Barley',
    personality: 'Barley, chases barn chicks around the silo',
    thankYouLine: 'Cheep cheep! Thanks for leading me back to Cloverfield!',
    region: 'meadows',
    difficulty: 'medium',
    spotHint: 'Behind the Red Barn silo',
    x: 94.0,
    z: 35.0,
    furColor: 'cinnamon',
    scarfColor: 'clover',
  },
  {
    id: 'baby_cloverleaf',
    name: 'Honeydew',
    personality: 'Honeydew, admires the southern meadow flowers',
    thankYouLine: 'What a sunny stroll! Let’s race back to the square!',
    region: 'meadows',
    difficulty: 'medium',
    spotHint: 'Southern Buttercup Meadows overlook',
    x: 78.0,
    z: 84.0,
    furColor: 'snowdrop',
    scarfColor: 'berry',
  },
  {
    id: 'baby_dandelion',
    name: 'Dandelion',
    personality: 'Dandelion, blows dandelion seeds into the breeze',
    thankYouLine: 'Make a wish! You found me in the far meadow!',
    region: 'meadows',
    difficulty: 'hard',
    spotHint: 'Far eastern meadow sunflower hill',
    x: 132.0,
    z: 46.0,
    furColor: 'cream',
    scarfColor: 'sunbeam',
  },

  // Starlight Ridge & Far Side of River (5)
  {
    id: 'baby_aurora',
    name: 'Aurora',
    personality: 'Aurora, watches sunsets from Starlight Chalet',
    thankYouLine: 'You made it all the way to the Chalet! Thank you!',
    region: 'ridge',
    difficulty: 'medium',
    spotHint: 'Beside Starlight Alpine Chalet',
    x: -102.0,
    z: 113.0,
    furColor: 'lilac',
    scarfColor: 'sky',
  },
  {
    id: 'baby_comet',
    name: 'Comet',
    personality: 'Comet, explores the far-west river canyon',
    thankYouLine: 'Whoa, you crossed the river to find me! Best bunny ever!',
    region: 'ridge',
    difficulty: 'medium',
    spotHint: 'Far west side of Bramble River',
    x: -134.0,
    z: 34.0,
    furColor: 'snowdrop',
    scarfColor: 'lavender',
  },
  {
    id: 'baby_quartz',
    name: 'Quartz',
    personality: 'Quartz, collects glittering amethyst shards',
    thankYouLine: 'Look how shiny these rocks are! Take me back to show Barnaby!',
    region: 'ridge',
    difficulty: 'hard',
    spotHint: 'High southern Starlight Ridge rocks',
    x: -86.0,
    z: 122.0,
    furColor: 'pebble',
    scarfColor: 'coral',
  },
  {
    id: 'baby_luna',
    name: 'Luna',
    personality: 'Luna, listens to the Starlight Cascade waterfall',
    thankYouLine: 'The waterfall mist tickled my ears! Thanks for finding me!',
    region: 'ridge',
    difficulty: 'medium',
    spotHint: 'Near Starlight Cascade pool',
    x: -41.0,
    z: 82.0,
    furColor: 'charcoal',
    scarfColor: 'sunbeam',
  },
  {
    id: 'baby_orion',
    name: 'Orion',
    personality: 'Orion, camps on the far western hillside',
    thankYouLine: 'I wandered way past the river! So happy you spotted me!',
    region: 'ridge',
    difficulty: 'hard',
    spotHint: 'Western canyon bluff across the river',
    x: -136.0,
    z: 66.0,
    furColor: 'espresso',
    scarfColor: 'sky',
  },

  // Pinecrest Mountain Town & Highland River (4)
  {
    id: 'baby_pinecone',
    name: 'Pinecone',
    personality: 'Pinecone, warms paws by the Pinecrest campfire',
    thankYouLine: 'The lakeside campfire was cozy, and now I am ready for home!',
    region: 'mountain',
    difficulty: 'medium',
    spotHint: 'Near the Pinecrest Lakeside Cabin',
    x: -133.0,
    z: -118.0,
    furColor: 'cinnamon',
    scarfColor: 'clover',
  },
  {
    id: 'baby_frosty',
    name: 'Frosty',
    personality: 'Frosty, watches boats glide across Pinecrest Lake',
    thankYouLine: 'Ahoy from the mountain lake! Let’s hop home!',
    region: 'mountain',
    difficulty: 'hard',
    spotHint: 'North shore of Pinecrest Lake',
    x: -116.0,
    z: -146.0,
    furColor: 'snowdrop',
    scarfColor: 'sky',
  },
  {
    id: 'baby_rapids',
    name: 'Rapids',
    personality: 'Rapids, cheers at the Highland Waterfall race start',
    thankYouLine: 'Splashy adventure! Thanks for trekking to the waterfall!',
    region: 'mountain',
    difficulty: 'hard',
    spotHint: 'Beside the Highland Waterfall bank',
    x: -45.0,
    z: -132.0,
    furColor: 'pebble',
    scarfColor: 'coral',
  },
  {
    id: 'baby_cedar',
    name: 'Cedar',
    personality: 'Cedar, counts alpine pines in Pinecrest Town',
    thankYouLine: 'The mountain pines smell amazing! Take me back to Cloverfield!',
    region: 'mountain',
    difficulty: 'medium',
    spotHint: 'Behind the western Pinecrest cabin',
    x: -149.0,
    z: -102.0,
    furColor: 'espresso',
    scarfColor: 'sunflower',
  },

  // Whispering Woods & Far-West Grove (3)
  {
    id: 'baby_willow',
    name: 'Willow',
    personality: 'Willow, peeks inside the Giant Hollow Log',
    thankYouLine: 'This mossy hollow log makes a great echo! Thank you!',
    region: 'woods',
    difficulty: 'easy',
    spotHint: 'Right beside the Giant Hollow Log',
    x: -47.0,
    z: -34.0,
    furColor: 'cream',
    scarfColor: 'clover',
  },
  {
    id: 'baby_lichen',
    name: 'Lichen',
    personality: 'Lichen, explores the quiet west riverbank woods',
    thankYouLine: 'So peaceful across the river! Let’s hop back together!',
    region: 'woods',
    difficulty: 'hard',
    spotHint: 'Far western Whispering Woods riverbank',
    x: -131.0,
    z: -28.0,
    furColor: 'charcoal',
    scarfColor: 'lavender',
  },
  {
    id: 'baby_bracken',
    name: 'Bracken',
    personality: 'Bracken, loves deep forest ferns',
    thankYouLine: 'You found my secret mossy hideout! Thank you!',
    region: 'woods',
    difficulty: 'hard',
    spotHint: 'Northern edge of Whispering Woods',
    x: -80.0,
    z: -96.0,
    furColor: 'peach',
    scarfColor: 'berry',
  },

  // Blossom Orchard & Cloverfield Outskirts (3)
  {
    id: 'baby_pippin',
    name: 'Pippin',
    personality: 'Pippin, snacks on crisp orchard apples',
    thankYouLine: 'Crunch crunch! Those orchard apples are delicious—thank you!',
    region: 'orchard',
    difficulty: 'easy',
    spotHint: 'In the Sunny Apple Orchard rows',
    x: 69.0,
    z: -74.0,
    furColor: 'honey',
    scarfColor: 'coral',
  },
  {
    id: 'baby_blossom',
    name: 'Blossom',
    personality: 'Blossom, dances under drifting cherry petals',
    thankYouLine: 'Look at the pink petals swirling! Let’s dance back to village!',
    region: 'orchard',
    difficulty: 'medium',
    spotHint: 'Far northeast Blossom Orchard hillside',
    x: 108.0,
    z: -62.0,
    furColor: 'peach',
    scarfColor: 'berry',
  },
  {
    id: 'baby_peaches',
    name: 'Peaches',
    personality: 'Peaches, watches Toad’s boathouse boats drift past',
    thankYouLine: 'I loved watching the boats dock! Thanks for finding me!',
    region: 'village',
    difficulty: 'easy',
    spotHint: 'South Cloverfield meadow edge near your garden',
    x: -18.0,
    z: 48.8,
    furColor: 'peach',
    scarfColor: 'sunbeam',
  },
];

export function formatQuestCost(cost: QuestCost): string {
  const parts: string[] = [];
  if (cost.carrots) parts.push(`${cost.carrots} Carrots`);
  if (cost.goldenCarrots)
    parts.push(`${cost.goldenCarrots} Golden Carrot${cost.goldenCarrots > 1 ? 's' : ''}`);
  if (cost.berries) parts.push(`${cost.berries} Wild Berries`);
  if (cost.clovers) parts.push(`${cost.clovers} Lucky Clovers`);
  if (cost.mushrooms) parts.push(`${cost.mushrooms} Forest Mushrooms`);
  if (cost.apples) parts.push(`${cost.apples} Orchard Apples`);
  return parts.join(' + ');
}

export interface StaticBoxCollider {
  cx: number;
  cz: number;
  cosR: number;
  sinR: number;
  halfW: number;
  halfD: number;
  /** Optional bottom/top Y offset above terrain at (cx, cz) */
  height?: number;
  /** Optional building id for door/rooftop queries */
  buildingId?: string;
}

export interface WorldLayout {
  collectibles: CollectibleDef[];
  trees: TreePlacement[];
  rocks: RockPlacement[];
  shrubs: ShrubPlacement[];
  mushrooms: MushroomPlacement[];
  colliders: StaticCollider[];
  boxColliders: StaticBoxCollider[];
}

export const WORLD_LAYOUT: WorldLayout = (() => {
  const rand = mulberry32(202608);
  const collectibles: CollectibleDef[] = [];
  const trees: TreePlacement[] = [];
  const rocks: RockPlacement[] = [];
  const shrubs: ShrubPlacement[] = [];
  const mushrooms: MushroomPlacement[] = [];
  const colliders: StaticCollider[] = [];
  const boxColliders: StaticBoxCollider[] = [];

  const pushLocalBox = (
    ox: number,
    oz: number,
    rotation: number,
    scale: number,
    lx: number,
    lz: number,
    halfW: number,
    halfD: number,
    height?: number,
    buildingId?: string,
  ) => {
    const cosR = Math.cos(rotation);
    const sinR = Math.sin(rotation);
    boxColliders.push({
      cx: ox + (lx * cosR + lz * sinR) * scale,
      cz: oz + (-lx * sinR + lz * cosR) * scale,
      cosR,
      sinR,
      halfW: halfW * scale,
      halfD: halfD * scale,
      height: height !== undefined ? height * scale : undefined,
      buildingId,
    });
  };

  for (const b of BUILDINGS) {
    const s = b.scale ?? 1;
    const cosR = Math.cos(b.rotation);
    const sinR = Math.sin(b.rotation);
    const toWorld = (lx: number, lz: number) => ({
      x: b.x + (lx * cosR + lz * sinR) * s,
      z: b.z + (-lx * sinR + lz * cosR) * s,
    });
    if (b.kind === 'cottage') {
      // Exact rotated cottage walls + stone plinth sill (5.2x4.2 walls, 5.6x4.6 plinth) + front door trim
      // Leaves welcome mat (local z = 3.25) and trigger (z = 3.65) wide open!
      pushLocalBox(b.x, b.z, b.rotation, s, 0, 0, 2.74, 2.28, 5.4, b.id);
      // Inner fallback circles + hanging signpost post
      [
        [-1.35, -0.85],
        [1.35, -0.85],
        [-1.35, 0.85],
        [1.35, 0.85],
      ].forEach(([lx, lz]) => {
        const p = toWorld(lx, lz);
        colliders.push({ x: p.x, z: p.z, radius: 1.55 * s });
      });
      // Freestanding hanging yard signpost (matches environment.ts buildCottage postX = ±2.15, postZ = 3.55)
      const signSide = b.id === 'poppy_cottage' || b.id === 'oliver_cottage' || b.id === 'meadow_cottage' ? -1 : 1;
      const sp = toWorld(signSide * 2.15, 3.55);
      colliders.push({ x: sp.x, z: sp.z, radius: 0.22 * s });
    } else if (b.kind === 'burrow') {
      // Full rotated mound ellipse + porch arch/lantern posts/mailbox/signpost/firewood/bench/trellis legs
      // Leaves a clean wide straight path straight up to the welcome mat (local x in [-1.15, +1.15], z >= 4.78)
      const moundCircles: Array<[number, number, number]> = [
        [0, -0.05, 4.46],
        [-1.55, 0, 3.28],
        [1.55, 0, 3.28],
        [-2.55, 0, 2.28],
        [2.55, 0, 2.28],
        [0, -1.25, 3.35],
        // Porch side hood walls & carved stone arch voussoirs
        [-1.68, 3.62, 0.56],
        [1.68, 3.62, 0.56],
        [-1.68, 4.08, 0.44],
        [1.68, 4.08, 0.44],
        // Twin porch lantern posts
        [-1.85, 4.42, 0.22],
        [1.85, 4.42, 0.22],
        // Front mailbox post & hanging "Home Burrow" signpost
        [-2.45, 4.35, 0.34],
        [2.38, 4.55, 0.26],
        // West firewood shelter & East oak garden bench
        [-4.65, 0.5, 0.78],
        [-4.65, 1.15, 0.48],
        [-4.65, -0.15, 0.48],
        [4.85, 0.2, 0.68],
        [4.85, 0.75, 0.45],
        [4.85, -0.35, 0.45],
        // Rear berry-vine trellis posts
        [-1.75, -4.65, 0.36],
        [1.75, -4.65, 0.36],
      ];
      for (const [lx, lz, lr] of moundCircles) {
        const p = toWorld(lx, lz);
        colliders.push({ x: p.x, z: p.z, radius: lr * s });
      }
      // Solid porch hood, stone arch & closed door plane (door face at z=4.06, hood front at 4.20)
      // Stopping bunny center at z=4.22+bunnyRadius keeps ears & nose cleanly outside while standing right on the mat (z=4.78)!
      pushLocalBox(b.x, b.z, b.rotation, s, 0, 3.68, 1.78, 0.56, 3.0, b.id);
      // Solid west firewood rack & east garden bench footprints
      pushLocalBox(b.x, b.z, b.rotation, s, -4.65, 0.5, 0.56, 0.9, 1.35, b.id);
      pushLocalBox(b.x, b.z, b.rotation, s, 4.85, 0.2, 0.42, 0.82, 1.15, b.id);
    } else if (b.kind === 'well') {
      colliders.push({ x: b.x, z: b.z, radius: 1.45 });
    } else if (b.kind === 'stall') {
      colliders.push({ x: b.x, z: b.z, radius: 1.9 });
    } else if (b.kind === 'windmill') {
      colliders.push({ x: b.x, z: b.z, radius: 2.8 * s });
    } else if (b.kind === 'order_board') {
      colliders.push({ x: b.x, z: b.z, radius: 2.05 });
    } else if (b.kind === 'brigade_post') {
      colliders.push({ x: b.x, z: b.z, radius: 1.45 });
    } else if (b.kind === 'hop_run_booth') {
      colliders.push({ x: b.x, z: b.z, radius: 2.15 });
    } else if (b.kind === 'hare_vester_booth') {
      colliders.push({ x: b.x, z: b.z, radius: 2.35 });
    } else if (b.kind === 'root_loot_arch') {
      colliders.push({ x: b.x, z: b.z, radius: 2.45 });
    } else if (b.kind === 'burrow_bedtime_table') {
      colliders.push({ x: b.x, z: b.z, radius: 1.95 });
    } else if (b.kind === 'regrow_bell') {
      colliders.push({ x: b.x, z: b.z, radius: 0.95 });
    }
  }

  // Carpenter's Village Workshop Pavilion collider (15.5, 9.5)
  colliders.push({ x: 15.5, z: 9.5, radius: 2.25 });

  // Cloverfield Arcade Directory Guide board collider
  colliders.push({ x: DOWNTOWN_ARCADE_GUIDE_POS.x, z: DOWNTOWN_ARCADE_GUIDE_POS.z, radius: 0.72 });

  // Wrench & Whiskers Downtown Mechanic Shop solid building box + fallback circle (front driveway open!)
  pushLocalBox(MECHANIC_SHOP_POS.x, MECHANIC_SHOP_POS.z, MECHANIC_SHOP_ROT, 1, 0, -0.2, 3.35, 2.75, 4.8, 'mechanic_shop');
  colliders.push({
    x: Number((MECHANIC_SHOP_POS.x - Math.sin(MECHANIC_SHOP_ROT) * 0.6).toFixed(2)),
    z: Number((MECHANIC_SHOP_POS.z - Math.cos(MECHANIC_SHOP_ROT) * 0.6).toFixed(2)),
    radius: 3.15,
  });
  // Whispering Woods Toadstool Hop start arch posts (wide walk-through center at -79.2, -11.5)
  colliders.push({ x: -79.2, z: -13.7, radius: 0.55 });
  colliders.push({ x: -79.2, z: -9.3, radius: 0.55 });

  // Toad's Tackle & Boat Shop solid rotated box + fallback circle
  pushLocalBox(TOAD_TACKLE_POS.x, TOAD_TACKLE_POS.z, -Math.PI * 0.68, 1, 0, -0.35, 2.38, 1.85, 4.8, 'toad_tackle');
  colliders.push({ x: TOAD_TACKLE_POS.x, z: TOAD_TACKLE_POS.z, radius: 2.35 });

  // Pinecrest Mountain Town alpine cabins exact rotated boxes & porch posts
  for (let ci = 0; ci < PINECREST_CABINS.length; ci++) {
    const cab = PINECREST_CABINS[ci];
    pushLocalBox(cab.x, cab.z, cab.rotation, cab.scale, 0, 0, 2.68, 2.28, 5.4, ci === 0 ? 'pinecrest_cabin' : `pinecrest_cabin_${ci}`);
    const cosR = Math.cos(cab.rotation);
    const sinR = Math.sin(cab.rotation);
    for (const px of [-2.35, 2.35]) {
      colliders.push({
        x: cab.x + (px * cosR + 3.45 * sinR) * cab.scale,
        z: cab.z + (-px * sinR + 3.45 * cosR) * cab.scale,
        radius: 0.22 * cab.scale,
      });
    }
  }

  // Buttercup Meadows Red Barn exact rotated box & Silo (exact rotated silo offset: local (5.1, -1.6) at rot -0.55!)
  pushLocalBox(MEADOW_BARN_POS.x, MEADOW_BARN_POS.z, -0.55, 1, 0, 0, 3.65, 2.95, 6.8, 'meadow_barn');
  {
    const cosB = Math.cos(-0.55);
    const sinB = Math.sin(-0.55);
    colliders.push({
      x: MEADOW_BARN_POS.x + (5.1 * cosB - 1.6 * sinB),
      z: MEADOW_BARN_POS.z + (-5.1 * sinB - 1.6 * cosB),
      radius: 2.15,
    });
  }
  colliders.push({ x: FARM_BUNNY_HUT_POS.x, z: FARM_BUNNY_HUT_POS.z, radius: 3.5 });
  colliders.push({ x: FARM_EGG_GAME_POS.x, z: FARM_EGG_GAME_POS.z, radius: 1.0, jumpable: true });
  colliders.push({ x: FARM_SHEEP_GAME_POS.x, z: FARM_SHEEP_GAME_POS.z, radius: 1.0, jumpable: true });
  // Horse Corral perimeter posts — EXACT match to environment.ts with WIDE-OPEN NORTH EXIT facing the Arena!
  // South back rail (z = +5.5)
  for (let px = -6.5; px <= 6.51; px += 3.25) {
    colliders.push({ x: FARM_HORSE_CORRAL_POS.x + px, z: FARM_HORSE_CORRAL_POS.z + 5.5, radius: 0.42, jumpable: true });
  }
  // West (x = -6.5) & East (x = +6.5) side rails — NORTH side (z < -4.2) completely wide open (13m!)
  for (const sx of [-6.5, 6.5]) {
    for (const pz of [2.3, -0.9, -4.1]) {
      colliders.push({ x: FARM_HORSE_CORRAL_POS.x + sx, z: FARM_HORSE_CORRAL_POS.z + pz, radius: 0.42, jumpable: true });
    }
  }
  for (const [hx, hz] of MEADOW_HAY_COORDS) {
    colliders.push({ x: hx, z: hz, radius: 1.38, jumpable: true });
  }

  // Giant Hollow Mossy Log continuous solid outer bark side-wall colliders (zero clipping sideways into the log!)
  {
    const cosR = Math.cos(HOLLOW_LOG.rotation);
    const sinR = Math.sin(HOLLOW_LOG.rotation);
    const wallOffsetZ = HOLLOW_LOG.radius + 0.34;
    for (let li = -3.4; li <= 3.41; li += 1.13) {
      for (const lz of [-wallOffsetZ, wallOffsetZ]) {
        colliders.push({
          x: HOLLOW_LOG.x + li * cosR + lz * sinR,
          z: HOLLOW_LOG.z - li * sinR + lz * cosR,
          radius: 0.72,
        });
      }
    }
  }

  // River structures: waterfall cliff shoulders, glowing mushroom tunnel outer sides, Pinecrest cabins
  for (const rc of RIVER_WORLD_COLLIDERS) {
    colliders.push(rc);
  }

  // Apple Orchard tree trunks & Land Treasure Chests colliders
  for (const at of APPLE_ORCHARD_TREES) {
    colliders.push({ x: at.x, z: at.z, radius: 0.65 * at.scale });
  }
  for (const ch of LAND_CHESTS) {
    colliders.push({ x: ch.x, z: ch.z, radius: 0.86, jumpable: true });
  }
  for (const spot of OUTDOOR_ACTIVITY_SPOTS) {
    if (spot.colliderRadius > 0) {
      colliders.push({
        x: spot.x,
        z: spot.z,
        radius: spot.colliderRadius,
        jumpable: spot.colliderRadius <= 1.85,
      });
    }
  }

  // Note: HOP_ROCKS, ROCK_PILLAR, and built VILLAGE_PROJECTS use 3D height-aware solid collision in engine.ts!

  const isNearBuilding = (x: number, z: number, minPad = 9.0) => {
    for (const b of BUILDINGS) {
      if (Math.hypot(x - b.x, z - b.z) < minPad) return true;
    }
    if (Math.hypot(x - MEADOW_BARN_POS.x, z - MEADOW_BARN_POS.z) < minPad + 4.5) return true;
    if (Math.hypot(x - FARM_BUNNY_HUT_POS.x, z - FARM_BUNNY_HUT_POS.z) < minPad + 3.0) return true;
    if (Math.hypot(x - FARM_HORSE_CORRAL_POS.x, z - FARM_HORSE_CORRAL_POS.z) < minPad + 4.5) return true;
    if (Math.hypot(x - FARM_DUCK_POND_POS.x, z - FARM_DUCK_POND_POS.z) < minPad + 3.5) return true;
    if (Math.hypot(x - FARM_TRACTOR_POS.x, z - FARM_TRACTOR_POS.z) < minPad + 1.2) return true;
    // Keep the entire Golden Cornfield & Horse Show-Jumping Arena wide open & clutter-free!
    if (
      Math.abs(x - CORNFIELD_ZONE.x) < CORNFIELD_ZONE.halfW + Math.min(4, minPad * 0.4) &&
      Math.abs(z - CORNFIELD_ZONE.z) < CORNFIELD_ZONE.halfD + Math.min(4, minPad * 0.4)
    ) {
      return true;
    }
    if (
      Math.abs(x - HORSE_ARENA_ZONE.x) < HORSE_ARENA_ZONE.halfW + Math.min(4, minPad * 0.4) &&
      Math.abs(z - HORSE_ARENA_ZONE.z) < HORSE_ARENA_ZONE.halfD + Math.min(4, minPad * 0.4)
    ) {
      return true;
    }
    if (Math.hypot(x - FARM_EGG_GAME_POS.x, z - FARM_EGG_GAME_POS.z) < minPad + 0.5) return true;
    if (Math.hypot(x - FARM_SHEEP_GAME_POS.x, z - FARM_SHEEP_GAME_POS.z) < minPad + 0.5) return true;
    if (Math.hypot(x - MEADOW_COTTAGE_POS.x, z - MEADOW_COTTAGE_POS.z) < minPad + 2.5) return true;
    if (Math.hypot(x - RIDGE_CHALET_POS.x, z - RIDGE_CHALET_POS.z) < minPad + 2.5) return true;
    if (Math.hypot(x - -18.0, z - 58.0) < minPad + 6.5) return true;
    if (Math.hypot(x - 15.5, z - 9.5) < minPad + 2.2) return true;
    // Keep ALL buildable village project plots generously clear of random trees/rocks/shrubs (room for Lv.20 expansions!)
    if (Math.hypot(x - -21.0, z - -39.0) < minPad + 5.5) return true; // Baby Bunny Playground
    if (Math.hypot(x - 14.0, z - -35.5) < minPad + 5.2) return true; // Hazel's Bakery Patio
    if (Math.hypot(x - -48.0, z - 28.0) < minPad + 5.5) return true; // Butterfly Conservatory
    if (Math.hypot(x - 60.0, z - 26.0) < minPad + 5.8) return true; // Buttercup Meadow Bandstand
    if (Math.hypot(x - -104.0, z - 18.0) < minPad + 5.6) return true; // Westbank Riverside Gazebo
    if (Math.hypot(x - 86.0, z - -86.0) < minPad + 5.8) return true; // Orchard Apple Cider Press
    if (Math.hypot(x - -88.0, z - 92.0) < minPad + 6.0) return true; // Starlight Stargazing Pavilion
    if (Math.hypot(x - TOAD_TACKLE_POS.x, z - TOAD_TACKLE_POS.z) < minPad + 2.2) return true;
    if (Math.hypot(x - PINECREST_TOWN_POS.x, z - PINECREST_TOWN_POS.z) < minPad + 12.0) return true;
    if (Math.hypot(x - GRAND_LODGE_POS.x, z - GRAND_LODGE_POS.z) < minPad + 36.0) return true;
    // Keep Wrench & Whiskers Mechanic Shop & driveway, Whispering Woods Toadstool Hop glade, and all 6 themed car parking pads clear!
    if (Math.hypot(x - MECHANIC_SHOP_POS.x, z - MECHANIC_SHOP_POS.z) < minPad + 5.2) return true;
    if (Math.hypot(x - -94.0, z - -13.5) < 18.5) return true;
    const carSpawnPads: Array<[number, number]> = [
      [MECHANIC_DRIVEWAY_POS.x, MECHANIC_DRIVEWAY_POS.z],
      [-62.0, -16.5],
      [48.0, -48.0],
      [-38.0, 48.0],
      [58.0, 4.0],
      [-116.0, -92.0],
    ];
    for (let i = 0; i < carSpawnPads.length; i++) {
      if (Math.hypot(x - carSpawnPads[i][0], z - carSpawnPads[i][1]) < 5.8) return true;
    }
    for (const spot of OUTDOOR_ACTIVITY_SPOTS) {
      if (Math.hypot(x - spot.x, z - spot.z) < minPad + 1.0) return true;
    }
    return false;
  };

  const isInPondZone = (x: number, z: number, pad = 2.0) =>
    Math.hypot(x - POND_CENTER.x, z - POND_CENTER.z) < POND_RADIUS + pad;

  const isInAnyWater = (x: number, z: number, pad = 3.8) =>
    getStreamDepth(x, z) > 0.08 ||
    isInPondZone(x, z, pad * 0.65) ||
    isPointInRiverOrLake(x, z, pad);

  const isNearAnyDoorOrLandmark = (x: number, z: number, doorPad = 7.0, landmarkPad = 7.5) => {
    // Never place props, trees, or mushrooms blocking any cottage door!
    for (const d of HOUSE_DOORS) {
      if (Math.hypot(x - d.outsideX, z - d.outsideZ) < doorPad) return true;
    }
    // Keep Starlight Ridge Crystal Arch & its trail sign completely clear of overlapping trees!
    if (Math.hypot(x - RIDGE_CRYSTAL_ARCH_POS.x, z - RIDGE_CRYSTAL_ARCH_POS.z) < 11.5) return true;
    // Keep Oliver's Seed Stall, Toad's Tackle Shop, Carpenter's Workshop & Sunbell unobstructed
    if (Math.hypot(x - -24.0, z - -52.0) < 7.5) return true;
    if (Math.hypot(x - TOAD_TACKLE_POS.x, z - TOAD_TACKLE_POS.z) < 8.5) return true;
    if (Math.hypot(x - 12.5, z - 6.5) < 7.5) return true;
    const bellBld = BUILDINGS.find((b) => b.kind === 'regrow_bell');
    if (bellBld && Math.hypot(x - bellBld.x, z - bellBld.z) < 7.0) return true;
    // Keep initial player spawn Plaza & ALL dual-location Arcade Booths completely unobstructed
    if (Math.hypot(x - 0, z - 5.2) < 7.5) return true;
    for (const booth of ARCADE_BOOTH_LOCATIONS) {
      if (Math.hypot(x - booth.x, z - booth.z) < 6.8) return true;
    }
    for (const lm of LANDMARKS) {
      if (Math.hypot(x - lm.x, z - lm.z) < landmarkPad) return true;
    }
    return false;
  };

  const isNearBabySpot = (x: number, z: number, pad = 2.8) =>
    BABY_BUNNIES.some((baby) => Math.hypot(x - baby.x, z - baby.z) < pad);

  const isNearAnyBridgeCorridor = (x: number, z: number, padAlong = 6.5, padSide = 3.2) => {
    for (let i = 0; i < RIVER_BRIDGES.length; i++) {
      const br = RIVER_BRIDGES[i];
      const dx = x - br.x;
      const dz = z - br.z;
      const cos = Math.cos(br.yaw);
      const sin = Math.sin(br.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) <= br.span + padAlong && Math.abs(lz) <= br.halfWidth + padSide) {
        return true;
      }
    }
    return false;
  };

  const isNearScenicSpot = (x: number, z: number, pad = 6.2) => {
    if (Math.hypot(x - HOLLOW_LOG.x, z - HOLLOW_LOG.z) < pad + 1.5) return true;
    if (isPointInRiverOrLake(x, z, 4.0)) return true;
    if (isNearAnyDoorOrLandmark(x, z, 7.0, 7.2)) return true;
    for (let i = 0; i < RIVER_DOCKS.length; i++) {
      if (Math.hypot(x - RIVER_DOCKS[i].x, z - RIVER_DOCKS[i].z) < 11.0) return true;
    }
    if (isNearAnyBridgeCorridor(x, z, 6.8, 3.2)) return true;
    for (const wf of WATERFALLS) {
      if (Math.hypot(x - wf.x, z - wf.z) < pad + 1.5) return true;
      if (Math.hypot(x - wf.poolX, z - wf.poolZ) < pad) return true;
    }
    return false;
  };

  // Curated trail carrots guiding out across all regions
  const guidedCarrots: Array<[number, number]> = [
    [0, 3],
    [0, -1],
    [4, -5],
    [11, -5],
    [17, -5],
    [BRIDGE_X, BRIDGE_Z],
    [34, -4],
    [40, 2],
    [45, 9],
    [48, 12],
    [44, 13],
    [-8, -14],
    [-15, -23],
    [-23, -34],
    [-31, -43],
    [NORTH_BRIDGE_X, NORTH_BRIDGE_Z],
    [44, -44],
    [60, -45],
    [-16, 18],
    [-28, 34],
    [-40, 48],
  ];

  guidedCarrots.forEach(([cx, cz], i) => {
    collectibles.push({
      id: `carrot_guide_${i}`,
      type: 'carrot',
      x: cx,
      z: cz,
      region: getRegionAt(cx, cz).id,
    });
  });

  // Abundant carrots across all 5 regions + dense outer borderlands exploration rewards!
  let carrotCount = 0;
  let attempts = 0;
  while (carrotCount < 134 && attempts < 2200) {
    attempts++;
    const angle = rand() * Math.PI * 2;
    const isRimBias = carrotCount >= 106;
    const isOuterBias = !isRimBias && carrotCount >= 74;
    const dist = isRimBias
      ? 148 + rand() * 72
      : isOuterBias
        ? 82 + rand() * 68
        : 14 + rand() * 116;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (isInAnyWater(x, z, 3.2)) continue;
    if (isNearBuilding(x, z, 6.4)) continue;
    if (isNearAnyDoorOrLandmark(x, z, 5.2, 3.5)) continue;
    if (Math.hypot(x - MEADOW_BARN_POS.x, z - MEADOW_BARN_POS.z) < 9.0) continue;
    if (collectibles.some((c) => Math.hypot(c.x - x, c.z - z) < 5.2)) continue;

    collectibles.push({
      id: `carrot_field_${carrotCount}`,
      type: 'carrot',
      x,
      z,
      region: getRegionAt(x, z).id,
    });
    carrotCount++;
  }

  // Wild Berries across inner, outer & borderland meadows, orchard, and ridge
  let berryCount = 0;
  let berryAttempts = 0;
  while (berryCount < 68 && berryAttempts < 1600) {
    berryAttempts++;
    const angle = rand() * Math.PI * 2;
    const isRimBias = berryCount >= 52;
    const isOuterBias = !isRimBias && berryCount >= 34;
    const dist = isRimBias
      ? 148 + rand() * 72
      : isOuterBias
        ? 82 + rand() * 68
        : 18 + rand() * 112;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (isInAnyWater(x, z, 3.2)) continue;
    if (isNearBuilding(x, z, 6.4)) continue;
    if (isNearAnyDoorOrLandmark(x, z, 5.2, 3.5)) continue;
    if (Math.hypot(x - MEADOW_BARN_POS.x, z - MEADOW_BARN_POS.z) < 9.0) continue;
    if (collectibles.some((c) => Math.hypot(c.x - x, c.z - z) < 5.0)) continue;

    collectibles.push({
      id: `berry_${berryCount}`,
      type: 'berry',
      x,
      z,
      region: getRegionAt(x, z).id,
    });
    berryCount++;
  }

  // Forest Mushrooms in Whispering Woods & Starlight Ridge (NEVER in rivers, lakes, or doorways!)
  let mushCount = 0;
  let mushAttempts = 0;
  while (mushCount < 36 && mushAttempts < 1400) {
    mushAttempts++;
    const inRidge = mushCount >= 22;
    const x = inRidge ? -16 - rand() * 98 : -16 - rand() * 98;
    const z = inRidge ? 30 + rand() * 88 : -18 - rand() * 94;
    if (Math.hypot(x, z) > WORLD_PLAYABLE_RADIUS - 8) continue;
    if (isInAnyWater(x, z, 4.2)) continue;
    if (isNearBuilding(x, z, 7.2)) continue;
    if (isNearAnyDoorOrLandmark(x, z, 6.8, 4.5)) continue;
    if (collectibles.some((c) => Math.hypot(c.x - x, c.z - z) < 5.0)) continue;

    collectibles.push({
      id: `mush_collect_${mushCount}`,
      type: 'mushroom',
      x,
      z,
      region: getRegionAt(x, z).id,
    });
    mushCount++;
  }

  // Golden Carrots at scenic overlooks & outer perimeter corners across all 5 regions
  const goldenSpots: Array<[number, number]> = [
    [66, 24],
    [-38, -53],
    [54, -28],
    [-26, 22],
    [22, 46],
    [-55, -18],
    [88, -62],
    [-64, 76],
    [76, -16],
    [-76, 46],
    // 6 Outer-World Golden Carrots rewarding deep exploration!
    [108, 44],
    [72, 92],
    [-92, -68],
    [-46, -104],
    [98, -82],
    [-92, 82],
  ];
  goldenSpots.forEach(([gx, gz], i) => {
    collectibles.push({
      id: `golden_carrot_${i}`,
      type: 'golden_carrot',
      x: gx,
      z: gz,
      region: getRegionAt(gx, gz).id,
    });
  });

  // Abundant Lucky Four-Leaf Clovers (32 outdoors + 2 indoors!)
  const cloverSpots: Array<[number, number]> = [
    [-7, 6],
    [9, 6],
    [15, -3],
    [22, 16],
    [38, -22],
    [58, 4],
    [-20, -40],
    [-42, -32],
    [8, 28],
    [72, 10],
    [34, 38],
    [-16, 48],
    [36, -42],
    [52, -52],
    [68, -32],
    [82, -36],
    [-24, 28],
    [-38, 56],
    [-52, 42],
    [-66, 58],
    [-44, 78],
    [48, -16],
    [-28, -16],
    [20, 48],
    // 8 Outer-World Clovers
    [102, 18],
    [92, 72],
    [34, 104],
    [-36, 108],
    [-104, 36],
    [-102, -32],
    [-66, -100],
    [56, -104],
  ];
  cloverSpots.forEach(([lx, lz], i) => {
    collectibles.push({
      id: `clover_${i}`,
      type: 'clover',
      x: lx,
      z: lz,
      region: getRegionAt(lx, lz).id,
    });
  });

  // Harvestable Wooden Apple Baskets (16 in the Sunny Apple Orchard + 8 scattered across Village, Meadows & Pinecrest!)
  const appleBasketSpots: Array<[number, number]> = [
    // Sunny Apple Orchard Grove (right beside the apple-laden trees!)
    [55.6, -54.2],
    [64.6, -54.4],
    [73.5, -54.2],
    [82.4, -54.6],
    [55.4, -65.2],
    [64.5, -65.5],
    [73.6, -65.2],
    [82.6, -65.4],
    [55.6, -76.2],
    [64.4, -76.4],
    [73.5, -76.2],
    [82.5, -76.4],
    [49.8, -34.6],
    [63.8, -46.5],
    [87.6, -40.5],
    [97.5, -66.5],
    // Scattered Village, Meadow, Woods & Pinecrest Mountain Town apple baskets
    [16.5, -23.0], // Outside Hazel's Bakery
    [16.8, 3.5], // Beside Market Stall
    [43.5, 13.5], // Sunny Carrot Gardens edge
    [64.0, 27.5], // Buttercup Hill picnic
    [79.0, 32.0], // Meadow Barn yard
    [-22.0, -3.5], // Near Poppy's Cottage
    [-128.0, -112.0], // Pinecrest Mountain Town boardwalk
    [-134.0, -104.0], // Pinecrest alpine cabin porch
  ];
  appleBasketSpots.forEach(([ax, az], i) => {
    collectibles.push({
      id: `apple_basket_${i}`,
      type: 'apple',
      x: ax,
      z: az,
      region: getRegionAt(ax, az).id,
    });
  });

  // Rich themed indoor collectibles inside all enterable houses & Grand Hare Lodge (regrows over time!)
  HOUSE_DOORS.forEach((door) => {
    const addIndoor = (
      id: string,
      type: CollectibleDef['type'],
      lx: number,
      lz: number,
      yOffset = 0.08,
    ) => {
      collectibles.push({
        id,
        type,
        x: door.interiorCenterX + lx,
        z: door.interiorCenterZ + lz,
        yOffset,
        region: door.region,
        interiorId: door.id,
      });
    };

    if (door.theme === 'burrow') {
      addIndoor('indoor_burrow_carrot', 'carrot', -3.6, -2.6);
      addIndoor('indoor_burrow_golden', 'golden_carrot', 2.4, -4.4);
      addIndoor('indoor_burrow_clover', 'clover', -4.2, 4.2);
      addIndoor('indoor_burrow_berry', 'berry', 2.2, 4.6);
    } else if (door.theme === 'garden') {
      addIndoor('indoor_poppy_clover', 'clover', 3.4, -2.2);
      addIndoor('indoor_poppy_clover2', 'clover', -3.8, -1.8);
      addIndoor('indoor_poppy_berry', 'berry', 3.6, 4.4);
      addIndoor('indoor_poppy_mushroom', 'mushroom', -4.2, 4.5);
      addIndoor('indoor_poppy_carrot', 'carrot', 0.0, -3.4);
    } else if (door.theme === 'bakery') {
      addIndoor('indoor_hazel_golden', 'golden_carrot', -0.8, -3.6);
      addIndoor('indoor_hazel_carrot1', 'carrot', -2.8, 1.4);
      addIndoor('indoor_hazel_carrot2', 'carrot', 4.6, 1.2);
      addIndoor('indoor_hazel_berry', 'berry', -2.6, 4.8);
      addIndoor('indoor_hazel_golden2', 'golden_carrot', 5.2, -5.8);
    } else if (door.theme === 'explorer') {
      addIndoor('indoor_oliver_mushroom', 'mushroom', -3.4, -2.8);
      addIndoor('indoor_oliver_mushroom2', 'mushroom', 3.2, -2.6);
      addIndoor('indoor_oliver_carrot1', 'carrot', -3.6, 4.2);
      addIndoor('indoor_oliver_clover', 'clover', 3.0, 4.6);
      addIndoor('indoor_oliver_berry', 'berry', 0.0, -3.2);
    } else if (door.theme === 'millhouse') {
      addIndoor('indoor_millhouse_clover', 'clover', 3.6, -2.4);
      addIndoor('indoor_millhouse_golden', 'golden_carrot', -2.4, -3.4);
      addIndoor('indoor_millhouse_berry', 'berry', 3.4, 4.4);
      addIndoor('indoor_millhouse_carrot', 'carrot', -2.8, 4.6);
    } else if (door.theme === 'observatory') {
      addIndoor('indoor_observatory_golden', 'golden_carrot', -3.5, -2.6);
      addIndoor('indoor_observatory_golden2', 'golden_carrot', 3.4, -2.2);
      addIndoor('indoor_observatory_clover', 'clover', -3.2, 4.4);
      addIndoor('indoor_observatory_mushroom', 'mushroom', 3.6, 4.2);
      addIndoor('indoor_observatory_berry', 'berry', 0.0, -3.2);
    } else if (door.theme === 'barn') {
      addIndoor('indoor_barn_carrot1', 'carrot', -3.2, -2.2);
      addIndoor('indoor_barn_carrot2', 'carrot', 3.6, -2.0);
      addIndoor('indoor_barn_apple', 'apple', -3.4, 4.0);
      addIndoor('indoor_barn_clover', 'clover', 3.2, 4.4);
      addIndoor('indoor_barn_golden', 'golden_carrot', 0.0, -3.0);
    } else if (door.theme === 'meadow_cottage') {
      addIndoor('indoor_mc_clover', 'clover', -3.4, -2.4);
      addIndoor('indoor_mc_berry', 'berry', 3.2, -2.0);
      addIndoor('indoor_mc_carrot', 'carrot', -3.0, 4.2);
      addIndoor('indoor_mc_golden', 'golden_carrot', 3.4, 4.2);
    } else if (door.theme === 'cabin') {
      addIndoor('indoor_cabin_apple', 'apple', -3.2, -2.2);
      addIndoor('indoor_cabin_berry', 'berry', 3.4, -2.2);
      addIndoor('indoor_cabin_mushroom', 'mushroom', -3.4, 4.2);
      addIndoor('indoor_cabin_golden', 'golden_carrot', 3.2, 4.4);
    } else if (door.theme === 'chalet') {
      addIndoor('indoor_chalet_golden', 'golden_carrot', -3.2, -2.6);
      addIndoor('indoor_chalet_clover', 'clover', 3.4, -2.4);
      addIndoor('indoor_chalet_mushroom', 'mushroom', -3.4, 4.2);
      addIndoor('indoor_chalet_apple', 'apple', 3.2, 4.4);
    } else if (door.theme === 'grand_lodge') {
      if (door.id === GRAND_LODGE_ID) {
        // --- FOYER WALK-IN (immediately visible right when stepping inside!) ---
        addIndoor('indoor_lodge_foyer_carrot_c', 'carrot', 0.0, 10.0, 0.06);
        addIndoor('indoor_lodge_foyer_berry_w', 'berry', -2.4, 7.6, 0.06);
        addIndoor('indoor_lodge_foyer_apple_e', 'apple', 2.4, 7.6, 0.06);
        addIndoor('indoor_lodge_foyer_clover_n', 'clover', 0.0, 3.4, 0.06);
        addIndoor('indoor_lodge_foyer_carrot_w', 'carrot', -5.6, 5.2, 0.06);
        addIndoor('indoor_lodge_foyer_carrot_e', 'carrot', 5.6, 5.2, 0.06);

        // --- GROUND HALLWAYS & WING APPROACHES (y = 0) ---
        addIndoor('indoor_lodge_g_west_berry', 'berry', -11.8, 3.2, 0.06);
        addIndoor('indoor_lodge_g_west_carrot', 'carrot', -17.6, 8.2, 0.06);
        addIndoor('indoor_lodge_g_west_mush', 'mushroom', -18.2, -6.5, 0.06);
        addIndoor('indoor_lodge_g_lib_clover', 'clover', -23.2, -13.2, 0.06);
        addIndoor('indoor_lodge_g_east_apple', 'apple', 19.4, 11.2, 0.06);
        addIndoor('indoor_lodge_g_kitchen_carrot', 'carrot', 23.4, 5.0, 0.06);
        addIndoor('indoor_lodge_g_east_berry', 'berry', 19.6, -3.4, 0.06);
        addIndoor('indoor_lodge_g_cellar_clover', 'clover', 15.2, -15.4, 0.06);
        addIndoor('indoor_lodge_g_hearth_w', 'carrot', -4.8, -11.4, 0.06);
        addIndoor('indoor_lodge_g_hearth_e', 'carrot', 4.8, -11.4, 0.06);

        // --- LEVEL 1 BALCONY HALLWAYS & PORTRAIT GALLERY (y = 5.4) ---
        const L1 = 5.46;
        addIndoor('indoor_lodge_l1_south_w', 'carrot', -7.8, 11.4, L1);
        addIndoor('indoor_lodge_l1_south_gold', 'golden_carrot', 0.0, 10.6, L1);
        addIndoor('indoor_lodge_l1_south_e', 'carrot', 7.8, 11.4, L1);
        addIndoor('indoor_lodge_l1_west_berry', 'berry', -18.6, 8.5, L1);
        addIndoor('indoor_lodge_l1_west_clover', 'clover', -18.6, -2.5, L1);
        addIndoor('indoor_lodge_l1_west_carrot', 'carrot', -18.6, -13.5, L1);
        addIndoor('indoor_lodge_l1_north_mush', 'mushroom', -4.2, -14.5, L1);
        addIndoor('indoor_lodge_l1_north_apple', 'apple', 4.2, -14.5, L1);
        addIndoor('indoor_lodge_l1_east_clover', 'clover', 21.2, 10.5, L1);
        addIndoor('indoor_lodge_l1_east_carrot', 'carrot', 21.0, 1.5, L1);
        addIndoor('indoor_lodge_l1_east_berry', 'berry', 19.0, -6.8, L1);

        // --- LEVEL 2 SKY BALCONY HALLWAYS & MEZZANINE (y = 10.8) ---
        const L2 = 10.86;
        addIndoor('indoor_lodge_l2_west_clover', 'clover', -21.2, 10.5, L2);
        addIndoor('indoor_lodge_l2_west_berry', 'berry', -18.6, -2.0, L2);
        addIndoor('indoor_lodge_l2_north_w', 'carrot', -5.0, -13.5, L2);
        addIndoor('indoor_lodge_l2_north_gold', 'golden_carrot', 0.0, -13.5, L2);
        addIndoor('indoor_lodge_l2_north_e', 'carrot', 5.0, -13.5, L2);
        addIndoor('indoor_lodge_l2_east_apple', 'apple', 21.2, 10.5, L2);
        addIndoor('indoor_lodge_l2_east_mush', 'mushroom', 20.6, 1.0, L2);
        addIndoor('indoor_lodge_l2_south_w', 'carrot', -4.4, 13.0, L2);
        addIndoor('indoor_lodge_l2_south_e', 'berry', 4.4, 13.0, L2);
      } else if (door.id === GRAND_LODGE_KITCHEN_ID) {
        addIndoor('indoor_lodge_kitchen_carrot', 'carrot', 0.0, 3.6);
        addIndoor('indoor_lodge_kitchen_apple', 'apple', -5.4, 3.0);
        addIndoor('indoor_lodge_kitchen_berry', 'berry', 5.4, 2.8);
        addIndoor('indoor_lodge_kitchen_clover', 'clover', -5.2, -3.6);
      } else if (door.id === GRAND_LODGE_LIBRARY_ID) {
        addIndoor('indoor_lodge_library_clover', 'clover', 0.6, 3.8);
        addIndoor('indoor_lodge_library_carrot', 'carrot', 4.8, 3.0);
        addIndoor('indoor_lodge_library_berry', 'berry', -2.8, -1.2);
        addIndoor('indoor_lodge_library_mush', 'mushroom', 4.6, -3.8);
      } else if (door.id === GRAND_LODGE_GUESTS_ID) {
        addIndoor('indoor_lodge_guests_berry', 'berry', 0.0, 3.8);
        addIndoor('indoor_lodge_guests_carrot', 'carrot', -4.8, 3.2);
        addIndoor('indoor_lodge_guests_clover', 'clover', 4.4, 3.4);
        addIndoor('indoor_lodge_guests_apple', 'apple', 0.2, -1.6);
      } else if (door.id === GRAND_LODGE_CELLAR_ID) {
        addIndoor('indoor_lodge_cellar_mush', 'mushroom', 0.0, 3.8);
        addIndoor('indoor_lodge_cellar_carrot', 'carrot', -4.4, 2.4);
        addIndoor('indoor_lodge_cellar_berry', 'berry', 4.2, 2.4);
        addIndoor('indoor_lodge_cellar_clover', 'clover', -4.0, -3.6);
      } else if (door.id === GRAND_LODGE_BATHHOUSE_ID) {
        addIndoor('indoor_lodge_bath_clover', 'clover', 0.0, 6.2);
        addIndoor('indoor_lodge_bath_berry', 'berry', -7.8, 3.0);
        addIndoor('indoor_lodge_bath_carrot', 'carrot', 7.8, 3.0);
        addIndoor('indoor_lodge_bath_apple', 'apple', 0.0, -7.8);
      } else if (door.id === GRAND_LODGE_OBSERVATORY_ID) {
        addIndoor('indoor_lodge_obs_clover', 'clover', 0.0, 6.2);
        addIndoor('indoor_lodge_obs_berry', 'berry', -7.8, 1.5);
        addIndoor('indoor_lodge_obs_carrot', 'carrot', 7.8, 1.5);
        addIndoor('indoor_lodge_obs_mush', 'mushroom', 0.0, -6.2);
      } else if (door.id === GRAND_LODGE_COSTUME_ATTIC_ID) {
        addIndoor('indoor_lodge_attic_berry', 'berry', 0.0, 6.2);
        addIndoor('indoor_lodge_attic_carrot', 'carrot', -7.8, 1.8);
        addIndoor('indoor_lodge_attic_apple', 'apple', 7.8, 1.8);
        addIndoor('indoor_lodge_attic_clover', 'clover', 0.0, -3.2);
      } else if (door.id === GRAND_LODGE_TOY_WORKSHOP_ID) {
        addIndoor('indoor_lodge_toy_apple', 'apple', 0.0, 6.2);
        addIndoor('indoor_lodge_toy_clover', 'clover', -7.8, 1.8);
        addIndoor('indoor_lodge_toy_carrot', 'carrot', 7.8, 1.8);
        addIndoor('indoor_lodge_toy_berry', 'berry', 0.0, -5.8);
      }
    }
  });

  const isNearCollectible = (x: number, z: number, minPad = 2.6) => {
    for (const c of collectibles) {
      if (c.interiorId) continue;
      if (Math.hypot(x - c.x, z - c.z) < minPad) return true;
    }
    return false;
  };

  // Trees across Woods, Blossom Orchard, Ridge, Outer Borderlands & Perimeter
  for (let i = 0; i < 270; i++) {
    let x = 0;
    let z = 0;
    let kind: TreePlacement['kind'] = 'oak';
    let scale = 0.85 + rand() * 0.45;

    if (i < 52) {
      // Whispering Woods NW (spread wider so woods never feel cramped!)
      x = -36 - rand() * 124;
      z = -34 - rand() * 116;
      kind = rand() > 0.28 ? 'pine' : 'oak';
      scale = 1.05 + rand() * 0.58;
    } else if (i < 88) {
      // Blossom Orchard NE (spread wider around apple rows!)
      x = 34 + rand() * 118;
      z = -28 - rand() * 116;
      kind = rand() > 0.18 ? 'blossom' : 'oak';
      scale = 0.95 + rand() * 0.42;
    } else if (i < 126) {
      // Starlight Ridge & Far West Canyon
      x = -32 - rand() * 138;
      z = 36 + rand() * 128;
      kind = rand() > 0.45 ? 'pine' : 'oak';
      scale = 0.95 + rand() * 0.52;
    } else if (i < 186) {
      // Lush Outer Borderland Groves (r = 148..216) so the borderlands feel vibrant & alive!
      const a = rand() * Math.PI * 2;
      const r = 148 + rand() * 68;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      kind = x > 20 && z < 0 ? 'blossom' : x < -10 ? 'pine' : rand() > 0.5 ? 'oak' : 'pine';
      scale = 1.08 + rand() * 0.58;
    } else if (i < 236) {
      // Perimeter framing ring kept strictly inside flat playable rim (zero floating cliff-wall trees!)
      const a = rand() * Math.PI * 2;
      const r = WORLD_PLAYABLE_RADIUS - 22 + rand() * 14;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      kind = rand() > 0.45 ? 'pine' : 'oak';
      scale = 1.15 + rand() * 0.62;
    } else {
      const a = rand() * Math.PI * 2;
      const r = 48 + rand() * 124;
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
      kind = rand() > 0.68 ? 'blossom' : 'oak';
    }

    if (Math.hypot(x, z) > WORLD_PLAYABLE_RADIUS - 8) continue;
    const slopeX = Math.abs(getTerrainHeight(x + 2, z) - getTerrainHeight(x - 2, z));
    const slopeZ = Math.abs(getTerrainHeight(x, z + 2) - getTerrainHeight(x, z - 2));
    if (slopeX > 1.35 || slopeZ > 1.35) continue;
    if (getStreamDepth(x, z) > 0.1) continue;
    if (isInPondZone(x, z, 2.2)) continue;
    if (isNearBabySpot(x, z, 3.8)) continue;
    if (isNearScenicSpot(x, z, 6.2)) continue;
    // Keep the expanded Downtown Cloverfield airy & free of random clutter trees!
    if (x > -58 && x < 26 && z > -54 && z < 40) continue;
    if (Math.hypot(x - ROCK_PILLAR.x, z - ROCK_PILLAR.z) < 8) continue;
    if (Math.hypot(x - -36, z - -50) < 7.5) continue; // Keep Toadstool Ring glade clear
    if (APPLE_ORCHARD_TREES.some((at) => Math.hypot(at.x - x, at.z - z) < 7.2)) continue;
    if (LAND_CHESTS.some((ch) => Math.hypot(ch.x - x, ch.z - z) < 4.5)) continue;
    if (getPathFactor(x, z) > 0.35) continue;
    if (isNearBuilding(x, z, 10.2)) continue;
    if (isNearCollectible(x, z, 2.6)) continue;
    if (Math.hypot(x - BRIDGE_X, z - BRIDGE_Z) < 8) continue;
    if (Math.hypot(x - NORTH_BRIDGE_X, z - NORTH_BRIDGE_Z) < 8) continue;
    const minTreeSpacing = (x < -18 && z < -22) || (x > 24 && z < -24) ? 6.8 : 5.6;
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < minTreeSpacing)) continue;

    trees.push({ x, z, scale, kind, tint: rand() });
    colliders.push({ x, z, radius: 0.72 * scale });
  }

  for (let i = 0; i < 96; i++) {
    const a = rand() * Math.PI * 2;
    const r = i >= 64 ? 148 + rand() * 70 : 32 + rand() * 130;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (isInPondZone(x, z, 1.8)) continue;
    if (isNearBabySpot(x, z, 3.4)) continue;
    if (isNearScenicSpot(x, z, 5.6)) continue;
    if (x > -54 && x < 22 && z > -48 && z < 38) continue;
    if (Math.hypot(x - ROCK_PILLAR.x, z - ROCK_PILLAR.z) < 7) continue;
    if (Math.hypot(x - -36, z - -50) < 7.8) continue; // Never clip the green Toadstool Magic Ring!
    if (APPLE_ORCHARD_TREES.some((at) => Math.hypot(at.x - x, at.z - z) < 4.5)) continue;
    if (LAND_CHESTS.some((ch) => Math.hypot(ch.x - x, ch.z - z) < 4.2)) continue;
    if (getPathFactor(x, z) > 0.3) continue;
    if (isNearBuilding(x, z, 8.8)) continue;
    if (isNearCollectible(x, z, 2.5)) continue;
    if (Math.hypot(x - BRIDGE_X, z - BRIDGE_Z) < 7) continue;
    if (Math.hypot(x - NORTH_BRIDGE_X, z - NORTH_BRIDGE_Z) < 7) continue;

    const scale = 0.55 + rand() * 1.1;
    rocks.push({ x, z, scale, rotY: rand() * Math.PI * 2 });
    if (scale > 0.9) {
      colliders.push({ x, z, radius: 0.85 * scale, jumpable: true });
    }
  }

  for (let i = 0; i < 168; i++) {
    const a = rand() * Math.PI * 2;
    const r = i >= 122 ? 148 + rand() * 70 : 18 + rand() * 136;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (getStreamDepth(x, z) > 0.08) continue;
    if (isInPondZone(x, z, 1.5)) continue;
    if (isNearBabySpot(x, z, 2.4)) continue;
    if (isNearScenicSpot(x, z, 5.5)) continue;
    if (x > -52 && x < 20 && z > -46 && z < 36) continue;
    if (Math.hypot(x - -36, z - -50) < 6.0) continue;
    if (getPathFactor(x, z) > 0.25) continue;
    if (isNearBuilding(x, z, 8.2)) continue;
    if (isNearCollectible(x, z, 2.2)) continue;
    if (Math.hypot(x - BRIDGE_X, z - BRIDGE_Z) < 6.5) continue;
    if (Math.hypot(x - NORTH_BRIDGE_X, z - NORTH_BRIDGE_Z) < 6.5) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.z - z) < 2.4)) continue;

    shrubs.push({
      x,
      z,
      scale: 0.78 + rand() * 0.65,
      hasBerries: rand() > 0.4,
      tint: rand(),
    });
  }

  // Hide 16 extra collectibles tucked playfully inside bushes (berries, clovers, carrots & mushrooms!)
  let bushBonusCount = 0;
  for (let si = 0; si < shrubs.length && bushBonusCount < 16; si += 5) {
    const s = shrubs[si];
    if (Math.hypot(s.x, s.z) < 22) continue;
    const types: CollectibleDef['type'][] = ['berry', 'clover', 'carrot', 'mushroom'];
    const cType = s.hasBerries && bushBonusCount % 2 === 0 ? 'berry' : types[bushBonusCount % types.length];
    collectibles.push({
      id: `bush_hidden_${bushBonusCount}`,
      type: cType,
      x: s.x,
      z: s.z,
      yOffset: 0.16,
      region: getRegionAt(s.x, s.z).id,
    });
    bushBonusCount++;
  }

  const starterBouncers: Array<{ id?: string; x: number; z: number; scale: number; color: 'red' | 'amber' | 'cream' }> = [
    { x: -14, z: -28, scale: 1.7, color: 'red' },
    { x: 52, z: 20, scale: 1.8, color: 'red' },
    { x: -34, z: 42, scale: 1.8, color: 'amber' },
    { x: 64, z: -36, scale: 1.75, color: 'red' },
    { id: 'bouncer_pillar_woods', x: ROCK_PILLAR.x + 4.4, z: ROCK_PILLAR.z, scale: 1.85, color: 'red' },
    // Rooftop & deep-grove helper bouncy toadstools positioned cleanly to the SIDE (never blocking doors or in water!)
    { id: 'bouncer_roof_burrow', x: -7.8, z: 20.0, scale: 1.55, color: 'red' },
    { id: 'bouncer_roof_poppy', x: -58.0, z: 9.5, scale: 1.75, color: 'amber' },
    { id: 'bouncer_roof_hazel', x: -14.5, z: -58.0, scale: 1.75, color: 'red' },
    { id: 'bouncer_roof_millhouse', x: 72.5, z: -36.0, scale: 1.75, color: 'amber' },
    { id: 'bouncer_roof_observatory', x: -57.0, z: 54.5, scale: 1.75, color: 'red' },
    { id: 'bouncer_grove_costume', x: -62, z: -58, scale: 1.85, color: 'red' },
    // Outer-region & borderlands bouncy toadstools for joyful traversal!
    { id: 'bouncer_outer_m1', x: 112, z: 58, scale: 1.85, color: 'amber' },
    { id: 'bouncer_outer_m2', x: 68, z: 86, scale: 1.8, color: 'red' },
    { id: 'bouncer_outer_w1', x: -78, z: -92, scale: 1.9, color: 'red' },
    { id: 'bouncer_outer_o1', x: 100, z: -78, scale: 1.8, color: 'amber' },
    { id: 'bouncer_outer_o2', x: 52, z: -96, scale: 1.8, color: 'red' },
    { id: 'bouncer_outer_r1', x: -86, z: 78, scale: 1.85, color: 'amber' },
    { id: 'bouncer_far_west1', x: -118, z: 18, scale: 1.85, color: 'red' },
    { id: 'bouncer_far_west2', x: -116, z: 96, scale: 1.8, color: 'amber' },
    { id: 'bouncer_rim_east', x: 179, z: -18, scale: 1.9, color: 'red' },
    { id: 'bouncer_rim_south', x: 12, z: 168, scale: 1.9, color: 'amber' },
    { id: 'bouncer_rim_west', x: -172, z: 36, scale: 1.9, color: 'red' },
    { id: 'bouncer_rim_north', x: -12, z: -168, scale: 1.9, color: 'amber' },
  ];
  starterBouncers.forEach((sb, i) => {
    // Strictly never allow any bouncy mushroom inside water, blocking a bridge ramp, or blocking a cottage doorway!
    if (isInAnyWater(sb.x, sb.z, 3.8)) return;
    if (isNearAnyBridgeCorridor(sb.x, sb.z, 6.8, 3.4)) return;
    if (HOUSE_DOORS.some((d) => Math.hypot(sb.x - d.outsideX, sb.z - d.outsideZ) < 6.8)) return;
    mushrooms.push({
      id: sb.id ?? `bouncer_trail_${i}`,
      x: sb.x,
      z: sb.z,
      scale: sb.scale,
      color: sb.color,
    });
    colliders.push({ x: sb.x, z: sb.z, radius: 0.2 * sb.scale });
  });

  // Spread Whispering Woods giant bouncy mushrooms widely (strictly clear of water, doors & paths!)
  for (let i = 0; i < 16; i++) {
    const x = -26 - rand() * 86;
    const z = -28 - rand() * 82;
    if (isInAnyWater(x, z, 4.4)) continue;
    if (getPathFactor(x, z) > 0.42) continue;
    if (isNearBabySpot(x, z, 3.6)) continue;
    if (isNearScenicSpot(x, z, 6.4)) continue;
    if (isNearBuilding(x, z, 9.5)) continue;
    if (isNearAnyDoorOrLandmark(x, z, 7.2, 6.5)) continue;
    if (Math.hypot(x - ROCK_PILLAR.x, z - ROCK_PILLAR.z) < 7.2) continue;
    if (Math.hypot(x - -36, z - -50) < 6.8) continue;
    if (isNearCollectible(x, z, 3.2)) continue;
    if (mushrooms.some((m) => Math.hypot(m.x - x, m.z - z) < 6.8)) continue;
    const roll = rand();
    const scale = 1.48 + rand() * 0.62;
    mushrooms.push({
      id: `bouncer_woods_${i}`,
      x,
      z,
      scale,
      color: roll < 0.5 ? 'red' : roll < 0.8 ? 'amber' : 'cream',
    });
    colliders.push({ x, z, radius: 0.2 * scale });
  }

  // Perch glowing collectibles right above 14 bouncy mushrooms to reward jumping on them!
  const mushRewardTypes: CollectibleDef['type'][] = ['golden_carrot', 'clover', 'berry', 'mushroom', 'carrot'];
  mushrooms.slice(0, 14).forEach((m, idx) => {
    collectibles.push({
      id: `mush_top_${idx}`,
      type: idx % 4 === 0 ? 'golden_carrot' : mushRewardTypes[idx % mushRewardTypes.length],
      x: m.x,
      z: m.z,
      yOffset: m.scale * 1.15 + 2.0,
      region: getRegionAt(m.x, m.z).id,
    });
  });

  // Guarantee zero outdoor collectibles (carrots, mushrooms, clovers, berries) accidentally spawn inside water!
  for (const c of collectibles) {
    if (c.interiorId) continue;
    if (!isInAnyWater(c.x, c.z, 1.6)) continue;
    let moved = false;
    for (let rad = 3.5; rad <= 22 && !moved; rad += 2.5) {
      for (let aIdx = 0; aIdx < 16; aIdx++) {
        const ang = (aIdx / 16) * Math.PI * 2;
        const tx = c.x + Math.cos(ang) * rad;
        const tz = c.z + Math.sin(ang) * rad;
        if (!isInAnyWater(tx, tz, 2.2) && !isNearBuilding(tx, tz, 5.5)) {
          c.x = tx;
          c.z = tz;
          c.region = getRegionAt(tx, tz).id;
          moved = true;
          break;
        }
      }
    }
  }

  return { collectibles, trees, rocks, shrubs, mushrooms, colliders, boxColliders };
})();
