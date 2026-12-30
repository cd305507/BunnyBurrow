import { LEVEL_COUNT as BRIGADE_LEVEL_COUNT } from './brigade/types';
import { createDefaultBedtimeState, normalizeBedtimeState } from './burrowBedtime/progress';
import {
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatingSaveState,
  BoatTypeId,
  BurrowDiggableRoomId,
  BurrowRoomId,
  BurrowSaveData,
  CountrysideOrder,
  DecorSaveData,
  DecorSetId,
  FreeDecorPlacement,
  FishSpeciesRecord,
  FishingBaitId,
  FishingRodId,
  FishingSaveState,
  GARDEN_MAX_PATCHES,
  GardenPatchState,
  GardenSaveState,
  GardenSeedId,
  LODGE_ALPINE_OUTFIT_UNLOCK_KEY,
  LODGE_KEEPSAKES,
  LodgeKeepsakeId,
  LodgeSaveState,
  RiverRaceGhostSample,
  SaveData,
  ThemedCarId,
  getLevelInfo,
  getMinXpForLevel,
} from './types';
import { LEGACY_TO_CATALOG_MAP } from './decorCatalog';

const STORAGE_KEY = 'bunnyburrow_save_v2';
const LEGACY_STORAGE_KEY = 'bunnyburrow_save_v1';

const VALID_SEEDS = new Set<GardenSeedId>([
  'clover',
  'carrot',
  'berry',
  'sunflower',
  'golden_carrot',
]);

export function createDefaultGarden(): GardenSaveState {
  const patches: GardenPatchState[] = [];
  for (let i = 0; i < GARDEN_MAX_PATCHES; i++) {
    patches.push({ id: i, seed: null, plantedAt: 0, watered: false });
  }
  return {
    unlockedPatches: 6,
    patches,
    seeds: {
      clover: 2,
      carrot: 2,
      berry: 0,
      sunflower: 0,
      golden_carrot: 0,
    },
    totalHarvests: 0,
    giantHarvests: 0,
    bestCropLabel: 'None yet',
    plantedFirstCarrot: false,
  };
}

export function normalizeGardenState(
  raw: Partial<GardenSaveState> | null | undefined,
): GardenSaveState {
  const defaults = createDefaultGarden();
  if (!raw || typeof raw !== 'object') return defaults;

  const unlockedRaw = typeof raw.unlockedPatches === 'number' ? Math.round(raw.unlockedPatches) : 6;
  const unlockedPatches =
    unlockedRaw >= 12 ? 12 : unlockedRaw >= 9 ? 9 : 6;

  const rawPatches = Array.isArray(raw.patches) ? raw.patches : [];
  const patches: GardenPatchState[] = [];
  for (let i = 0; i < GARDEN_MAX_PATCHES; i++) {
    const p = rawPatches[i];
    const seed =
      p && typeof p.seed === 'string' && VALID_SEEDS.has(p.seed as GardenSeedId)
        ? (p.seed as GardenSeedId)
        : null;
    const plantedAt =
      seed && p && typeof p.plantedAt === 'number' && Number.isFinite(p.plantedAt) && p.plantedAt > 0
        ? Math.round(p.plantedAt)
        : 0;
    patches.push({
      id: i,
      seed,
      plantedAt,
      watered: Boolean(seed && p?.watered),
    });
  }

  const rawSeeds = raw.seeds && typeof raw.seeds === 'object' ? raw.seeds : ({} as Partial<Record<GardenSeedId, number>>);
  const safeCount = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(999, Math.round(v)) : fallback;

  return {
    unlockedPatches,
    patches,
    seeds: {
      clover: safeCount(rawSeeds.clover, defaults.seeds.clover),
      carrot: safeCount(rawSeeds.carrot, defaults.seeds.carrot),
      berry: safeCount(rawSeeds.berry, 0),
      sunflower: safeCount(rawSeeds.sunflower, 0),
      golden_carrot: safeCount(rawSeeds.golden_carrot, 0),
    },
    totalHarvests: safeCount(raw.totalHarvests, 0),
    giantHarvests: safeCount(raw.giantHarvests, 0),
    bestCropLabel:
      typeof raw.bestCropLabel === 'string' && raw.bestCropLabel.trim()
        ? raw.bestCropLabel.trim().slice(0, 48)
        : 'None yet',
    plantedFirstCarrot: Boolean(raw.plantedFirstCarrot),
  };
}

const VALID_BOATS = new Set<BoatTypeId>([
  'leaf',
  'walnut',
  'lilypad',
  'canoe',
  'carrot_speedboat',
  'carrot_cruiser',
]);
const VALID_CAR_IDS: ThemedCarId[] = [
  'carrot_roadster',
  'acorn_buggy',
  'strawberry_coupe',
  'toadstool_van',
  'clover_kart',
  'pumpkin_cruiser',
];

export function createDefaultCarUpgrades(): Record<ThemedCarId, number> {
  return {
    carrot_roadster: 1,
    acorn_buggy: 1,
    strawberry_coupe: 1,
    toadstool_van: 1,
    clover_kart: 1,
    pumpkin_cruiser: 1,
  };
}

export function normalizeCarUpgrades(
  raw: Partial<Record<string, number>> | null | undefined,
): Record<ThemedCarId, number> {
  const out = createDefaultCarUpgrades();
  if (!raw || typeof raw !== 'object') return out;
  for (const id of VALID_CAR_IDS) {
    const val = raw[id];
    if (typeof val === 'number' && Number.isFinite(val)) {
      out[id] = Math.max(1, Math.min(5, Math.round(val)));
    }
  }
  return out;
}
const VALID_PAINTS = new Set<BoatPaintId>([
  'natural',
  'sunset',
  'ocean',
  'berry',
  'mint',
  'gold',
  'lavender',
  'coral',
  'midnight',
]);
const VALID_FLAGS = new Set<BoatFlagId>([
  'none',
  'carrot',
  'clover',
  'bunny_pirate',
  'starlight',
  'checkered',
  'rainbow',
  'acorn',
]);
const VALID_DECORS = new Set<BoatDecorId>([
  'none',
  'garland',
  'lantern',
  'umbrella',
  'pinwheel',
  'bubbles',
]);

export function createDefaultBoatingState(): BoatingSaveState {
  return {
    unlockedBoats: ['leaf', 'carrot_cruiser'],
    favoriteBoat: 'leaf',
    paintColor: 'natural',
    flagStyle: 'none',
    decorStyle: 'none',
    unlockedPaints: ['natural'],
    unlockedFlags: ['none'],
    unlockedDecors: ['none'],
    completedRingTrails: [],
    openedChests: [],
    bestRiverRaceTime: null,
    bestRiverRaceGhost: [],
    completedRiverQuests: [],
    islandBabyRescued: false,
  };
}

export function normalizeBoatingState(
  raw: Partial<BoatingSaveState> | null | undefined,
): BoatingSaveState {
  const defaults = createDefaultBoatingState();
  if (!raw || typeof raw !== 'object') return defaults;

  const unlockedBoats = Array.from(
    new Set<BoatTypeId>([
      'leaf',
      'carrot_cruiser',
      ...(Array.isArray(raw.unlockedBoats)
        ? raw.unlockedBoats.filter((b): b is BoatTypeId => VALID_BOATS.has(b as BoatTypeId))
        : []),
    ]),
  );
  const favoriteBoat: BoatTypeId =
    typeof raw.favoriteBoat === 'string' && VALID_BOATS.has(raw.favoriteBoat as BoatTypeId) && unlockedBoats.includes(raw.favoriteBoat as BoatTypeId)
      ? (raw.favoriteBoat as BoatTypeId)
      : 'leaf';

  const unlockedPaints = Array.from(
    new Set<BoatPaintId>([
      'natural',
      ...(Array.isArray(raw.unlockedPaints)
        ? raw.unlockedPaints.filter((p): p is BoatPaintId => VALID_PAINTS.has(p as BoatPaintId))
        : []),
    ]),
  );
  const paintColor: BoatPaintId =
    typeof raw.paintColor === 'string' && VALID_PAINTS.has(raw.paintColor as BoatPaintId) && unlockedPaints.includes(raw.paintColor as BoatPaintId)
      ? (raw.paintColor as BoatPaintId)
      : 'natural';

  const unlockedFlags = Array.from(
    new Set<BoatFlagId>([
      'none',
      ...(Array.isArray(raw.unlockedFlags)
        ? raw.unlockedFlags.filter((f): f is BoatFlagId => VALID_FLAGS.has(f as BoatFlagId))
        : []),
    ]),
  );
  const flagStyle: BoatFlagId =
    typeof raw.flagStyle === 'string' && VALID_FLAGS.has(raw.flagStyle as BoatFlagId) && unlockedFlags.includes(raw.flagStyle as BoatFlagId)
      ? (raw.flagStyle as BoatFlagId)
      : 'none';

  const unlockedDecors = Array.from(
    new Set<BoatDecorId>([
      'none',
      ...(Array.isArray(raw.unlockedDecors)
        ? raw.unlockedDecors.filter((d): d is BoatDecorId => VALID_DECORS.has(d as BoatDecorId))
        : []),
    ]),
  );
  const decorStyle: BoatDecorId =
    typeof raw.decorStyle === 'string' && VALID_DECORS.has(raw.decorStyle as BoatDecorId) && unlockedDecors.includes(raw.decorStyle as BoatDecorId)
      ? (raw.decorStyle as BoatDecorId)
      : 'none';

  const bestRiverRaceTime =
    typeof raw.bestRiverRaceTime === 'number' && Number.isFinite(raw.bestRiverRaceTime) && raw.bestRiverRaceTime > 1
      ? Number(raw.bestRiverRaceTime.toFixed(2))
      : null;

  const bestRiverRaceGhost: RiverRaceGhostSample[] = Array.isArray(raw.bestRiverRaceGhost)
    ? raw.bestRiverRaceGhost
        .filter(
          (g): g is RiverRaceGhostSample =>
            Boolean(g) &&
            typeof g === 'object' &&
            typeof g.t === 'number' &&
            typeof g.x === 'number' &&
            typeof g.z === 'number' &&
            typeof g.yaw === 'number',
        )
        .slice(0, 60)
        .map((g) => ({
          t: Number(g.t.toFixed(2)),
          x: Number(g.x.toFixed(1)),
          z: Number(g.z.toFixed(1)),
          yaw: Number(g.yaw.toFixed(2)),
        }))
    : [];

  return {
    unlockedBoats,
    favoriteBoat,
    paintColor,
    flagStyle,
    decorStyle,
    unlockedPaints,
    unlockedFlags,
    unlockedDecors,
    completedRingTrails: Array.isArray(raw.completedRingTrails)
      ? Array.from(new Set(raw.completedRingTrails.filter((x): x is string => typeof x === 'string'))).slice(0, 12)
      : [],
    openedChests: Array.isArray(raw.openedChests)
      ? Array.from(new Set(raw.openedChests.filter((x): x is string => typeof x === 'string'))).slice(0, 16)
      : [],
    bestRiverRaceTime,
    bestRiverRaceGhost,
    completedRiverQuests: Array.isArray(raw.completedRiverQuests)
      ? Array.from(new Set(raw.completedRiverQuests.filter((x): x is string => typeof x === 'string'))).slice(0, 16)
      : [],
    islandBabyRescued: Boolean(raw.islandBabyRescued),
  };
}

const VALID_RODS = new Set<FishingRodId>(['twig_rod', 'bamboo_rod', 'starlight_rod']);
const VALID_BAITS = new Set<FishingBaitId>(['none', 'clover_crumb', 'berry_lure', 'starlight_spinner']);

export function createDefaultFishingState(): FishingSaveState {
  return {
    hasRod: false,
    unlockedRods: [],
    equippedRod: 'twig_rod',
    baitCounts: {
      clover_crumb: 0,
      berry_lure: 0,
      starlight_spinner: 0,
    },
    selectedBait: 'none',
    records: {},
    totalCaught: 0,
    totalReleased: 0,
    hotspotCatches: 0,
    completedGoals: [],
    tutorialSeen: false,
  };
}

export function normalizeFishingState(
  raw: Partial<FishingSaveState> | null | undefined,
): FishingSaveState {
  const defaults = createDefaultFishingState();
  if (!raw || typeof raw !== 'object') return defaults;

  const safeNum = (v: unknown, max = 99999) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(max, Math.round(v)) : 0;

  const unlockedRods = Array.isArray(raw.unlockedRods)
    ? Array.from(
        new Set(raw.unlockedRods.filter((r): r is FishingRodId => VALID_RODS.has(r as FishingRodId))),
      )
    : [];
  const hasRod = Boolean(raw.hasRod || unlockedRods.length > 0);
  if (hasRod && !unlockedRods.includes('twig_rod')) {
    unlockedRods.unshift('twig_rod');
  }
  const equippedRod: FishingRodId =
    typeof raw.equippedRod === 'string' &&
    VALID_RODS.has(raw.equippedRod as FishingRodId) &&
    unlockedRods.includes(raw.equippedRod as FishingRodId)
      ? (raw.equippedRod as FishingRodId)
      : unlockedRods[0] ?? 'twig_rod';

  const rawBaits =
    raw.baitCounts && typeof raw.baitCounts === 'object'
      ? raw.baitCounts
      : ({} as Partial<FishingSaveState['baitCounts']>);
  const baitCounts = {
    clover_crumb: safeNum(rawBaits.clover_crumb, 999),
    berry_lure: safeNum(rawBaits.berry_lure, 999),
    starlight_spinner: safeNum(rawBaits.starlight_spinner, 999),
  };

  let selectedBait: FishingBaitId =
    typeof raw.selectedBait === 'string' && VALID_BAITS.has(raw.selectedBait as FishingBaitId)
      ? (raw.selectedBait as FishingBaitId)
      : 'none';
  if (selectedBait !== 'none' && baitCounts[selectedBait] <= 0) {
    selectedBait = 'none';
  }

  const records: Record<string, FishSpeciesRecord> = {};
  if (raw.records && typeof raw.records === 'object') {
    for (const [id, rec] of Object.entries(raw.records)) {
      if (rec && typeof rec === 'object' && typeof rec.count === 'number' && rec.count > 0) {
        records[id] = {
          count: safeNum(rec.count, 9999),
          bestSizeCm:
            typeof rec.bestSizeCm === 'number' && Number.isFinite(rec.bestSizeCm) && rec.bestSizeCm > 0
              ? Number(rec.bestSizeCm.toFixed(1))
              : 10,
          firstCaughtAt:
            typeof rec.firstCaughtAt === 'number' && Number.isFinite(rec.firstCaughtAt)
              ? Math.round(rec.firstCaughtAt)
              : Date.now(),
        };
      }
    }
  }

  return {
    hasRod,
    unlockedRods,
    equippedRod,
    baitCounts,
    selectedBait,
    records,
    totalCaught: safeNum(raw.totalCaught, 99999),
    totalReleased: safeNum(raw.totalReleased, 99999),
    hotspotCatches: safeNum(raw.hotspotCatches, 99999),
    completedGoals: Array.isArray(raw.completedGoals)
      ? Array.from(new Set(raw.completedGoals.filter((g): g is string => typeof g === 'string'))).slice(0, 20)
      : [],
    tutorialSeen: Boolean(raw.tutorialSeen),
  };
}

const VALID_DIGGABLE_BURROW_ROOMS = new Set<BurrowDiggableRoomId>([
  'sunroom',
  'library',
  'craft_studio',
  'trophy_room',
  'treehouse_loft',
]);

export function createDefaultBurrowState(): BurrowSaveData {
  return { dugRooms: [] };
}

export function normalizeBurrowState(
  raw: Partial<BurrowSaveData> | null | undefined,
): BurrowSaveData {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.dugRooms)) {
    return createDefaultBurrowState();
  }
  const dugRooms = Array.from(
    new Set(
      raw.dugRooms.filter((r): r is BurrowDiggableRoomId =>
        typeof r === 'string' && VALID_DIGGABLE_BURROW_ROOMS.has(r as BurrowDiggableRoomId),
      ),
    ),
  );
  return { dugRooms };
}

const VALID_BURROW_ROOMS = new Set<BurrowRoomId>([
  'grand_hall',
  'bedroom',
  'kitchen',
  'living_room',
  'sunroom',
  'library',
  'craft_studio',
  'trophy_room',
  'treehouse_loft',
]);

const VALID_DECOR_SETS = new Set<DecorSetId>([
  'cozy_cottage',
  'mountain_lodge',
  'garden_party',
  'starry_night',
]);

/** 8 free starter items so first rooms look charming right away (legacy + new catalog). */
export const STARTER_DECOR_ITEM_IDS: string[] = [
  'plush_sofa',
  'tea_table',
  'carrot_teapot',
  'cc_bed',
  'cc_seating',
  'cc_table',
  'cc_rug',
  'cc_lamp',
  'cc_wall_art',
  'cc_plant',
  'cc_top_teapot',
];

export function createDefaultDecorState(): DecorSaveData {
  return {
    ownedItemIds: [...STARTER_DECOR_ITEM_IDS],
    placements: {},
    freePlacements: {
      bedroom: [
        { u: 'st_br_sofa', i: 'plush_sofa', x: -5.2, y: 0, z: 1.6, r: 72, s: 0.9, c: 0, v: 0, m: 'f' },
      ],
      kitchen: [
        { u: 'st_kt_tbl', i: 'tea_table', x: -4.8, y: 0, z: 1.4, r: 0, s: 1.0, c: 0, m: 'f' },
        { u: 'st_kt_pot', i: 'carrot_teapot', x: -4.8, y: 0.94, z: 1.4, r: 20, s: 1.0, c: 0, p: 'st_kt_tbl', m: 'o' },
      ],
    },
    storedCounts: {},
    upgrades: {},
    findsWithoutSilly: 0,
    chestRefillAt: {},
    snapEnabled: true,
    roomWallpapers: {},
    roomFloorings: {},
    lodgeKeepsakes: [],
    claimedSetBonuses: [],
  };
}

function sanitizeStringRecord(
  raw: unknown,
  allowedKeys?: Set<string>,
  maxEntries = 32,
): Record<string, string> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, string> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= maxEntries) break;
    if (allowedKeys && !allowedKeys.has(k)) continue;
    if (typeof k === 'string' && typeof v === 'string' && k.length <= 48 && v.length <= 48) {
      out[k] = v;
      count += 1;
    }
  }
  return out;
}

function sanitizeNumberRecord(raw: unknown, maxEntries = 64): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= maxEntries) break;
    if (typeof k === 'string' && k.length <= 48 && typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[k] = Math.round(v);
      count += 1;
    }
  }
  return out;
}

function sanitizePositiveCountRecord(raw: unknown, maxEntries = 240): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (count >= maxEntries) break;
    if (typeof k === 'string' && k.length > 0 && k.length <= 48 && typeof v === 'number' && Number.isFinite(v)) {
      const n = Math.min(999, Math.round(v));
      if (n > 0) {
        out[k] = n;
        count += 1;
      }
    }
  }
  return out;
}

function sanitizeFreePlacement(raw: unknown): FreeDecorPlacement | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.u !== 'string' || typeof o.i !== 'string' || o.u.length === 0 || o.i.length === 0) {
    return null;
  }
  const n = (val: unknown, fb: number, lo: number, hi: number, dec = 2) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Number(Math.max(lo, Math.min(hi, val)).toFixed(dec))
      : fb;
  const out: FreeDecorPlacement = {
    u: o.u.slice(0, 24),
    i: o.i.slice(0, 40),
    x: n(o.x, 0, -24, 24, 2),
    y: n(o.y, 0, 0, 14, 2),
    z: n(o.z, 0, -24, 24, 2),
    r: n(o.r, 0, -360, 720, 0),
    s: n(o.s, 1, 0.45, 2.4, 2),
  };
  if (typeof o.c === 'number' && Number.isFinite(o.c) && o.c >= 0 && o.c <= 15) {
    out.c = Math.round(o.c);
  }
  if (typeof o.v === 'number' && Number.isFinite(o.v) && o.v >= 0 && o.v <= 2) {
    out.v = Math.round(o.v);
  }
  if (typeof o.p === 'string' && o.p.length > 0 && o.p.length <= 24) {
    out.p = o.p;
  }
  if (o.m === 'f' || o.m === 'w' || o.m === 'c' || o.m === 'o') {
    out.m = o.m;
  }
  return out;
}

const LEGACY_SPOT_FALLBACK_POS: Record<string, { x: number; y: number; z: number; r: number; m: 'f' | 'w' | 'c' | 'o' }> = {
  br_bed: { x: 2.6, y: 0, z: -3.0, r: 0, m: 'f' },
  br_seat: { x: -5.6, y: 0, z: 2.0, r: 72, m: 'f' },
  br_table: { x: 6.1, y: 0, z: -2.4, r: -20, m: 'f' },
  kt_table: { x: -5.3, y: 0, z: 1.8, r: 45, m: 'f' },
  kt_top: { x: -5.3, y: 0.94, z: 1.8, r: 45, m: 'o' },
  kt_seat: { x: -5.8, y: 0, z: -2.2, r: 68, m: 'f' },
  kt_hang: { x: 0, y: 6.8, z: 0.5, r: 0, m: 'c' },
  lr_seat: { x: -5.4, y: 0, z: -1.4, r: 65, m: 'f' },
  lr_seat_r: { x: 5.4, y: 0, z: -1.4, r: -65, m: 'f' },
  lr_table: { x: 5.2, y: 0, z: 2.6, r: -28, m: 'f' },
  lr_top: { x: 5.2, y: 0.94, z: 2.6, r: -28, m: 'o' },
  gh_seat_l: { x: -5.4, y: 0, z: 2.0, r: 65, m: 'f' },
  gh_seat_r: { x: 5.4, y: 0, z: 2.0, r: -65, m: 'f' },
  gh_table: { x: -6.2, y: 0, z: 6.2, r: 28, m: 'f' },
  gh_top: { x: -6.2, y: 0.94, z: 6.2, r: 28, m: 'o' },
};

export function normalizeDecorState(
  raw: Partial<DecorSaveData> | null | undefined,
): DecorSaveData {
  const defaults = createDefaultDecorState();
  if (!raw || typeof raw !== 'object') return defaults;

  const ownedSet = new Set<string>(STARTER_DECOR_ITEM_IDS);
  if (Array.isArray(raw.ownedItemIds)) {
    for (const id of raw.ownedItemIds) {
      if (typeof id === 'string' && id.length > 0 && id.length <= 48) {
        ownedSet.add(id);
        const mapped = LEGACY_TO_CATALOG_MAP[id];
        if (mapped) ownedSet.add(mapped);
      }
    }
  }

  const placements: DecorSaveData['placements'] = {};
  if (raw.placements && typeof raw.placements === 'object' && !Array.isArray(raw.placements)) {
    for (const [roomKey, roomMap] of Object.entries(raw.placements)) {
      if (!VALID_BURROW_ROOMS.has(roomKey as BurrowRoomId)) continue;
      const cleaned = sanitizeStringRecord(roomMap, undefined, 20);
      if (Object.keys(cleaned).length > 0) {
        placements[roomKey as BurrowRoomId] = cleaned;
      }
    }
  }

  // Free-form placements per room (keep up to 120 items per room safely under Firestore 1 MB cap)
  const freePlacements: Partial<Record<BurrowRoomId, FreeDecorPlacement[]>> = {};
  if (raw.freePlacements && typeof raw.freePlacements === 'object' && !Array.isArray(raw.freePlacements)) {
    for (const [roomKey, list] of Object.entries(raw.freePlacements)) {
      if (!VALID_BURROW_ROOMS.has(roomKey as BurrowRoomId) || !Array.isArray(list)) continue;
      const cleaned = list
        .slice(0, 120)
        .map(sanitizeFreePlacement)
        .filter((x): x is FreeDecorPlacement => x !== null);
      if (cleaned.length > 0) {
        freePlacements[roomKey as BurrowRoomId] = cleaned;
      }
    }
  } else if (Object.keys(placements).length > 0) {
    // One-time seamless migration of legacy fixed-spot placements into free-form coordinates
    for (const [roomKey, roomMap] of Object.entries(placements)) {
      const migrated: FreeDecorPlacement[] = [];
      for (const [spotId, oldItemId] of Object.entries(roomMap ?? {})) {
        const mapped = LEGACY_TO_CATALOG_MAP[oldItemId];
        const pos = LEGACY_SPOT_FALLBACK_POS[spotId];
        if (!mapped || !pos) continue;
        migrated.push({
          u: `mig_${spotId}`,
          i: mapped,
          x: pos.x,
          y: pos.y,
          z: pos.z,
          r: pos.r,
          s: 1,
          c: 0,
          m: pos.m,
        });
      }
      if (migrated.length > 0) {
        freePlacements[roomKey as BurrowRoomId] = migrated;
      }
    }
  } else {
    // Truly brand-new player or legacy save with zero placed decor yet
    freePlacements.bedroom = defaults.freePlacements?.bedroom ?? [];
    freePlacements.kitchen = defaults.freePlacements?.kitchen ?? [];
  }

  const roomWallpapers = sanitizeStringRecord(raw.roomWallpapers, VALID_BURROW_ROOMS, 12) as DecorSaveData['roomWallpapers'];
  const roomFloorings = sanitizeStringRecord(raw.roomFloorings, VALID_BURROW_ROOMS, 12) as DecorSaveData['roomFloorings'];

  const lodgeKeepsakes = Array.isArray(raw.lodgeKeepsakes)
    ? Array.from(new Set(raw.lodgeKeepsakes.filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 48))).slice(0, 24)
    : [];

  const claimedSetBonuses = Array.isArray(raw.claimedSetBonuses)
    ? Array.from(
        new Set(
          raw.claimedSetBonuses.filter(
            (s): s is DecorSetId => typeof s === 'string' && VALID_DECOR_SETS.has(s as DecorSetId),
          ),
        ),
      )
    : [];

  return {
    ownedItemIds: Array.from(ownedSet).slice(0, 240),
    placements,
    freePlacements,
    storedCounts: sanitizePositiveCountRecord(raw.storedCounts, 240),
    upgrades: sanitizeNumberRecord(raw.upgrades, 240),
    findsWithoutSilly:
      typeof raw.findsWithoutSilly === 'number' && Number.isFinite(raw.findsWithoutSilly) && raw.findsWithoutSilly >= 0
        ? Math.min(20, Math.round(raw.findsWithoutSilly))
        : 0,
    chestRefillAt: sanitizeNumberRecord(raw.chestRefillAt, 50),
    snapEnabled: typeof raw.snapEnabled === 'boolean' ? raw.snapEnabled : true,
    roomWallpapers,
    roomFloorings,
    lodgeKeepsakes,
    claimedSetBonuses,
  };
}

const ROTATING_ORDERS: Array<Omit<CountrysideOrder, 'id' | 'seedIndex'>> = [
  {
    title: "Hazel's Morning Pastry Batch",
    requester: 'Hazel the Baker',
    cost: { carrots: 5, berries: 2 },
    xpReward: 65,
    scoreReward: 180,
  },
  {
    title: "Poppy's Clover Garland",
    requester: 'Poppy the Gardener',
    cost: { clovers: 2, berries: 2 },
    xpReward: 75,
    scoreReward: 210,
  },
  {
    title: "Oliver's Trail Provisions",
    requester: 'Oliver the Explorer',
    cost: { carrots: 6, mushrooms: 2 },
    xpReward: 80,
    scoreReward: 230,
  },
  {
    title: "Barnaby's Starlight Tea",
    requester: 'Barnaby the Stargazer',
    cost: { clovers: 3, mushrooms: 2 },
    xpReward: 95,
    scoreReward: 275,
  },
  {
    title: "Maple's Blossom Jam Jars",
    requester: 'Maple the Orchard Keeper',
    cost: { berries: 4, carrots: 4 },
    xpReward: 90,
    scoreReward: 260,
  },
  {
    title: "Bramble's Woodland Stew",
    requester: 'Bramble the Forager',
    cost: { mushrooms: 3, carrots: 5, clovers: 1 },
    xpReward: 110,
    scoreReward: 320,
  },
  {
    title: "Maple's Warm Apple Cider",
    requester: 'Maple the Orchard Keeper',
    cost: { apples: 3, berries: 2 },
    xpReward: 95,
    scoreReward: 270,
  },
  {
    title: "Hazel's Harvest Apple Pie",
    requester: 'Hazel the Baker',
    cost: { apples: 4, carrots: 4 },
    xpReward: 105,
    scoreReward: 300,
  },
  {
    title: "Poppy's Meadow Picnic Basket",
    requester: 'Poppy the Gardener',
    cost: { carrots: 5, clovers: 2, apples: 2 },
    xpReward: 115,
    scoreReward: 330,
  },
  {
    title: "Oliver's Riverfront Lunchbox",
    requester: 'Oliver the Explorer',
    cost: { berries: 3, mushrooms: 2, apples: 2 },
    xpReward: 120,
    scoreReward: 350,
  },
  {
    title: 'Buttercup Farm Hay-Barn Picnic',
    requester: 'Maple the Orchard Keeper',
    cost: { carrots: 6, apples: 3, clovers: 1 },
    xpReward: 115,
    scoreReward: 335,
  },
  {
    title: 'Bunny Hut Carrot Bedtime Snacks',
    requester: 'Poppy the Gardener',
    cost: { carrots: 7, berries: 3 },
    xpReward: 105,
    scoreReward: 310,
  },
  {
    title: 'Lighthouse Keeper Berry Tarts',
    requester: 'Hazel the Baker',
    cost: { berries: 4, apples: 2, clovers: 1 },
    xpReward: 120,
    scoreReward: 345,
  },
  {
    title: 'Alpine Summit Cocoa Thermos',
    requester: 'Barnaby the Stargazer',
    cost: { mushrooms: 3, berries: 3, carrots: 4 },
    xpReward: 125,
    scoreReward: 360,
  },
  {
    title: 'Koi Pagoda Lotus Tea Basket',
    requester: 'Bramble the Forager',
    cost: { clovers: 3, apples: 3 },
    xpReward: 115,
    scoreReward: 330,
  },
  {
    title: 'Redwood Lookout Trail Mix',
    requester: 'Oliver the Explorer',
    cost: { carrots: 5, mushrooms: 3, berries: 2 },
    xpReward: 120,
    scoreReward: 340,
  },
];

export function createOrderForIndex(index: number): CountrysideOrder {
  const safeIdx = Math.abs(index) % ROTATING_ORDERS.length;
  const tpl = ROTATING_ORDERS[safeIdx];
  return {
    id: `order_${index}`,
    seedIndex: index,
    title: tpl.title,
    requester: tpl.requester,
    cost: { ...tpl.cost },
    xpReward: tpl.xpReward,
    scoreReward: tpl.scoreReward,
  };
}

export function createOrderBoardChoices(ordersCompleted: number): CountrysideOrder[] {
  const base = Math.max(0, Math.floor(ordersCompleted));
  return [
    createOrderForIndex(base),
    createOrderForIndex(base + 1),
    createOrderForIndex(base + 2),
    createOrderForIndex(base + 3),
    createOrderForIndex(base + 4),
    createOrderForIndex(base + 5),
  ];
}

const VALID_LODGE_KEEPSAKES = new Set<LodgeKeepsakeId>(
  LODGE_KEEPSAKES.map((k) => k.id),
);

const VALID_LODGE_HUNT_CARROTS = new Set<LodgeSaveState['huntCarrots'][number]>([
  'cellar',
  'balcony',
  'keepsakes',
  'lanterns',
  'kitchen',
  'slippers',
]);

const VALID_LODGE_LANTERNS = new Set<string>(['lantern_g', 'lantern_l1', 'lantern_l2']);

const VALID_LODGE_SLIPPERS = new Set<string>([
  'slipper_lib_1',
  'slipper_lib_2',
  'slipper_guest_1',
  'slipper_guest_2',
  'slipper_cellar_1',
]);

export function createDefaultLodgeState(): LodgeSaveState {
  return {
    foundKeepsakes: [],
    spotCooldowns: {},
    cellarGoldenCarrotFound: false,
    huntCarrots: [],
    litLanterns: [],
    foundSlippers: [],
    roomTreasures: {},
    completedRoomChallenges: [],
    discoveredRooms: [],
  };
}

export function normalizeLodgeState(
  raw: Partial<LodgeSaveState> | null | undefined,
): LodgeSaveState {
  const defaults = createDefaultLodgeState();
  if (!raw || typeof raw !== 'object') return defaults;
  const foundKeepsakes = Array.isArray(raw.foundKeepsakes)
    ? Array.from(
        new Set<LodgeKeepsakeId>(
          raw.foundKeepsakes.filter((id): id is LodgeKeepsakeId =>
            typeof id === 'string' && VALID_LODGE_KEEPSAKES.has(id as LodgeKeepsakeId),
          ),
        ),
      )
    : [];
  const spotCooldowns: Record<string, number> = {};
  if (raw.spotCooldowns && typeof raw.spotCooldowns === 'object') {
    for (const [k, v] of Object.entries(raw.spotCooldowns)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        spotCooldowns[k] = Math.round(v);
      }
    }
  }
  const huntCarrotsSet = new Set<LodgeSaveState['huntCarrots'][number]>(
    Array.isArray(raw.huntCarrots)
      ? raw.huntCarrots.filter(
          (id): id is LodgeSaveState['huntCarrots'][number] =>
            typeof id === 'string' &&
            VALID_LODGE_HUNT_CARROTS.has(id as LodgeSaveState['huntCarrots'][number]),
        )
      : [],
  );
  const cellarGoldenCarrotFound = Boolean(
    raw.cellarGoldenCarrotFound || huntCarrotsSet.has('cellar'),
  );
  if (cellarGoldenCarrotFound) {
    huntCarrotsSet.add('cellar');
  }
  const litLanterns = Array.isArray(raw.litLanterns)
    ? Array.from(
        new Set<string>(
          raw.litLanterns.filter((id): id is string => typeof id === 'string' && VALID_LODGE_LANTERNS.has(id)),
        ),
      )
    : [];
  const foundSlippers = Array.isArray(raw.foundSlippers)
    ? Array.from(
        new Set<string>(
          raw.foundSlippers.filter((id): id is string => typeof id === 'string' && VALID_LODGE_SLIPPERS.has(id)),
        ),
      )
    : [];
  const roomTreasures: Record<string, string[]> = {};
  if (raw.roomTreasures && typeof raw.roomTreasures === 'object' && !Array.isArray(raw.roomTreasures)) {
    for (const [roomId, list] of Object.entries(raw.roomTreasures)) {
      if (typeof roomId === 'string' && roomId.length > 0 && roomId.length <= 48 && Array.isArray(list)) {
        const clean = Array.from(
          new Set(
            list
              .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 48)
              .slice(0, 12),
          ),
        );
        if (clean.length > 0) roomTreasures[roomId] = clean;
      }
    }
  }
  const completedRoomChallenges = Array.isArray(raw.completedRoomChallenges)
    ? Array.from(
        new Set(
          raw.completedRoomChallenges
            .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 48)
            .slice(0, 16),
        ),
      )
    : [];
  const discoveredRooms = Array.isArray(raw.discoveredRooms)
    ? Array.from(
        new Set(
          raw.discoveredRooms
            .filter((id): id is string => typeof id === 'string' && id.length > 0 && id.length <= 48)
            .slice(0, 16),
        ),
      )
    : [];
  return {
    foundKeepsakes,
    spotCooldowns,
    cellarGoldenCarrotFound,
    huntCarrots: Array.from(huntCarrotsSet),
    litLanterns,
    foundSlippers,
    roomTreasures,
    completedRoomChallenges,
    discoveredRooms,
  };
}

export function createDefaultSave(
  slotId = 'slot_1',
  slotName = 'Meadow Adventure',
): SaveData {
  return {
    version: 2,
    slotId,
    slotName,
    playerPos: { x: 0, y: 0, z: 5.2 },
    playerYaw: Math.PI,
    cameraYaw: 0,
    score: 0,
    level: 1,
    xp: 0,
    carrots: 0,
    goldenCarrots: 0,
    clovers: 0,
    berries: 0,
    mushrooms: 0,
    apples: 0,
    ordersCompleted: 0,
    trialsCompleted: 0,
    collectedIds: [],
    discoveredLandmarks: [],
    completedQuests: [],
    bouncedMushrooms: [],
    befriendedNpcs: [],
    rescuedBabies: [],
    unlockedCostumes: [],
    brigadeBestScore: 0,
    builtProjects: [],
    projectLevels: {},
    openedLandChests: [],
    brigadeUpgrades: { volley: 0, power: 0, recruits: 0, roadCleared: 0 },
    hideAndSeekWins: 0,
    eventsCompleted: 0,
    garden: createDefaultGarden(),
    boating: createDefaultBoatingState(),
    fishing: createDefaultFishingState(),
    lodge: createDefaultLodgeState(),
    bedtime: createDefaultBedtimeState(),
    burrow: createDefaultBurrowState(),
    decor: createDefaultDecorState(),
    exploredCells: ['0,1', '0,2'],
    trailPoints: [{ x: 0, z: 5.2 }],
    activeOrder: createOrderForIndex(0),
    bestTrialTimes: {},
    carUpgrades: createDefaultCarUpgrades(),
    trackedGoalId: null,
    appearance: {
      furColor: 'cream',
      earStyle: 'upright',
      scarfColor: 'clover',
      hatStyle: 'none',
      earAccessory: 'none',
      packStyle: 'explorer',
      glasses: 'none',
      outfit: 'none',
      eyeColor: 'espresso',
    },
    settings: {
      soundEnabled: true,
      ambienceEnabled: true,
      volume: 0.7,
      mouseSensitivity: 1.0,
      invertY: false,
      controlScheme: 'auto',
    },
    lastSavedAt: Date.now(),
  };
}

export function normalizeSaveData(raw: Partial<SaveData> | null | undefined): SaveData {
  const defaults = createDefaultSave();
  if (!raw) return defaults;

  const loadedPos = {
    ...defaults.playerPos,
    ...(raw.playerPos ?? {}),
  };
  // Safely migrate saves made inside the old player_burrow (x=400, z=0) to the new Grand Hall entrance
  if (
    loadedPos.x >= 388 &&
    loadedPos.x <= 412 &&
    loadedPos.z >= -12 &&
    loadedPos.z <= 12
  ) {
    loadedPos.x = 1400;
    loadedPos.y = 0;
    loadedPos.z = 13.6;
  }

  const mergedAppearance = {
    ...defaults.appearance,
    ...(raw.appearance ?? {}),
    earAccessory: raw.appearance?.earAccessory ?? 'none',
    glasses: raw.appearance?.glasses ?? 'none',
    outfit: raw.appearance?.outfit ?? 'none',
  };

  // Preserve any bubble-unlockable outfit items already worn on legacy saves
  const unlockedSet = new Set<string>(
    Array.isArray(raw.unlockedCostumes)
      ? raw.unlockedCostumes.filter((id): id is string => typeof id === 'string')
      : [],
  );
  if (
    mergedAppearance.hatStyle === 'straw' ||
    mergedAppearance.hatStyle === 'beret' ||
    mergedAppearance.hatStyle === 'flower_crown' ||
    mergedAppearance.hatStyle === 'wizard' ||
    mergedAppearance.hatStyle === 'mushroom_cap'
  ) {
    unlockedSet.add(`hat:${mergedAppearance.hatStyle}`);
  }
  if (mergedAppearance.earAccessory && mergedAppearance.earAccessory !== 'none') {
    unlockedSet.add(`ear:${mergedAppearance.earAccessory}`);
  }
  if (
    mergedAppearance.scarfColor === 'knit_stripe' ||
    mergedAppearance.scarfColor === 'polka_dot'
  ) {
    unlockedSet.add(`scarf:${mergedAppearance.scarfColor}`);
  }
  if (
    mergedAppearance.packStyle === 'picnic_basket' ||
    mergedAppearance.packStyle === 'leaf_backpack'
  ) {
    unlockedSet.add(`pack:${mergedAppearance.packStyle}`);
  }
  if (mergedAppearance.glasses && mergedAppearance.glasses !== 'none') {
    unlockedSet.add(`glasses:${mergedAppearance.glasses}`);
  }
  const normalizedLodge = normalizeLodgeState(raw.lodge);
  if (
    mergedAppearance.outfit === 'lodge_alpine' ||
    normalizedLodge.foundKeepsakes.length >= LODGE_KEEPSAKES.length
  ) {
    unlockedSet.add(LODGE_ALPINE_OUTFIT_UNLOCK_KEY);
  }

  const rawXp =
    typeof raw.xp === 'number' && Number.isFinite(raw.xp) && raw.xp >= 0
      ? Math.round(raw.xp)
      : defaults.xp;
  const rawLevel =
    typeof raw.level === 'number' && Number.isFinite(raw.level) && raw.level >= 1
      ? Math.min(100, Math.round(raw.level))
      : 1;
  const normalizedXp = Math.max(rawXp, getMinXpForLevel(rawLevel));
  const normalizedRescuedBabies = Array.isArray(raw.rescuedBabies)
    ? Array.from(new Set(raw.rescuedBabies.filter((id): id is string => typeof id === 'string')))
    : [];

  return {
    ...defaults,
    ...raw,
    xp: normalizedXp,
    level: getLevelInfo(normalizedXp, normalizedRescuedBabies.length).level,
    slotId: raw.slotId || defaults.slotId,
    slotName: (raw.slotName || defaults.slotName).slice(0, 40),
    playerPos: loadedPos,
    score: typeof raw.score === 'number' && raw.score >= 0 ? Math.round(raw.score) : Math.round((raw.xp ?? 0) * 2),
    ordersCompleted: typeof raw.ordersCompleted === 'number' ? raw.ordersCompleted : 0,
    trialsCompleted: typeof raw.trialsCompleted === 'number' ? raw.trialsCompleted : 0,
    appearance: mergedAppearance,
    settings: {
      ...defaults.settings,
      ...(raw.settings ?? {}),
    },
    collectedIds: Array.isArray(raw.collectedIds) ? raw.collectedIds : [],
    discoveredLandmarks: Array.isArray(raw.discoveredLandmarks)
      ? raw.discoveredLandmarks
      : defaults.discoveredLandmarks,
    completedQuests: Array.isArray(raw.completedQuests) ? raw.completedQuests : [],
    bouncedMushrooms: Array.isArray(raw.bouncedMushrooms) ? raw.bouncedMushrooms : [],
    befriendedNpcs: Array.isArray(raw.befriendedNpcs) ? raw.befriendedNpcs : [],
    rescuedBabies: normalizedRescuedBabies,
    unlockedCostumes: Array.from(unlockedSet),
    brigadeBestScore:
      typeof raw.brigadeBestScore === 'number' && raw.brigadeBestScore >= 0
        ? Math.round(raw.brigadeBestScore)
        : 0,
    builtProjects: Array.isArray(raw.builtProjects)
      ? Array.from(
          new Set(
            raw.builtProjects.filter((id): id is SaveData['builtProjects'][number] =>
              typeof id === 'string',
            ),
          ),
        )
      : [],
    projectLevels: (() => {
      const levels: Record<string, number> = {};
      if (raw.projectLevels && typeof raw.projectLevels === 'object') {
        for (const [k, v] of Object.entries(raw.projectLevels)) {
          if (typeof v === 'number' && Number.isFinite(v)) {
            levels[k] = Math.max(1, Math.min(20, Math.round(v)));
          }
        }
      }
      if (Array.isArray(raw.builtProjects)) {
        for (const id of raw.builtProjects) {
          if (typeof id === 'string' && !levels[id]) levels[id] = 1;
        }
      }
      return levels;
    })(),
    openedLandChests: Array.isArray(raw.openedLandChests)
      ? Array.from(new Set(raw.openedLandChests.filter((id): id is string => typeof id === 'string')))
      : [],
    brigadeUpgrades: {
      volley: Math.max(0, Math.min(5, Math.round(raw.brigadeUpgrades?.volley ?? 0))),
      power: Math.max(0, Math.min(5, Math.round(raw.brigadeUpgrades?.power ?? 0))),
      recruits: Math.max(0, Math.min(5, Math.round(raw.brigadeUpgrades?.recruits ?? 0))),
      roadCleared: Math.max(0, Math.min(BRIGADE_LEVEL_COUNT, Math.floor(Number(raw.brigadeUpgrades?.roadCleared) || 0))),
    },
    hideAndSeekWins:
      typeof raw.hideAndSeekWins === 'number' && raw.hideAndSeekWins >= 0
        ? Math.round(raw.hideAndSeekWins)
        : 0,
    eventsCompleted:
      typeof raw.eventsCompleted === 'number' && raw.eventsCompleted >= 0
        ? Math.round(raw.eventsCompleted)
        : 0,
    garden: normalizeGardenState(raw.garden),
    boating: normalizeBoatingState(raw.boating),
    fishing: normalizeFishingState(raw.fishing),
    lodge: normalizedLodge,
    bedtime: normalizeBedtimeState(raw.bedtime),
    burrow: normalizeBurrowState(raw.burrow),
    decor: (() => {
      const normalizedDecor = normalizeDecorState(raw.decor);
      // Sync Hall Keepsakes -> decor.lodgeKeepsakes so Burrow Trophy Room & Collection always match
      const mergedKeepsakes = Array.from(
        new Set([...normalizedDecor.lodgeKeepsakes, ...normalizedLodge.foundKeepsakes]),
      );
      // Guarantee every stored or placed furniture ID is also registered in ownedItemIds
      const mergedOwned = new Set(normalizedDecor.ownedItemIds);
      for (const [id, count] of Object.entries(normalizedDecor.storedCounts ?? {})) {
        if (count > 0) mergedOwned.add(id);
      }
      for (const placements of Object.values(normalizedDecor.freePlacements ?? {})) {
        if (!Array.isArray(placements)) continue;
        for (const p of placements) {
          if (p && typeof p.i === 'string') mergedOwned.add(p.i);
        }
      }
      return {
        ...normalizedDecor,
        lodgeKeepsakes: mergedKeepsakes,
        ownedItemIds: Array.from(mergedOwned),
      };
    })(),
    apples:
      typeof raw.apples === 'number' && Number.isFinite(raw.apples) && raw.apples >= 0
        ? Math.round(raw.apples)
        : 0,
    exploredCells: Array.isArray(raw.exploredCells)
      ? raw.exploredCells
      : defaults.exploredCells,
    trailPoints: Array.isArray(raw.trailPoints)
      ? raw.trailPoints
      : defaults.trailPoints,
    activeOrder: raw.activeOrder ?? createOrderForIndex(raw.ordersCompleted ?? 0),
    bestTrialTimes: raw.bestTrialTimes && typeof raw.bestTrialTimes === 'object' ? raw.bestTrialTimes : {},
    carUpgrades: normalizeCarUpgrades(raw.carUpgrades),
    trackedGoalId: raw.trackedGoalId ?? null,
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return normalizeSaveData(parsed);
  } catch {
    return createDefaultSave();
  }
}

export function saveGameData(data: SaveData): number {
  const stamped: SaveData = {
    ...data,
    lastSavedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return stamped.lastSavedAt;
}

export function clearSaveData(slotId = 'slot_1', slotName = 'Meadow Adventure'): SaveData {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  const fresh = createDefaultSave(slotId, slotName);
  saveGameData(fresh);
  return fresh;
}
