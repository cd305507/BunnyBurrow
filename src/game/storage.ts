import {
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatingSaveState,
  BoatTypeId,
  CountrysideOrder,
  GARDEN_MAX_PATCHES,
  GardenPatchState,
  GardenSaveState,
  GardenSeedId,
  RiverRaceGhostSample,
  SaveData,
  getLevelInfo,
} from './types';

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

const VALID_BOATS = new Set<BoatTypeId>(['leaf', 'walnut', 'lilypad', 'canoe', 'carrot_speedboat']);
const VALID_PAINTS = new Set<BoatPaintId>(['natural', 'sunset', 'ocean', 'berry', 'mint', 'gold']);
const VALID_FLAGS = new Set<BoatFlagId>(['none', 'carrot', 'clover', 'bunny_pirate', 'starlight', 'checkered']);
const VALID_DECORS = new Set<BoatDecorId>(['none', 'garland', 'lantern', 'umbrella']);

export function createDefaultBoatingState(): BoatingSaveState {
  return {
    unlockedBoats: ['leaf'],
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
  ];
}

export function createDefaultSave(
  slotId = 'slot_1',
  slotName = 'Meadow Adventure',
): SaveData {
  return {
    version: 2,
    slotId,
    slotName,
    playerPos: { x: 0, y: 0, z: 11.4 },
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
    brigadeUpgrades: { volley: 0, power: 0, recruits: 0 },
    hideAndSeekWins: 0,
    eventsCompleted: 0,
    garden: createDefaultGarden(),
    boating: createDefaultBoatingState(),
    exploredCells: ['0,1', '0,2'],
    trailPoints: [{ x: 0, z: 11.4 }],
    activeOrder: createOrderForIndex(0),
    bestTrialTimes: {},
    trackedGoalId: null,
    appearance: {
      furColor: 'cream',
      earStyle: 'upright',
      scarfColor: 'clover',
      hatStyle: 'none',
      earAccessory: 'none',
      packStyle: 'explorer',
      glasses: 'none',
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

  const mergedAppearance = {
    ...defaults.appearance,
    ...(raw.appearance ?? {}),
    earAccessory: raw.appearance?.earAccessory ?? 'none',
    glasses: raw.appearance?.glasses ?? 'none',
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

  const normalizedXp =
    typeof raw.xp === 'number' && Number.isFinite(raw.xp) && raw.xp >= 0
      ? Math.round(raw.xp)
      : defaults.xp;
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
    brigadeUpgrades: {
      volley: Math.max(0, Math.min(5, Math.round(raw.brigadeUpgrades?.volley ?? 0))),
      power: Math.max(0, Math.min(5, Math.round(raw.brigadeUpgrades?.power ?? 0))),
      recruits: Math.max(0, Math.min(5, Math.round(raw.brigadeUpgrades?.recruits ?? 0))),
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
