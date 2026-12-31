import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { bunnyAudio } from './audio';
import { BabyKeepOutZone, MAX_DOWNTOWN_BABIES, createBabyBunnySystem } from './babyBunnies';
import { createBunnyRig } from './bunnyModel';
import { createCollectiblesSystem } from './collectibles';
import {
  COSTUME_BUBBLES,
  CostumeBubbleDef,
  createCostumeBubbleSystem,
  getCostumeUnlockEvent,
} from './costumes';
import { WARDROBE_META_BY_KEY } from './wardrobeCatalog';
import {
  HORSE_ARENA_SIGN_POS,
  HORSE_ARENA_START_POS,
  HorseScorecardResult,
  TRACTOR_COURSE_SIGN_POS,
  TRACTOR_COURSE_START_POS,
  createCoursesAndCornSystem,
} from './coursesAndCorn';
import { buildWorldEnvironment } from './environment';
import { createFarmMiniGameSystem } from './farmMiniGames';
import {
  GARDEN_CENTER,
  SEED_STALL_POS,
  countReadyGardenPatches,
  createBurrowGardenSystem,
  formatGardenTimer,
  getPatchGrowthStatus,
  getPatchWorldPos,
  isFullSunflowerGarden,
} from './garden';
import {
  INTERIOR_ACTIVITIES,
  InteriorActivityDef,
  buildHouseInteriors,
} from './interiors';
import {
  GRAND_LODGE_ID,
  GRAND_LODGE_POS,
  createGrandHareLodge,
  isGrandLodgeInteriorId,
} from './grandLodge';
import {
  LodgeSearchSpotDef,
  getSearchSpotRemainingMinutes,
  isSearchSpotReady,
} from './grandLodgeRooms';
import { createLodgeHuntSystem, LodgeHuntCallbacks } from './lodgeHunt';
import { createLodgeRoomsExtraSystem, LodgeRoomExtraCallbacks } from './lodgeRoomsExtra';
import { createOutdoorPerf, skipUpdatesWhileHidden } from './outdoorPerf';
import {
  BURROW_ACTIVITY_SPOTS,
  BURROW_MANSION_ID,
  BURROW_ROOMS,
  createBurrowMansionSystem,
} from './burrowMansion';
import {
  LODGE_KEEPSAKES as DECOR_LODGE_KEEPSAKES,
  ROOM_FLOORINGS,
  ROOM_WALLPAPERS,
} from './burrowDecor';
import {
  CHEST_DECOR_REFILL_MS,
  DECOR_CATALOG,
  DECOR_CATALOG_BY_ID,
  DECOR_TIERS,
  DecorCatalogItem,
  DecorFindSource,
  MYSTERY_CRATE_COST_CARROTS,
  getDigRoomRewardItem,
  getFullSellRefund,
  isSillyOrHigher,
  resolveCatalogItem,
  rollUnownedDecorFind,
} from './decorCatalog';
import { decorAudio } from './decorAudio';
import {
  DECOR_MAX_SCALE,
  DECOR_MIN_SCALE,
  FreeDecorSystem,
  clampPlacementToRoom,
  findOpenFloorPos,
  makeDecorUid,
  movePlacementWithChildren,
} from './freeDecorSystem';
import { createProceduralMaterials } from './materials';
import { createNpcSystem } from './npcs';
import { createReactiveWorldSystem } from './reactiveWorld';
import {
  SeasonalDecorPreference,
  SeasonalThemeId,
  createSeasonalDecorSystem,
} from './seasonalDecor';
import {
  clearSaveData,
  createOrderBoardChoices,
  createOrderForIndex,
  normalizeCarUpgrades,
  normalizeSaveData,
  saveGameData,
} from './storage';
import {
  CAR_UPGRADE_TIERS,
  MAX_CAR_UPGRADE_LEVEL,
  MECHANIC_DRIVEWAY_POS,
  MECHANIC_SHOP_POS,
  THEMED_CAR_DEFS,
  THEMED_CAR_MAP,
  createThemedCarsAndGarageSystem,
  getCarStatsForLevel,
} from './themedCars';
import { detectDeviceInfo } from './device';
import { createBoatsSystem } from './boats';
import { createRiverWorldSystem } from './riverWorld';
import {
  FISH_BY_ID,
  FISHING_BAITS,
  FISHING_GOALS,
  FISHING_RODS,
  FREE_ROD_STANDS,
  WATER_BODY_LABELS,
  rollFishCatch,
} from './fishingData';
import { createFishingWorldVisuals } from './fishingSystem';
import {
  BOAT_CATALOG,
  BOAT_DECORS,
  BOAT_FLAGS,
  BOAT_PAINTS,
  FishingWaterBody,
  MEADOW_PICNIC_DOCK,
  RIVER_BRIDGES,
  RIVER_DOCKS,
  RIVER_JUMP_RAMPS,
  RIVER_QUESTS,
  RIVER_RACE_BRONZE_SEC,
  RIVER_RACE_CHECKPOINTS,
  RIVER_RACE_GOLD_SEC,
  RIVER_RACE_SILVER_SEC,
  RIVER_RING_TRAILS,
  RIVER_WATER_Y,
  SUNKEN_CHESTS,
  TOAD_TACKLE_POS,
  VILLAGE_HOME_DOCK,
  WATERFALL_DOCK,
  getRiverQuery,
  getWaterBodyAt,
} from './riverData';
import {
  ActiveFishingState,
  ActiveMountHudState,
  ActiveNpcChat,
  ActivePieFerryState,
  ActiveRiverRaceState,
  ActiveTrialState,
  BabyBunnyDef,
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatTypeId,
  BrigadeUpgradeKey,
  BunnyAppearance,
  BurrowDiggableRoomId,
  BurrowRoomId,
  CollectibleDef,
  CollectibleType,
  CostumeUnlockEvent,
  CountrysideOrder,
  CountrysideQuestDef,
  DecorUnlockEvent,
  FreeDecorPlacement,
  FishingBaitId,
  FishingCatchResult,
  FishingPhase,
  FishingRodId,
  GARDEN_MAX_PATCHES,
  GARDEN_PATCH_UNLOCK_COST,
  LODGE_ALPINE_OUTFIT_UNLOCK_KEY,
  LODGE_KEEPSAKES,
  LodgeKeepsakeId,
  GARDEN_SEEDS,
  GameSettings,
  GardenSeedId,
  HudSnapshot,
  HudToast,
  NpcDef,
  QuestCost,
  RiverRaceGhostSample,
  SaveData,
  ThemedCarId,
  TrackedGoalInfo,
  TrialCourseDef,
  VillageProjectId,
  WorldEventKind,
  getGardenLevelInfo,
  LEVEL_MILESTONES,
  getLevelInfo,
} from './types';
import {
  MAX_PROJECT_LEVEL,
  PROJECTS_STAND_POS,
  VILLAGE_PROJECTS,
  createVillageProjectsSystem,
  getBuiltProjectColliders,
  getBuiltProjectDeckHeight,
  getProjectUpgradeCost,
} from './villageProjects';
import {
  APPLE_ORCHARD_TREES,
  ARCADE_BOOTH_LOCATIONS,
  BABY_BUNNIES,
  BRIDGE_X,
  BRIDGE_Z,
  BRIGADE_POST_POS,
  BUILDINGS,
  CELEBRATION_CAKE_POS,
  DOWNTOWN_ARCADE_GUIDE_POS,
  FARM_ANIMALS,
  FARM_BUNNY_HUT_POS,
  FARM_EGG_GAME_POS,
  FARM_SHEEP_GAME_POS,
  FARM_TRACTOR_POS,
  HOLLOW_LOG,
  HOP_ROCKS,
  HOP_RUN_BOOTH_POS,
  HARE_VESTER_BOOTH_POS,
  ROOT_LOOT_ARCH_POS,
  HOUSE_DOORS,
  HouseDoorDef,
  LAND_CHESTS,
  LANDMARKS,
  MEADOW_BARN_POS,
  MECHANIC_SHOP_ROT,
  NORTH_BRIDGE_X,
  NORTH_BRIDGE_Z,
  NPCS,
  ORDER_BOARD_POS,
  OUTDOOR_ACTIVITY_SPOTS,
  PINECREST_CABINS,
  QUESTS,
  REGROW_BELL_POS,
  RIDGE_CRYSTAL_ARCH_POS,
  ROCK_PILLAR,
  ROOFTOP_PADS,
  StaticBoxCollider,
  StaticCollider,
  TRIAL_COURSES,
  WINDMILL_POS,
  WORLD_LAYOUT,
  WORLD_PLAYABLE_RADIUS,
  formatQuestCost,
  getPathFactor,
  getPondOffset,
  getPondWaterY,
  getRegionAt,
  getRockPillarTopY,
  getStreamDepth,
  getTerrainHeight,
  getWalkableHeight,
} from './worldData';
import { MerchantTradeOffer, createWorldEventsSystem } from './worldEvents';
import {
  BRIGADE_UPGRADE_COSTS,
  BrigadeWinSummary,
  LEVEL_COUNT,
  getLevelReward,
} from './brigade/types';
import type { HopRunRewardPayload } from './hopRun/types';
import type { HareVesterRewardPayload } from './hareVester/types';
import type { RootLootRewardPayload } from './rootLoot/types';
import { type BedtimeResult, type BedtimeReward, scoreResult } from './burrowBedtime/progress';

export type EngineShortcutAction =
  | 'pause'
  | 'map'
  | 'customize'
  | 'backpack'
  | 'board'
  | 'journal'
  | 'brigade'
  | 'hop_run'
  | 'hare_vester'
  | 'root_loot'
  | 'burrow_bedtime'
  | 'orders'
  | 'projects'
  | 'merchant'
  | 'garden'
  | 'seed_shop'
  | 'tackle_shop'
  | 'mechanic_shop'
  | 'minigames_hub'
  | 'craft_studio';

export type SaveMilestoneReason =
  | 'minor'
  | 'level_up'
  | 'new_fish'
  | 'quest_complete'
  | 'manual';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onToast: (toast: HudToast) => void;
  onDismissToast?: () => void;
  onShortcut: (action: EngineShortcutAction) => void;
  onContextLost: (lost: boolean) => void;
  onDoorTransition?: (fadingOut: boolean) => void;
  onNpcChat?: (chat: ActiveNpcChat | null) => void;
  onCostumeUnlock?: (event: CostumeUnlockEvent) => void;
  onDecorUnlock?: (event: DecorUnlockEvent) => void;
  onOpenGardenPatch?: (patchId: number) => void;
  onHorseScorecard?: (result: HorseScorecardResult) => void;
  onSaveChange?: (save: SaveData, regionName: string, reason: SaveMilestoneReason) => void;
}

export interface BunnyburrowEngine {
  setPaused: (paused: boolean) => void;
  setSuspended: (suspended: boolean) => void;
  setAppearance: (appearance: BunnyAppearance) => void;
  buyCostume: (costumeKey: string) => boolean;
  setSettings: (settings: GameSettings) => void;
  setVirtualMove: (x: number, y: number, sprint?: boolean) => void;
  setTouchBoost: (active: boolean) => void;
  setTrackedGoal: (goalId: string | null) => void;
  cycleNextGoal: () => void;
  cancelFarmMiniGame: () => void;
  triggerJump: () => void;
  triggerInteract: () => void;
  talkToNpc: (npcId: string) => void;
  deliverOrder: (order: CountrysideOrder) => boolean;
  deliverAllReadyOrders: () => { count: number; xp: number; score: number };
  selectActiveOrder: (order: CountrysideOrder) => void;
  recordBrigadeWin: (level: number) => BrigadeWinSummary;
  recordHopRunResult: (reward: HopRunRewardPayload) => void;
  recordHareVesterResult: (reward: HareVesterRewardPayload) => void;
  recordRootLootResult: (reward: RootLootRewardPayload) => void;
  recordBedtimeResult: (result: BedtimeResult) => BedtimeReward;
  buyBrigadeUpgrade: (key: BrigadeUpgradeKey) => boolean;
  buildVillageProject: (projectId: VillageProjectId) => boolean;
  upgradeVillageProject: (projectId: VillageProjectId) => boolean;
  portalFlyToProject: (projectId: VillageProjectId) => void;
  upgradeCar: (carId: ThemedCarId) => { ok: boolean; reason?: string; newLevel?: number };
  summonCarToGarage: (carId: ThemedCarId) => void;
  plantGardenSeed: (patchId: number, seedId: GardenSeedId) => boolean;
  waterGardenPatch: (patchId: number) => boolean;
  harvestGardenPatch: (patchId: number) => boolean;
  buyGardenSeed: (seedId: GardenSeedId, qty?: number) => boolean;
  unlockGardenPatches: () => boolean;
  unlockBoat: (boatId: BoatTypeId) => boolean;
  selectFavoriteBoat: (boatId: BoatTypeId) => void;
  setBoatPaint: (paintId: BoatPaintId) => boolean;
  setBoatFlag: (flagId: BoatFlagId) => boolean;
  setBoatDecor: (decorId: BoatDecorId) => boolean;
  spawnFavoriteBoatNearby: () => boolean;
  startPieFerry: () => boolean;
  startRiverRace: () => boolean;
  enterFishingMode: () => boolean;
  exitFishingMode: () => void;
  setFishingActionPressed: (pressed: boolean) => void;
  resolveFishingCatch: (action: 'keep' | 'release') => void;
  claimFreeTwigRod: () => boolean;
  buyFishingRod: (rodId: FishingRodId) => boolean;
  equipFishingRod: (rodId: FishingRodId) => boolean;
  buyFishingBait: (baitId: FishingBaitId) => boolean;
  selectFishingBait: (baitId: FishingBaitId) => boolean;
  markFishingTutorialSeen: () => void;
  startHideAndSeek: () => boolean;
  cancelHideAndSeek: () => void;
  triggerWorldEvent: (kind?: WorldEventKind) => void;
  executeMerchantTrade: (offer: MerchantTradeOffer) => boolean;
  setDecorMode: (active: boolean) => void;
  selectDecorSpot: (spotId: string | null) => void;
  previewDecorItem: (itemId: string | null) => void;
  placeDecorItem: (spotId: string, itemId: string) => boolean;
  removeDecorItem: (spotId: string) => void;
  setRoomWallpaper: (roomId: BurrowRoomId, wallpaperId: string) => void;
  setRoomFlooring: (roomId: BurrowRoomId, flooringId: string) => void;
  buyShopDecorItem: (itemId: string) => boolean;
  earnDecorFromSource: (source: 'orders' | 'fishing' | 'lodge') => string | null;
  grantLodgeKeepsake: (keepsakeId: string) => boolean;
  // Free-form mansion decorating + ONE store API
  startDecorPreview: (itemId: string) => void;
  buyDecorPreview: () => boolean;
  cancelDecorPreview: () => void;
  rotateDecorSelected: (deltaDeg: number) => void;
  scaleDecorSelected: (deltaScale: number) => void;
  colorDecorSelected: (colorIdx: number) => void;
  duplicateDecorSelected: () => boolean;
  putAwayDecorSelected: () => void;
  sellDecorSelected: () => void;
  upgradeDecorItem: (itemId: string) => boolean;
  setDecorItemVariant: (itemId: string, level: 0 | 1 | 2) => void;
  triggerSelectedDecorFun: () => void;
  undoDecor: () => void;
  toggleDecorSnap: () => void;
  selectDecorUid: (uid: string | null) => void;
  orbitDecorCamera: (deltaYawDeg: number) => void;
  openMysteryCrate: () => { ok: boolean; itemId?: string; bonusCarrots?: number; wasPity?: boolean; reason?: string };
  claimCraftStudioReward: (payload: {
    recipeName: string;
    unlockDecorId: string;
    stars: number;
    carrots: number;
    goldenCarrots: number;
    xp: number;
  }) => void;
  getDecorStats: () => { activeRoom: BurrowRoomId | null; itemCount: number; instancedBatches: number; instancedCount: number; dynamicCount: number; estimatedDrawCalls: number };
  regrowCountryside: () => number;
  getSaveData: () => SaveData;
  loadSave: (nextSave: SaveData) => void;
  saveNow: () => number;
  resetProgress: () => SaveData;
  requestPointerLock: () => void;
  triggerSqueak: () => void;
  getSeasonalDecorPreference: () => SeasonalDecorPreference;
  setSeasonalDecorPreference: (pref: SeasonalDecorPreference) => SeasonalThemeId;
  launchMiniGame: (gameId: string) => void;
  dispose: () => void;
}

// Reusable scratch math objects (zero GC in render loop)
const _camTarget = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _boatSeatPos = new THREE.Vector3();
const _rodTipPos = new THREE.Vector3();

function normalizeAngle(angle: number): number {
  let diff = angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function mountBunnyburrowEngine(
  container: HTMLElement,
  initialSave: SaveData,
  callbacks: EngineCallbacks,
): BunnyburrowEngine {
  const isSoftwareGl = detectSoftwareWebGL();
  const deviceMeta = detectDeviceInfo();
  const isDesktopOrTablet = !deviceMeta.isSmallScreen;
  const isTouchPlayer = deviceMeta.isTouchDevice;
  let saveState: SaveData = normalizeSaveData(structuredClone(initialSave));
  let exploredCellSet = new Set<string>(saveState.exploredCells);
  let lastExploredCellX = Number.NaN;
  let lastExploredCellZ = Number.NaN;
  const recordExploredCell = (x: number, z: number) => {
    const cx = Math.round(x / 10);
    const cz = Math.round(z / 10);
    if (cx === lastExploredCellX && cz === lastExploredCellZ) return;
    lastExploredCellX = cx;
    lastExploredCellZ = cz;
    const cellKey = `${cx},${cz}`;
    if (!exploredCellSet.has(cellKey)) {
      exploredCellSet.add(cellKey);
      saveState.exploredCells.push(cellKey);
    }
  };
  const sharedKeepOutZones: BabyKeepOutZone[] = [];
  const sharedInteractKeepOutZones: BabyKeepOutZone[] = [];
  const staticInteractKeepOutZones: BabyKeepOutZone[] = [];
  staticInteractKeepOutZones.push(
    { x: ORDER_BOARD_POS.x, z: ORDER_BOARD_POS.z, radius: 4.2 },
    { x: BRIGADE_POST_POS.x, z: BRIGADE_POST_POS.z, radius: 3.8 },
    { x: HOP_RUN_BOOTH_POS.x, z: HOP_RUN_BOOTH_POS.z, radius: 3.6 },
    { x: ROOT_LOOT_ARCH_POS.x, z: ROOT_LOOT_ARCH_POS.z, radius: 3.8 },
    { x: HARE_VESTER_BOOTH_POS.x, z: HARE_VESTER_BOOTH_POS.z, radius: 3.8 },
    { x: REGROW_BELL_POS.x, z: REGROW_BELL_POS.z, radius: 2.8 },
    { x: PROJECTS_STAND_POS.x, z: PROJECTS_STAND_POS.z, radius: 3.8 },
    { x: GARDEN_CENTER.x, z: GARDEN_CENTER.z, radius: 5.8 },
    { x: SEED_STALL_POS.x, z: SEED_STALL_POS.z, radius: 3.4 },
    { x: MECHANIC_SHOP_POS.x, z: MECHANIC_SHOP_POS.z, radius: 4.8 },
    { x: TOAD_TACKLE_POS.x, z: TOAD_TACKLE_POS.z, radius: 4.4 },
    { x: FARM_EGG_GAME_POS.x, z: FARM_EGG_GAME_POS.z, radius: 4.0 },
    { x: FARM_SHEEP_GAME_POS.x, z: FARM_SHEEP_GAME_POS.z, radius: 4.0 },
    { x: FARM_BUNNY_HUT_POS.x, z: FARM_BUNNY_HUT_POS.z, radius: 4.2 },
  );
  for (let i = 0; i < HOUSE_DOORS.length; i++) {
    staticInteractKeepOutZones.push({
      x: HOUSE_DOORS[i].outsideX,
      z: HOUSE_DOORS[i].outsideZ,
      radius: 3.2,
    });
  }
  for (let i = 0; i < LAND_CHESTS.length; i++) {
    staticInteractKeepOutZones.push({
      x: LAND_CHESTS[i].x,
      z: LAND_CHESTS[i].z,
      radius: 2.8,
    });
  }
  for (let i = 0; i < RIVER_DOCKS.length; i++) {
    staticInteractKeepOutZones.push({
      x: RIVER_DOCKS[i].x,
      z: RIVER_DOCKS[i].z,
      radius: 3.6,
    });
  }
  for (let i = 0; i < FREE_ROD_STANDS.length; i++) {
    staticInteractKeepOutZones.push({
      x: FREE_ROD_STANDS[i].x,
      z: FREE_ROD_STANDS[i].z,
      radius: 2.8,
    });
  }
  for (let i = 0; i < OUTDOOR_ACTIVITY_SPOTS.length; i++) {
    staticInteractKeepOutZones.push({
      x: OUTDOOR_ACTIVITY_SPOTS[i].x,
      z: OUTDOOR_ACTIVITY_SPOTS[i].z,
      radius: 3.2,
    });
  }
  for (let i = 0; i < ARCADE_BOOTH_LOCATIONS.length; i++) {
    staticInteractKeepOutZones.push({
      x: ARCADE_BOOTH_LOCATIONS[i].x,
      z: ARCADE_BOOTH_LOCATIONS[i].z,
      radius: 3.6,
    });
  }
  bunnyAudio.updateSettings(saveState.settings);

  // ---------------------------------------------------------------------------
  // 1. Renderer, Scene, Sky & Studio Reflections
  // ---------------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // LOCKED: do not change unless Carolyn asks for this by name.
  renderer.toneMappingExposure = 0.96;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isTouchPlayer ? 1.35 : 1.5),
  );
  renderer.setSize(
    container.clientWidth || window.innerWidth,
    container.clientHeight || window.innerHeight,
  );
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.touchAction = 'none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const skyColor = new THREE.Color('#8fd4fa');
  const indoorBgColor = new THREE.Color('#281e16');
  const outdoorFog = new THREE.FogExp2('#bfe6fb', 0.00095);
  const indoorFog = new THREE.FogExp2('#281e16', 0.01);
  const grandLodgeFog = new THREE.FogExp2('#3a291c', 0.0022);
  const burrowMansionBgColor = new THREE.Color('#4a3726');
  const burrowMansionFog = new THREE.FogExp2('#523e2c', 0.003);
  scene.background = skyColor;
  scene.fog = outdoorFog;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  // LOCKED: do not change unless Carolyn asks for this by name.
  scene.environmentIntensity = 0.42;
  pmremGenerator.dispose();

  // ---------------------------------------------------------------------------
  // 2. Crisp Three-Point Countryside Daylight Rig
  // ---------------------------------------------------------------------------
  // LOCKED: do not change unless Carolyn asks for this by name.
  const hemiLight = new THREE.HemisphereLight(0xdff3ff, 0x5c7d48, 0.72);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  // LOCKED: do not change unless Carolyn asks for this by name.
  const sunLight = new THREE.DirectionalLight(0xfff0d4, 1.38);
  sunLight.position.set(35, 52, 28);
  sunLight.castShadow = !isSoftwareGl;
  const shadowRes = isTouchPlayer ? 1024 : 1536;
  sunLight.shadow.mapSize.width = shadowRes;
  sunLight.shadow.mapSize.height = shadowRes;
  sunLight.shadow.radius = 1.65;
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 128;
  const shadowSpan = 26;
  sunLight.shadow.camera.left = -shadowSpan;
  sunLight.shadow.camera.right = shadowSpan;
  sunLight.shadow.camera.top = shadowSpan;
  sunLight.shadow.camera.bottom = -shadowSpan;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);
  scene.add(sunLight.target);

  // LOCKED: do not change unless Carolyn asks for this by name.
  const rimLight = new THREE.DirectionalLight(0xbbe3ff, 0.34);
  rimLight.position.set(-40, 24, -36);
  scene.add(rimLight);

  // ---------------------------------------------------------------------------
  // 3. Camera
  // ---------------------------------------------------------------------------
  const initW = container.clientWidth || window.innerWidth;
  const initH = Math.max(1, container.clientHeight || window.innerHeight);
  const aspect = initW / initH;
  const camera = new THREE.PerspectiveCamera(54, aspect, 0.15, 760);

  // ---------------------------------------------------------------------------
  // 4. World, Materials, Interiors, Bunny Rig & Collectibles
  // ---------------------------------------------------------------------------
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const materials = createProceduralMaterials(maxAniso, isSoftwareGl);
  const worldEnv = buildWorldEnvironment(materials);
  worldEnv.setCompletedQuests(saveState.completedQuests);
  worldEnv.setOpenedLandChests(saveState.openedLandChests);
  scene.add(worldEnv.group);

  const seasonalDecor = createSeasonalDecorSystem();
  scene.add(seasonalDecor.group);

  const interiors = buildHouseInteriors(materials);
  scene.add(interiors.group);

  const lodgeRoomsExtra = createLodgeRoomsExtraSystem(maxAniso);
  lodgeRoomsExtra.setAudioConfig(
    saveState.settings.soundEnabled !== false,
    saveState.settings.volume ?? 0.65,
  );
  lodgeRoomsExtra.syncFromSave(saveState.lodge);

  const grandLodge = createGrandHareLodge(
    materials,
    getTerrainHeight(GRAND_LODGE_POS.x, GRAND_LODGE_POS.z),
    isTouchPlayer,
    maxAniso,
    isSoftwareGl,
    lodgeRoomsExtra,
  );
  worldEnv.attachExteriorLandmark(grandLodge.exteriorGroup);
  scene.add(grandLodge.interiorGroup);

  const lodgeHunt = createLodgeHuntSystem();
  lodgeHunt.syncFromSave(saveState.lodge);
  scene.add(lodgeHunt.group);
  scene.add(lodgeRoomsExtra.group);

  const burrowMansion = createBurrowMansionSystem(materials);
  burrowMansion.syncDugRooms(saveState.burrow.dugRooms);
  scene.add(burrowMansion.group);

  const freeDecor = new FreeDecorSystem();
  scene.add(freeDecor.root);

  let decorMode = false;
  let selectedDecorSpotId: string | null = null;
  let previewDecorItemId: string | null = null;
  let decorSelectedUid: string | null = null;
  let decorPreviewPlacement: FreeDecorPlacement | null = null;
  let decorDraggingUid: string | null = null;
  let decorDragPlaneY = 0;
  let decorDragChanged = false;
  let decorUndoStack: Array<{
    roomId: BurrowRoomId;
    list: FreeDecorPlacement[];
    storedCounts: Record<string, number>;
    upgrades: Record<string, number>;
    ownedItemIds: string[];
    carrotsDelta: number;
    goldenCarrotsDelta: number;
  }> = [];
  // Saved normal camera restored exactly when leaving Decorate mode
  let savedCamState: { yaw: number; targetYaw: number; pitch: number; dist: number } | null = null;
  let decorCamYaw = 0;
  let decorCamPitch = 0.62;
  let decorCamDist = 14.5;

  const ensureRoomFreeList = (roomId: BurrowRoomId): FreeDecorPlacement[] => {
    if (!saveState.decor.freePlacements) saveState.decor.freePlacements = {};
    if (!saveState.decor.freePlacements[roomId]) {
      saveState.decor.freePlacements[roomId] = [];
    }
    return saveState.decor.freePlacements[roomId]!;
  };

  const getStoredDecorCount = (itemId: string): number =>
    Math.max(0, Math.floor(saveState.decor.storedCounts?.[itemId] ?? 0));

  const addStoredDecorCount = (itemId: string, delta: number) => {
    if (!saveState.decor.storedCounts) saveState.decor.storedCounts = {};
    const next = Math.min(999, Math.max(0, getStoredDecorCount(itemId) + delta));
    if (next > 0) {
      saveState.decor.storedCounts[itemId] = next;
    } else {
      delete saveState.decor.storedCounts[itemId];
    }
  };

  const countOtherDecorCopies = (
    itemId: string,
    excludeRoomId?: BurrowRoomId,
    excludeUid?: string,
  ): number => {
    let count = getStoredDecorCount(itemId);
    const rooms = saveState.decor.freePlacements ?? {};
    for (const [rId, list] of Object.entries(rooms)) {
      if (!Array.isArray(list)) continue;
      for (const p of list) {
        if (p.i !== itemId) continue;
        if (rId === excludeRoomId && p.u === excludeUid) continue;
        count += 1;
      }
    }
    return count;
  };

  const pushDecorUndo = (
    roomId: BurrowRoomId,
    carrotsDelta = 0,
    goldenCarrotsDelta = 0,
  ) => {
    const cur = ensureRoomFreeList(roomId).map((p) => ({ ...p }));
    decorUndoStack.push({
      roomId,
      list: cur,
      storedCounts: { ...(saveState.decor.storedCounts ?? {}) },
      upgrades: { ...(saveState.decor.upgrades ?? {}) },
      ownedItemIds: [...saveState.decor.ownedItemIds],
      carrotsDelta,
      goldenCarrotsDelta,
    });
    if (decorUndoStack.length > 24) decorUndoStack.shift();
  };

  const getDecorSelectedObj = (): FreeDecorPlacement | null => {
    if (!decorSelectedUid || currentInterior?.id !== BURROW_MANSION_ID) return null;
    const list = saveState.decor.freePlacements?.[activeBurrowRoom] ?? [];
    return list.find((p) => p.u === decorSelectedUid) ?? null;
  };

  const syncDecorAudioSettings = () => {
    decorAudio.enabled = saveState.settings.soundEnabled !== false;
    decorAudio.volume = Math.max(0.1, Math.min(1, saveState.settings.volume ?? 0.65));
  };
  syncDecorAudioSettings();

  const syncAllBurrowSurfaces = () => {
    for (const rId of Object.keys(BURROW_ROOMS) as BurrowRoomId[]) {
      const wpId = saveState.decor.roomWallpapers[rId];
      const flId = saveState.decor.roomFloorings[rId];
      const wp = ROOM_WALLPAPERS.find((w) => w.id === wpId);
      const fl = ROOM_FLOORINGS.find((f) => f.id === flId);
      burrowMansion.setRoomSurface(rId, wp?.colorHex, fl?.colorHex);
    }
  };

  const syncBurrowDecorForRoom = (roomId: BurrowRoomId | null) => {
    if (!roomId) {
      decorMode = false;
      selectedDecorSpotId = null;
      previewDecorItemId = null;
      decorSelectedUid = null;
      decorPreviewPlacement = null;
      decorDraggingUid = null;
      freeDecor.syncRoom(null, saveState.decor, saveState.fishing, null, null);
      burrowMansion.setDefaultBedVisible(true);
      return;
    }
    syncAllBurrowSurfaces();
    const list = saveState.decor.freePlacements?.[roomId] ?? [];
    const hasCustomBed =
      roomId === 'bedroom' &&
      (list.some((p) => resolveCatalogItem(p.i)?.type === 'beds') ||
        Boolean(decorPreviewPlacement && resolveCatalogItem(decorPreviewPlacement.i)?.type === 'beds'));
    burrowMansion.setDefaultBedVisible(!hasCustomBed);
    freeDecor.syncRoom(roomId, saveState.decor, saveState.fishing, decorSelectedUid, decorPreviewPlacement);
  };

  const emitDecorUnlock = (
    item: DecorCatalogItem,
    sourceLabel: string,
    isFirstTime: boolean,
    wasPityGuaranteed = false,
  ) => {
    const catalogOwnedCount = DECOR_CATALOG.filter((c) =>
      saveState.decor.ownedItemIds.includes(c.id),
    ).length;
    callbacks.onDecorUnlock?.({
      id: `decor_unlock_${item.id}_${Date.now()}`,
      itemId: item.id,
      itemName: item.name,
      tier: item.tier,
      tierLabel: DECOR_TIERS[item.tier].label,
      sourceLabel,
      hint: item.hint,
      totalOwned: catalogOwnedCount,
      totalCatalog: DECOR_CATALOG.length,
      isFirstTime,
      wasPityGuaranteed,
      createdAt: Date.now(),
    });
  };

  const grantSpecificDecorItem = (item: DecorCatalogItem, sourceLabel: string): string => {
    const isFirstTime = !saveState.decor.ownedItemIds.includes(item.id);
    if (isFirstTime) {
      saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, item.id];
    }
    addStoredDecorCount(item.id, 1);
    decorAudio.playCrateOpen();
    if (callbacks.onDecorUnlock) {
      emitDecorUnlock(item, sourceLabel, isFirstTime);
    } else {
      emitToast({
        kind: 'discovery',
        title: `Signature Find: ${item.name}!`,
        subtitle: `${DECOR_TIERS[item.tier].label} tier · from ${sourceLabel}`,
      });
    }
    return item.id;
  };

  const grantRandomDecorFind = (
    sourceLabel: string,
    chance = 1,
    preferredSource?: DecorFindSource,
  ): string | null => {
    if (chance < 1 && Math.random() > chance) return null;
    const roll = rollUnownedDecorFind(
      saveState.decor.ownedItemIds,
      saveState.decor.findsWithoutSilly ?? 0,
      Math.random(),
      preferredSource,
    );
    saveState.decor.findsWithoutSilly = roll.nextFindsWithoutSilly;
    if (!roll.item) {
      const bonusCarrots = 35;
      saveState.carrots += bonusCarrots;
      emitToast({
        kind: 'carrot',
        title: 'All Furniture Found — Bonus Carrots!',
        subtitle: `+${bonusCarrots} Carrots from ${sourceLabel}`,
      });
      return null;
    }
    saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, roll.item.id];
    addStoredDecorCount(roll.item.id, 1);
    decorAudio.playCrateOpen();
    if (callbacks.onDecorUnlock) {
      emitDecorUnlock(roll.item, sourceLabel, true, roll.wasPityGuaranteed);
    } else {
      emitToast({
        kind: 'discovery',
        title: `${roll.wasPityGuaranteed ? 'Pity Jackpot: ' : 'Found '}${roll.item.name}!`,
        subtitle: `${DECOR_TIERS[roll.item.tier].label} tier · from ${sourceLabel}`,
      });
    }
    return roll.item.id;
  };

  const awardDecorFromSource = (source: 'orders' | 'fishing' | 'lodge'): string | null => {
    const label =
      source === 'orders'
        ? 'Village Market Order'
        : source === 'fishing'
          ? 'Fishing Catch'
          : 'Grand Hare Lodge';
    const chance = source === 'orders' ? 0.6 : source === 'fishing' ? 0.42 : 1.0;
    return grantRandomDecorFind(label, chance, source);
  };

  const bunny = createBunnyRig(saveState.appearance, materials.contactShadow, materials.furTex);
  scene.add(bunny.root);

  const collectibles = createCollectiblesSystem(
    WORLD_LAYOUT.collectibles,
    saveState.collectedIds,
    materials,
  );
  scene.add(collectibles.group);

  const npcs = createNpcSystem(materials.contactShadow, materials.furTex);
  scene.add(npcs.group);

  const babyBunnies = createBabyBunnySystem(materials.contactShadow, materials.furTex);
  babyBunnies.syncRescued(saveState.rescuedBabies);
  worldEnv.setFarmHutCount(babyBunnies.getFarmHutCount());
  scene.add(babyBunnies.group);

  const farmMiniGames = createFarmMiniGameSystem();
  scene.add(farmMiniGames.group);

  const coursesAndCorn = createCoursesAndCornSystem();
  scene.add(coursesAndCorn.group);

  const costumeBubbles = createCostumeBubbleSystem(new Set(saveState.unlockedCostumes));
  scene.add(costumeBubbles.group);

  const reactiveWorld = createReactiveWorldSystem();
  scene.add(reactiveWorld.group);

  const villageProjects = createVillageProjectsSystem(materials);
  villageProjects.syncBuilt(saveState.builtProjects, saveState.projectLevels);
  scene.add(villageProjects.outdoorGroup);
  const burrowDoorDef = HOUSE_DOORS[0];
  villageProjects.burrowInteriorGroup.position.set(
    burrowDoorDef.interiorCenterX,
    0,
    burrowDoorDef.interiorCenterZ,
  );
  scene.add(villageProjects.burrowInteriorGroup);

  const burrowGarden = createBurrowGardenSystem(materials);
  burrowGarden.syncState(saveState.garden, Date.now());
  scene.add(burrowGarden.group);

  const riverWorld = createRiverWorldSystem(materials);
  riverWorld.syncState(saveState.boating.completedRingTrails, saveState.boating.openedChests);
  scene.add(riverWorld.group);

  const boatsSystem = createBoatsSystem(saveState.boating);
  boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
  scene.add(boatsSystem.group);

  const fishingVisuals = createFishingWorldVisuals();
  fishingVisuals.setRodStyle(saveState.fishing.equippedRod);
  fishingVisuals.syncFreeRodStands(saveState.fishing.hasRod);
  scene.add(fishingVisuals.group);

  saveState.carUpgrades = normalizeCarUpgrades(saveState.carUpgrades);
  const themedCars = createThemedCarsAndGarageSystem(saveState.carUpgrades);
  scene.add(themedCars.group);

  // ---------------------------------------------------------------------------
  // Fishing Gameplay Runtime (Fortnite-inspired cast, nibbles, bite & tension)
  // ---------------------------------------------------------------------------
  interface ShoreSpot {
    waterBody: FishingWaterBody;
    waterX: number;
    waterZ: number;
    aimYaw: number;
    label: string;
  }

  const fishingRuntime: {
    active: boolean;
    phase: FishingPhase;
    actionHeld: boolean;
    charge: number;
    castWhip: number;
    phaseTimer: number;
    castStartX: number;
    castStartY: number;
    castStartZ: number;
    castTargetX: number;
    castTargetZ: number;
    castDuration: number;
    bobberX: number;
    bobberY: number;
    bobberZ: number;
    waterBody: FishingWaterBody;
    inHotspot: boolean;
    hotspotId: string | null;
    nibblesLeft: number;
    nextNibbleIn: number;
    nibblePulse: number;
    submerge: number;
    biteWindow: number;
    perfectHook: boolean;
    reelProgress: number;
    reelTension: number;
    reelTensionVel: number;
    greenZoneMin: number;
    greenZoneMax: number;
    greenZoneTargetCenter: number;
    greenZoneWidth: number;
    inGreenZone: boolean;
    overTensionTimer: number;
    fishThrashing: boolean;
    thrashTimer: number;
    reelTickCooldown: number;
    fishShadowAngle: number;
    hookedFightStrength: number;
    fishFightStyle: 'gentle' | 'darter' | 'heavy';
    thrashWakeCooldown: number;
    canvasFishingHeld: boolean;
    hookedPreviewCatch: FishingCatchResult | null;
    pendingCatch: FishingCatchResult | null;
    statusMessage: string;
    aimInWater: boolean;
    aimInHotspot: boolean;
    aimDistance: number;
  } = {
    active: false,
    phase: 'ready',
    actionHeld: false,
    charge: 0,
    castWhip: 0,
    phaseTimer: 0,
    castStartX: 0,
    castStartY: 1,
    castStartZ: 0,
    castTargetX: 0,
    castTargetZ: 0,
    castDuration: 0.42,
    bobberX: 0,
    bobberY: RIVER_WATER_Y,
    bobberZ: 0,
    waterBody: 'river',
    inHotspot: false,
    hotspotId: null,
    nibblesLeft: 0,
    nextNibbleIn: 0,
    nibblePulse: 0,
    submerge: 0,
    biteWindow: 1.85,
    perfectHook: false,
    reelProgress: 0,
    reelTension: 0,
    reelTensionVel: 0,
    greenZoneMin: 0.34,
    greenZoneMax: 0.68,
    greenZoneTargetCenter: 0.51,
    greenZoneWidth: 0.34,
    inGreenZone: false,
    overTensionTimer: 0,
    fishThrashing: false,
    thrashTimer: 1.0,
    reelTickCooldown: 0,
    fishShadowAngle: 0,
    hookedFightStrength: 0.45,
    fishFightStyle: 'darter',
    thrashWakeCooldown: 0,
    canvasFishingHeld: false,
    hookedPreviewCatch: null,
    pendingCatch: null,
    statusMessage: 'Hold to cast',
    aimInWater: true,
    aimInHotspot: false,
    aimDistance: 8,
  };

  const findNearbyFishingShore = (): ShoreSpot | null => {
    if (
      currentInterior ||
      boatsSystem.getActiveBoat() ||
      isSwimming ||
      pendingDoorAction ||
      activeTrialRuntime ||
      activeRiverRaceRuntime ||
      activePieFerryRuntime
    ) {
      return null;
    }
    // Require standing right along the shoreline, pond edge, or dock so fishing never hijacks nearby town/building actions
    const radii = [1.6, 2.6, 3.6, 4.6];
    let best: { dist: number; score: number; waterBody: FishingWaterBody; x: number; z: number } | null = null;
    for (let i = 0; i < 16; i++) {
      const ang = playerYaw + (i / 16) * Math.PI * 2;
      const sx = Math.sin(ang);
      const sz = Math.cos(ang);
      const alignPenalty = i === 0 ? -1.4 : Math.abs(normalizeAngle(ang - playerYaw)) * 0.65;
      for (let r = 0; r < radii.length; r++) {
        const dist = radii[r];
        const wx = playerPos.x + sx * dist;
        const wz = playerPos.z + sz * dist;
        const wb = getWaterBodyAt(wx, wz);
        if (wb) {
          const score = dist + alignPenalty;
          if (!best || score < best.score) {
            best = { dist, score, waterBody: wb, x: wx, z: wz };
          }
          break;
        }
      }
    }
    if (!best) return null;
    return {
      waterBody: best.waterBody,
      waterX: best.x,
      waterZ: best.z,
      aimYaw: Math.atan2(best.x - playerPos.x, best.z - playerPos.z),
      label: WATER_BODY_LABELS[best.waterBody],
    };
  };

  const getActiveBaitForFishing = (): FishingBaitId => {
    const sel = saveState.fishing.selectedBait;
    if (sel === 'none') return 'none';
    if ((saveState.fishing.baitCounts[sel] ?? 0) > 0) return sel;
    saveState.fishing.selectedBait = 'none';
    return 'none';
  };

  const computeBiggerFishHint = (): {
    direction: ActiveFishingState['biggerFishDirection'];
    label: string;
    distance: number | null;
  } => {
    const hotspots = fishingVisuals.getHotspots();
    let bestHs: { x: number; z: number; dist: number } | null = null;
    for (let i = 0; i < hotspots.length; i++) {
      const hs = hotspots[i];
      const d = Math.hypot(hs.x - playerPos.x, hs.z - playerPos.z);
      if (d <= 44 && (!bestHs || d < bestHs.dist)) {
        bestHs = { x: hs.x, z: hs.z, dist: d };
      }
    }
    if (bestHs) {
      const targetYaw = Math.atan2(bestHs.x - playerPos.x, bestHs.z - playerPos.z);
      const diff = normalizeAngle(targetYaw - playerYaw);
      const rodMax = (FISHING_RODS[saveState.fishing.equippedRod] ?? FISHING_RODS.twig_rod).castMaxRange;
      const inRange = bestHs.dist <= rodMax + 2.8;
      if (Math.abs(diff) <= 0.24) {
        return {
          direction: 'ahead',
          label: inRange
            ? `Rippling hotspot straight ahead (${Math.round(bestHs.dist)}m)!`
            : `Big fish ripples straight ahead (${Math.round(bestHs.dist)}m)`,
          distance: Math.round(bestHs.dist),
        };
      }
      const dir: 'left' | 'right' = diff > 0 ? 'left' : 'right';
      return {
        direction: dir,
        label: `Bigger fish ripples to your ${dir} (${Math.round(bestHs.dist)}m)`,
        distance: Math.round(bestHs.dist),
      };
    }
    // Fallback: guide toward deeper open water along the current shoreline
    let deepest: { x: number; z: number; dist: number } | null = null;
    for (let i = 0; i < 12; i++) {
      const ang = playerYaw + ((i - 6) / 6) * 1.4;
      const wx = playerPos.x + Math.sin(ang) * 12;
      const wz = playerPos.z + Math.cos(ang) * 12;
      if (getWaterBodyAt(wx, wz)) {
        const d = Math.hypot(wx - playerPos.x, wz - playerPos.z);
        if (!deepest) deepest = { x: wx, z: wz, dist: d };
      }
    }
    if (deepest) {
      const diff = normalizeAngle(Math.atan2(deepest.x - playerPos.x, deepest.z - playerPos.z) - playerYaw);
      const dir = Math.abs(diff) <= 0.28 ? 'ahead' : diff > 0 ? 'left' : 'right';
      return {
        direction: dir,
        label: dir === 'ahead' ? 'Deep open water ahead — longer casts hook bigger fish!' : `Deeper water to your ${dir}`,
        distance: null,
      };
    }
    return { direction: 'none', label: 'Aim toward open water to cast', distance: null };
  };

  const resetFishingToReady = (msg = 'Hold to cast') => {
    fishingRuntime.phase = 'ready';
    fishingRuntime.actionHeld = false;
    fishingRuntime.canvasFishingHeld = false;
    fishingRuntime.charge = 0;
    fishingRuntime.castWhip = 0;
    fishingRuntime.phaseTimer = 0;
    fishingRuntime.submerge = 0;
    fishingRuntime.perfectHook = false;
    fishingRuntime.reelProgress = 0;
    fishingRuntime.reelTension = 0;
    fishingRuntime.greenZoneMin = 0.34;
    fishingRuntime.greenZoneMax = 0.68;
    fishingRuntime.greenZoneTargetCenter = 0.51;
    fishingRuntime.greenZoneWidth = 0.34;
    fishingRuntime.inGreenZone = false;
    fishingRuntime.overTensionTimer = 0;
    fishingRuntime.fishThrashing = false;
    fishingRuntime.thrashWakeCooldown = 0;
    fishingRuntime.hookedPreviewCatch = null;
    fishingRuntime.pendingCatch = null;
    fishingRuntime.statusMessage = msg;
    fishingVisuals.clearCaughtShowcase();
    fishingVisuals.setBobberState({
      visible: false,
      x: 0,
      y: RIVER_WATER_Y,
      z: 0,
      lineStart: _rodTipPos,
      submerge: 0,
      tension: 0,
      showBiteAlert: false,
      showFishShadow: false,
      fishShadowAngle: 0,
      fishThrashing: false,
      time: 0,
    });
  };

  let preFishingCameraPitch: number | null = null;

  const exitFishingMode = () => {
    if (!fishingRuntime.active) return;
    fishingRuntime.active = false;
    if (preFishingCameraPitch !== null) {
      cameraPitch = preFishingCameraPitch;
      preFishingCameraPitch = null;
    }
    resetFishingToReady();
    fishingVisuals.clearCaughtShowcase();
    fishingVisuals.setRodVisible(false);
    fishingVisuals.setAimPreview(false, _rodTipPos, 0, 0, false, false, 0);
    pushHudSnapshot(false);
  };

  const claimFreeTwigRod = (fromStand = false): boolean => {
    if (saveState.fishing.hasRod) return false;
    saveState.fishing.hasRod = true;
    if (!saveState.fishing.unlockedRods.includes('twig_rod')) {
      saveState.fishing.unlockedRods.push('twig_rod');
    }
    saveState.fishing.equippedRod = 'twig_rod';
    // Also tuck 3 starter Clover Crumb baits into the tackle bag so players can try bait right away!
    saveState.fishing.baitCounts.clover_crumb = Math.max(3, saveState.fishing.baitCounts.clover_crumb ?? 0);
    fishingVisuals.setRodStyle('twig_rod');
    fishingVisuals.syncFreeRodStands(true);
    bunnyAudio.playUnlock();
    collectibles.spawnEffectBurst(playerPos.x, playerPos.y + 0.9, playerPos.z, 'golden_carrot', 14);
    emitToast({
      kind: 'fish',
      title: 'Got the Free Twig Rod! (+3 Clover Crumb Bait)',
      subtitle: fromStand
        ? 'Quest started: Catch your first fish! Press G or tap Fish near any shore.'
        : 'Toad gifted your Twig Rod! Head to any river, pond, or Sunbeam Lake to cast!',
    });
    persistProgress(true);
    pushHudSnapshot(false);
    return true;
  };

  const getFishingShoulderOffset = () =>
    camera.aspect < 0.85 ? 0.22 : camera.aspect < 1.15 ? 0.40 : 0.58;

  const enterFishingMode = (): boolean => {
    if (paused) return false;
    bunnyAudio.unlock();
    if (fishingRuntime.active) return true;
    const shore = findNearbyFishingShore();
    if (!shore) {
      emitToast({
        kind: 'info',
        title: 'Walk Closer to Water!',
        subtitle: 'You can fish from any bank, dock, or boulder along rivers, ponds & Sunbeam Lake.',
      });
      return false;
    }
    if (!saveState.fishing.hasRod) {
      // If standing near a free rod stand, automatically pick it up and start fishing!
      const nearStand = FREE_ROD_STANDS.find(
        (st) => Math.hypot(playerPos.x - st.x, playerPos.z - st.z) <= 6.5,
      );
      if (nearStand) {
        claimFreeTwigRod(true);
      } else {
        emitToast({
          kind: 'fish',
          title: 'Grab Your Free Twig Rod First!',
          subtitle: "Pick one up free at Toad's Tackle Shop or any glowing dock Rod Stand!",
        });
        return false;
      }
    }
    if (document.pointerLockElement === renderer.domElement) {
      document.exitPointerLock();
    }
    keys.clear();
    virtualMoveX = 0;
    virtualMoveY = 0;
    virtualSprint = false;
    fishingRuntime.active = true;
    fishingRuntime.waterBody = shore.waterBody;
    resetFishingToReady(`Aiming at ${shore.label} — hold Cast to throw!`);
    playerYaw = shore.aimYaw;
    // Aspect-aware over-the-shoulder angle keeps the bunny on the left foreground and
    // leaves the line, bobber, ripples, and splashes completely unobstructed on every screen!
    const shoulderOffset = getFishingShoulderOffset();
    targetCameraYaw = normalizeAngle(shore.aimYaw + Math.PI + shoulderOffset);
    preFishingCameraPitch = cameraPitch;
    cameraPitch = Math.max(cameraPitch, camera.aspect < 0.85 ? 0.50 : 0.44);
    manualLookCooldown = 0.25;
    fishingVisuals.setRodStyle(saveState.fishing.equippedRod);
    fishingVisuals.setRodVisible(true);
    bunnyAudio.playInteract();
    pushHudSnapshot(false);
    return true;
  };

  const setFishingActionPressed = (pressed: boolean) => {
    if (!fishingRuntime.active || paused) return;
    bunnyAudio.unlock();
    const wasHeld = fishingRuntime.actionHeld;
    fishingRuntime.actionHeld = pressed;

    if (pressed && !wasHeld) {
      if (fishingRuntime.phase === 'ready') {
        fishingRuntime.phase = 'charging';
        fishingRuntime.charge = 0.14;
        fishingRuntime.phaseTimer = 0;
        fishingRuntime.statusMessage = 'Release to cast';
        pushHudSnapshot(false);
      } else if (fishingRuntime.phase === 'waiting') {
        // Pulled line back early
        fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, false);
        bunnyAudio.playFishSplash(false);
        resetFishingToReady('Reeled back — wait for the splash');
        pushHudSnapshot(false);
      } else if (fishingRuntime.phase === 'bite') {
        // Hooked the fish!
        const perfectCutoff = isTouchPlayer ? 0.96 : 0.76;
        const isPerfect = fishingRuntime.phaseTimer <= perfectCutoff;
        fishingRuntime.perfectHook = isPerfect;
        const baitId = getActiveBaitForFishing();
        const rolled = rollFishCatch({
          waterBody: fishingRuntime.waterBody,
          inHotspot: fishingRuntime.inHotspot,
          rodId: saveState.fishing.equippedRod,
          baitId,
          perfectHook: isPerfect,
          existingRecords: saveState.fishing.records,
        });
        const spec = FISH_BY_ID[rolled.speciesId];
        const fight = spec?.fightStrength ?? 0.45;
        const shape = spec?.visual.shape ?? 'trout';
        const fightStyle: 'gentle' | 'darter' | 'heavy' =
          fight <= 0.36 || shape === 'duck' || shape === 'boot' || shape === 'bottle'
            ? 'gentle'
            : fight >= 0.66 || shape === 'carp' || shape === 'catfish' || shape === 'sturgeon'
              ? 'heavy'
              : 'darter';

        const rod = FISHING_RODS[saveState.fishing.equippedRod] ?? FISHING_RODS.twig_rod;
        const baseWidth = fightStyle === 'gentle' ? 0.36 : fightStyle === 'darter' ? 0.31 : 0.27;
        const zoneWidth = Math.min(0.44, baseWidth + (rod.tensionEase - 1) * 0.14);
        const startCenter = 0.5;

        fishingRuntime.hookedPreviewCatch = rolled;
        fishingRuntime.hookedFightStrength = fight;
        fishingRuntime.fishFightStyle = fightStyle;
        fishingRuntime.phase = 'reeling';
        fishingRuntime.phaseTimer = 0;
        fishingRuntime.reelProgress = isPerfect ? 0.14 : 0.05;
        fishingRuntime.reelTension = startCenter - 0.02; // Starts cleanly in the green sweet spot!
        fishingRuntime.reelTensionVel = 0.08;
        fishingRuntime.greenZoneWidth = zoneWidth;
        fishingRuntime.greenZoneTargetCenter = startCenter;
        fishingRuntime.greenZoneMin = startCenter - zoneWidth * 0.5;
        fishingRuntime.greenZoneMax = startCenter + zoneWidth * 0.5;
        fishingRuntime.inGreenZone = true;
        fishingRuntime.overTensionTimer = 0;
        fishingRuntime.fishThrashing = false;
        fishingRuntime.thrashTimer = fightStyle === 'darter' ? 0.75 : fightStyle === 'heavy' ? 0.95 : 1.2;
        fishingRuntime.thrashWakeCooldown = 0;
        fishingRuntime.reelTickCooldown = 0;
        fishingRuntime.statusMessage = isPerfect
          ? 'Perfect hook! Keep it in the green'
          : 'Hold & release to keep it in the green';
        fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, true);
        if (isPerfect) {
          bunnyAudio.playFishPerfectHook();
        } else {
          bunnyAudio.playFishBite();
        }
        pushHudSnapshot(false);
      }
    } else if (!pressed && wasHeld) {
      if (fishingRuntime.phase === 'charging') {
        const rod = FISHING_RODS[saveState.fishing.equippedRod] ?? FISHING_RODS.twig_rod;
        const castDist = 4.2 + (rod.castMaxRange - 4.2) * Math.min(1, Math.max(0.08, fishingRuntime.charge));
        fishingVisuals.getRodTipWorld(_rodTipPos);
        fishingRuntime.castStartX = _rodTipPos.x;
        fishingRuntime.castStartY = _rodTipPos.y;
        fishingRuntime.castStartZ = _rodTipPos.z;
        fishingRuntime.castTargetX = playerPos.x + Math.sin(playerYaw) * castDist;
        fishingRuntime.castTargetZ = playerPos.z + Math.cos(playerYaw) * castDist;
        fishingRuntime.castDuration = 0.34 + fishingRuntime.charge * 0.2;
        fishingRuntime.castWhip = 1.0;
        fishingRuntime.phase = 'casting';
        fishingRuntime.phaseTimer = 0;
        fishingRuntime.statusMessage = 'Casting…';
        if (!saveState.fishing.tutorialSeen) {
          saveState.fishing.tutorialSeen = true;
          persistProgress(false);
        }
        bunnyAudio.playFishCast();
        pushHudSnapshot(false);
      }
    }
  };

  const checkFishingGoals = () => {
    for (const goal of FISHING_GOALS) {
      if (saveState.fishing.completedGoals.includes(goal.id)) continue;
      if (goal.getProgress(saveState.fishing) >= goal.targetCount) {
        saveState.fishing.completedGoals.push(goal.id);
        markMilestone('quest_complete');
        saveState.carrots += goal.carrotReward;
        if (goal.goldenCarrots) saveState.goldenCarrots += goal.goldenCarrots;
        awardScore(goal.scoreReward);
        awardXp(goal.xpReward, true);
        bunnyAudio.playQuestComplete();
        emitToast({
          kind: 'fish',
          title: `Fishing Goal Complete: ${goal.title}!`,
          subtitle: `+${goal.xpReward} XP · +${goal.carrotReward} Carrots${goal.goldenCarrots ? ` · +${goal.goldenCarrots} Golden` : ''}`,
        });
        grantRandomDecorFind(`Fishing Goal: ${goal.title}`, 1, 'fishing');
      }
    }
  };

  const resolveFishingCatch = (action: 'keep' | 'release') => {
    const caught = fishingRuntime.pendingCatch;
    if (!caught) return;
    const prev = saveState.fishing.records[caught.speciesId];
    if (!prev || caught.isNewSpecies) {
      markMilestone('new_fish');
    }
    saveState.fishing.records[caught.speciesId] = {
      count: (prev?.count ?? 0) + 1,
      bestSizeCm: Math.max(prev?.bestSizeCm ?? 0, caught.sizeCm),
      firstCaughtAt: prev?.firstCaughtAt ?? Date.now(),
    };
    saveState.fishing.totalCaught += 1;
    if (caught.inHotspot) {
      saveState.fishing.hotspotCatches += 1;
    }
    if (action === 'release') {
      saveState.fishing.totalReleased += 1;
      const bonusXp = Math.round(caught.xpEarned * 1.25);
      awardXp(bonusXp, true);
      awardScore(bonusXp * 2);
      bunnyAudio.playFishSplash(false);
      fishingVisuals.triggerSplash(
        playerPos.x + Math.sin(playerYaw) * 4.5,
        playerPos.z + Math.cos(playerYaw) * 4.5,
        false,
      );
      emitToast({
        kind: 'fish',
        title: `Released ${caught.name} safely!`,
        subtitle: `+${bonusXp} XP (+25% Catch & Release Bonus!)`,
      });
    } else {
      saveState.carrots += caught.carrotsEarned;
      if (caught.goldenCarrotsEarned > 0) saveState.goldenCarrots += caught.goldenCarrotsEarned;
      if (caught.cloversEarned > 0) saveState.clovers += caught.cloversEarned;
      awardXp(caught.xpEarned, true);
      awardScore(caught.xpEarned * 2 + caught.carrotsEarned * 3);
      bunnyAudio.playCarrotCollect();
      emitToast({
        kind: 'fish',
        title: `Kept ${caught.name} (${caught.sizeCm} cm)!`,
        subtitle: `+${caught.xpEarned} XP · +${caught.carrotsEarned} Carrots${caught.goldenCarrotsEarned ? ` · +${caught.goldenCarrotsEarned} Golden` : ''}`,
      });
    }

    const isSpecialCatch =
      !prev || caught.isNewSpecies || caught.goldenCarrotsEarned > 0 || caught.inHotspot;
    grantRandomDecorFind(`Fishing (${caught.name})`, isSpecialCatch ? 0.7 : 0.28, 'fishing');

    checkFishingGoals();
    recordCompletedActivity('fishing', 'go_fishing');
    persistProgress(true);
    resetFishingToReady('Cast again or press Esc to hop along!');
    pushHudSnapshot(false);
  };

  const getActiveFishingSnapshot = (): ActiveFishingState | null => {
    if (!fishingRuntime.active) return null;
    const rod = FISHING_RODS[saveState.fishing.equippedRod] ?? FISHING_RODS.twig_rod;
    const baitId = getActiveBaitForFishing();
    const bigger = computeBiggerFishHint();
    return {
      phase: fishingRuntime.phase,
      waterBody: fishingRuntime.waterBody,
      waterLabel: WATER_BODY_LABELS[fishingRuntime.waterBody],
      charge: fishingRuntime.charge,
      aimInWater: fishingRuntime.aimInWater,
      aimInHotspot: fishingRuntime.aimInHotspot,
      aimDistance: fishingRuntime.aimDistance,
      maxCastRange: rod.castMaxRange,
      inHotspot: fishingRuntime.inHotspot,
      nibblePulse: fishingRuntime.nibblePulse,
      biteTimeLeft:
        fishingRuntime.phase === 'bite'
          ? Math.max(0, fishingRuntime.biteWindow - fishingRuntime.phaseTimer)
          : 0,
      biteWindow: fishingRuntime.biteWindow,
      perfectHook: fishingRuntime.perfectHook,
      reelProgress: fishingRuntime.reelProgress,
      reelTension: fishingRuntime.reelTension,
      greenZoneMin: fishingRuntime.greenZoneMin,
      greenZoneMax: fishingRuntime.greenZoneMax,
      inGreenZone: fishingRuntime.inGreenZone,
      fishThrashing: fishingRuntime.fishThrashing,
      isReelingHeld: fishingRuntime.actionHeld,
      fishFightStyle: fishingRuntime.fishFightStyle,
      statusMessage: fishingRuntime.statusMessage,
      biggerFishDirection: bigger.direction,
      biggerFishLabel: bigger.label,
      biggerFishDistance: bigger.distance,
      equippedRod: saveState.fishing.equippedRod,
      selectedBait: baitId,
      baitRemaining: baitId === 'none' ? 0 : saveState.fishing.baitCounts[baitId] ?? 0,
      pendingCatch: fishingRuntime.pendingCatch,
    };
  };

  let wishingWellCooldown = 0;

  const worldEvents = createWorldEventsSystem(materials, {
    onFoundHider: (babyName, foundCount, total, completedAll) => {
      bunnyAudio.playRescueChime();
      collectibles.spawnEffectBurst(playerPos.x, playerPos.y + 0.6, playerPos.z, 'golden_carrot', 14);
      if (completedAll) {
        saveState.hideAndSeekWins += 1;
        saveState.goldenCarrots += 2;
        saveState.carrots += 12;
        if (saveState.builtProjects.includes('butterfly_garden')) {
          saveState.clovers += 1;
        }
        awardScore(300);
        awardXp(120, true);
        if (saveState.trackedGoalId === 'active_hide_seek') {
          saveState.trackedGoalId = null;
        }
        recordCompletedActivity('hide_seek', 'auto_hide_seek');
        emitToast({
          kind: 'rescue',
          title: `Hide & Seek Champion! Found ${babyName}!`,
          subtitle: '+120 XP · +2 Golden Carrots · +12 Carrots!',
        });
        persistProgress(true);
      } else {
        awardScore(45);
        awardXp(25, true);
        emitToast({
          kind: 'rescue',
          title: `Found ${babyName}! (${foundCount}/${total})`,
          subtitle: 'Giggle! Follow the next clue to find the rest!',
        });
      }
      pushHudSnapshot(false);
    },
    onHideAndSeekTimeout: (foundCount, total) => {
      if (saveState.trackedGoalId === 'active_hide_seek') {
        saveState.trackedGoalId = null;
      }
      emitToast({
        kind: 'info',
        title: `Hide & Seek Round Over (${foundCount}/${total})`,
        subtitle: 'The babies hopped back to Cloverfield Village—play again anytime!',
      });
      pushHudSnapshot(false);
    },
    onEventStarted: (evt) => {
      bunnyAudio.playBell();
      emitToast({
        kind: 'discovery',
        title: `Valley Event: ${evt.title}`,
        subtitle: evt.subtitle,
      });
      pushHudSnapshot(false);
    },
    onEventItemCollected: (kind, progress, target, completedAll, worldPos) => {
      if (kind === 'golden_shower') {
        saveState.goldenCarrots += 1;
        saveState.carrots += 3;
        awardScore(60);
        awardXp(25, true);
        bunnyAudio.playGoldenCollect();
        collectibles.spawnEffectBurst(worldPos.x, worldPos.y, worldPos.z, 'golden_carrot', 12);
        if (!completedAll) {
          emitToast({
            kind: 'golden',
            title: `Shower Golden Carrot! (${progress}/${target})`,
            subtitle: '+1 Golden Carrot · +25 XP',
          });
        }
      } else {
        saveState.carrots += 2;
        saveState.berries += 1;
        awardScore(35);
        awardXp(15, true);
        bunnyAudio.playPickup('clover');
        collectibles.spawnEffectBurst(worldPos.x, worldPos.y, worldPos.z, 'clover', 10);
        if (!completedAll) {
          emitToast({
            kind: 'clover',
            title: `Caught Firefly! (${progress}/${target})`,
            subtitle: '+2 Carrots · +1 Berry · +15 XP',
          });
        }
      }
      persistProgress(completedAll);
      pushHudSnapshot(false);
    },
    onEventEnded: (evt, completed) => {
      if (saveState.trackedGoalId === 'active_world_event') {
        saveState.trackedGoalId = null;
      }
      if (completed) {
        saveState.eventsCompleted += 1;
        if (saveState.builtProjects.includes('butterfly_garden')) {
          saveState.berries += 1;
        }
        awardScore(250);
        awardXp(100, true);
        bunnyAudio.playRescueChime();
        emitToast({
          kind: 'quest',
          title: `${evt.title} Complete!`,
          subtitle: 'Valley Event Bonus: +100 XP · +250 pts!',
        });
        persistProgress(true);
      }
      pushHudSnapshot(false);
    },
  });
  scene.add(worldEvents.group);

  // ---------------------------------------------------------------------------
  // 5. Player Physics, Quest Helpers, Trials & Control State
  // ---------------------------------------------------------------------------
  const findInteriorAt = (x: number, z: number): HouseDoorDef | null => {
    if (burrowMansion.containsWorldPos(x, z)) {
      return HOUSE_DOORS.find((d) => d.id === BURROW_MANSION_ID) ?? null;
    }
    return (
      HOUSE_DOORS.find((d) => {
        if (d.interiorHalfWidth !== undefined || d.interiorHalfDepth !== undefined) {
          const hw = (d.interiorHalfWidth ?? 12) + 4;
          const hd = (d.interiorHalfDepth ?? 12) + 4;
          return Math.abs(x - d.interiorCenterX) < hw && Math.abs(z - d.interiorCenterZ) < hd;
        }
        return Math.hypot(x - d.interiorCenterX, z - d.interiorCenterZ) < 12;
      }) ?? null
    );
  };

  let currentInterior: HouseDoorDef | null = findInteriorAt(
    saveState.playerPos.x,
    saveState.playerPos.z,
  );
  let activeBurrowRoom: BurrowRoomId =
    currentInterior?.id === BURROW_MANSION_ID
      ? burrowMansion.getRoomIdAt(saveState.playerPos.x, saveState.playerPos.z)
      : 'grand_hall';

  const getInteriorBgFor = (id: string) =>
    id === BURROW_MANSION_ID ? burrowMansionBgColor : indoorBgColor;
  const getInteriorFogFor = (id: string) =>
    isGrandLodgeInteriorId(id)
      ? grandLodgeFog
      : id === BURROW_MANSION_ID
        ? burrowMansionFog
        : indoorFog;

  // Smooth turning outdoors: preloads what is behind the camera and skips far specks.
  // Lost bunnies, costume bubbles, pickups, events and farm game markers are never hidden.
  const outdoorScenery = [
    worldEnv.group,
    seasonalDecor.group,
    coursesAndCorn.group,
    villageProjects.outdoorGroup,
    themedCars.group,
    burrowGarden.group,
    npcs.group,
    riverWorld.group,
    boatsSystem.group,
  ];
  const outdoorPerf = createOutdoorPerf(outdoorScenery, [
    ...outdoorScenery,
    babyBunnies.group,
    costumeBubbles.group,
    farmMiniGames.group,
  ]);

  skipUpdatesWhileHidden([
    ...outdoorScenery,
    babyBunnies.group,
    costumeBubbles.group,
    farmMiniGames.group,
    ...interiors.group.children,
    grandLodge.interiorGroup,
    burrowMansion.group,
    villageProjects.burrowInteriorGroup,
    lodgeHunt.group,
    lodgeRoomsExtra.group,
  ]);

  const setWorldVisibility = (interiorId: string | null) => {
    const isOutdoors = interiorId === null;
    if (!isOutdoors) outdoorPerf.leaveOutdoors();
    worldEnv.group.visible = isOutdoors;
    seasonalDecor.group.visible = isOutdoors;
    collectibles.setActiveInterior(interiorId);
    farmMiniGames.group.visible = isOutdoors;
    coursesAndCorn.group.visible = isOutdoors;
    villageProjects.outdoorGroup.visible = isOutdoors;
    villageProjects.burrowInteriorGroup.visible =
      interiorId === BURROW_MANSION_ID &&
      activeBurrowRoom === 'grand_hall' &&
      saveState.builtProjects.includes('burrow_makeover');
    themedCars.group.visible = isOutdoors;
    burrowGarden.group.visible = isOutdoors;
    npcs.group.visible = isOutdoors;
    babyBunnies.group.visible = isOutdoors;
    costumeBubbles.group.visible = isOutdoors;
    reactiveWorld.group.visible = isOutdoors;
    worldEvents.group.visible = isOutdoors;
    riverWorld.group.visible = isOutdoors;
    boatsSystem.group.visible = isOutdoors;
    fishingVisuals.group.visible = isOutdoors;
    interiors.setActiveInterior(interiorId);
    const inGrandLodge = isGrandLodgeInteriorId(interiorId);
    if (inGrandLodge && interiorId) {
      grandLodge.ensureInteriorBuilt(renderer, scene, camera, interiorId);
      grandLodge.syncLodgeSaveVisuals(saveState.lodge);
      lodgeHunt.syncFromSave(saveState.lodge);
      lodgeRoomsExtra.syncFromSave(saveState.lodge);
    }
    grandLodge.setInteriorVisible(inGrandLodge, inGrandLodge ? interiorId : null);
    lodgeHunt.setActiveRoom(inGrandLodge ? interiorId : null);
    lodgeRoomsExtra.setActiveRoom(inGrandLodge ? interiorId : null);
    if (interiorId === BURROW_MANSION_ID) {
      burrowMansion.syncDugRooms(saveState.burrow.dugRooms);
      burrowMansion.showRoom(activeBurrowRoom);
      interiors.setRoomLightOverride(burrowMansion.getRoomLightConfig(activeBurrowRoom));
      syncBurrowDecorForRoom(activeBurrowRoom);
    } else {
      burrowMansion.hideAll();
      syncBurrowDecorForRoom(null);
    }
  };

  // Dynamic solid colliders & walkable decks for built Village Projects
  let builtProjectColliders: StaticCollider[] = getBuiltProjectColliders(saveState.builtProjects);
  const refreshBuiltProjectColliders = () => {
    builtProjectColliders = getBuiltProjectColliders(saveState.builtProjects);
  };

  // Drivable Red Farm Tractor & Rideable Farm Horses runtime state
  const tractorState = {
    x: FARM_TRACTOR_POS.x,
    y: getTerrainHeight(FARM_TRACTOR_POS.x, FARM_TRACTOR_POS.z),
    z: FARM_TRACTOR_POS.z,
    yaw: -0.55,
    speed: 0,
    steer: 0,
    honkTimer: 0,
  };
  let mountRippleCooldown = 0;
  const horseStates = new Map<
    string,
    {
      id: string;
      name: string;
      x: number;
      y: number;
      z: number;
      yaw: number;
      speed: number;
      velY: number;
      grounded: boolean;
    }
  >();
  for (const fa of FARM_ANIMALS) {
    if (fa.kind === 'horse') {
      horseStates.set(fa.id, {
        id: fa.id,
        name: fa.name,
        x: fa.x,
        y: getTerrainHeight(fa.x, fa.z),
        z: fa.z,
        yaw: fa.rotY,
        speed: 0,
        velY: 0,
        grounded: true,
      });
    }
  }
  let activeMount:
    | { kind: 'tractor' }
    | { kind: 'horse'; horseId: string; name: string }
    | { kind: 'car'; carId: ThemedCarId; name: string }
    | null = null;

  // Periodic Treasure Chest Restocking (every 12 minutes, stored in localStorage to avoid Firestore overhead)
  const CHEST_RESTOCK_STORAGE_KEY = 'bunnyburrow_chest_restock_v1';
  const CHEST_RESTOCK_MS = 12 * 60 * 1000;
  let chestRestockCheckTimer = 6;

  const readChestRestockMap = (): Record<string, number> => {
    try {
      const raw = window.localStorage.getItem(CHEST_RESTOCK_STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as unknown;
      return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
    } catch {
      return {};
    }
  };
  const writeChestRestockMap = (map: Record<string, number>) => {
    try {
      window.localStorage.setItem(CHEST_RESTOCK_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore storage quota issues
    }
  };
  const recordChestOpenedAt = (chestId: string) => {
    const map = readChestRestockMap();
    map[`${saveState.slotId}:${chestId}`] = Date.now();
    writeChestRestockMap(map);
  };
  const seedOpenedChestTimestamps = () => {
    if (saveState.openedLandChests.length === 0) return;
    const map = readChestRestockMap();
    let changed = false;
    const now = Date.now();
    for (const id of saveState.openedLandChests) {
      const key = `${saveState.slotId}:${id}`;
      if (!map[key]) {
        map[key] = now;
        changed = true;
      }
    }
    if (changed) writeChestRestockMap(map);
  };
  seedOpenedChestTimestamps();

  const getGroundY = (x: number, z: number, actorY?: number) => {
    if (currentInterior) {
      if (isGrandLodgeInteriorId(currentInterior.id)) {
        return grandLodge.getInteriorFloorHeight(x, z, actorY, currentInterior.id);
      }
      if (currentInterior.id === BURROW_MANSION_ID) {
        return burrowMansion.getFloorHeight(activeBurrowRoom, x, z, actorY);
      }
      return currentInterior.floorHeight ?? 0;
    }
    let base = getWalkableHeight(x, z, actorY);
    const lodgeStep = grandLodge.getExteriorWalkableHeight(x, z, actorY);
    if (lodgeStep !== null && lodgeStep > base) base = lodgeStep;
    const projDeck = getBuiltProjectDeckHeight(x, z, saveState.builtProjects);
    return projDeck !== null ? Math.max(base, projDeck) : base;
  };

  const getSurfaceAt = (x: number, y: number, z: number): 'grass' | 'wood' | 'water' | 'leaves' => {
    if (currentInterior) return 'wood';
    // Bridges
    if (
      (Math.abs(z - BRIDGE_Z) < 2.25 && Math.abs(x - BRIDGE_X) < 5.7) ||
      (Math.abs(z - NORTH_BRIDGE_Z) < 2.25 && Math.abs(x - NORTH_BRIDGE_X) < 5.7)
    ) {
      return 'wood';
    }
    // Cottage porches & wooden mats
    for (const door of HOUSE_DOORS) {
      if (door.parentInteriorId) continue;
      if (Math.hypot(x - door.outsideX, z - door.outsideZ) < 1.95 && y < getTerrainHeight(x, z) + 1.2) {
        return 'wood';
      }
    }
    // Stream or pond water
    const inStream = getStreamDepth(x, z) > 0.22 && y <= getTerrainHeight(x, z) + 0.3;
    const inPond = getPondOffset(x, z) < -0.32 && y <= getPondWaterY() + 0.22;
    if (inStream || inPond) return 'water';
    return 'grass';
  };

  let waterRippleCooldown = 0;
  let speedBuffTimer = 0;
  let crystalArchCooldown = 0;
  const activityCooldowns = new Map<string, number>();
  const sessionActivityUses = new Map<string, number>();
  let stargazeIdx = 0;
  const STARGAZE_LINES = [
    'Spotted the Great Golden Carrot constellation twinkling overhead!',
    'A bright shooting star streaked right across Starlight Ridge!',
    'Barnaby’s lens reveals the Seven Hopping Bunnies star cluster!',
    'A silver crescent moon glows softly above Blossom Orchard!',
    'You charted a shimmering trail of stardust toward Whispering Woods!',
  ];

  if (currentInterior) {
    scene.background = getInteriorBgFor(currentInterior.id);
    scene.fog = getInteriorFogFor(currentInterior.id);
  }

  const playerPos = new THREE.Vector3(
    saveState.playerPos.x,
    getGroundY(saveState.playerPos.x, saveState.playerPos.z, saveState.playerPos.y),
    saveState.playerPos.z,
  );
  let playerYaw = saveState.playerYaw;
  let targetCameraYaw = saveState.cameraYaw;
  let cameraYaw = saveState.cameraYaw;
  let chaseStrength = 0;
  let autoCamVel = 0;
  let backWalkTimer = 0;
  // LOCKED: do not change unless Carolyn asks for this by name.
  let cameraPitch = currentInterior ? 0.32 : 0.12;
  let cameraDistance = 7.4;
  let currentSpringDist = 7.4;
  let bridgeCamBlend = 0;
  let hollowLogCamBlend = 0;
  let edgeSlideTimer = 0;
  let swimRampCooldown = 0;

  // Solid building/mound/rock cylinders + rotated OBB boxes for camera sightline spring-arm / slide-around
  interface CameraBoxOccluder {
    cx: number;
    cz: number;
    cosR: number;
    sinR: number;
    halfW: number;
    halfD: number;
    minY: number;
    maxY: number;
  }
  const cameraOccluders: Array<{ x: number; z: number; radius: number; topY: number }> = [];
  const cameraBoxOccluders: CameraBoxOccluder[] = [];

  for (const b of BUILDINGS) {
    const s = b.scale ?? 1;
    const baseY = getTerrainHeight(b.x, b.z);
    const cosR = Math.cos(b.rotation);
    const sinR = Math.sin(b.rotation);
    if (b.kind === 'burrow') {
      // Properly rotated burrow mound + porch hood & porch roof (previously unrotated b.z + 0.6!)
      cameraOccluders.push({ x: b.x, z: b.z, radius: 4.86 * s, topY: baseY + 4.18 * s });
      const porchLocalZ = 3.72;
      cameraBoxOccluders.push({
        cx: b.x + porchLocalZ * sinR * s,
        cz: b.z + porchLocalZ * cosR * s,
        cosR,
        sinR,
        halfW: 1.92 * s,
        halfD: 1.02 * s,
        minY: baseY - 1.0,
        maxY: baseY + 3.1 * s,
      });
    } else if (b.kind === 'cottage') {
      cameraBoxOccluders.push({
        cx: b.x,
        cz: b.z,
        cosR,
        sinR,
        halfW: 2.88 * s,
        halfD: 2.4 * s,
        minY: baseY - 1.0,
        maxY: baseY + 5.7 * s,
      });
    } else if (b.kind === 'windmill') {
      cameraOccluders.push({ x: b.x, z: b.z, radius: 2.95 * s, topY: baseY + 7.8 * s });
    } else if (b.kind === 'stall') {
      cameraOccluders.push({ x: b.x, z: b.z, radius: 2.0 * s, topY: baseY + 3.0 * s });
    } else if (b.kind === 'well') {
      cameraOccluders.push({ x: b.x, z: b.z, radius: 1.6 * s, topY: baseY + 2.9 * s });
    } else if (
      b.kind === 'hop_run_booth' ||
      b.kind === 'hare_vester_booth' ||
      b.kind === 'root_loot_arch' ||
      b.kind === 'burrow_bedtime_table'
    ) {
      cameraOccluders.push({ x: b.x, z: b.z, radius: 2.25 * s, topY: baseY + 3.6 * s });
    }
  }
  // Grand Hare Lodge real exterior walls, verandahs, portico roof, columns & twin towers
  for (const occ of grandLodge.getExteriorCameraOccluders()) {
    cameraBoxOccluders.push(occ);
  }
  // Buttercup Red Barn & rotated Silo
  {
    const barnY = getTerrainHeight(MEADOW_BARN_POS.x, MEADOW_BARN_POS.z);
    const cosB = Math.cos(-0.55);
    const sinB = Math.sin(-0.55);
    cameraBoxOccluders.push({
      cx: MEADOW_BARN_POS.x,
      cz: MEADOW_BARN_POS.z,
      cosR: cosB,
      sinR: sinB,
      halfW: 3.78,
      halfD: 3.08,
      minY: barnY - 1.5,
      maxY: barnY + 6.95,
    });
    cameraOccluders.push({
      x: MEADOW_BARN_POS.x + (5.1 * cosB - 1.6 * sinB),
      z: MEADOW_BARN_POS.z + (-5.1 * sinB - 1.6 * cosB),
      radius: 2.25,
      topY: barnY + 9.0,
    });
  }
  // All 3 Pinecrest Mountain Town lakeside cabins + awnings
  for (const cab of PINECREST_CABINS) {
    const cy = getTerrainHeight(cab.x, cab.z);
    const cosC = Math.cos(cab.rotation);
    const sinC = Math.sin(cab.rotation);
    cameraBoxOccluders.push({
      cx: cab.x,
      cz: cab.z,
      cosR: cosC,
      sinR: sinC,
      halfW: 2.86 * cab.scale,
      halfD: 2.45 * cab.scale,
      minY: cy - 1.0,
      maxY: cy + 6.0 * cab.scale,
    });
  }
  // Mechanic Shop, Toad's Tackle Shop & Farm Bunny Hut
  {
    const my = getTerrainHeight(MECHANIC_SHOP_POS.x, MECHANIC_SHOP_POS.z);
    const cosM = Math.cos(MECHANIC_SHOP_ROT);
    const sinM = Math.sin(MECHANIC_SHOP_ROT);
    cameraBoxOccluders.push({
      cx: MECHANIC_SHOP_POS.x - 0.2 * sinM,
      cz: MECHANIC_SHOP_POS.z - 0.2 * cosM,
      cosR: cosM,
      sinR: sinM,
      halfW: 3.45,
      halfD: 2.85,
      minY: my - 1.0,
      maxY: my + 5.1,
    });
    const ty = getTerrainHeight(TOAD_TACKLE_POS.x, TOAD_TACKLE_POS.z);
    const cosT = Math.cos(-Math.PI * 0.68);
    const sinT = Math.sin(-Math.PI * 0.68);
    cameraBoxOccluders.push({
      cx: TOAD_TACKLE_POS.x - 0.35 * sinT,
      cz: TOAD_TACKLE_POS.z - 0.35 * cosT,
      cosR: cosT,
      sinR: sinT,
      halfW: 2.5,
      halfD: 1.98,
      minY: ty - 1.0,
      maxY: ty + 5.2,
    });
    cameraOccluders.push({
      x: FARM_BUNNY_HUT_POS.x,
      z: FARM_BUNNY_HUT_POS.z,
      radius: 3.55,
      topY: getTerrainHeight(FARM_BUNNY_HUT_POS.x, FARM_BUNNY_HUT_POS.z) + 6.6,
    });
  }
  for (const r of WORLD_LAYOUT.rocks) {
    if (r.scale > 0.9) {
      cameraOccluders.push({
        x: r.x,
        z: r.z,
        radius: 0.95 * r.scale,
        topY: getTerrainHeight(r.x, r.z) + 1.65 * r.scale,
      });
    }
  }

  let verticalVel = 0;
  let isGrounded = true;
  let coyoteTimer = 0;
  let jumpBufferTimer = 0;
  let lodgeRailVaultTimer = 0;
  let lodgeRailVaultVelX = 0;
  let lodgeRailVaultVelZ = 0;
  let squeakTimer = 0;
  let hopSoundCooldown = 0;
  let manualLookCooldown = 0;
  let doorCooldown = 0.6;
  let doorDwellTimer = 0;
  let disarmedDoorId: string | null = null;
  let animatingDoorId: string | null = null;
  let doorHoldFrames = 0;
  let pendingDoorAction:
    | { type: 'enter'; door: HouseDoorDef }
    | { type: 'exit' }
    | { type: 'burrow_room'; targetRoomId: BurrowRoomId; returningFrom?: BurrowRoomId }
    | null = null;
  let doorFadeTimer = 0;
  let petalCooldown = 0;
  let wasInWater = false;
  let paused = false;
  let suspended = false;
  let disposed = false;
  let loopRunning = false;
  let simElapsed = 0;
  let orientationResizeRaf = 0;
  let resizedWhileSuspended = false;

  let activeTrialRuntime: {
    course: TrialCourseDef;
    timeLeft: number;
    elapsed: number;
    collectedMask: number;
    ringsCollected: number;
  } | null = null;

  // Bramble River boating, swimming, race & pie ferry runtime state
  let isSwimming = false;
  let virtualBoost = false;
  let bigAirSlowMoTimer = 0;
  let activeRiverRaceRuntime: {
    elapsed: number;
    nextCheckpointIdx: number;
    ghostTimer: number;
    recording: RiverRaceGhostSample[];
  } | null = null;
  let activePieFerryRuntime: {
    timeLeft: number;
    maxTime: number;
  } | null = null;

  const keys = new Set<string>();
  let virtualMoveX = 0;
  let virtualMoveY = 0;
  let virtualSprint = false;
  let isDragging = false;
  let mouseDownOnCanvas = false;
  let downClientX = 0;
  let downClientY = 0;
  let downTimestamp = 0;
  let dragMovedDist = 0;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastHoverCheckMs = 0;
  let lookTouchId: number | null = null;
  let lastPinchDist = 0;
  let toastSeq = 0;
  let activeChatNpcId: string | null = null;
  const npcChatIndex: Record<string, number> = {};

  // Pre-allocated zero-GC helpers for direct 3D mouse clicking & hover feedback
  const clickRaycaster = new THREE.Raycaster();
  const clickNdc = new THREE.Vector2();
  const clickTargetPos = new THREE.Vector3();
  const clickClosestPt = new THREE.Vector3();

  const emitToast = (toast: Omit<HudToast, 'id' | 'createdAt'>) => {
    toastSeq++;
    callbacks.onToast({
      ...toast,
      id: `toast_${toastSeq}_${Date.now()}`,
      createdAt: Date.now(),
    });
  };

  const lodgeHuntCallbacks: LodgeHuntCallbacks = {
    onAwardGoldenCarrot: (_carrotId, title, subtitle) => {
      saveState.goldenCarrots += 1;
      awardScore(320);
      awardXp(75, true);
      bunnyAudio.playGoldenCollect();
      emitToast({
        kind: 'golden',
        title,
        subtitle,
      });
    },
    onAllSixComplete: () => {
      bunnyAudio.playQuestComplete();
      emitToast({
        kind: 'discovery',
        title: 'All 6 Lodge Golden Carrots Found!',
        subtitle: 'A Golden Hare Statue now shines proudly in the Grand Hall!',
      });
    },
    onToast: (toast) => emitToast(toast),
    onPlaySound: (kind) => {
      if (kind === 'golden') bunnyAudio.playGoldenCollect();
      else if (kind === 'quest') bunnyAudio.playQuestComplete();
      else if (kind === 'bell') bunnyAudio.playBell();
      else if (kind === 'chime') bunnyAudio.playCozyChime();
      else if (kind === 'carrot') bunnyAudio.playCarrotCollect();
      else bunnyAudio.playInteract();
    },
    onDismissHintCard: () => callbacks.onDismissToast?.(),
    onStateChanged: (persistImmediate) => {
      grandLodge.syncLodgeSaveVisuals(saveState.lodge);
      lodgeRoomsExtra.syncFromSave(saveState.lodge);
      hudStateVersion += 1;
      if (persistImmediate) {
        persistProgress(true);
      }
      pushHudSnapshot(false);
    },
  };

  const lodgeRoomsExtraCallbacks: LodgeRoomExtraCallbacks = {
    awardCarrots: (amount) => {
      saveState.carrots += amount;
    },
    awardXpAndScore: (xp, score) => {
      awardScore(score);
      awardXp(xp, true);
    },
    grantDecorItem: (itemId, sourceLabel) => {
      const item = DECOR_CATALOG_BY_ID.get(itemId);
      if (!item) return false;
      if (saveState.decor.ownedItemIds.includes(item.id)) return false;
      grantSpecificDecorItem(item, sourceLabel);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    emitToast: (toast) => emitToast(toast),
    dismissToast: () => callbacks.onDismissToast?.(),
    triggerBunnyAnim: (kind) => bunny.triggerActionAnim(kind),
    playQuestChime: () => bunnyAudio.playQuestComplete(),
    playInteract: () => bunnyAudio.playInteract(),
    playGoldenFanfare: () => bunnyAudio.playGoldenCollect(),
    onStateMutated: () => {
      grandLodge.syncLodgeSaveVisuals(saveState.lodge);
      lodgeRoomsExtra.syncFromSave(saveState.lodge);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
  };

  let pendingMilestone: SaveMilestoneReason = 'minor';
  let levelUpNeedsFlush = false;
  let hudStateVersion = 1;
  let lastSavedPosX = saveState.playerPos.x;
  let lastSavedPosZ = saveState.playerPos.z;
  const MILESTONE_PRIORITY: Record<SaveMilestoneReason, number> = {
    minor: 0,
    quest_complete: 1,
    new_fish: 2,
    level_up: 3,
    manual: 4,
  };
  const markMilestone = (reason: SaveMilestoneReason) => {
    if (MILESTONE_PRIORITY[reason] > MILESTONE_PRIORITY[pendingMilestone]) {
      pendingMilestone = reason;
    }
  };

  const awardScore = (pts: number) => {
    saveState.score = Math.max(0, Math.round(saveState.score + pts));
  };

  const awardXp = (amount: number, suppressLevelToast = false): boolean => {
    const pgLvl = saveState.builtProjects.includes('bunny_playground')
      ? Math.max(1, saveState.projectLevels?.bunny_playground ?? 1)
      : 0;
    const mult = pgLvl > 0 ? 1.1 + pgLvl * 0.05 : 1.0;
    const finalAmount = Math.max(1, Math.round(amount * mult));
    const prevLevel = getLevelInfo(saveState.xp, saveState.rescuedBabies.length).level;
    saveState.xp += finalAmount;
    const nextInfo = getLevelInfo(saveState.xp, saveState.rescuedBabies.length);
    saveState.level = nextInfo.level;
    if (nextInfo.level > prevLevel) {
      markMilestone('level_up');
      levelUpNeedsFlush = true;
      queueMicrotask(() => {
        if (!disposed && levelUpNeedsFlush) {
          persistProgress(true, 'level_up');
        }
      });
      bunnyAudio.playLevelUp();
      const crossedMilestones = LEVEL_MILESTONES.filter(
        (m) => m.level > prevLevel && m.level <= nextInfo.level,
      );
      if (crossedMilestones.length > 0) {
        for (const m of crossedMilestones) {
          saveState.carrots += m.carrots;
          saveState.goldenCarrots += m.goldenCarrots;
          if (m.clovers) saveState.clovers += m.clovers;
          if (m.goldenSeeds) {
            saveState.garden.seeds.golden_carrot =
              (saveState.garden.seeds.golden_carrot ?? 0) + m.goldenSeeds;
          }
          awardScore(m.bonusScore);
        }
        const topMilestone = crossedMilestones[crossedMilestones.length - 1];
        emitToast({
          kind: 'level',
          title: `Level ${topMilestone.level} Milestone · ${topMilestone.title}!`,
          subtitle: topMilestone.rewardLabel,
        });
      } else if (!suppressLevelToast) {
        emitToast({
          kind: 'level',
          title: `Level ${nextInfo.level}!`,
          subtitle: nextInfo.title,
        });
      }
      if (nextInfo.level >= 6 && !saveState.boating.unlockedBoats.includes('carrot_speedboat')) {
        saveState.boating.unlockedBoats.push('carrot_speedboat');
        emitToast({
          kind: 'quest',
          title: 'Unlocked Carrot Speedboat!',
          subtitle: 'Level 6 Reward! Visit Toad’s Tackle Shop or any dock to take it for a turbo spin!',
        });
      }
      return true;
    }
    return false;
  };

  const canAffordCost = (c: QuestCost): boolean => {
    return (
      saveState.carrots >= (c.carrots ?? 0) &&
      saveState.goldenCarrots >= (c.goldenCarrots ?? 0) &&
      saveState.berries >= (c.berries ?? 0) &&
      saveState.clovers >= (c.clovers ?? 0) &&
      saveState.mushrooms >= (c.mushrooms ?? 0) &&
      saveState.apples >= (c.apples ?? 0)
    );
  };

  const getMissingCostText = (c: QuestCost): string => {
    const missing: string[] = [];
    if ((c.carrots ?? 0) > saveState.carrots) {
      missing.push(`${(c.carrots ?? 0) - saveState.carrots} Carrots`);
    }
    if ((c.goldenCarrots ?? 0) > saveState.goldenCarrots) {
      missing.push(`${(c.goldenCarrots ?? 0) - saveState.goldenCarrots} Golden Carrot`);
    }
    if ((c.berries ?? 0) > saveState.berries) {
      missing.push(`${(c.berries ?? 0) - saveState.berries} Berries`);
    }
    if ((c.clovers ?? 0) > saveState.clovers) {
      missing.push(`${(c.clovers ?? 0) - saveState.clovers} Clovers`);
    }
    if ((c.mushrooms ?? 0) > saveState.mushrooms) {
      missing.push(`${(c.mushrooms ?? 0) - saveState.mushrooms} Mushrooms`);
    }
    if ((c.apples ?? 0) > saveState.apples) {
      missing.push(`${(c.apples ?? 0) - saveState.apples} Apples`);
    }
    return `Need ${missing.join(', ')}`;
  };

  const spendCost = (c: QuestCost) => {
    saveState.carrots -= c.carrots ?? 0;
    saveState.goldenCarrots -= c.goldenCarrots ?? 0;
    saveState.berries -= c.berries ?? 0;
    saveState.clovers -= c.clovers ?? 0;
    saveState.mushrooms -= c.mushrooms ?? 0;
    saveState.apples -= c.apples ?? 0;
  };

  const grantCostReward = (c: QuestCost) => {
    saveState.carrots += c.carrots ?? 0;
    saveState.goldenCarrots += c.goldenCarrots ?? 0;
    saveState.berries += c.berries ?? 0;
    saveState.clovers += c.clovers ?? 0;
    saveState.mushrooms += c.mushrooms ?? 0;
    saveState.apples += c.apples ?? 0;
  };

  type ActivityCategory =
    | 'order'
    | 'trial'
    | 'farm'
    | 'fishing'
    | 'garden'
    | 'explore'
    | 'project'
    | 'hide_seek'
    | 'quest';

  interface AutoGoalCandidate {
    id: string;
    category: ActivityCategory;
    title: string;
    subtitle: string;
    x: number;
    z: number;
    ready: boolean;
  }

  const ROTATOR_STORAGE_KEY = 'bunnyburrow_goal_rotator_v1';
  let lastCompletedCategory: ActivityCategory | null = null;
  let recentAutoGoalIds: string[] = [];
  let currentAutoGoalId: string | null = null;
  let currentAutoGoalCategory: ActivityCategory | null = null;

  try {
    const rawRot = window.localStorage.getItem(ROTATOR_STORAGE_KEY);
    if (rawRot) {
      const parsed = JSON.parse(rawRot) as {
        lastCategory?: ActivityCategory | null;
        recent?: string[];
      };
      lastCompletedCategory = parsed.lastCategory ?? null;
      if (Array.isArray(parsed.recent)) {
        recentAutoGoalIds = parsed.recent.filter((x): x is string => typeof x === 'string').slice(0, 6);
      }
    }
  } catch {
    // Ignore localStorage read errors
  }

  const saveRotatorState = () => {
    try {
      window.localStorage.setItem(
        ROTATOR_STORAGE_KEY,
        JSON.stringify({
          lastCategory: lastCompletedCategory,
          recent: recentAutoGoalIds.slice(0, 6),
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const buildAutoGoalCandidates = (): AutoGoalCandidate[] => {
    const out: AutoGoalCandidate[] = [];

    // 1. Eligible Story Quests (ready first)
    const eligibleQuests = QUESTS.filter(
      (q) =>
        !saveState.completedQuests.includes(q.id) &&
        !q.autoCompleteOnBabies &&
        !q.autoCompleteOnCostumes &&
        !GARDEN_QUEST_IDS.has(q.id) &&
        (!q.minRescuedBabies || saveState.rescuedBabies.length >= q.minRescuedBabies),
    );
    const readyQuest = eligibleQuests.find((q) => canAffordCost(q.cost));
    const questPick = readyQuest ?? eligibleQuests[0];
    if (questPick) {
      out.push({
        id: `auto_quest_${questPick.id}`,
        category: 'quest',
        title: questPick.title,
        subtitle: readyQuest ? `Ready at ${questPick.stationName}!` : formatQuestCost(questPick.cost),
        x: questPick.targetX,
        z: questPick.targetZ,
        ready: Boolean(readyQuest),
      });
    }

    // 2. Buttercup Farm Mini-Games & Farm Fun
    out.push({
      id: 'auto_farm_egg',
      category: 'farm',
      title: 'Golden Egg Scramble (Farm)',
      subtitle: 'Dash for 10 glowing farm eggs at Buttercup Farm!',
      x: FARM_EGG_GAME_POS.x,
      z: FARM_EGG_GAME_POS.z,
      ready: true,
    });
    out.push({
      id: 'auto_farm_sheep',
      category: 'farm',
      title: 'Sunny Sheep Roundup (Farm)',
      subtitle: 'Herd runaway golden lambs into the Barn Pen!',
      x: FARM_SHEEP_GAME_POS.x,
      z: FARM_SHEEP_GAME_POS.z,
      ready: true,
    });
    out.push({
      id: 'auto_farm_tractor',
      category: 'farm',
      title: 'Honk the Red Farm Tractor',
      subtitle: 'Rev the Buttercup Farm tractor for bonus harvest & boost!',
      x: FARM_TRACTOR_POS.x,
      z: FARM_TRACTOR_POS.z,
      ready: true,
    });
    if (babyBunnies.getFarmHutCount() > 0) {
      out.push({
        id: 'auto_farm_hut',
        category: 'farm',
        title: `Visit the Farm Bunny Hut (${babyBunnies.getFarmHutCount()})`,
        subtitle: 'Cheer with your rescued bunnies living on Buttercup Farm!',
        x: FARM_BUNNY_HUT_POS.x,
        z: FARM_BUNNY_HUT_POS.z,
        ready: true,
      });
    }

    // 3. Undiscovered Landmarks & Borderland Exploration
    const unseen = LANDMARKS.filter((l) => !saveState.discoveredLandmarks.includes(l.id));
    if (unseen.length > 0) {
      const sorted = [...unseen].sort(
        (a, b) =>
          Math.hypot(a.x - playerPos.x, a.z - playerPos.z) -
          Math.hypot(b.x - playerPos.x, b.z - playerPos.z),
      );
      const lm = sorted[0];
      out.push({
        id: `auto_lm_${lm.id}`,
        category: 'explore',
        title: `Explore ${lm.name}`,
        subtitle: `Discover ${lm.name} (+${lm.xpReward} XP)`,
        x: lm.x,
        z: lm.z,
        ready: false,
      });
    } else {
      const borderSpot =
        OUTDOOR_ACTIVITY_SPOTS.find(
          (s) => s.id.startsWith('border_') && !recentAutoGoalIds.includes(`auto_spot_${s.id}`),
        ) ?? OUTDOOR_ACTIVITY_SPOTS[0];
      if (borderSpot) {
        out.push({
          id: `auto_spot_${borderSpot.id}`,
          category: 'explore',
          title: borderSpot.name,
          subtitle: `${borderSpot.actionLabel} for bonus loot & XP!`,
          x: borderSpot.x,
          z: borderSpot.z,
          ready: true,
        });
      }
    }

    // 4. Hop Dash Trials (rotated so you never get the same trial or back-to-back trials)
    const trialPick =
      TRIAL_COURSES.find((t) => !recentAutoGoalIds.includes(`auto_trial_${t.id}`)) ??
      TRIAL_COURSES[0];
    if (trialPick) {
      out.push({
        id: `auto_trial_${trialPick.id}`,
        category: 'trial',
        title: trialPick.name,
        subtitle: `Timed ring dash (+${trialPick.scoreReward} pts)`,
        x: trialPick.startX,
        z: trialPick.startZ,
        ready: true,
      });
    }

    // 5. Village Delivery Order
    if (saveState.activeOrder) {
      const ord = saveState.activeOrder;
      const ready = canAffordCost(ord.cost);
      out.push({
        id: `auto_order_${ord.id}`,
        category: 'order',
        title: ord.title,
        subtitle: ready ? 'Ready! Deliver at Village Order Board' : getMissingCostText(ord.cost),
        x: ORDER_BOARD_POS.x,
        z: ORDER_BOARD_POS.z,
        ready,
      });
    }

    // 6. Village Projects Build / Crazy Upgrade
    const buildable = VILLAGE_PROJECTS.find(
      (p) => !saveState.builtProjects.includes(p.id) && canAffordCost(p.cost),
    );
    const upgradable = VILLAGE_PROJECTS.find((p) => {
      if (!saveState.builtProjects.includes(p.id)) return false;
      const lvl = Math.max(1, saveState.projectLevels?.[p.id] ?? 1);
      return lvl < MAX_PROJECT_LEVEL && canAffordCost(getProjectUpgradeCost(p, lvl + 1));
    });
    const nextProj =
      buildable ??
      upgradable ??
      VILLAGE_PROJECTS.find(
        (p) =>
          !saveState.builtProjects.includes(p.id) ||
          (saveState.projectLevels?.[p.id] ?? 1) < MAX_PROJECT_LEVEL,
      );
    if (nextProj) {
      const isBuilt = saveState.builtProjects.includes(nextProj.id);
      const nextLvl = isBuilt ? Math.max(1, saveState.projectLevels?.[nextProj.id] ?? 1) + 1 : 1;
      const nextUpg = nextProj.levelUpgrades.find((u) => u.level === nextLvl);
      out.push({
        id: `auto_proj_${nextProj.id}_${nextLvl}`,
        category: 'project',
        title: isBuilt ? `Upgrade ${nextProj.name} Lv.${nextLvl}` : `Build ${nextProj.name}`,
        subtitle:
          isBuilt && nextUpg
            ? `Unlock: ${nextUpg.title} at Builder Workshop!`
            : 'Visit the Carpenter Workshop in Cloverfield Square!',
        x: PROJECTS_STAND_POS.x,
        z: PROJECTS_STAND_POS.z,
        ready: Boolean(buildable || upgradable),
      });
    }

    // 7. Fishing Adventure
    if (saveState.fishing.hasRod) {
      out.push({
        id: 'auto_fishing',
        category: 'fishing',
        title: 'Cast a Line at Bramble River',
        subtitle: 'Walk to the dock shore & press F to reel in fish!',
        x: VILLAGE_HOME_DOCK.x,
        z: VILLAGE_HOME_DOCK.z,
        ready: true,
      });
    } else if (FREE_ROD_STANDS[0]) {
      out.push({
        id: 'auto_fishing_rod',
        category: 'fishing',
        title: 'Grab Your Free Fishing Rod',
        subtitle: 'Pick up a free Twig Rod by the Village Dock!',
        x: FREE_ROD_STANDS[0].x,
        z: FREE_ROD_STANDS[0].z,
        ready: true,
      });
    }

    // 8. Burrow Garden
    const readyGarden = countReadyGardenPatches(saveState.garden, Date.now());
    out.push({
      id: 'auto_garden',
      category: 'garden',
      title: readyGarden > 0 ? `Harvest ${readyGarden} Garden Crops!` : 'Tend Your Burrow Garden',
      subtitle:
        readyGarden > 0
          ? 'Plump crops are ready beside your Home Burrow!'
          : 'Plant seeds & water your garden patches!',
      x: GARDEN_CENTER.x,
      z: GARDEN_CENTER.z,
      ready: readyGarden > 0,
    });

    // 9. Baby Bunny Hide & Seek (if unlocked)
    if (saveState.rescuedBabies.length >= 3) {
      out.push({
        id: 'auto_hide_seek',
        category: 'hide_seek',
        title: 'Baby Bunny Hide-and-Seek',
        subtitle: 'Open Village Builder → Events to play a round!',
        x: PROJECTS_STAND_POS.x,
        z: PROJECTS_STAND_POS.z,
        ready: true,
      });
    }

    return out;
  };

  const rotateAutoGoal = (avoidCategory: ActivityCategory | null, avoidGoalId?: string) => {
    const candidates = buildAutoGoalCandidates();
    if (candidates.length === 0) {
      currentAutoGoalId = null;
      currentAutoGoalCategory = null;
      return;
    }

    // Strictly filter out the avoided category so players NEVER get the same quest type twice in a row!
    const diffCat = avoidCategory
      ? candidates.filter((c) => c.category !== avoidCategory)
      : candidates;
    const pool = diffCat.length > 0 ? diffCat : candidates;

    // Prefer candidates not seen recently
    const freshPool = pool.filter(
      (c) => c.id !== avoidGoalId && !recentAutoGoalIds.includes(c.id),
    );
    const finalPool = freshPool.length > 0 ? freshPool : pool.filter((c) => c.id !== avoidGoalId);
    const chosenPool = finalPool.length > 0 ? finalPool : pool;

    // Prefer ready activities inside the diverse pool, then pick with a small rotation offset
    const readyInPool = chosenPool.filter((c) => c.ready);
    const pickList = readyInPool.length > 0 ? readyInPool : chosenPool;
    const pick = pickList[Math.floor(Math.random() * pickList.length)];
    currentAutoGoalId = pick.id;
    currentAutoGoalCategory = pick.category;
  };

  const recordCompletedActivity = (category: ActivityCategory, goalId?: string) => {
    lastCompletedCategory = category;
    if (goalId) {
      recentAutoGoalIds = [goalId, ...recentAutoGoalIds.filter((x) => x !== goalId)].slice(0, 6);
    }
    if (currentAutoGoalId && currentAutoGoalCategory === category) {
      recentAutoGoalIds = [
        currentAutoGoalId,
        ...recentAutoGoalIds.filter((x) => x !== currentAutoGoalId),
      ].slice(0, 6);
    }
    // Clear matching pinned goal so the compass immediately suggests a fresh activity type
    if (
      (category === 'order' && saveState.trackedGoalId === 'active_order') ||
      (category === 'trial' &&
        saveState.trackedGoalId &&
        TRIAL_COURSES.some((t) => t.id === saveState.trackedGoalId)) ||
      (category === 'hide_seek' && saveState.trackedGoalId === 'active_hide_seek')
    ) {
      saveState.trackedGoalId = null;
    }
    rotateAutoGoal(category, goalId ?? currentAutoGoalId ?? undefined);
    saveRotatorState();
  };

  const resolveTrackedGoal = (): TrackedGoalInfo | null => {
    const computeNav = (
      id: string,
      title: string,
      subtitle: string,
      gx: number,
      gz: number,
      readyToComplete: boolean,
    ): TrackedGoalInfo => {
      const refX = playerPos.x;
      const refZ = playerPos.z;
      const dx = gx - refX;
      const dz = gz - refZ;
      const distance = Math.round(Math.hypot(dx, dz));
      const fx = -Math.sin(cameraYaw);
      const fz = -Math.cos(cameraYaw);
      const rx = Math.cos(cameraYaw);
      const rz = -Math.sin(cameraYaw);
      const angleDiffRad = Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz);
      let finalSubtitle = subtitle;
      if (!currentInterior && !boatsSystem.getActiveBoat() && distance > 58) {
        let bestDock: (typeof RIVER_DOCKS)[number] | null = null;
        let bestDockDist = 34;
        for (const dock of RIVER_DOCKS) {
          const dd = Math.hypot(dock.x - refX, dock.z - refZ);
          if (dd < bestDockDist) {
            bestDockDist = dd;
            bestDock = dock;
          }
        }
        if (bestDock && bestDockDist < distance * 0.55) {
          finalSubtitle = `${subtitle} · Fast route: Boat at ${bestDock.name}`;
        }
      }
      return { id, title, subtitle: finalSubtitle, x: gx, z: gz, distance, angleDiffRad, readyToComplete };
    };

    if (activeRiverRaceRuntime) {
      const cp =
        RIVER_RACE_CHECKPOINTS[
          Math.min(activeRiverRaceRuntime.nextCheckpointIdx, RIVER_RACE_CHECKPOINTS.length - 1)
        ];
      if (cp) {
        return computeNav(
          'active_river_race',
          `Bramble River Race (${activeRiverRaceRuntime.nextCheckpointIdx}/${RIVER_RACE_CHECKPOINTS.length})`,
          `Steer through Gate ${activeRiverRaceRuntime.nextCheckpointIdx + 1}!`,
          cp.x,
          cp.z,
          true,
        );
      }
    }

    if (activePieFerryRuntime) {
      return computeNav(
        'active_pie_ferry',
        "Hazel's Pie Ferry!",
        `Boat pies to Meadow Picnic Dock (${Math.ceil(activePieFerryRuntime.timeLeft)}s left!)`,
        MEADOW_PICNIC_DOCK.waterX,
        MEADOW_PICNIC_DOCK.waterZ,
        true,
      );
    }

    if (activeTrialRuntime) {
      const { course, collectedMask } = activeTrialRuntime;
      let nextIdx = -1;
      for (let i = 0; i < course.rings.length; i++) {
        if ((collectedMask & (1 << i)) === 0) {
          nextIdx = i;
          break;
        }
      }
      if (nextIdx >= 0) {
        const ring = course.rings[nextIdx];
        return computeNav(
          course.id,
          course.name,
          `Hop through Ring ${activeTrialRuntime.ringsCollected + 1}/${course.rings.length}!`,
          ring.x,
          ring.z,
          true,
        );
      }
    }

    if (farmMiniGames.isActive()) {
      const target = farmMiniGames.getNearestTarget(playerPos);
      const fh = farmMiniGames.getHud();
      if (target && fh) {
        return computeNav(
          `farm_${fh.kind}`,
          `${fh.title} (${fh.progress}/${fh.total})`,
          `Head to ${target.label}! (${Math.ceil(fh.timeRemainingSec)}s left)`,
          currentInterior ? currentInterior.exitDoorX : target.x,
          currentInterior ? currentInterior.exitDoorZ : target.z,
          true,
        );
      }
    }

    if (coursesAndCorn.isCourseActive()) {
      const target = coursesAndCorn.getNearestTarget(playerPos);
      const ch = coursesAndCorn.getHud();
      if (target && ch) {
        return computeNav(
          `course_${ch.kind}`,
          `${ch.title} (${ch.progress}/${ch.total})`,
          `Next: ${target.label}!`,
          currentInterior ? currentInterior.exitDoorX : target.x,
          currentInterior ? currentInterior.exitDoorZ : target.z,
          true,
        );
      }
    }

    const resolveQuestGoal = (q: CountrysideQuestDef): TrackedGoalInfo => {
      const ready = canAffordCost(q.cost);
      if (q.interiorId) {
        const door = HOUSE_DOORS.find((d) => d.id === q.interiorId);
        if (currentInterior?.id === q.interiorId) {
          if (currentInterior.id === BURROW_MANSION_ID && activeBurrowRoom !== 'grand_hall') {
            const retDef = BURROW_ROOMS[activeBurrowRoom];
            return computeNav(
              q.id,
              q.title,
              'Return to Grand Hall Hearth',
              retDef.centerX + retDef.returnLocalX,
              retDef.centerZ + retDef.returnLocalZ,
              ready,
            );
          }
          const sx = q.stationX ?? currentInterior.interiorCenterX;
          const sz = q.stationZ ?? currentInterior.interiorCenterZ - 3.5;
          const atStation = Math.hypot(playerPos.x - sx, playerPos.z - sz) <= 4.6;
          return computeNav(
            q.id,
            q.title,
            atStation
              ? ready
                ? `You're here! Tap "${q.actionLabel}"`
                : getMissingCostText(q.cost)
              : ready
                ? `Walk to glowing ring & tap ${q.actionLabel}`
                : formatQuestCost(q.cost),
            sx,
            sz,
            ready,
          );
        }
        if (currentInterior) {
          return computeNav(
            q.id,
            q.title,
            `Step outside to visit ${door?.name ?? q.stationName}`,
            currentInterior.exitDoorX,
            currentInterior.exitDoorZ,
            ready,
          );
        }
        return computeNav(
          q.id,
          q.title,
          ready
            ? `Walk into ${door?.name ?? q.stationName} door`
            : formatQuestCost(q.cost),
          q.targetX,
          q.targetZ,
          ready,
        );
      }

      if (currentInterior) {
        return computeNav(
          q.id,
          q.title,
          `Step outside & head to ${q.stationName}`,
          currentInterior.exitDoorX,
          currentInterior.exitDoorZ,
          ready,
        );
      }
      const atOutdoorStation = Math.hypot(playerPos.x - q.targetX, playerPos.z - q.targetZ) <= 6.8;
      return computeNav(
        q.id,
        q.title,
        atOutdoorStation
          ? ready
            ? `You're here! Tap "${q.actionLabel}"`
            : getMissingCostText(q.cost)
          : ready
            ? `Go to ${q.stationName} & tap ${q.actionLabel}`
            : formatQuestCost(q.cost),
        q.targetX,
        q.targetZ,
        ready,
      );
    };

    if (saveState.trackedGoalId) {
      if (saveState.trackedGoalId === 'active_hide_seek') {
        const nearestHider = worldEvents.getNearestUnfoundHider(playerPos);
        const hs = worldEvents.getHideAndSeekState();
        if (nearestHider && hs) {
          return computeNav(
            'active_hide_seek',
            `Hide & Seek (${hs.foundIds.length}/${hs.totalCount})`,
            hs.clue,
            currentInterior ? currentInterior.exitDoorX : nearestHider.x,
            currentInterior ? currentInterior.exitDoorZ : nearestHider.z,
            true,
          );
        }
      }

      if (saveState.trackedGoalId === 'active_world_event') {
        const evt = worldEvents.getActiveWorldEvent();
        if (evt) {
          return computeNav(
            'active_world_event',
            evt.title,
            evt.subtitle,
            currentInterior ? currentInterior.exitDoorX : evt.x,
            currentInterior ? currentInterior.exitDoorZ : evt.z,
            true,
          );
        }
      }

      if (saveState.trackedGoalId === 'active_order' && saveState.activeOrder) {
        const ord = saveState.activeOrder;
        const ready = canAffordCost(ord.cost);
        return computeNav(
          'active_order',
          ord.title,
          ready ? 'Ready! Deliver at Cloverfield Order Board' : getMissingCostText(ord.cost),
          currentInterior ? currentInterior.exitDoorX : ORDER_BOARD_POS.x,
          currentInterior ? currentInterior.exitDoorZ : ORDER_BOARD_POS.z,
          ready,
        );
      }

      const pinnedQuest = QUESTS.find(
        (q) =>
          q.id === saveState.trackedGoalId &&
          !saveState.completedQuests.includes(q.id) &&
          (!q.minRescuedBabies || saveState.rescuedBabies.length >= q.minRescuedBabies),
      );
      if (pinnedQuest) {
        if (pinnedQuest.id === 'garden_first_carrot') {
          return computeNav(
            pinnedQuest.id,
            pinnedQuest.title,
            'Walk to Your Burrow Garden & plant a Carrot Seed!',
            currentInterior ? currentInterior.exitDoorX : GARDEN_CENTER.x,
            currentInterior ? currentInterior.exitDoorZ : GARDEN_CENTER.z,
            true,
          );
        }
        if (pinnedQuest.id === 'garden_harvest_10') {
          return computeNav(
            pinnedQuest.id,
            pinnedQuest.title,
            `Harvest grown crops (${Math.min(10, saveState.garden.totalHarvests)}/10)`,
            currentInterior ? currentInterior.exitDoorX : GARDEN_CENTER.x,
            currentInterior ? currentInterior.exitDoorZ : GARDEN_CENTER.z,
            countReadyGardenPatches(saveState.garden, Date.now()) > 0,
          );
        }
        if (pinnedQuest.id === 'garden_giant_crop') {
          return computeNav(
            pinnedQuest.id,
            pinnedQuest.title,
            'Keep harvesting for a lucky Giant (2×) crop!',
            currentInterior ? currentInterior.exitDoorX : GARDEN_CENTER.x,
            currentInterior ? currentInterior.exitDoorZ : GARDEN_CENTER.z,
            countReadyGardenPatches(saveState.garden, Date.now()) > 0,
          );
        }
        if (pinnedQuest.autoCompleteOnBabies) {
          const remaining = Math.max(
            0,
            pinnedQuest.autoCompleteOnBabies - saveState.rescuedBabies.length,
          );
          const nextLost = BABY_BUNNIES.filter(
            (b) => !saveState.rescuedBabies.includes(b.id),
          ).sort(
            (a, b) =>
              Math.hypot(a.x - playerPos.x, a.z - playerPos.z) -
              Math.hypot(b.x - playerPos.x, b.z - playerPos.z),
          )[0];
          if (nextLost) {
            return computeNav(
              pinnedQuest.id,
              pinnedQuest.title,
              `Rescue ${remaining} more baby ${remaining === 1 ? 'bunny' : 'bunnies'} (${saveState.rescuedBabies.length}/${pinnedQuest.autoCompleteOnBabies})`,
              currentInterior ? currentInterior.exitDoorX : nextLost.x,
              currentInterior ? currentInterior.exitDoorZ : nextLost.z,
              false,
            );
          }
        }
        if (pinnedQuest.autoCompleteOnCostumes) {
          const remaining = Math.max(
            0,
            pinnedQuest.autoCompleteOnCostumes - saveState.unlockedCostumes.length,
          );
          const nextBubble = COSTUME_BUBBLES.filter(
            (b) => !saveState.unlockedCostumes.includes(b.id),
          ).sort(
            (a, b) =>
              Math.hypot(a.x - playerPos.x, a.z - playerPos.z) -
              Math.hypot(b.x - playerPos.x, b.z - playerPos.z),
          )[0];
          if (nextBubble) {
            return computeNav(
              pinnedQuest.id,
              pinnedQuest.title,
              `Pop ${remaining} more costume ${remaining === 1 ? 'bubble' : 'bubbles'} (${saveState.unlockedCostumes.length}/${pinnedQuest.autoCompleteOnCostumes})`,
              currentInterior ? currentInterior.exitDoorX : nextBubble.x,
              currentInterior ? currentInterior.exitDoorZ : nextBubble.z,
              false,
            );
          }
        }
        return resolveQuestGoal(pinnedQuest);
      }

      const pinnedLm = LANDMARKS.find((l) => l.id === saveState.trackedGoalId);
      if (pinnedLm) {
        const discovered = saveState.discoveredLandmarks.includes(pinnedLm.id);
        return computeNav(
          pinnedLm.id,
          discovered ? pinnedLm.name : `Discover ${pinnedLm.name}`,
          discovered ? 'Pinned landmark waypoint' : `Explore toward ${pinnedLm.name}`,
          currentInterior ? currentInterior.exitDoorX : pinnedLm.x,
          currentInterior ? currentInterior.exitDoorZ : pinnedLm.z,
          discovered,
        );
      }

      const pinnedDoor = HOUSE_DOORS.find((d) => d.id === saveState.trackedGoalId);
      if (pinnedDoor) {
        return computeNav(
          pinnedDoor.id,
          pinnedDoor.name,
          currentInterior?.id === pinnedDoor.id
            ? 'You are inside!'
            : 'Pinned house waypoint',
          currentInterior ? currentInterior.exitDoorX : pinnedDoor.outsideX,
          currentInterior ? currentInterior.exitDoorZ : pinnedDoor.outsideZ,
          true,
        );
      }

      const pinnedTrial = TRIAL_COURSES.find((t) => t.id === saveState.trackedGoalId);
      if (pinnedTrial) {
        return computeNav(
          pinnedTrial.id,
          pinnedTrial.name,
          `Start timed ring dash (+${pinnedTrial.scoreReward} pts)`,
          currentInterior ? currentInterior.exitDoorX : pinnedTrial.startX,
          currentInterior ? currentInterior.exitDoorZ : pinnedTrial.startZ,
          true,
        );
      }

      if (saveState.trackedGoalId.startsWith('npc_')) {
        const npcId = saveState.trackedGoalId.slice(4);
        const npcDef = NPCS.find((n) => n.id === npcId);
        const pos = npcDef ? npcs.getNpcPosition(npcId) : null;
        if (npcDef && pos) {
          return computeNav(
            saveState.trackedGoalId,
            `${npcDef.name} · ${npcDef.role}`,
            saveState.befriendedNpcs.includes(npcDef.id)
              ? 'Walk up & say hi!'
              : `Say hello for ${npcDef.giftLabel}!`,
            currentInterior ? currentInterior.exitDoorX : pos.x,
            currentInterior ? currentInterior.exitDoorZ : pos.z,
            true,
          );
        }
      }

      saveState.trackedGoalId = null;
    }

    // Diverse Non-Repeating Activity Goal Rotator: mixes up farm games, borderland exploration,
    // story quests, Hop Dash trials, village deliveries, projects, garden & fishing so you never
    // get the same activity type twice in a row!
    const candidates = buildAutoGoalCandidates();
    if (candidates.length === 0) return null;

    let chosen = candidates.find(
      (c) => c.id === currentAutoGoalId && c.category !== lastCompletedCategory,
    );
    if (!chosen) {
      rotateAutoGoal(lastCompletedCategory, currentAutoGoalId ?? undefined);
      chosen = candidates.find((c) => c.id === currentAutoGoalId) ?? candidates[0];
    }
    if (!chosen) return null;

    // If chosen is a story quest, run the rich indoor/outdoor quest guidance helper
    if (chosen.id.startsWith('auto_quest_')) {
      const qId = chosen.id.slice('auto_quest_'.length);
      const q = QUESTS.find((item) => item.id === qId);
      if (q) return resolveQuestGoal(q);
    }

    return computeNav(
      chosen.id,
      chosen.title,
      chosen.subtitle,
      currentInterior ? currentInterior.exitDoorX : chosen.x,
      currentInterior ? currentInterior.exitDoorZ : chosen.z,
      chosen.ready,
    );
  };

  const persistProgress = (
    _legacyImmediate = false,
    explicitReason?: SaveMilestoneReason,
  ): number => {
    levelUpNeedsFlush = false;
    saveState.playerPos = {
      x: Number(playerPos.x.toFixed(2)),
      y: Number(playerPos.y.toFixed(2)),
      z: Number(playerPos.z.toFixed(2)),
    };
    saveState.playerYaw = Number(playerYaw.toFixed(3));
    saveState.cameraYaw = Number(cameraYaw.toFixed(3));
    lastSavedPosX = playerPos.x;
    lastSavedPosZ = playerPos.z;
    saveState.lastSavedAt = saveGameData(saveState);
    hudStateVersion += 1;

    let effectiveReason: SaveMilestoneReason = pendingMilestone;
    if (
      explicitReason &&
      MILESTONE_PRIORITY[explicitReason] > MILESTONE_PRIORITY[effectiveReason]
    ) {
      effectiveReason = explicitReason;
    }
    pendingMilestone = 'minor';

    const regName = currentInterior
      ? currentInterior.name
      : getRegionAt(playerPos.x, playerPos.z).name;
    callbacks.onSaveChange?.(structuredClone(saveState), regName, effectiveReason);
    return saveState.lastSavedAt;
  };

  const handleCollectItem = (def: CollectibleDef) => {
    if (!saveState.collectedIds.includes(def.id)) {
      saveState.collectedIds.push(def.id);
    }

    if (def.type === 'carrot') {
      saveState.carrots += 1;
      awardScore(10);
      bunnyAudio.playCarrotCollect();
      awardXp(2);
      emitToast({ kind: 'carrot', title: '+1 Carrot', subtitle: '+2 XP · +10 pts' });
    } else if (def.type === 'golden_carrot') {
      saveState.goldenCarrots += 1;
      saveState.carrots += 5;
      awardScore(50);
      bunnyAudio.playGoldenCollect();
      awardXp(18);
      emitToast({
        kind: 'golden',
        title: 'Golden Carrot Found!',
        subtitle: '+5 Carrots · +18 XP · +50 pts',
      });
    } else if (def.type === 'berry') {
      saveState.berries += 1;
      awardScore(20);
      bunnyAudio.playBerryCollect();
      awardXp(4);
      emitToast({ kind: 'berry', title: '+1 Wild Berry', subtitle: '+4 XP · +20 pts' });
    } else if (def.type === 'mushroom') {
      saveState.mushrooms += 1;
      awardScore(35);
      bunnyAudio.playMushroomCollect();
      awardXp(8);
      emitToast({ kind: 'mushroom', title: '+1 Forest Mushroom', subtitle: '+8 XP · +35 pts' });
    } else if (def.type === 'apple') {
      saveState.apples += 1;
      awardScore(25);
      bunnyAudio.playBerryCollect();
      awardXp(6);
      emitToast({ kind: 'apple', title: '+1 Orchard Apple Basket', subtitle: '+6 XP · +25 pts' });
    } else {
      saveState.clovers += 1;
      awardScore(30);
      bunnyAudio.playCloverCollect();
      awardXp(6);
      emitToast({ kind: 'clover', title: 'Lucky Clover!', subtitle: '+6 XP · +30 pts' });
    }
    persistProgress(false);
  };

  // ---------------------------------------------------------------------------
  // Bramble River Quests, Boat Customization, Sunken Chests, Pie Ferry & Race
  // ---------------------------------------------------------------------------
  const completeRiverQuest = (questId: string) => {
    if (saveState.boating.completedRiverQuests.includes(questId)) return;
    const q = RIVER_QUESTS.find((item) => item.id === questId);
    if (!q) return;
    saveState.boating.completedRiverQuests.push(questId);
    markMilestone('quest_complete');
    saveState.carrots += q.carrotReward;
    if (q.unlockPaint && !saveState.boating.unlockedPaints.includes(q.unlockPaint)) {
      saveState.boating.unlockedPaints.push(q.unlockPaint);
    }
    if (q.unlockFlag && !saveState.boating.unlockedFlags.includes(q.unlockFlag)) {
      saveState.boating.unlockedFlags.push(q.unlockFlag);
    }
    if (q.unlockDecor && !saveState.boating.unlockedDecors.includes(q.unlockDecor)) {
      saveState.boating.unlockedDecors.push(q.unlockDecor);
    }
    awardScore(q.scoreReward);
    awardXp(q.xpReward, true);
    bunnyAudio.playQuestComplete();
    emitToast({
      kind: 'quest',
      title: `River Quest Complete: ${q.title}!`,
      subtitle: `${q.unlockRewardLabel} · +${q.xpReward} XP · +${q.carrotReward} Carrots`,
    });
    persistProgress(true);
    pushHudSnapshot(false);
  };

  const findNearbySunkenChest = (maxDist = 4.9) => {
    for (const c of SUNKEN_CHESTS) {
      if (saveState.boating.openedChests.includes(c.id)) continue;
      const d = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
      if (d <= maxDist) return c;
    }
    return null;
  };

  const fishUpSunkenChest = (chest: (typeof SUNKEN_CHESTS)[number]) => {
    if (saveState.boating.openedChests.includes(chest.id)) return;
    saveState.boating.openedChests.push(chest.id);
    riverWorld.openChestVisual(chest.id);
    saveState.carrots += chest.carrots;
    saveState.goldenCarrots += chest.goldenCarrots;
    awardScore(chest.xpReward * 3);
    awardXp(chest.xpReward, true);
    bunnyAudio.playGoldenCollect();
    collectibles.spawnEffectBurst(chest.x, RIVER_WATER_Y + 0.8, chest.z, 'golden_carrot', 22);
    reactiveWorld.spawnWaterRipple(chest.x, RIVER_WATER_Y + 0.05, chest.z, 1.8);
    emitToast({
      kind: 'golden',
      title: `Fished Up ${chest.name}!`,
      subtitle: `+${chest.carrots} Carrots · +${chest.goldenCarrots} Golden Carrot · +${chest.xpReward} XP`,
    });
    persistProgress(true);
    pushHudSnapshot(false);
  };

  const startPieFerry = (): boolean => {
    if (currentInterior) return false;
    activePieFerryRuntime = { timeLeft: 75, maxTime: 75 };
    riverWorld.setPieFerryBeacon(true);
    bunnyAudio.playInteract();
    emitToast({
      kind: 'quest',
      title: "Hazel's Pie Ferry Started!",
      subtitle: 'Hop in a boat & zoom downstream to Meadow Picnic Dock before the pies cool (75s)!',
    });
    pushHudSnapshot(false);
    return true;
  };

  const startRiverRace = (): boolean => {
    if (currentInterior) return false;
    const startGate = RIVER_RACE_CHECKPOINTS[0];
    if (!startGate) return false;

    let active = boatsSystem.getActiveBoat();
    if (!active) {
      const spawned = boatsSystem.spawnFavoriteAtNearestDock(
        startGate.x,
        startGate.z,
        saveState.boating,
        saveState.rescuedBabies.length,
      );
      boatsSystem.enterBoat(spawned.boat, saveState.boating, saveState.rescuedBabies.length);
      active = spawned.boat;
    }
    boatsSystem.teleportActiveBoatTo(startGate.x, startGate.z, startGate.yaw);
    bunny.setWearingLifeVest(true);
    bunny.contactShadow.visible = false;
    isSwimming = false;
    completeRiverQuest('river_first_ride');

    activeRiverRaceRuntime = {
      elapsed: 0,
      nextCheckpointIdx: 1,
      ghostTimer: 0,
      recording: [{ t: 0, x: startGate.x, z: startGate.z, yaw: startGate.yaw }],
    };
    riverWorld.setRaceVisuals(true, 1, saveState.boating.bestRiverRaceGhost[0] ?? null);
    targetCameraYaw = startGate.yaw + Math.PI;
    cameraYaw = startGate.yaw + Math.PI;
    bunnyAudio.playBell();
    emitToast({
      kind: 'trial',
      title: 'Bramble River Race — GO!',
      subtitle: `Gold: ${RIVER_RACE_GOLD_SEC}s · Silver: ${RIVER_RACE_SILVER_SEC}s · Bronze: ${RIVER_RACE_BRONZE_SEC}s!`,
    });
    pushHudSnapshot(false);
    return true;
  };

  const sampleRaceGhostAt = (t: number): RiverRaceGhostSample | null => {
    const ghost = saveState.boating.bestRiverRaceGhost;
    if (!ghost || ghost.length === 0) return null;
    if (t <= ghost[0].t) return ghost[0];
    const last = ghost[ghost.length - 1];
    if (t >= last.t) return last;
    for (let i = 0; i < ghost.length - 1; i++) {
      const a = ghost[i];
      const b = ghost[i + 1];
      if (t >= a.t && t <= b.t) {
        const span = Math.max(0.001, b.t - a.t);
        const f = (t - a.t) / span;
        return {
          t,
          x: a.x + (b.x - a.x) * f,
          z: a.z + (b.z - a.z) * f,
          yaw: a.yaw + normalizeAngle(b.yaw - a.yaw) * f,
        };
      }
    }
    return last;
  };

  const triggerSqueak = () => {
    if (squeakTimer <= 0.05) {
      squeakTimer = 0.55;
      bunnyAudio.playSqueak();
      if (!currentInterior) {
        worldEnv.triggerSqueakReaction(playerPos);
      }
    }
  };

  const computeDesiredCamPos = (
    outTarget: THREE.Vector3,
    outPos: THREE.Vector3,
    dt = 0.016,
    snapSpring = false,
  ) => {
    // Dedicated pulled-back orbiting/zooming camera while decorating the burrow mansion!
    if (decorMode && currentInterior?.id === BURROW_MANSION_ID) {
      const rDef = BURROW_ROOMS[activeBurrowRoom];
      outTarget.set(rDef.centerX, 1.35, rDef.centerZ - 0.6);
      const maxPull = Math.min(20, Math.max(rDef.radiusX, rDef.radiusZ) * 1.45);
      const d = THREE.MathUtils.clamp(decorCamDist, 7.2, maxPull);
      const cosP = Math.max(0.24, Math.cos(decorCamPitch));
      const sinP = Math.sin(decorCamPitch);
      outPos.set(
        outTarget.x + Math.sin(decorCamYaw) * cosP * d,
        Math.min(rDef.height - 0.85, Math.max(2.2, outTarget.y + sinP * d)),
        outTarget.z + Math.cos(decorCamYaw) * cosP * d,
      );
      return;
    }

    const boatHud = boatsSystem.getHudState();
    const boatPullback = boatHud ? 2.1 + Math.min(2.6, boatHud.speedKmh * 0.055) : 0;

    // Only gently lower the camera pitch when directly underneath a bridge span or inside the tunnel
    // while ALWAYS keeping the bunny & boat cleanly centered in full third-person view!
    let targetBridgeBlend = 0;
    let bridgeCeilingY = Infinity;
    if (!currentInterior && playerPos.y < RIVER_WATER_Y + 1.55) {
      const rq = getRiverQuery(playerPos.x, playerPos.z);
      if (rq.inTunnel) {
        targetBridgeBlend = 1;
        bridgeCeilingY = RIVER_WATER_Y + 3.2;
      }
      for (let i = 0; i < RIVER_BRIDGES.length; i++) {
        const br = RIVER_BRIDGES[i];
        const dx = playerPos.x - br.x;
        const dz = playerPos.z - br.z;
        const cosY = Math.cos(br.yaw);
        const sinY = Math.sin(br.yaw);
        const lx = dx * cosY - dz * sinY;
        const lz = dx * sinY + dz * cosY;
        // Trigger strictly while passing under/immediately approaching the bridge deck
        if (Math.abs(lx) <= br.span + 1.5 && Math.abs(lz) <= br.halfWidth + 5.5) {
          const prox = THREE.MathUtils.clamp(1 - Math.max(0, Math.abs(lz) - br.halfWidth) / 5.5, 0, 1);
          if (prox > targetBridgeBlend) targetBridgeBlend = prox;
          const underDeckY = RIVER_WATER_Y + br.deckHeightAboveWater - 0.28;
          if (underDeckY < bridgeCeilingY) bridgeCeilingY = underDeckY;
        }
      }
    }
    if (snapSpring) {
      bridgeCamBlend = targetBridgeBlend;
    } else {
      const blendLambda = targetBridgeBlend > bridgeCamBlend ? 8.5 : 5.5;
      bridgeCamBlend = THREE.MathUtils.damp(bridgeCamBlend, targetBridgeBlend, blendLambda, dt);
    }

    // Detect when bunny is walking inside the Hollow Log so camera glides cleanly inside without clipping through walls
    let targetHollowBlend = 0;
    if (!currentInterior) {
      const hdx = playerPos.x - HOLLOW_LOG.x;
      const hdz = playerPos.z - HOLLOW_LOG.z;
      const cosH = Math.cos(-HOLLOW_LOG.rotation);
      const sinH = Math.sin(-HOLLOW_LOG.rotation);
      const localLogX = hdx * cosH - hdz * sinH;
      const localLogZ = hdx * sinH + hdz * cosH;
      if (
        Math.abs(localLogX) <= HOLLOW_LOG.length * 0.5 + 1.1 &&
        Math.abs(localLogZ) <= HOLLOW_LOG.radius + 0.85 &&
        playerPos.y <= getTerrainHeight(HOLLOW_LOG.x, HOLLOW_LOG.z) + HOLLOW_LOG.radius * 1.45
      ) {
        targetHollowBlend = 1;
      }
    }
    if (snapSpring) {
      hollowLogCamBlend = targetHollowBlend;
    } else {
      hollowLogCamBlend = THREE.MathUtils.damp(
        hollowLogCamBlend,
        targetHollowBlend,
        targetHollowBlend > hollowLogCamBlend ? 10 : 6,
        dt,
      );
    }

    const isFishingCam = fishingRuntime.active && !currentInterior;
    const isCatchShowcase = isFishingCam && fishingRuntime.phase === 'caught';
    const fishingLookWater =
      isFishingCam &&
      (fishingRuntime.phase === 'waiting' ||
        fishingRuntime.phase === 'bite' ||
        fishingRuntime.phase === 'reeling' ||
        fishingRuntime.phase === 'casting');
    const fishingBobberDist = fishingLookWater
      ? Math.hypot(fishingRuntime.bobberX - playerPos.x, fishingRuntime.bobberZ - playerPos.z)
      : 0;
    const baseDist = currentInterior
      ? Math.min(cameraDistance, currentInterior.cameraMaxDist ?? 6.2)
      : isCatchShowcase
        ? 4.9
        : isFishingCam
          ? Math.max(
              6.8,
              Math.min(10.2, Math.max(cameraDistance, 6.9 + fishingBobberDist * 0.16)),
            )
          : THREE.MathUtils.lerp(cameraDistance + boatPullback, 2.75, hollowLogCamBlend);

    // Frame the bunny cleanly — during fishing, use an over-the-shoulder three-quarter sightline
    // so the bunny sits on the left foreground and the bobber/water ripples are NEVER covered!
    if (isCatchShowcase) {
      outTarget.set(
        playerPos.x + Math.sin(playerYaw) * 0.45,
        playerPos.y + 1.05,
        playerPos.z + Math.cos(playerYaw) * 0.45,
      );
    } else if (isFishingCam) {
      const fwdX = Math.sin(playerYaw);
      const fwdZ = Math.cos(playerYaw);
      // Scale focus blend by cast length so short casts center both, and far casts keep both bunny + bobber in frame
      const focusT = fishingLookWater
        ? Math.min(0.44, 3.8 / Math.max(3.8, fishingBobberDist))
        : 0;
      const focusX = fishingLookWater
        ? THREE.MathUtils.lerp(playerPos.x, fishingRuntime.bobberX, focusT)
        : playerPos.x + fwdX * 2.75;
      const focusZ = fishingLookWater
        ? THREE.MathUtils.lerp(playerPos.z, fishingRuntime.bobberZ, focusT)
        : playerPos.z + fwdZ * 2.75;
      const focusY = fishingLookWater
        ? THREE.MathUtils.lerp(playerPos.y + 0.55, RIVER_WATER_Y + 0.35, 0.35)
        : playerPos.y + 0.82;
      outTarget.set(focusX, focusY, focusZ);
    } else {
      outTarget.set(playerPos.x, playerPos.y + (boatHud ? 1.45 : 1.15), playerPos.z);
    }

    const bridgePitched = THREE.MathUtils.lerp(cameraPitch, Math.min(cameraPitch, 0.15), bridgeCamBlend);
    const effectivePitch = currentInterior
      ? cameraPitch
      : isCatchShowcase
        ? 0.24
        : isFishingCam
          ? Math.max(
              fishingRuntime.phase === 'waiting' ||
                fishingRuntime.phase === 'bite' ||
                fishingRuntime.phase === 'reeling'
                ? 0.42
                : 0.36,
              Math.min(0.62, cameraPitch),
            )
          : THREE.MathUtils.lerp(bridgePitched, 0.08, hollowLogCamBlend);
    const cosP = Math.max(0.2, Math.cos(effectivePitch));
    const sinP = Math.sin(effectivePitch);
    const fishYaw = isCatchShowcase ? playerYaw + Math.PI * 0.68 : cameraYaw;
    const hx = Math.sin(fishYaw);
    const hz = Math.cos(fishYaw);

    let targetSpringDist = baseDist;
    let camLiftY = 0;
    let effectiveCamYaw = fishYaw;

    // Helpers for solid rotated box collision & camera sightline occlusion
    const resolveSegmentVsCamBox = (
      tx: number,
      ty: number,
      tz: number,
      px: number,
      py: number,
      pz: number,
      box: CameraBoxOccluder,
      pad = 0.28,
    ): number | null => {
      const ltx = (tx - box.cx) * box.cosR - (tz - box.cz) * box.sinR;
      const ltz = (tx - box.cx) * box.sinR + (tz - box.cz) * box.cosR;
      const lpx = (px - box.cx) * box.cosR - (pz - box.cz) * box.sinR;
      const lpz = (px - box.cx) * box.sinR + (pz - box.cz) * box.cosR;
      const dx = lpx - ltx;
      const dy = py - ty;
      const dz = lpz - ltz;
      const minX = -box.halfW - pad;
      const maxX = box.halfW + pad;
      const minZ = -box.halfD - pad;
      const maxZ = box.halfD + pad;
      let tMin = 0;
      let tMax = 1;
      if (Math.abs(dx) < 1e-6) {
        if (ltx < minX || ltx > maxX) return null;
      } else {
        let t1 = (minX - ltx) / dx;
        let t2 = (maxX - ltx) / dx;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return null;
      }
      if (Math.abs(dy) < 1e-6) {
        if (ty < box.minY || ty > box.maxY + 0.35) return null;
      } else {
        let t1 = (box.minY - ty) / dy;
        let t2 = (box.maxY + 0.35 - ty) / dy;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return null;
      }
      if (Math.abs(dz) < 1e-6) {
        if (ltz < minZ || ltz > maxZ) return null;
      } else {
        let t1 = (minZ - ltz) / dz;
        let t2 = (maxZ - ltz) / dz;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tMin = Math.max(tMin, t1);
        tMax = Math.min(tMax, t2);
        if (tMin > tMax) return null;
      }
      if (tMax < 0.04 || tMin > 1) return null;
      return Math.max(0, tMin);
    };

    const findFirstCamHit = (
      tx: number,
      ty: number,
      tz: number,
      px: number,
      py: number,
      pz: number,
    ): { t: number; topY: number } | null => {
      let best: { t: number; topY: number } | null = null;
      const dx = px - tx;
      const dz = pz - tz;
      const maxHoriz = Math.hypot(dx, dz);
      const dirX = maxHoriz > 1e-5 ? dx / maxHoriz : 0;
      const dirZ = maxHoriz > 1e-5 ? dz / maxHoriz : 1;
      for (const occ of cameraOccluders) {
        const vx = occ.x - tx;
        const vz = occ.z - tz;
        const proj = vx * dirX + vz * dirZ;
        const r = occ.radius + 0.28;
        if (proj < -r || proj > maxHoriz + r) continue;
        const perpSq = vx * vx + vz * vz - proj * proj;
        if (perpSq >= r * r) continue;
        const halfChord = Math.sqrt(r * r - perpSq);
        const hEnter = proj - halfChord;
        const hExit = proj + halfChord;
        if (hExit <= 0.12 || hEnter >= maxHoriz) continue;
        const sampleT = Math.max(0, Math.min(1, maxHoriz > 1e-4 ? Math.max(0, hEnter) / maxHoriz : 0));
        const rayY = THREE.MathUtils.lerp(ty, py, sampleT);
        if (rayY > occ.topY + 0.35) continue;
        if (!best || sampleT < best.t) best = { t: sampleT, topY: occ.topY };
      }
      for (const box of cameraBoxOccluders) {
        const hitT = resolveSegmentVsCamBox(tx, ty, tz, px, py, pz, box, 0.28);
        if (hitT !== null && (!best || hitT < best.t)) {
          best = { t: hitT, topY: box.maxY };
        }
      }
      return best;
    };

    if (!currentInterior) {
      const wantHoriz = baseDist * cosP;
      const wantX = outTarget.x + hx * wantHoriz;
      const wantY = outTarget.y + baseDist * sinP;
      const wantZ = outTarget.z + hz * wantHoriz;
      const hit = findFirstCamHit(outTarget.x, outTarget.y, outTarget.z, wantX, wantY, wantZ);

      if (hit) {
        // 1. Prefer lifting gently over low roofs/mounds/porches instead of pressing camera onto bunny!
        const liftNeeded = hit.topY + 0.85 - wantY;
        if (liftNeeded > 0 && liftNeeded <= 4.8) {
          const liftedHit = findFirstCamHit(
            outTarget.x,
            outTarget.y,
            outTarget.z,
            wantX,
            wantY + liftNeeded,
            wantZ,
          );
          if (!liftedHit) {
            camLiftY = liftNeeded;
          }
        }
        // 2. Otherwise slide horizontally around the building at full comfortable distance
        if (camLiftY <= 0) {
          const yawOffsets = [0.3, -0.3, 0.62, -0.62, 0.96, -0.96, 1.32, -1.32, 1.68, -1.68];
          let foundSide = false;
          for (const off of yawOffsets) {
            const testYaw = fishYaw + off;
            const tx = outTarget.x + Math.sin(testYaw) * wantHoriz;
            const tz = outTarget.z + Math.cos(testYaw) * wantHoriz;
            if (!findFirstCamHit(outTarget.x, outTarget.y, outTarget.z, tx, wantY, tz)) {
              effectiveCamYaw = testYaw;
              foundSide = true;
              break;
            }
          }
          // 3. Last resort: pull forward slightly while keeping >= 4.2m comfortable breathing room (never inside wall!)
          if (!foundSide) {
            const safeDist = Math.max(4.2, hit.t * baseDist - 0.35);
            targetSpringDist = Math.min(targetSpringDist, safeDist);
            // If even at 4.2m it is tight, lift above roof too
            if (safeDist <= 4.3 && hit.topY - outTarget.y <= 7.5) {
              camLiftY = Math.max(0, hit.topY + 0.9 - wantY);
            }
          }
        }
      }
    }

    if (snapSpring) {
      currentSpringDist = targetSpringDist;
    } else {
      const springLambda = targetSpringDist < currentSpringDist ? 18 : 6.5;
      currentSpringDist = THREE.MathUtils.damp(currentSpringDist, targetSpringDist, springLambda, dt);
    }

    const effHx = Math.sin(effectiveCamYaw);
    const effHz = Math.cos(effectiveCamYaw);
    const horizDist = cosP * currentSpringDist;
    const vertDist = sinP * currentSpringDist + camLiftY;
    outPos.set(
      outTarget.x + effHx * horizDist,
      outTarget.y + vertDist,
      outTarget.z + effHz * horizDist,
    );

    if (currentInterior) {
      if (isGrandLodgeInteriorId(currentInterior.id)) {
        grandLodge.clampInteriorCamera(outTarget, outPos, currentInterior.id);
      } else if (currentInterior.id === BURROW_MANSION_ID) {
        burrowMansion.clampCamera(activeBurrowRoom, outTarget, outPos);
      } else {
        // Because interior walls use THREE.FrontSide facing IN, placing the camera smoothly
        // just outside a wall cleanly culls that wall and keeps the exact comfortable outdoor POV!
        const roomHalfW = (currentInterior.interiorHalfWidth ?? interiors.getRoomHalfSize()) + 0.65; // 8.5 default
        const roomHalfD = (currentInterior.interiorHalfDepth ?? interiors.getRoomHalfSize()) + 0.65;
        outPos.x = THREE.MathUtils.clamp(
          outPos.x,
          currentInterior.interiorCenterX - (roomHalfW + 2.4),
          currentInterior.interiorCenterX + (roomHalfW + 2.4),
        );
        outPos.z = THREE.MathUtils.clamp(
          outPos.z,
          currentInterior.interiorCenterZ - (roomHalfD + 2.0),
          currentInterior.interiorCenterZ + (roomHalfD + 4.4),
        );
        outPos.y = THREE.MathUtils.clamp(
          outPos.y,
          currentInterior.cameraMinY ?? 1.9,
          currentInterior.cameraMaxY ?? 5.1,
        );
      }
    } else {
      // Pass playerPos.y so being in the river underneath a bridge NEVER yanks the camera up onto the bridge deck!
      const actorSampleY = playerPos.y;
      let minCamY = getWalkableHeight(outPos.x, outPos.z, actorSampleY) + 0.65;
      // Never allow the camera to dip below the DoubleSide water surface when boating or swimming
      if (boatHud || actorSampleY <= RIVER_WATER_Y + 1.2) {
        minCamY = Math.max(minCamY, RIVER_WATER_Y + (boatHud ? 0.95 : 0.62));
      }
      for (let step = 1; step <= 4; step++) {
        const f = step / 4;
        const sx = THREE.MathUtils.lerp(outTarget.x, outPos.x, f);
        const sz = THREE.MathUtils.lerp(outTarget.z, outPos.z, f);
        const sy = THREE.MathUtils.lerp(outTarget.y, outPos.y, f);
        const groundAtSample = getWalkableHeight(sx, sz, actorSampleY) + 0.55;
        if (groundAtSample > sy) {
          minCamY = Math.max(minCamY, outTarget.y + (groundAtSample - outTarget.y) / f);
        }
      }
      if (outPos.y < minCamY) {
        outPos.y = minCamY;
      }
      // Keep camera smoothly underneath bridge arch / tunnel ceiling while staying cleanly above the water surface
      if (bridgeCamBlend > 0.04 && bridgeCeilingY < Infinity) {
        const cappedY = Math.max(RIVER_WATER_Y + 0.92, bridgeCeilingY);
        if (outPos.y > cappedY) {
          outPos.y = THREE.MathUtils.lerp(outPos.y, cappedY, bridgeCamBlend);
        }
      }
      if (boatHud && outPos.y < RIVER_WATER_Y + 0.92) {
        outPos.y = RIVER_WATER_Y + 0.92;
      }
      // Final hard guarantee: outdoor camera can NEVER sit inside any building wall/roof/porch!
      for (const box of cameraBoxOccluders) {
        const pad = 0.42;
        if (outPos.y < box.minY || outPos.y > box.maxY + 0.25) continue;
        const lx = (outPos.x - box.cx) * box.cosR - (outPos.z - box.cz) * box.sinR;
        const lz = (outPos.x - box.cx) * box.sinR + (outPos.z - box.cz) * box.cosR;
        const limX = box.halfW + pad;
        const limZ = box.halfD + pad;
        if (Math.abs(lx) < limX && Math.abs(lz) < limZ) {
          const dLeft = limX + lx;
          const dRight = limX - lx;
          const dBack = limZ + lz;
          const dFront = limZ - lz;
          const dTop = box.maxY + 0.55 - outPos.y;
          const minD = Math.min(dLeft, dRight, dBack, dFront, dTop <= 3.5 ? dTop : Infinity);
          if (minD === dTop) {
            outPos.y = box.maxY + 0.55;
          } else {
            let nlx = lx;
            let nlz = lz;
            if (minD === dLeft) nlx = -limX;
            else if (minD === dRight) nlx = limX;
            else if (minD === dBack) nlz = -limZ;
            else nlz = limZ;
            outPos.x = box.cx + nlx * box.cosR + nlz * box.sinR;
            outPos.z = box.cz - nlx * box.sinR + nlz * box.cosR;
          }
        }
      }
      for (const occ of cameraOccluders) {
        if (outPos.y > occ.topY + 0.25) continue;
        const dx = outPos.x - occ.x;
        const dz = outPos.z - occ.z;
        const d = Math.hypot(dx, dz);
        const minR = occ.radius + 0.42;
        if (d < minR) {
          if (occ.topY + 0.55 - outPos.y <= 3.5) {
            outPos.y = occ.topY + 0.55;
          } else if (d > 1e-4) {
            const k = minR / d;
            outPos.x = occ.x + dx * k;
            outPos.z = occ.z + dz * k;
          }
        }
      }
      if (!Number.isFinite(outTarget.x) || !Number.isFinite(outTarget.y) || !Number.isFinite(outTarget.z)) {
        outTarget.set(0, 1.4, 0);
      }
      if (!Number.isFinite(outPos.x) || !Number.isFinite(outPos.y) || !Number.isFinite(outPos.z)) {
        outPos.set(outTarget.x, Math.max(RIVER_WATER_Y + 3.2, outTarget.y + 2.5), outTarget.z + 7.5);
      }
    }
  };

  const resolveCircleVsStaticBox = (pos: THREE.Vector3, radius: number, box: StaticBoxCollider) => {
    // Allow walking/landing cleanly over low garden benches/firewood racks when jumping high above them
    if (box.height !== undefined) {
      const groundAtBox = getTerrainHeight(box.cx, box.cz);
      if (pos.y > groundAtBox + box.height + 0.15) return;
    }
    const dx = pos.x - box.cx;
    const dz = pos.z - box.cz;
    const lx = dx * box.cosR - dz * box.sinR;
    const lz = dx * box.sinR + dz * box.cosR;
    const clampedX = Math.max(-box.halfW, Math.min(box.halfW, lx));
    const clampedZ = Math.max(-box.halfD, Math.min(box.halfD, lz));
    const ex = lx - clampedX;
    const ez = lz - clampedZ;
    const distSq = ex * ex + ez * ez;
    if (distSq >= radius * radius) return;
    let nlx = lx;
    let nlz = lz;
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const push = (radius - dist) / dist;
      nlx = lx + ex * push;
      nlz = lz + ez * push;
    } else {
      const dL = box.halfW + lx;
      const dR = box.halfW - lx;
      const dB = box.halfD + lz;
      const dF = box.halfD - lz;
      const m = Math.min(dL, dR, dB, dF);
      if (m === dL) nlx = -box.halfW - radius;
      else if (m === dR) nlx = box.halfW + radius;
      else if (m === dB) nlz = -box.halfD - radius;
      else nlz = box.halfD + radius;
    }
    pos.x = box.cx + nlx * box.cosR + nlz * box.sinR;
    pos.z = box.cz - nlx * box.sinR + nlz * box.cosR;
  };

  const isOutdoorSpotClear = (x: number, z: number, pad = 0.65): boolean => {
    if (getStreamDepth(x, z) > 0.18 || getPondOffset(x, z) < -0.22) return false;
    for (const col of WORLD_LAYOUT.colliders) {
      if (col.jumpable && col.radius <= 0.6) continue;
      if (Math.hypot(x - col.x, z - col.z) < col.radius + pad) return false;
    }
    for (const col of builtProjectColliders) {
      if (Math.hypot(x - col.x, z - col.z) < col.radius + pad) return false;
    }
    for (const box of WORLD_LAYOUT.boxColliders) {
      const lx = (x - box.cx) * box.cosR - (z - box.cz) * box.sinR;
      const lz = (x - box.cx) * box.sinR + (z - box.cz) * box.cosR;
      if (Math.abs(lx) < box.halfW + pad && Math.abs(lz) < box.halfD + pad) return false;
    }
    return true;
  };

  const isCameraSpotOutsideBuildings = (cx: number, cy: number, cz: number, pad = 0.45): boolean => {
    for (const box of cameraBoxOccluders) {
      if (cy < box.minY || cy > box.maxY + 0.1) continue;
      const lx = (cx - box.cx) * box.cosR - (cz - box.cz) * box.sinR;
      const lz = (cx - box.cx) * box.sinR + (cz - box.cz) * box.cosR;
      if (Math.abs(lx) < box.halfW + pad && Math.abs(lz) < box.halfD + pad) return false;
    }
    for (const occ of cameraOccluders) {
      if (cy > occ.topY + 0.1) continue;
      if (Math.hypot(cx - occ.x, cz - occ.z) < occ.radius + pad) return false;
    }
    return true;
  };

  const findSafeOutdoorExitPos = (door: HouseDoorDef): { x: number; z: number; yaw: number } => {
    const horizCamDist = Math.cos(0.12) * cameraDistance;
    // Lodge: steps end at local z=24.2 (7.6m past door mat 16.6) -> land on flat plaza at >= 8.8m!
    // Burrow: >= 7.5m from door mat (places camera ~8.7m outside burrow center, well clear of porch!).
    // All other buildings: >= 7.0m from door mat (always >= cameraDistance + 1 from outer wall!).
    const baseDist =
      door.id === GRAND_LODGE_ID
        ? Math.max(16.2, horizCamDist + 8.6)
        : door.id === BURROW_MANSION_ID
          ? Math.max(7.5, horizCamDist + 0.15)
          : Math.max(7.0, horizCamDist - 0.35);
    const distSteps = [baseDist, baseDist + 0.85, baseDist + 1.8, baseDist + 2.8, baseDist + 3.8];
    const yawOffsets = [0, 0.16, -0.16, 0.32, -0.32, 0.5, -0.5];
    for (const d of distSteps) {
      for (const yo of yawOffsets) {
        const yaw = door.outsideYaw + yo;
        const fx = Math.sin(yaw);
        const fz = Math.cos(yaw);
        const ex = door.outsideX + fx * d;
        const ez = door.outsideZ + fz * d;
        if (!isOutdoorSpotClear(ex, ez, 0.65)) continue;
        const ey = getGroundY(ex, ez);
        const camX = ex - fx * horizCamDist;
        const camZ = ez - fz * horizCamDist;
        const camY = ey + 1.15 + Math.sin(0.12) * cameraDistance;
        if (!isCameraSpotOutsideBuildings(camX, camY, camZ, 0.45)) continue;
        return { x: ex, z: ez, yaw: door.outsideYaw };
      }
    }
    const fallbackDist = baseDist + 0.8;
    return {
      x: door.outsideX + Math.sin(door.outsideYaw) * fallbackDist,
      z: door.outsideZ + Math.cos(door.outsideYaw) * fallbackDist,
      yaw: door.outsideYaw,
    };
  };

  const performEnterHouse = (door: HouseDoorDef) => {
    currentInterior = door;
    if (door.id === BURROW_MANSION_ID) {
      activeBurrowRoom = 'grand_hall';
    }
    activeChatNpcId = null;
    babyBunnies.settleFollowingToVillage();
    callbacks.onNpcChat?.(null);
    doorCooldown = 0.65;
    doorDwellTimer = 0;
    disarmedDoorId = door.id;
    manualLookCooldown = 0.5;
    worldEnv.setDoorOpen(door.id, 0);
    if (door.id === GRAND_LODGE_ID) grandLodge.setDoorOpen(0);
    animatingDoorId = null;
    scene.background = getInteriorBgFor(door.id);
    scene.fog = getInteriorFogFor(door.id);
    setWorldVisibility(door.id);
    interiors.update(simElapsed, saveState.completedQuests);
    playerPos.set(
      door.spawnX,
      getGroundY(door.spawnX, door.spawnZ, door.floorHeight ?? 0),
      door.spawnZ,
    );
    playerYaw = Math.PI;
    targetCameraYaw = 0;
    cameraYaw = 0;
    chaseStrength = 0;
    autoCamVel = 0;
    backWalkTimer = 0;
    cameraPitch = 0.32;
    verticalVel = 0;
    isGrounded = true;
    bunny.root.position.copy(playerPos);
    bunny.root.rotation.y = playerYaw;
    computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
    camera.position.copy(_desiredCamPos);
    camera.lookAt(_camTarget);
    persistProgress(false);
  };

  const performBurrowRoomTransition = (
    targetRoomId: BurrowRoomId,
    returningFrom?: BurrowRoomId,
  ) => {
    activeBurrowRoom = targetRoomId;
    doorCooldown = 0.55;
    doorDwellTimer = 0;
    disarmedDoorId = targetRoomId === 'grand_hall' ? returningFrom ?? 'grand_hall' : targetRoomId;
    manualLookCooldown = 0.35;
    setWorldVisibility(BURROW_MANSION_ID);
    if (targetRoomId === 'grand_hall' && returningFrom) {
      const arch = burrowMansion.getArchwayForRoom(returningFrom);
      if (arch) {
        playerPos.set(arch.returnSpawnX, 0, arch.returnSpawnZ);
        playerYaw = arch.hallYaw;
        targetCameraYaw = arch.hallYaw + Math.PI;
        cameraYaw = targetCameraYaw;
      } else {
        const sp = burrowMansion.getRoomSpawn('grand_hall');
        playerPos.set(sp.x, sp.y, sp.z);
        playerYaw = sp.yaw;
        targetCameraYaw = 0;
        cameraYaw = 0;
      }
    } else {
      const sp = burrowMansion.getRoomSpawn(targetRoomId);
      playerPos.set(sp.x, getGroundY(sp.x, sp.z, sp.y), sp.z);
      playerYaw = sp.yaw;
      targetCameraYaw = 0;
      cameraYaw = 0;
    }
    chaseStrength = 0;
    autoCamVel = 0;
    backWalkTimer = 0;
    cameraPitch = 0.32;
    verticalVel = 0;
    isGrounded = true;
    bunny.root.position.copy(playerPos);
    bunny.root.rotation.y = playerYaw;
    computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
    camera.position.copy(_desiredCamPos);
    camera.lookAt(_camTarget);
    persistProgress(false);
  };

  const startBurrowRoomTransition = (
    targetRoomId: BurrowRoomId,
    returningFrom?: BurrowRoomId,
  ) => {
    if (pendingDoorAction || burrowMansion.isDigging()) return;
    doorDwellTimer = 0;
    pendingDoorAction = { type: 'burrow_room', targetRoomId, returningFrom };
    doorFadeTimer = 0.24;
    bunnyAudio.playDoorTransition(targetRoomId !== 'grand_hall');
    callbacks.onDoorTransition?.(true);
  };

  const tryDigBurrowRoom = (roomId: BurrowDiggableRoomId) => {
    if (burrowMansion.isDigging()) return;
    if (saveState.burrow.dugRooms.includes(roomId)) {
      startBurrowRoomTransition(roomId);
      return;
    }
    const rDef = BURROW_ROOMS[roomId];
    const cost = rDef.cost;
    if (!cost) return;
    const needCarrots = Math.max(0, cost.carrots - saveState.carrots);
    const needGold = Math.max(0, (cost.goldenCarrots ?? 0) - saveState.goldenCarrots);
    if (needCarrots > 0 || needGold > 0) {
      const missingParts: string[] = [];
      if (needCarrots > 0) missingParts.push(`${needCarrots} more carrot${needCarrots === 1 ? '' : 's'}`);
      if (needGold > 0) missingParts.push(`${needGold} more golden carrot${needGold === 1 ? '' : 's'}`);
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: `${rDef.name} Locked`,
        subtitle: `Need ${missingParts.join(' & ')} to dig out!`,
      });
      return;
    }
    // Pay and play dig-out celebration!
    saveState.carrots -= cost.carrots;
    if (cost.goldenCarrots) saveState.goldenCarrots -= cost.goldenCarrots;
    saveState.burrow.dugRooms.push(roomId);
    bunny.triggerActionAnim('garden');
    bunnyAudio.playHop(true);
    emitToast({
      kind: 'quest',
      title: `Digging ${rDef.name}...`,
      subtitle: 'Dirt flies as the hidden archway opens!',
    });
    burrowMansion.triggerDigAnimation(roomId, () => {
      bunnyAudio.playQuestComplete();
      awardXp(45, true);
      awardScore(140);
      emitToast({
        kind: 'discovery',
        title: `${rDef.name} Revealed!`,
        subtitle: 'Open forever! Step through the archway to explore.',
      });
      const signatureItem = getDigRoomRewardItem(roomId);
      if (signatureItem && !saveState.decor.ownedItemIds.includes(signatureItem.id)) {
        grantSpecificDecorItem(signatureItem, `Digging ${rDef.name}`);
      } else {
        grantRandomDecorFind(`Digging ${rDef.name}`, 1, 'digging');
      }
      persistProgress(true);
      pushHudSnapshot(false);
    });
    persistProgress(true);
    pushHudSnapshot(false);
  };

  const performExitHouse = () => {
    if (!currentInterior) return;
    const door = currentInterior;
    const parentDoor = door.parentInteriorId
      ? HOUSE_DOORS.find((d) => d.id === door.parentInteriorId) ?? null
      : null;
    if (parentDoor) {
      currentInterior = parentDoor;
      doorCooldown = 0.65;
      doorDwellTimer = 0;
      disarmedDoorId = door.id;
      manualLookCooldown = 0.4;
      scene.background = getInteriorBgFor(parentDoor.id);
      scene.fog = getInteriorFogFor(parentDoor.id);
      setWorldVisibility(parentDoor.id);
      interiors.update(simElapsed, saveState.completedQuests);
      const retX = door.outsideX + Math.sin(door.outsideYaw) * 3.2;
      const retZ = door.outsideZ + Math.cos(door.outsideYaw) * 3.2;
      const retY = door.outsideY ?? 0;
      playerPos.set(retX, getGroundY(retX, retZ, retY), retZ);
      playerYaw = door.outsideYaw;
      targetCameraYaw = door.outsideYaw + Math.PI;
      cameraYaw = door.outsideYaw + Math.PI;
      chaseStrength = 0;
      autoCamVel = 0;
      backWalkTimer = 0;
      cameraPitch = 0.32;
      verticalVel = 0;
      isGrounded = true;
      bunny.root.position.copy(playerPos);
      bunny.root.rotation.y = playerYaw;
      computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
      camera.position.copy(_desiredCamPos);
      camera.lookAt(_camTarget);
      persistProgress(false);
      return;
    }
    currentInterior = null;
    doorCooldown = 0.65;
    doorDwellTimer = 0;
    disarmedDoorId = door.id;
    manualLookCooldown = 0.5;
    worldEnv.setDoorOpen(door.id, 0);
    if (door.id === GRAND_LODGE_ID) grandLodge.setDoorOpen(0);
    animatingDoorId = null;
    scene.background = skyColor;
    scene.fog = outdoorFog;
    setWorldVisibility(null);
    const exitPos = findSafeOutdoorExitPos(door);
    playerPos.set(exitPos.x, getGroundY(exitPos.x, exitPos.z), exitPos.z);
    playerYaw = exitPos.yaw;
    targetCameraYaw = exitPos.yaw + Math.PI;
    cameraYaw = exitPos.yaw + Math.PI;
    chaseStrength = 0;
    autoCamVel = 0;
    backWalkTimer = 0;
    // LOCKED: do not change unless Carolyn asks for this by name.
    cameraPitch = 0.12;
    verticalVel = 0;
    isGrounded = true;
    bunny.root.position.copy(playerPos);
    bunny.root.rotation.y = playerYaw;
    computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
    camera.position.copy(_desiredCamPos);
    camera.lookAt(_camTarget);
    persistProgress(false);
  };

  const startEnterHouse = (door: HouseDoorDef) => {
    if (pendingDoorAction || doorHoldFrames > 0) return;
    doorDwellTimer = 0;
    pendingDoorAction = { type: 'enter', door };
    animatingDoorId = door.id;
    doorFadeTimer = 0.24;
    bunnyAudio.playDoorTransition(true);
    callbacks.onDoorTransition?.(true);
  };

  const startExitHouse = () => {
    if (!currentInterior || pendingDoorAction || doorHoldFrames > 0) return;
    doorDwellTimer = 0;
    pendingDoorAction = { type: 'exit' };
    doorFadeTimer = 0.24;
    bunnyAudio.playDoorTransition(false);
    callbacks.onDoorTransition?.(true);
  };

  const GARDEN_QUEST_IDS = new Set([
    'garden_first_carrot',
    'garden_harvest_10',
    'garden_giant_crop',
  ]);

  const CROP_RARITY_RANK: Record<GardenSeedId, number> = {
    clover: 1,
    carrot: 2,
    berry: 3,
    sunflower: 4,
    golden_carrot: 5,
  };

  const getBestCropRank = (label: string | null): number => {
    if (!label) return 0;
    const isGiant = label.startsWith('Giant ');
    let base = 1;
    if (label.includes('Golden Carrot')) base = 5;
    else if (label.includes('Sunflower')) base = 4;
    else if (label.includes('Wild Berry')) base = 3;
    else if (label.includes('Carrot')) base = 2;
    else if (label.includes('Clover')) base = 1;
    return base + (isGiant ? 10 : 0);
  };

  const completeGardenQuest = (
    questId: 'garden_first_carrot' | 'garden_harvest_10' | 'garden_giant_crop',
    bonusGoldenSeeds: number,
  ): boolean => {
    if (saveState.completedQuests.includes(questId)) return false;
    const q = QUESTS.find((item) => item.id === questId);
    if (!q) return false;
    saveState.completedQuests.push(questId);
    markMilestone('quest_complete');
    if (saveState.trackedGoalId === questId) {
      saveState.trackedGoalId = null;
    }
    saveState.garden.seeds.golden_carrot =
      (saveState.garden.seeds.golden_carrot ?? 0) + bonusGoldenSeeds;
    awardScore(q.scoreReward);
    const leveledUp = awardXp(q.xpReward, true);
    bunnyAudio.playQuestComplete();
    emitToast({
      kind: 'quest',
      title: leveledUp ? `${q.title} · Level ${saveState.level}!` : `Quest Complete: ${q.title}`,
      subtitle: `${q.completionMessage} (+${q.xpReward} XP)`,
    });
    return true;
  };

  const plantGardenSeed = (patchId: number, seedId: GardenSeedId): boolean => {
    if (patchId < 0 || patchId >= saveState.garden.unlockedPatches) return false;
    const patch = saveState.garden.patches[patchId];
    if (!patch || patch.seed !== null) return false;
    const owned = saveState.garden.seeds[seedId] ?? 0;
    if (owned < 1) return false;

    const def = GARDEN_SEEDS[seedId];
    const nowMs = Date.now();
    saveState.garden.seeds[seedId] = owned - 1;
    if (seedId === 'carrot') {
      saveState.garden.plantedFirstCarrot = true;
    }
    saveState.garden.patches[patchId] = {
      id: patchId,
      seed: seedId,
      plantedAt: nowMs,
      watered: false,
    };
    burrowGarden.syncState(saveState.garden, nowMs);
    bunny.triggerActionAnim('garden');
    bunnyAudio.playCozyChime();
    const pPos = getPatchWorldPos(patchId);
    collectibles.spawnEffectBurst(
      pPos.x,
      getTerrainHeight(pPos.x, pPos.z) + 0.45,
      pPos.z,
      'clover',
      10,
    );

    const triggeredQuest =
      seedId === 'carrot' ? completeGardenQuest('garden_first_carrot', 1) : false;
    if (!triggeredQuest) {
      emitToast({
        kind: 'clover',
        title: `Planted ${def.shortName}!`,
        subtitle: `Ready in ${formatGardenTimer(def.growDurationSec)} · Water for +25% yield!`,
      });
    }
    persistProgress(true);
    pushHudSnapshot(false);
    return true;
  };

  const waterGardenPatch = (patchId: number): boolean => {
    if (patchId < 0 || patchId >= saveState.garden.unlockedPatches) return false;
    const patch = saveState.garden.patches[patchId];
    if (!patch || !patch.seed || patch.watered) return false;
    const nowMs = Date.now();
    const status = getPatchGrowthStatus(patch, nowMs);
    if (status.isReady) return false;

    patch.watered = true;
    burrowGarden.syncState(saveState.garden, nowMs);
    bunny.triggerActionAnim('garden');
    bunnyAudio.playSplash();
    const pPos = getPatchWorldPos(patchId);
    const py = getTerrainHeight(pPos.x, pPos.z);
    reactiveWorld.spawnWaterRipple(pPos.x, py + 0.24, pPos.z, 1.05);
    collectibles.spawnEffectBurst(pPos.x, py + 0.55, pPos.z, 'clover', 10);

    const def = GARDEN_SEEDS[patch.seed];
    emitToast({
      kind: 'info',
      title: `Watered ${def.shortName}!`,
      subtitle: `+25% harvest bonus · ${formatGardenTimer(status.remainingSec)} left`,
    });
    persistProgress(true);
    pushHudSnapshot(false);
    return true;
  };

  const harvestGardenPatch = (patchId: number): boolean => {
    if (patchId < 0 || patchId >= saveState.garden.unlockedPatches) return false;
    const patch = saveState.garden.patches[patchId];
    if (!patch || !patch.seed) return false;
    const nowMs = Date.now();
    const status = getPatchGrowthStatus(patch, nowMs);
    if (!status.isReady) return false;

    const seedId = patch.seed;
    const def = GARDEN_SEEDS[seedId];
    const yieldRange: Record<GardenSeedId, [number, number]> = {
      carrot: [3, 5],
      berry: [3, 3],
      clover: [1, 1],
      sunflower: [1, 1],
      golden_carrot: [1, 1],
    };
    const [minYield, maxYield] = yieldRange[seedId];
    const baseYield =
      minYield === maxYield
        ? minYield
        : minYield + Math.floor(Math.random() * (maxYield - minYield + 1));

    // Watering once gives +25% yield (for single-yield crops, +25% XP & 25% chance of bonus +1!)
    let qty = baseYield;
    let xpGain = def.xpReward;
    if (patch.watered) {
      if (baseYield >= 2) {
        qty = Math.max(baseYield + 1, Math.round(baseYield * 1.25));
      } else if (Math.random() < 0.25) {
        qty = baseYield + 1;
      }
      xpGain = Math.round(xpGain * 1.25);
    }

    // 10% Giant Harvest luck: 2x yield + 2x XP + big celebration toast!
    const isGiant = Math.random() < 0.1;
    if (isGiant) {
      qty *= 2;
      xpGain *= 2;
    }

    let rewardLabel = '';
    if (seedId === 'carrot') {
      saveState.carrots += qty;
      rewardLabel = `+${qty} Carrots`;
    } else if (seedId === 'berry') {
      saveState.berries += qty;
      rewardLabel = `+${qty} Wild ${qty === 1 ? 'Berry' : 'Berries'}`;
    } else if (seedId === 'clover') {
      saveState.clovers += qty;
      rewardLabel = `+${qty} Lucky ${qty === 1 ? 'Clover' : 'Clovers'}`;
    } else if (seedId === 'golden_carrot') {
      saveState.goldenCarrots += qty;
      rewardLabel = `+${qty} Golden ${qty === 1 ? 'Carrot' : 'Carrots'}`;
    } else {
      const bloomCarrots = qty * 22;
      saveState.carrots += bloomCarrots;
      rewardLabel = `+${bloomCarrots} Carrots (${qty} ${qty === 1 ? 'Sunflower' : 'Sunflowers'})`;
    }

    const prevGardenLvl = getGardenLevelInfo(saveState.garden.totalHarvests).level;
    saveState.garden.patches[patchId] = {
      id: patchId,
      seed: null,
      plantedAt: 0,
      watered: false,
    };
    saveState.garden.totalHarvests += 1;
    if (isGiant) {
      saveState.garden.giantHarvests += 1;
    }

    const cropTitle = `${isGiant ? 'Giant ' : ''}${def.shortName}`;
    const candidateRank = CROP_RARITY_RANK[seedId] + (isGiant ? 10 : 0);
    if (candidateRank > getBestCropRank(saveState.garden.bestCropLabel)) {
      saveState.garden.bestCropLabel = cropTitle;
    }

    const nextGardenInfo = getGardenLevelInfo(saveState.garden.totalHarvests);
    const gardenLeveledUp = nextGardenInfo.level > prevGardenLvl;

    const scorePts = Math.round(xpGain * 2.5);
    awardScore(scorePts);
    awardXp(xpGain, true);
    burrowGarden.syncState(saveState.garden, nowMs);

    bunny.triggerActionAnim('wish');
    const pPos = getPatchWorldPos(patchId);
    const py = getTerrainHeight(pPos.x, pPos.z);
    collectibles.spawnEffectBurst(
      pPos.x,
      py + 0.55,
      pPos.z,
      isGiant || seedId === 'golden_carrot' ? 'golden_carrot' : 'clover',
      isGiant ? 28 : 16,
    );

    if (isGiant) {
      bunnyAudio.playRescueChime();
    } else if (seedId === 'golden_carrot' || seedId === 'sunflower') {
      bunnyAudio.playGoldenCollect();
    } else {
      bunnyAudio.playCarrotCollect();
    }

    // Check Garden quests first (so rare Golden Carrot Seed rewards shine!)
    let specialToastFired = false;
    if (isGiant) {
      const qDone = completeGardenQuest('garden_giant_crop', 2);
      if (qDone) {
        specialToastFired = true;
      } else {
        emitToast({
          kind: 'rescue',
          title: `GIANT ${def.shortName.toUpperCase()}! ${rewardLabel}!`,
          subtitle: `2× Giant Harvest · +${xpGain} XP · +${scorePts} pts!`,
        });
        specialToastFired = true;
      }
    }
    if (saveState.garden.totalHarvests >= 10) {
      const q10 = completeGardenQuest('garden_harvest_10', 2);
      if (q10) specialToastFired = true;
    }

    if (!specialToastFired && gardenLeveledUp) {
      const unlockNote =
        nextGardenInfo.level === 2
          ? 'Wild Berry Seeds unlocked at Oliver’s Stall!'
          : nextGardenInfo.level === 3
            ? 'Sunflower Seeds unlocked at Oliver’s Stall!'
            : nextGardenInfo.level === 5
              ? 'Cozy Bunny Scarecrow now guards your garden!'
              : `${rewardLabel} · +${xpGain} XP`;
      emitToast({
        kind: 'level',
        title: `Garden Level ${nextGardenInfo.level}! (${nextGardenInfo.title})`,
        subtitle: unlockNote,
      });
      specialToastFired = true;
    }

    if (!specialToastFired) {
      emitToast({
        kind: seedId === 'golden_carrot' ? 'golden' : seedId === 'berry' ? 'berry' : 'carrot',
        title: `${rewardLabel} (+${xpGain} XP)`,
        subtitle: patch.watered ? `Watered +25% bonus · +${scorePts} pts` : `+${scorePts} pts`,
      });
    }

    grantRandomDecorFind(
      isGiant ? 'Giant Garden Harvest' : 'Burrow Garden',
      isGiant || seedId === 'golden_carrot' ? 0.85 : 0.3,
      'garden',
    );

    persistProgress(true);
    pushHudSnapshot(false);
    return true;
  };

  const buyGardenSeed = (seedId: GardenSeedId, qty = 1): boolean => {
    const def = GARDEN_SEEDS[seedId];
    if (!def || def.costCarrots === null) return false;
    const count = Math.max(1, Math.min(20, Math.floor(qty)));
    const gardenLvl = getGardenLevelInfo(saveState.garden.totalHarvests).level;
    if (gardenLvl < def.unlockGardenLevel) return false;
    const totalCost = def.costCarrots * count;
    if (saveState.carrots < totalCost) return false;

    saveState.carrots -= totalCost;
    saveState.garden.seeds[seedId] = (saveState.garden.seeds[seedId] ?? 0) + count;
    bunnyAudio.playUnlock();
    emitToast({
      kind: 'clover',
      title: `Bought ${count}× ${def.name}!`,
      subtitle: `Head to Your Burrow Garden to plant`,
    });
    persistProgress(true);
    pushHudSnapshot(false);
    return true;
  };

  const unlockGardenPatches = (): boolean => {
    if (saveState.garden.unlockedPatches >= GARDEN_MAX_PATCHES) return false;
    if (saveState.carrots < GARDEN_PATCH_UNLOCK_COST) {
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: 'Need 150 Carrots',
        subtitle: `Collect ${GARDEN_PATCH_UNLOCK_COST - saveState.carrots} more carrots to unlock +3 patches!`,
      });
      return false;
    }

    saveState.carrots -= GARDEN_PATCH_UNLOCK_COST;
    saveState.garden.unlockedPatches = Math.min(
      GARDEN_MAX_PATCHES,
      saveState.garden.unlockedPatches + 3,
    );
    const nowMs = Date.now();
    burrowGarden.syncState(saveState.garden, nowMs);
    bunny.triggerActionAnim('wish');
    bunnyAudio.playRescueChime();
    collectibles.spawnEffectBurst(
      GARDEN_CENTER.x,
      getTerrainHeight(GARDEN_CENTER.x, GARDEN_CENTER.z) + 1.1,
      GARDEN_CENTER.z,
      'golden_carrot',
      22,
    );
    emitToast({
      kind: 'quest',
      title: `Garden Expanded! (${saveState.garden.unlockedPatches}/${GARDEN_MAX_PATCHES} Patches)`,
      subtitle: '+3 fresh soil beds unlocked beside Your Home Burrow!',
    });
    persistProgress(true);
    pushHudSnapshot(false);
    return true;
  };

  const interactWithGardenPatch = (patchId: number) => {
    if (patchId >= saveState.garden.unlockedPatches) {
      unlockGardenPatches();
      return;
    }
    const patch = saveState.garden.patches[patchId];
    if (!patch || !patch.seed) {
      bunnyAudio.playInteract();
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      if (callbacks.onOpenGardenPatch) {
        callbacks.onOpenGardenPatch(patchId);
      } else {
        callbacks.onShortcut('garden');
      }
      return;
    }
    const status = getPatchGrowthStatus(patch, Date.now());
    if (status.isReady) {
      harvestGardenPatch(patchId);
    } else if (!patch.watered) {
      waterGardenPatch(patchId);
    } else {
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: `${GARDEN_SEEDS[patch.seed].name} Growing`,
        subtitle: `Already watered (+25% bonus) · Ready in ${formatGardenTimer(status.remainingSec)}`,
      });
    }
  };

  const findNearbyQuest = (): CountrysideQuestDef | null => {
    if (currentInterior) {
      const q = QUESTS.find(
        (item) =>
          item.interiorId === currentInterior!.id &&
          !saveState.completedQuests.includes(item.id),
      );
      if (q) {
        const sx = q.stationX ?? currentInterior.interiorCenterX;
        const sz = q.stationZ ?? currentInterior.interiorCenterZ - 1.5;
        if (Math.hypot(playerPos.x - sx, playerPos.z - sz) <= 4.6) {
          return q;
        }
      }
      return null;
    }

    for (const q of QUESTS) {
      if (
        q.interiorId ||
        q.autoCompleteOnBabies ||
        q.autoCompleteOnCostumes ||
        GARDEN_QUEST_IDS.has(q.id) ||
        saveState.completedQuests.includes(q.id)
      ) {
        continue;
      }
      if (q.minRescuedBabies && saveState.rescuedBabies.length < q.minRescuedBabies) {
        continue;
      }
      if (Math.hypot(playerPos.x - q.targetX, playerPos.z - q.targetZ) <= 6.8) {
        return q;
      }
    }
    return null;
  };

  const completeQuest = (q: CountrysideQuestDef) => {
    if (!canAffordCost(q.cost)) {
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: q.actionLabel,
        subtitle: getMissingCostText(q.cost),
      });
      return;
    }

    spendCost(q.cost);
    saveState.completedQuests.push(q.id);
    markMilestone('quest_complete');
    if (saveState.trackedGoalId === q.id) {
      saveState.trackedGoalId = null;
    }
    worldEnv.setCompletedQuests(saveState.completedQuests);
    bunny.triggerActionAnim(q.animKind);

    if (q.id === 'hilltop_bell' || q.id === 'ridge_crystals') {
      bunnyAudio.playBell();
    } else {
      bunnyAudio.playQuestComplete();
    }
    collectibles.spawnEffectBurst(playerPos.x, playerPos.y + 0.6, playerPos.z, 'golden_carrot', 22);
    const stX = q.interiorId ? (q.stationX ?? playerPos.x) : q.targetX;
    const stZ = q.interiorId ? (q.stationZ ?? playerPos.z) : q.targetZ;
    const stY = q.interiorId ? 1.1 : getWalkableHeight(stX, stZ) + 1.1;
    collectibles.spawnEffectBurst(stX, stY, stZ, 'clover', 14);
    awardScore(q.scoreReward);
    const leveledUp = awardXp(q.xpReward, true);
    emitToast({
      kind: 'quest',
      title: leveledUp ? `${q.title} · Level ${saveState.level}!` : `${q.title} Complete!`,
      subtitle: `${q.completionMessage} (+${q.xpReward} XP · +${q.scoreReward} pts)`,
    });
    recordCompletedActivity('quest', `auto_quest_${q.id}`);
    persistProgress(true);
  };

  const buildDeliveryPropList = (cost: QuestCost): CollectibleType[] => {
    const out: CollectibleType[] = [];
    const pushSome = (kind: CollectibleType, count?: number) => {
      const n = Math.min(4, count ?? 0);
      for (let i = 0; i < n; i++) out.push(kind);
    };
    pushSome('golden_carrot', cost.goldenCarrots);
    pushSome('clover', cost.clovers);
    pushSome('berry', cost.berries);
    pushSome('mushroom', cost.mushrooms);
    pushSome('carrot', cost.carrots);
    return out.slice(0, 10);
  };

  const openOrderBoard = () => {
    bunnyAudio.playInteract();
    if (document.pointerLockElement === renderer.domElement) {
      document.exitPointerLock();
    }
    callbacks.onShortcut('orders');
  };

  const completeOrder = (order: CountrysideOrder): boolean => {
    if (!canAffordCost(order.cost)) {
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: order.title,
        subtitle: getMissingCostText(order.cost),
      });
      return false;
    }
    spendCost(order.cost);
    saveState.ordersCompleted += 1;
    saveState.activeOrder = createOrderForIndex(saveState.ordersCompleted);
    if (saveState.trackedGoalId === 'active_order') {
      saveState.trackedGoalId = null;
    }
    // Face the Order Board and toss the physical goods into the woven delivery basket!
    playerYaw = Math.atan2(ORDER_BOARD_POS.x - playerPos.x, ORDER_BOARD_POS.z - playerPos.z);
    bunny.triggerActionAnim('restock');
    bunnyAudio.playOrderDelivered();
    worldEnv.playOrderDeliveryExchange(playerPos, buildDeliveryPropList(order.cost));
    npcs.cheerForOrder(order.requester, ORDER_BOARD_POS.x, ORDER_BOARD_POS.z);
    collectibles.spawnEffectBurst(ORDER_BOARD_POS.x, playerPos.y + 0.7, ORDER_BOARD_POS.z, 'golden_carrot', 14);
    const patioLvl = saveState.builtProjects.includes('bakery_patio')
      ? Math.max(1, saveState.projectLevels?.bakery_patio ?? 1)
      : 0;
    const patioMult = patioLvl > 0 ? 1.15 + patioLvl * 0.1 : 1.0;
    const xpEarned = Math.round(order.xpReward * patioMult);
    const scoreEarned = Math.round(order.scoreReward * patioMult);
    if (saveState.builtProjects.includes('butterfly_garden')) {
      if (saveState.ordersCompleted % 2 === 0) saveState.clovers += 1;
      else saveState.berries += 1;
    }
    awardScore(scoreEarned);
    const leveledUp = awardXp(xpEarned, true);
    emitToast({
      kind: 'quest',
      title: leveledUp
        ? `Order Delivered! · Level ${saveState.level}!`
        : `${order.title} Delivered!`,
      subtitle: `+${xpEarned} XP · +${scoreEarned} pts · Fresh slip pinned!`,
    });
    recordCompletedActivity('order', `auto_order_${order.id}`);
    awardDecorFromSource('orders');
    persistProgress(true);
    pushHudSnapshot(false);
    return true;
  };

  const deliverAllReadyOrders = (): { count: number; xp: number; score: number } => {
    const currentChoices = createOrderBoardChoices(saveState.ordersCompleted);
    const patioLvl = saveState.builtProjects.includes('bakery_patio')
      ? Math.max(1, saveState.projectLevels?.bakery_patio ?? 1)
      : 0;
    const patioMult = patioLvl > 0 ? 1.15 + patioLvl * 0.1 : 1.0;
    let count = 0;
    let totalXp = 0;
    let totalScore = 0;
    const deliveredProps: CollectibleType[] = [];
    let lastRequester = '';

    for (const order of currentChoices) {
      if (!canAffordCost(order.cost)) continue;
      spendCost(order.cost);
      saveState.ordersCompleted += 1;
      count += 1;
      totalXp += Math.round(order.xpReward * patioMult);
      totalScore += Math.round(order.scoreReward * patioMult);
      if (saveState.builtProjects.includes('butterfly_garden')) {
        if (saveState.ordersCompleted % 2 === 0) saveState.clovers += 1;
        else saveState.berries += 1;
      }
      lastRequester = order.requester;
      for (const prop of buildDeliveryPropList(order.cost)) {
        if (deliveredProps.length < 14) deliveredProps.push(prop);
      }
    }

    if (count === 0) {
      bunnyAudio.playInteract();
      return { count: 0, xp: 0, score: 0 };
    }

    saveState.activeOrder = createOrderForIndex(saveState.ordersCompleted);
    if (saveState.trackedGoalId === 'active_order') {
      saveState.trackedGoalId = null;
    }

    playerYaw = Math.atan2(ORDER_BOARD_POS.x - playerPos.x, ORDER_BOARD_POS.z - playerPos.z);
    bunny.triggerActionAnim('restock');
    bunnyAudio.playOrderDelivered();
    worldEnv.playOrderDeliveryExchange(playerPos, deliveredProps);
    if (lastRequester) {
      npcs.cheerForOrder(lastRequester, ORDER_BOARD_POS.x, ORDER_BOARD_POS.z);
    }
    collectibles.spawnEffectBurst(
      ORDER_BOARD_POS.x,
      playerPos.y + 0.85,
      ORDER_BOARD_POS.z,
      'golden_carrot',
      22,
    );
    awardScore(totalScore);
    const leveledUp = awardXp(totalXp, true);
    emitToast({
      kind: 'quest',
      title: leveledUp
        ? `Delivered ${count} Orders! · Level ${saveState.level}!`
        : `Delivered ${count} ${count === 1 ? 'Order' : 'Orders'}!`,
      subtitle: `+${totalXp} XP · +${totalScore} pts · Fresh slips pinned!`,
    });
    recordCompletedActivity('order', 'active_order');
    persistProgress(true);
    pushHudSnapshot(false);
    return { count, xp: totalXp, score: totalScore };
  };

  const selectActiveOrder = (order: CountrysideOrder) => {
    saveState.activeOrder = { ...order, cost: { ...order.cost } };
    saveState.trackedGoalId = 'active_order';
    persistProgress(false);
    pushHudSnapshot(false);
  };

  const regrowCountryside = (): number => {
    const regrownIds = collectibles.regrowOutdoor();
    if (regrownIds.length > 0) {
      const regrownSet = new Set(regrownIds);
      saveState.collectedIds = saveState.collectedIds.filter((id) => !regrownSet.has(id));
    }
    bunny.triggerActionAnim('ring');
    worldEnv.triggerRegrowBellSwing();
    reactiveWorld.resetCrates();
    bunnyAudio.playBell();
    if (!currentInterior) {
      collectibles.spawnEffectBurst(playerPos.x, playerPos.y, playerPos.z, 'clover', 16);
    }
    emitToast({
      kind: 'quest',
      title: 'Springtime Bell Rung!',
      subtitle:
        regrownIds.length > 0
          ? `${regrownIds.length} carrots, berries, clovers & mushrooms regrew across the valley!`
          : 'The countryside is already bursting with fresh harvest!',
    });
    persistProgress(true);
    return regrownIds.length;
  };

  const startTrial = (course: TrialCourseDef) => {
    activeTrialRuntime = {
      course,
      timeLeft: course.timeLimitSec,
      elapsed: 0,
      collectedMask: 0,
      ringsCollected: 0,
    };
    worldEnv.setActiveTrial(course.id, 0);
    const firstRing = course.rings[0];
    if (firstRing) {
      const startYaw = Math.atan2(firstRing.x - playerPos.x, firstRing.z - playerPos.z);
      playerYaw = startYaw;
      targetCameraYaw = startYaw + Math.PI;
    }
    bunny.triggerActionAnim('wish');
    bunnyAudio.playInteract();
    emitToast({
      kind: 'trial',
      title: `${course.name} Started!`,
      subtitle: `Follow the golden arrow through ${course.rings.length} rings in ${course.timeLimitSec}s!`,
    });
  };

  const talkToNpcDef = (def: NpcDef) => {
    const isFirstMeeting = !saveState.befriendedNpcs.includes(def.id);
    activeChatNpcId = def.id;
    npcs.triggerTalk(def.id);
    bunny.triggerActionAnim('wish');
    if (squeakTimer <= 0.05) {
      squeakTimer = 0.45;
    }

    if (saveState.trackedGoalId === `npc_${def.id}`) {
      saveState.trackedGoalId = null;
    }

    if (isFirstMeeting) {
      saveState.befriendedNpcs.push(def.id);
      grantCostReward(def.gift);
      awardScore(75);
      const leveledUp = awardXp(25, true);
      bunnyAudio.playQuestComplete();
      if (!currentInterior) {
        collectibles.spawnEffectBurst(playerPos.x, playerPos.y, playerPos.z, 'clover', 14);
      }
      emitToast({
        kind: 'quest',
        title: leveledUp
          ? `Befriended ${def.name}! · Level ${saveState.level}!`
          : `New Neighbor: ${def.name}!`,
        subtitle: `${def.giftLabel} · +25 XP · +75 pts`,
      });
      callbacks.onNpcChat?.({
        npcId: def.id,
        name: def.name,
        role: def.role,
        appearance: def.appearance,
        message: def.greetings[0] ?? 'Hello neighbor!',
        giftNote: `${def.giftLabel} (+25 XP · +75 pts)`,
        isFirstMeeting: true,
      });
      persistProgress(true);
    } else {
      const idx = npcChatIndex[def.id] ?? 0;
      const line =
        def.friendLines[idx % Math.max(1, def.friendLines.length)] ??
        def.greetings[0] ??
        'Lovely day in Bunnyburrow!';
      npcChatIndex[def.id] = idx + 1;
      bunnyAudio.playInteract();
      callbacks.onNpcChat?.({
        npcId: def.id,
        name: def.name,
        role: def.role,
        appearance: def.appearance,
        message: line,
        isFirstMeeting: false,
      });
    }
    pushHudSnapshot(false);
  };

  const rescueBabyBunny = (def: BabyBunnyDef) => {
    if (saveState.rescuedBabies.includes(def.id)) return;
    const rescued = babyBunnies.rescueBaby(def.id, playerPos, isDesktopOrTablet);
    if (!rescued) return;

    saveState.rescuedBabies.push(def.id);
    if (def.id === 'baby_splash') {
      saveState.boating.islandBabyRescued = true;
    }
    worldEnv.setFarmHutCount(babyBunnies.getFarmHutCount());
    boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
    const totalRescued = saveState.rescuedBabies.length;
    const movedToFarmHut = totalRescued > MAX_DOWNTOWN_BABIES;

    bunny.triggerActionAnim('wish');
    bunnyAudio.playBabyRescue();
    collectibles.spawnEffectBurst(playerPos.x, playerPos.y, playerPos.z, 'golden_carrot', 14);
    awardScore(80);
    const leveledUp = awardXp(40, true);

    emitToast({
      kind: 'rescue',
      title: `Rescued ${def.name}! ${totalRescued} / ${BABY_BUNNIES.length}`,
      subtitle: movedToFarmHut
        ? `${def.name} hopped to the cozy Farm Bunny Hut! · +40 XP${leveledUp ? ` · Level ${saveState.level}!` : ''}`
        : `${def.personality} · +40 XP${leveledUp ? ` · Level ${saveState.level}!` : ''}`,
    });

    // Quest: "Find 3 Lost Baby Bunnies" auto-completes at 3 rescues
    const find3Quest = QUESTS.find((q) => q.id === 'find_3_babies');
    if (
      find3Quest &&
      totalRescued >= (find3Quest.autoCompleteOnBabies ?? 3) &&
      !saveState.completedQuests.includes(find3Quest.id)
    ) {
      saveState.completedQuests.push(find3Quest.id);
      markMilestone('quest_complete');
      if (saveState.trackedGoalId === find3Quest.id) {
        saveState.trackedGoalId = null;
      }
      awardScore(find3Quest.scoreReward);
      awardXp(find3Quest.xpReward, true);
      emitToast({
        kind: 'quest',
        title: `${find3Quest.title} Complete!`,
        subtitle: `+${find3Quest.xpReward} XP · +${find3Quest.scoreReward} pts`,
      });
    }

    // Milestone Rewards
    if (totalRescued === 6) {
      emitToast({
        kind: 'level',
        title: 'Milestone Unlocked: Sunbeam Ribbon Scarf!',
        subtitle: `6 / ${BABY_BUNNIES.length} babies rescued · Equip it in Customize Bunny!`,
      });
    } else if (totalRescued === 12) {
      emitToast({
        kind: 'level',
        title: 'Milestone Unlocked: Acorn Explorer Cap!',
        subtitle: `12 / ${BABY_BUNNIES.length} babies rescued · Equip your new hat in Customize Bunny!`,
      });
    } else if (totalRescued === 18) {
      emitToast({
        kind: 'quest',
        title: "Milestone Quest Unlocked: Hazel's Celebration Cake!",
        subtitle: `18 / ${BABY_BUNNIES.length} rescued · Visit Cloverfield Square with 5 Carrots & 4 Berries!`,
      });
    } else if (totalRescued === BABY_BUNNIES.length) {
      saveState.goldenCarrots += 1;
      awardScore(500);
      awardXp(150, true);
      bunnyAudio.playLevelUp();
      emitToast({
        kind: 'level',
        title: 'Title Earned: Burrow Guardian!',
        subtitle: `All ${BABY_BUNNIES.length} babies rescued! +1 Golden Carrot · +150 XP · +500 pts`,
      });
    }

    persistProgress(true);
    pushHudSnapshot(false);
  };

  const talkToVillageBaby = (def: BabyBunnyDef) => {
    activeChatNpcId = `baby_${def.id}`;
    babyBunnies.triggerVillageCelebrate(def.id);
    bunny.triggerActionAnim('wish');
    bunnyAudio.playSqueak();
    callbacks.onNpcChat?.({
      npcId: `baby_${def.id}`,
      name: def.name,
      role: 'Rescued Baby Bunny',
      appearance: {
        furColor: def.furColor,
        earStyle: 'perky',
        scarfColor: def.scarfColor,
        hatStyle: 'none',
        packStyle: 'none',
        eyeColor: 'espresso',
      },
      message: def.thankYouLine,
      isFirstMeeting: false,
      isBaby: true,
      personality: def.personality,
    });
    pushHudSnapshot(false);
  };

  const handlePopCostumeBubble = (def: CostumeBubbleDef) => {
    if (saveState.unlockedCostumes.includes(def.id)) return;
    saveState.unlockedCostumes.push(def.id);
    const totalUnlocked = saveState.unlockedCostumes.length;

    bunny.triggerActionAnim('wish');
    bunnyAudio.playCostumePop();
    awardScore(120);
    awardXp(50, true);

    callbacks.onCostumeUnlock?.(getCostumeUnlockEvent(def, totalUnlocked));

    // Auto-complete "Find 3 Costume Bubbles" quest at 3 bubbles
    const find3Costumes = QUESTS.find((q) => q.id === 'find_3_costumes');
    if (
      find3Costumes &&
      totalUnlocked >= (find3Costumes.autoCompleteOnCostumes ?? 3) &&
      !saveState.completedQuests.includes(find3Costumes.id)
    ) {
      saveState.completedQuests.push(find3Costumes.id);
      markMilestone('quest_complete');
      if (saveState.trackedGoalId === find3Costumes.id) {
        saveState.trackedGoalId = null;
      }
      awardScore(find3Costumes.scoreReward);
      awardXp(find3Costumes.xpReward, true);
      emitToast({
        kind: 'quest',
        title: `${find3Costumes.title} Complete!`,
        subtitle: `+${find3Costumes.xpReward} XP · +${find3Costumes.scoreReward} pts`,
      });
    }

    persistProgress(true);
    pushHudSnapshot(false);
  };

  const findNearbyInteriorActivity = (): InteriorActivityDef | null => {
    if (!currentInterior) return null;
    if (currentInterior.id === BURROW_MANSION_ID) {
      let bestSpot: InteriorActivityDef | null = null;
      let bestD = 3.1;
      for (const sp of BURROW_ACTIVITY_SPOTS) {
        if (sp.roomId !== activeBurrowRoom) continue;
        if (Math.abs(playerPos.y - (sp.y ?? 0)) > 1.85) continue;
        const d = Math.hypot(playerPos.x - sp.x, playerPos.z - sp.z);
        if (d < bestD) {
          bestD = d;
          bestSpot = {
            id: sp.id,
            interiorId: BURROW_MANSION_ID,
            label: sp.label,
            localX: sp.x - currentInterior.interiorCenterX,
            localZ: sp.z - currentInterior.interiorCenterZ,
            kind: sp.kind,
            cooldownSec: sp.cooldownSec,
          };
        }
      }
      return bestSpot;
    }
    let best: InteriorActivityDef | null = null;
    let bestDist = 2.65;
    for (const act of INTERIOR_ACTIVITIES) {
      if (act.interiorId !== currentInterior.id) continue;
      const wx = currentInterior.interiorCenterX + act.localX;
      const wz = currentInterior.interiorCenterZ + act.localZ;
      const d = Math.hypot(playerPos.x - wx, playerPos.z - wz);
      if (d < bestDist) {
        bestDist = d;
        best = act;
      }
    }
    return best;
  };

  const activateInteriorActivity = (act: InteriorActivityDef) => {
    if (!currentInterior) return;
    if (act.kind === 'customize') {
      bunnyAudio.playInteract();
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      callbacks.onShortcut('customize');
      return;
    }
    if (act.kind === 'map') {
      bunnyAudio.playInteract();
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      callbacks.onShortcut('map');
      return;
    }
    if (act.kind === 'minigames_hub') {
      bunnyAudio.playInteract();
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      callbacks.onShortcut('minigames_hub');
      return;
    }
    if (act.kind === 'craft_studio') {
      bunnyAudio.playInteract();
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
      callbacks.onShortcut('craft_studio');
      return;
    }

    const rem = activityCooldowns.get(act.id) ?? 0;
    if (rem > 0) {
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: act.label,
        subtitle: `Ready again in ${Math.ceil(rem)}s!`,
      });
      return;
    }
    if (act.cooldownSec > 0) {
      activityCooldowns.set(act.id, act.cooldownSec);
    }
    // Soft diminishing returns on repeating the same room activity in a session (full carrots/boosts, tapered XP)
    const prevUses = sessionActivityUses.get(act.id) ?? 0;
    sessionActivityUses.set(act.id, prevUses + 1);
    const xpScale = prevUses === 0 ? 1 : prevUses === 1 ? 0.45 : 0.25;
    const grantActXp = (base: number) => {
      const scaled = Math.max(3, Math.round(base * xpScale));
      awardXp(scaled, true);
      return scaled;
    };

    // Show visible 3D result right inside the cottage or burrow mansion room!
    interiors.triggerActivityVisual(act.id);
    if (currentInterior.id === BURROW_MANSION_ID) {
      burrowMansion.triggerActivityVisual(act.id);
    }

    if (act.kind === 'nap') {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCozyChime();
      const napSec = saveState.builtProjects.includes('burrow_makeover') ? 36 : 18;
      speedBuffTimer = Math.max(speedBuffTimer, napSec);
      awardScore(35);
      const xp = grantActXp(15);
      emitToast({
        kind: 'quest',
        title: 'Refreshed from a Cozy Nap!',
        subtitle: `Rested Pep speed boost (${napSec}s) · +${xp} XP · +35 pts`,
      });
    } else if (act.kind === 'tea') {
      bunny.triggerActionAnim('feast');
      bunnyAudio.playCozyChime();
      awardScore(25);
      const xp = grantActXp(10);
      emitToast({
        kind: 'info',
        title: 'Warm Carrot Tea Sipped!',
        subtitle: `Cozy and toasty! +${xp} XP · +25 pts`,
      });
    } else if (act.kind === 'bake_scone') {
      bunny.triggerActionAnim('bake');
      bunnyAudio.playCozyChime();
      saveState.carrots += 1;
      awardScore(45);
      const xp = grantActXp(20);
      emitToast({
        kind: 'quest',
        title: 'Fresh Carrot Scone Baked!',
        subtitle: `+1 Crisp Carrot · +${xp} XP · +45 pts`,
      });
    } else if (act.kind === 'sample_pastry' || act.kind === 'taste_jam') {
      bunny.triggerActionAnim('feast');
      bunnyAudio.playCozyChime();
      speedBuffTimer = Math.max(speedBuffTimer, 15);
      awardScore(30);
      const xp = grantActXp(14);
      emitToast({
        kind: 'quest',
        title: act.kind === 'sample_pastry' ? 'Sweet Pastry Sugar Pep!' : 'Cinnamon Jam Boost!',
        subtitle: `Extra hop speed (15s) · +${xp} XP · +30 pts`,
      });
    } else if (act.kind === 'water_sprouts') {
      bunny.triggerActionAnim('garden');
      bunnyAudio.playCloverCollect();
      saveState.clovers += 1;
      awardScore(50);
      const xp = grantActXp(20);
      emitToast({
        kind: 'quest',
        title: 'Sprouts Bloomed!',
        subtitle: `+1 Lucky Clover · +${xp} XP · +50 pts`,
      });
    } else if (act.kind === 'smell_flowers') {
      bunny.triggerActionAnim('garden');
      bunnyAudio.playCozyChime();
      awardScore(25);
      const xp = grantActXp(12);
      emitToast({
        kind: 'info',
        title: 'Sweet Blossom Aroma!',
        subtitle: `Poppy’s garden flowers smell wonderful · +${xp} XP`,
      });
    } else if (act.kind === 'explorer_chest') {
      bunny.triggerActionAnim('restock');
      bunnyAudio.playBerryCollect();
      saveState.berries += 2;
      saveState.mushrooms += 1;
      awardScore(60);
      const xp = grantActXp(25);
      emitToast({
        kind: 'quest',
        title: 'Trail Supplies Restocked!',
        subtitle: `+2 Wild Berries · +1 Forest Mushroom · +${xp} XP`,
      });
    } else if (act.kind === 'grind_flour') {
      bunny.triggerActionAnim('mill');
      interiors.triggerSpinBoost(currentInterior.id);
      bunnyAudio.playCozyChime();
      awardScore(55);
      const xp = grantActXp(20);
      emitToast({
        kind: 'quest',
        title: 'Golden Flour Ground!',
        subtitle: `The millstone hums briskly · +${xp} XP · +55 pts`,
      });
    } else if (act.kind === 'stargaze') {
      bunny.triggerActionAnim('stargaze');
      bunnyAudio.playCrystalChime();
      const line = STARGAZE_LINES[stargazeIdx % STARGAZE_LINES.length];
      stargazeIdx += 1;
      awardScore(45);
      const xp = grantActXp(22);
      emitToast({
        kind: 'discovery',
        title: 'Starlight Telescope View',
        subtitle: `${line} (+${xp} XP)`,
      });
    } else if (act.kind === 'spin_orrery') {
      bunny.triggerActionAnim('stargaze');
      interiors.triggerSpinBoost(currentInterior.id);
      bunnyAudio.playCrystalChime();
      awardScore(35);
      const xp = grantActXp(15);
      emitToast({
        kind: 'quest',
        title: 'Golden Orrery Spun!',
        subtitle: `Tiny golden planets whirl in harmony · +${xp} XP`,
      });
    } else if (act.kind === 'churn_butter') {
      bunny.triggerActionAnim('mill');
      bunnyAudio.playCozyChime();
      saveState.carrots += 2;
      awardScore(45);
      const xp = grantActXp(18);
      emitToast({
        kind: 'quest',
        title: 'Creamy Meadow Butter Churned!',
        subtitle: `+2 Crisp Carrots · +${xp} XP · +45 pts`,
      });
    } else if (act.kind === 'feed_chicks') {
      bunny.triggerActionAnim('garden');
      bunnyAudio.playCloverCollect();
      saveState.clovers += 1;
      awardScore(45);
      const xp = grantActXp(18);
      emitToast({
        kind: 'quest',
        title: 'Barn Chicks Fed!',
        subtitle: `Happy peeps! +1 Lucky Clover · +${xp} XP · +45 pts`,
      });
    } else if (act.kind === 'play_piano') {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCrystalChime();
      speedBuffTimer = Math.max(speedBuffTimer, 20);
      awardScore(40);
      const xp = grantActXp(16);
      emitToast({
        kind: 'quest',
        title: 'Sunny Meadow Melody Played!',
        subtitle: `Musical Pep Speed Boost (20s) · +${xp} XP`,
      });
    } else if (act.kind === 'weave_crown') {
      bunny.triggerActionAnim('garden');
      bunnyAudio.playCloverCollect();
      saveState.clovers += 1;
      awardScore(45);
      const xp = grantActXp(18);
      emitToast({
        kind: 'clover',
        title: 'Buttercup Flower Crown Woven!',
        subtitle: `+1 Lucky Clover · +${xp} XP · +45 pts`,
      });
    } else if (act.kind === 'warm_hearth') {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCozyChime();
      speedBuffTimer = Math.max(speedBuffTimer, 22);
      awardScore(40);
      const xp = grantActXp(16);
      emitToast({
        kind: 'info',
        title: 'Warmed Paws by the Lakeside Hearth!',
        subtitle: `Toasty Pep Speed Boost (22s) · +${xp} XP`,
      });
    } else if (act.kind === 'alpine_cocoa' || act.kind === 'spiced_cider') {
      bunny.triggerActionAnim('feast');
      bunnyAudio.playCozyChime();
      speedBuffTimer = Math.max(speedBuffTimer, 24);
      saveState.berries += 1;
      awardScore(50);
      const xp = grantActXp(20);
      emitToast({
        kind: 'quest',
        title: act.kind === 'alpine_cocoa' ? 'Starlight Alpine Cocoa Sipped!' : 'Warm Spiced Cider Sipped!',
        subtitle: `+1 Wild Berry · 24s Cozy Speed Boost · +${xp} XP`,
      });
    } else if (act.kind === 'roast_marshmallow') {
      bunny.triggerActionAnim('feast');
      bunnyAudio.playCozyChime();
      speedBuffTimer = Math.max(speedBuffTimer, 22);
      saveState.carrots += 2;
      awardScore(45);
      const xp = grantActXp(22);
      emitToast({
        kind: 'quest',
        title: 'Toasty Golden Marshmallow Roasted!',
        subtitle: `+2 Crisp Carrots · 22s Fireside Pep · +${xp} XP`,
      });
    } else if (act.kind === 'music_box') {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCrystalChime();
      saveState.carrots += 2;
      awardScore(45);
      const xp = grantActXp(20);
      emitToast({
        kind: 'quest',
        title: 'Bunny Music Box Chimed!',
        subtitle: `A sweet lullaby drifts across the bedroom · +2 Carrots · +${xp} XP`,
      });
    } else if (act.kind === 'gramophone') {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCrystalChime();
      speedBuffTimer = Math.max(speedBuffTimer, 18);
      saveState.carrots += 3;
      awardScore(50);
      const xp = grantActXp(22);
      emitToast({
        kind: 'quest',
        title: 'Brass Gramophone Spinning!',
        subtitle: `Cozy meadow jazz! +3 Carrots · 18s Groove Pep · +${xp} XP`,
      });
    } else if (act.kind === 'sunroom_orchids') {
      bunny.triggerActionAnim('garden');
      bunnyAudio.playCloverCollect();
      saveState.clovers += 1;
      saveState.carrots += 3;
      awardScore(55);
      const xp = grantActXp(25);
      emitToast({
        kind: 'clover',
        title: 'Golden Dewdrop Orchids Bloomed!',
        subtitle: `+1 Lucky Clover · +3 Carrots · +${xp} XP`,
      });
    } else if (act.kind === 'sunroom_butterflies') {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCrystalChime();
      speedBuffTimer = Math.max(speedBuffTimer, 22);
      awardScore(45);
      const xp = grantActXp(20);
      emitToast({
        kind: 'discovery',
        title: 'Conservatory Butterflies Fluttered Down!',
        subtitle: `22s Flutter Speed Boost · +${xp} XP · +45 pts`,
      });
    } else if (act.kind === 'library_globe') {
      bunny.triggerActionAnim('stargaze');
      bunnyAudio.playCrystalChime();
      const line = STARGAZE_LINES[stargazeIdx % STARGAZE_LINES.length];
      stargazeIdx += 1;
      saveState.carrots += 3;
      awardScore(50);
      const xp = grantActXp(24);
      emitToast({
        kind: 'discovery',
        title: 'Brass Astrolabe Globe Spun!',
        subtitle: `${line} (+3 Carrots · +${xp} XP)`,
      });
    } else if (act.kind === 'trophy_bell') {
      bunny.triggerActionAnim('ring');
      bunnyAudio.playCrystalChime();
      saveState.carrots += 4;
      awardScore(65);
      const xp = grantActXp(28);
      emitToast({
        kind: 'quest',
        title: 'Golden Victory Bell Rung!',
        subtitle: `A triumphant chime echoes through the hall · +4 Carrots · +${xp} XP`,
      });
    } else if (act.kind === 'loft_spyglass') {
      bunny.triggerActionAnim('stargaze');
      bunnyAudio.playCrystalChime();
      const line = STARGAZE_LINES[stargazeIdx % STARGAZE_LINES.length];
      stargazeIdx += 1;
      saveState.carrots += 3;
      awardScore(55);
      const xp = grantActXp(26);
      emitToast({
        kind: 'discovery',
        title: 'Canopy Treetop Lookout!',
        subtitle: `${line} (+3 Carrots · +${xp} XP)`,
      });
    } else if (act.kind === 'loft_chimes') {
      bunny.triggerActionAnim('ring');
      bunnyAudio.playCrystalChime();
      speedBuffTimer = Math.max(speedBuffTimer, 24);
      awardScore(45);
      const xp = grantActXp(22);
      emitToast({
        kind: 'quest',
        title: 'Canopy Wind Bells Chimed!',
        subtitle: `24s Treetop Breeze Boost · +${xp} XP · +45 pts`,
      });
    } else if (act.kind === 'room_treasure') {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCrystalChime();
      saveState.carrots += 6;
      awardScore(70);
      const xp = grantActXp(35);
      const spot = BURROW_ACTIVITY_SPOTS.find((s) => s.id === act.id);
      const gemLabel = spot?.treasureName ?? 'Burrow Room Keepsake';
      // Grant a surprise unowned Burrow Decor item on treasure finds!
      const roll = rollUnownedDecorFind(
        saveState.decor.ownedItemIds,
        saveState.decor.findsWithoutSilly ?? 0,
      );
      if (roll.item && Math.random() < 0.45) {
        saveState.decor.findsWithoutSilly = roll.nextFindsWithoutSilly;
        saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, roll.item.id];
        addStoredDecorCount(roll.item.id, 1);
        emitDecorUnlock(roll.item, `Burrow Keepsake · ${gemLabel}`, true, roll.wasPityGuaranteed);
      } else {
        emitToast({
          kind: 'discovery',
          title: `Collected ${gemLabel}!`,
          subtitle: `+6 Crisp Carrots · +${xp} XP · +70 pts`,
        });
      }
    }
    persistProgress(false);
    pushHudSnapshot(false);
  };

  const activateCrystalArchChime = () => {
    worldEnv.triggerCrystalArchChime();
    bunny.triggerActionAnim('ring');
    bunnyAudio.playCrystalChime();
    collectibles.spawnEffectBurst(
      RIDGE_CRYSTAL_ARCH_POS.x,
      getTerrainHeight(RIDGE_CRYSTAL_ARCH_POS.x, RIDGE_CRYSTAL_ARCH_POS.z) + 2.4,
      RIDGE_CRYSTAL_ARCH_POS.z,
      'golden_carrot',
      18,
    );
    if (crystalArchCooldown <= 0) {
      crystalArchCooldown = 12;
      speedBuffTimer = Math.max(speedBuffTimer, 16);
      awardScore(40);
      awardXp(15, true);
      emitToast({
        kind: 'discovery',
        title: 'Starlight Crystal Arch Chimed!',
        subtitle: 'Starlight Speed Boost (16s) · +15 XP · +40 pts',
      });
      persistProgress(false);
    } else {
      emitToast({
        kind: 'info',
        title: 'Starlight Crystal Arch',
        subtitle: 'A shimmering harmonic note rings across the ridge!',
      });
    }
    pushHudSnapshot(false);
  };

  const openLandChest = (chest: (typeof LAND_CHESTS)[number]) => {
    if (saveState.openedLandChests.includes(chest.id)) return;
    saveState.openedLandChests = [...saveState.openedLandChests, chest.id];
    recordChestOpenedAt(chest.id);
    worldEnv.setOpenedLandChests(saveState.openedLandChests);
    grantCostReward(chest.reward);
    awardScore(chest.xpReward * 3);
    const leveledUp = awardXp(chest.xpReward, true);
    bunny.triggerActionAnim('wish');
    bunnyAudio.playGoldenCollect();
    collectibles.spawnEffectBurst(
      chest.x,
      getTerrainHeight(chest.x, chest.z) + 0.9,
      chest.z,
      'golden_carrot',
      20,
    );
    const nowMs = Date.now();
    const lastRefill = saveState.decor.chestRefillAt?.[chest.id] ?? 0;
    let foundDecorName: string | null = null;
    if (nowMs - lastRefill >= CHEST_DECOR_REFILL_MS) {
      if (!saveState.decor.chestRefillAt) saveState.decor.chestRefillAt = {};
      saveState.decor.chestRefillAt[chest.id] = nowMs;
      const gotId = grantRandomDecorFind(chest.name, 0.8, 'chests');
      if (gotId) foundDecorName = DECOR_CATALOG_BY_ID.get(gotId)?.name ?? null;
    }
    emitToast({
      kind: 'golden',
      title: leveledUp ? `Opened ${chest.name}! · Level ${saveState.level}!` : `Opened ${chest.name}!`,
      subtitle: `${formatQuestCost(chest.reward)} · +${chest.xpReward} XP${foundDecorName ? ` · +${foundDecorName}!` : '!'}`,
    });
    persistProgress(true);
    pushHudSnapshot(false);
  };

  const shakeAppleTree = (tree: (typeof APPLE_ORCHARD_TREES)[number]) => {
    const cdKey = `apple_tree_${tree.id}`;
    const rem = activityCooldowns.get(cdKey) ?? 0;
    if (rem > 0) {
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: 'Blossom Apple Tree',
        subtitle: `Fresh apples ripening! Ready again in ${Math.ceil(rem)}s.`,
      });
      return;
    }
    activityCooldowns.set(cdKey, 25);
    worldEnv.triggerAppleTreeShake(tree.id);
    bunny.triggerActionAnim('wish');
    bunnyAudio.playBerryCollect();
    saveState.apples += 2;
    awardScore(45);
    awardXp(15, true);
    collectibles.spawnEffectBurst(
      tree.x,
      getTerrainHeight(tree.x, tree.z) + 2.2,
      tree.z,
      'apple',
      14,
    );
    emitToast({
      kind: 'apple',
      title: 'Shook Apple Tree!',
      subtitle: '+2 Orchard Apples · +15 XP · +45 pts',
    });
    persistProgress(false);
    pushHudSnapshot(false);
  };

  const interactWindmill = () => {
    const rem = activityCooldowns.get('buttercup_windmill') ?? 0;
    worldEnv.triggerWindmillBurst();
    bunny.triggerActionAnim('mill');
    if (rem > 0) {
      bunnyAudio.playCozyChime();
      emitToast({
        kind: 'info',
        title: 'Buttercup Windmill',
        subtitle: `Sails are spinning briskly! Fresh flour ready in ${Math.ceil(rem)}s.`,
      });
      return;
    }
    activityCooldowns.set('buttercup_windmill', 22);
    bunnyAudio.playQuestComplete();
    saveState.carrots += 3;
    awardScore(65);
    awardXp(22, true);
    collectibles.spawnEffectBurst(
      WINDMILL_POS.x,
      getTerrainHeight(WINDMILL_POS.x, WINDMILL_POS.z) + 2.4,
      WINDMILL_POS.z,
      'golden_carrot',
      18,
    );
    emitToast({
      kind: 'quest',
      title: 'Milled Golden Meadow Grain!',
      subtitle: '+3 Carrots · +22 XP · +65 pts',
    });
    persistProgress(false);
    pushHudSnapshot(false);
  };

  const celebrateAtCake = () => {
    const rem = activityCooldowns.get('celebration_cake') ?? 0;
    worldEnv.triggerCakeCelebrate();
    bunny.triggerActionAnim('feast');
    if (rem > 0) {
      bunnyAudio.playCozyChime();
      emitToast({
        kind: 'info',
        title: 'Grand Celebration Cake',
        subtitle: `Sparkling frosting! Next celebration slice ready in ${Math.ceil(rem)}s.`,
      });
      return;
    }
    activityCooldowns.set('celebration_cake', 25);
    bunnyAudio.playRescueChime();
    speedBuffTimer = Math.max(speedBuffTimer, 22);
    awardScore(55);
    awardXp(18, true);
    collectibles.spawnEffectBurst(
      CELEBRATION_CAKE_POS.x,
      getTerrainHeight(CELEBRATION_CAKE_POS.x, CELEBRATION_CAKE_POS.z) + 1.5,
      CELEBRATION_CAKE_POS.z,
      'golden_carrot',
      16,
    );
    emitToast({
      kind: 'quest',
      title: 'Shared a Celebration Cake Slice!',
      subtitle: 'Sweet Sugar Pep Speed Boost (22s) · +18 XP · +55 pts',
    });
    persistProgress(false);
    pushHudSnapshot(false);
  };

  const petFarmAnimal = (animal: (typeof FARM_ANIMALS)[number]) => {
    const cdKey = `animal_${animal.id}`;
    const rem = activityCooldowns.get(cdKey) ?? 0;
    worldEnv.triggerAnimalHeart(animal.id);
    bunny.triggerActionAnim('wish');
    bunnyAudio.playCozyChime();
    collectibles.spawnEffectBurst(
      animal.x,
      getTerrainHeight(animal.x, animal.z) + 0.9,
      animal.z,
      'petal',
      10,
    );
    if (rem <= 0) {
      activityCooldowns.set(cdKey, 16);
      awardScore(35);
      awardXp(12, true);
      emitToast({
        kind: 'rescue',
        title: `${animal.name} (${animal.soundHint})`,
        subtitle: `Happy farm friend! +12 XP · +35 pts`,
      });
      persistProgress(false);
    } else {
      emitToast({
        kind: 'info',
        title: animal.name,
        subtitle: `${animal.soundHint} They love the ear scratches!`,
      });
    }
    pushHudSnapshot(false);
  };

  const interactOutdoorSpot = (spot: (typeof OUTDOOR_ACTIVITY_SPOTS)[number]) => {
    const cdKey = `outdoor_${spot.id}`;
    const rem = activityCooldowns.get(cdKey) ?? 0;
    worldEnv.triggerOutdoorSpot(spot.id);
    bunny.triggerActionAnim('wish');
    bunnyAudio.playCrystalChime();
    const gy = getTerrainHeight(spot.x, spot.z);
    collectibles.spawnEffectBurst(spot.x, gy + 1.4, spot.z, 'golden_carrot', 14);

    if (spot.id === 'meadow_pumpkin_patch') {
      // Launch the bunny playfully skyward off the giant prize pumpkin!
      verticalVel = 12.6;
      isGrounded = false;
      bunnyAudio.playMushroomBounce();
    }

    if (rem > 0) {
      emitToast({
        kind: 'info',
        title: spot.name,
        subtitle: `Enjoyed ${spot.actionLabel}! Next bonus reward ready in ${Math.ceil(rem)}s.`,
      });
      pushHudSnapshot(false);
      return;
    }

    activityCooldowns.set(cdKey, 20);
    if (spot.id === 'meadow_apiary') {
      saveState.berries += 1;
      saveState.carrots += 2;
      awardXp(25, true);
      awardScore(95);
      emitToast({
        kind: 'quest',
        title: 'Harvested Golden Meadow Honey!',
        subtitle: 'Fresh honey jar stacked on the bench · +2 Carrots, +1 Berry, +25 XP',
      });
    } else if (spot.id === 'meadow_ring_toss') {
      const bonus = 2 + Math.floor(Math.random() * 3);
      saveState.carrots += bonus;
      awardXp(30, true);
      awardScore(115);
      emitToast({
        kind: 'quest',
        title: 'Ringer! Carrot-Hoop Toss Champion!',
        subtitle: `All 3 hoops landed on the carrots! +${bonus} Carrots · +30 XP`,
      });
    } else if (spot.id === 'meadow_pumpkin_patch') {
      saveState.carrots += 2;
      awardXp(22, true);
      awardScore(85);
      emitToast({
        kind: 'quest',
        title: 'Boing! Giant Pumpkin Launch!',
        subtitle: 'The scarecrow cheered your super bounce! +2 Carrots · +22 XP',
      });
    } else if (spot.id === 'outskirt_balloon') {
      speedBuffTimer = Math.max(speedBuffTimer, 22);
      awardXp(35, true);
      awardScore(130);
      emitToast({
        kind: 'quest',
        title: 'Hot Air Balloon Rising!',
        subtitle: 'Burner roaring skyward! Wind Tailwind Sprint Boost (22s) · +35 XP',
      });
    } else if (spot.id === 'outskirt_fairy_ring') {
      saveState.clovers += 1;
      saveState.mushrooms += 1;
      awardXp(30, true);
      awardScore(120);
      emitToast({
        kind: 'quest',
        title: 'Fairy Toadstool Rainbow Melody!',
        subtitle: 'The ring chimed in harmony! +1 Clover, +1 Mushroom, +30 XP',
      });
    } else if (spot.id === 'outskirt_cider_stand') {
      saveState.apples += 2;
      speedBuffTimer = Math.max(speedBuffTimer, 18);
      awardXp(28, true);
      awardScore(110);
      emitToast({
        kind: 'quest',
        title: 'Poured Sparkling Apple Cider!',
        subtitle: 'Fresh mug on the counter! Cider Pep Boost (18s) · +2 Apples · +28 XP',
      });
    } else if (spot.id === 'outskirt_campfire_lookout') {
      speedBuffTimer = Math.max(speedBuffTimer, 20);
      awardXp(28, true);
      awardScore(105);
      emitToast({
        kind: 'quest',
        title: 'Toasted a Golden Marshmallow!',
        subtitle: 'Warm campfire pep boost (20s) · +28 XP',
      });
    } else if (spot.id === 'outskirt_sandcastle_cove') {
      saveState.clovers += 1;
      awardXp(32, true);
      awardScore(125);
      emitToast({
        kind: 'quest',
        title: 'Upgraded the Sunbeam Sandcastle!',
        subtitle: 'Added new turrets & pennants to the tower! +1 Clover · +32 XP',
      });
    } else if (spot.id === 'farm_tractor') {
      saveState.carrots += 4;
      speedBuffTimer = Math.max(speedBuffTimer, 20);
      awardXp(30, true);
      awardScore(115);
      emitToast({
        kind: 'quest',
        title: 'TOOT-TOOT! Red Farm Tractor Revved!',
        subtitle: 'Turbo barnyard zoomies (20s) · +4 Carrots · +30 XP',
      });
    } else if (spot.id === 'border_alpine_gazebo') {
      saveState.clovers += 1;
      speedBuffTimer = Math.max(speedBuffTimer, 22);
      awardXp(36, true);
      awardScore(135);
      emitToast({
        kind: 'quest',
        title: 'Alpine Summit Wind Bell Chimed!',
        subtitle: 'Crisp mountain air boost (22s) · +1 Clover · +36 XP',
      });
    } else if (spot.id === 'border_crystal_shrine') {
      saveState.goldenCarrots += 1;
      awardXp(40, true);
      awardScore(150);
      emitToast({
        kind: 'golden',
        title: 'Northrim Crystal Shrine Attuned!',
        subtitle: 'Shimmering prism resonance! +1 Golden Carrot · +40 XP',
      });
    } else if (spot.id === 'border_koi_pagoda') {
      saveState.berries += 3;
      saveState.clovers += 1;
      awardXp(34, true);
      awardScore(130);
      emitToast({
        kind: 'quest',
        title: 'Orchard Koi Pagoda Gong Rung!',
        subtitle: 'Peaceful blossoms drifted down! +3 Berries · +1 Clover · +34 XP',
      });
    } else if (spot.id === 'border_kite_cliffs') {
      verticalVel = 12.2;
      isGrounded = false;
      speedBuffTimer = Math.max(speedBuffTimer, 24);
      awardXp(35, true);
      awardScore(130);
      emitToast({
        kind: 'quest',
        title: 'Kite Meadow Cliffs Updraft!',
        subtitle: 'Windswept super-hop & 24s breeze boost! +35 XP',
      });
    } else if (spot.id === 'border_sunbeam_lighthouse') {
      saveState.carrots += 5;
      speedBuffTimer = Math.max(speedBuffTimer, 24);
      awardXp(38, true);
      awardScore(145);
      emitToast({
        kind: 'quest',
        title: 'Sunbeam Lighthouse Beacon Lit!',
        subtitle: 'Golden beam swept the bay! +5 Carrots · 24s Sprint Boost · +38 XP',
      });
    } else if (spot.id === 'border_sun_circle') {
      saveState.clovers += 2;
      awardXp(38, true);
      awardScore(140);
      emitToast({
        kind: 'quest',
        title: 'Standing Stones Sun-Circle Awakened!',
        subtitle: 'Ancient meadow warmth glowed! +2 Clovers · +38 XP',
      });
    } else if (spot.id === 'border_meteor_crater') {
      saveState.mushrooms += 3;
      saveState.goldenCarrots += 1;
      awardXp(42, true);
      awardScore(160);
      emitToast({
        kind: 'golden',
        title: 'Stardust Meteor Gem Touched!',
        subtitle: 'Cosmic sparkle shower! +1 Golden Carrot · +3 Mushrooms · +42 XP',
      });
    } else if (spot.id === 'border_redwood_lookout') {
      saveState.apples += 3;
      saveState.berries += 2;
      awardXp(36, true);
      awardScore(135);
      emitToast({
        kind: 'quest',
        title: 'Redwood Rim Spyglass View!',
        subtitle: 'Spotted hidden valley glades! +3 Apples · +2 Berries · +36 XP',
      });
    }
    recordCompletedActivity(spot.id === 'farm_tractor' ? 'farm' : 'explore', `auto_spot_${spot.id}`);
    persistProgress(false);
    pushHudSnapshot(false);
  };

  let playgroundRide: { mode: 'slide' | 'swing'; t: number; duration: number; baseX: number; baseY: number; baseZ: number } | null = null;
  let playgroundRideCounter = 0;

  const interactBuiltProject = (proj: (typeof VILLAGE_PROJECTS)[number]) => {
    const cdKey = `proj_${proj.id}`;
    const rem = activityCooldowns.get(cdKey) ?? 0;
    const lvl = Math.max(1, saveState.projectLevels?.[proj.id] ?? 1);
    bunny.triggerActionAnim('wish');
    bunnyAudio.playCrystalChime();
    collectibles.spawnEffectBurst(
      proj.x,
      getTerrainHeight(proj.x, proj.z) + 1.6,
      proj.z,
      'golden_carrot',
      14 + lvl * 2,
    );
    // Actually animate the player's 3D bunny using the Baby Bunny Playground slide & swing set!
    if (proj.id === 'bunny_playground' && !currentInterior && !boatsSystem.getActiveBoat()) {
      const mode: 'slide' | 'swing' = playgroundRideCounter % 2 === 0 ? 'slide' : 'swing';
      playgroundRideCounter += 1;
      playgroundRide = {
        mode,
        t: 0,
        duration: mode === 'slide' ? 2.6 : 3.2,
        baseX: proj.x,
        baseY: getTerrainHeight(proj.x, proj.z),
        baseZ: proj.z,
      };
    }
    const tierUpg = proj.levelUpgrades.find((u) => u.level === lvl);
    const rideMsg =
      tierUpg?.interactBonusMsg ??
      (proj.id === 'bunny_playground' && playgroundRide?.mode === 'swing'
        ? 'Wheee! Your bunny swung high on the playground swing!'
        : proj.interactMessage);
    if (rem <= 0) {
      activityCooldowns.set(cdKey, 24);
      const bonusXp = 16 + lvl * 8;
      const bonusScore = 40 + lvl * 22;
      speedBuffTimer = Math.max(speedBuffTimer, 18 + lvl * 5);
      if (proj.id === 'orchard_cider_press') {
        saveState.apples += 1 + Math.floor(lvl / 2);
      }
      if (lvl >= 4) {
        saveState.carrots += lvl >= 5 ? 5 : 3;
      }
      if (lvl >= 5) {
        saveState.clovers += 1;
      }
      awardScore(bonusScore);
      awardXp(bonusXp, true);
      emitToast({
        kind: lvl >= 5 ? 'golden' : 'quest',
        title: `${proj.name} (Lv.${lvl}${tierUpg ? ` · ${tierUpg.title}` : ''})`,
        subtitle: `${rideMsg} (+${bonusXp} XP${lvl >= 5 ? ' · +5 Carrots · +1 Clover' : lvl >= 4 ? ' · +3 Carrots' : ''} · Sprint Boost!)`,
      });
      persistProgress(false);
    } else {
      emitToast({
        kind: 'info',
        title: `${proj.name} (Lv.${lvl})`,
        subtitle: `${rideMsg} (Bonus ready in ${Math.ceil(rem)}s)`,
      });
    }
    pushHudSnapshot(false);
  };

  const isMountOnBridge = (x: number, z: number): boolean => {
    if (
      (Math.abs(z - BRIDGE_Z) < 2.8 && Math.abs(x - BRIDGE_X) < 7.2) ||
      (Math.abs(z - NORTH_BRIDGE_Z) < 2.8 && Math.abs(x - NORTH_BRIDGE_X) < 7.2)
    ) {
      return true;
    }
    for (const rb of RIVER_BRIDGES) {
      const dx = x - rb.x;
      const dz = z - rb.z;
      // Match worldData.ts getWalkableHeight exact inverse of Three.js Y-rotation
      const c = Math.cos(rb.yaw);
      const s = Math.sin(rb.yaw);
      const lx = dx * c - dz * s;
      const lz = dx * s + dz * c;
      if (Math.abs(lx) <= rb.span + 2.8 && Math.abs(lz) <= rb.halfWidth + 0.65) {
        return true;
      }
    }
    return false;
  };

  const resolveMountPosition = (
    curX: number,
    curZ: number,
    nextX: number,
    nextZ: number,
    radius: number,
    isAirborneHorse = false,
  ): { x: number; z: number; blocked: boolean; slideRatio: number } => {
    let x = nextX;
    let z = nextZ;
    let blocked = false;
    const reqDx = nextX - curX;
    const reqDz = nextZ - curZ;
    const reqLen = Math.hypot(reqDx, reqDz);

    const pushCircle = (cx: number, cz: number, cr: number) => {
      const dx = x - cx;
      const dz = z - cz;
      const dist = Math.hypot(dx, dz);
      const minDist = cr + radius;
      if (dist < minDist && dist > 0.0001) {
        const push = (minDist - dist) / dist;
        x += dx * push;
        z += dz * push;
        blocked = true;
      }
    };

    // 3 smooth iterative passes so horses & tractors glide cleanly around corners & clustered posts without snagging!
    for (let iter = 0; iter < 3; iter += 1) {
      for (const col of WORLD_LAYOUT.colliders) {
        // Airborne horses smoothly leap right over low-to-medium world props & fences!
        if (isAirborneHorse && col.jumpable) continue;
        pushCircle(col.x, col.z, col.radius);
      }
      for (const col of builtProjectColliders) {
        pushCircle(col.x, col.z, col.radius);
      }
      pushCircle(ROCK_PILLAR.x, ROCK_PILLAR.z, ROCK_PILLAR.radius);
    }

    // Tractors & horses can now drive/wade right through rivers, lakes, and ponds (bridges remain cleanly crossable!).

    const distCenter = Math.hypot(x, z);
    const maxR = WORLD_PLAYABLE_RADIUS - 1.5;
    if (distCenter > maxR && distCenter > 0.01) {
      const scale = maxR / distCenter;
      x *= scale;
      z *= scale;
      blocked = true;
    }

    // Preserve momentum smoothly when glancing/sliding along an obstacle instead of slamming to a halt!
    const actLen = Math.hypot(x - curX, z - curZ);
    const slideRatio = reqLen > 0.001 ? Math.min(1, actLen / reqLen) : 1;

    return { x, z, blocked, slideRatio };
  };

  const getMountWaterSurfaceState = (
    x: number,
    z: number,
    rawGroundY: number,
    maxSubmerge: number,
  ): { y: number; inWater: boolean } => {
    if (isMountOnBridge(x, z)) {
      return { y: rawGroundY, inWater: false };
    }
    const rq = getRiverQuery(x, z);
    const inWaterBody = (rq.inWater || getPondOffset(x, z) < -0.18) && rawGroundY < RIVER_WATER_Y - 0.05;
    if (!inWaterBody) {
      return { y: rawGroundY, inWater: false };
    }
    return { y: Math.max(rawGroundY, RIVER_WATER_Y - maxSubmerge), inWater: true };
  };

  const mountTractor = () => {
    if (currentInterior || boatsSystem.getActiveBoat()) return;
    if (fishingRuntime.active) exitFishingMode();
    activeMount = { kind: 'tractor' };
    tractorState.speed = 0;
    tractorState.steer = 0;
    tractorState.honkTimer = 0.8;
    const rawTy = getGroundY(tractorState.x, tractorState.z);
    tractorState.y = getMountWaterSurfaceState(tractorState.x, tractorState.z, rawTy, 0.58).y;
    worldEnv.setTractorState(
      tractorState.x,
      tractorState.y,
      tractorState.z,
      tractorState.yaw,
      0,
      0,
      true,
      0.8,
    );
    worldEnv.triggerOutdoorSpot('farm_tractor');
    bunnyAudio.playBell();
    bunnyAudio.playHop(true);
    emitToast({
      kind: 'quest',
      title: 'Driving Red Farm Tractor!',
      subtitle: 'WASD / Stick to drive · Shift for Turbo · Space to Honk · E to Hop Off',
    });
    pushHudSnapshot(false);
  };

  const mountHorse = (horseId: string) => {
    if (currentInterior || boatsSystem.getActiveBoat()) return;
    const horse = horseStates.get(horseId);
    if (!horse) return;
    if (fishingRuntime.active) exitFishingMode();
    activeMount = { kind: 'horse', horseId: horse.id, name: horse.name };
    horse.speed = 0;
    horse.velY = 0;
    horse.grounded = true;
    const rawHy = getGroundY(horse.x, horse.z);
    horse.y = getMountWaterSurfaceState(horse.x, horse.z, rawHy, 0.35).y;
    worldEnv.setHorseState(horse.id, horse.x, horse.y, horse.z, horse.yaw, 0, true, false);
    worldEnv.triggerAnimalHeart(horse.id);
    bunnyAudio.playHop(true);
    bunnyAudio.playCozyChime();
    emitToast({
      kind: 'quest',
      title: `Riding ${horse.name}!`,
      subtitle: 'WASD / Stick to ride · Shift to Gallop · Space to Jump · E to Dismount',
    });
    pushHudSnapshot(false);
  };

  const mountCar = (carId: ThemedCarId) => {
    if (currentInterior || boatsSystem.getActiveBoat()) return;
    const def = THEMED_CAR_MAP[carId];
    const car = themedCars.cars.get(carId);
    if (!def || !car) return;
    if (fishingRuntime.active) exitFishingMode();
    activeMount = { kind: 'car', carId, name: def.name };
    car.speed = 0;
    car.steer = 0;
    car.isBoosting = false;
    car.honkTimer = 0.65;
    const rawCy = getGroundY(car.x, car.z);
    car.y = getMountWaterSurfaceState(car.x, car.z, rawCy, 0.45).y;
    themedCars.setCarTransform(
      car.id,
      car.x,
      car.y,
      car.z,
      car.yaw,
      0,
      0,
      true,
      false,
      car.honkTimer,
      0,
      0.016,
    );
    bunnyAudio.playBell();
    bunnyAudio.playHop(true);
    emitToast({
      kind: 'quest',
      title: `Driving ${def.name}!`,
      subtitle: 'WASD / Stick to drive · Shift to Boost · Space to Honk · E to Hop Out',
    });
    pushHudSnapshot(false);
  };

  const dismountActiveMount = (silent = false) => {
    if (!activeMount) return;
    const prev = activeMount;
    activeMount = null;
    let dismountInWater = false;
    if (prev.kind === 'tractor') {
      tractorState.speed = 0;
      tractorState.steer = 0;
      const rawTy = getGroundY(tractorState.x, tractorState.z);
      tractorState.y = getMountWaterSurfaceState(tractorState.x, tractorState.z, rawTy, 0.58).y;
      worldEnv.setTractorState(
        tractorState.x,
        tractorState.y,
        tractorState.z,
        tractorState.yaw,
        0,
        0,
        false,
        0,
      );
      const sideX = tractorState.x + Math.cos(tractorState.yaw) * 2.55;
      const sideZ = tractorState.z - Math.sin(tractorState.yaw) * 2.55;
      const sideGroundY = getGroundY(sideX, sideZ);
      const sideWater = getMountWaterSurfaceState(sideX, sideZ, sideGroundY, 0.35);
      dismountInWater = sideWater.inWater;
      playerPos.set(sideX, sideWater.y, sideZ);
    } else if (prev.kind === 'car') {
      const car = themedCars.cars.get(prev.carId);
      if (car) {
        car.speed = 0;
        car.steer = 0;
        car.isBoosting = false;
        car.honkTimer = 0;
        const rawCy = getGroundY(car.x, car.z);
        car.y = getMountWaterSurfaceState(car.x, car.z, rawCy, 0.45).y;
        themedCars.setCarTransform(car.id, car.x, car.y, car.z, car.yaw, 0, 0, false, false, 0, 0, 0.016);
        const sideX = car.x + Math.cos(car.yaw) * 2.4;
        const sideZ = car.z - Math.sin(car.yaw) * 2.4;
        const sideGroundY = getGroundY(sideX, sideZ);
        const sideWater = getMountWaterSurfaceState(sideX, sideZ, sideGroundY, 0.35);
        dismountInWater = sideWater.inWater;
        playerPos.set(sideX, sideWater.y, sideZ);
      }
    } else {
      const horse = horseStates.get(prev.horseId);
      if (horse) {
        horse.speed = 0;
        horse.velY = 0;
        horse.grounded = true;
        const rawHy = getGroundY(horse.x, horse.z);
        horse.y = getMountWaterSurfaceState(horse.x, horse.z, rawHy, 0.35).y;
        worldEnv.setHorseState(horse.id, horse.x, horse.y, horse.z, horse.yaw, 0, false, false);
        const sideX = horse.x + Math.cos(horse.yaw) * 1.9;
        const sideZ = horse.z - Math.sin(horse.yaw) * 1.9;
        const sideGroundY = getGroundY(sideX, sideZ);
        const sideWater = getMountWaterSurfaceState(sideX, sideZ, sideGroundY, 0.35);
        dismountInWater = sideWater.inWater;
        playerPos.set(sideX, sideWater.y, sideZ);
      }
    }
    verticalVel = 0;
    isGrounded = !dismountInWater;
    isSwimming = dismountInWater;
    bunny.contactShadow.visible = !dismountInWater;
    if (!silent) {
      bunnyAudio.playHop(false);
      pushHudSnapshot(false);
    }
  };

  interface ResolvedInteraction {
    info: NonNullable<HudSnapshot['nearbyInteractable']>;
    execute: () => void;
  }

  const resolveNearbyInteraction = (readyOrderCount: number): ResolvedInteraction | null => {
    if (currentInterior) {
      const quest = findNearbyQuest();
      if (quest) {
        const ready = canAffordCost(quest.cost);
        return {
          info: {
            id: quest.id,
            kind: 'quest',
            label: ready
              ? `Press E: ${quest.actionLabel} (+${quest.xpReward} XP)`
              : `${quest.stationName} · ${getMissingCostText(quest.cost)}`,
            actionShort: ready ? quest.actionLabel : getMissingCostText(quest.cost),
            description: `${quest.title} (${formatQuestCost(quest.cost)})`,
            canAct: ready,
          },
          execute: () => completeQuest(quest),
        };
      }
      const indoorAct = findNearbyInteriorActivity();
      if (indoorAct) {
        const rem = activityCooldowns.get(indoorAct.id) ?? 0;
        return {
          info: {
            id: indoorAct.id,
            kind: indoorAct.kind === 'minigames_hub' ? 'minigames_hub' : 'quest',
            label: rem > 0 ? `${indoorAct.label} (${Math.ceil(rem)}s)` : indoorAct.label,
            actionShort: indoorAct.label,
            description:
              indoorAct.kind === 'minigames_hub'
                ? 'View & play all Bunnyburrow mini-games directly!'
                : `Cozy activity inside ${currentInterior.name}`,
            canAct: rem <= 0,
          },
          execute: () => activateInteriorActivity(indoorAct),
        };
      }
      if (isGrandLodgeInteriorId(currentInterior.id)) {
        // 1. One-time Golden Carrot in the Cellar Treasure Corner
        if (
          !saveState.lodge.cellarGoldenCarrotFound &&
          grandLodge.isNearCellarGoldenCarrot(currentInterior.id, playerPos)
        ) {
          return {
            info: {
              id: 'lodge_cellar_golden_carrot',
              kind: 'lodge_golden_carrot',
              label: 'Claim Cellar Golden Carrot!',
              actionShort: 'Grab Golden Carrot',
              description: 'A hidden golden treasure tucked in the Grand Hare Lodge Cellar!',
              canAct: true,
            },
            execute: () => {
              if (saveState.lodge.cellarGoldenCarrotFound) return;
              saveState.lodge.cellarGoldenCarrotFound = true;
              saveState.goldenCarrots += 1;
              awardScore(320);
              awardXp(75, true);
              bunnyAudio.playGoldenCollect();
              grandLodge.syncLodgeSaveVisuals(saveState.lodge);
              emitToast({
                kind: 'golden',
                title: 'Cellar Golden Carrot Found!',
                subtitle: '+1 Golden Carrot · +75 XP · +320 pts',
              });
              lodgeHunt.recordCellarCarrotClaimed(saveState.lodge, lodgeHuntCallbacks);
              hudStateVersion += 1;
              persistProgress(true);
              pushHudSnapshot(false);
            },
          };
        }

        // 1B. Grand Hare Lodge 6-Golden-Carrot Hunt interactions (display stand, lanterns, balcony/fireplace carrots, dinner bell, slippers, statue)
        const huntHit = lodgeHunt.resolveInteraction(
          currentInterior.id,
          playerPos,
          saveState.lodge,
          lodgeHuntCallbacks,
        );
        if (huntHit) {
          return huntHit;
        }

        // 1C. Grand Hare Lodge Rooms Extra (Hall 10-room Map, Bubble Bathhouse Treasure Shelf, 3 Silly Toys & Duck Challenge)
        const roomExtraHit = lodgeRoomsExtra.resolveInteraction(
          currentInterior.id,
          playerPos,
          saveState.lodge,
          lodgeRoomsExtraCallbacks,
        );
        if (roomExtraHit) {
          return roomExtraHit;
        }

        // 2. Searchable Lodge Spots across Hall & Wing Rooms (refill every 20 min)
        const searchSpot = grandLodge.findNearbySearchSpot(currentInterior.id, playerPos);
        if (searchSpot) {
          const ready = isSearchSpotReady(searchSpot.id, saveState.lodge);
          const remMin = getSearchSpotRemainingMinutes(searchSpot.id, saveState.lodge);
          const performLodgeSearch = (spot: LodgeSearchSpotDef) => {
            if (!isSearchSpotReady(spot.id, saveState.lodge)) {
              bunnyAudio.playInteract();
              emitToast({
                kind: 'info',
                title: `${spot.label} Empty`,
                subtitle: `Refills in about ${getSearchSpotRemainingMinutes(spot.id, saveState.lodge)} min.`,
              });
              return;
            }
            saveState.lodge.spotCooldowns = {
              ...saveState.lodge.spotCooldowns,
              [spot.id]: Date.now(),
            };
            bunny.triggerActionAnim('restock');
            const awardedRoomTreasure = lodgeRoomsExtra.onRoomSearchCompleted(
              spot.roomId,
              saveState.lodge,
              lodgeRoomsExtraCallbacks,
            );
            if (awardedRoomTreasure) {
              grandLodge.triggerSearchSpotAnim(spot.id, 'keepsake');
            } else {
              const missingKeepsakes = LODGE_KEEPSAKES.filter(
                (k) => !saveState.lodge.foundKeepsakes.includes(k.id),
              );
              const roll = Math.random();
              if (missingKeepsakes.length > 0 && roll < 0.38) {
                const picked = missingKeepsakes[Math.floor(Math.random() * missingKeepsakes.length)];
                saveState.lodge.foundKeepsakes = [...saveState.lodge.foundKeepsakes, picked.id];
                if (!saveState.decor.lodgeKeepsakes.includes(picked.id)) {
                  saveState.decor.lodgeKeepsakes = [...saveState.decor.lodgeKeepsakes, picked.id];
                }
                grandLodge.triggerSearchSpotAnim(spot.id, 'keepsake');
                bunnyAudio.playQuestComplete();
                awardScore(220);
                awardXp(55, true);
                const totalFound = saveState.lodge.foundKeepsakes.length;
                const unlockedAlpine =
                  totalFound >= LODGE_KEEPSAKES.length &&
                  !saveState.unlockedCostumes.includes(LODGE_ALPINE_OUTFIT_UNLOCK_KEY);
                if (unlockedAlpine) {
                  saveState.unlockedCostumes = [
                    ...saveState.unlockedCostumes,
                    LODGE_ALPINE_OUTFIT_UNLOCK_KEY,
                  ];
                }
                emitToast({
                  kind: 'discovery',
                  title: `Found Lodge Keepsake: ${picked.name}!`,
                  subtitle: unlockedAlpine
                    ? `All ${LODGE_KEEPSAKES.length}/${LODGE_KEEPSAKES.length} Keepsakes! Grand Lodge Alpine Coat unlocked!`
                    : `${totalFound}/${LODGE_KEEPSAKES.length} Keepsakes on the Fireplace Shelf · +55 XP`,
                });
                grantRandomDecorFind('Grand Hare Lodge', 1, 'lodge');
              } else if (roll < 0.56) {
                saveState.clovers += 1;
                grandLodge.triggerSearchSpotAnim(spot.id, 'clover');
                bunnyAudio.playCloverCollect();
                awardScore(85);
                awardXp(22, true);
                emitToast({
                  kind: 'clover',
                  title: `Searched ${spot.label}`,
                  subtitle: '+1 Lucky Clover · +22 XP',
                });
                grantRandomDecorFind(`Grand Hare Lodge · ${spot.label}`, 0.65, 'lodge');
              } else if (roll < 0.78) {
                const berries = 2 + Math.floor(Math.random() * 2);
                saveState.berries += berries;
                grandLodge.triggerSearchSpotAnim(spot.id, 'berry');
                bunnyAudio.playBerryCollect();
                awardScore(75);
                awardXp(18, true);
                emitToast({
                  kind: 'berry',
                  title: `Searched ${spot.label}`,
                  subtitle: `+${berries} Wild Berries · +18 XP`,
                });
                grantRandomDecorFind(`Grand Hare Lodge · ${spot.label}`, 0.65, 'lodge');
              } else {
                const carrots = 4 + Math.floor(Math.random() * 5);
                saveState.carrots += carrots;
                grandLodge.triggerSearchSpotAnim(spot.id, 'carrot');
                bunnyAudio.playCarrotCollect();
                awardScore(70);
                awardXp(16, true);
                emitToast({
                  kind: 'carrot',
                  title: `Searched ${spot.label}`,
                  subtitle: `+${carrots} Crisp Carrots · +16 XP`,
                });
                grantRandomDecorFind(`Grand Hare Lodge · ${spot.label}`, 0.65, 'lodge');
              }
            }
            grandLodge.syncLodgeSaveVisuals(saveState.lodge);
            lodgeRoomsExtra.syncFromSave(saveState.lodge);
            lodgeHunt.reconcileRetroactiveRewards(saveState.lodge, lodgeHuntCallbacks);
            hudStateVersion += 1;
            persistProgress(true);
            pushHudSnapshot(false);
          };
          return {
            info: {
              id: `lodge_search_${searchSpot.id}`,
              kind: 'lodge_search',
              label: ready
                ? `Search ${searchSpot.label}`
                : `${searchSpot.label} (${remMin}m)`,
              actionShort: ready ? 'Search' : `Wait ${remMin}m`,
              description: ready
                ? 'Look inside for carrots, berries, clovers, or a rare Lodge Keepsake!'
                : 'Already searched — refills automatically after 20 minutes.',
              canAct: ready,
            },
            execute: () => performLodgeSearch(searchSpot),
          };
        }

        // 3. Working Wing Doors inside Grand Hare Lodge Hall
        for (const door of HOUSE_DOORS) {
          if (door.parentInteriorId !== currentInterior.id) continue;
          const dH = Math.hypot(playerPos.x - door.outsideX, playerPos.z - door.outsideZ);
          const dY = Math.abs(playerPos.y - (door.outsideY ?? 0));
          if (dH <= 3.1 && dY <= 1.9) {
            return {
              info: {
                id: door.id,
                kind: 'enter_house',
                label: `Enter ${door.name}`,
                actionShort: 'Go Inside',
                description: door.description,
                canAct: true,
              },
              execute: () => startEnterHouse(door),
            };
          }
        }

        // 4. Hall Keepsake Display Shelf beside the Fireplace
        if (grandLodge.isNearKeepsakeShelf(currentInterior.id, playerPos)) {
          const foundCount = saveState.lodge.foundKeepsakes.length;
          const total = LODGE_KEEPSAKES.length;
          return {
            info: {
              id: 'lodge_keepsake_shelf',
              kind: 'lodge_keepsake_shelf',
              label: `Lodge Keepsake Shelf (${foundCount}/${total} Found)`,
              actionShort: `${foundCount}/${total} Keepsakes`,
              description:
                foundCount >= total
                  ? 'Collection complete! Grand Lodge Alpine Coat unlocked in Wardrobe!'
                  : 'Search drawers, trunks, barrels & floorboards across the Lodge to fill all 8!',
              canAct: true,
            },
            execute: () => {
              bunnyAudio.playInteract();
              emitToast({
                kind: foundCount >= total ? 'discovery' : 'info',
                title: `Lodge Keepsakes: ${foundCount}/${total}`,
                subtitle:
                  foundCount >= total
                    ? 'Every keepsake is on display! Wear the Alpine Coat in Wardrobe!'
                    : 'Search glowing drawers, trunks & barrels in the Hall and 4 Wing Rooms!',
              });
            },
          };
        }
      }
      if (currentInterior.id === BURROW_MANSION_ID) {
        const portal = burrowMansion.findNearbyPortalOrMound(
          activeBurrowRoom,
          playerPos.x,
          playerPos.z,
          saveState.burrow.dugRooms,
        );
        if (portal) {
          if (activeBurrowRoom === 'grand_hall') {
            const rDef = BURROW_ROOMS[portal.roomId];
            const isDug =
              !rDef.cost ||
              saveState.burrow.dugRooms.includes(portal.roomId as BurrowDiggableRoomId);
            if (!isDug && rDef.cost) {
              const needC = Math.max(0, rDef.cost.carrots - saveState.carrots);
              const needG = Math.max(0, (rDef.cost.goldenCarrots ?? 0) - saveState.goldenCarrots);
              const canAfford = needC === 0 && needG === 0;
              const priceParts = [`${rDef.cost.carrots} Carrots`];
              if (rDef.cost.goldenCarrots) priceParts.push(`${rDef.cost.goldenCarrots} Gold`);
              const missParts: string[] = [];
              if (needC > 0) missParts.push(`${needC} more carrot${needC === 1 ? '' : 's'}`);
              if (needG > 0) missParts.push(`${needG} more golden`);
              return {
                info: {
                  id: `burrow_dig_${portal.roomId}`,
                  kind: 'burrow_dig',
                  label: canAfford
                    ? `Dig Out ${rDef.name} (${priceParts.join(' + ')})`
                    : `${rDef.name} · Need ${missParts.join(' & ')}`,
                  actionShort: canAfford ? `Dig (${priceParts.join('+')})` : `Need ${missParts.join(' & ')}`,
                  description: rDef.tagline,
                  canAct: canAfford && !burrowMansion.isDigging(),
                },
                execute: () => tryDigBurrowRoom(portal.roomId as BurrowDiggableRoomId),
              };
            }
            return {
              info: {
                id: `burrow_enter_${portal.roomId}`,
                kind: 'enter_house',
                label: `Enter ${rDef.name}`,
                actionShort: `Enter ${rDef.shortLabel}`,
                description: rDef.tagline,
                canAct: true,
              },
              execute: () => startBurrowRoomTransition(portal.roomId),
            };
          }
          return {
            info: {
              id: `burrow_return_${activeBurrowRoom}`,
              kind: 'exit_house',
              label: 'Return to Grand Hall',
              actionShort: 'Grand Hall',
              description: 'Walk through the archway back to the Grand Hall',
              canAct: true,
            },
            execute: () => startBurrowRoomTransition('grand_hall', activeBurrowRoom),
          };
        }
      }
      const distExit = Math.hypot(
        playerPos.x - currentInterior.exitDoorX,
        playerPos.z - currentInterior.exitDoorZ,
      );
      if (
        (currentInterior.id !== BURROW_MANSION_ID || activeBurrowRoom === 'grand_hall') &&
        distExit <= 2.4 &&
        playerPos.y < 1.8
      ) {
        return {
          info: {
            id: `${currentInterior.id}_exit`,
            kind: 'exit_house',
            label: 'Walk onto doorway mat to step outside',
            actionShort: 'Go Outside',
            description: 'Return to Countryside',
            canAct: true,
          },
          execute: () => startExitHouse(),
        };
      }
      return null;
    }

    // Active boating overrides outdoor walking interactions cleanly
    const currentBoat = boatsSystem.getActiveBoat();
    if (currentBoat) {
      const nearbyChest = findNearbySunkenChest(5.2);
      const boatSpd = Math.hypot(currentBoat.vx, currentBoat.vz);
      if (nearbyChest && boatSpd < 7.5) {
        return {
          info: {
            id: nearbyChest.id,
            kind: 'sunken_chest',
            label: `Sunken Treasure: ${nearbyChest.name}!`,
            actionShort: 'Fish it up',
            description: 'Glinting treasure chest below your boat!',
            canAct: true,
          },
          execute: () => fishUpSunkenChest(nearbyChest),
        };
      }
      const exitInfo = boatsSystem.canHopOutHere(currentBoat);
      if (exitInfo.canExit) {
        return {
          info: {
            id: currentBoat.id,
            kind: 'boat_exit',
            label: `Hop out of ${BOAT_CATALOG[currentBoat.type].name}`,
            actionShort: 'Hop Out',
            description: 'Press E or tap to step ashore',
            canAct: true,
          },
          execute: () => {
            const landed = boatsSystem.exitBoat();
            if (landed) {
              playerPos.set(landed.x, getWalkableHeight(landed.x, landed.z), landed.z);
              verticalVel = 0;
              isGrounded = true;
              isSwimming = false;
              bunny.setWearingLifeVest(false);
              bunny.contactShadow.visible = true;
              bunnyAudio.playHop(false);
              if (activeRiverRaceRuntime) {
                activeRiverRaceRuntime = null;
                riverWorld.setRaceVisuals(false, 0, null);
              }
              pushHudSnapshot(false);
            }
          },
        };
      }
      return null;
    }

    // Active Tractor, Car, or Horse mount overrides walking interactions with clean Hop Off / Dismount
    if (activeMount) {
      const isTractor = activeMount.kind === 'tractor';
      const isCar = activeMount.kind === 'car';
      const mountLabel = activeMount.kind === 'tractor' ? 'Red Farm Tractor' : activeMount.name;
      return {
        info: {
          id: 'mount_exit',
          kind: 'mount_exit',
          label: isTractor || isCar ? `Hop out of ${mountLabel}` : `Dismount ${mountLabel}`,
          actionShort: isTractor || isCar ? 'Hop Out' : 'Dismount',
          description: isTractor
            ? 'WASD/Stick to drive · Space to Honk · E to hop off'
            : isCar
              ? 'WASD/Stick to drive · Shift to Boost · Space to Honk · E to hop out'
              : 'WASD/Stick to gallop · Space to Jump · E to dismount',
          canAct: true,
        },
        execute: () => dismountActiveMount(),
      };
    }

    // Distance-sorted candidate pool so the closest interactable you walked up to ALWAYS wins
    // (fixes Oliver's Seed Shop, Golden Quest Lights, Doors, and NPCs never being hijacked!)
    const candidates: Array<{ score: number; item: ResolvedInteraction }> = [];
    const addCandidate = (dist: number, bonus: number, item: ResolvedInteraction) => {
      candidates.push({ score: dist - bonus, item });
    };

    const nearbyBubble = costumeBubbles.getNearestUncollected(playerPos.x, playerPos.y, playerPos.z, 3.1);
    if (nearbyBubble) {
      const d = Math.hypot(playerPos.x - nearbyBubble.x, playerPos.z - nearbyBubble.z);
      addCandidate(d, 1.8, {
        info: {
          id: nearbyBubble.id,
          kind: 'costume_bubble',
          label: `Open Mystery Costume Bubble! (+50 XP)`,
          actionShort: 'Pop Prize Bubble',
          description: `Hidden ${nearbyBubble.categoryLabel} prize in ${nearbyBubble.regionName}`,
          canAct: true,
        },
        execute: () => {
          const popped = costumeBubbles.popBubbleById(nearbyBubble.id);
          if (popped) handlePopCostumeBubble(popped);
        },
      });
    }

    const nearbyLostBaby = babyBunnies.findNearbyLostBaby(playerPos, 3.25);
    if (nearbyLostBaby) {
      const d = Math.hypot(playerPos.x - nearbyLostBaby.x, playerPos.z - nearbyLostBaby.z);
      addCandidate(d, 1.9, {
        info: {
          id: nearbyLostBaby.def.id,
          kind: 'baby_rescue',
          label: `Rescue ${nearbyLostBaby.def.name} (+40 XP)`,
          actionShort: `Rescue ${nearbyLostBaby.def.name}`,
          description: nearbyLostBaby.def.personality,
          canAct: true,
        },
        execute: () => rescueBabyBunny(nearbyLostBaby.def),
      });
    }

    const quest = findNearbyQuest();
    if (quest) {
      const ready = canAffordCost(quest.cost);
      const d = Math.hypot(playerPos.x - quest.targetX, playerPos.z - quest.targetZ);
      addCandidate(d, ready ? 2.1 : 1.0, {
        info: {
          id: quest.id,
          kind: 'quest',
          label: ready
            ? `Press E: ${quest.actionLabel} (+${quest.xpReward} XP)`
            : `${quest.stationName} · ${getMissingCostText(quest.cost)}`,
          actionShort: ready ? quest.actionLabel : getMissingCostText(quest.cost),
          description: `${quest.title} (${formatQuestCost(quest.cost)})`,
          canAct: ready,
        },
        execute: () => completeQuest(quest),
      });
    }

    // Openable Countryside Treasure Chests
    for (const ch of LAND_CHESTS) {
      if (saveState.openedLandChests.includes(ch.id)) continue;
      const d = Math.hypot(playerPos.x - ch.x, playerPos.z - ch.z);
      if (d <= 3.2) {
        addCandidate(d, 1.5, {
          info: {
            id: ch.id,
            kind: 'land_chest',
            label: `Open ${ch.name}! (+${ch.xpReward} XP)`,
            actionShort: 'Open Chest',
            description: `Hidden treasure chest (${formatQuestCost(ch.reward)})`,
            canAct: true,
          },
          execute: () => openLandChest(ch),
        });
      }
    }

    const nearbyChestNow = findNearbySunkenChest(4.4);
    if (nearbyChestNow) {
      const d = Math.hypot(playerPos.x - nearbyChestNow.x, playerPos.z - nearbyChestNow.z);
      addCandidate(d, 1.5, {
        info: {
          id: nearbyChestNow.id,
          kind: 'sunken_chest',
          label: `Sunken Treasure: ${nearbyChestNow.name}!`,
          actionShort: 'Fish it up',
          description: 'Pull up hidden river treasure!',
          canAct: true,
        },
        execute: () => fishUpSunkenChest(nearbyChestNow),
      });
    }

    const dToad = Math.hypot(playerPos.x - TOAD_TACKLE_POS.x, playerPos.z - TOAD_TACKLE_POS.z);
    if (dToad <= 5.2) {
      addCandidate(dToad, 1.1, {
        info: {
          id: 'toad_tackle_shop',
          kind: 'tackle_shop',
          label: !saveState.fishing.hasRod
            ? "Toad's Tackle & Boat Shop (FREE Twig Rod!)"
            : "Toad's Tackle & Boat Shop",
          actionShort: !saveState.fishing.hasRod ? 'Free Rod & Shop' : 'Tackle & Boats',
          description: 'Free Twig Rod, fishing rods, bait, boats & river quests',
          canAct: true,
        },
        execute: () => {
          bunnyAudio.playInteract();
          if (!saveState.fishing.hasRod) {
            claimFreeTwigRod(false);
          }
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          callbacks.onShortcut('tackle_shop');
        },
      });
    }

    const nearCarNow = themedCars.getNearestCar(playerPos.x, playerPos.z, 5.2);
    if (nearCarNow) {
      const carLevel = saveState.carUpgrades[nearCarNow.def.id] ?? 1;
      addCandidate(nearCarNow.dist, 1.35, {
        info: {
          id: nearCarNow.def.id,
          kind: 'car_drive',
          label: `Drive ${nearCarNow.def.name} (Lv.${carLevel})!`,
          actionShort: 'Get In',
          description: nearCarNow.def.tagline,
          canAct: true,
        },
        execute: () => mountCar(nearCarNow.def.id),
      });
    }

    const dGarage = Math.hypot(
      playerPos.x - themedCars.garagePos.x,
      playerPos.z - themedCars.garagePos.z,
    );
    if (dGarage <= 6.2) {
      addCandidate(dGarage, 1.05, {
        info: {
          id: 'mechanic_shop',
          kind: 'mechanic_shop',
          label: 'Wrench & Whiskers Garage',
          actionShort: 'Car Upgrades',
          description: 'Upgrade all 6 themed Bunnyburrow cars or summon a ride to the driveway',
          canAct: true,
        },
        execute: () => {
          bunnyAudio.playInteract();
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          callbacks.onShortcut('mechanic_shop');
        },
      });
    }

    // Free Twig Rod Stands at major docks & lakes (super obvious until the player has a rod!)
    if (!saveState.fishing.hasRod) {
      for (const st of FREE_ROD_STANDS) {
        const dStand = Math.hypot(playerPos.x - st.x, playerPos.z - st.z);
        if (dStand <= 4.1) {
          addCandidate(dStand, 2.0, {
            info: {
              id: st.id,
              kind: 'free_rod_stand',
              label: 'Pick Up FREE Twig Fishing Rod! (+3 Bait)',
              actionShort: 'Grab Free Rod',
              description: `${st.name} — fish from any river, pond, or Sunbeam Lake shore!`,
              canAct: true,
            },
            execute: () => {
              claimFreeTwigRod(true);
            },
          });
          break;
        }
      }
    }

    const dRace = Math.hypot(playerPos.x - WATERFALL_DOCK.x, playerPos.z - WATERFALL_DOCK.z);
    if (!activeRiverRaceRuntime && dRace <= 5.0) {
      addCandidate(dRace, 0.9, {
        info: {
          id: 'river_race_start',
          kind: 'river_race',
          label: `Bramble River Race (Gold: ${RIVER_RACE_GOLD_SEC}s)`,
          actionShort: 'Start Race',
          description: 'Race downstream to Village Dock for the Captain Hat!',
          canAct: true,
        },
        execute: () => startRiverRace(),
      });
    }

    // Tighter 5.6m reach so moored boats at docks never steal clicks from nearby land stalls/NPCs
    const nearBoatNow = boatsSystem.getNearestBoat(playerPos.x, playerPos.z, 5.6);
    if (nearBoatNow) {
      const bSpec = BOAT_CATALOG[nearBoatNow.boat.type];
      const unlocked =
        nearBoatNow.boat.type !== 'carrot_speedboat' ||
        saveState.boating.unlockedBoats.includes('carrot_speedboat') ||
        saveState.level >= 6;
      addCandidate(nearBoatNow.dist, 0.4, {
        info: {
          id: nearBoatNow.boat.id,
          kind: 'boat_enter',
          label: unlocked
            ? `Hop in ${bSpec.name}!`
            : `${bSpec.name} (Unlock at Toad's Tackle Shop)`,
          actionShort: unlocked ? 'Hop In' : 'Locked',
          description: nearBoatNow.boat.isAbandoned
            ? 'Abandoned shore boat — hop right in and go!'
            : bSpec.tagline,
          canAct: unlocked,
        },
        execute: () => {
          if (!unlocked) {
            emitToast({
              kind: 'info',
              title: `${bSpec.name} Locked`,
              subtitle: `Unlock it at Toad's Tackle Shop (${bSpec.unlockCostCarrots} Carrots or Lv ${bSpec.unlockLevel ?? 6})!`,
            });
            return;
          }
          if (
            nearBoatNow.boat.type === 'carrot_speedboat' &&
            saveState.level >= 6 &&
            !saveState.boating.unlockedBoats.includes('carrot_speedboat')
          ) {
            saveState.boating.unlockedBoats.push('carrot_speedboat');
          }
          boatsSystem.enterBoat(nearBoatNow.boat, saveState.boating, saveState.rescuedBabies.length);
          bunny.setWearingLifeVest(true);
          bunny.contactShadow.visible = false;
          isSwimming = false;
          bunnyAudio.playSplash();
          completeRiverQuest('river_first_ride');
          pushHudSnapshot(false);
        },
      });
    }

    const dPie = Math.hypot(playerPos.x - VILLAGE_HOME_DOCK.x, playerPos.z - VILLAGE_HOME_DOCK.z);
    if (!activePieFerryRuntime && dPie <= 4.6) {
      addCandidate(dPie, 0.3, {
        info: {
          id: 'hazel_pie_ferry',
          kind: 'pie_ferry',
          label: "Hazel's Pie Ferry (75s Delivery)",
          actionShort: 'Ferry Pies',
          description: 'Deliver warm pies downstream to Meadow Picnic Dock!',
          canAct: true,
        },
        execute: () => startPieFerry(),
      });
    }

    if (worldEvents.isNearMerchantWagon(playerPos, 5.2)) {
      const evt = worldEvents.getActiveWorldEvent();
      const d = evt ? Math.hypot(playerPos.x - evt.x, playerPos.z - evt.z) : 3.0;
      addCandidate(d, 1.2, {
        info: {
          id: 'merchant_wagon',
          kind: 'merchant_wagon',
          label: "Shop Pippin's Traveling Cart (Rare Swaps!)",
          actionShort: "Pippin's Cart",
          description: 'Trade harvest for Golden Carrots, Clovers & XP Crates',
          canAct: true,
        },
        execute: () => {
          bunnyAudio.playInteract();
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          callbacks.onShortcut('merchant');
        },
      });
    }

    const dProj = Math.hypot(playerPos.x - PROJECTS_STAND_POS.x, playerPos.z - PROJECTS_STAND_POS.z);
    if (dProj <= 4.5) {
      addCandidate(dProj, 1.0, {
        info: {
          id: 'projects_stand',
          kind: 'projects_stand',
          label: `Carpenter's Workshop (${saveState.builtProjects.length}/${VILLAGE_PROJECTS.length} Built)`,
          actionShort: 'Village Builder',
          description: 'Build & upgrade 3D structures, Hide & Seek & Valley Events',
          canAct: true,
        },
        execute: () => {
          bunnyAudio.playInteract();
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          callbacks.onShortcut('projects');
        },
      });
    }

    const dWell = Math.hypot(playerPos.x - 0, playerPos.z - -7);
    if (saveState.builtProjects.includes('wishing_fountain') && dWell <= 3.7) {
      addCandidate(dWell, 0.8, {
        info: {
          id: 'wishing_well',
          kind: 'wishing_well',
          label:
            wishingWellCooldown <= 0
              ? 'Toss a Wish into Starlight Well (+45 XP & Sprint!)'
              : `Starlight Wishing Well (ready in ${Math.ceil(wishingWellCooldown)}s)`,
          actionShort: 'Make a Wish',
          description: 'Upgraded Starlight Wishing Fountain',
          canAct: wishingWellCooldown <= 0,
        },
        execute: () => {
          bunny.triggerActionAnim('wish');
          const wellLvl = Math.max(1, saveState.projectLevels?.wishing_fountain ?? 1);
          const wellDef = VILLAGE_PROJECTS.find((p) => p.id === 'wishing_fountain');
          const wellTier = wellDef?.levelUpgrades.find((u) => u.level === wellLvl);
          if (wishingWellCooldown <= 0) {
            wishingWellCooldown = 35;
            const boostSec = 26 + wellLvl * 5;
            const wishXp = 35 + wellLvl * 10;
            const wishScore = 75 + wellLvl * 20;
            speedBuffTimer = Math.max(speedBuffTimer, boostSec);
            if (wellLvl >= 4) saveState.carrots += wellLvl >= 5 ? 5 : 3;
            bunnyAudio.playCrystalChime();
            collectibles.spawnEffectBurst(0, getTerrainHeight(0, -7) + 1.6, -7, 'golden_carrot', 18 + wellLvl * 2);
            awardScore(wishScore);
            awardXp(wishXp, true);
            emitToast({
              kind: 'golden',
              title: `Starlight Wish Granted! (Lv.${wellLvl})`,
              subtitle: `${wellTier ? `${wellTier.interactBonusMsg} · ` : ''}+${wishXp} XP · ${boostSec}s Sprint Boost!`,
            });
            persistProgress(false);
          } else {
            bunnyAudio.playCozyChime();
            emitToast({
              kind: 'info',
              title: `Starlight Wishing Well (Lv.${wellLvl})`,
              subtitle: `The waters sparkle softly! Next wish ready in ${Math.ceil(wishingWellCooldown)}s.`,
            });
          }
          pushHudSnapshot(false);
        },
      });
    }

    // All other built Village Projects are directly interactive when you visit them!
    for (const proj of VILLAGE_PROJECTS) {
      if (proj.id === 'wishing_fountain' || proj.id === 'burrow_makeover') continue;
      if (!saveState.builtProjects.includes(proj.id)) continue;
      const d = Math.hypot(playerPos.x - proj.x, playerPos.z - proj.z);
      if (d <= 4.3) {
        const rem = activityCooldowns.get(`proj_${proj.id}`) ?? 0;
        const lvl = Math.max(1, saveState.projectLevels?.[proj.id] ?? 1);
        addCandidate(d, 0.6, {
          info: {
            id: `proj_${proj.id}`,
            kind: 'village_project',
            label:
              rem > 0
                ? `${proj.name} Lv ${lvl} (${Math.ceil(rem)}s)`
                : `${proj.interactLabel} (Lv ${lvl})`,
            actionShort: proj.interactLabel,
            description: proj.perkLabel,
            canAct: rem <= 0,
          },
          execute: () => interactBuiltProject(proj),
        });
      }
    }

    const arcadeGuideDist = Math.hypot(
      playerPos.x - DOWNTOWN_ARCADE_GUIDE_POS.x,
      playerPos.z - DOWNTOWN_ARCADE_GUIDE_POS.z,
    );
    if (arcadeGuideDist <= 4.3) {
      addCandidate(arcadeGuideDist, 0.9, {
        info: {
          id: 'cloverfield_arcade_guide',
          kind: 'minigames_hub',
          label: 'Cloverfield Arcade Guide',
          actionShort: 'Open Arcade Games',
          description: 'See all 4 Cloverfield Arcade booths, high scores & prizes!',
          canAct: true,
        },
        execute: () => {
          bunnyAudio.playInteract();
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          callbacks.onShortcut('minigames_hub');
        },
      });
    }

    for (const booth of ARCADE_BOOTH_LOCATIONS) {
      const dist = Math.hypot(playerPos.x - booth.x, playerPos.z - booth.z);
      const maxDist =
        booth.game === 'hare_vester' || booth.game === 'root_loot'
          ? 5.0
          : booth.game === 'hop_run'
            ? 4.7
            : 4.5;
      if (dist > maxDist) continue;

      if (booth.game === 'brigade') {
        const sunBonus = isFullSunflowerGarden(saveState.garden, Date.now()) ? 1 : 0;
        const roadLevel = Math.min(LEVEL_COUNT, (saveState.brigadeUpgrades?.roadCleared ?? 0) + 1);
        addCandidate(dist, 0.9, {
          info: {
            id: booth.id,
            kind: 'brigade_post',
            label: `${booth.label} (Level ${roadLevel} of ${LEVEL_COUNT})`,
            actionShort: 'Play Bunny Brigade',
            description: sunBonus
              ? 'Lead your bunnies up the road (+1 Sunflower Garden bonus!)'
              : 'Lead your bunnies up the road',
            canAct: true,
          },
          execute: () => {
            bunnyAudio.playInteract();
            if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
            callbacks.onShortcut('brigade');
          },
        });
      } else if (booth.game === 'hop_run') {
        addCandidate(dist, 0.85, {
          info: {
            id: booth.id,
            kind: 'hop_run_booth',
            label: booth.label,
            actionShort: 'Enter Hop-Run',
            description: 'Full-screen 3D obstacle-course championship & judges!',
            canAct: true,
          },
          execute: () => {
            bunnyAudio.playInteract();
            if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
            callbacks.onShortcut('hop_run');
          },
        });
      } else if (booth.game === 'hare_vester') {
        addCandidate(dist, 0.85, {
          info: {
            id: booth.id,
            kind: 'hare_vester_booth',
            label: booth.label,
            actionShort: 'Play Hare-vester',
            description: 'Full-screen corn-harvesting tractor derby & County Fair scale!',
            canAct: true,
          },
          execute: () => {
            bunnyAudio.playInteract();
            if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
            callbacks.onShortcut('hare_vester');
          },
        });
      } else if (booth.game === 'root_loot') {
        addCandidate(dist, 0.85, {
          info: {
            id: booth.id,
            kind: 'root_loot_arch',
            label: booth.label,
            actionShort: 'Play Root & Loot',
            description: 'Full-screen 2D side-scrolling platformer through Clover Garden!',
            canAct: true,
          },
          execute: () => {
            bunnyAudio.playInteract();
            if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
            callbacks.onShortcut('root_loot');
          },
        });
      } else if (booth.game === 'burrow_bedtime') {
        addCandidate(dist, 0.85, {
          info: {
            id: booth.id,
            kind: 'burrow_bedtime_table',
            label: booth.label,
            actionShort: 'Play Burrow Bedtime',
            description: 'Cozy puzzle table: match sleepy bunnies into snug burrow pods!',
            canAct: true,
          },
          execute: () => {
            bunnyAudio.playInteract();
            if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
            callbacks.onShortcut('burrow_bedtime');
          },
        });
      }
    }

    const dOrders = Math.hypot(playerPos.x - ORDER_BOARD_POS.x, playerPos.z - ORDER_BOARD_POS.z);
    if (dOrders <= 4.6) {
      addCandidate(dOrders, 1.0, {
        info: {
          id: 'order_board',
          kind: 'order_board',
          label:
            readyOrderCount > 0
              ? `Cloverfield Village Market (${readyOrderCount} Ready!)`
              : 'Cloverfield Village Market',
          actionShort: readyOrderCount > 0 ? 'Open Market' : 'Village Market',
          description:
            readyOrderCount > 0
              ? 'Deliver orders, buy garden seeds & trade goods'
              : 'Villager orders, garden seeds & valley trades',
          canAct: true,
        },
        execute: () => openOrderBoard(),
      });
    }

    const nearestPatch = burrowGarden.getNearestPatch(playerPos.x, playerPos.z, 1.75);
    if (nearestPatch) {
      const pid = nearestPatch.patchId;
      let patchInfo: NonNullable<HudSnapshot['nearbyInteractable']>;
      if (pid >= saveState.garden.unlockedPatches) {
        const canAfford = saveState.carrots >= GARDEN_PATCH_UNLOCK_COST;
        patchInfo = {
          id: `garden_patch_${pid}`,
          kind: 'garden_patch',
          label: `Unlock +3 Garden Patches (${GARDEN_PATCH_UNLOCK_COST} Carrots)`,
          actionShort: canAfford ? 'Unlock +3' : 'Need 150 🥕',
          description: `${saveState.garden.unlockedPatches}/${GARDEN_MAX_PATCHES} patches currently unlocked`,
          canAct: canAfford,
        };
      } else {
        const patch = saveState.garden.patches[pid];
        if (!patch || !patch.seed) {
          patchInfo = {
            id: `garden_patch_${pid}`,
            kind: 'garden_patch',
            label: `Garden Patch #${pid + 1} · Plant a Seed`,
            actionShort: 'Plant',
            description: 'Choose a seed from your pouch or buy from Oliver',
            canAct: true,
          };
        } else {
          const def = GARDEN_SEEDS[patch.seed];
          const status = getPatchGrowthStatus(patch, Date.now());
          if (status.isReady) {
            patchInfo = {
              id: `garden_patch_${pid}`,
              kind: 'garden_patch',
              label: `Harvest ${def.shortName}!`,
              actionShort: 'Harvest',
              description: patch.watered
                ? 'Ready to pick! (+25% watered bonus)'
                : 'Ready to pick! (10% Giant crop chance)',
              canAct: true,
            };
          } else if (!patch.watered) {
            patchInfo = {
              id: `garden_patch_${pid}`,
              kind: 'garden_patch',
              label: `Water ${def.shortName} (+25% Yield)`,
              actionShort: 'Water',
              description: `Growing · ${formatGardenTimer(status.remainingSec)} left`,
              canAct: true,
            };
          } else {
            patchInfo = {
              id: `garden_patch_${pid}`,
              kind: 'garden_patch',
              label: `${def.shortName} · ${formatGardenTimer(status.remainingSec)} left`,
              actionShort: 'Growing',
              description: 'Watered (+25% yield bonus)',
              canAct: false,
            };
          }
        }
      }
      addCandidate(nearestPatch.dist, 1.3, {
        info: patchInfo,
        execute: () => interactWithGardenPatch(pid),
      });
    }

    const dSeed = Math.hypot(playerPos.x - SEED_STALL_POS.x, playerPos.z - SEED_STALL_POS.z);
    if (dSeed <= 4.6) {
      addCandidate(dSeed, 1.6, {
        info: {
          id: 'oliver_seed_shop',
          kind: 'seed_shop',
          label: "Open Oliver's Seed Shop",
          actionShort: 'Seed Shop',
          description: 'Buy Carrot, Clover, Wild Berry & Sunflower seeds',
          canAct: true,
        },
        execute: () => {
          bunnyAudio.playInteract();
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock();
          callbacks.onShortcut('seed_shop');
        },
      });
    }

    const dBell = Math.hypot(playerPos.x - REGROW_BELL_POS.x, playerPos.z - REGROW_BELL_POS.z);
    if (dBell <= 3.6) {
      addCandidate(dBell, 0.9, {
        info: {
          id: 'regrow_bell',
          kind: 'regrow',
          label: 'Ring Springtime Bell to regrow carrots & clovers',
          actionShort: 'Regrow Harvest',
          description: 'Replenish outdoor items across Bunnyburrow',
          canAct: true,
        },
        execute: () => regrowCountryside(),
      });
    }

    const dArch = Math.hypot(
      playerPos.x - RIDGE_CRYSTAL_ARCH_POS.x,
      playerPos.z - RIDGE_CRYSTAL_ARCH_POS.z,
    );
    if (dArch <= 4.4) {
      addCandidate(dArch, 0.9, {
        info: {
          id: 'ridge_crystal_arch',
          kind: 'quest',
          label: 'Chime the Starlight Crystal Arch (+Speed & XP)',
          actionShort: 'Chime Crystal Arch',
          description: 'Resonate the sculpted Starlight Ridge crystals',
          canAct: true,
        },
        execute: () => activateCrystalArchChime(),
      });
    }

    // Buttercup Windmill Grain Milling Activity
    const dMill = Math.hypot(playerPos.x - WINDMILL_POS.x, playerPos.z - WINDMILL_POS.z);
    if (dMill <= 4.6) {
      const rem = activityCooldowns.get('buttercup_windmill') ?? 0;
      addCandidate(dMill, 0.8, {
        info: {
          id: 'buttercup_windmill',
          kind: 'windmill',
          label:
            rem > 0
              ? `Buttercup Windmill (ready in ${Math.ceil(rem)}s)`
              : 'Spin Windmill & Mill Golden Grain (+3 Carrots & +22 XP)',
          actionShort: 'Mill Grain',
          description: 'Pull the windmill brake lever to mill fresh flour!',
          canAct: rem <= 0,
        },
        execute: () => interactWindmill(),
      });
    }

    // Interactive Celebration Cake (after Hazel's Cake quest!)
    if (saveState.completedQuests.includes('hazel_celebration_cake')) {
      const dCake = Math.hypot(
        playerPos.x - CELEBRATION_CAKE_POS.x,
        playerPos.z - CELEBRATION_CAKE_POS.z,
      );
      if (dCake <= 3.6) {
        const rem = activityCooldowns.get('celebration_cake') ?? 0;
        addCandidate(dCake, 0.75, {
          info: {
            id: 'celebration_cake',
            kind: 'celebration_cake',
            label:
              rem > 0
                ? `Celebration Cake (slice ready in ${Math.ceil(rem)}s)`
                : 'Cut a Celebration Cake Slice (+Speed Boost & +18 XP)',
            actionShort: 'Taste Cake',
            description: 'Hazel’s grand village celebration cake!',
            canAct: rem <= 0,
          },
          execute: () => celebrateAtCake(),
        });
      }
    }

    // Shakeable Apple Orchard Trees (collect apples with E / Enter!)
    for (const tree of APPLE_ORCHARD_TREES) {
      const d = Math.hypot(playerPos.x - tree.x, playerPos.z - tree.z);
      if (d <= 3.45) {
        const rem = activityCooldowns.get(`apple_tree_${tree.id}`) ?? 0;
        addCandidate(d, 0.7, {
          info: {
            id: tree.id,
            kind: 'apple_tree',
            label:
              rem > 0
                ? `Apple Tree (ripening ${Math.ceil(rem)}s)`
                : 'Shake Apple Tree for Fresh Apples (+2 Apples & +15 XP)',
            actionShort: 'Shake Tree',
            description: 'Press Enter or E to shake ripe orchard apples down!',
            canAct: rem <= 0,
          },
          execute: () => shakeAppleTree(tree),
        });
        break;
      }
    }

    // Friendly Animated Farm Animals around Red Barn & Meadow (Horses are rideable!)
    for (const animal of FARM_ANIMALS) {
      const liveHorse = animal.kind === 'horse' ? horseStates.get(animal.id) : null;
      const ax = liveHorse ? liveHorse.x : animal.x;
      const az = liveHorse ? liveHorse.z : animal.z;
      const d = Math.hypot(playerPos.x - ax, playerPos.z - az);
      if (liveHorse && d <= 3.85) {
        addCandidate(d, 0.95, {
          info: {
            id: animal.id,
            kind: 'horse_ride',
            label: `Mount & Ride ${animal.name} (${animal.soundHint})`,
            actionShort: `Ride ${animal.name}`,
            description: 'Hop into the saddle and gallop across Bunnyburrow!',
            canAct: true,
          },
          execute: () => mountHorse(animal.id),
        });
        break;
      }
      if (!liveHorse && d <= 3.1) {
        addCandidate(d, 0.65, {
          info: {
            id: animal.id,
            kind: 'farm_animal',
            label: `Pet ${animal.name} (${animal.soundHint})`,
            actionShort: `Pet ${animal.name}`,
            description: 'Cozy Buttercup Meadows farm friend',
            canAct: true,
          },
          execute: () => petFarmAnimal(animal),
        });
        break;
      }
    }

    // Buttercup Farm Bunny Hut (cozy home for rescued bunnies #21+)
    const dFarmHut = Math.hypot(playerPos.x - FARM_BUNNY_HUT_POS.x, playerPos.z - FARM_BUNNY_HUT_POS.z);
    if (dFarmHut <= 4.6) {
      const hutCount = babyBunnies.getFarmHutCount();
      const cdRem = activityCooldowns.get('farm_bunny_hut') ?? 0;
      addCandidate(dFarmHut, 0.85, {
        info: {
          id: 'farm_bunny_hut',
          kind: 'farm_bunny_hut',
          label:
            hutCount > 0
              ? `Visit Farm Bunny Hut (${hutCount} ${hutCount === 1 ? 'bunny' : 'bunnies'} inside!)`
              : `Farm Bunny Hut (Rescued bunnies #${MAX_DOWNTOWN_BABIES + 1}+ live here!)`,
          actionShort: hutCount > 0 ? 'Wave at Bunny Hut' : 'Peek Inside Hut',
          description:
            hutCount > 0
              ? 'Cozy countryside retreat for your rescued farm bunnies'
              : `First ${MAX_DOWNTOWN_BABIES} rescued bunnies live downtown; the rest move here!`,
          canAct: true,
        },
        execute: () => {
          bunny.triggerActionAnim('wish');
          worldEnv.triggerFarmHutWave();
          const names = babyBunnies.getFarmHutBunnyNames();
          if (names.length === 0) {
            bunnyAudio.playCozyChime();
            emitToast({
              kind: 'info',
              title: 'Cozy Farm Bunny Hut',
              subtitle: `Once you rescue more than ${MAX_DOWNTOWN_BABIES} babies, new rescues move in here so Downtown stays spacious!`,
            });
          } else if (cdRem <= 0) {
            activityCooldowns.set('farm_bunny_hut', 22);
            const bonusCarrots = Math.min(8, 2 + Math.floor(names.length / 3));
            const bonusXp = 22 + Math.min(30, names.length * 2);
            saveState.carrots += bonusCarrots;
            awardXp(bonusXp, true);
            awardScore(bonusXp * 3);
            bunnyAudio.playBabyRescue();
            collectibles.spawnEffectBurst(
              FARM_BUNNY_HUT_POS.x,
              getTerrainHeight(FARM_BUNNY_HUT_POS.x, FARM_BUNNY_HUT_POS.z) + 1.8,
              FARM_BUNNY_HUT_POS.z,
              'golden_carrot',
              16,
            );
            const sample = names.slice(0, 4).join(', ');
            emitToast({
              kind: 'rescue',
              title: `Bunny Hut Cheer! (${names.length} Residents)`,
              subtitle: `${sample}${names.length > 4 ? ` +${names.length - 4} more` : ''} waved from the porch! +${bonusCarrots} Carrots · +${bonusXp} XP`,
            });
            recordCompletedActivity('farm', 'auto_farm_hut');
            persistProgress(false);
          } else {
            bunnyAudio.playCozyChime();
            emitToast({
              kind: 'info',
              title: `Farm Bunny Hut (${names.length} Residents)`,
              subtitle: `Snuggling with hay & carrots! Next treat gift in ${Math.ceil(cdRem)}s.`,
            });
          }
          pushHudSnapshot(false);
        },
      });
    }

    // Buttercup Farm Mini-Game 1: Golden Egg Scramble
    const dEggGame = Math.hypot(playerPos.x - FARM_EGG_GAME_POS.x, playerPos.z - FARM_EGG_GAME_POS.z);
    if (dEggGame <= 3.6) {
      addCandidate(dEggGame, 0.9, {
        info: {
          id: 'farm_egg_game',
          kind: 'farm_egg_game',
          label: farmMiniGames.getActiveKind() === 'egg_scramble'
            ? 'Restart Golden Egg Scramble'
            : 'Golden Egg Scramble (40s Farm Mini-Game)',
          actionShort: 'Play Egg Scramble',
          description: 'Collect 10 glowing farm eggs before time runs out!',
          canAct: true,
        },
        execute: () => {
          if (activeTrialRuntime) {
            activeTrialRuntime = null;
            worldEnv.setActiveTrial(null, 0);
          }
          farmMiniGames.startEggScramble();
          bunnyAudio.playBell();
          emitToast({
            kind: 'trial',
            title: 'Golden Egg Scramble Started!',
            subtitle: 'Dash around Buttercup Farm and grab all 10 glowing eggs in 40s!',
          });
          pushHudSnapshot(false);
        },
      });
    }

    // Buttercup Farm Mini-Game 2: Sunny Sheep Roundup
    const dSheepGame = Math.hypot(playerPos.x - FARM_SHEEP_GAME_POS.x, playerPos.z - FARM_SHEEP_GAME_POS.z);
    if (dSheepGame <= 3.6) {
      addCandidate(dSheepGame, 0.9, {
        info: {
          id: 'farm_sheep_game',
          kind: 'farm_sheep_game',
          label: farmMiniGames.getActiveKind() === 'sheep_roundup'
            ? 'Restart Sunny Sheep Roundup'
            : 'Sunny Sheep Roundup (50s Herding Challenge)',
          actionShort: 'Play Sheep Roundup',
          description: 'Herd 5 golden-halo lambs into the glowing green Barn Pen!',
          canAct: true,
        },
        execute: () => {
          if (activeTrialRuntime) {
            activeTrialRuntime = null;
            worldEnv.setActiveTrial(null, 0);
          }
          farmMiniGames.startSheepRoundup();
          bunnyAudio.playBell();
          emitToast({
            kind: 'trial',
            title: 'Sunny Sheep Roundup Started!',
            subtitle: 'Guide all 5 golden-halo lambs into the green glowing Barn Pen!',
          });
          pushHudSnapshot(false);
        },
      });
    }

    // Horse Show-Jumping Arena Start Sign
    const dArenaSign = Math.hypot(playerPos.x - HORSE_ARENA_SIGN_POS.x, playerPos.z - HORSE_ARENA_SIGN_POS.z);
    if (dArenaSign <= 4.2) {
      addCandidate(dArenaSign, 0.95, {
        info: {
          id: 'horse_jumping_sign',
          kind: 'farm_egg_game',
          label:
            coursesAndCorn.getActiveCourseKind() === 'horse_jumping'
              ? 'Restart Horse Show-Jumping'
              : 'Horse Show-Jumping Arena (3 Judges · 7 Jumps)',
          actionShort: 'Start Jumping',
          description: 'Leap 7 real jumps and earn official Judge Scorecards!',
          canAct: true,
        },
        execute: () => {
          if (activeTrialRuntime) {
            activeTrialRuntime = null;
            worldEnv.setActiveTrial(null, 0);
          }
          farmMiniGames.cancel();
          const horse =
            (activeMount?.kind === 'horse' ? horseStates.get(activeMount.horseId) : undefined) ??
            horseStates.get('animal_horse_chestnut') ??
            horseStates.get('animal_horse_maple') ??
            Array.from(horseStates.values())[0];
          if (horse) {
            horse.x = HORSE_ARENA_START_POS.x;
            horse.z = HORSE_ARENA_START_POS.z;
            horse.yaw = HORSE_ARENA_START_POS.yaw;
            horse.y = getGroundY(horse.x, horse.z);
            playerPos.set(horse.x, horse.y, horse.z);
            playerYaw = horse.yaw;
            targetCameraYaw = horse.yaw + Math.PI;
            cameraYaw = horse.yaw + Math.PI;
            mountHorse(horse.id);
          }
          coursesAndCorn.startHorseJumping();
          bunnyAudio.playBell();
          emitToast({
            kind: 'trial',
            title: 'Show-Jumping Course Started!',
            subtitle: 'Leap all 7 jumps with Space! 3 Bunny Judges are scoring every clear!',
          });
          pushHudSnapshot(false);
        },
      });
    }

    // Golden Cornfield Tractor Obstacle Course Start Sign
    const dTractorSign = Math.hypot(
      playerPos.x - TRACTOR_COURSE_SIGN_POS.x,
      playerPos.z - TRACTOR_COURSE_SIGN_POS.z,
    );
    if (dTractorSign <= 4.2) {
      addCandidate(dTractorSign, 0.95, {
        info: {
          id: 'tractor_course_sign',
          kind: 'farm_sheep_game',
          label:
            coursesAndCorn.getActiveCourseKind() === 'tractor_course'
              ? 'Restart Tractor Cornfield Course'
              : 'Tractor Obstacle Course (Harvest Corn!)',
          actionShort: 'Start Course',
          description: 'Weave through 8 gates while harvesting fresh golden corn!',
          canAct: true,
        },
        execute: () => {
          if (activeTrialRuntime) {
            activeTrialRuntime = null;
            worldEnv.setActiveTrial(null, 0);
          }
          farmMiniGames.cancel();
          tractorState.x = TRACTOR_COURSE_START_POS.x;
          tractorState.z = TRACTOR_COURSE_START_POS.z;
          tractorState.yaw = TRACTOR_COURSE_START_POS.yaw;
          tractorState.speed = 0;
          tractorState.steer = 0;
          playerPos.set(tractorState.x, getGroundY(tractorState.x, tractorState.z), tractorState.z);
          playerYaw = tractorState.yaw;
          targetCameraYaw = tractorState.yaw + Math.PI;
          cameraYaw = tractorState.yaw + Math.PI;
          mountTractor();
          coursesAndCorn.startTractorCourse();
          bunnyAudio.playBell();
          emitToast({
            kind: 'trial',
            title: 'Tractor Cornfield Course Started!',
            subtitle: 'Drive through all 8 gates & harvest golden corn right behind you!',
          });
          pushHudSnapshot(false);
        },
      });
    }

    // Buttercup Farm & Outer Borderlands interactive outdoor activity structures
    for (const spot of OUTDOOR_ACTIVITY_SPOTS) {
      if (spot.id === 'farm_tractor') {
        const dTractor = Math.hypot(playerPos.x - tractorState.x, playerPos.z - tractorState.z);
        if (dTractor <= 4.4) {
          addCandidate(dTractor, 1.05, {
            info: {
              id: 'farm_tractor',
              kind: 'tractor_drive',
              label: 'Climb onto Red Farm Tractor & Drive!',
              actionShort: 'Drive Tractor',
              description: 'Hop in the seat and drive around the countryside!',
              canAct: true,
            },
            execute: () => mountTractor(),
          });
          break;
        }
        continue;
      }
      const d = Math.hypot(playerPos.x - spot.x, playerPos.z - spot.z);
      if (d <= spot.interactRadius) {
        addCandidate(d, 0.45, {
          info: {
            id: spot.id,
            kind: 'village_project',
            label: `${spot.actionLabel} — ${spot.name}`,
            actionShort: spot.actionLabel,
            description: 'Interactive countryside landmark & mini-activity',
            canAct: true,
          },
          execute: () => interactOutdoorSpot(spot),
        });
        break;
      }
    }

    for (const course of TRIAL_COURSES) {
      const d = Math.hypot(playerPos.x - course.startX, playerPos.z - course.startZ);
      if (d <= 3.4) {
        addCandidate(d, 0.85, {
          info: {
            id: course.id,
            kind: 'trial',
            label: `${course.name} (${course.timeLimitSec}s)`,
            actionShort: activeTrialRuntime ? 'Restart Dash' : 'Start Dash',
            description: `Hop through ${course.rings.length} golden rings`,
            canAct: true,
          },
          execute: () => startTrial(course),
        });
        break;
      }
    }

    const nearbyNpc = npcs.findNearbyNpc(playerPos, 3.45, playerYaw);
    if (nearbyNpc) {
      const d = Math.hypot(playerPos.x - nearbyNpc.x, playerPos.z - nearbyNpc.z);
      const isNew = !saveState.befriendedNpcs.includes(nearbyNpc.def.id);
      addCandidate(d, 0.8, {
        info: {
          id: `npc_${nearbyNpc.def.id}`,
          kind: 'npc',
          label: isNew
            ? `Meet ${nearbyNpc.def.name} (${nearbyNpc.def.role})`
            : `Chat with ${nearbyNpc.def.name}`,
          actionShort: `Talk to ${nearbyNpc.def.name}`,
          description: nearbyNpc.def.role,
          canAct: true,
        },
        execute: () => talkToNpcDef(nearbyNpc.def),
      });
    }

    for (const door of HOUSE_DOORS) {
      if (door.parentInteriorId) continue;
      const d = Math.hypot(playerPos.x - door.outsideX, playerPos.z - door.outsideZ);
      const triggerRadius = door.id === GRAND_LODGE_ID ? 4.4 : 2.95;
      if (d <= triggerRadius) {
        addCandidate(d, 0.85, {
          info: {
            id: door.id,
            kind: 'enter_house',
            label: `Enter ${door.name}`,
            actionShort: 'Go Inside',
            description: door.name,
            canAct: true,
          },
          execute: () => startEnterHouse(door),
        });
        break;
      }
    }

    const nearbyVillageBaby = babyBunnies.findNearbyVillageBaby(playerPos, 2.55, playerYaw);
    if (nearbyVillageBaby) {
      const d = Math.hypot(playerPos.x - nearbyVillageBaby.x, playerPos.z - nearbyVillageBaby.z);
      addCandidate(d, 0.1, {
        info: {
          id: `village_${nearbyVillageBaby.def.id}`,
          kind: 'village_baby',
          label: `Say hi to ${nearbyVillageBaby.def.name}`,
          actionShort: `Hug ${nearbyVillageBaby.def.name}`,
          description: nearbyVillageBaby.def.personality,
          canAct: true,
        },
        execute: () => talkToVillageBaby(nearbyVillageBaby.def),
      });
    }

    // Allow starting fishing via E/Enter on a quiet shoreline ONLY when no other interactable is nearby
    if (candidates.length === 0 && !fishingRuntime.active && saveState.fishing.hasRod) {
      const shore = findNearbyFishingShore();
      if (shore) {
        addCandidate(3.8, -0.35, {
          info: {
            id: `fish_${shore.waterBody}`,
            kind: 'fish_spot',
            label: `Go Fishing in ${shore.label} (Press G or E)`,
            actionShort: 'Cast Rod',
            description: 'Fish from any shore — hold to charge cast & aim for rippling hotspots!',
            canAct: true,
          },
          execute: () => {
            enterFishingMode();
          },
        });
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => a.score - b.score);
    return candidates[0].item;
  };

  const handleInteract = () => {
    if (fishingRuntime.active) return;
    const boardChoices = createOrderBoardChoices(saveState.ordersCompleted);
    const readyOrderCount = boardChoices.filter((o) => canAffordCost(o.cost)).length;
    const resolved = resolveNearbyInteraction(readyOrderCount);
    if (resolved) {
      resolved.execute();
      return;
    }
    if (!currentInterior && boatsSystem.getActiveBoat()) {
      emitToast({
        kind: 'info',
        title: 'Steer Closer to a Bank or Dock!',
        subtitle: 'Pull near any shore, island, or dock to hop out safely.',
      });
    }
  };

  // ---------------------------------------------------------------------------
  // 6. Input & Resize Listeners
  // ---------------------------------------------------------------------------
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.repeat || suspended) return;
    if (e.code === 'Escape') {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      if (fishingRuntime.active) {
        if (fishingRuntime.phase === 'caught' && fishingRuntime.pendingCatch) {
          // Wait for an explicit Keep or Release choice — never auto-resolve irreversibly
          return;
        }
        exitFishingMode();
        return;
      }
      callbacks.onShortcut('pause');
      return;
    }
    if (e.code === 'KeyM') {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      callbacks.onShortcut('map');
      return;
    }
    if (e.code === 'KeyC') {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      callbacks.onShortcut('customize');
      return;
    }
    if (e.code === 'KeyB' || e.code === 'KeyI') {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      callbacks.onShortcut('backpack');
      return;
    }
    if (e.code === 'KeyJ') {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      callbacks.onShortcut('journal');
      return;
    }
    if (e.code === 'KeyL') {
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock();
      }
      callbacks.onShortcut('board');
      return;
    }
    if (paused) return;

    keys.add(e.code);
    if (e.code === 'KeyG') {
      e.preventDefault();
      if (fishingRuntime.active) {
        if (fishingRuntime.phase !== 'caught') {
          exitFishingMode();
        }
      } else {
        enterFishingMode();
      }
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (fishingRuntime.active) {
        setFishingActionPressed(true);
      } else {
        jumpBufferTimer = 0.14;
      }
    } else if (e.code === 'KeyF') {
      triggerSqueak();
    } else if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      if (!fishingRuntime.active) {
        handleInteract();
      }
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys.delete(e.code);
    if (e.code === 'Space' && fishingRuntime.active) {
      setFishingActionPressed(false);
    }
  };

  interface WorldClickTarget {
    label: string;
    playerDist: number;
    maxClickReach: number;
    rayDist: number;
    priority: number;
    onActivate: () => void;
  }

  const pickWorldInteractableAt = (clientX: number, clientY: number): WorldClickTarget | null => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    clickNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    clickNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    clickRaycaster.setFromCamera(clickNdc, camera);

    let best: WorldClickTarget | null = null;
    const consider = (
      wx: number,
      wy: number,
      wz: number,
      hitRadius: number,
      maxClickReach: number,
      label: string,
      onActivate: () => void,
      priority = 2,
    ) => {
      clickTargetPos.set(wx, wy, wz);
      const camToPtDist = clickTargetPos.distanceTo(clickRaycaster.ray.origin);
      if (camToPtDist > 34) return;
      clickRaycaster.ray.closestPointToPoint(clickTargetPos, clickClosestPt);
      const dot =
        (clickClosestPt.x - clickRaycaster.ray.origin.x) * clickRaycaster.ray.direction.x +
        (clickClosestPt.y - clickRaycaster.ray.origin.y) * clickRaycaster.ray.direction.y +
        (clickClosestPt.z - clickRaycaster.ray.origin.z) * clickRaycaster.ray.direction.z;
      if (dot <= 0) return;
      if (clickClosestPt.distanceTo(clickTargetPos) > hitRadius) return;
      const pDist = Math.hypot(playerPos.x - wx, playerPos.z - wz);
      if (
        !best ||
        priority > best.priority ||
        (priority === best.priority && camToPtDist < best.rayDist)
      ) {
        best = { label, playerDist: pDist, maxClickReach, rayDist: camToPtDist, priority, onActivate };
      }
    };

    if (currentInterior) {
      for (const q of QUESTS) {
        if (q.interiorId !== currentInterior.id) continue;
        if (saveState.completedQuests.includes(q.id)) continue;
        if ((q.minRescuedBabies ?? 0) > saveState.rescuedBabies.length) continue;
        const sx = q.stationX ?? q.targetX;
        const sz = q.stationZ ?? q.targetZ;
        consider(sx, 1.0, sz, 1.9, 5.6, q.stationName, () => completeQuest(q), 3);
      }
      if (currentInterior.id === BURROW_MANSION_ID) {
        for (const sp of BURROW_ACTIVITY_SPOTS) {
          if (sp.roomId !== activeBurrowRoom) continue;
          if (Math.abs(playerPos.y - (sp.y ?? 0)) > 2.2) continue;
          consider(
            sp.x,
            (sp.y ?? 0) + 1.1,
            sp.z,
            1.7,
            6.2,
            sp.label,
            () =>
              activateInteriorActivity({
                id: sp.id,
                interiorId: BURROW_MANSION_ID,
                label: sp.label,
                localX: sp.x - currentInterior!.interiorCenterX,
                localZ: sp.z - currentInterior!.interiorCenterZ,
                kind: sp.kind,
                cooldownSec: sp.cooldownSec,
              }),
            2,
          );
        }
        for (const p of burrowMansion.getPortalInteractables(activeBurrowRoom, saveState.burrow.dugRooms)) {
          consider(
            p.x,
            p.y,
            p.z,
            2.2,
            7.2,
            p.label,
            () => {
              if (activeBurrowRoom === 'grand_hall') {
                if (p.isDug) startBurrowRoomTransition(p.roomId);
                else tryDigBurrowRoom(p.roomId as BurrowDiggableRoomId);
              } else {
                startBurrowRoomTransition('grand_hall', activeBurrowRoom);
              }
            },
            2,
          );
        }
      } else {
        for (const act of INTERIOR_ACTIVITIES) {
          if (act.interiorId !== currentInterior.id) continue;
          const wx = currentInterior.interiorCenterX + act.localX;
          const wz = currentInterior.interiorCenterZ + act.localZ;
          consider(wx, 1.0, wz, 1.45, 5.2, act.label, () => activateInteriorActivity(act), 2);
        }
      }
      if ((currentInterior.id !== BURROW_MANSION_ID || activeBurrowRoom === 'grand_hall') && playerPos.y < 1.8) {
        consider(
          currentInterior.exitDoorX,
          1.25,
          currentInterior.exitDoorZ,
          1.95,
          5.2,
          'Exit Door',
          () => startExitHouse(),
          2,
        );
      }
      return best;
    }

    // 0. Glowing Hidden Costume Prize Bubbles
    for (const def of COSTUME_BUBBLES) {
      if (saveState.unlockedCostumes.includes(def.id)) continue;
      const baseH = def.useTerrainBase
        ? getTerrainHeight(def.x, def.z)
        : getWalkableHeight(def.x, def.z);
      consider(
        def.x,
        baseH + def.yOffset,
        def.z,
        1.35,
        5.2,
        'Prize Bubble',
        () => {
          const popped = costumeBubbles.popBubbleById(def.id);
          if (popped) handlePopCostumeBubble(popped);
        },
        3,
      );
    }

    // 1. All 24 Baby Bunnies (Lost babies get top priority; village babies yield to villagers & Order Board)
    for (const def of BABY_BUNNIES) {
      const pos = babyBunnies.getBabyPosition(def.id);
      if (!pos) continue;
      const rescued = saveState.rescuedBabies.includes(def.id);
      const wy =
        getWalkableHeight(pos.x, pos.z) + (rescued ? 0 : (def.yOffset ?? 0)) + 0.55;
      consider(
        pos.x,
        wy,
        pos.z,
        rescued ? 0.92 : 1.25,
        rescued ? 4.8 : 5.6,
        def.name,
        rescued ? () => talkToVillageBaby(def) : () => rescueBabyBunny(def),
        rescued ? 1 : 3,
      );
    }

    // 2. Villager NPCs
    for (const npc of NPCS) {
      const pos = npcs.getNpcPosition(npc.id);
      if (!pos) continue;
      const wy = getWalkableHeight(pos.x, pos.z) + 0.85;
      consider(pos.x, wy, pos.z, 1.45, 5.8, npc.name, () => talkToNpcDef(npc), 2);
    }

    // 3. Outdoor Quest Stations (TOP PRIORITY 5 + generous hit radius so clicking the golden quest light NEVER hits something else!)
    for (const q of QUESTS) {
      if (
        q.interiorId ||
        q.autoCompleteOnBabies ||
        q.autoCompleteOnCostumes ||
        GARDEN_QUEST_IDS.has(q.id)
      ) {
        continue;
      }
      if (saveState.completedQuests.includes(q.id)) continue;
      if ((q.minRescuedBabies ?? 0) > saveState.rescuedBabies.length) continue;
      const wy = getWalkableHeight(q.targetX, q.targetZ) + 1.35;
      consider(q.targetX, wy, q.targetZ, 2.45, 7.2, q.stationName, () => completeQuest(q), 5);
    }

    // 3a. Openable Land Treasure Chests, Shakeable Apple Trees, Windmill, Farm Animals & Celebration Cake
    for (const ch of LAND_CHESTS) {
      if (saveState.openedLandChests.includes(ch.id)) continue;
      const wy = getTerrainHeight(ch.x, ch.z) + 0.55;
      consider(ch.x, wy, ch.z, 1.35, 5.2, ch.name, () => openLandChest(ch), 3);
    }
    for (const tree of APPLE_ORCHARD_TREES) {
      const wy = getTerrainHeight(tree.x, tree.z) + 2.0;
      consider(tree.x, wy, tree.z, 1.75, 5.2, 'Shake Apple Tree', () => shakeAppleTree(tree), 2);
    }
    consider(
      WINDMILL_POS.x,
      getTerrainHeight(WINDMILL_POS.x, WINDMILL_POS.z) + 2.2,
      WINDMILL_POS.z,
      2.6,
      6.6,
      'Buttercup Windmill',
      () => interactWindmill(),
      2,
    );
    if (saveState.completedQuests.includes('hazel_celebration_cake')) {
      consider(
        CELEBRATION_CAKE_POS.x,
        getTerrainHeight(CELEBRATION_CAKE_POS.x, CELEBRATION_CAKE_POS.z) + 1.0,
        CELEBRATION_CAKE_POS.z,
        1.5,
        5.2,
        'Celebration Cake',
        () => celebrateAtCake(),
        2,
      );
    }
    for (const animal of FARM_ANIMALS) {
      const wy = getTerrainHeight(animal.x, animal.z) + 0.7;
      consider(animal.x, wy, animal.z, 1.25, 5.0, animal.name, () => petFarmAnimal(animal), 2);
    }
    for (const spot of OUTDOOR_ACTIVITY_SPOTS) {
      const wy = getTerrainHeight(spot.x, spot.z) + 1.3;
      consider(
        spot.x,
        wy,
        spot.z,
        2.4,
        spot.interactRadius + 2.2,
        spot.actionLabel,
        () => interactOutdoorSpot(spot),
        2,
      );
    }

    // 3b. Your Burrow Garden soil patches & Oliver's Seed Stall
    for (let pid = 0; pid < GARDEN_MAX_PATCHES; pid++) {
      const pPos = getPatchWorldPos(pid);
      const wy = getTerrainHeight(pPos.x, pPos.z) + 0.45;
      consider(
        pPos.x,
        wy,
        pPos.z,
        1.05,
        5.4,
        pid < saveState.garden.unlockedPatches ? `Garden Patch #${pid + 1}` : 'Unlock +3 Patches',
        () => interactWithGardenPatch(pid),
        3,
      );
    }

    consider(
      SEED_STALL_POS.x,
      getWalkableHeight(SEED_STALL_POS.x, SEED_STALL_POS.z) + 1.35,
      SEED_STALL_POS.z,
      1.95,
      5.8,
      "Oliver's Seed Shop",
      () => {
        bunnyAudio.playInteract();
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock();
        }
        callbacks.onShortcut('seed_shop');
      },
      2,
    );

    // 4. Cloverfield Arcade Guide Directory & All Mini-Game Arcade Booths (Downtown & Map-Side)
    consider(
      DOWNTOWN_ARCADE_GUIDE_POS.x,
      getWalkableHeight(DOWNTOWN_ARCADE_GUIDE_POS.x, DOWNTOWN_ARCADE_GUIDE_POS.z) + 1.55,
      DOWNTOWN_ARCADE_GUIDE_POS.z,
      2.1,
      7.5,
      'Cloverfield Arcade Guide',
      () => {
        bunnyAudio.playInteract();
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock();
        }
        callbacks.onShortcut('minigames_hub');
      },
      2,
    );

    for (const booth of ARCADE_BOOTH_LOCATIONS) {
      const yOffset =
        booth.game === 'brigade'
          ? 1.6
          : booth.game === 'burrow_bedtime'
            ? 1.45
            : booth.game === 'hop_run'
              ? 1.85
              : 1.9;
      const hitRadius =
        booth.game === 'hare_vester' || booth.game === 'root_loot' ? 2.85 : 2.65;
      const maxReach =
        booth.game === 'hare_vester' || booth.game === 'root_loot'
          ? 8.0
          : booth.game === 'hop_run' || booth.game === 'burrow_bedtime'
            ? 7.6
            : 7.4;
      consider(
        booth.x,
        getWalkableHeight(booth.x, booth.z) + yOffset,
        booth.z,
        hitRadius,
        maxReach,
        booth.label,
        () => {
          bunnyAudio.playInteract();
          if (document.pointerLockElement === renderer.domElement) {
            document.exitPointerLock();
          }
          callbacks.onShortcut(booth.game);
        },
        2,
      );
    }

    consider(
      ORDER_BOARD_POS.x,
      getWalkableHeight(ORDER_BOARD_POS.x, ORDER_BOARD_POS.z) + 1.65,
      ORDER_BOARD_POS.z,
      2.85,
      7.8,
      'Cloverfield Village Market',
      () => openOrderBoard(),
      2,
    );

    consider(
      PROJECTS_STAND_POS.x,
      getWalkableHeight(PROJECTS_STAND_POS.x, PROJECTS_STAND_POS.z) + 1.65,
      PROJECTS_STAND_POS.z,
      2.75,
      7.6,
      "Carpenter's Workshop",
      () => {
        bunnyAudio.playInteract();
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock();
        }
        callbacks.onShortcut('projects');
      },
      2,
    );

    consider(
      TOAD_TACKLE_POS.x,
      getWalkableHeight(TOAD_TACKLE_POS.x, TOAD_TACKLE_POS.z) + 1.5,
      TOAD_TACKLE_POS.z,
      2.6,
      7.2,
      "Toad's Tackle & Boat Shop",
      () => {
        bunnyAudio.playInteract();
        if (!saveState.fishing.hasRod) {
          claimFreeTwigRod(false);
        }
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock();
        }
        callbacks.onShortcut('tackle_shop');
      },
      2,
    );

    consider(
      REGROW_BELL_POS.x,
      getWalkableHeight(REGROW_BELL_POS.x, REGROW_BELL_POS.z) + 1.2,
      REGROW_BELL_POS.z,
      1.65,
      5.8,
      'Springtime Regrowth Bell',
      () => regrowCountryside(),
      2,
    );

    consider(
      RIDGE_CRYSTAL_ARCH_POS.x,
      getTerrainHeight(RIDGE_CRYSTAL_ARCH_POS.x, RIDGE_CRYSTAL_ARCH_POS.z) + 2.4,
      RIDGE_CRYSTAL_ARCH_POS.z,
      2.4,
      6.4,
      'Starlight Crystal Arch',
      () => activateCrystalArchChime(),
      2,
    );

    // 5. Hop Dash Trial Arches
    for (const course of TRIAL_COURSES) {
      const wy = getWalkableHeight(course.startX, course.startZ) + 1.5;
      consider(
        course.startX,
        wy,
        course.startZ,
        2.2,
        6.2,
        course.name,
        () => startTrial(course),
        2,
      );
    }

    // 6. Cottage, Shop, & Burrow Doors
    for (const door of HOUSE_DOORS) {
      if (door.parentInteriorId) continue;
      const wy =
        (door.id === GRAND_LODGE_ID
          ? getGroundY(door.outsideX, door.outsideZ)
          : getWalkableHeight(door.outsideX, door.outsideZ)) + 1.25;
      consider(
        door.outsideX,
        wy,
        door.outsideZ,
        door.id === GRAND_LODGE_ID ? 2.8 : 1.9,
        door.id === GRAND_LODGE_ID ? 6.8 : 5.4,
        door.name,
        () => startEnterHouse(door),
        2,
      );
    }

    // 7. Free Twig Rod Stands on docks & lakefronts
    if (!saveState.fishing.hasRod) {
      for (const st of FREE_ROD_STANDS) {
        const wy = getTerrainHeight(st.x, st.z) + 1.1;
        consider(
          st.x,
          wy,
          st.z,
          1.45,
          5.6,
          'Free Twig Rod Stand',
          () => claimFreeTwigRod(true),
          3,
        );
      }
    }

    return best;
  };

  const getCanvasNdc = (clientX: number, clientY: number) => {
    const rect = renderer.domElement.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    };
  };

  const handleDecorPointerDrag = (clientX: number, clientY: number, touchLiftPx = 0) => {
    if (!decorMode || currentInterior?.id !== BURROW_MANSION_ID) return false;
    const adjustedY = Math.max(0, clientY - touchLiftPx);
    const ndc = getCanvasNdc(clientX, adjustedY);
    const pt = freeDecor.raycastFloorPoint(ndc.x, ndc.y, camera, decorDragPlaneY);
    if (!pt) return false;
    const rDef = BURROW_ROOMS[activeBurrowRoom];
    const snap = saveState.decor.snapEnabled !== false;
    if (decorPreviewPlacement) {
      const list = ensureRoomFreeList(activeBurrowRoom);
      decorPreviewPlacement = clampPlacementToRoom(
        rDef,
        { ...decorPreviewPlacement, x: pt.localX, z: pt.localZ },
        list,
        snap,
      );
      freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
      return true;
    }
    if (decorDraggingUid) {
      if (!decorDragChanged) {
        pushDecorUndo(activeBurrowRoom);
        decorDragChanged = true;
      }
      const list = ensureRoomFreeList(activeBurrowRoom);
      if (!saveState.decor.freePlacements) saveState.decor.freePlacements = {};
      saveState.decor.freePlacements[activeBurrowRoom] = movePlacementWithChildren(
        list,
        decorDraggingUid,
        pt.localX,
        pt.localZ,
        rDef,
        snap,
        true,
      );
      freeDecor.syncRoom(activeBurrowRoom, saveState.decor, saveState.fishing, decorSelectedUid, null);
      return true;
    }
    return false;
  };

  /** Clean short tap on empty floor/ceiling moves the active preview or selected item straight there! */
  const handleDecorTapToPlace = (clientX: number, clientY: number): boolean => {
    if (!decorMode || currentInterior?.id !== BURROW_MANSION_ID) return false;
    if (!decorPreviewPlacement && !decorSelectedUid) return false;
    const rDef = BURROW_ROOMS[activeBurrowRoom];
    const snap = saveState.decor.snapEnabled !== false;
    const list = ensureRoomFreeList(activeBurrowRoom);

    if (decorPreviewPlacement) {
      const planeY =
        decorPreviewPlacement.m === 'c' ? 0 : decorPreviewPlacement.m === 'w' ? 2.4 : decorPreviewPlacement.y;
      const ndc = getCanvasNdc(clientX, clientY);
      const pt = freeDecor.raycastFloorPoint(ndc.x, ndc.y, camera, planeY);
      if (!pt) return false;
      decorPreviewPlacement = clampPlacementToRoom(
        rDef,
        { ...decorPreviewPlacement, x: pt.localX, z: pt.localZ },
        list,
        snap,
      );
      decorAudio.playPlacePop();
      freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
      pushHudSnapshot(false);
      return true;
    }

    if (decorSelectedUid) {
      const target = list.find((p) => p.u === decorSelectedUid);
      if (!target) return false;
      const planeY = target.m === 'c' ? 0 : target.m === 'w' ? 2.4 : 0;
      const ndc = getCanvasNdc(clientX, clientY);
      const pt = freeDecor.raycastFloorPoint(ndc.x, ndc.y, camera, planeY);
      if (!pt) return false;
      pushDecorUndo(activeBurrowRoom);
      if (!saveState.decor.freePlacements) saveState.decor.freePlacements = {};
      saveState.decor.freePlacements[activeBurrowRoom] = movePlacementWithChildren(
        list,
        decorSelectedUid,
        pt.localX,
        pt.localZ,
        rDef,
        snap,
        true,
      );
      decorAudio.playPlacePop();
      freeDecor.syncRoom(activeBurrowRoom, saveState.decor, saveState.fishing, decorSelectedUid, null);
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    }
    return false;
  };

  const onMouseMove = (e: MouseEvent) => {
    if (paused) return;
    const sens = 0.0019 * saveState.settings.mouseSensitivity;
    const ySign = saveState.settings.invertY ? -1 : 1;

    if (decorMode && isDragging && currentInterior?.id === BURROW_MANSION_ID) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      dragMovedDist += Math.hypot(dx, dy);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      if (decorDraggingUid || (decorPreviewPlacement && mouseDownOnCanvas && decorDragPlaneY >= 0 && decorDraggingUid === '__preview__')) {
        handleDecorPointerDrag(e.clientX, e.clientY);
        return;
      }
      // Empty-canvas drag orbits the pulled-back Decorate camera!
      decorCamYaw -= dx * 0.0065;
      decorCamPitch = THREE.MathUtils.clamp(decorCamPitch + dy * 0.0055, 0.24, 1.18);
      return;
    }

    if (document.pointerLockElement === renderer.domElement) {
      targetCameraYaw -= e.movementX * sens;
      cameraPitch = THREE.MathUtils.clamp(cameraPitch + e.movementY * sens * ySign, 0.06, 1.05);
      manualLookCooldown = 1.35;
    } else if (isDragging) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      dragMovedDist += Math.hypot(dx, dy);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      // If the player started holding on canvas during ready/charging and drags > 10px, switch smoothly to aiming!
      if (
        fishingRuntime.active &&
        fishingRuntime.canvasFishingHeld &&
        fishingRuntime.phase === 'charging' &&
        dragMovedDist > 10
      ) {
        fishingRuntime.canvasFishingHeld = false;
        fishingRuntime.actionHeld = false;
        fishingRuntime.phase = 'ready';
        fishingRuntime.charge = 0;
        fishingRuntime.statusMessage = 'Hold to cast';
        pushHudSnapshot(false);
      }
      if (!fishingRuntime.canvasFishingHeld) {
        targetCameraYaw -= dx * sens * 1.15;
        cameraPitch = THREE.MathUtils.clamp(cameraPitch + dy * sens * 1.15 * ySign, 0.06, 1.05);
        manualLookCooldown = 1.35;
        if (dragMovedDist >= 6) {
          renderer.domElement.style.cursor = 'grabbing';
        }
      }
    } else if (e.target === renderer.domElement) {
      if (fishingRuntime.active) {
        renderer.domElement.style.cursor = 'pointer';
        return;
      }
      const now = performance.now();
      if (now - lastHoverCheckMs >= 75) {
        lastHoverCheckMs = now;
        const hovered = pickWorldInteractableAt(e.clientX, e.clientY);
        renderer.domElement.style.cursor =
          hovered && hovered.playerDist <= 16 ? 'pointer' : 'grab';
      }
    }
  };

  const onMouseDown = (e: MouseEvent) => {
    if (paused) return;
    bunnyAudio.unlock();
    isDragging = true;
    mouseDownOnCanvas = e.button === 0;
    downClientX = e.clientX;
    downClientY = e.clientY;
    downTimestamp = performance.now();
    dragMovedDist = 0;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    // In Decorate mode, check if user grabbed an existing item or the live preview item
    if (decorMode && e.button === 0 && e.target === renderer.domElement && currentInterior?.id === BURROW_MANSION_ID) {
      const ndc = getCanvasNdc(e.clientX, e.clientY);
      const hitItem = freeDecor.pickPlacementAtPointer(ndc.x, ndc.y, camera);
      decorDragChanged = false;
      if (decorPreviewPlacement) {
        decorDragPlaneY =
          decorPreviewPlacement.m === 'c' ? 0 : decorPreviewPlacement.m === 'w' ? 2.4 : decorPreviewPlacement.y;
        decorDraggingUid = '__preview__';
        return;
      }
      if (hitItem) {
        decorSelectedUid = hitItem.u;
        decorDraggingUid = hitItem.u;
        decorDragPlaneY = hitItem.m === 'c' ? 0 : hitItem.m === 'w' ? 2.4 : 0;
        freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
        pushHudSnapshot(false);
        return;
      }
      decorDraggingUid = null;
      return;
    }

    // Direct in-world fishing: left-click & hold right on the water/canvas to cast, hook, or reel!
    if (
      e.button === 0 &&
      e.target === renderer.domElement &&
      fishingRuntime.active &&
      fishingRuntime.phase !== 'caught' &&
      fishingRuntime.phase !== 'waiting'
    ) {
      fishingRuntime.canvasFishingHeld = true;
      setFishingActionPressed(true);
    }
  };

  const onMouseUp = (e: MouseEvent) => {
    if (decorDraggingUid) {
      const wasChanged = decorDragChanged;
      decorDraggingUid = null;
      decorDragChanged = false;
      if (wasChanged) {
        decorAudio.playPlacePop();
        persistProgress(true);
        pushHudSnapshot(false);
      }
    }

    const wasFishingPress = fishingRuntime.canvasFishingHeld;
    if (wasFishingPress) {
      fishingRuntime.canvasFishingHeld = false;
      setFishingActionPressed(false);
    }

    const wasCleanClick =
      !paused &&
      !wasFishingPress &&
      !fishingRuntime.active &&
      mouseDownOnCanvas &&
      e.button === 0 &&
      e.target === renderer.domElement &&
      dragMovedDist < 7 &&
      Math.hypot(e.clientX - downClientX, e.clientY - downClientY) < 7 &&
      performance.now() - downTimestamp < 420;

    isDragging = false;
    mouseDownOnCanvas = false;
    renderer.domElement.style.cursor = fishingRuntime.active ? 'pointer' : 'grab';

    if (wasCleanClick) {
      // Tap empty floor in Decorate mode to hop the active preview/selected item right there!
      if (currentInterior?.id === BURROW_MANSION_ID && decorMode) {
        const ndc = getCanvasNdc(e.clientX, e.clientY);
        const furnHit = freeDecor.pickPlacementAtPointer(ndc.x, ndc.y, camera);
        if (!furnHit) {
          handleDecorTapToPlace(e.clientX, e.clientY);
        }
        return;
      }

      // Tap Silly+ furniture inside the mansion (outside Decorate mode!) to trigger its funny gag!
      if (currentInterior?.id === BURROW_MANSION_ID && !decorMode) {
        const ndc = getCanvasNdc(e.clientX, e.clientY);
        const furnHit = freeDecor.pickPlacementAtPointer(ndc.x, ndc.y, camera);
        if (furnHit) {
          const item = resolveCatalogItem(furnHit.i);
          if (item?.fun && (item.id !== 'plush_sofa' || (furnHit.v ?? 0) >= 2)) {
            freeDecor.triggerFun(furnHit.u, 1.45);
            decorAudio.playFun(item.fun.sound);
            emitToast({
              kind: 'discovery',
              title: item.name,
              subtitle: item.fun.toastLine,
            });
            return;
          }
        }
      }

      const hit = pickWorldInteractableAt(e.clientX, e.clientY);
      if (hit) {
        if (hit.playerDist <= hit.maxClickReach) {
          hit.onActivate();
        } else if (hit.playerDist <= 16) {
          emitToast({
            kind: 'info',
            title: `Hop closer to ${hit.label}!`,
            subtitle: `${Math.ceil(hit.playerDist)}m away`,
          });
        }
      }
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (paused) return;
    if (decorMode && currentInterior?.id === BURROW_MANSION_ID) {
      decorCamDist = THREE.MathUtils.clamp(decorCamDist + e.deltaY * 0.01, 7.2, 20);
      return;
    }
    cameraDistance = THREE.MathUtils.clamp(cameraDistance + e.deltaY * 0.005, 4.2, 13.5);
  };

  const onTouchStart = (e: TouchEvent) => {
    if (paused) return;
    bunnyAudio.unlock();
    e.preventDefault();

    const canvasTouches = e.targetTouches;
    if (canvasTouches.length === 1 && lookTouchId === null) {
      const t = canvasTouches[0];
      lookTouchId = t.identifier;
      lastPointerX = t.clientX;
      lastPointerY = t.clientY;
      downClientX = t.clientX;
      downClientY = t.clientY;
      downTimestamp = performance.now();
      dragMovedDist = 0;

      if (decorMode && currentInterior?.id === BURROW_MANSION_ID) {
        const ndc = getCanvasNdc(t.clientX, t.clientY);
        decorDragChanged = false;
        if (decorPreviewPlacement) {
          decorDragPlaneY =
            decorPreviewPlacement.m === 'c' ? 0 : decorPreviewPlacement.m === 'w' ? 2.4 : decorPreviewPlacement.y;
          decorDraggingUid = '__preview__';
        } else {
          const hitItem = freeDecor.pickPlacementAtPointer(ndc.x, ndc.y, camera);
          if (hitItem) {
            decorSelectedUid = hitItem.u;
            decorDraggingUid = hitItem.u;
            decorDragPlaneY = hitItem.m === 'c' ? 0 : hitItem.m === 'w' ? 2.4 : 0;
            freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
            pushHudSnapshot(false);
          } else {
            decorDraggingUid = null;
          }
        }
      }
    } else if (canvasTouches.length === 2) {
      lookTouchId = null;
      decorDraggingUid = null;
      lastPinchDist = Math.hypot(
        canvasTouches[0].clientX - canvasTouches[1].clientX,
        canvasTouches[0].clientY - canvasTouches[1].clientY,
      );
    }
  };

  const onTouchMove = (e: TouchEvent) => {
    if (paused) return;
    e.preventDefault();

    const canvasTouches = e.targetTouches;
    if (canvasTouches.length === 2) {
      const dist = Math.hypot(
        canvasTouches[0].clientX - canvasTouches[1].clientX,
        canvasTouches[0].clientY - canvasTouches[1].clientY,
      );
      if (lastPinchDist > 0) {
        const delta = lastPinchDist - dist;
        if (decorMode && currentInterior?.id === BURROW_MANSION_ID) {
          decorCamDist = THREE.MathUtils.clamp(decorCamDist + delta * 0.035, 7.2, 20);
        } else {
          cameraDistance = THREE.MathUtils.clamp(cameraDistance + delta * 0.02, 4.2, 13.5);
        }
      }
      lastPinchDist = dist;
      return;
    }

    if (lookTouchId !== null) {
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === lookTouchId) {
          const sens = 0.0019 * saveState.settings.mouseSensitivity;
          const ySign = saveState.settings.invertY ? -1 : 1;
          const dx = t.clientX - lastPointerX;
          const dy = t.clientY - lastPointerY;
          dragMovedDist += Math.hypot(dx, dy);
          lastPointerX = t.clientX;
          lastPointerY = t.clientY;
          if (decorMode && currentInterior?.id === BURROW_MANSION_ID) {
            if (decorDraggingUid) {
              // Gentle upward lift so the player's thumb never covers small furniture while dragging
              const touchLiftPx = dragMovedDist > 6 ? Math.min(34, (dragMovedDist - 6) * 1.4) : 0;
              handleDecorPointerDrag(t.clientX, t.clientY, touchLiftPx);
            } else {
              decorCamYaw -= dx * 0.007;
              decorCamPitch = THREE.MathUtils.clamp(decorCamPitch + dy * 0.0055, 0.24, 1.18);
            }
            break;
          }
          targetCameraYaw -= dx * sens;
          cameraPitch = THREE.MathUtils.clamp(cameraPitch + dy * sens * ySign, 0.06, 1.05);
          manualLookCooldown = 1.6;
          break;
        }
      }
    }
  };

  const onTouchEnd = (e: TouchEvent) => {
    const endedDragUid = decorDraggingUid;
    const endedDragChanged = decorDragChanged;
    if (decorDraggingUid) {
      decorDraggingUid = null;
      decorDragChanged = false;
      if (endedDragChanged) {
        decorAudio.playPlacePop();
        persistProgress(true);
        pushHudSnapshot(false);
      }
    }
    const canvasTouches = e.targetTouches;
    if (canvasTouches.length < 2) {
      lastPinchDist = 0;
    }
    if (lookTouchId !== null) {
      let stillActive = false;
      for (let i = 0; i < canvasTouches.length; i++) {
        if (canvasTouches[i].identifier === lookTouchId) {
          stillActive = true;
          break;
        }
      }
      if (!stillActive) {
        const isShortTap = dragMovedDist < 12 && performance.now() - downTimestamp < 420;
        // Tap-to-place in Decorate mode: tapping empty space moves the active preview or selected item there!
        if (
          currentInterior?.id === BURROW_MANSION_ID &&
          decorMode &&
          isShortTap &&
          !endedDragChanged
        ) {
          if (decorPreviewPlacement || (decorSelectedUid && !endedDragUid)) {
            handleDecorTapToPlace(lastPointerX, lastPointerY);
          }
        }
        // Touch tap on Silly+ item triggers gag!
        if (
          currentInterior?.id === BURROW_MANSION_ID &&
          !decorMode &&
          isShortTap
        ) {
          const ndc = getCanvasNdc(lastPointerX, lastPointerY);
          const furnHit = freeDecor.pickPlacementAtPointer(ndc.x, ndc.y, camera);
          if (furnHit) {
            const item = resolveCatalogItem(furnHit.i);
            if (item?.fun && (item.id !== 'plush_sofa' || (furnHit.v ?? 0) >= 2)) {
              freeDecor.triggerFun(furnHit.u, 1.45);
              decorAudio.playFun(item.fun.sound);
              emitToast({ kind: 'discovery', title: item.name, subtitle: item.fun.toastLine });
            }
          }
        }
        lookTouchId = null;
        if (canvasTouches.length === 1) {
          lookTouchId = canvasTouches[0].identifier;
          lastPointerX = canvasTouches[0].clientX;
          lastPointerY = canvasTouches[0].clientY;
        }
      }
    }
  };

  const renderSingleFrame = () => {
    if (disposed || suspended) return;
    if (!currentInterior) {
      worldEnv.updateShaderUniforms(camera.position, _camTarget, simElapsed);
    }
    renderer.render(scene, camera);
  };

  const onResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (fishingRuntime.active && fishingRuntime.phase !== 'caught') {
      targetCameraYaw = normalizeAngle(playerYaw + Math.PI + getFishingShoulderOffset());
    }
    if (suspended) {
      resizedWhileSuspended = true;
    } else if (paused && !disposed) {
      renderSingleFrame();
    }
  };

  const onOrientationChange = () => {
    onResize();
    if (orientationResizeRaf) {
      cancelAnimationFrame(orientationResizeRaf);
    }
    orientationResizeRaf = requestAnimationFrame(() => {
      orientationResizeRaf = 0;
      if (!disposed) {
        onResize();
      }
    });
  };

  const onContextLost = (e: Event) => {
    e.preventDefault();
    callbacks.onContextLost(true);
  };
  const onContextRestored = () => {
    callbacks.onContextLost(false);
    if (paused && !suspended && !disposed) {
      renderSingleFrame();
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onOrientationChange);
  renderer.domElement.addEventListener('mousedown', onMouseDown);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
  renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: false });
  renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: false });
  renderer.domElement.addEventListener('touchend', onTouchEnd);
  renderer.domElement.addEventListener('touchcancel', onTouchEnd);
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }
  scene.background = currentInterior ? getInteriorBgFor(currentInterior.id) : skyColor;
  scene.fog = currentInterior ? getInteriorFogFor(currentInterior.id) : outdoorFog;
  setWorldVisibility(currentInterior?.id ?? null);
  if (currentInterior) {
    interiors.update(simElapsed, saveState.completedQuests);
  }
  bunny.root.position.copy(playerPos);
  bunny.root.rotation.y = playerYaw;
  computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
  camera.position.copy(_desiredCamPos);
  camera.lookAt(_camTarget);

  // ---------------------------------------------------------------------------
  // 7. Main Game Loop with Software-WebGL Pacing
  // ---------------------------------------------------------------------------
  const clock = new THREE.Clock();
  let frameId = 0;
  let hudAccumulator = 0;
  let autoSaveAccumulator = 0;

  const afterDraw = (cb: () => void) => {
    if (disposed || suspended || paused) {
      loopRunning = false;
      return;
    }
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed || suspended || paused) {
        if (sync) gl.deleteSync(sync);
        frameId = 0;
        loopRunning = false;
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  const stopLoop = () => {
    if (frameId) {
      if (isSoftwareGl) {
        window.clearTimeout(frameId);
      } else {
        cancelAnimationFrame(frameId);
      }
      frameId = 0;
    }
    loopRunning = false;
  };

  const scheduleNextTick = () => {
    if (disposed || suspended || paused) {
      loopRunning = false;
      return;
    }
    loopRunning = true;
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  const startLoop = () => {
    if (disposed || suspended || paused || loopRunning) return;
    // Discard accumulated wall time while paused/suspended so resume has zero time jump
    clock.getDelta();
    scheduleNextTick();
  };

  // Cached immutable HUD slices: only deep-cloned when state mutates, eliminating
  // 12x/sec structuredClone GC pauses and MiniMap SVG churn during smooth gameplay!
  let cachedSliceVersion = -1;
  let cachedExploredLen = -1;
  let cachedTrailLen = -1;
  let cachedCollectedLen = -1;
  let cachedRescuedLen = -1;
  let cachedReadyOrderCount = 0;
  let cachedSlices: {
    collectedIds: string[];
    discoveredLandmarks: string[];
    completedQuests: string[];
    befriendedNpcs: string[];
    rescuedBabies: string[];
    babyMapStates: ReturnType<typeof babyBunnies.getMapStates>;
    unlockedCostumes: string[];
    builtProjects: SaveData['builtProjects'];
    projectLevels: SaveData['projectLevels'];
    carUpgrades: SaveData['carUpgrades'];
    openedLandChests: string[];
    brigadeUpgrades: SaveData['brigadeUpgrades'];
    garden: SaveData['garden'];
    boating: SaveData['boating'];
    fishing: SaveData['fishing'];
    lodge: SaveData['lodge'];
    decor: SaveData['decor'];
    exploredCells: string[];
    trailPoints: SaveData['trailPoints'];
    activeOrder: SaveData['activeOrder'];
    bestTrialTimes: SaveData['bestTrialTimes'];
  } | null = null;

  const pushHudSnapshot = (isSprinting: boolean) => {
    const region = currentInterior
      ? { id: currentInterior.region, name: currentInterior.name }
      : getRegionAt(playerPos.x, playerPos.z);

    const stateChanged =
      !cachedSlices ||
      cachedSliceVersion !== hudStateVersion ||
      cachedExploredLen !== saveState.exploredCells.length ||
      cachedTrailLen !== saveState.trailPoints.length ||
      cachedCollectedLen !== saveState.collectedIds.length ||
      cachedRescuedLen !== saveState.rescuedBabies.length;

    if (stateChanged) {
      cachedSliceVersion = hudStateVersion;
      cachedExploredLen = saveState.exploredCells.length;
      cachedTrailLen = saveState.trailPoints.length;
      cachedCollectedLen = saveState.collectedIds.length;
      cachedRescuedLen = saveState.rescuedBabies.length;

      const boardChoices = createOrderBoardChoices(saveState.ordersCompleted);
      cachedReadyOrderCount = boardChoices.filter((o) => canAffordCost(o.cost)).length;
      worldEnv.setOrderBoardReady(cachedReadyOrderCount > 0);
      const canBuildAnyProject = VILLAGE_PROJECTS.some(
        (p) => !saveState.builtProjects.includes(p.id) && canAffordCost(p.cost),
      );
      villageProjects.setCanBuild(canBuildAnyProject);

      cachedSlices = {
        collectedIds: [...saveState.collectedIds],
        discoveredLandmarks: [...saveState.discoveredLandmarks],
        completedQuests: [...saveState.completedQuests],
        befriendedNpcs: [...saveState.befriendedNpcs],
        rescuedBabies: [...saveState.rescuedBabies],
        babyMapStates: babyBunnies.getMapStates(
          saveState.exploredCells,
          saveState.discoveredLandmarks,
        ),
        unlockedCostumes: [...saveState.unlockedCostumes],
        builtProjects: [...saveState.builtProjects],
        projectLevels: { ...(saveState.projectLevels ?? {}) },
        carUpgrades: normalizeCarUpgrades(saveState.carUpgrades),
        openedLandChests: [...(saveState.openedLandChests ?? [])],
        brigadeUpgrades: { ...saveState.brigadeUpgrades },
        garden: {
          ...saveState.garden,
          patches: saveState.garden.patches.map((p) => ({ ...p })),
          seeds: { ...saveState.garden.seeds },
        },
        boating: {
          ...saveState.boating,
          unlockedBoats: [...saveState.boating.unlockedBoats],
          unlockedPaints: [...saveState.boating.unlockedPaints],
          unlockedFlags: [...saveState.boating.unlockedFlags],
          unlockedDecors: [...saveState.boating.unlockedDecors],
          completedRingTrails: [...saveState.boating.completedRingTrails],
          openedChests: [...saveState.boating.openedChests],
          bestRiverRaceGhost: [...saveState.boating.bestRiverRaceGhost],
          completedRiverQuests: [...saveState.boating.completedRiverQuests],
        },
        fishing: {
          ...saveState.fishing,
          unlockedRods: [...saveState.fishing.unlockedRods],
          baitCounts: { ...saveState.fishing.baitCounts },
          records: Object.fromEntries(
            Object.entries(saveState.fishing.records).map(([k, v]) => [k, { ...v }]),
          ),
          completedGoals: [...saveState.fishing.completedGoals],
        },
        lodge: {
          foundKeepsakes: [...saveState.lodge.foundKeepsakes],
          spotCooldowns: { ...saveState.lodge.spotCooldowns },
          cellarGoldenCarrotFound: Boolean(saveState.lodge.cellarGoldenCarrotFound),
          huntCarrots: [...(saveState.lodge.huntCarrots ?? [])],
          litLanterns: [...(saveState.lodge.litLanterns ?? [])],
          foundSlippers: [...(saveState.lodge.foundSlippers ?? [])],
          roomTreasures: Object.fromEntries(
            Object.entries(saveState.lodge.roomTreasures ?? {}).map(([k, v]) => [k, [...(v ?? [])]]),
          ),
          completedRoomChallenges: [...(saveState.lodge.completedRoomChallenges ?? [])],
          discoveredRooms: [...(saveState.lodge.discoveredRooms ?? [])],
        },
        decor: {
          ownedItemIds: [...saveState.decor.ownedItemIds],
          placements: { ...saveState.decor.placements },
          freePlacements: Object.fromEntries(
            Object.entries(saveState.decor.freePlacements ?? {}).map(([roomId, list]) => [
              roomId,
              (list ?? []).map((p) => ({ ...p })),
            ]),
          ),
          storedCounts: { ...(saveState.decor.storedCounts ?? {}) },
          upgrades: { ...(saveState.decor.upgrades ?? {}) },
          findsWithoutSilly: saveState.decor.findsWithoutSilly ?? 0,
          chestRefillAt: { ...(saveState.decor.chestRefillAt ?? {}) },
          snapEnabled: saveState.decor.snapEnabled !== false,
          roomWallpapers: { ...saveState.decor.roomWallpapers },
          roomFloorings: { ...saveState.decor.roomFloorings },
          lodgeKeepsakes: [...saveState.decor.lodgeKeepsakes],
          claimedSetBonuses: [...saveState.decor.claimedSetBonuses],
        },
        exploredCells: [...saveState.exploredCells],
        trailPoints: [...saveState.trailPoints],
        activeOrder: saveState.activeOrder ? { ...saveState.activeOrder } : null,
        bestTrialTimes: { ...saveState.bestTrialTimes },
      };
    }

    const slices = cachedSlices!;
    const resolvedNearby = resolveNearbyInteraction(cachedReadyOrderCount);
    const nearbyInteractable: HudSnapshot['nearbyInteractable'] = resolvedNearby?.info ?? null;

    const trackedGoal = resolveTrackedGoal();
    if (currentInterior) {
      worldEnv.setWaypoint(null, null);
    } else if (trackedGoal) {
      worldEnv.setWaypoint(trackedGoal.x, trackedGoal.z, trackedGoal.readyToComplete);
    } else {
      worldEnv.setWaypoint(null, null);
    }

    const activeTrial: ActiveTrialState | null = (() => {
      if (!activeTrialRuntime) return null;
      let nextRingDist: number | undefined;
      let nextRingArrowDeg: number | undefined;
      for (let i = 0; i < activeTrialRuntime.course.rings.length; i++) {
        if ((activeTrialRuntime.collectedMask & (1 << i)) === 0) {
          const r = activeTrialRuntime.course.rings[i];
          const dx = r.x - playerPos.x;
          const dz = r.z - playerPos.z;
          nextRingDist = Math.hypot(dx, dz);
          const toRingYaw = Math.atan2(dx, dz);
          const forwardYaw = cameraYaw - Math.PI;
          let rel = toRingYaw - forwardYaw;
          while (rel > Math.PI) rel -= Math.PI * 2;
          while (rel < -Math.PI) rel += Math.PI * 2;
          nextRingArrowDeg = (-rel * 180) / Math.PI;
          break;
        }
      }
      return {
        courseId: activeTrialRuntime.course.id,
        name: activeTrialRuntime.course.name,
        timeLeft: activeTrialRuntime.timeLeft,
        elapsed: activeTrialRuntime.elapsed,
        ringsCollected: activeTrialRuntime.ringsCollected,
        totalRings: activeTrialRuntime.course.rings.length,
        nextRingDist,
        nextRingArrowDeg,
      };
    })();

    const nearbyShore = fishingRuntime.active ? null : findNearbyFishingShore();
    const sunflowerBonus = isFullSunflowerGarden(saveState.garden, Date.now());

    callbacks.onHudUpdate({
      slotId: saveState.slotId,
      slotName: saveState.slotName,
      playerPos: { x: playerPos.x, y: playerPos.y, z: playerPos.z },
      playerYaw,
      cameraYaw,
      region: region.id,
      regionName: region.name,
      currentInteriorId: currentInterior?.id ?? null,
      currentInteriorName: currentInterior?.name ?? null,
      score: saveState.score,
      levelInfo: getLevelInfo(saveState.xp, saveState.rescuedBabies.length),
      totalXp: saveState.xp,
      carrots: saveState.carrots,
      goldenCarrots: saveState.goldenCarrots,
      clovers: saveState.clovers,
      berries: saveState.berries,
      mushrooms: saveState.mushrooms,
      apples: saveState.apples,
      ordersCompleted: saveState.ordersCompleted,
      trialsCompleted: saveState.trialsCompleted,
      collectedIds: slices.collectedIds,
      collectedCount: saveState.collectedIds.length,
      totalCollectibles: WORLD_LAYOUT.collectibles.length,
      discoveredLandmarks: slices.discoveredLandmarks,
      completedQuests: slices.completedQuests,
      befriendedNpcs: slices.befriendedNpcs,
      npcPositions: npcs.getPositions(),
      rescuedBabies: slices.rescuedBabies,
      babyMapStates: slices.babyMapStates,
      unlockedCostumes: slices.unlockedCostumes,
      brigadeBestScore: saveState.brigadeBestScore,
      brigadeRoadLevel: Math.min(LEVEL_COUNT, (saveState.brigadeUpgrades?.roadCleared ?? 0) + 1),
      bedtime: saveState.bedtime,
      builtProjects: slices.builtProjects,
      projectLevels: slices.projectLevels,
      carUpgrades: slices.carUpgrades,
      openedLandChests: slices.openedLandChests,
      brigadeUpgrades: slices.brigadeUpgrades,
      garden: slices.garden,
      boating: slices.boating,
      fishing: slices.fishing,
      lodge: slices.lodge,
      decor: slices.decor,
      activeBurrowRoom: currentInterior?.id === BURROW_MANSION_ID ? activeBurrowRoom : null,
      decorMode: currentInterior?.id === BURROW_MANSION_ID ? decorMode : false,
      selectedDecorSpotId,
      previewDecorItemId,
      decorSelectedPlacement: getDecorSelectedObj(),
      decorPreviewPlacement,
      decorCanUndo: decorUndoStack.length > 0,
      activeFishing: getActiveFishingSnapshot(),
      fishingHotspots: fishingVisuals.getHotspotPins(),
      canFishHere: Boolean(nearbyShore),
      nearWaterLabel: nearbyShore ? nearbyShore.label : null,
      activeBoat: currentInterior ? null : boatsSystem.getHudState(),
      activeMount:
        currentInterior || !activeMount
          ? null
          : activeMount.kind === 'tractor'
            ? ({
                kind: 'tractor',
                mountId: 'farm_tractor',
                name: 'Red Farm Tractor',
                speedKmh: Math.round(Math.abs(tractorState.speed) * 2.4),
                actionLabel: 'Space: Honk · E: Hop Off',
              } satisfies ActiveMountHudState)
            : activeMount.kind === 'car'
              ? ({
                  kind: 'car',
                  mountId: activeMount.carId,
                  name: activeMount.name,
                  speedKmh: Math.round(Math.abs(themedCars.cars.get(activeMount.carId)?.speed ?? 0) * 2.6),
                  upgradeLevel: saveState.carUpgrades[activeMount.carId] ?? 1,
                  boostCharge: themedCars.cars.get(activeMount.carId)?.boostCharge ?? 1,
                  actionLabel: 'Shift: Boost · Space: Honk · E: Exit',
                } satisfies ActiveMountHudState)
              : ({
                  kind: 'horse',
                  mountId: activeMount.horseId,
                  name: activeMount.name,
                  speedKmh: Math.round(Math.abs(horseStates.get(activeMount.horseId)?.speed ?? 0) * 2.4),
                  actionLabel: 'Space: Jump · E: Dismount',
                } satisfies ActiveMountHudState),
      activeRiverRace: activeRiverRaceRuntime
        ? {
            elapsed: activeRiverRaceRuntime.elapsed,
            checkpointsPassed: activeRiverRaceRuntime.nextCheckpointIdx,
            totalCheckpoints: RIVER_RACE_CHECKPOINTS.length,
            bestTime: saveState.boating.bestRiverRaceTime,
          }
        : null,
      activePieFerry: activePieFerryRuntime
        ? {
            timeLeft: activePieFerryRuntime.timeLeft,
            maxTime: activePieFerryRuntime.maxTime,
            targetX: MEADOW_PICNIC_DOCK.waterX,
            targetZ: MEADOW_PICNIC_DOCK.waterZ,
          }
        : null,
      isSwimming,
      sunflowerBrigadeBonus: sunflowerBonus,
      hideAndSeekWins: saveState.hideAndSeekWins,
      eventsCompleted: saveState.eventsCompleted,
      activeHideAndSeek: worldEvents.getHideAndSeekState(),
      activeWorldEvent: worldEvents.getActiveWorldEvent(),
      nextEventInSec: worldEvents.getNextEventInSec(),
      exploredCells: slices.exploredCells,
      trailPoints: slices.trailPoints,
      activeOrder: slices.activeOrder,
      bestTrialTimes: slices.bestTrialTimes,
      activeTrial,
      activeFarmMiniGame: farmMiniGames.getHud() ?? coursesAndCorn.getHud(),
      lodgeHuntHud:
        lodgeHunt.getHudState(currentInterior?.id ?? null, saveState.lodge) ??
        lodgeRoomsExtra.getHudState(currentInterior?.id ?? null),
      farmHutCount: babyBunnies.getFarmHutCount(),
      downtownBabyCount: babyBunnies.getDowntownCount(),
      trackedGoal,
      nearbyInteractable: fishingRuntime.active ? null : nearbyInteractable,
      isSprinting,
      isAirborne: !isGrounded,
      isPointerLocked: document.pointerLockElement === renderer.domElement,
      lastSavedAt: saveState.lastSavedAt,
    });
  };

  pushHudSnapshot(false);

  const tick = () => {
    frameId = 0;
    if (disposed || suspended || paused) {
      loopRunning = false;
      return;
    }
    const rawDt = clock.getDelta();
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    simElapsed += dt;
    const elapsed = simElapsed;

    let isSprinting = false;

    if (!paused) {
      const isManualLooking = isDragging || lookTouchId !== null;
      if (manualLookCooldown > 0 && !isManualLooking) {
        manualLookCooldown = Math.max(0, manualLookCooldown - dt);
      }
      if (doorCooldown > 0) doorCooldown = Math.max(0, doorCooldown - dt);
      if (petalCooldown > 0) petalCooldown = Math.max(0, petalCooldown - dt);
      if (speedBuffTimer > 0) speedBuffTimer = Math.max(0, speedBuffTimer - dt);
      if (wishingWellCooldown > 0) wishingWellCooldown = Math.max(0, wishingWellCooldown - dt);
      if (crystalArchCooldown > 0) crystalArchCooldown = Math.max(0, crystalArchCooldown - dt);
      if (swimRampCooldown > 0) swimRampCooldown = Math.max(0, swimRampCooldown - dt);
      if (edgeSlideTimer > 0) edgeSlideTimer = Math.max(0, edgeSlideTimer - dt);
      for (const [actId, rem] of activityCooldowns.entries()) {
        if (rem <= dt) activityCooldowns.delete(actId);
        else activityCooldowns.set(actId, rem - dt);
      }

      if (pendingDoorAction) {
        doorFadeTimer -= dt;
        const open01 = Math.max(0, Math.min(1, 1 - doorFadeTimer / 0.24));
        if (animatingDoorId) {
          if (animatingDoorId === GRAND_LODGE_ID) {
            grandLodge.setDoorOpen(open01);
          } else {
            worldEnv.setDoorOpen(animatingDoorId, open01);
          }
        }
        if (doorFadeTimer <= 0) {
          const action = pendingDoorAction;
          pendingDoorAction = null;
          if (action.type === 'enter') {
            performEnterHouse(action.door);
          } else if (action.type === 'burrow_room') {
            performBurrowRoomTransition(action.targetRoomId, action.returningFrom);
          } else {
            performExitHouse();
          }
          // Hold fade completely dark for 2 rendered frames after camera snap (zero flash, zero swing!)
          doorHoldFrames = 2;
          pushHudSnapshot(false);
        }
      }

      const keyForward =
        (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const keyRight =
        (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

      const moveForward = pendingDoorAction
        ? 0
        : Math.abs(virtualMoveY) > 0.05
          ? virtualMoveY
          : keyForward;
      const moveRight = pendingDoorAction
        ? 0
        : Math.abs(virtualMoveX) > 0.05
          ? virtualMoveX
          : keyRight;

      const analogMag = Math.min(1, Math.hypot(moveForward, moveRight));
      const keySprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
      const isTurboZoomie = keySprint && keys.has('KeyZ') && analogMag > 0.12;
      isSprinting = (keySprint || virtualSprint || isTurboZoomie) && analogMag > 0.12;

      const activeBoat = !currentInterior ? boatsSystem.getActiveBoat() : null;
      const boatBoostActive = Boolean(activeBoat && (keySprint || virtualSprint || virtualBoost));
      if (bigAirSlowMoTimer > 0) {
        bigAirSlowMoTimer = Math.max(0, bigAirSlowMoTimer - dt);
      }
      const simDt = activeBoat && bigAirSlowMoTimer > 0 ? dt * 0.54 : dt;

      // Periodic Treasure Chest Restocking check (every ~10s)
      chestRestockCheckTimer -= dt;
      if (chestRestockCheckTimer <= 0) {
        chestRestockCheckTimer = 10;
        if (saveState.openedLandChests.length > 0) {
          const restockMap = readChestRestockMap();
          const now = Date.now();
          const restoredIds: string[] = [];
          for (const chestId of saveState.openedLandChests) {
            const key = `${saveState.slotId}:${chestId}`;
            const openedAt = restockMap[key];
            if (openedAt && now - openedAt >= CHEST_RESTOCK_MS) {
              restoredIds.push(chestId);
              delete restockMap[key];
            }
          }
          if (restoredIds.length > 0) {
            writeChestRestockMap(restockMap);
            saveState.openedLandChests = saveState.openedLandChests.filter(
              (id) => !restoredIds.includes(id),
            );
            worldEnv.setOpenedLandChests(saveState.openedLandChests);
            saveGameData(saveState);
            emitToast({
              kind: 'golden',
              title: 'Treasure Chests Restocked!',
              subtitle: `${restoredIds.length} hidden countryside ${restoredIds.length === 1 ? 'chest has' : 'chests have'} filled up with fresh loot!`,
            });
            pushHudSnapshot(false);
          }
        }
      }

      const applyAngleDeadzone = (angle: number, deadzoneRad: number) => {
        const abs = Math.abs(angle);
        if (abs <= deadzoneRad) return 0;
        return Math.sign(angle) * (abs - deadzoneRad);
      };
      let desiredChaseVel = 0;
      if (activeBoat) {
        // Smooth, steady follow camera behind boat direction while boating
        if (manualLookCooldown <= 0 && !isManualLooking) {
          chaseStrength = THREE.MathUtils.damp(chaseStrength, 1, 5.0, dt);
          const behindYaw = activeBoat.yaw + Math.PI;
          const diff = applyAngleDeadzone(normalizeAngle(behindYaw - targetCameraYaw), 0.12);
          desiredChaseVel = THREE.MathUtils.clamp(diff * 1.8, -2.1, 2.1) * chaseStrength;
        } else {
          chaseStrength = THREE.MathUtils.damp(chaseStrength, 0, 6.0, dt);
        }
      } else if (activeMount && !currentInterior) {
        // Balanced follow camera behind Tractor, Car, or Horse without whipping on small nudges
        const mountYaw =
          activeMount.kind === 'tractor'
            ? tractorState.yaw
            : activeMount.kind === 'car'
              ? (themedCars.cars.get(activeMount.carId)?.yaw ?? playerYaw)
              : (horseStates.get(activeMount.horseId)?.yaw ?? playerYaw);
        if (manualLookCooldown <= 0 && !isManualLooking && analogMag > 0.1) {
          chaseStrength = THREE.MathUtils.damp(chaseStrength, 1, 5.5, dt);
          const behindYaw = mountYaw + Math.PI;
          const diff = applyAngleDeadzone(normalizeAngle(behindYaw - targetCameraYaw), 0.14);
          desiredChaseVel = THREE.MathUtils.clamp(diff * 1.9, -2.2, 2.2) * chaseStrength;
        } else {
          chaseStrength = THREE.MathUtils.damp(chaseStrength, 0, 6.0, dt);
        }
      } else if (manualLookCooldown <= 0 && !isManualLooking && !pendingDoorAction && analogMag > 0.15) {
        const behindYaw = playerYaw + Math.PI;
        const rawDiff = normalizeAngle(behindYaw - targetCameraYaw);
        const absDiff = Math.abs(rawDiff);
        // Smooth S-curve: steady deadzone for slight thumb drift, calm glide on turns & arcs,
        // and smooth fade to 0 near 180 deg so walking straight back never flip-flops across +-PI.
        const forwardRamp = THREE.MathUtils.smoothstep(absDiff, 0.22, 0.95);
        const backTaper = 1 - THREE.MathUtils.smoothstep(absDiff, 2.35, 2.78);
        const turnFactor = forwardRamp * backTaper;
        if (turnFactor > 0.001) {
          chaseStrength = THREE.MathUtils.damp(chaseStrength, 1, 4.2, dt);
          const maxAngVel = isTurboZoomie ? 2.15 : isSprinting ? 1.85 : 1.55;
          desiredChaseVel = Math.sign(rawDiff) * maxAngVel * turnFactor * chaseStrength;
        } else {
          chaseStrength = THREE.MathUtils.damp(chaseStrength, 0, 5.5, dt);
        }
        backWalkTimer = 0;
      } else {
        chaseStrength = THREE.MathUtils.damp(chaseStrength, 0, 5.5, dt);
        backWalkTimer = 0;
      }
      autoCamVel = THREE.MathUtils.damp(autoCamVel, desiredChaseVel, 5.2, dt);
      targetCameraYaw = normalizeAngle(targetCameraYaw + autoCamVel * dt);
      cameraYaw = normalizeAngle(
        dampAngle(cameraYaw, targetCameraYaw, isManualLooking ? 14.0 : 9.0, dt),
      );

      let horizSpeed = 0;
      let boatSeatRoll = 0;

      if (playgroundRide) {
        playgroundRide.t += dt;
        const p = Math.min(1, playgroundRide.t / playgroundRide.duration);
        isSwimming = false;
        isGrounded = false;
        verticalVel = 0;
        if (playgroundRide.mode === 'slide') {
          // Hop up onto the slide tower (0..0.28), zoom joyfully down the yellow slide ramp (0.28..0.85), hop off (0.85..1.0)!
          if (p < 0.28) {
            const u = p / 0.28;
            playerPos.x = playgroundRide.baseX - 1.5;
            playerPos.z = THREE.MathUtils.lerp(playgroundRide.baseZ - 1.5, playgroundRide.baseZ - 0.55, u);
            playerPos.y = playgroundRide.baseY + 0.4 + Math.sin(u * Math.PI * 0.5) * 1.48;
            playerYaw = 0;
          } else if (p < 0.85) {
            const u = (p - 0.28) / 0.57;
            const ease = u * u;
            playerPos.x = playgroundRide.baseX - 1.5;
            playerPos.z = THREE.MathUtils.lerp(playgroundRide.baseZ - 0.55, playgroundRide.baseZ + 1.95, ease);
            playerPos.y = playgroundRide.baseY + THREE.MathUtils.lerp(1.88, 0.22, ease);
            playerYaw = 0;
            horizSpeed = 6.5;
          } else {
            const u = (p - 0.85) / 0.15;
            playerPos.x = playgroundRide.baseX - 1.5;
            playerPos.z = THREE.MathUtils.lerp(playgroundRide.baseZ + 1.95, playgroundRide.baseZ + 2.75, u);
            playerPos.y = playgroundRide.baseY + Math.sin(u * Math.PI) * 0.55;
            playerYaw = 0;
          }
        } else {
          // Sit right on the wooden swing seat and swing back & forth in a smooth arc!
          const swingAng = Math.sin(playgroundRide.t * 4.4) * 0.72 * Math.sin(p * Math.PI);
          const pivotY = playgroundRide.baseY + 2.42;
          const pivotX = playgroundRide.baseX + 1.65;
          const pivotZ = playgroundRide.baseZ - 1.55;
          const chainLen = 1.62;
          playerPos.x = pivotX;
          playerPos.y = pivotY - Math.cos(swingAng) * chainLen + 0.08;
          playerPos.z = pivotZ + Math.sin(swingAng) * chainLen;
          playerYaw = 0;
          horizSpeed = Math.abs(Math.cos(playgroundRide.t * 4.4)) * 3.5;
        }
        if (p >= 1) {
          playerPos.set(
            playgroundRide.mode === 'slide' ? playgroundRide.baseX - 1.5 : playgroundRide.baseX + 1.65,
            getWalkableHeight(playgroundRide.baseX, playgroundRide.baseZ + 2.8),
            playgroundRide.baseZ + 2.8,
          );
          isGrounded = true;
          playgroundRide = null;
        }
      } else if (activeBoat) {
        isSwimming = false;
        isGrounded = !activeBoat.isAirborne;

        // Intuitive camera-relative touch joystick steering on mobile; crisp direct steering on keyboard WASD
        let boatForward = moveForward;
        let boatTurn = -moveRight;
        const usingTouchStick = Math.abs(virtualMoveX) > 0.06 || Math.abs(virtualMoveY) > 0.06;
        if (usingTouchStick) {
          const camFwdX = -Math.sin(cameraYaw);
          const camFwdZ = -Math.cos(cameraYaw);
          const camRightX = Math.cos(cameraYaw);
          const camRightZ = -Math.sin(cameraYaw);
          const wx = camFwdX * virtualMoveY + camRightX * virtualMoveX;
          const wz = camFwdZ * virtualMoveY + camRightZ * virtualMoveX;
          const desiredYaw = Math.atan2(wx, wz);
          const steerErr = normalizeAngle(desiredYaw - activeBoat.yaw);
          if (Math.abs(steerErr) > 2.45 && virtualMoveY < -0.5) {
            boatForward = -analogMag * 0.72;
            boatTurn = THREE.MathUtils.clamp(-normalizeAngle(steerErr - Math.PI) * 0.7, -0.55, 0.55);
          } else {
            const deadSteer = Math.abs(steerErr) < 0.08 ? 0 : steerErr - Math.sign(steerErr) * 0.08;
            boatTurn = THREE.MathUtils.clamp(deadSteer * 1.05, -0.82, 0.82);
            boatForward = THREE.MathUtils.clamp(
              analogMag * (Math.abs(steerErr) < 1.35 ? 0.92 : 0.36),
              0,
              0.92,
            );
          }
        }

        boatsSystem.update(
          elapsed,
          simDt,
          {
            forward: boatForward,
            turn: boatTurn,
            boost: boatBoostActive,
          },
          playerPos,
          saveState.boating,
          saveState.rescuedBabies.length,
          {
            onSplash: (sx, sy, sz, big) => {
              bunnyAudio.playSplash();
              reactiveWorld.spawnWaterRipple(sx, sy + 0.04, sz, big ? 2.2 : 1.15);
            },
            onBankBump: () => {
              bunnyAudio.playSplash();
            },
            onBigAir: (rampName, isWaterfall, xpGain) => {
              bigAirSlowMoTimer = 0.46;
              awardScore(xpGain * 3);
              awardXp(xpGain, true);
              bunnyAudio.playMushroomBounce();
              emitToast({
                kind: 'trial',
                title: `Big Air! +${xpGain} XP`,
                subtitle: `${rampName} launch!`,
              });
              if (isWaterfall) {
                completeRiverQuest('river_waterfall_air');
              }
            },
            onRapidsClearedClean: () => {
              completeRiverQuest('river_rapids_clean');
            },
          },
        );
        const seat = boatsSystem.getSeatWorldTransform(_boatSeatPos);
        if (seat) {
          playerPos.copy(_boatSeatPos);
          playerYaw = seat.yaw;
          horizSpeed = seat.speed;
          boatSeatRoll = seat.roll;
        }
      } else if (activeMount && !currentInterior) {
        isSwimming = false;
        // Camera-relative world direction vector from WASD / touch stick
        _forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
        _right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
        _moveDir.set(0, 0, 0);
        _moveDir.addScaledVector(_forward, moveForward);
        _moveDir.addScaledVector(_right, moveRight);
        const inputMag = Math.min(1, _moveDir.length());

        if (activeMount.kind === 'tractor') {
          if (tractorState.honkTimer > 0) {
            tractorState.honkTimer = Math.max(0, tractorState.honkTimer - dt);
          }
          const maxSpd = isSprinting ? 18.8 : 13.8;
          if (inputMag > 0.08) {
            const desiredYaw = Math.atan2(_moveDir.x, _moveDir.z);
            const err = normalizeAngle(desiredYaw - tractorState.yaw);
            if (Math.abs(err) > 2.35 && moveForward < -0.45 && Math.abs(moveRight) < 0.35) {
              // Smooth reverse gear
              tractorState.steer = THREE.MathUtils.damp(
                tractorState.steer,
                THREE.MathUtils.clamp(-normalizeAngle(err - Math.PI) * 0.7, -0.55, 0.55),
                10,
                dt,
              );
              tractorState.speed = THREE.MathUtils.damp(tractorState.speed, -7.2 * inputMag, 6, dt);
              tractorState.yaw = normalizeAngle(tractorState.yaw - tractorState.steer * 1.45 * dt);
            } else {
              tractorState.steer = THREE.MathUtils.damp(
                tractorState.steer,
                THREE.MathUtils.clamp(err * 0.9, -0.62, 0.62),
                10,
                dt,
              );
              const turnRate = (1.85 + Math.min(1.1, Math.abs(tractorState.speed) * 0.08)) * dt;
              tractorState.yaw = normalizeAngle(
                tractorState.yaw + THREE.MathUtils.clamp(err, -turnRate, turnRate),
              );
              const alignFactor = Math.abs(err) < 1.35 ? 1 : 0.45;
              tractorState.speed = THREE.MathUtils.damp(
                tractorState.speed,
                maxSpd * inputMag * alignFactor,
                5.5,
                dt,
              );
            }
          } else {
            tractorState.steer = THREE.MathUtils.damp(tractorState.steer, 0, 9, dt);
            tractorState.speed = THREE.MathUtils.damp(tractorState.speed, 0, 7.5, dt);
          }

          const nx = tractorState.x + Math.sin(tractorState.yaw) * tractorState.speed * dt;
          const nz = tractorState.z + Math.cos(tractorState.yaw) * tractorState.speed * dt;
          const resolved = resolveMountPosition(tractorState.x, tractorState.z, nx, nz, 1.55);
          if (resolved.blocked) {
            tractorState.speed *= 0.65 + 0.25 * resolved.slideRatio;
          }
          tractorState.x = resolved.x;
          tractorState.z = resolved.z;

          // Live Golden Corn harvesting right behind the tractor!
          const harvested = coursesAndCorn.harvestCornAt(
            tractorState.x,
            tractorState.z,
            tractorState.yaw,
            tractorState.speed,
            elapsed,
          );
          if (harvested.count > 0) {
            saveState.carrots += harvested.count;
            awardScore(harvested.count * 12);
            awardXp(harvested.count * 2, false);
            bunnyAudio.playCloverCollect();
            for (const p of harvested.positions.slice(0, 3)) {
              collectibles.spawnEffectBurst(p.x, p.y, p.z, 'golden_carrot', 5);
            }
          }

          // Spacebar / Jump button honks the tractor horn & puffs exhaust!
          if (jumpBufferTimer > 0) {
            jumpBufferTimer = 0;
            tractorState.honkTimer = 1.65;
            bunnyAudio.playBell();
            bunnyAudio.playSqueak();
            worldEnv.triggerOutdoorSpot('farm_tractor');
          }

          const tractorBridgeOverrideY = isMountOnBridge(tractorState.x, tractorState.z)
            ? undefined
            : tractorState.y;
          const rawTy = getGroundY(tractorState.x, tractorState.z, tractorBridgeOverrideY);
          const tractorWater = getMountWaterSurfaceState(tractorState.x, tractorState.z, rawTy, 0.58);
          tractorState.y = THREE.MathUtils.damp(tractorState.y, tractorWater.y, 14, dt);
          if (tractorWater.inWater && Math.abs(tractorState.speed) > 1.2) {
            mountRippleCooldown -= dt;
            if (mountRippleCooldown <= 0) {
              mountRippleCooldown = 0.22;
              reactiveWorld.spawnWaterRipple(
                tractorState.x,
                RIVER_WATER_Y + 0.04,
                tractorState.z,
                1.45,
              );
            }
          } else if (mountRippleCooldown > 0) {
            mountRippleCooldown = Math.max(0, mountRippleCooldown - dt);
          }
          worldEnv.setTractorState(
            tractorState.x,
            tractorState.y,
            tractorState.z,
            tractorState.yaw,
            tractorState.speed,
            tractorState.steer,
            true,
            tractorState.honkTimer,
          );
          // Seat the bunny neatly on the tractor driver's seat behind the steering wheel
          const seatBack = -0.64;
          playerPos.set(
            tractorState.x + Math.sin(tractorState.yaw) * seatBack,
            tractorState.y + 1.48,
            tractorState.z + Math.cos(tractorState.yaw) * seatBack,
          );
          playerYaw = tractorState.yaw;
          horizSpeed = Math.abs(tractorState.speed);
          isGrounded = true;
          verticalVel = 0;
          boatSeatRoll = -tractorState.steer * 0.14;
        } else if (activeMount.kind === 'car') {
          const def = THEMED_CAR_MAP[activeMount.carId];
          const car = themedCars.cars.get(activeMount.carId);
          if (def && car) {
            const stats = getCarStatsForLevel(def.id, saveState.carUpgrades[def.id] ?? 1);
            if (car.honkTimer > 0) {
              car.honkTimer = Math.max(0, car.honkTimer - dt);
            }
            const wantsBoost = isSprinting && inputMag > 0.08 && car.boostCharge > 0.04;
            if (wantsBoost) {
              car.isBoosting = true;
              car.boostCharge = Math.max(0, car.boostCharge - dt * 0.28);
            } else {
              car.isBoosting = false;
              car.boostCharge = Math.min(1, car.boostCharge + dt * 0.22);
            }
            const topSpd = car.isBoosting ? stats.boostSpeed : stats.maxSpeed;
            if (inputMag > 0.08) {
              const desiredYaw = Math.atan2(_moveDir.x, _moveDir.z);
              const err = normalizeAngle(desiredYaw - car.yaw);
              if (Math.abs(err) > 2.35 && moveForward < -0.45 && Math.abs(moveRight) < 0.35) {
                car.steer = THREE.MathUtils.damp(
                  car.steer,
                  THREE.MathUtils.clamp(-normalizeAngle(err - Math.PI) * 0.65, -0.55, 0.55),
                  10.5,
                  dt,
                );
                car.speed = THREE.MathUtils.damp(car.speed, -stats.maxSpeed * 0.52 * inputMag, 8.0, dt);
                car.yaw = normalizeAngle(car.yaw - car.steer * 1.9 * dt);
              } else {
                const deadErr = applyAngleDeadzone(err, 0.04);
                const steerNorm = THREE.MathUtils.clamp(deadErr / 0.85, -1, 1);
                const curvedSteer = Math.sign(steerNorm) * Math.pow(Math.abs(steerNorm), 1.1);
                car.steer = THREE.MathUtils.damp(car.steer, curvedSteer * 0.65, 11.5, dt);
                const maxCarYawRate = THREE.MathUtils.clamp(
                  2.55 + (stats.turnRate - 3.2) * 0.35,
                  2.55,
                  3.5,
                );
                const speedSteerScale = Math.abs(car.speed) < 2 ? 0.92 : 1.0;
                let deltaYaw = (car.steer / 0.65) * maxCarYawRate * speedSteerScale * dt;
                if (Math.sign(deltaYaw) === Math.sign(err) && Math.abs(deltaYaw) > Math.abs(err)) {
                  deltaYaw = err;
                }
                car.yaw = normalizeAngle(car.yaw + deltaYaw);
                const alignFactor = Math.abs(err) < 1.85 ? 1.0 : 0.72;
                car.speed = THREE.MathUtils.damp(
                  car.speed,
                  topSpd * inputMag * alignFactor,
                  car.isBoosting ? 11.0 : 8.8,
                  dt,
                );
              }
            } else {
              car.steer = THREE.MathUtils.damp(car.steer, 0, 10.5, dt);
              car.speed = THREE.MathUtils.damp(car.speed, 0, 8.5, dt);
            }

            const nx = car.x + Math.sin(car.yaw) * car.speed * dt;
            const nz = car.z + Math.cos(car.yaw) * car.speed * dt;
            const resolved = resolveMountPosition(car.x, car.z, nx, nz, 1.45);
            if (resolved.blocked) {
              car.speed *= 0.65 + 0.25 * resolved.slideRatio;
            }
            car.x = resolved.x;
            car.z = resolved.z;

            if (jumpBufferTimer > 0) {
              jumpBufferTimer = 0;
              car.honkTimer = 0.95;
              bunnyAudio.playBell();
              bunnyAudio.playSqueak();
            }

            const carBridgeOverrideY = isMountOnBridge(car.x, car.z) ? undefined : car.y;
            const rawCy = getGroundY(car.x, car.z, carBridgeOverrideY);
            const carWater = getMountWaterSurfaceState(car.x, car.z, rawCy, 0.45);
            car.y = THREE.MathUtils.damp(car.y, carWater.y, 15, dt);
            if (carWater.inWater && Math.abs(car.speed) > 1.2) {
              mountRippleCooldown -= dt;
              if (mountRippleCooldown <= 0) {
                mountRippleCooldown = 0.2;
                reactiveWorld.spawnWaterRipple(car.x, RIVER_WATER_Y + 0.04, car.z, 1.4);
              }
            } else if (mountRippleCooldown > 0) {
              mountRippleCooldown = Math.max(0, mountRippleCooldown - dt);
            }
            themedCars.setCarTransform(
              car.id,
              car.x,
              car.y,
              car.z,
              car.yaw,
              car.speed,
              car.steer,
              true,
              car.isBoosting,
              car.honkTimer,
              0,
              dt,
            );
            playerPos.set(
              car.x + Math.sin(car.yaw) * def.seatZOffset,
              car.y + def.seatYOffset,
              car.z + Math.cos(car.yaw) * def.seatZOffset,
            );
            playerYaw = car.yaw;
            horizSpeed = Math.abs(car.speed);
            isGrounded = true;
            verticalVel = 0;
            boatSeatRoll = -car.steer * 0.1;
          }
        } else {
          const horse = horseStates.get(activeMount.horseId);
          if (horse) {
            const maxSpd = isSprinting ? 22.0 : 15.8;
            if (inputMag > 0.08) {
              const desiredYaw = Math.atan2(_moveDir.x, _moveDir.z);
              const err = normalizeAngle(desiredYaw - horse.yaw);
              const turnStep = 5.2 * dt;
              horse.yaw = normalizeAngle(horse.yaw + THREE.MathUtils.clamp(err, -turnStep, turnStep));
              const alignFactor = Math.abs(err) < 1.7 ? 1 : 0.65;
              horse.speed = THREE.MathUtils.damp(
                horse.speed,
                maxSpd * inputMag * alignFactor,
                8.2,
                dt,
              );
            } else {
              horse.speed = THREE.MathUtils.damp(horse.speed, 0, 10.5, dt);
            }

            const nx = horse.x + Math.sin(horse.yaw) * horse.speed * dt;
            const nz = horse.z + Math.cos(horse.yaw) * horse.speed * dt;
            const resolved = resolveMountPosition(
              horse.x,
              horse.z,
              nx,
              nz,
              0.82,
              !horse.grounded,
            );
            if (resolved.blocked) {
              // Gently slide around obstacles instead of losing all speed or wedging!
              horse.speed *= 0.62 + 0.28 * resolved.slideRatio;
            }
            horse.x = resolved.x;
            horse.z = resolved.z;

            // Horse equestrian jump on Spacebar / Jump button!
            if (jumpBufferTimer > 0 && horse.grounded) {
              jumpBufferTimer = 0;
              horse.velY = 13.0;
              horse.grounded = false;
              bunnyAudio.playHop(true);
            }
            const bridgeOverrideY = isMountOnBridge(horse.x, horse.z) ? undefined : horse.y;
            const rawGroundH = getGroundY(horse.x, horse.z, bridgeOverrideY);
            const horseWater = getMountWaterSurfaceState(horse.x, horse.z, rawGroundH, 0.35);
            const groundH = horseWater.y;
            if (!horse.grounded) {
              horse.velY -= 25.0 * dt;
              horse.y += horse.velY * dt;
              if (horse.y <= groundH) {
                horse.y = groundH;
                horse.velY = 0;
                horse.grounded = true;
                if (horseWater.inWater) {
                  bunnyAudio.playSplash();
                  reactiveWorld.spawnWaterRipple(horse.x, RIVER_WATER_Y + 0.04, horse.z, 1.35);
                } else {
                  bunnyAudio.playLand('grass', false);
                  reactiveWorld.spawnDustPuff(horse.x, horse.y, horse.z, 1.0);
                }
              }
            } else {
              horse.y = THREE.MathUtils.damp(horse.y, groundH, 16, dt);
              if (horseWater.inWater && Math.abs(horse.speed) > 1.0) {
                mountRippleCooldown -= dt;
                if (mountRippleCooldown <= 0) {
                  mountRippleCooldown = 0.24;
                  reactiveWorld.spawnWaterRipple(horse.x, RIVER_WATER_Y + 0.04, horse.z, 1.15);
                }
              } else if (mountRippleCooldown > 0) {
                mountRippleCooldown = Math.max(0, mountRippleCooldown - dt);
              }
            }

            worldEnv.setHorseState(
              horse.id,
              horse.x,
              horse.y,
              horse.z,
              horse.yaw,
              horse.speed,
              true,
              !horse.grounded,
            );
            // Seat the bunny squarely on the leather saddle with gentle gallop bob
            const gallopBob = horse.grounded ? Math.abs(Math.sin(elapsed * 11)) * Math.min(0.14, horse.speed * 0.008) : 0.04;
            playerPos.set(horse.x, horse.y + 1.56 + gallopBob, horse.z);
            playerYaw = horse.yaw;
            horizSpeed = Math.abs(horse.speed);
            isGrounded = horse.grounded;
            verticalVel = horse.velY;
            boatSeatRoll = 0;
          }
        }
      } else {
        // Keep moored/parked boats gently bobbing & ticking respawn timers while on foot
        if (!currentInterior) {
          boatsSystem.update(
            elapsed,
            dt,
            { forward: 0, turn: 0, boost: false },
            playerPos,
            saveState.boating,
            saveState.rescuedBabies.length,
            {
              onSplash: () => {},
              onBankBump: () => {},
              onBigAir: () => {},
              onRapidsClearedClean: () => {},
            },
          );
        }

        const rqFoot = !currentInterior ? getRiverQuery(playerPos.x, playerPos.z) : null;
        if (fishingRuntime.active && !currentInterior) {
          // Smooth aspect-aware over-the-shoulder aiming while standing calmly on shore with fishing rod
          const FISH_SHOULDER = getFishingShoulderOffset();
          const aimTurn = -moveRight;
          if (fishingRuntime.phase === 'ready' || fishingRuntime.phase === 'charging') {
            if (isDragging || lookTouchId !== null) {
              playerYaw = dampAngle(playerYaw, normalizeAngle(cameraYaw - Math.PI - FISH_SHOULDER), 11, dt);
            } else if (Math.abs(aimTurn) > 0.05) {
              playerYaw = normalizeAngle(playerYaw + aimTurn * 1.85 * dt);
              if (manualLookCooldown <= 0) {
                targetCameraYaw = dampAngle(targetCameraYaw, normalizeAngle(playerYaw + Math.PI + FISH_SHOULDER), 4.5, dt);
              }
            }
          }
          _moveDir.set(0, 0, 0);
          isSwimming = false;
        } else {
          _forward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
          _right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
          _moveDir.set(0, 0, 0);
          _moveDir.addScaledVector(_forward, moveForward);
          _moveDir.addScaledVector(_right, moveRight);

          // Check if bunny is in deep water (River, Pinecrest Lake, Side Channel, Sunbeam Lake, or Starlight Pond)
          const groundCheckY = getGroundY(playerPos.x, playerPos.z, playerPos.y);
          const inDeepPond =
            !currentInterior &&
            getPondOffset(playerPos.x, playerPos.z) < -0.52 &&
            groundCheckY < RIVER_WATER_Y + 0.12 &&
            playerPos.y <= RIVER_WATER_Y + 0.28;
          const inDeepWater = Boolean(
            inDeepPond ||
              (rqFoot &&
                rqFoot.isDeep &&
                groundCheckY < RIVER_WATER_Y + 0.25 &&
                playerPos.y <= RIVER_WATER_Y + 0.28),
          );
          isSwimming = inDeepWater;
        }

        if (_moveDir.lengthSq() > 0.002) {
          _moveDir.normalize();
          const inVillagePromenade =
            !currentInterior &&
            saveState.builtProjects.includes('lantern_promenade') &&
            getRegionAt(playerPos.x, playerPos.z).id === 'village';
          const buffMult = (speedBuffTimer > 0 ? 1.24 : 1.0) * (inVillagePromenade ? 1.12 : 1.0);
          // LOCKED: do not change unless Carolyn asks for this by name.
          const baseMaxSpeed = isSwimming
            ? isSprinting
              ? 13.6
              : 9.8
            : isTurboZoomie
              ? 25.5
              : isSprinting
                ? 16.0
                : isTouchPlayer
                  ? 10.5
                  : 10.5;
          const maxSpeed = baseMaxSpeed * buffMult;
          // LOCKED: do not change unless Carolyn asks for this by name.
          const speedScale =
            Math.abs(virtualMoveX) > 0.05 || Math.abs(virtualMoveY) > 0.05
              ? Math.min(1, Math.max(0.46, analogMag * 1.12))
              : 1;
          const targetSpeed = maxSpeed * speedScale;
          horizSpeed = targetSpeed;

          playerPos.x += _moveDir.x * targetSpeed * dt;
          playerPos.z += _moveDir.z * targetSpeed * dt;

          const usingTouchStick = Math.abs(virtualMoveX) > 0.05 || Math.abs(virtualMoveY) > 0.05;
          const targetYaw = Math.atan2(_moveDir.x, _moveDir.z);
          playerYaw = dampAngle(
            playerYaw,
            targetYaw,
            isTurboZoomie ? 14 : isSwimming ? 11.5 : usingTouchStick ? 11.5 : 12.0,
            dt,
          );

          if (isGrounded && !isSwimming) {
            hopSoundCooldown -= dt;
            if (hopSoundCooldown <= 0) {
              const surf = getSurfaceAt(playerPos.x, playerPos.y, playerPos.z);
              bunnyAudio.playFootstep(surf);
              hopSoundCooldown = isTurboZoomie ? 0.14 : isSprinting ? 0.22 : 0.31;
            }
            if (
              !currentInterior &&
              (isSprinting || isTurboZoomie) &&
              petalCooldown <= 0 &&
              getStreamDepth(playerPos.x, playerPos.z) < 0.05
            ) {
              if (isTurboZoomie) {
                petalCooldown = 0.14;
                reactiveWorld.spawnDustPuff(playerPos.x, playerPos.y, playerPos.z, 0.72);
              } else if (getPathFactor(playerPos.x, playerPos.z) < 0.25) {
                petalCooldown = 0.45;
                collectibles.spawnEffectBurst(playerPos.x, playerPos.y, playerPos.z, 'petal', 4);
              }
            }
          }
        }
        if (isSwimming && rqFoot) {
          // Very light downstream drift so swimming feels fast and low-resistance in all directions!
          playerPos.x += rqFoot.tx * rqFoot.currentSpeed * 0.09 * dt;
          playerPos.z += rqFoot.tz * rqFoot.currentSpeed * 0.09 * dt;

          // Swimming bunny can also launch off bidirectional river ramps and catch big air!
          if (swimRampCooldown <= 0 && horizSpeed > 1.8) {
            for (const ramp of RIVER_JUMP_RAMPS) {
              if (Math.hypot(playerPos.x - ramp.x, playerPos.z - ramp.z) < 3.65) {
                swimRampCooldown = 1.45;
                verticalVel = 15.4;
                isGrounded = false;
                isSwimming = false;
                bunnyAudio.playMushroomBounce();
                reactiveWorld.spawnWaterRipple(playerPos.x, RIVER_WATER_Y + 0.05, playerPos.z, 2.0);
                collectibles.spawnEffectBurst(playerPos.x, RIVER_WATER_Y + 0.8, playerPos.z, 'golden_carrot', 14);
                awardScore(60);
                awardXp(25, true);
                emitToast({
                  kind: 'xp',
                  title: 'Splash Ramp Big Air!',
                  subtitle: 'Wheee! Jumped right off the river ramp · +25 XP',
                });
                break;
              }
            }
          }
        }
      }

      const bunnyRadius = 0.45;
      if (activeBoat || activeMount) {
        // Track exploration cells & trail points even while boating, driving tractor, or riding horse
        recordExploredCell(playerPos.x, playerPos.z);
        const lastTrail = saveState.trailPoints[saveState.trailPoints.length - 1];
        if (
          !lastTrail ||
          Math.hypot(playerPos.x - lastTrail.x, playerPos.z - lastTrail.z) >= 5.5
        ) {
          saveState.trailPoints.push({
            x: Number(playerPos.x.toFixed(1)),
            z: Number(playerPos.z.toFixed(1)),
          });
          if (saveState.trailPoints.length > 85) {
            saveState.trailPoints.shift();
          }
        }
      } else if (currentInterior) {
        if (currentInterior.id === BURROW_MANSION_ID) {
          burrowMansion.resolveCollisions(activeBurrowRoom, playerPos, bunnyRadius);
        } else {
          const roomHalfW = currentInterior.interiorHalfWidth ?? interiors.getRoomHalfSize();
          const roomHalfD = currentInterior.interiorHalfDepth ?? interiors.getRoomHalfSize();
          playerPos.x = THREE.MathUtils.clamp(
            playerPos.x,
            currentInterior.interiorCenterX - roomHalfW,
            currentInterior.interiorCenterX + roomHalfW,
          );
          playerPos.z = THREE.MathUtils.clamp(
            playerPos.z,
            currentInterior.interiorCenterZ - roomHalfD,
            currentInterior.interiorCenterZ + roomHalfD,
          );
          if (isGrandLodgeInteriorId(currentInterior.id)) {
            grandLodge.resolveInteriorCollisions(
              playerPos,
              bunnyRadius,
              currentInterior.id,
              lodgeRailVaultTimer > 0,
            );
          } else {
            for (const col of interiors.getColliders(currentInterior.id)) {
              const dx = playerPos.x - col.x;
              const dz = playerPos.z - col.z;
              const dist = Math.hypot(dx, dz);
              const minDist = col.radius + bunnyRadius;
              if (dist < minDist && dist > 0.0001) {
                const push = (minDist - dist) / dist;
                playerPos.x += dx * push;
                playerPos.z += dz * push;
              }
            }
          }
        }

        if (doorCooldown <= 0 && !pendingDoorAction && doorHoldFrames <= 0) {
          const onGrandHall =
            currentInterior.id !== BURROW_MANSION_ID || activeBurrowRoom === 'grand_hall';
          if (onGrandHall) {
            const distExit = Math.hypot(
              playerPos.x - currentInterior.exitDoorX,
              playerPos.z - currentInterior.exitDoorZ,
            );
            if (distExit >= 1.9 && disarmedDoorId === currentInterior.id) {
              disarmedDoorId = null;
            }
            if (distExit <= 1.15 && playerPos.y < 1.8 && disarmedDoorId !== currentInterior.id) {
              doorDwellTimer += dt;
              if (doorDwellTimer >= 0.08) {
                startExitHouse();
              }
            } else {
              doorDwellTimer = 0;
            }
          } else {
            doorDwellTimer = 0;
          }
        } else {
          doorDwellTimer = 0;
        }
      } else {
        // Check if player is genuinely on top of a cottage or burrow rooftop (never disable walls mid-jump beside a wall!)
        let activeRoofPad: (typeof ROOFTOP_PADS)[number] | null = null;
        for (const pad of ROOFTOP_PADS) {
          if (
            Math.hypot(playerPos.x - pad.x, playerPos.z - pad.z) <= pad.radius + 0.5 &&
            playerPos.y >= getTerrainHeight(pad.x, pad.z) + pad.roofHeight - 0.3
          ) {
            activeRoofPad = pad;
            break;
          }
        }

        for (const col of WORLD_LAYOUT.colliders) {
          if (
            activeRoofPad &&
            col.radius >= 1.6 &&
            Math.hypot(col.x - activeRoofPad.x, col.z - activeRoofPad.z) <= activeRoofPad.radius + 1.2
          ) {
            continue;
          }
          const dx = playerPos.x - col.x;
          const dz = playerPos.z - col.z;
          const dist = Math.hypot(dx, dz);
          const minDist = col.radius + bunnyRadius;
          if (dist < minDist && dist > 0.0001) {
            const push = (minDist - dist) / dist;
            playerPos.x += dx * push;
            playerPos.z += dz * push;
          }
        }

        // Exact rotated solid box colliders for Burrow porch, cottages, Red Barn, Pinecrest cabins, Mechanic & Tackle shops
        for (const box of WORLD_LAYOUT.boxColliders) {
          if (activeRoofPad && box.buildingId === activeRoofPad.buildingId) continue;
          resolveCircleVsStaticBox(playerPos, bunnyRadius, box);
        }

        // Solid collision for every built Village Project pillar, wall, fountain, and structure
        for (const col of builtProjectColliders) {
          const dx = playerPos.x - col.x;
          const dz = playerPos.z - col.z;
          const dist = Math.hypot(dx, dz);
          const minDist = col.radius + bunnyRadius;
          if (dist < minDist && dist > 0.0001) {
            const push = (minDist - dist) / dist;
            playerPos.x += dx * push;
            playerPos.z += dz * push;
          }
        }

        // Solid dynamic collision around the parked Red Farm Tractor wherever it was last driven
        {
          const tdx = playerPos.x - tractorState.x;
          const tdz = playerPos.z - tractorState.z;
          const tdist = Math.hypot(tdx, tdz);
          const tMin = 2.02 + bunnyRadius;
          if (tdist < tMin && tdist > 0.0001) {
            const push = (tMin - tdist) / tdist;
            playerPos.x += tdx * push;
            playerPos.z += tdz * push;
          }
        }

        reactiveWorld.resolveCrateCollisions(playerPos, bunnyRadius);
        grandLodge.resolveExteriorCollisions(playerPos, bunnyRadius);

        // 3D Rock Pillar side collision (allows bouncing & landing cleanly on top!)
        const pillarTopY = getRockPillarTopY();
        if (playerPos.y < pillarTopY - 0.55) {
          const pdx = playerPos.x - ROCK_PILLAR.x;
          const pdz = playerPos.z - ROCK_PILLAR.z;
          const pdist = Math.hypot(pdx, pdz);
          const pMin = ROCK_PILLAR.radius + bunnyRadius;
          if (pdist < pMin && pdist > 0.0001) {
            const push = (pMin - pdist) / pdist;
            playerPos.x += pdx * push;
            playerPos.z += pdz * push;
          }
        }

        // 3D Hop Rock side collision (allows hopping cleanly up onto rock tops!)
        for (const hr of HOP_ROCKS) {
          const rockTopY = getTerrainHeight(hr.x, hr.z) + hr.height;
          if (playerPos.y < rockTopY - 0.45) {
            const hdx = playerPos.x - hr.x;
            const hdz = playerPos.z - hr.z;
            const hdist = Math.hypot(hdx, hdz);
            const hMin = hr.radius * 0.72 + bunnyRadius;
            if (hdist < hMin && hdist > 0.0001) {
              const push = (hMin - hdist) / hdist;
              playerPos.x += hdx * push;
              playerPos.z += hdz * push;
            }
          }
        }

        if (!currentInterior) {
          npcs.resolvePlayerSeparation(playerPos);
        }

        // Cute hillside edge boundary: let the bunny climb slightly up the outer ridge, then playfully slide back down!
        const distFromCenter = Math.hypot(playerPos.x, playerPos.z);
        if (distFromCenter > WORLD_PLAYABLE_RADIUS + 2.4 && edgeSlideTimer <= 0) {
          edgeSlideTimer = 0.62;
          verticalVel = Math.max(verticalVel, 3.6);
          isGrounded = false;
          bunny.triggerLandSquash(0.22);
          bunnyAudio.playSqueak();
          reactiveWorld.spawnDustPuff(playerPos.x, playerPos.y, playerPos.z, 1.15);
        }
        if (edgeSlideTimer > 0 && distFromCenter > 0.01) {
          const inX = -playerPos.x / distFromCenter;
          const inZ = -playerPos.z / distFromCenter;
          playerPos.x += inX * 11.5 * dt;
          playerPos.z += inZ * 11.5 * dt;
        }
        const postSlideDist = Math.hypot(playerPos.x, playerPos.z);
        if (postSlideDist > WORLD_PLAYABLE_RADIUS + 4.2) {
          const scale = (WORLD_PLAYABLE_RADIUS + 4.2) / postSlideDist;
          playerPos.x *= scale;
          playerPos.z *= scale;
        }

        recordExploredCell(playerPos.x, playerPos.z);
        const lastTrail = saveState.trailPoints[saveState.trailPoints.length - 1];
        if (
          !lastTrail ||
          Math.hypot(playerPos.x - lastTrail.x, playerPos.z - lastTrail.z) >= 5.5
        ) {
          saveState.trailPoints.push({
            x: Number(playerPos.x.toFixed(1)),
            z: Number(playerPos.z.toFixed(1)),
          });
          if (saveState.trailPoints.length > 85) {
            saveState.trailPoints.shift();
          }
        }

        if (doorCooldown <= 0 && !pendingDoorAction && doorHoldFrames <= 0) {
          let onMat = false;
          for (const door of HOUSE_DOORS) {
            if (door.parentInteriorId) continue;
            const matR =
              door.id === GRAND_LODGE_ID
                ? 1.75
                : door.id === BURROW_MANSION_ID
                  ? 1.5
                  : 1.05;
            const distToMat = Math.hypot(playerPos.x - door.outsideX, playerPos.z - door.outsideZ);
            if (disarmedDoorId === door.id && distToMat >= matR + 0.9) {
              disarmedDoorId = null;
            }
            if (distToMat <= matR) {
              onMat = true;
              if (disarmedDoorId !== door.id) {
                // Start swinging the door open immediately as bunny steps on mat!
                doorDwellTimer += dt;
                const preOpen = Math.min(0.45, doorDwellTimer * 4.0);
                if (door.id === GRAND_LODGE_ID) grandLodge.setDoorOpen(preOpen);
                else worldEnv.setDoorOpen(door.id, preOpen);
                if (doorDwellTimer >= 0.08) {
                  startEnterHouse(door);
                }
              }
              break;
            }
          }
          if (!onMat) {
            doorDwellTimer = 0;
            // Ensure no partially-opened door lingers open if bunny brushed the mat and backed away
            for (const door of HOUSE_DOORS) {
              if (door.parentInteriorId) continue;
              if (door.id === GRAND_LODGE_ID) grandLodge.setDoorOpen(0);
              else worldEnv.setDoorOpen(door.id, 0);
            }
          }
        } else {
          doorDwellTimer = 0;
        }
      }

      // Vertical hop / gravity + Buoyant Swimming Float + Bouncy Giant Mushrooms + Breakable Crates
      const rawGroundY = getGroundY(playerPos.x, playerPos.z, playerPos.y);
      const swimFloatY = RIVER_WATER_Y - 0.05 + Math.sin(elapsed * 4.4) * 0.045;
      const groundY = isSwimming ? Math.max(rawGroundY, swimFloatY) : rawGroundY;
      if (!activeBoat && !activeMount) {
        if (isGrounded || isSwimming) {
          coyoteTimer = 0.12;
        } else {
          coyoteTimer = Math.max(0, coyoteTimer - dt);
        }
        if (jumpBufferTimer > 0) {
          jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);
        }

        if (lodgeRailVaultTimer > 0) {
          lodgeRailVaultTimer = Math.max(0, lodgeRailVaultTimer - dt);
          playerPos.x += lodgeRailVaultVelX * dt;
          playerPos.z += lodgeRailVaultVelZ * dt;
          if (isGrounded) {
            lodgeRailVaultTimer = 0;
            lodgeRailVaultVelX = 0;
            lodgeRailVaultVelZ = 0;
          }
        }

        if (jumpBufferTimer > 0 && coyoteTimer > 0 && !pendingDoorAction) {
          verticalVel = 10.8;
          isGrounded = false;
          isSwimming = false;
          coyoteTimer = 0;
          jumpBufferTimer = 0;
          if (currentInterior?.id === GRAND_LODGE_ID && playerPos.y >= 4.0) {
            const vault = grandLodge.tryVaultBalconyRailing(
              playerPos,
              playerYaw,
              _moveDir.x,
              _moveDir.z,
            );
            if (vault) {
              lodgeRailVaultTimer = 0.52;
              lodgeRailVaultVelX = vault.vx;
              lodgeRailVaultVelZ = vault.vz;
              verticalVel = 9.2;
            }
          }
          bunnyAudio.playHop(true);
        }

        if (!isGrounded) {
          verticalVel -= 24.5 * dt;
          playerPos.y += verticalVel * dt;

          // Solid Hollow Log Tunnel ceiling clamp: prevents jumping up through the bark arch roof
          if (!currentInterior) {
            const ldx = playerPos.x - HOLLOW_LOG.x;
            const ldz = playerPos.z - HOLLOW_LOG.z;
            const lCos = Math.cos(-HOLLOW_LOG.rotation);
            const lSin = Math.sin(-HOLLOW_LOG.rotation);
            const localX = ldx * lCos - ldz * lSin;
            const localZ = ldx * lSin + ldz * lCos;
            const logBaseY = getTerrainHeight(HOLLOW_LOG.x, HOLLOW_LOG.z);
            if (
              Math.abs(localX) <= HOLLOW_LOG.length * 0.5 &&
              Math.abs(localZ) <= HOLLOW_LOG.radius * 0.94 &&
              playerPos.y < logBaseY + HOLLOW_LOG.radius * 1.48
            ) {
              const ceilingY = logBaseY + HOLLOW_LOG.radius * 1.02;
              if (playerPos.y > ceilingY && verticalVel > 0) {
                playerPos.y = ceilingY;
                verticalVel = 0;
              }
            }
          }

          // Hopping onto crates/barrels bursts them into carrots!
          if (!currentInterior && verticalVel <= 2.5) {
            reactiveWorld.checkCrateStomp(
              playerPos.x,
              playerPos.y,
              playerPos.z,
              verticalVel,
              isGrounded,
              (def) => {
                bunnyAudio.playCrateSmash();
                bunny.triggerLandSquash(0.24);
                verticalVel = 7.4;
                emitToast({
                  kind: 'carrot',
                  title: `${def.kind === 'barrel' ? 'Barrel' : 'Crate'} Smashed!`,
                  subtitle: `${def.carrots} fresh carrots popped out!`,
                });
              },
            );
          }

          if (!currentInterior && verticalVel <= 4.5) {
            for (let idx = 0; idx < WORLD_LAYOUT.mushrooms.length; idx++) {
              const m = WORLD_LAYOUT.mushrooms[idx];
              const distM = Math.hypot(playerPos.x - m.x, playerPos.z - m.z);
              const capRadius = 1.2 * m.scale;
              const capTop = getTerrainHeight(m.x, m.z) + 1.15 * m.scale;
              if (
                distM < capRadius &&
                playerPos.y <= capTop + 0.65 &&
                playerPos.y >= capTop - 1.35 * m.scale
              ) {
                playerPos.y = capTop + 0.1;
                verticalVel = 18.2;
                isGrounded = false;
                worldEnv.triggerMushroomBounce(idx);
                bunnyAudio.playMushroomBounce();
                collectibles.spawnEffectBurst(m.x, capTop, m.z, 'mushroom', 14);
                if (!saveState.bouncedMushrooms.includes(m.id)) {
                  saveState.bouncedMushrooms.push(m.id);
                  awardScore(25);
                  awardXp(15);
                  emitToast({
                    kind: 'xp',
                    title: 'Toadstool Trampoline!',
                    subtitle: 'Sproing! +15 XP · +25 pts',
                  });
                }
                break;
              }
            }
          }

          if (playerPos.y <= groundY) {
            const impactVel = verticalVel;
            playerPos.y = groundY;
            if (impactVel < -3.5) {
              const surf = getSurfaceAt(playerPos.x, playerPos.y, playerPos.z);
              const isBigJumpLand = impactVel < -10.5;
              bunnyAudio.playLand(surf, isBigJumpLand);
              bunny.triggerLandSquash(isBigJumpLand ? 0.36 : 0.14);
              if (!currentInterior) {
                reactiveWorld.triggerPebbleSkitter(
                  playerPos.x,
                  playerPos.z,
                  isBigJumpLand ? 1.45 : 0.65,
                );
                if (surf === 'water') {
                  reactiveWorld.spawnWaterRipple(
                    playerPos.x,
                    RIVER_WATER_Y + 0.04,
                    playerPos.z,
                    isBigJumpLand ? 1.55 : 1.0,
                  );
                } else if (isBigJumpLand) {
                  reactiveWorld.spawnDustPuff(playerPos.x, groundY, playerPos.z, 1.35);
                }
              }
            }
            verticalVel = 0;
            isGrounded = true;
          }
        } else {
          playerPos.y = THREE.MathUtils.damp(playerPos.y, groundY, isSwimming ? 10 : 22, dt);
        }
      }

      // Active Hop Dash Ring Trial loop
      if (activeTrialRuntime && !currentInterior) {
        activeTrialRuntime.timeLeft = Math.max(0, activeTrialRuntime.timeLeft - dt);
        activeTrialRuntime.elapsed += dt;
        const { course } = activeTrialRuntime;

        let collectedAnyRing = false;
        for (let i = 0; i < course.rings.length; i++) {
          if ((activeTrialRuntime.collectedMask & (1 << i)) !== 0) continue;
          const r = course.rings[i];
          const ringY = getTerrainHeight(r.x, r.z) + r.yOffset;
          if (
            Math.hypot(playerPos.x - r.x, playerPos.z - r.z) <= 2.75 &&
            Math.abs(playerPos.y + 0.65 - ringY) <= 2.9
          ) {
            activeTrialRuntime.collectedMask |= 1 << i;
            activeTrialRuntime.ringsCollected += 1;
            collectedAnyRing = true;
            bunnyAudio.playCloverCollect();
            collectibles.spawnEffectBurst(r.x, ringY, r.z, 'golden_carrot', 14);
            worldEnv.setActiveTrial(course.id, activeTrialRuntime.collectedMask);
          }
        }
        if (collectedAnyRing) {
          pushHudSnapshot(isSprinting);
        }

        if (activeTrialRuntime.ringsCollected >= course.rings.length) {
          const finishSec = Number(activeTrialRuntime.elapsed.toFixed(1));
          const prevBest = saveState.bestTrialTimes[course.id];
          const isNewBest = prevBest === undefined || finishSec < prevBest;
          if (isNewBest) {
            saveState.bestTrialTimes[course.id] = finishSec;
          }
          const firstClear = prevBest === undefined;
          saveState.trialsCompleted += 1;
          const scorePts = firstClear ? course.scoreReward : 120;
          const xpPts = firstClear ? course.xpReward : 30;
          awardScore(scorePts);
          awardXp(xpPts, true);
          bunny.triggerActionAnim('wish');
          bunnyAudio.playQuestComplete();
          activeTrialRuntime = null;
          worldEnv.setActiveTrial(null, 0);
          emitToast({
            kind: 'trial',
            title: `${course.name} Cleared in ${finishSec}s!`,
            subtitle: `${isNewBest ? 'New Record! · ' : ''}+${xpPts} XP · +${scorePts} pts`,
          });
          recordCompletedActivity('trial', `auto_trial_${course.id}`);
          persistProgress(true);
        } else if (activeTrialRuntime.timeLeft <= 0) {
          const name = activeTrialRuntime.course.name;
          activeTrialRuntime = null;
          worldEnv.setActiveTrial(null, 0);
          emitToast({
            kind: 'info',
            title: `${name} Time Up!`,
            subtitle: 'Head back to any orange Dash Gate to try again.',
          });
        }
      }

      // Active Bramble River Race & Hazel's Pie Ferry runtime loops
      if (activeRiverRaceRuntime && !currentInterior) {
        activeRiverRaceRuntime.elapsed += dt;
        activeRiverRaceRuntime.ghostTimer += dt;
        if (activeRiverRaceRuntime.ghostTimer >= 0.75 && activeRiverRaceRuntime.recording.length < 75) {
          activeRiverRaceRuntime.ghostTimer = 0;
          activeRiverRaceRuntime.recording.push({
            t: Number(activeRiverRaceRuntime.elapsed.toFixed(2)),
            x: Number(playerPos.x.toFixed(1)),
            z: Number(playerPos.z.toFixed(1)),
            yaw: Number(playerYaw.toFixed(2)),
          });
        }
        const ghostSample = sampleRaceGhostAt(activeRiverRaceRuntime.elapsed);
        riverWorld.setRaceVisuals(true, activeRiverRaceRuntime.nextCheckpointIdx, ghostSample);

        const cp = RIVER_RACE_CHECKPOINTS[activeRiverRaceRuntime.nextCheckpointIdx];
        if (cp && Math.hypot(playerPos.x - cp.x, playerPos.z - cp.z) <= cp.radius + 2.2) {
          activeRiverRaceRuntime.nextCheckpointIdx += 1;
          bunnyAudio.playCloverCollect();
          collectibles.spawnEffectBurst(cp.x, RIVER_WATER_Y + 2.2, cp.z, 'golden_carrot', 14);
          if (activeRiverRaceRuntime.nextCheckpointIdx >= RIVER_RACE_CHECKPOINTS.length) {
            const finishSec = Number(activeRiverRaceRuntime.elapsed.toFixed(2));
            const prevBest = saveState.boating.bestRiverRaceTime;
            const isNewBest = prevBest === null || finishSec < prevBest;
            if (isNewBest) {
              saveState.boating.bestRiverRaceTime = finishSec;
              saveState.boating.bestRiverRaceGhost = [
                ...activeRiverRaceRuntime.recording,
                {
                  t: finishSec,
                  x: Number(playerPos.x.toFixed(1)),
                  z: Number(playerPos.z.toFixed(1)),
                  yaw: Number(playerYaw.toFixed(2)),
                },
              ];
            }
            const medal =
              finishSec <= RIVER_RACE_GOLD_SEC
                ? 'Gold'
                : finishSec <= RIVER_RACE_SILVER_SEC
                  ? 'Silver'
                  : finishSec <= RIVER_RACE_BRONZE_SEC
                    ? 'Bronze'
                    : 'Finished';
            const xpPts = medal === 'Gold' ? 180 : medal === 'Silver' ? 110 : medal === 'Bronze' ? 70 : 35;
            const scorePts = xpPts * 3;
            awardScore(scorePts);
            awardXp(xpPts, true);
            bunnyAudio.playQuestComplete();
            activeRiverRaceRuntime = null;
            riverWorld.setRaceVisuals(false, 0, null);

            if (medal === 'Gold') {
              if (!saveState.unlockedCostumes.includes('hat:captain_hat')) {
                saveState.unlockedCostumes.push('hat:captain_hat');
              }
              completeRiverQuest('river_race_gold');
              emitToast({
                kind: 'level',
                title: `GOLD MEDAL River Race: ${finishSec}s!`,
                subtitle: 'Unlocked River Captain Hat, Golden Regatta Paint & Checkered Flag!',
              });
            } else {
              emitToast({
                kind: 'trial',
                title: `River Race ${medal}! (${finishSec}s)`,
                subtitle: `${isNewBest ? 'New Best Ghost Saved! · ' : ''}+${xpPts} XP · Beat ${RIVER_RACE_GOLD_SEC}s for Gold!`,
              });
            }
            persistProgress(true);
            pushHudSnapshot(false);
          } else {
            pushHudSnapshot(isSprinting);
          }
        }
      }

      if (activePieFerryRuntime && !currentInterior) {
        activePieFerryRuntime.timeLeft = Math.max(0, activePieFerryRuntime.timeLeft - dt);
        const distPicnic = Math.hypot(
          playerPos.x - MEADOW_PICNIC_DOCK.waterX,
          playerPos.z - MEADOW_PICNIC_DOCK.waterZ,
        );
        if (distPicnic <= 12.5) {
          const leftSec = Math.ceil(activePieFerryRuntime.timeLeft);
          activePieFerryRuntime = null;
          riverWorld.setPieFerryBeacon(false);
          saveState.carrots += 35;
          awardScore(320);
          awardXp(110, true);
          bunnyAudio.playOrderDelivered();
          collectibles.spawnEffectBurst(
            MEADOW_PICNIC_DOCK.x,
            RIVER_WATER_Y + 1.8,
            MEADOW_PICNIC_DOCK.z,
            'golden_carrot',
            22,
          );
          completeRiverQuest('river_hazel_pies');
          emitToast({
            kind: 'quest',
            title: `Warm Pies Delivered! (${leftSec}s to spare!)`,
            subtitle: 'Meadow picnic cheers! +35 Carrots · +110 XP · +320 pts',
          });
          persistProgress(true);
          pushHudSnapshot(false);
        } else if (activePieFerryRuntime.timeLeft <= 0) {
          activePieFerryRuntime = null;
          riverWorld.setPieFerryBeacon(false);
          emitToast({
            kind: 'info',
            title: "Hazel's Pies Cooled Down!",
            subtitle: 'Return to Cloverfield Home Dock or Toad’s Tackle Shop to try again!',
          });
          pushHudSnapshot(false);
        }
      }

      if (!currentInterior) {
        if (waterRippleCooldown > 0) waterRippleCooldown = Math.max(0, waterRippleCooldown - dt);
        const inStream =
          getStreamDepth(playerPos.x, playerPos.z) > 0.25 &&
          playerPos.y <= RIVER_WATER_Y + 0.35;
        const inPond =
          getPondOffset(playerPos.x, playerPos.z) < -0.35 &&
          playerPos.y <= getPondWaterY() + 0.18;
        const inWater = !activeBoat && (inStream || inPond || isSwimming);
        if (inWater) {
          const waterSurfaceY = RIVER_WATER_Y + 0.06;
          if (!wasInWater) {
            bunnyAudio.playSplash();
            reactiveWorld.spawnWaterRipple(playerPos.x, waterSurfaceY, playerPos.z, 1.55);
            waterRippleCooldown = 0.16;
          } else if ((horizSpeed > 0.4 || isSwimming) && waterRippleCooldown <= 0) {
            reactiveWorld.spawnWaterRipple(
              playerPos.x,
              waterSurfaceY,
              playerPos.z,
              isSwimming ? (horizSpeed > 1 ? 1.45 : 1.15) : isSprinting ? 1.15 : 0.9,
            );
            if (isSwimming && horizSpeed > 1.2) {
              // Extra trailing swim wake ring behind paddling paws!
              const backX = playerPos.x - Math.sin(playerYaw) * 0.65;
              const backZ = playerPos.z - Math.cos(playerYaw) * 0.65;
              reactiveWorld.spawnWaterRipple(backX, waterSurfaceY, backZ, 1.15);
            }
            waterRippleCooldown = isSwimming
              ? horizSpeed > 1.2
                ? 0.13
                : 0.24
              : isSprinting
                ? 0.18
                : 0.28;
          }
        }
        wasInWater = inWater;
      }

      if (squeakTimer > 0) {
        squeakTimer = Math.max(0, squeakTimer - dt);
      }

      bunny.root.position.copy(playerPos);
      bunny.root.rotation.y = playerYaw;
      bunny.contactShadow.visible = !activeBoat && !activeMount && !isSwimming;
      bunny.contactShadow.position.y = Math.max(0.02, groundY - playerPos.y + 0.02);
      const heightAboveGround = Math.max(0, playerPos.y - groundY);
      bunny.contactShadow.scale.setScalar(Math.max(0.45, 1 - heightAboveGround * 0.18));
      bunny.updateAnimation({
        time: elapsed,
        dt,
        speed: horizSpeed,
        isSprinting: isSprinting || boatBoostActive,
        isGrounded,
        verticalVelocity: verticalVel,
        squeakTimer,
        isSwimming,
        isBoating: Boolean(activeBoat || activeMount),
        boatTilt: boatSeatRoll,
        fishing: fishingRuntime.active
          ? {
              phase: fishingRuntime.phase,
              charge: fishingRuntime.charge,
              castWhip: fishingRuntime.castWhip,
              tension: fishingRuntime.reelTension,
              isReeling: fishingRuntime.actionHeld && fishingRuntime.phase === 'reeling',
              thrashing: fishingRuntime.fishThrashing,
            }
          : null,
      });

      if (!currentInterior) {
        for (const lm of LANDMARKS) {
          if (saveState.discoveredLandmarks.includes(lm.id)) continue;
          if (Math.hypot(playerPos.x - lm.x, playerPos.z - lm.z) <= lm.radius) {
            saveState.discoveredLandmarks.push(lm.id);
            if (saveState.trackedGoalId === lm.id) {
              saveState.trackedGoalId = null;
            }
            const scorePts = lm.xpReward * 2;
            awardScore(scorePts);
            bunnyAudio.playDiscovery();
            awardXp(lm.xpReward);
            emitToast({
              kind: 'discovery',
              title: `Discovered ${lm.name}`,
              subtitle: `+${lm.xpReward} XP · +${scorePts} pts`,
            });
            persistProgress(true);
          }
        }
      }

      collectibles.update(elapsed, dt, playerPos, handleCollectItem, (regrownIds) => {
        if (regrownIds.length > 0) {
          const regrownSet = new Set(regrownIds);
          saveState.collectedIds = saveState.collectedIds.filter((id) => !regrownSet.has(id));
        }
      });
      if (!currentInterior || villageProjects.burrowInteriorGroup.visible) {
        villageProjects.update(elapsed, dt, playerPos);
      }
      if (!currentInterior) {
        themedCars.updateAmbient(elapsed, dt);
        const nearP = burrowGarden.getNearestPatch(playerPos.x, playerPos.z, 1.85);
        burrowGarden.update(elapsed, playerPos, saveState.garden, Date.now(), nearP?.patchId ?? null);
      }
      worldEvents.update(elapsed, dt, playerPos, !!currentInterior);

      if (!currentInterior) {
        // Only update the tiny dynamic keep-out list (~10–16 items) each frame; static list was built once at startup!
        const setDynInteract = (idx: number, x: number, z: number, radius: number) => {
          const existing = sharedInteractKeepOutZones[idx];
          if (existing) {
            existing.x = x;
            existing.z = z;
            existing.radius = radius;
          } else {
            sharedInteractKeepOutZones[idx] = { x, z, radius };
          }
        };
        const setDynBunny = (idx: number, x: number, z: number, radius: number) => {
          const existing = sharedKeepOutZones[idx];
          if (existing) {
            existing.x = x;
            existing.z = z;
            existing.radius = radius;
          } else {
            sharedKeepOutZones[idx] = { x, z, radius };
          }
        };
        let iIdx = 0;
        setDynInteract(iIdx++, tractorState.x, tractorState.z, 3.6);
        horseStates.forEach((h) => {
          setDynInteract(iIdx++, h.x, h.z, 2.8);
        });
        for (let i = 0; i < THEMED_CAR_DEFS.length; i++) {
          const liveCar = themedCars.cars.get(THEMED_CAR_DEFS[i].id);
          if (liveCar) {
            setDynInteract(iIdx++, liveCar.x, liveCar.z, 3.4);
          }
        }
        const wagonPos = worldEvents.getMerchantWagonPos();
        if (wagonPos) {
          setDynInteract(iIdx++, wagonPos.x, wagonPos.z, 4.4);
        }
        sharedInteractKeepOutZones.length = iIdx;

        // Baby bunnies avoid all dynamic interactables PLUS the 6 NPCs (static list is cached per baby)
        let bIdx = 0;
        for (let i = 0; i < sharedInteractKeepOutZones.length; i++) {
          const iz = sharedInteractKeepOutZones[i];
          setDynBunny(bIdx++, iz.x, iz.z, iz.radius);
        }
        for (let i = 0; i < NPCS.length; i++) {
          const nPos = npcs.getNpcPosition(NPCS[i].id);
          if (nPos) {
            setDynBunny(bIdx++, nPos.x, nPos.z, 2.8);
          }
        }
        sharedKeepOutZones.length = bIdx;
        babyBunnies.update(
          elapsed,
          dt,
          playerPos,
          playerYaw,
          false,
          staticInteractKeepOutZones,
          sharedKeepOutZones,
        );
        npcs.update(
          elapsed,
          dt,
          playerPos,
          staticInteractKeepOutZones,
          sharedInteractKeepOutZones,
        );
        costumeBubbles.checkTouchPop(
          playerPos.x,
          playerPos.y,
          playerPos.z,
          handlePopCostumeBubble,
        );
        costumeBubbles.update(elapsed, dt, playerPos.x, playerPos.z);
        reactiveWorld.update(elapsed, dt, playerPos, () => {
          saveState.carrots += 1;
          awardScore(10);
          awardXp(4);
          bunnyAudio.playCarrotCollect();
        });
        if (activeChatNpcId) {
          const chatPos = activeChatNpcId.startsWith('baby_')
            ? babyBunnies.getBabyPosition(activeChatNpcId.slice(5))
            : npcs.getNpcPosition(activeChatNpcId);
          if (!chatPos || Math.hypot(playerPos.x - chatPos.x, playerPos.z - chatPos.z) > 6.2) {
            activeChatNpcId = null;
            callbacks.onNpcChat?.(null);
          }
        }
      }
      if (!currentInterior) {
        riverWorld.update(
          elapsed,
          dt,
          playerPos,
          Boolean(activeBoat),
          (ev) => {
            if (ev.kind === 'carrot') {
              saveState.carrots += 2;
              awardScore(18);
              awardXp(8);
              bunnyAudio.playCarrotCollect();
              collectibles.spawnEffectBurst(ev.x, ev.y, ev.z, 'carrot', 10);
              emitToast({ kind: 'carrot', title: 'Bubble Carrot! +2', subtitle: '+8 XP · +18 pts' });
            } else {
              saveState.berries += 1;
              awardScore(24);
              awardXp(12);
              bunnyAudio.playBerryCollect();
              collectibles.spawnEffectBurst(ev.x, ev.y, ev.z, 'berry', 10);
              emitToast({ kind: 'berry', title: 'Bubble Berry! +1', subtitle: '+12 XP · +24 pts' });
            }
          },
          (trailId, _ringIdx, trailComplete) => {
            bunnyAudio.playCloverCollect();
            collectibles.spawnEffectBurst(playerPos.x, playerPos.y + 1.0, playerPos.z, 'golden_carrot', 14);
            if (trailComplete) {
              const trailDef = RIVER_RING_TRAILS.find((t) => t.id === trailId);
              if (!saveState.boating.completedRingTrails.includes(trailId)) {
                saveState.boating.completedRingTrails.push(trailId);
                if (trailDef) {
                  saveState.carrots += trailDef.carrotReward;
                  awardScore(trailDef.scoreReward);
                  awardXp(trailDef.xpReward, true);
                  bunnyAudio.playQuestComplete();
                  emitToast({
                    kind: 'golden',
                    title: `${trailDef.name} Cleared!`,
                    subtitle: `+${trailDef.carrotReward} Carrots · +${trailDef.xpReward} XP · +${trailDef.scoreReward} pts`,
                  });
                }
                if (saveState.boating.completedRingTrails.length >= RIVER_RING_TRAILS.length) {
                  completeRiverQuest('river_all_rings');
                }
                persistProgress(true);
              }
            }
          },
          (fx, fy, fz) => {
            reactiveWorld.spawnWaterRipple(fx, fy, fz, 0.75);
          },
        );
      }

      // Fishing World Visuals & Live Cast / Bite / Tension Loop
      if (!currentInterior) {
        fishingVisuals.update(elapsed, dt, playerPos, saveState.fishing.hasRod);
        if (fishingRuntime.active) {
          const rod = FISHING_RODS[saveState.fishing.equippedRod] ?? FISHING_RODS.twig_rod;
          const bait = FISHING_BAITS[getActiveBaitForFishing()] ?? FISHING_BAITS.none;
          fishingRuntime.castWhip = Math.max(0, fishingRuntime.castWhip - dt * 3.8);
          fishingRuntime.submerge = Math.max(0, fishingRuntime.submerge - dt * 1.4);

          fishingVisuals.setRodVisible(fishingRuntime.phase !== 'caught');
          fishingVisuals.setRodPose(
            playerPos,
            playerYaw,
            fishingRuntime.phase === 'charging' ? fishingRuntime.charge : 0,
            fishingRuntime.castWhip,
            fishingRuntime.phase === 'reeling' ? fishingRuntime.reelTension : 0,
            elapsed,
            fishingRuntime.phase === 'reeling' && fishingRuntime.actionHeld,
            fishingRuntime.phase === 'waiting' || fishingRuntime.phase === 'bite'
              ? fishingRuntime.submerge
              : 0,
          );
          fishingVisuals.getRodTipWorld(_rodTipPos);

          if (fishingRuntime.phase === 'caught') {
            fishingVisuals.setAimPreview(false, _rodTipPos, 0, 0, false, false, elapsed);
            fishingVisuals.updateCaughtShowcase(playerPos, playerYaw, elapsed, dt);
          } else if (fishingRuntime.phase === 'ready' || fishingRuntime.phase === 'charging') {
            if (fishingRuntime.phase === 'charging') {
              fishingRuntime.phaseTimer += dt;
              if (fishingRuntime.charge < 1) {
                fishingRuntime.charge = Math.min(1, fishingRuntime.charge + dt * 0.96);
              } else {
                fishingRuntime.charge = 0.96 + Math.sin(fishingRuntime.phaseTimer * 7) * 0.04;
              }
            }
            const previewRatio =
              fishingRuntime.phase === 'charging' ? fishingRuntime.charge : 0.44;
            const previewDist = 4.2 + (rod.castMaxRange - 4.2) * previewRatio;
            const tx = playerPos.x + Math.sin(playerYaw) * previewDist;
            const tz = playerPos.z + Math.cos(playerYaw) * previewDist;
            const wbAtAim = getWaterBodyAt(tx, tz);
            const hsAtAim = wbAtAim ? fishingVisuals.findHotspotAt(tx, tz, 0.85) : null;
            fishingRuntime.aimDistance = Number(previewDist.toFixed(1));
            fishingRuntime.aimInWater = Boolean(wbAtAim);
            fishingRuntime.aimInHotspot = Boolean(hsAtAim);
            if (wbAtAim) {
              fishingRuntime.waterBody = wbAtAim;
            }
            fishingVisuals.setAimPreview(
              true,
              _rodTipPos,
              tx,
              tz,
              Boolean(wbAtAim),
              Boolean(hsAtAim),
              elapsed,
            );
            fishingVisuals.setBobberState({
              visible: false,
              x: tx,
              y: RIVER_WATER_Y,
              z: tz,
              lineStart: _rodTipPos,
              submerge: 0,
              tension: 0,
              showBiteAlert: false,
              showFishShadow: false,
              fishShadowAngle: 0,
              fishThrashing: false,
              time: elapsed,
            });
          } else {
            fishingVisuals.setAimPreview(false, _rodTipPos, 0, 0, false, false, elapsed);

            if (fishingRuntime.phase === 'casting') {
              fishingRuntime.phaseTimer += dt;
              const u = Math.min(1, fishingRuntime.phaseTimer / fishingRuntime.castDuration);
              const castDist = Math.hypot(
                fishingRuntime.castTargetX - fishingRuntime.castStartX,
                fishingRuntime.castTargetZ - fishingRuntime.castStartZ,
              );
              const peakH = Math.max(2.1, Math.min(6.0, castDist * 0.32));
              fishingRuntime.bobberX =
                fishingRuntime.castStartX +
                (fishingRuntime.castTargetX - fishingRuntime.castStartX) * u;
              fishingRuntime.bobberZ =
                fishingRuntime.castStartZ +
                (fishingRuntime.castTargetZ - fishingRuntime.castStartZ) * u;
              fishingRuntime.bobberY =
                fishingRuntime.castStartY +
                (RIVER_WATER_Y + 0.06 - fishingRuntime.castStartY) * u +
                Math.sin(u * Math.PI) * peakH;

              fishingVisuals.setBobberState({
                visible: true,
                x: fishingRuntime.bobberX,
                y: fishingRuntime.bobberY,
                z: fishingRuntime.bobberZ,
                lineStart: _rodTipPos,
                submerge: 0,
                tension: 0,
                showBiteAlert: false,
                showFishShadow: false,
                fishShadowAngle: 0,
                fishThrashing: false,
                time: elapsed,
              });

              if (u >= 1) {
                const fwdX = Math.sin(playerYaw);
                const fwdZ = Math.cos(playerYaw);
                const landWb =
                  getWaterBodyAt(fishingRuntime.castTargetX, fishingRuntime.castTargetZ) ??
                  getWaterBodyAt(
                    fishingRuntime.castTargetX + fwdX * 0.85,
                    fishingRuntime.castTargetZ + fwdZ * 0.85,
                  ) ??
                  getWaterBodyAt(
                    fishingRuntime.castTargetX - fwdX * 0.85,
                    fishingRuntime.castTargetZ - fwdZ * 0.85,
                  );

                if (!landWb) {
                  bunnyAudio.playFootstep('grass');
                  resetFishingToReady('Aim toward open water');
                  pushHudSnapshot(false);
                } else {
                  fishingRuntime.waterBody = landWb;
                  const hs = fishingVisuals.findHotspotAt(
                    fishingRuntime.castTargetX,
                    fishingRuntime.castTargetZ,
                    0.95,
                  );
                  fishingRuntime.inHotspot = Boolean(hs);
                  fishingRuntime.hotspotId = hs?.id ?? null;
                  fishingRuntime.bobberX = fishingRuntime.castTargetX;
                  fishingRuntime.bobberY = RIVER_WATER_Y + 0.05;
                  fishingRuntime.bobberZ = fishingRuntime.castTargetZ;
                  fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, Boolean(hs));
                  bunnyAudio.playFishSplash(Boolean(hs));
                  fishingRuntime.phase = 'waiting';
                  fishingRuntime.phaseTimer = 0;
                  // Snappy, lively pacing — 1 or 2 crisp nibbles, no boring long waits!
                  fishingRuntime.nibblesLeft = Math.random() < 0.55 ? 1 : 2;
                  const speedUp = bait.biteSpeedMult * (hs ? 1.22 : 1.0);
                  fishingRuntime.nextNibbleIn = (0.85 + Math.random() * 0.7) / speedUp;
                  fishingRuntime.statusMessage = hs ? 'Hotspot! Watch the bobber…' : 'Watch the bobber…';
                  pushHudSnapshot(false);
                }
              }
            } else if (fishingRuntime.phase === 'waiting') {
              fishingRuntime.phaseTimer += dt;
              fishingRuntime.nextNibbleIn -= dt;
              fishingRuntime.fishShadowAngle += dt * 1.85;
              if (fishingRuntime.nextNibbleIn <= 0) {
                if (fishingRuntime.nibblesLeft > 0) {
                  fishingRuntime.nibblesLeft -= 1;
                  fishingRuntime.nibblePulse += 1;
                  fishingRuntime.submerge = 0.58;
                  const speedUp = bait.biteSpeedMult * (fishingRuntime.inHotspot ? 1.18 : 1.0);
                  fishingRuntime.nextNibbleIn = (0.65 + Math.random() * 0.45) / speedUp;
                  fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, false);
                  bunnyAudio.playFishNibble();
                  fishingRuntime.statusMessage = 'Nibble…';
                  pushHudSnapshot(false);
                } else {
                  // Unmistakable REAL BITE in the water!
                  fishingRuntime.phase = 'bite';
                  fishingRuntime.phaseTimer = 0;
                  fishingRuntime.biteWindow = isTouchPlayer ? 2.25 : 1.75;
                  fishingRuntime.submerge = 1.0;
                  fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, true);
                  bunnyAudio.playFishBite();
                  fishingRuntime.statusMessage = 'Bite! Hook now!';
                  pushHudSnapshot(false);
                }
              }
              fishingVisuals.setBobberState({
                visible: true,
                x: fishingRuntime.bobberX,
                y: RIVER_WATER_Y + 0.05 + Math.sin(elapsed * 3.4) * 0.03,
                z: fishingRuntime.bobberZ,
                lineStart: _rodTipPos,
                submerge: fishingRuntime.submerge,
                tension: 0.06,
                showBiteAlert: false,
                showFishShadow: fishingRuntime.nibblesLeft === 0 || fishingRuntime.submerge > 0.08,
                fishShadowAngle: fishingRuntime.fishShadowAngle,
                fishThrashing: false,
                time: elapsed,
              });
            } else if (fishingRuntime.phase === 'bite') {
              fishingRuntime.phaseTimer += dt;
              fishingRuntime.fishShadowAngle += dt * 5.2;
              fishingVisuals.setBobberState({
                visible: true,
                x: fishingRuntime.bobberX + Math.sin(elapsed * 28) * 0.1,
                y: RIVER_WATER_Y + 0.01,
                z: fishingRuntime.bobberZ + Math.cos(elapsed * 26) * 0.1,
                lineStart: _rodTipPos,
                submerge: 0.96,
                tension: 0.35,
                showBiteAlert: true,
                showFishShadow: true,
                fishShadowAngle: fishingRuntime.fishShadowAngle,
                fishThrashing: true,
                time: elapsed,
              });
              if (fishingRuntime.phaseTimer >= fishingRuntime.biteWindow) {
                bunnyAudio.playFishEscape();
                resetFishingToReady('Got away — cast again');
                pushHudSnapshot(false);
              }
            } else if (fishingRuntime.phase === 'reeling') {
              fishingRuntime.phaseTimer += dt;
              fishingRuntime.thrashTimer -= dt;
              const style = fishingRuntime.fishFightStyle;
              const halfZone = fishingRuntime.greenZoneWidth * 0.5;
              if (fishingRuntime.thrashTimer <= 0) {
                fishingRuntime.fishThrashing = !fishingRuntime.fishThrashing;
                if (fishingRuntime.fishThrashing) {
                  fishingRuntime.thrashTimer =
                    style === 'gentle'
                      ? 0.65 + Math.random() * 0.35
                      : style === 'darter'
                        ? 0.8 + Math.random() * 0.45
                        : 1.05 + Math.random() * 0.5;
                  // Lively sweet-spot drift so players actively balance the fluid gauge
                  const minC = Math.max(0.3, halfZone + 0.14);
                  const maxC = Math.min(0.7, 0.82 - halfZone);
                  const spread = style === 'gentle' ? 0.55 : 1.0;
                  const targetBand = 0.5 + (Math.random() - 0.5) * (maxC - minC) * spread;
                  fishingRuntime.greenZoneTargetCenter = Math.max(minC, Math.min(maxC, targetBand));
                  fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, style === 'heavy');
                } else {
                  fishingRuntime.thrashTimer =
                    style === 'gentle'
                      ? 1.35 + Math.random() * 0.45
                      : style === 'darter'
                        ? 0.95 + Math.random() * 0.45
                        : 1.15 + Math.random() * 0.45;
                  if (style !== 'gentle') {
                    const minC = Math.max(0.32, halfZone + 0.15);
                    const maxC = Math.min(0.68, 0.8 - halfZone);
                    fishingRuntime.greenZoneTargetCenter =
                      minC + Math.random() * Math.max(0.06, maxC - minC);
                  }
                }
              }

              // Smoothly glide the green sweet spot toward its target center with a subtle organic sway
              const curCenter = (fishingRuntime.greenZoneMin + fishingRuntime.greenZoneMax) * 0.5;
              const swayTarget =
                fishingRuntime.greenZoneTargetCenter +
                Math.sin(elapsed * (style === 'darter' ? 2.1 : 1.35)) * (style === 'gentle' ? 0.02 : 0.045);
              const nextCenter = curCenter + (swayTarget - curCenter) * Math.min(1, dt * 2.2);
              fishingRuntime.greenZoneMin = Math.max(0.16, nextCenter - halfZone);
              fishingRuntime.greenZoneMax = Math.min(0.82, nextCenter + halfZone);

              // Spawn lively surface wake ripples while the fish is surging
              if (fishingRuntime.fishThrashing) {
                fishingRuntime.thrashWakeCooldown -= dt;
                if (fishingRuntime.thrashWakeCooldown <= 0) {
                  fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, false);
                  fishingRuntime.thrashWakeCooldown = style === 'darter' ? 0.34 : 0.45;
                }
              }

              const fight = fishingRuntime.hookedFightStrength;
              const rodEaseFactor = 0.86 + rod.tensionEase * 0.14;
              // Fluid momentum-driven tension physics: holding accelerates upward smoothly, releasing lets water drag glide it back,
              // while organic fish waves and surges add lively tugs so feathering the reel feels tactile and game-like!
              const wavePull =
                (Math.sin(elapsed * (style === 'darter' ? 5.2 : style === 'heavy' ? 2.9 : 3.6)) * 0.24 +
                  Math.cos(elapsed * 1.9) * 0.14) *
                (0.55 + fight * 0.55);
              const surgeAccel = fishingRuntime.fishThrashing
                ? (style === 'heavy' ? 0.72 : style === 'darter' ? 0.58 : 0.3) * (0.72 + fight * 0.48)
                : 0;
              const holdAccel = fishingRuntime.actionHeld
                ? (1.72 + surgeAccel) / Math.max(0.95, rod.tensionEase * 0.94)
                : -(1.56 * rodEaseFactor) + surgeAccel * 0.45;
              const totalAccel = holdAccel + wavePull;
              fishingRuntime.reelTensionVel += totalAccel * dt;
              // Smooth viscous damping keeps motion silky & controllable (never rigid or twitchy)
              fishingRuntime.reelTensionVel *= Math.exp(-3.6 * dt);
              fishingRuntime.reelTensionVel = Math.max(-1.05, Math.min(1.05, fishingRuntime.reelTensionVel));
              fishingRuntime.reelTension += fishingRuntime.reelTensionVel * dt;
              if (fishingRuntime.reelTension < 0) {
                fishingRuntime.reelTension = 0;
                fishingRuntime.reelTensionVel = Math.max(0, -fishingRuntime.reelTensionVel * 0.22);
              } else if (fishingRuntime.reelTension > 1) {
                fishingRuntime.reelTension = 1;
                fishingRuntime.reelTensionVel = Math.min(0, -fishingRuntime.reelTensionVel * 0.22);
              }

              // Check if pointer is inside the green sweet spot!
              const inGreen =
                fishingRuntime.reelTension >= fishingRuntime.greenZoneMin &&
                fishingRuntime.reelTension <= fishingRuntime.greenZoneMax;
              fishingRuntime.inGreenZone = inGreen;

              if (inGreen) {
                // Longer, richer mini-game fight (~5–12s depending on fish fight style & rod)
                const greenReelRate =
                  (style === 'gentle' ? 0.175 : style === 'heavy' ? 0.105 : 0.132) *
                  (0.92 + rod.tensionEase * 0.1);
                fishingRuntime.reelProgress = Math.min(
                  1,
                  fishingRuntime.reelProgress + greenReelRate * dt,
                );
                fishingRuntime.reelTickCooldown -= dt;
                if (fishingRuntime.reelTickCooldown <= 0) {
                  bunnyAudio.playFishReelTick(fishingRuntime.reelTension);
                  fishingRuntime.reelTickCooldown = 0.135;
                }
                fishingRuntime.statusMessage = fishingRuntime.fishThrashing
                  ? 'Fish surging — hold steady!'
                  : 'In the green — reeling in!';
              } else if (fishingRuntime.reelTension >= 0.84) {
                fishingRuntime.statusMessage = 'Release — too tight!';
              } else if (fishingRuntime.reelTension < fishingRuntime.greenZoneMin) {
                if (fishingRuntime.reelTension < 0.12) {
                  fishingRuntime.reelProgress = Math.max(0.02, fishingRuntime.reelProgress - dt * 0.025);
                } else {
                  fishingRuntime.reelProgress = Math.min(1, fishingRuntime.reelProgress + dt * 0.018);
                }
                fishingRuntime.statusMessage = 'Hold to climb into green';
              } else {
                // Narrow buffer between green max and red danger zone
                fishingRuntime.reelProgress = Math.min(1, fishingRuntime.reelProgress + dt * 0.024);
                fishingRuntime.statusMessage = 'Ease off back to green';
              }

              if (fishingRuntime.reelTension >= 0.94) {
                fishingRuntime.overTensionTimer += dt;
                if (fishingRuntime.overTensionTimer >= 1.55) {
                  bunnyAudio.playFishEscape();
                  resetFishingToReady('Line snapped — stay in the green');
                  pushHudSnapshot(false);
                }
              } else {
                fishingRuntime.overTensionTimer = Math.max(0, fishingRuntime.overTensionTimer - dt * 2.0);
              }

              // Species-distinct lateral darting & pulling motion in the water!
              const shoreStopX = playerPos.x + Math.sin(playerYaw) * 2.2;
              const shoreStopZ = playerPos.z + Math.cos(playerYaw) * 2.2;
              const pullT = fishingRuntime.reelProgress;
              const dartAmp =
                style === 'darter'
                  ? fishingRuntime.fishThrashing
                    ? 0.82
                    : 0.25
                  : style === 'heavy'
                    ? fishingRuntime.fishThrashing
                      ? 0.52
                      : 0.18
                    : 0.22;
              const dartFreq = style === 'darter' ? 14 : style === 'heavy' ? 6.5 : 9;
              const wiggle = Math.sin(elapsed * dartFreq) * dartAmp;
              const perpX = Math.cos(playerYaw);
              const perpZ = -Math.sin(playerYaw);
              fishingRuntime.bobberX =
                fishingRuntime.castTargetX + (shoreStopX - fishingRuntime.castTargetX) * pullT + perpX * wiggle;
              fishingRuntime.bobberZ =
                fishingRuntime.castTargetZ + (shoreStopZ - fishingRuntime.castTargetZ) * pullT + perpZ * wiggle;
              fishingRuntime.fishShadowAngle += dt * (fishingRuntime.fishThrashing ? 8.2 : 3.4);

              fishingVisuals.setBobberState({
                visible: true,
                x: fishingRuntime.bobberX,
                y: RIVER_WATER_Y + 0.02,
                z: fishingRuntime.bobberZ,
                lineStart: _rodTipPos,
                submerge: fishingRuntime.fishThrashing ? 0.78 : 0.36,
                tension: fishingRuntime.reelTension,
                showBiteAlert: false,
                showFishShadow: true,
                fishShadowAngle: fishingRuntime.fishShadowAngle,
                fishThrashing: fishingRuntime.fishThrashing,
                time: elapsed,
              });

              if (fishingRuntime.reelProgress >= 1 && fishingRuntime.hookedPreviewCatch) {
                const caught = fishingRuntime.hookedPreviewCatch;
                const usedBait = getActiveBaitForFishing();
                if (usedBait !== 'none') {
                  const left = Math.max(0, (saveState.fishing.baitCounts[usedBait] ?? 0) - 1);
                  saveState.fishing.baitCounts[usedBait] = left;
                  if (left <= 0) {
                    saveState.fishing.selectedBait = 'none';
                  }
                }
                if (fishingRuntime.inHotspot && fishingRuntime.hotspotId) {
                  fishingVisuals.relocateHotspot(fishingRuntime.hotspotId);
                }
                fishingRuntime.pendingCatch = caught;
                fishingRuntime.phase = 'caught';
                fishingRuntime.actionHeld = false;
                fishingRuntime.canvasFishingHeld = false;
                fishingRuntime.statusMessage = `Caught ${caught.name}!`;
                fishingVisuals.triggerSplash(fishingRuntime.bobberX, fishingRuntime.bobberZ, true);
                fishingVisuals.startCaughtShowcase({
                  speciesId: caught.speciesId,
                  startX: fishingRuntime.bobberX,
                  startZ: fishingRuntime.bobberZ,
                });
                collectibles.spawnEffectBurst(
                  playerPos.x + Math.sin(playerYaw) * 1.25,
                  playerPos.y + 1.25,
                  playerPos.z + Math.cos(playerYaw) * 1.25,
                  caught.rarity === 'legendary' || caught.rarity === 'epic' ? 'golden_carrot' : 'clover',
                  14,
                );
                bunnyAudio.playFishCatch(caught.rarity, caught.speciesId === 'squeaky_duck');
                fishingVisuals.setBobberState({
                  visible: false,
                  x: 0,
                  y: RIVER_WATER_Y,
                  z: 0,
                  lineStart: _rodTipPos,
                  submerge: 0,
                  tension: 0,
                  showBiteAlert: false,
                  showFishShadow: false,
                  fishShadowAngle: 0,
                  fishThrashing: false,
                  time: elapsed,
                });
                pushHudSnapshot(false);
              }
            }
          }
        } else {
          fishingVisuals.clearCaughtShowcase();
          fishingVisuals.setRodVisible(false);
          fishingVisuals.setAimPreview(false, _rodTipPos, 0, 0, false, false, elapsed);
        }
      }

      if (!currentInterior) {
        materials.setTime(elapsed);
      }
      if (!currentInterior && farmMiniGames.isActive()) {
        farmMiniGames.update(
          elapsed,
          dt,
          playerPos,
          (kind, count, total) => {
            bunnyAudio.playCloverCollect();
            collectibles.spawnEffectBurst(playerPos.x, playerPos.y + 0.9, playerPos.z, 'golden_carrot', 10);
            emitToast({
              kind: 'carrot',
              title:
                kind === 'egg_scramble'
                  ? `Golden Egg ${count}/${total}!`
                  : `Lamb Herded ${count}/${total}!`,
              subtitle:
                kind === 'egg_scramble'
                  ? 'Keep dashing for the remaining eggs!'
                  : 'Baa-rilliant! Guide the remaining lambs to the pen!',
            });
            pushHudSnapshot(isSprinting);
          },
          (result) => {
            if (result.won) {
              const bestKey = `farm_${result.kind}`;
              const finishSec = Number(result.elapsedSec.toFixed(1));
              const prevBest = saveState.bestTrialTimes[bestKey];
              const isNewBest = prevBest === undefined || finishSec < prevBest;
              if (isNewBest) {
                saveState.bestTrialTimes[bestKey] = finishSec;
              }
              const xpPts = result.kind === 'sheep_roundup' ? 85 : 70;
              const scorePts = result.kind === 'sheep_roundup' ? 240 : 200;
              saveState.carrots += 8;
              saveState.goldenCarrots += 1;
              awardScore(scorePts);
              awardXp(xpPts, true);
              bunny.triggerActionAnim('wish');
              bunnyAudio.playQuestComplete();
              emitToast({
                kind: 'trial',
                title: `${result.kind === 'egg_scramble' ? 'Egg Scramble' : 'Sheep Roundup'} Won in ${finishSec}s!`,
                subtitle: `${isNewBest ? 'New Record! · ' : ''}+1 Golden Carrot · +8 Carrots · +${xpPts} XP`,
              });
              recordCompletedActivity(
                'farm',
                result.kind === 'egg_scramble' ? 'auto_farm_egg' : 'auto_farm_sheep',
              );
              persistProgress(true);
            } else {
              emitToast({
                kind: 'info',
                title: `${result.kind === 'egg_scramble' ? 'Egg Scramble' : 'Sheep Roundup'} Time Up (${result.progress}/${result.total})`,
                subtitle: 'Walk back to the farm sign anytime to play again!',
              });
            }
            pushHudSnapshot(false);
          },
          (lambPos, followingCount, remainingUntagged) => {
            bunnyAudio.playCozyChime();
            collectibles.spawnEffectBurst(lambPos.x, lambPos.y, lambPos.z, 'clover', 10);
            emitToast({
              kind: 'info',
              title:
                remainingUntagged === 0
                  ? 'All lambs are following you!'
                  : `Baa! Lamb joined your flock (${followingCount})!`,
              subtitle:
                remainingUntagged === 0
                  ? 'Lead them to the glowing green Barn Pen!'
                  : 'Grab more golden-halo lambs or lead them to the green Barn Pen!',
            });
            pushHudSnapshot(isSprinting);
          },
        );
      }
      if (!currentInterior) {
        worldEnv.update(elapsed, dt, horizSpeed, (bx, by, bz) => {
          reactiveWorld.spawnLeafBurst(bx, by, bz, 6);
        });
      }
      if (!currentInterior) {
        const activeHorse =
          activeMount?.kind === 'horse' ? horseStates.get(activeMount.horseId) : undefined;
        coursesAndCorn.update(
          elapsed,
          dt,
          {
            active: Boolean(activeHorse),
            x: activeHorse?.x ?? 0,
            y: activeHorse?.y ?? 0,
            z: activeHorse?.z ?? 0,
            grounded: activeHorse?.grounded ?? true,
            speed: activeHorse?.speed ?? 0,
          },
          {
            active: activeMount?.kind === 'tractor',
            x: tractorState.x,
            z: tractorState.z,
            speed: tractorState.speed,
          },
          {
            onHorseJump: (ev) => {
              if (ev.clean) {
                bunnyAudio.playCozyChime();
                collectibles.spawnEffectBurst(
                  playerPos.x,
                  playerPos.y + 0.5,
                  playerPos.z,
                  'golden_carrot',
                  ev.grade === 'PERFECT' ? 16 : 10,
                );
                emitToast({
                  kind: 'trial',
                  title: `${ev.grade}! +${ev.points} pts · ${ev.jumpName}`,
                  subtitle: `${ev.centeredPct}% center · Judges: ${ev.judgeScores.join(' · ')} · Total ${ev.runningScore}`,
                });
              } else {
                bunnyAudio.playSqueak();
                emitToast({
                  kind: 'info',
                  title: `Rail Rub +${ev.points} pts (+4 faults) · ${ev.jumpName}`,
                  subtitle: `Judges: ${ev.judgeScores.join(' · ')} · Jump earlier with Space!`,
                });
              }
              pushHudSnapshot(isSprinting);
            },
            onHorseCourseFinish: (res) => {
              saveState.carrots += res.carrotReward;
              saveState.goldenCarrots += res.goldenCarrotReward;
              awardScore(res.totalScore);
              awardXp(res.xpReward, true);
              bunnyAudio.playQuestComplete();
              collectibles.spawnEffectBurst(playerPos.x, playerPos.y + 1.0, playerPos.z, 'golden_carrot', 20);
              grantRandomDecorFind('Horse Jumping Course', 0.5, 'minigames');
              callbacks.onHorseScorecard?.(res);
              persistProgress(true);
              pushHudSnapshot(false);
            },
            onTractorGate: (cleared, total) => {
              bunnyAudio.playCloverCollect();
              collectibles.spawnEffectBurst(tractorState.x, playerPos.y + 0.8, tractorState.z, 'golden_carrot', 8);
              emitToast({
                kind: 'trial',
                title: `Gate ${cleared}/${total} Cleared!`,
                subtitle: 'Keep harvesting & weaving through the cornfield!',
              });
              pushHudSnapshot(isSprinting);
            },
            onTractorCourseFinish: (res) => {
              if (res.won) {
                saveState.carrots += res.carrotReward;
                saveState.goldenCarrots += res.goldenCarrotReward;
                awardScore(260 + res.cornHarvested * 6);
                awardXp(res.xpReward, true);
                bunnyAudio.playQuestComplete();
                emitToast({
                  kind: 'trial',
                  title: `Tractor Course Won in ${res.elapsedSec}s!`,
                  subtitle: `${res.isNewBest ? 'New Record! · ' : ''}Harvested ${res.cornHarvested} corn · +${res.carrotReward} Carrots · +${res.xpReward} XP`,
                });
                grantRandomDecorFind('Tractor Course', 0.5, 'minigames');
                persistProgress(true);
              } else {
                emitToast({
                  kind: 'info',
                  title: `Tractor Course Time Up (${res.gatesCleared}/${res.totalGates})`,
                  subtitle: `Harvested ${res.cornHarvested} corn! Head to the Cornfield sign to retry.`,
                });
              }
              pushHudSnapshot(false);
            },
          },
        );
      }
      if (currentInterior) {
        interiors.update(elapsed, saveState.completedQuests);
        if (isGrandLodgeInteriorId(currentInterior.id)) {
          grandLodge.updateInterior(elapsed, dt, currentInterior.id, saveState.lodge);
          lodgeHunt.update(elapsed, dt, currentInterior.id, playerPos, saveState.lodge, lodgeHuntCallbacks);
          lodgeRoomsExtra.update(elapsed, dt, currentInterior.id, playerPos, saveState.lodge, lodgeRoomsExtraCallbacks);
        } else if (currentInterior.id === BURROW_MANSION_ID) {
          burrowMansion.update(elapsed, dt, saveState.completedQuests);
          freeDecor.update(dt);
        }
      } else {
        seasonalDecor.update(elapsed);
        grandLodge.updateOutdoor(camera.position, playerPos, renderer, scene, camera);
      }

      const targetFov = activeBoat
        ? boatBoostActive
          ? 69
          : 58 + Math.min(6, horizSpeed * 0.25)
        : activeMount?.kind === 'car'
          ? isSprinting
            ? 65
            : 55 + Math.min(8, horizSpeed * 0.25)
          : isTurboZoomie
            ? 67
            : isSprinting
              ? 60
              : 54;
      const safeTargetFov = Number.isFinite(targetFov) ? THREE.MathUtils.clamp(targetFov, 45, 78) : 54;
      if (Math.abs(camera.fov - safeTargetFov) > 0.05) {
        camera.fov = THREE.MathUtils.damp(camera.fov, safeTargetFov, 7, dt);
        camera.updateProjectionMatrix();
      }

      // Snap sun shadow camera to shadow-map texels so shadows stay crisp without edge shimmer
      const shadowTexel = (shadowSpan * 2) / shadowRes;
      const snappedSunX = Math.round(playerPos.x / shadowTexel) * shadowTexel;
      const snappedSunY = Math.round(playerPos.y / shadowTexel) * shadowTexel;
      const snappedSunZ = Math.round(playerPos.z / shadowTexel) * shadowTexel;
      if (
        sunLight.target.position.x !== snappedSunX ||
        sunLight.target.position.y !== snappedSunY ||
        sunLight.target.position.z !== snappedSunZ
      ) {
        sunLight.position.set(snappedSunX + 35, snappedSunY + 52, snappedSunZ + 28);
        sunLight.target.position.set(snappedSunX, snappedSunY, snappedSunZ);
      }

      hudAccumulator += dt;
      const hudInterval =
        fishingRuntime.active && (fishingRuntime.phase === 'reeling' || fishingRuntime.phase === 'charging')
          ? 0.032
          : fishingRuntime.active ||
              activeRiverRaceRuntime ||
              activeTrialRuntime ||
              farmMiniGames.isActive() ||
              coursesAndCorn.isCourseActive() ||
              lodgeHunt.isKitchenRushActive()
            ? 0.055
            : 0.16;
      if (hudAccumulator >= hudInterval) {
        hudAccumulator = 0;
        pushHudSnapshot(isSprinting);
      }
      autoSaveAccumulator += dt;
      if (autoSaveAccumulator >= 25) {
        autoSaveAccumulator = 0;
        const movedDist = Math.hypot(
          playerPos.x - lastSavedPosX,
          playerPos.z - lastSavedPosZ,
        );
        // Save local position only when the bunny actually moved (never dirty Firestore when idle!)
        if (movedDist >= 2.5) {
          saveState.playerPos = {
            x: Number(playerPos.x.toFixed(2)),
            y: Number(playerPos.y.toFixed(2)),
            z: Number(playerPos.z.toFixed(2)),
          };
          saveState.playerYaw = Number(playerYaw.toFixed(3));
          saveState.cameraYaw = Number(cameraYaw.toFixed(3));
          lastSavedPosX = playerPos.x;
          lastSavedPosZ = playerPos.z;
          saveState.lastSavedAt = saveGameData(saveState);
          if (movedDist >= 18) {
            const regName = currentInterior
              ? currentInterior.name
              : getRegionAt(playerPos.x, playerPos.z).name;
            callbacks.onSaveChange?.(structuredClone(saveState), regName, 'minor');
          }
        }
      }
    }

    computeDesiredCamPos(_camTarget, _desiredCamPos, dt);
    if (
      Number.isFinite(_desiredCamPos.x) &&
      Number.isFinite(_desiredCamPos.y) &&
      Number.isFinite(_desiredCamPos.z)
    ) {
      camera.position.lerp(_desiredCamPos, 1 - Math.exp(-10.5 * dt));
    }
    if (
      !Number.isFinite(camera.position.x) ||
      !Number.isFinite(camera.position.y) ||
      !Number.isFinite(camera.position.z)
    ) {
      camera.position.copy(_desiredCamPos);
    }
    if (!currentInterior && boatsSystem.getActiveBoat() && camera.position.y < RIVER_WATER_Y + 0.9) {
      camera.position.y = RIVER_WATER_Y + 0.9;
    }
    camera.lookAt(_camTarget);
    if (!currentInterior) {
      worldEnv.updateShaderUniforms(camera.position, _camTarget, elapsed);
    }

    if (!currentInterior) {
      outdoorPerf.beforeRender(camera, renderer.domElement.height, rawDt);
    }
    renderer.render(scene, camera);
    outdoorPerf.afterRender();
    if (doorHoldFrames > 0) {
      doorHoldFrames -= 1;
      if (doorHoldFrames === 0) {
        callbacks.onDoorTransition?.(false);
      }
    }

    scheduleNextTick();
  };

  renderSingleFrame();
  startLoop();

  const checkWelcomeBackGarden = () => {
    const readyCount = countReadyGardenPatches(saveState.garden, Date.now());
    if (readyCount > 0) {
      emitToast({
        kind: 'discovery',
        title: 'Your garden is ready!',
        subtitle: `${readyCount} ${readyCount === 1 ? 'crop is' : 'crops are'} ready to harvest beside Your Home Burrow!`,
      });
    }
  };

  const welcomeBackTimer = window.setTimeout(() => {
    if (!disposed) {
      checkWelcomeBackGarden();
      lodgeHunt.reconcileRetroactiveRewards(saveState.lodge, lodgeHuntCallbacks);
    }
  }, 950);

  const applyLoadedSave = (nextRaw: SaveData) => {
    saveState = normalizeSaveData(structuredClone(nextRaw));
    decorUndoStack = [];
    exploredCellSet = new Set<string>(saveState.exploredCells);
    lastExploredCellX = Number.NaN;
    lastExploredCellZ = Number.NaN;
    activeTrialRuntime = null;
    activeChatNpcId = null;
    callbacks.onNpcChat?.(null);
    worldEnv.setActiveTrial(null, 0);
    worldEnv.setCompletedQuests(saveState.completedQuests);

    currentInterior = findInteriorAt(saveState.playerPos.x, saveState.playerPos.z);
    activeBurrowRoom =
      currentInterior?.id === BURROW_MANSION_ID
        ? burrowMansion.getRoomIdAt(saveState.playerPos.x, saveState.playerPos.z)
        : 'grand_hall';
    burrowMansion.syncDugRooms(saveState.burrow.dugRooms);

    scene.background = currentInterior ? getInteriorBgFor(currentInterior.id) : skyColor;
    scene.fog = currentInterior ? getInteriorFogFor(currentInterior.id) : outdoorFog;

    playerPos.set(
      saveState.playerPos.x,
      getGroundY(saveState.playerPos.x, saveState.playerPos.z, saveState.playerPos.y),
      saveState.playerPos.z,
    );
    // Keep loaded player outside any solid building wall & disarm nearby door so load never yanks player!
    if (!currentInterior) {
      for (const box of WORLD_LAYOUT.boxColliders) {
        resolveCircleVsStaticBox(playerPos, 0.5, box);
      }
      grandLodge.resolveExteriorCollisions(playerPos, 0.5);
      for (const door of HOUSE_DOORS) {
        if (door.parentInteriorId) continue;
        if (Math.hypot(playerPos.x - door.outsideX, playerPos.z - door.outsideZ) <= 2.4) {
          disarmedDoorId = door.id;
          break;
        }
      }
    } else if (Math.hypot(playerPos.x - currentInterior.exitDoorX, playerPos.z - currentInterior.exitDoorZ) <= 2.0) {
      disarmedDoorId = currentInterior.id;
    }
    playerYaw = saveState.playerYaw;
    targetCameraYaw = saveState.cameraYaw;
    cameraYaw = saveState.cameraYaw;
    cameraPitch = currentInterior ? 0.32 : 0.12;
    chaseStrength = 0;
    autoCamVel = 0;
    backWalkTimer = 0;
    pendingDoorAction = null;
    doorHoldFrames = 0;
    doorCooldown = 0.65;
    doorDwellTimer = 0;
    if (animatingDoorId) {
      worldEnv.setDoorOpen(animatingDoorId, 0);
    }
    animatingDoorId = null;
    grandLodge.setDoorOpen(0);
    callbacks.onDoorTransition?.(false);
    verticalVel = 0;
    isGrounded = true;
    bunny.root.position.copy(playerPos);
    bunny.root.rotation.y = playerYaw;
    computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
    camera.position.copy(_desiredCamPos);
    camera.lookAt(_camTarget);

    if (boatsSystem.getActiveBoat()) {
      boatsSystem.exitBoat();
    }
    if (activeMount) {
      dismountActiveMount(true);
    }
    bunny.setWearingLifeVest(false);
    bunny.contactShadow.visible = true;
    isSwimming = false;
    activeRiverRaceRuntime = null;
    activePieFerryRuntime = null;
    riverWorld.setRaceVisuals(false, 0, null);
    riverWorld.setPieFerryBeacon(false);
    if (saveState.level >= 6 && !saveState.boating.unlockedBoats.includes('carrot_speedboat')) {
      saveState.boating.unlockedBoats.push('carrot_speedboat');
    }
    riverWorld.syncState(saveState.boating.completedRingTrails, saveState.boating.openedChests);
    boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
    exitFishingMode();
    fishingVisuals.setRodStyle(saveState.fishing.equippedRod);
    fishingVisuals.syncFreeRodStands(saveState.fishing.hasRod);

    collectibles.markCollected(saveState.collectedIds);
    babyBunnies.syncRescued(saveState.rescuedBabies);
    worldEnv.setFarmHutCount(babyBunnies.getFarmHutCount());
    farmMiniGames.cancel();
    lodgeHunt.cancelActiveRun();
    costumeBubbles.syncUnlocked(new Set(saveState.unlockedCostumes));
    villageProjects.syncBuilt(saveState.builtProjects, saveState.projectLevels);
    setWorldVisibility(currentInterior?.id ?? null);
    lodgeHunt.syncFromSave(saveState.lodge);
    lodgeHunt.reconcileRetroactiveRewards(saveState.lodge, lodgeHuntCallbacks);
    lodgeRoomsExtra.syncFromSave(saveState.lodge);
    lodgeRoomsExtra.setAudioConfig(
      saveState.settings.soundEnabled !== false,
      saveState.settings.volume ?? 0.65,
    );
    burrowMansion.syncDugRooms(saveState.burrow.dugRooms);
    syncBurrowDecorForRoom(currentInterior?.id === BURROW_MANSION_ID ? activeBurrowRoom : null);
    if (currentInterior) {
      interiors.update(simElapsed, saveState.completedQuests);
    }
    saveState.carUpgrades = normalizeCarUpgrades(saveState.carUpgrades);
    themedCars.syncUpgradeLevels(saveState.carUpgrades);
    refreshBuiltProjectColliders();
    worldEnv.setOpenedLandChests(saveState.openedLandChests);
    seedOpenedChestTimestamps();
    burrowGarden.syncState(saveState.garden, Date.now());
    worldEvents.cancelHideAndSeek();
    reactiveWorld.resetCrates();
    bunny.applyAppearance(saveState.appearance);
    bunnyAudio.updateSettings(saveState.settings);
    saveGameData(saveState);
    hudStateVersion += 1;
    lastSavedPosX = playerPos.x;
    lastSavedPosZ = playerPos.z;
    bunny.root.position.copy(playerPos);
    bunny.root.rotation.y = playerYaw;
    computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
    camera.position.copy(_desiredCamPos);
    camera.lookAt(_camTarget);
    if (paused && !suspended && !disposed) {
      renderSingleFrame();
    }
    pushHudSnapshot(false);
    checkWelcomeBackGarden();
  };

  return {
    setPaused: (nextPaused) => {
      if (paused === nextPaused) return;
      paused = nextPaused;
      if (nextPaused) {
        stopLoop();
        keys.clear();
        virtualMoveX = 0;
        virtualMoveY = 0;
        virtualSprint = false;
        virtualBoost = false;
        isDragging = false;
        lookTouchId = null;
        lastPinchDist = 0;
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock();
        }
      } else {
        startLoop();
      }
    },
    setSuspended: (nextSuspended) => {
      if (suspended === nextSuspended) return;
      suspended = nextSuspended;
      if (suspended) {
        stopLoop();
        keys.clear();
        virtualMoveX = 0;
        virtualMoveY = 0;
        virtualSprint = false;
        virtualBoost = false;
        isDragging = false;
        lookTouchId = null;
        lastPinchDist = 0;
        if (document.pointerLockElement === renderer.domElement) {
          document.exitPointerLock();
        }
      } else if (!disposed) {
        if (resizedWhileSuspended) {
          resizedWhileSuspended = false;
          onResize();
        }
        startLoop();
      }
    },
    setAppearance: (appearance) => {
      saveState.appearance = { ...appearance };
      bunny.applyAppearance(appearance);
      persistProgress(true);
      if (paused && !suspended && !disposed) {
        renderSingleFrame();
      }
    },
    buyCostume: (costumeKey) => {
      const meta = WARDROBE_META_BY_KEY.get(costumeKey);
      if (!meta || meta.source !== 'buy') return false;
      if (saveState.unlockedCostumes.includes(costumeKey)) return true;
      const costC = meta.priceCarrots ?? 0;
      const costG = meta.priceGolden ?? 0;
      if (costC > 0 && saveState.carrots < costC) return false;
      if (costG > 0 && saveState.goldenCarrots < costG) return false;
      saveState.carrots -= costC;
      saveState.goldenCarrots -= costG;
      saveState.unlockedCostumes.push(costumeKey);
      bunnyAudio.playUnlock();
      bunny.triggerActionAnim('wish');
      persistProgress(true);
      pushHudSnapshot(false);
      if (paused && !suspended && !disposed) {
        renderSingleFrame();
      }
      return true;
    },
    setSettings: (settings) => {
      saveState.settings = { ...settings };
      bunnyAudio.updateSettings(settings);
      lodgeRoomsExtra.setAudioConfig(settings.soundEnabled !== false, settings.volume ?? 0.65);
      persistProgress(false);
    },
    setVirtualMove: (x, y, sprint = false) => {
      virtualMoveX = THREE.MathUtils.clamp(x, -1, 1);
      virtualMoveY = THREE.MathUtils.clamp(y, -1, 1);
      virtualSprint = sprint;
    },
    setTouchBoost: (active: boolean) => {
      virtualBoost = active;
    },
    setTrackedGoal: (goalId: string | null) => {
      saveState.trackedGoalId = goalId;
      persistProgress(false);
      pushHudSnapshot(false);
    },
    cycleNextGoal: () => {
      saveState.trackedGoalId = null;
      const prevCat = currentAutoGoalCategory;
      const prevId = currentAutoGoalId ?? undefined;
      if (prevId) {
        recentAutoGoalIds = [prevId, ...recentAutoGoalIds.filter((x) => x !== prevId)].slice(0, 6);
      }
      rotateAutoGoal(prevCat, prevId);
      saveRotatorState();
      bunnyAudio.playCozyChime();
      pushHudSnapshot(false);
    },
    cancelFarmMiniGame: () => {
      farmMiniGames.cancel();
      coursesAndCorn.cancelCourse();
      pushHudSnapshot(false);
    },
    triggerJump: () => {
      if (paused) return;
      bunnyAudio.unlock();
      jumpBufferTimer = 0.14;
    },
    triggerInteract: () => {
      if (paused) return;
      bunnyAudio.unlock();
      handleInteract();
    },
    talkToNpc: (npcId: string) => {
      if (paused) return;
      bunnyAudio.unlock();
      const def = NPCS.find((n) => n.id === npcId);
      if (def) {
        talkToNpcDef(def);
      }
    },
    deliverOrder: (order) => completeOrder(order),
    deliverAllReadyOrders: () => deliverAllReadyOrders(),
    selectActiveOrder,
    recordBrigadeWin: (level: number) => {
      const cleared = saveState.brigadeUpgrades.roadCleared ?? 0;
      const firstWin = level === cleared + 1;
      const reward = getLevelReward(level, firstWin);
      if (firstWin) {
        saveState.brigadeUpgrades = {
          ...saveState.brigadeUpgrades,
          roadCleared: level,
        };
      }
      saveState.carrots += reward.carrots;
      saveState.goldenCarrots += reward.golden;
      if (reward.score > 0) awardScore(reward.score);
      awardXp(reward.xp, true);
      if (firstWin) grantRandomDecorFind('Bunny Brigade', reward.decorChance, 'minigames');
      persistProgress(true);
      pushHudSnapshot(false);
      return { firstWin, carrots: reward.carrots, xp: reward.xp, golden: reward.golden };
    },
    recordHopRunResult: (reward: HopRunRewardPayload) => {
      const safeScore = Math.max(0, Math.round(reward.scoreEarned));
      const safeXp = Math.max(0, Math.round(reward.xpEarned));
      const safeCarrots = Math.max(0, Math.round(reward.carrotsEarned));
      const safeGolden = Math.max(0, Math.round(reward.goldenCarrotsEarned));
      if (safeCarrots > 0) saveState.carrots += safeCarrots;
      if (safeGolden > 0) saveState.goldenCarrots += safeGolden;
      if (safeScore > 0) awardScore(safeScore);
      if (safeXp > 0) awardXp(safeXp, true);
      const medalLabel =
        reward.medalTier === 'champion'
          ? 'Ribbon Champion'
          : reward.medalTier === 'gold'
            ? 'Gold Medal'
            : reward.medalTier === 'silver'
              ? 'Silver Medal'
              : 'Bronze Medal';
      emitToast({
        kind: 'trial',
        title: reward.isNewBest
          ? `Hop-Run Record: ${medalLabel}!`
          : `Hop-Run Complete · ${medalLabel}`,
        subtitle: `Judges ${reward.judgeAverage.toFixed(1)}/10 · +${safeXp} XP · +${safeScore} pts · +${safeCarrots} Carrots${safeGolden > 0 ? ` · +${safeGolden} Golden` : ''}`,
      });
      grantRandomDecorFind('Hop-Run Show', 0.5, 'minigames');
      persistProgress(true);
      pushHudSnapshot(false);
    },
    recordHareVesterResult: (reward: HareVesterRewardPayload) => {
      const safeScore = Math.max(0, Math.round(reward.scoreEarned));
      const safeXp = Math.max(0, Math.round(reward.xpEarned));
      const safeCarrots = Math.max(0, Math.round(reward.carrotsEarned));
      const safeGolden = Math.max(0, Math.round(reward.goldenCarrotsEarned));
      if (safeCarrots > 0) saveState.carrots += safeCarrots;
      if (safeGolden > 0) saveState.goldenCarrots += safeGolden;
      if (safeScore > 0) awardScore(safeScore);
      if (safeXp > 0) awardXp(safeXp, true);
      emitToast({
        kind: 'trial',
        title: reward.isNewBest
          ? `Hare-vester Record: ${reward.finalWeightLb.toLocaleString()} lb!`
          : `Hare-vester Complete · ${reward.finalWeightLb.toLocaleString()} lb`,
        subtitle: `${reward.cleanlinessPct}% cleared · ${reward.ribbonCount} Ribbons · +${safeXp} XP · +${safeScore} pts · +${safeCarrots} Carrots${safeGolden > 0 ? ` · +${safeGolden} Golden` : ''}`,
      });
      grantRandomDecorFind('Hare-vester Harvest', 0.5, 'minigames');
      persistProgress(true);
      pushHudSnapshot(false);
    },
    recordRootLootResult: (reward: RootLootRewardPayload) => {
      const safeScore = Math.max(0, Math.round(reward.scoreEarned));
      const safeXp = Math.max(0, Math.round(reward.xpEarned));
      const safeCarrots = Math.max(0, Math.round(reward.carrotsEarned));
      const safeGolden = Math.max(0, Math.round(reward.goldenCarrotsEarned));
      if (safeCarrots > 0) saveState.carrots += safeCarrots;
      if (safeGolden > 0) saveState.goldenCarrots += safeGolden;
      if (safeScore > 0) awardScore(safeScore);
      if (safeXp > 0) awardXp(safeXp, true);
      emitToast({
        kind: 'trial',
        title: reward.isNewBest
          ? `Root & Loot Best: ${reward.totalScore.toLocaleString()}!`
          : `Root & Loot Cleared · ${reward.totalScore.toLocaleString()}`,
        subtitle: `${reward.cloversCollected}/3 Clovers${reward.secretVaultFound ? ' · Secret Vault!' : ''} · +${safeXp} XP · +${safeScore} pts · +${safeCarrots} Carrots${safeGolden > 0 ? ` · +${safeGolden} Golden` : ''}`,
      });
      grantRandomDecorFind('Root & Loot', 0.5, 'minigames');
      persistProgress(true);
      pushHudSnapshot(false);
    },
    recordBedtimeResult: (result: BedtimeResult) => {
      const { state, reward } = scoreResult(saveState.bedtime, result);
      saveState.bedtime = state;
      saveState.carrots += reward.carrots;
      saveState.goldenCarrots += reward.golden;
      awardXp(reward.xp, true);
      if (reward.furniture) grantRandomDecorFind('Burrow Bedtime', 1, 'minigames');
      persistProgress(true);
      pushHudSnapshot(false);
      return reward;
    },
    buyBrigadeUpgrade: (key: BrigadeUpgradeKey) => {
      const curLvl = saveState.brigadeUpgrades[key] ?? 0;
      if (curLvl >= 5) return false;
      const cost = BRIGADE_UPGRADE_COSTS[key][curLvl];
      const isGolden = key === 'recruits';
      if (isGolden) {
        if (saveState.goldenCarrots < cost) return false;
        saveState.goldenCarrots -= cost;
      } else {
        if (saveState.carrots < cost) return false;
        saveState.carrots -= cost;
      }
      saveState.brigadeUpgrades = {
        ...saveState.brigadeUpgrades,
        [key]: curLvl + 1,
      };
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    buildVillageProject: (projectId: VillageProjectId) => {
      if (saveState.builtProjects.includes(projectId)) return false;
      const def = VILLAGE_PROJECTS.find((p) => p.id === projectId);
      if (!def || !canAffordCost(def.cost)) return false;
      spendCost(def.cost);
      saveState.builtProjects = [...saveState.builtProjects, projectId];
      saveState.projectLevels = { ...(saveState.projectLevels ?? {}), [projectId]: 1 };
      villageProjects.syncBuilt(saveState.builtProjects, saveState.projectLevels);
      setWorldVisibility(currentInterior?.id ?? null);
      refreshBuiltProjectColliders();
      villageProjects.playBuildCelebration(projectId);
      bunnyAudio.playRescueChime();
      if (!currentInterior) {
        collectibles.spawnEffectBurst(
          def.x,
          getTerrainHeight(def.x, def.z) + 1.2,
          def.z,
          'golden_carrot',
          24,
        );
        collectibles.spawnEffectBurst(
          PROJECTS_STAND_POS.x,
          getTerrainHeight(PROJECTS_STAND_POS.x, PROJECTS_STAND_POS.z) + 2.2,
          PROJECTS_STAND_POS.z,
          'golden_carrot',
          14,
        );
      }
      awardScore(def.scoreReward);
      const leveledUp = awardXp(def.xpReward, true);
      emitToast({
        kind: 'quest',
        title: leveledUp
          ? `Built ${def.name}! · Level ${saveState.level}!`
          : `Built ${def.name}!`,
        subtitle: `${def.perkLabel} (+${def.xpReward} XP · +${def.scoreReward} pts)`,
      });
      recordCompletedActivity('project', `auto_proj_${projectId}_1`);
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    upgradeVillageProject: (projectId: VillageProjectId) => {
      if (!saveState.builtProjects.includes(projectId)) return false;
      const def = VILLAGE_PROJECTS.find((p) => p.id === projectId);
      if (!def) return false;
      const curLvl = Math.max(1, saveState.projectLevels?.[projectId] ?? 1);
      if (curLvl >= MAX_PROJECT_LEVEL) return false;
      const nextLvl = curLvl + 1;
      const upgCost = getProjectUpgradeCost(def, nextLvl);
      if (!canAffordCost(upgCost)) return false;
      spendCost(upgCost);
      saveState.projectLevels = { ...(saveState.projectLevels ?? {}), [projectId]: nextLvl };
      villageProjects.syncBuilt(saveState.builtProjects, saveState.projectLevels);
      setWorldVisibility(currentInterior?.id ?? null);
      villageProjects.playBuildCelebration(projectId);
      bunnyAudio.playLevelUp();
      if (!currentInterior) {
        collectibles.spawnEffectBurst(
          def.x,
          getTerrainHeight(def.x, def.z) + 2.0,
          def.z,
          'golden_carrot',
          26 + nextLvl * 4,
        );
      }
      const mult = nextLvl === 2 ? 0.8 : nextLvl === 3 ? 1.1 : nextLvl === 4 ? 1.45 : 1.9;
      const upgXp = Math.round(def.xpReward * mult);
      const upgScore = Math.round(def.scoreReward * mult);
      const tierInfo = def.levelUpgrades.find((u) => u.level === nextLvl);
      awardScore(upgScore);
      const leveledUp = awardXp(upgXp, true);
      emitToast({
        kind: nextLvl >= 5 ? 'golden' : 'quest',
        title: leveledUp
          ? `${def.name} Lv.${nextLvl}: ${tierInfo?.title ?? 'Upgraded'}! · Level ${saveState.level}!`
          : `${def.name} Lv.${nextLvl}: ${tierInfo?.title ?? 'Upgraded'}!`,
        subtitle: `${tierInfo?.teaser ?? 'Brand-new upgrade added!'} (+${upgXp} XP)`,
      });
      recordCompletedActivity('project', `auto_proj_${projectId}_${nextLvl}`);
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    portalFlyToProject: (projectId: VillageProjectId) => {
      const def = VILLAGE_PROJECTS.find((p) => p.id === projectId);
      if (!def) return;
      if (activeMount) {
        dismountActiveMount(true);
      }
      if (boatsSystem.getActiveBoat()) {
        boatsSystem.exitBoat();
        bunny.setWearingLifeVest(false);
      }
      if (currentInterior) {
        performExitHouse();
      } else {
        setWorldVisibility(null);
      }
      if (activeTrialRuntime) {
        activeTrialRuntime = null;
        worldEnv.setActiveTrial(null, 0);
      }
      const tx = def.x;
      const tz = def.z + 5.2;
      const facingYaw = Math.atan2(def.x - tx, def.z - tz);
      playerPos.set(tx, getGroundY(tx, tz), tz);
      playerYaw = facingYaw;
      targetCameraYaw = facingYaw + Math.PI;
      cameraYaw = facingYaw + Math.PI;
      verticalVel = 0;
      isGrounded = true;
      isSwimming = false;
      computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
      camera.position.copy(_desiredCamPos);
      camera.lookAt(_camTarget);
      collectibles.spawnEffectBurst(
        tx,
        playerPos.y + 1.1,
        tz,
        'golden_carrot',
        18,
      );
      bunnyAudio.playLevelUp();
      emitToast({
        kind: 'quest',
        title: `Arrived at ${def.name}!`,
        subtitle: def.interactLabel,
      });
      pushHudSnapshot(false);
    },
    upgradeCar: (carId: ThemedCarId) => {
      const def = THEMED_CAR_MAP[carId];
      if (!def) return { ok: false, reason: 'Car not found in the garage.' };
      saveState.carUpgrades = normalizeCarUpgrades(saveState.carUpgrades);
      const curLvl = saveState.carUpgrades[carId] ?? 1;
      if (curLvl >= MAX_CAR_UPGRADE_LEVEL) {
        return { ok: false, reason: `${def.name} is already maxed out!` };
      }
      const nextTier = CAR_UPGRADE_TIERS[curLvl];
      if (!nextTier) return { ok: false, reason: 'No higher upgrade available.' };
      if (!canAffordCost(nextTier.cost)) {
        return { ok: false, reason: 'Need more harvest ingredients for this upgrade.' };
      }
      spendCost(nextTier.cost);
      const newLevel = curLvl + 1;
      saveState.carUpgrades = { ...saveState.carUpgrades, [carId]: newLevel };
      themedCars.syncUpgradeLevels(saveState.carUpgrades);
      bunnyAudio.playLevelUp();
      const carState = themedCars.cars.get(carId);
      if (!currentInterior && carState) {
        collectibles.spawnEffectBurst(carState.x, carState.y + 1.1, carState.z, 'golden_carrot', 16);
      }
      awardScore(120 * newLevel);
      awardXp(60 * newLevel, true);
      emitToast({
        kind: 'golden',
        title: `${def.name} Lv.${newLevel}: ${nextTier.title}!`,
        subtitle: nextTier.visualAddon,
      });
      persistProgress(true);
      pushHudSnapshot(false);
      return { ok: true, newLevel };
    },
    summonCarToGarage: (carId: ThemedCarId) => {
      const def = THEMED_CAR_MAP[carId];
      if (!def) return;
      const st = themedCars.summonCarToGarage(carId);
      if (!currentInterior) {
        collectibles.spawnEffectBurst(
          MECHANIC_DRIVEWAY_POS.x,
          st.y + 1.0,
          MECHANIC_DRIVEWAY_POS.z,
          'clover',
          12,
        );
      }
      bunnyAudio.playBell();
      emitToast({
        kind: 'info',
        title: `${def.name} Ready!`,
        subtitle: 'Pulled right into the Wrench & Whiskers driveway.',
      });
      pushHudSnapshot(false);
    },
    plantGardenSeed,
    waterGardenPatch,
    harvestGardenPatch,
    buyGardenSeed,
    unlockGardenPatches,
    unlockBoat: (boatId: BoatTypeId) => {
      if (saveState.boating.unlockedBoats.includes(boatId)) return true;
      const spec = BOAT_CATALOG[boatId];
      if (!spec) return false;
      const freeByLevel = spec.unlockLevel !== undefined && saveState.level >= spec.unlockLevel;
      if (!freeByLevel) {
        if (saveState.carrots < spec.unlockCostCarrots) return false;
        saveState.carrots -= spec.unlockCostCarrots;
      }
      saveState.boating.unlockedBoats.push(boatId);
      saveState.boating.favoriteBoat = boatId;
      boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
      bunnyAudio.playUnlock();
      emitToast({
        kind: 'quest',
        title: `Unlocked ${spec.name}!`,
        subtitle: 'Set as your Home Dock favorite boat!',
      });
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    selectFavoriteBoat: (boatId: BoatTypeId) => {
      if (!saveState.boating.unlockedBoats.includes(boatId)) return;
      saveState.boating.favoriteBoat = boatId;
      boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
      bunnyAudio.playInteract();
      emitToast({
        kind: 'info',
        title: `${BOAT_CATALOG[boatId].name} Moored at Home Dock!`,
        subtitle: 'Your favorite boat now waits for you at Cloverfield Home Dock.',
      });
      persistProgress(true);
      pushHudSnapshot(false);
    },
    setBoatPaint: (paintId: BoatPaintId) => {
      const def = BOAT_PAINTS[paintId];
      if (!def) return false;
      if (!saveState.boating.unlockedPaints.includes(paintId)) {
        if (saveState.carrots < def.costCarrots) return false;
        saveState.carrots -= def.costCarrots;
        saveState.boating.unlockedPaints.push(paintId);
      }
      saveState.boating.paintColor = paintId;
      boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
      bunnyAudio.playInteract();
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    setBoatFlag: (flagId: BoatFlagId) => {
      const def = BOAT_FLAGS[flagId];
      if (!def) return false;
      if (!saveState.boating.unlockedFlags.includes(flagId)) {
        if (saveState.carrots < def.costCarrots) return false;
        saveState.carrots -= def.costCarrots;
        saveState.boating.unlockedFlags.push(flagId);
      }
      saveState.boating.flagStyle = flagId;
      boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
      bunnyAudio.playInteract();
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    setBoatDecor: (decorId: BoatDecorId) => {
      const def = BOAT_DECORS[decorId];
      if (!def) return false;
      if (!saveState.boating.unlockedDecors.includes(decorId)) {
        if (saveState.carrots < def.costCarrots) return false;
        saveState.carrots -= def.costCarrots;
        saveState.boating.unlockedDecors.push(decorId);
      }
      saveState.boating.decorStyle = decorId;
      boatsSystem.applyCustomization(saveState.boating, saveState.rescuedBabies.length);
      bunnyAudio.playInteract();
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    spawnFavoriteBoatNearby: () => {
      if (currentInterior) return false;
      const spawned = boatsSystem.spawnFavoriteAtNearestDock(
        playerPos.x,
        playerPos.z,
        saveState.boating,
        saveState.rescuedBabies.length,
      );
      bunnyAudio.playSplash();
      emitToast({
        kind: 'info',
        title: `${BOAT_CATALOG[saveState.boating.favoriteBoat].name} Ready!`,
        subtitle: `Waiting for you at ${spawned.dockName}.`,
      });
      pushHudSnapshot(false);
      return true;
    },
    startPieFerry,
    startRiverRace,
    enterFishingMode,
    exitFishingMode,
    setFishingActionPressed,
    resolveFishingCatch,
    claimFreeTwigRod: () => claimFreeTwigRod(false),
    buyFishingRod: (rodId: FishingRodId) => {
      const def = FISHING_RODS[rodId];
      if (!def) return false;
      if (rodId === 'twig_rod') {
        return claimFreeTwigRod(false);
      }
      if (saveState.fishing.unlockedRods.includes(rodId)) {
        saveState.fishing.hasRod = true;
        saveState.fishing.equippedRod = rodId;
        fishingVisuals.setRodStyle(rodId);
        fishingVisuals.syncFreeRodStands(true);
        bunnyAudio.playInteract();
        persistProgress(true);
        pushHudSnapshot(false);
        return true;
      }
      if (saveState.carrots < def.costCarrots) return false;
      saveState.carrots -= def.costCarrots;
      saveState.fishing.hasRod = true;
      saveState.fishing.unlockedRods.push(rodId);
      saveState.fishing.equippedRod = rodId;
      fishingVisuals.setRodStyle(rodId);
      fishingVisuals.syncFreeRodStands(true);
      bunnyAudio.playUnlock();
      emitToast({
        kind: 'fish',
        title: `Equipped ${def.name}!`,
        subtitle: def.tagline,
      });
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    equipFishingRod: (rodId: FishingRodId) => {
      if (!saveState.fishing.unlockedRods.includes(rodId)) return false;
      saveState.fishing.hasRod = true;
      saveState.fishing.equippedRod = rodId;
      fishingVisuals.setRodStyle(rodId);
      bunnyAudio.playInteract();
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    buyFishingBait: (baitId: FishingBaitId) => {
      const def = FISHING_BAITS[baitId];
      if (!def || baitId === 'none') return false;
      if (saveState.carrots < def.packCostCarrots) return false;
      saveState.carrots -= def.packCostCarrots;
      saveState.fishing.baitCounts[baitId] = (saveState.fishing.baitCounts[baitId] ?? 0) + def.packSize;
      saveState.fishing.selectedBait = baitId;
      bunnyAudio.playCarrotCollect();
      emitToast({
        kind: 'fish',
        title: `Bought ${def.name} x${def.packSize}!`,
        subtitle: 'Auto-equipped on your fishing line.',
      });
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    selectFishingBait: (baitId: FishingBaitId) => {
      if (baitId !== 'none' && (saveState.fishing.baitCounts[baitId] ?? 0) <= 0) {
        return false;
      }
      saveState.fishing.selectedBait = baitId;
      bunnyAudio.playInteract();
      persistProgress(false);
      pushHudSnapshot(false);
      return true;
    },
    markFishingTutorialSeen: () => {
      if (saveState.fishing.tutorialSeen) return;
      saveState.fishing.tutorialSeen = true;
      persistProgress(false);
      pushHudSnapshot(false);
    },
    startHideAndSeek: () => {
      const started = worldEvents.startHideAndSeek(saveState.rescuedBabies);
      if (!started) return false;
      saveState.trackedGoalId = 'active_hide_seek';
      bunnyAudio.playRescueChime();
      emitToast({
        kind: 'rescue',
        title: `Hide & Seek Started in ${started.regionName}!`,
        subtitle: `${started.hiderNames.join(', ')} ran off to hide—follow the compass & clues!`,
      });
      pushHudSnapshot(false);
      return true;
    },
    cancelHideAndSeek: () => {
      worldEvents.cancelHideAndSeek();
      if (saveState.trackedGoalId === 'active_hide_seek') {
        saveState.trackedGoalId = null;
      }
      pushHudSnapshot(false);
    },
    triggerWorldEvent: (kind?: WorldEventKind) => {
      worldEvents.triggerNextWorldEvent(kind);
      saveState.trackedGoalId = 'active_world_event';
      pushHudSnapshot(false);
    },
    executeMerchantTrade: (offer: MerchantTradeOffer) => {
      if (!canAffordCost(offer.cost)) return false;
      spendCost(offer.cost);
      if (offer.reward.goldenCarrots) saveState.goldenCarrots += offer.reward.goldenCarrots;
      if (offer.reward.clovers) saveState.clovers += offer.reward.clovers;
      if (offer.reward.carrots) saveState.carrots += offer.reward.carrots;
      if (offer.reward.score) awardScore(offer.reward.score);
      if (offer.reward.xp) awardXp(offer.reward.xp, true);
      saveState.eventsCompleted += 1;
      bunnyAudio.playUnlock();
      collectibles.spawnEffectBurst(playerPos.x, playerPos.y + 0.8, playerPos.z, 'golden_carrot', 16);
      emitToast({
        kind: 'golden',
        title: `Pippin's Swap: ${offer.title}!`,
        subtitle: offer.rewardLabel,
      });
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    regrowCountryside,
    getSaveData: () => {
      saveState.playerPos = {
        x: Number(playerPos.x.toFixed(2)),
        y: Number(playerPos.y.toFixed(2)),
        z: Number(playerPos.z.toFixed(2)),
      };
      saveState.playerYaw = Number(playerYaw.toFixed(3));
      saveState.cameraYaw = Number(cameraYaw.toFixed(3));
      return structuredClone(saveState);
    },
    loadSave: (nextSave: SaveData) => {
      applyLoadedSave(nextSave);
    },
    saveNow: () => {
      const ts = persistProgress(false, 'manual');
      pushHudSnapshot(false);
      return ts;
    },
    resetProgress: () => {
      const fresh = clearSaveData(saveState.slotId, saveState.slotName);
      applyLoadedSave(fresh);
      return structuredClone(saveState);
    },
    requestPointerLock: () => {
      bunnyAudio.unlock();
      if (renderer.domElement.requestPointerLock) {
        try {
          renderer.domElement.requestPointerLock();
        } catch {
          // Pointer lock optional
        }
      }
    },
    triggerSqueak,
    getSeasonalDecorPreference: () => seasonalDecor.getPreference(),
    setSeasonalDecorPreference: (pref: SeasonalDecorPreference) => {
      const result = seasonalDecor.setPreference(pref);
      if (paused && !suspended && !disposed) {
        renderSingleFrame();
      }
      return result;
    },
    launchMiniGame: (gameId: string) => {
      if (activeMount) {
        dismountActiveMount(true);
      }
      if (gameId === 'brigade') {
        callbacks.onShortcut('brigade');
        return;
      }
      if (gameId === 'hop_run') {
        callbacks.onShortcut('hop_run');
        return;
      }
      if (gameId === 'hare_vester') {
        callbacks.onShortcut('hare_vester');
        return;
      }
      if (gameId === 'root_loot') {
        callbacks.onShortcut('root_loot');
        return;
      }
      if (gameId === 'burrow_bedtime') {
        callbacks.onShortcut('burrow_bedtime');
        return;
      }
      if (currentInterior) {
        performExitHouse();
      } else {
        setWorldVisibility(null);
      }
      if (activeTrialRuntime) {
        activeTrialRuntime = null;
        worldEnv.setActiveTrial(null, 0);
      }
      farmMiniGames.cancel();
      coursesAndCorn.cancelCourse();

      const teleportTo = (tx: number, tz: number, yaw = 0) => {
        if (currentInterior) {
          performExitHouse();
        } else {
          setWorldVisibility(null);
        }
        if (boatsSystem.getActiveBoat()) {
          boatsSystem.exitBoat();
          bunny.setWearingLifeVest(false);
        }
        playerPos.set(tx, getGroundY(tx, tz), tz);
        playerYaw = yaw;
        targetCameraYaw = yaw + Math.PI;
        cameraYaw = yaw + Math.PI;
        verticalVel = 0;
        isGrounded = true;
        isSwimming = false;
        computeDesiredCamPos(_camTarget, _desiredCamPos, 0.016, true);
        camera.position.copy(_desiredCamPos);
      };

      if (gameId === 'egg_scramble') {
        teleportTo(FARM_EGG_GAME_POS.x, FARM_EGG_GAME_POS.z + 2.8, Math.PI);
        farmMiniGames.startEggScramble();
        bunnyAudio.playBell();
        emitToast({
          kind: 'trial',
          title: 'Golden Egg Scramble Started!',
          subtitle: 'Dash around Buttercup Farm and grab all 10 glowing eggs in 40s!',
        });
      } else if (gameId === 'sheep_roundup') {
        teleportTo(FARM_SHEEP_GAME_POS.x, FARM_SHEEP_GAME_POS.z + 2.8, Math.PI);
        farmMiniGames.startSheepRoundup();
        bunnyAudio.playBell();
        emitToast({
          kind: 'trial',
          title: 'Sunny Sheep Roundup Started!',
          subtitle: 'Guide all 5 golden-halo lambs into the green glowing Barn Pen!',
        });
      } else if (gameId === 'horse_jumping') {
        const defaultHorse =
          horseStates.get('animal_horse_chestnut') ??
          horseStates.get('animal_horse_maple') ??
          Array.from(horseStates.values())[0];
        if (defaultHorse) {
          defaultHorse.x = HORSE_ARENA_START_POS.x;
          defaultHorse.z = HORSE_ARENA_START_POS.z;
          defaultHorse.yaw = HORSE_ARENA_START_POS.yaw;
          defaultHorse.y = getGroundY(defaultHorse.x, defaultHorse.z);
          teleportTo(defaultHorse.x, defaultHorse.z, defaultHorse.yaw);
          mountHorse(defaultHorse.id);
        }
        coursesAndCorn.startHorseJumping();
        bunnyAudio.playBell();
        emitToast({
          kind: 'trial',
          title: 'Show-Jumping Course Started!',
          subtitle: 'Leap all 7 jumps with Space! 3 Bunny Judges are scoring every clear!',
        });
      } else if (gameId === 'tractor_course') {
        tractorState.x = TRACTOR_COURSE_START_POS.x;
        tractorState.z = TRACTOR_COURSE_START_POS.z;
        tractorState.yaw = TRACTOR_COURSE_START_POS.yaw;
        tractorState.speed = 0;
        tractorState.steer = 0;
        teleportTo(tractorState.x, tractorState.z, tractorState.yaw);
        mountTractor();
        coursesAndCorn.startTractorCourse();
        bunnyAudio.playBell();
        emitToast({
          kind: 'trial',
          title: 'Tractor Cornfield Course Started!',
          subtitle: 'Drive through all 8 gates & harvest golden corn right behind you!',
        });
      } else if (gameId === 'ring_toss') {
        const tossSpot = OUTDOOR_ACTIVITY_SPOTS.find((s) => s.id === 'meadow_ring_toss');
        if (tossSpot) {
          teleportTo(tossSpot.x, tossSpot.z + 2.6, Math.PI);
          interactOutdoorSpot(tossSpot);
        }
      } else if (gameId === 'river_race') {
        startRiverRace();
      } else if (gameId === 'hide_and_seek') {
        teleportTo(0, -4, 0);
        const started = worldEvents.startHideAndSeek(saveState.rescuedBabies);
        if (started) {
          saveState.trackedGoalId = 'active_hide_seek';
          bunnyAudio.playRescueChime();
          emitToast({
            kind: 'rescue',
            title: `Hide & Seek Started in ${started.regionName}!`,
            subtitle: `${started.hiderNames.join(', ')} ran off to hide—follow the compass & clues!`,
          });
        } else {
          emitToast({
            kind: 'info',
            title: 'Rescue 3 Baby Bunnies First!',
            subtitle: 'Once 3 rescued babies live in town, they love playing Hide & Seek!',
          });
        }
      } else if (gameId.startsWith('trial:')) {
        const courseId = gameId.slice('trial:'.length);
        const course = TRIAL_COURSES.find((c) => c.id === courseId);
        if (course) {
          const firstRing = course.rings[0];
          const startYaw = firstRing
            ? Math.atan2(firstRing.x - course.startX, firstRing.z - course.startZ)
            : 0;
          teleportTo(course.startX, course.startZ, startYaw);
          startTrial(course);
        }
      }
      pushHudSnapshot(false);
    },
    setDecorMode: (active: boolean) => {
      if (currentInterior?.id !== BURROW_MANSION_ID && active) return;
      if (active && !decorMode) {
        savedCamState = {
          yaw: cameraYaw,
          targetYaw: targetCameraYaw,
          pitch: cameraPitch,
          dist: cameraDistance,
        };
        decorCamYaw = 0;
        decorCamPitch = 0.36;
        const rDef = BURROW_ROOMS[activeBurrowRoom];
        decorCamDist = Math.min(13.8, Math.max(10.5, rDef.radiusX * 0.78));
      } else if (!active && decorMode) {
        if (savedCamState) {
          cameraYaw = savedCamState.yaw;
          targetCameraYaw = savedCamState.targetYaw;
          cameraPitch = savedCamState.pitch;
          cameraDistance = savedCamState.dist;
          savedCamState = null;
        }
        decorSelectedUid = null;
        decorPreviewPlacement = null;
        decorDraggingUid = null;
        // Hop bunny to open floor if furniture ended up overlapping it!
        if (currentInterior?.id === BURROW_MANSION_ID) {
          const rDef = BURROW_ROOMS[activeBurrowRoom];
          const safe = findOpenFloorPos(rDef, ensureRoomFreeList(activeBurrowRoom), playerPos.x, playerPos.z);
          playerPos.set(safe.x, playerPos.y, safe.z);
        }
      }
      decorMode = active;
      syncBurrowDecorForRoom(currentInterior?.id === BURROW_MANSION_ID ? activeBurrowRoom : null);
      hudStateVersion += 1;
      pushHudSnapshot(false);
    },
    selectDecorSpot: (spotId: string | null) => {
      selectedDecorSpotId = spotId;
      pushHudSnapshot(false);
    },
    previewDecorItem: (itemId: string | null) => {
      previewDecorItemId = itemId;
      pushHudSnapshot(false);
    },
    placeDecorItem: () => false,
    removeDecorItem: () => {},
    setRoomWallpaper: (roomId: BurrowRoomId, wallpaperId: string) => {
      const wp = ROOM_WALLPAPERS.find((w) => w.id === wallpaperId);
      if (!wp) return;
      saveState.decor.roomWallpapers = {
        ...saveState.decor.roomWallpapers,
        [roomId]: wallpaperId,
      };
      burrowMansion.setRoomSurface(
        roomId,
        wp.colorHex,
        ROOM_FLOORINGS.find((f) => f.id === saveState.decor.roomFloorings[roomId])?.colorHex,
      );
      decorAudio.playPlacePop();
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
    setRoomFlooring: (roomId: BurrowRoomId, flooringId: string) => {
      const fl = ROOM_FLOORINGS.find((f) => f.id === flooringId);
      if (!fl) return;
      saveState.decor.roomFloorings = {
        ...saveState.decor.roomFloorings,
        [roomId]: flooringId,
      };
      burrowMansion.setRoomSurface(
        roomId,
        ROOM_WALLPAPERS.find((w) => w.id === saveState.decor.roomWallpapers[roomId])?.colorHex,
        fl.colorHex,
      );
      decorAudio.playPlacePop();
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
    buyShopDecorItem: (itemId: string) => {
      const item = DECOR_CATALOG_BY_ID.get(itemId);
      if (!item || item.foundOnly) return false;
      const needC = item.priceCarrots ?? 0;
      const needG = item.priceGolden ?? 0;
      if (saveState.carrots < needC || saveState.goldenCarrots < needG) return false;
      saveState.carrots -= needC;
      saveState.goldenCarrots -= needG;
      const isFirstTime = !saveState.decor.ownedItemIds.includes(itemId);
      if (isFirstTime) {
        saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, itemId];
      }
      addStoredDecorCount(itemId, 1);
      decorAudio.playBuySparkle();
      if (isFirstTime) {
        emitDecorUnlock(item, 'Burrow Decor Shop', true);
      }
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    earnDecorFromSource: (source: 'orders' | 'fishing' | 'lodge') => {
      const got = awardDecorFromSource(source);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return got;
    },
    grantLodgeKeepsake: (keepsakeId: string) => {
      const isDecorKeepsake = DECOR_LODGE_KEEPSAKES.some((k) => k.id === keepsakeId);
      const isHallKeepsake = LODGE_KEEPSAKES.some((k) => k.id === keepsakeId);
      if (!isDecorKeepsake && !isHallKeepsake) return false;
      let newlyAdded = false;
      if (isDecorKeepsake && !saveState.decor.lodgeKeepsakes.includes(keepsakeId)) {
        saveState.decor.lodgeKeepsakes = [...saveState.decor.lodgeKeepsakes, keepsakeId];
        newlyAdded = true;
      }
      if (
        isHallKeepsake &&
        !saveState.lodge.foundKeepsakes.includes(keepsakeId as LodgeKeepsakeId)
      ) {
        saveState.lodge.foundKeepsakes = [
          ...saveState.lodge.foundKeepsakes,
          keepsakeId as LodgeKeepsakeId,
        ];
        newlyAdded = true;
        grandLodge.syncLodgeSaveVisuals(saveState.lodge);
        lodgeHunt.reconcileRetroactiveRewards(saveState.lodge, lodgeHuntCallbacks);
      }
      grantRandomDecorFind('Grand Hare Lodge', 1, 'lodge');
      if (currentInterior?.id === BURROW_MANSION_ID && activeBurrowRoom === 'trophy_room') {
        syncBurrowDecorForRoom('trophy_room');
      }
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return newlyAdded;
    },
    startDecorPreview: (itemId: string) => {
      if (currentInterior?.id !== BURROW_MANSION_ID) return;
      const item = resolveCatalogItem(itemId);
      if (!item) return;
      if (
        item.foundOnly &&
        !saveState.decor.ownedItemIds.includes(item.id) &&
        getStoredDecorCount(item.id) <= 0
      ) {
        return;
      }
      const rDef = BURROW_ROOMS[activeBurrowRoom];
      const list = ensureRoomFreeList(activeBurrowRoom);
      const variant = item.id === 'plush_sofa' ? (saveState.decor.upgrades?.[item.id] ?? 0) : 0;
      decorSelectedUid = null;
      const spawnX = 0;
      const spawnZ = item.mount === 'w' ? -(rDef.radiusZ - 0.7) : item.mount === 'c' ? -1.4 : -0.6;
      const spawnY = item.mount === 'w' ? 2.65 : 0;
      decorPreviewPlacement = clampPlacementToRoom(
        rDef,
        {
          u: makeDecorUid(),
          i: item.id,
          x: spawnX,
          y: spawnY,
          z: spawnZ,
          r: 0,
          s: 1,
          c: 0,
          v: variant,
          m: item.mount,
        },
        list,
        saveState.decor.snapEnabled !== false,
      );
      decorAudio.playPlacePop();
      syncBurrowDecorForRoom(activeBurrowRoom);
      hudStateVersion += 1;
      pushHudSnapshot(false);
    },
    buyDecorPreview: () => {
      if (currentInterior?.id !== BURROW_MANSION_ID || !decorPreviewPlacement) return false;
      const item = resolveCatalogItem(decorPreviewPlacement.i);
      if (!item) return false;
      const isOwned = saveState.decor.ownedItemIds.includes(item.id);
      const hasStored = getStoredDecorCount(item.id) > 0;
      let spentC = 0;
      let spentG = 0;
      if (!hasStored) {
        if (!item.foundOnly) {
          const needC = item.priceCarrots ?? 0;
          const needG = item.priceGolden ?? 0;
          if (saveState.carrots < needC || saveState.goldenCarrots < needG) {
            emitToast({ kind: 'info', title: 'Need more carrots!', subtitle: `${item.name} costs ${needC || needG}.` });
            return false;
          }
          spentC = needC;
          spentG = needG;
        } else if (!isOwned) {
          return false;
        }
      }
      pushDecorUndo(activeBurrowRoom, -spentC, -spentG);
      if (hasStored) {
        addStoredDecorCount(item.id, -1);
      } else {
        saveState.carrots -= spentC;
        saveState.goldenCarrots -= spentG;
      }
      if (!isOwned) {
        saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, item.id];
        emitDecorUnlock(item, 'Burrow Decor Shop', true);
      }
      const placed = { ...decorPreviewPlacement };
      ensureRoomFreeList(activeBurrowRoom).push(placed);
      decorPreviewPlacement = null;
      decorSelectedUid = placed.u;
      decorAudio.playBuySparkle();
      syncBurrowDecorForRoom(activeBurrowRoom);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    cancelDecorPreview: () => {
      decorPreviewPlacement = null;
      decorAudio.playUndoTick();
      syncBurrowDecorForRoom(currentInterior?.id === BURROW_MANSION_ID ? activeBurrowRoom : null);
      hudStateVersion += 1;
      pushHudSnapshot(false);
    },
    rotateDecorSelected: (deltaDeg: number) => {
      if (currentInterior?.id !== BURROW_MANSION_ID) return;
      if (decorPreviewPlacement) {
        decorPreviewPlacement = { ...decorPreviewPlacement, r: ((decorPreviewPlacement.r + deltaDeg) % 360 + 360) % 360 };
        freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
        pushHudSnapshot(false);
        return;
      }
      const sel = getDecorSelectedObj();
      if (!sel) return;
      pushDecorUndo(activeBurrowRoom);
      sel.r = ((sel.r + deltaDeg) % 360 + 360) % 360;
      syncBurrowDecorForRoom(activeBurrowRoom);
      persistProgress(true);
      pushHudSnapshot(false);
    },
    scaleDecorSelected: (deltaScale: number) => {
      if (currentInterior?.id !== BURROW_MANSION_ID) return;
      const rDef = BURROW_ROOMS[activeBurrowRoom];
      if (decorPreviewPlacement) {
        const ns = THREE.MathUtils.clamp(decorPreviewPlacement.s + deltaScale, DECOR_MIN_SCALE, DECOR_MAX_SCALE);
        decorPreviewPlacement = clampPlacementToRoom(rDef, { ...decorPreviewPlacement, s: ns }, ensureRoomFreeList(activeBurrowRoom), false);
        freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
        pushHudSnapshot(false);
        return;
      }
      const sel = getDecorSelectedObj();
      if (!sel) return;
      pushDecorUndo(activeBurrowRoom);
      const ns = THREE.MathUtils.clamp(sel.s + deltaScale, DECOR_MIN_SCALE, DECOR_MAX_SCALE);
      const clamped = clampPlacementToRoom(rDef, { ...sel, s: ns }, ensureRoomFreeList(activeBurrowRoom), false);
      Object.assign(sel, clamped);
      syncBurrowDecorForRoom(activeBurrowRoom);
      persistProgress(true);
      pushHudSnapshot(false);
    },
    colorDecorSelected: (colorIdx: number) => {
      if (currentInterior?.id !== BURROW_MANSION_ID) return;
      if (decorPreviewPlacement) {
        decorPreviewPlacement = { ...decorPreviewPlacement, c: colorIdx };
        freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
        pushHudSnapshot(false);
        return;
      }
      const sel = getDecorSelectedObj();
      if (!sel) return;
      pushDecorUndo(activeBurrowRoom);
      sel.c = colorIdx;
      syncBurrowDecorForRoom(activeBurrowRoom);
      persistProgress(true);
      pushHudSnapshot(false);
    },
    duplicateDecorSelected: () => {
      if (currentInterior?.id !== BURROW_MANSION_ID) return false;
      const sel = getDecorSelectedObj();
      if (!sel) return false;
      const item = resolveCatalogItem(sel.i);
      if (!item) return false;
      const hasStored = getStoredDecorCount(item.id) > 0;
      if (!hasStored && item.foundOnly) return false;
      const spentC = hasStored ? 0 : (item.priceCarrots ?? 0);
      const spentG = hasStored ? 0 : (item.priceGolden ?? 0);
      if (saveState.carrots < spentC || saveState.goldenCarrots < spentG) return false;
      pushDecorUndo(activeBurrowRoom, -spentC, -spentG);
      if (hasStored) {
        addStoredDecorCount(item.id, -1);
      } else {
        saveState.carrots -= spentC;
        saveState.goldenCarrots -= spentG;
      }
      const rDef = BURROW_ROOMS[activeBurrowRoom];
      const copy = clampPlacementToRoom(
        rDef,
        { ...sel, u: makeDecorUid(), x: sel.x + 1.1, z: sel.z + 0.5, p: undefined },
        ensureRoomFreeList(activeBurrowRoom),
        saveState.decor.snapEnabled !== false,
      );
      ensureRoomFreeList(activeBurrowRoom).push(copy);
      decorSelectedUid = copy.u;
      decorAudio.playBuySparkle();
      syncBurrowDecorForRoom(activeBurrowRoom);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    putAwayDecorSelected: () => {
      if (currentInterior?.id !== BURROW_MANSION_ID || !decorSelectedUid) return;
      const sel = getDecorSelectedObj();
      if (!sel) return;
      pushDecorUndo(activeBurrowRoom);
      const removedUid = sel.u;
      if (!saveState.decor.freePlacements) saveState.decor.freePlacements = {};
      saveState.decor.freePlacements[activeBurrowRoom] = ensureRoomFreeList(activeBurrowRoom)
        .filter((p) => p.u !== removedUid)
        .map((p) => (p.p === removedUid ? { ...p, p: undefined, y: 0, m: 'f' as const } : p));
      if (!saveState.decor.ownedItemIds.includes(sel.i)) {
        saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, sel.i];
      }
      addStoredDecorCount(sel.i, 1);
      decorSelectedUid = null;
      decorAudio.playUndoTick();
      syncBurrowDecorForRoom(activeBurrowRoom);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
    sellDecorSelected: () => {
      if (currentInterior?.id !== BURROW_MANSION_ID || !decorSelectedUid) return;
      const sel = getDecorSelectedObj();
      if (!sel) return;
      const item = resolveCatalogItem(sel.i);
      const otherCopies = item ? countOtherDecorCopies(item.id, activeBurrowRoom, sel.u) : 0;
      const unlockedLv = item ? (saveState.decor.upgrades?.[item.id] ?? 0) : 0;
      const refundUpgradeLv = otherCopies === 0 ? unlockedLv : 0;
      const refund = item
        ? getFullSellRefund(item, refundUpgradeLv)
        : { carrots: 0, goldenCarrots: 0 };
      pushDecorUndo(activeBurrowRoom, refund.carrots, refund.goldenCarrots);
      const removedUid = sel.u;
      if (!saveState.decor.freePlacements) saveState.decor.freePlacements = {};
      saveState.decor.freePlacements[activeBurrowRoom] = ensureRoomFreeList(activeBurrowRoom)
        .filter((p) => p.u !== removedUid)
        .map((p) => (p.p === removedUid ? { ...p, p: undefined, y: 0, m: 'f' as const } : p));
      if (item && refundUpgradeLv > 0 && saveState.decor.upgrades) {
        delete saveState.decor.upgrades[item.id];
      }
      saveState.carrots += refund.carrots;
      saveState.goldenCarrots += refund.goldenCarrots;
      decorSelectedUid = null;
      decorAudio.playSellCoin();
      emitToast({
        kind: 'carrot',
        title: 'Sold for 100% Full Refund!',
        subtitle: `+${refund.carrots} carrots${refund.goldenCarrots ? ` + ${refund.goldenCarrots} Golden` : ''}`,
      });
      syncBurrowDecorForRoom(activeBurrowRoom);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
    upgradeDecorItem: (itemId: string) => {
      const item = resolveCatalogItem(itemId);
      if (!item?.upgrades) return false;
      if (!saveState.decor.upgrades) saveState.decor.upgrades = {};
      const curLv = saveState.decor.upgrades[itemId] ?? 0;
      if (curLv >= 2) return false;
      const nextLv = (curLv + 1) as 1 | 2;
      const upg = item.upgrades[nextLv];
      const needC = upg.priceCarrots ?? 0;
      const needG = upg.priceGolden ?? 0;
      if (saveState.carrots < needC || saveState.goldenCarrots < needG) return false;
      if (currentInterior?.id === BURROW_MANSION_ID) {
        pushDecorUndo(activeBurrowRoom, -needC, -needG);
      }
      saveState.carrots -= needC;
      saveState.goldenCarrots -= needG;
      saveState.decor.upgrades[itemId] = nextLv;
      const sel = getDecorSelectedObj();
      if (sel && sel.i === itemId) sel.v = nextLv;
      decorAudio.playUpgradeFanfare();
      emitToast({ kind: 'quest', title: `Upgraded to ${upg.name}!`, subtitle: upg.tagline });
      syncBurrowDecorForRoom(currentInterior?.id === BURROW_MANSION_ID ? activeBurrowRoom : null);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return true;
    },
    setDecorItemVariant: (itemId: string, level: 0 | 1 | 2) => {
      const maxLv = saveState.decor.upgrades?.[itemId] ?? 0;
      const safeLv = Math.min(level, maxLv) as 0 | 1 | 2;
      const sel = getDecorSelectedObj();
      if (sel && sel.i === itemId) {
        if (currentInterior?.id === BURROW_MANSION_ID) {
          pushDecorUndo(activeBurrowRoom);
        }
        sel.v = safeLv;
        decorAudio.playPlacePop();
        syncBurrowDecorForRoom(currentInterior?.id === BURROW_MANSION_ID ? activeBurrowRoom : null);
        hudStateVersion += 1;
        persistProgress(true);
        pushHudSnapshot(false);
      }
    },
    triggerSelectedDecorFun: () => {
      const sel = getDecorSelectedObj();
      if (!sel) return;
      const item = resolveCatalogItem(sel.i);
      if (!item?.fun) return;
      freeDecor.triggerFun(sel.u, 1.45);
      decorAudio.playFun(item.fun.sound);
      emitToast({ kind: 'discovery', title: item.name, subtitle: item.fun.toastLine });
    },
    undoDecor: () => {
      const snap = decorUndoStack[decorUndoStack.length - 1];
      if (!snap) return;
      if (
        (snap.carrotsDelta > 0 && saveState.carrots < snap.carrotsDelta) ||
        (snap.goldenCarrotsDelta > 0 && saveState.goldenCarrots < snap.goldenCarrotsDelta)
      ) {
        emitToast({
          kind: 'info',
          title: 'Cannot undo sale',
          subtitle: 'The refunded carrots were already spent!',
        });
        return;
      }
      decorUndoStack.pop();
      saveState.carrots = Math.max(0, saveState.carrots - snap.carrotsDelta);
      saveState.goldenCarrots = Math.max(0, saveState.goldenCarrots - snap.goldenCarrotsDelta);
      if (!saveState.decor.freePlacements) saveState.decor.freePlacements = {};
      saveState.decor.freePlacements[snap.roomId] = snap.list.map((p) => ({ ...p }));
      saveState.decor.storedCounts = { ...snap.storedCounts };
      saveState.decor.upgrades = { ...snap.upgrades };
      saveState.decor.ownedItemIds = [...snap.ownedItemIds];
      decorSelectedUid = null;
      decorAudio.playUndoTick();
      syncBurrowDecorForRoom(currentInterior?.id === BURROW_MANSION_ID ? activeBurrowRoom : null);
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
    toggleDecorSnap: () => {
      saveState.decor.snapEnabled = !(saveState.decor.snapEnabled !== false);
      decorAudio.playUndoTick();
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
    selectDecorUid: (uid: string | null) => {
      decorSelectedUid = uid;
      freeDecor.updateSelectionAndPreview(decorSelectedUid, decorPreviewPlacement);
      pushHudSnapshot(false);
    },
    orbitDecorCamera: (deltaYawDeg: number) => {
      if (!decorMode || currentInterior?.id !== BURROW_MANSION_ID) return;
      decorCamYaw += THREE.MathUtils.degToRad(deltaYawDeg);
      decorAudio.playUndoTick();
    },
    openMysteryCrate: () => {
      if (saveState.carrots < MYSTERY_CRATE_COST_CARROTS) {
        return { ok: false, reason: `Need ${MYSTERY_CRATE_COST_CARROTS - saveState.carrots} more carrots!` };
      }
      saveState.carrots -= MYSTERY_CRATE_COST_CARROTS;
      const roll = rollUnownedDecorFind(
        saveState.decor.ownedItemIds,
        saveState.decor.findsWithoutSilly ?? 0,
      );
      saveState.decor.findsWithoutSilly = roll.nextFindsWithoutSilly;
      decorAudio.playCrateOpen();
      if (!roll.item) {
        const bonusCarrots = 60;
        saveState.carrots += bonusCarrots;
        hudStateVersion += 1;
        persistProgress(true);
        pushHudSnapshot(false);
        return { ok: true, bonusCarrots };
      }
      saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, roll.item.id];
      addStoredDecorCount(roll.item.id, 1);
      if (callbacks.onDecorUnlock) {
        emitDecorUnlock(roll.item, 'Mystery Crate', true, roll.wasPityGuaranteed);
      } else {
        emitToast({
          kind: 'discovery',
          title: `Mystery Crate: ${roll.item.name}!`,
          subtitle: `${DECOR_TIERS[roll.item.tier].label}${roll.wasPityGuaranteed ? ' · Silly+ Pity Guarantee!' : ''}`,
        });
      }
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
      return {
        ok: true,
        itemId: roll.item.id,
        wasPity: roll.wasPityGuaranteed && isSillyOrHigher(roll.item.tier),
      };
    },
    claimCraftStudioReward: (payload) => {
      bunny.triggerActionAnim('wish');
      bunnyAudio.playCrystalChime();
      saveState.carrots += payload.carrots;
      if (payload.goldenCarrots > 0) {
        saveState.goldenCarrots += payload.goldenCarrots;
      }
      awardScore(55 + payload.stars * 25);

      const item = DECOR_CATALOG_BY_ID.get(payload.unlockDecorId);
      const alreadyOwned = saveState.decor.ownedItemIds.includes(payload.unlockDecorId);
      const earnedXp = alreadyOwned ? Math.max(12, Math.round(payload.xp * 0.45)) : payload.xp;
      awardXp(earnedXp, true);

      if (item && !alreadyOwned) {
        saveState.decor.ownedItemIds = [...saveState.decor.ownedItemIds, item.id];
        addStoredDecorCount(item.id, 1);
        emitDecorUnlock(item, 'Craft Studio Workshop', true);
      } else {
        if (item) {
          addStoredDecorCount(item.id, 1);
        }
        emitToast({
          kind: 'quest',
          title: `Crafted ${payload.recipeName}!`,
          subtitle: `+${payload.carrots} Carrots${payload.goldenCarrots ? ` · +${payload.goldenCarrots} Golden Carrot` : ''} · +${earnedXp} XP`,
        });
      }
      hudStateVersion += 1;
      persistProgress(true);
      pushHudSnapshot(false);
    },
    getDecorStats: () => freeDecor.getStats(),
    dispose: () => {
      disposed = true;
      stopLoop();
      if (orientationResizeRaf) {
        cancelAnimationFrame(orientationResizeRaf);
        orientationResizeRaf = 0;
      }
      clearTimeout(welcomeBackTimer);
      // Save position locally on unmount without triggering spurious Firestore writes
      saveState.playerPos = {
        x: Number(playerPos.x.toFixed(2)),
        y: Number(playerPos.y.toFixed(2)),
        z: Number(playerPos.z.toFixed(2)),
      };
      saveState.playerYaw = Number(playerYaw.toFixed(3));
      saveState.cameraYaw = Number(cameraYaw.toFixed(3));
      saveState.lastSavedAt = saveGameData(saveState);

      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('touchstart', onTouchStart);
      renderer.domElement.removeEventListener('touchmove', onTouchMove);
      renderer.domElement.removeEventListener('touchend', onTouchEnd);
      renderer.domElement.removeEventListener('touchcancel', onTouchEnd);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      bunny.dispose();
      npcs.dispose();
      babyBunnies.dispose();
      farmMiniGames.dispose();
      coursesAndCorn.dispose();
      costumeBubbles.dispose();
      reactiveWorld.dispose();
      villageProjects.dispose();
      burrowGarden.dispose();
      boatsSystem.dispose();
      fishingVisuals.dispose();
      themedCars.dispose();
      riverWorld.dispose();
      worldEvents.dispose();
      collectibles.dispose();
      interiors.dispose();
      grandLodge.dispose();
      lodgeHunt.dispose();
      lodgeRoomsExtra.dispose();
      outdoorPerf.dispose();
      burrowMansion.dispose();
      freeDecor.dispose();
      seasonalDecor.dispose();
      worldEnv.dispose();
      materials.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
