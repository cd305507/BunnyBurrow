import type { BedtimeSaveState } from './burrowBedtime/progress';
import type { ActiveFarmMiniGameHud } from './farmMiniGames';

export type RegionId = 'village' | 'meadows' | 'woods' | 'ridge' | 'orchard' | 'mountain';

export type FurColorId =
  | 'cream'
  | 'cinnamon'
  | 'pebble'
  | 'charcoal'
  | 'espresso'
  | 'honey'
  | 'snowdrop'
  | 'lilac'
  | 'peach';

export type EarStyleId = 'upright' | 'perky' | 'lop' | 'relaxed';

export type ScarfColorId =
  | 'none'
  | 'clover'
  | 'berry'
  | 'sunflower'
  | 'sky'
  | 'lavender'
  | 'coral'
  | 'obsidian'
  | 'sunbeam'
  | 'knit_stripe'
  | 'polka_dot'
  | 'candy_cane'
  | 'tinsel_garland'
  | 'hanukkah_scarf'
  | 'kwanzaa_scarf'
  | 'bacon_scarf'
  | 'rainbow_boa'
  | 'carrot_bowtie';

export type HatStyleId =
  | 'none'
  | 'straw'
  | 'beret'
  | 'flower_crown'
  | 'bandana'
  | 'acorn_cap'
  | 'wizard'
  | 'mushroom_cap'
  | 'captain_hat'
  | 'santa_hat'
  | 'xmas_tree_hat'
  | 'reindeer_antlers'
  | 'snowflake_crown'
  | 'chef_toque'
  | 'angler_hat'
  | 'hanukkah_kippah'
  | 'kwanzaa_kufi'
  | 'frog_hood'
  | 'rubber_duck_hat'
  | 'pancake_hat'
  | 'dino_crown'
  | 'propeller_cap'
  | 'carrot_top_hat';

export type EarAccessoryId =
  | 'none'
  | 'ribbon_bows'
  | 'ear_daisy'
  | 'earmuffs'
  | 'tiny_butterflies'
  | 'jingle_bells'
  | 'mini_sprouts';

export type PackStyleId =
  | 'explorer'
  | 'mushroom'
  | 'honey'
  | 'picnic_basket'
  | 'leaf_backpack'
  | 'gift_box'
  | 'fishing_creel'
  | 'turtle_shell'
  | 'strawberry_bag'
  | 'rocket_pack'
  | 'none';

export type GlassesStyleId =
  | 'none'
  | 'nye_2027'
  | 'round_specs'
  | 'star_shades'
  | 'heart_glasses'
  | 'star_holiday'
  | 'monocle'
  | 'pixel_shades'
  | 'googly_glasses';

export type OutfitStyleId =
  | 'none'
  | 'nye_tuxedo'
  | 'nye_sequin_gown'
  | 'nye_firework_sweater'
  | 'ugly_xmas'
  | 'cozy_cardigan'
  | 'denim_overalls'
  | 'frost_parka'
  | 'starlight_cloak'
  | 'hanukkah_festive'
  | 'kwanzaa_kente'
  | 'frog_raincoat'
  | 'bee_costume'
  | 'dino_onesie'
  | 'strawberry_dress'
  | 'chef_apron'
  | 'disco_jacket'
  | 'lodge_alpine';

export type EyeColorId = 'espresso' | 'amber' | 'emerald' | 'sky';

export interface BunnyAppearance {
  furColor: FurColorId;
  earStyle: EarStyleId;
  scarfColor: ScarfColorId;
  hatStyle: HatStyleId;
  earAccessory?: EarAccessoryId;
  packStyle: PackStyleId;
  glasses?: GlassesStyleId;
  outfit?: OutfitStyleId;
  eyeColor: EyeColorId;
}

export type ControlScheme = 'auto' | 'touch' | 'keyboard';

export interface GameSettings {
  soundEnabled: boolean;
  ambienceEnabled: boolean;
  volume: number; // 0 - 1
  mouseSensitivity: number; // 0.5 - 2.0
  invertY: boolean;
  controlScheme: ControlScheme;
}

export type CollectibleType =
  | 'carrot'
  | 'golden_carrot'
  | 'clover'
  | 'berry'
  | 'mushroom'
  | 'apple';

export interface CollectibleDef {
  id: string;
  type: CollectibleType;
  x: number;
  z: number;
  yOffset?: number;
  region: RegionId;
  interiorId?: string;
}

export interface LandmarkDef {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  z: number;
  radius: number;
  xpReward: number;
  description: string;
  interactHint?: string;
}

export interface QuestCost {
  carrots?: number;
  goldenCarrots?: number;
  clovers?: number;
  berries?: number;
  mushrooms?: number;
  apples?: number;
}

export type BunnyActionAnimKind =
  | 'bake'
  | 'garden'
  | 'brew'
  | 'feast'
  | 'restock'
  | 'wish'
  | 'ring'
  | 'mill'
  | 'stargaze';

export interface CountrysideQuestDef {
  id: string;
  title: string;
  stationName: string;
  actionLabel: string;
  animKind: BunnyActionAnimKind;
  xpReward: number;
  scoreReward: number;
  cost: QuestCost;
  targetX: number;
  targetZ: number;
  interiorId?: string;
  landmarkId?: string;
  stationX?: number;
  stationZ?: number;
  minRescuedBabies?: number;
  autoCompleteOnBabies?: number;
  autoCompleteOnCostumes?: number;
  completionMessage: string;
}

export interface CountrysideOrder {
  id: string;
  seedIndex: number;
  title: string;
  requester: string;
  cost: QuestCost;
  xpReward: number;
  scoreReward: number;
}

export interface TrialCourseDef {
  id: string;
  name: string;
  region: RegionId;
  startX: number;
  startZ: number;
  timeLimitSec: number;
  xpReward: number;
  scoreReward: number;
  rings: Array<{ x: number; z: number; yOffset: number }>;
}

export interface ActiveTrialState {
  courseId: string;
  name: string;
  timeLeft: number;
  elapsed: number;
  ringsCollected: number;
  totalRings: number;
  nextRingDist?: number;
  nextRingArrowDeg?: number;
}

export type VillageProjectId =
  | 'bunny_playground'
  | 'bakery_patio'
  | 'butterfly_garden'
  | 'wishing_fountain'
  | 'lantern_promenade'
  | 'burrow_makeover'
  | 'meadow_bandstand'
  | 'riverside_gazebo'
  | 'orchard_cider_press'
  | 'starlight_pavilion';

export interface BrigadeUpgrades {
  volley: number; // 0..5 faster fire rate
  power: number; // 0..5 stronger carrot shots
  recruits: number; // 0..5 (+1 starting bunny each)
  // Road progress. It lives in here because firestore.rules rejects new top-level save fields.
  roadCleared?: number; // highest level won, 0..300
}

export type BrigadeUpgradeKey = 'volley' | 'power' | 'recruits';

export interface ActiveHideAndSeekState {
  region: RegionId;
  regionName: string;
  centerX: number;
  centerZ: number;
  foundIds: string[];
  totalCount: number;
  timeLeft: number;
  hiderNames: string[];
  clue: string;
}

export type WorldEventKind = 'golden_shower' | 'firefly_catch' | 'merchant_wagon';

export interface ActiveWorldEventState {
  id: string;
  kind: WorldEventKind;
  title: string;
  subtitle: string;
  region: RegionId;
  regionName: string;
  x: number;
  z: number;
  timeLeft: number;
  progress: number;
  target: number;
}

export type GardenSeedId = 'clover' | 'carrot' | 'berry' | 'sunflower' | 'golden_carrot';

export interface GardenSeedDef {
  id: GardenSeedId;
  name: string;
  shortName: string;
  costCarrots: number | null; // null = quest-only rare seed
  growDurationSec: number; // Real-time growth in seconds (2–5 min)
  unlockGardenLevel: number;
  yieldLabel: string;
  xpReward: number;
  description: string;
  accentHex: string;
}

export const GARDEN_PATCH_UNLOCK_COST = 150; // Carrots to unlock +3 patches (up to 12)
export const GARDEN_MAX_PATCHES = 12;

export const GARDEN_SEEDS: Record<GardenSeedId, GardenSeedDef> = {
  clover: {
    id: 'clover',
    name: 'Lucky Clover Seeds',
    shortName: 'Clover',
    costCarrots: 3,
    growDurationSec: 120, // 2 min real time
    unlockGardenLevel: 1,
    yieldLabel: '1 Lucky Clover',
    xpReward: 12,
    description: 'Fast-growing 4-leaf clover used in Poppy’s quests & orders.',
    accentHex: '#22c55e',
  },
  carrot: {
    id: 'carrot',
    name: 'Crisp Carrot Seeds',
    shortName: 'Carrot',
    costCarrots: 5,
    growDurationSec: 150, // 2.5 min real time
    unlockGardenLevel: 1,
    yieldLabel: '3–5 Carrots',
    xpReward: 15,
    description: 'Sweet burrow carrots that sprout in a plump bundle.',
    accentHex: '#f97316',
  },
  berry: {
    id: 'berry',
    name: 'Wild Berry Bush Seeds',
    shortName: 'Wild Berry',
    costCarrots: 8,
    growDurationSec: 180, // 3 min real time
    unlockGardenLevel: 2,
    yieldLabel: '3 Wild Berries',
    xpReward: 20,
    description: 'Unlocks at Garden Lv 2. Harvests Wild Berries straight into your Backpack for orders, quests & Pippin!',
    accentHex: '#e11d64',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Giant Sunflower Seeds',
    shortName: 'Sunflower',
    costCarrots: 15,
    growDurationSec: 240, // 4 min real time
    unlockGardenLevel: 3,
    yieldLabel: '+22 Carrots + 30 XP',
    xpReward: 30,
    description: 'Unlocks at Garden Lv 3. Harvest for +22 Carrots & 30 XP, or leave a full garden of blooms for +1 Bunny Brigade squad!',
    accentHex: '#eab308',
  },
  golden_carrot: {
    id: 'golden_carrot',
    name: 'Golden Carrot Seed',
    shortName: 'Golden Carrot',
    costCarrots: null, // Rare quest reward only
    growDurationSec: 300, // 5 min real time
    unlockGardenLevel: 1,
    yieldLabel: '1 Golden Carrot',
    xpReward: 55,
    description: 'Rare shimmering seed earned from garden quests. Yields a Golden Carrot!',
    accentHex: '#f59e0b',
  },
};

export interface GardenPatchState {
  id: number; // 0..11
  seed: GardenSeedId | null;
  plantedAt: number; // Unix timestamp ms (0 when empty)
  watered: boolean;
}

export interface GardenSaveState {
  unlockedPatches: number; // 6, 9, or 12
  patches: GardenPatchState[];
  seeds: Record<GardenSeedId, number>;
  totalHarvests: number;
  giantHarvests: number;
  bestCropLabel: string;
  plantedFirstCarrot: boolean;
}

export interface GardenLevelInfo {
  level: number;
  title: string;
  harvestsInLevel: number;
  harvestsForNext: number;
  nextUnlockLabel: string | null;
  progress: number;
}

export function getGardenLevelInfo(totalHarvests: number): GardenLevelInfo {
  const safe = Math.max(0, Math.floor(totalHarvests));
  // Lv 1: 0-2, Lv 2: 3-5 (Berries), Lv 3: 6-9 (Sunflowers), Lv 4: 10-14, Lv 5+: 15+ (Scarecrow)
  const thresholds = [0, 3, 6, 10, 15, 25, 40, 60];
  let level = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (safe >= thresholds[i]) level = i + 1;
  }
  const curBase = thresholds[Math.min(level - 1, thresholds.length - 1)];
  const nextReq = thresholds[Math.min(level, thresholds.length - 1)];
  const span = Math.max(1, nextReq - curBase);
  const inLvl = Math.max(0, safe - curBase);
  const titles = [
    'Sprout Tender',
    'Berry Planter',
    'Sunflower Keeper',
    'Meadow Botanist',
    'Scarecrow Master',
    'Golden Harvester',
    'Grand Burrow Gardener',
    'Valley Flora Legend',
  ];
  const nextUnlockLabel =
    level < 2
      ? 'Lv 2: Unlock Berry Bush Seeds'
      : level < 3
        ? 'Lv 3: Unlock Sunflower Seeds'
        : level < 5
          ? 'Lv 5: Unlock Cozy Bunny Scarecrow'
          : null;
  return {
    level,
    title: titles[Math.min(level - 1, titles.length - 1)],
    harvestsInLevel: inLvl,
    harvestsForNext: level >= thresholds.length ? span : span,
    nextUnlockLabel,
    progress: level >= thresholds.length ? 1 : Math.min(1, inLvl / span),
  };
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  region: RegionId;
  appearance: BunnyAppearance;
  waypoints: Array<{ x: number; z: number }>;
  gift: QuestCost;
  giftLabel: string;
  greetings: string[];
  friendLines: string[];
}

export interface NpcMapPosition {
  id: string;
  name: string;
  role: string;
  x: number;
  z: number;
  furColor: FurColorId;
}

export interface ActiveNpcChat {
  npcId: string;
  name: string;
  role: string;
  appearance: BunnyAppearance;
  message: string;
  giftNote?: string;
  isFirstMeeting: boolean;
  isBaby?: boolean;
  personality?: string;
}

export type BabyDifficulty = 'easy' | 'medium' | 'hard';

export interface BabyBunnyDef {
  id: string;
  name: string;
  personality: string;
  thankYouLine: string;
  region: RegionId;
  difficulty: BabyDifficulty;
  spotHint: string;
  x: number;
  z: number;
  yOffset?: number;
  furColor: FurColorId;
  scarfColor: Exclude<ScarfColorId, 'none'>;
}

export interface BabyMapState {
  id: string;
  name: string;
  region: RegionId;
  x: number;
  z: number;
  rescued: boolean;
  discoveredNear: boolean;
  furColor: FurColorId;
  scarfColor: Exclude<ScarfColorId, 'none'>;
}

export interface TrailPoint {
  x: number;
  z: number;
}

export interface TrackedGoalInfo {
  id: string;
  title: string;
  subtitle: string;
  x: number;
  z: number;
  distance: number;
  angleDiffRad: number; // Relative to camera forward so arrow points straight ahead when 0
  readyToComplete: boolean;
}

export type BoatTypeId = 'leaf' | 'walnut' | 'lilypad' | 'canoe' | 'carrot_speedboat' | 'carrot_cruiser';

export type ThemedCarId =
  | 'carrot_roadster'
  | 'acorn_buggy'
  | 'strawberry_coupe'
  | 'toadstool_van'
  | 'clover_kart'
  | 'pumpkin_cruiser';
export type BoatPaintId =
  | 'natural'
  | 'sunset'
  | 'ocean'
  | 'berry'
  | 'mint'
  | 'gold'
  | 'lavender'
  | 'coral'
  | 'midnight';
export type BoatFlagId =
  | 'none'
  | 'carrot'
  | 'clover'
  | 'bunny_pirate'
  | 'starlight'
  | 'checkered'
  | 'rainbow'
  | 'acorn';
export type BoatDecorId = 'none' | 'garland' | 'lantern' | 'umbrella' | 'pinwheel' | 'bubbles';

export interface RiverRaceGhostSample {
  t: number;
  x: number;
  z: number;
  yaw: number;
}

export interface BoatingSaveState {
  unlockedBoats: BoatTypeId[];
  favoriteBoat: BoatTypeId;
  paintColor: BoatPaintId;
  flagStyle: BoatFlagId;
  decorStyle: BoatDecorId;
  unlockedPaints: BoatPaintId[];
  unlockedFlags: BoatFlagId[];
  unlockedDecors: BoatDecorId[];
  completedRingTrails: string[];
  openedChests: string[];
  bestRiverRaceTime: number | null;
  bestRiverRaceGhost: RiverRaceGhostSample[];
  completedRiverQuests: string[];
  islandBabyRescued: boolean;
}

export interface ActiveBoatHudState {
  boatId: string;
  boatType: BoatTypeId;
  boatName: string;
  speedKmh: number;
  isBoosting: boolean;
  boostCharge: number; // 0..1
  canBoost: boolean;
  canHopOut: boolean;
  inRapids: boolean;
  passengerCount: number;
  bigAirTimer: number;
  bigAirXp: number;
}

export interface ActiveRiverRaceState {
  elapsed: number;
  checkpointsPassed: number;
  totalCheckpoints: number;
  bestTime: number | null;
}

export interface ActivePieFerryState {
  timeLeft: number;
  maxTime: number;
  targetX: number;
  targetZ: number;
}

export type FishingRodId = 'twig_rod' | 'bamboo_rod' | 'starlight_rod';
export type FishingBaitId = 'none' | 'clover_crumb' | 'berry_lure' | 'starlight_spinner';
export type FishRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'surprise';

export interface FishSpeciesRecord {
  count: number;
  bestSizeCm: number;
  firstCaughtAt: number;
}

export interface FishingSaveState {
  hasRod: boolean;
  unlockedRods: FishingRodId[];
  equippedRod: FishingRodId;
  baitCounts: Record<Exclude<FishingBaitId, 'none'>, number>;
  selectedBait: FishingBaitId;
  records: Record<string, FishSpeciesRecord>;
  totalCaught: number;
  totalReleased: number;
  hotspotCatches: number;
  completedGoals: string[];
  tutorialSeen: boolean;
}

export type FishingPhase =
  | 'ready'
  | 'charging'
  | 'casting'
  | 'waiting'
  | 'bite'
  | 'reeling'
  | 'caught';

export interface FishingCatchResult {
  speciesId: string;
  name: string;
  rarity: FishRarity;
  sizeCm: number;
  sizeTier: 'Small' | 'Standard' | 'Big' | 'Trophy!';
  isNewSpecies: boolean;
  isNewRecord: boolean;
  inHotspot: boolean;
  perfectHook: boolean;
  waterBody: 'river' | 'pond' | 'pinecrest_lake' | 'sunbeam_lake';
  xpEarned: number;
  carrotsEarned: number;
  goldenCarrotsEarned: number;
  cloversEarned: number;
}

export interface ActiveFishingState {
  phase: FishingPhase;
  waterBody: 'river' | 'pond' | 'pinecrest_lake' | 'sunbeam_lake';
  waterLabel: string;
  charge: number; // 0..1 cast power
  aimInWater: boolean;
  aimInHotspot: boolean;
  aimDistance: number;
  maxCastRange: number;
  inHotspot: boolean;
  nibblePulse: number; // increments on each gentle nibble cue
  biteTimeLeft: number; // seconds left in forgiving hook window
  biteWindow: number;
  perfectHook: boolean;
  reelProgress: number; // 0..1
  reelTension: number; // 0..1 (position along the curved gauge)
  greenZoneMin: number; // 0..1 start of green reeling sweet spot
  greenZoneMax: number; // 0..1 end of green reeling sweet spot
  inGreenZone: boolean; // true when pointer is inside the green zone
  fishThrashing: boolean;
  isReelingHeld: boolean;
  fishFightStyle: 'gentle' | 'darter' | 'heavy';
  statusMessage: string | null;
  biggerFishDirection: 'left' | 'right' | 'ahead' | 'hotspot_locked' | 'none';
  biggerFishLabel: string;
  biggerFishDistance: number | null;
  equippedRod: FishingRodId;
  selectedBait: FishingBaitId;
  baitRemaining: number;
  pendingCatch: FishingCatchResult | null;
}

export interface FishingHotspotMapPin {
  id: string;
  x: number;
  z: number;
  waterBody: 'river' | 'pond' | 'pinecrest_lake' | 'sunbeam_lake';
}

export type BurrowRoomId =
  | 'grand_hall'
  | 'bedroom'
  | 'kitchen'
  | 'living_room'
  | 'sunroom'
  | 'library'
  | 'craft_studio'
  | 'trophy_room'
  | 'treehouse_loft';

export type BurrowDiggableRoomId =
  | 'sunroom'
  | 'library'
  | 'craft_studio'
  | 'trophy_room'
  | 'treehouse_loft';

export interface BurrowSaveData {
  dugRooms: BurrowDiggableRoomId[];
}

export type DecorSetId = 'cozy_cottage' | 'mountain_lodge' | 'garden_party' | 'starry_night';

export type DecorSlotType =
  | 'bed'
  | 'seating'
  | 'table'
  | 'rug'
  | 'lamp'
  | 'wall_art'
  | 'shelf'
  | 'plant'
  | 'window'
  | 'hanging'
  | 'tabletop'
  | 'special';

export type DecorTier = 'cozy' | 'fancy' | 'silly' | 'ridiculous' | 'unhinged';

export type DecorRoomTag =
  | 'bedroom'
  | 'kitchen'
  | 'living_room'
  | 'bathroom'
  | 'garden'
  | 'anything';

export type DecorTypeTag =
  | 'seating'
  | 'beds'
  | 'tables'
  | 'lights'
  | 'plants'
  | 'wall'
  | 'ceiling'
  | 'rugs'
  | 'clutter'
  | 'weird';

/** Mount surface: 'f'=floor, 'w'=wall, 'c'=ceiling, 'o'=stacked on another object. */
export type DecorMount = 'f' | 'w' | 'c' | 'o';

/** Ultra-compact placement record (~65-85 bytes each; 80 items ≈ 5.5 KB). */
export interface FreeDecorPlacement {
  /** Short unique instance id */
  u: string;
  /** Catalog item id */
  i: string;
  /** Local room X */
  x: number;
  /** Local room Y */
  y: number;
  /** Local room Z */
  z: number;
  /** Yaw rotation in degrees (0..359) */
  r: number;
  /** Uniform scale (0.45..2.4) */
  s: number;
  /** Free color swatch index */
  c?: number;
  /** Active visual upgrade level (0=Normal, 1=Fancy, 2=Ridiculous) */
  v?: number;
  /** Optional parent instance uid (moving a parent moves all children stacked on it) */
  p?: string;
  /** Mount surface ('f'|'w'|'c'|'o') */
  m?: DecorMount;
}

export interface DecorSaveData {
  ownedItemIds: string[];
  /** Legacy fixed-spot map preserved only for safe migration of older saves */
  placements: Partial<Record<BurrowRoomId, Record<string, string>>>;
  /** New free-form placements per room */
  freePlacements?: Partial<Record<BurrowRoomId, FreeDecorPlacement[]>>;
  /** Max unlocked upgrade tier (0..2) per itemId */
  upgrades?: Record<string, number>;
  /** Extra owned unplaced copies in storage per itemId */
  storedCounts?: Record<string, number>;
  /** Pity counter: after 8 finds without Silly+, next find guarantees Silly+ */
  findsWithoutSilly?: number;
  /** Timestamp per land chestId when it last granted a decor item chance (24h refill) */
  chestRefillAt?: Record<string, number>;
  /** Gentle grid/angle snap preference */
  snapEnabled?: boolean;
  roomWallpapers: Partial<Record<BurrowRoomId, string>>;
  roomFloorings: Partial<Record<BurrowRoomId, string>>;
  lodgeKeepsakes: string[];
  claimedSetBonuses: DecorSetId[];
}

export type LodgeKeepsakeId =
  | 'pinecone_brooch'
  | 'brass_compass'
  | 'hearth_teacup'
  | 'alpine_snowglobe'
  | 'copper_ladle'
  | 'velvet_bookmark'
  | 'patchwork_charm'
  | 'cellar_lantern';

export type LodgeHuntCarrotId =
  | 'cellar'
  | 'balcony'
  | 'keepsakes'
  | 'lanterns'
  | 'kitchen'
  | 'slippers';

export interface LodgeKeepsakeDef {
  id: LodgeKeepsakeId;
  name: string;
  accentHex: string;
}

export const LODGE_KEEPSAKES: LodgeKeepsakeDef[] = [
  { id: 'pinecone_brooch', name: 'Pinecone Brooch', accentHex: '#c98a4a' },
  { id: 'brass_compass', name: 'Brass Compass', accentHex: '#e2b84c' },
  { id: 'hearth_teacup', name: 'Hearth Teacup', accentHex: '#e6b89c' },
  { id: 'alpine_snowglobe', name: 'Alpine Snowglobe', accentHex: '#9ad4f5' },
  { id: 'copper_ladle', name: 'Copper Ladle', accentHex: '#d97b43' },
  { id: 'velvet_bookmark', name: 'Velvet Bookmark', accentHex: '#c94c6a' },
  { id: 'patchwork_charm', name: 'Patchwork Charm', accentHex: '#89b87c' },
  { id: 'cellar_lantern', name: 'Cellar Lantern', accentHex: '#ffd166' },
];

export const LODGE_ALPINE_OUTFIT_UNLOCK_KEY = 'outfit:lodge_alpine';

export interface LodgeSaveState {
  foundKeepsakes: LodgeKeepsakeId[];
  spotCooldowns: Record<string, number>;
  cellarGoldenCarrotFound: boolean;
  huntCarrots: LodgeHuntCarrotId[];
  litLanterns: string[];
  foundSlippers: string[];
  roomTreasures: Record<string, string[]>;
  completedRoomChallenges: string[];
  discoveredRooms: string[];
}

export interface LodgeHuntHudState {
  mode: 'kitchen_rush' | 'slippers' | 'room_challenge';
  title: string;
  progressText: string;
  detail: string;
  timeText?: string;
}

export interface SaveData {
  version: number;
  slotId: string;
  slotName: string;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  cameraYaw: number;
  score: number;
  level: number;
  xp: number;
  carrots: number;
  goldenCarrots: number;
  clovers: number;
  berries: number;
  mushrooms: number;
  apples: number;
  ordersCompleted: number;
  trialsCompleted: number;
  collectedIds: string[];
  discoveredLandmarks: string[];
  completedQuests: string[];
  bouncedMushrooms: string[];
  befriendedNpcs: string[];
  rescuedBabies: string[];
  unlockedCostumes: string[];
  brigadeBestScore: number;
  builtProjects: VillageProjectId[];
  projectLevels: Record<string, number>;
  openedLandChests: string[];
  brigadeUpgrades: BrigadeUpgrades;
  hideAndSeekWins: number;
  eventsCompleted: number;
  garden: GardenSaveState;
  boating: BoatingSaveState;
  fishing: FishingSaveState;
  lodge: LodgeSaveState;
  burrow: BurrowSaveData;
  decor: DecorSaveData;
  bedtime: BedtimeSaveState;
  exploredCells: string[];
  trailPoints: TrailPoint[];
  activeOrder: CountrysideOrder | null;
  bestTrialTimes: Record<string, number>;
  carUpgrades: Record<ThemedCarId, number>;
  trackedGoalId: string | null;
  appearance: BunnyAppearance;
  settings: GameSettings;
  lastSavedAt: number;
}

export interface CloudSaveSlotMeta {
  slotId: string;
  slotName: string;
  score: number;
  level: number;
  xp: number;
  regionName: string;
  carrots: number;
  clovers: number;
  completedQuestsCount: number;
  furColor: FurColorId;
  updatedAtMs: number;
  saveData: SaveData;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  accountHandle: string;
  photoURL: string;
  score: number;
  level: number;
  levelTitle: string;
  totalClovers: number;
  questsCompleted: number;
  trialsCompleted: number;
  furColor: string;
  activeSlotName: string;
  isOnline: boolean;
  updatedAtMs: number;
}

export interface HudToast {
  id: string;
  kind:
    | 'xp'
    | 'carrot'
    | 'golden'
    | 'clover'
    | 'berry'
    | 'mushroom'
    | 'apple'
    | 'discovery'
    | 'level'
    | 'quest'
    | 'trial'
    | 'rescue'
    | 'costume'
    | 'fish'
    | 'info';
  title: string;
  subtitle?: string;
  lines?: string[];
  sticky?: boolean;
  createdAt: number;
}

export type CostumeCategory = 'outfit' | 'hat' | 'ear' | 'scarf' | 'pack' | 'glasses';

export interface CostumeUnlockEvent {
  id: string;
  category: CostumeCategory;
  categoryLabel: string;
  itemId: string;
  itemName: string;
  regionName: string;
  totalUnlocked: number;
  totalBubbles: number;
  createdAt: number;
}

export interface DecorUnlockEvent {
  id: string;
  itemId: string;
  itemName: string;
  tier: 'cozy' | 'fancy' | 'silly' | 'ridiculous' | 'unhinged';
  tierLabel: string;
  sourceLabel: string;
  hint?: string;
  totalOwned: number;
  totalCatalog: number;
  isFirstTime: boolean;
  wasPityGuaranteed?: boolean;
  createdAt: number;
}

export interface LevelInfo {
  level: number;
  title: string;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progress: number;
}

export interface NearbyInteractable {
  id: string;
  kind:
    | 'landmark'
    | 'quest'
    | 'enter_house'
    | 'exit_house'
    | 'trial'
    | 'order_board'
    | 'regrow'
    | 'npc'
    | 'baby_rescue'
    | 'village_baby'
    | 'brigade_post'
    | 'hop_run_booth'
    | 'hare_vester_booth'
    | 'root_loot_arch'
    | 'burrow_bedtime_table'
    | 'costume_bubble'
    | 'projects_stand'
    | 'wishing_well'
    | 'hide_seek_baby'
    | 'merchant_wagon'
    | 'garden_patch'
    | 'seed_shop'
    | 'boat_enter'
    | 'boat_exit'
    | 'tackle_shop'
    | 'sunken_chest'
    | 'river_race'
    | 'pie_ferry'
    | 'apple_tree'
    | 'windmill'
    | 'celebration_cake'
    | 'land_chest'
    | 'farm_animal'
    | 'village_project'
    | 'fish_spot'
    | 'free_rod_stand'
    | 'farm_bunny_hut'
    | 'farm_egg_game'
    | 'farm_sheep_game'
    | 'tractor_drive'
    | 'horse_ride'
    | 'car_drive'
    | 'mount_exit'
    | 'mechanic_shop'
    | 'mushroom_course'
    | 'minigames_hub'
    | 'lodge_search'
    | 'lodge_golden_carrot'
    | 'lodge_keepsake_shelf'
    | 'burrow_dig';
  label: string;
  actionShort: string;
  description: string;
  canAct?: boolean;
}

export interface ActiveMountHudState {
  kind: 'tractor' | 'horse' | 'car';
  mountId: string;
  name: string;
  speedKmh: number;
  actionLabel: string;
  upgradeLevel?: number;
  boostCharge?: number;
}

export interface HudSnapshot {
  slotId: string;
  slotName: string;
  playerPos: { x: number; y: number; z: number };
  playerYaw: number;
  cameraYaw: number;
  region: RegionId;
  regionName: string;
  currentInteriorId: string | null;
  currentInteriorName: string | null;
  score: number;
  levelInfo: LevelInfo;
  totalXp: number;
  carrots: number;
  goldenCarrots: number;
  clovers: number;
  berries: number;
  mushrooms: number;
  apples: number;
  ordersCompleted: number;
  trialsCompleted: number;
  collectedIds: string[];
  collectedCount: number;
  totalCollectibles: number;
  discoveredLandmarks: string[];
  completedQuests: string[];
  befriendedNpcs: string[];
  npcPositions: NpcMapPosition[];
  rescuedBabies: string[];
  babyMapStates: BabyMapState[];
  unlockedCostumes: string[];
  brigadeBestScore: number;
  brigadeRoadLevel: number;
  bedtime: BedtimeSaveState;
  builtProjects: VillageProjectId[];
  projectLevels: Record<string, number>;
  openedLandChests: string[];
  brigadeUpgrades: BrigadeUpgrades;
  hideAndSeekWins: number;
  eventsCompleted: number;
  garden: GardenSaveState;
  boating: BoatingSaveState;
  fishing: FishingSaveState;
  lodge: LodgeSaveState;
  decor: DecorSaveData;
  activeBurrowRoom: BurrowRoomId | null;
  decorMode: boolean;
  selectedDecorSpotId: string | null;
  previewDecorItemId: string | null;
  decorSelectedPlacement: FreeDecorPlacement | null;
  decorPreviewPlacement: FreeDecorPlacement | null;
  decorCanUndo: boolean;
  activeBoat: ActiveBoatHudState | null;
  activeMount: ActiveMountHudState | null;
  activeRiverRace: ActiveRiverRaceState | null;
  activePieFerry: ActivePieFerryState | null;
  activeFishing: ActiveFishingState | null;
  fishingHotspots: FishingHotspotMapPin[];
  canFishHere: boolean;
  nearWaterLabel: string | null;
  isSwimming: boolean;
  sunflowerBrigadeBonus: boolean;
  activeHideAndSeek: ActiveHideAndSeekState | null;
  activeWorldEvent: ActiveWorldEventState | null;
  lodgeHuntHud: LodgeHuntHudState | null;
  nextEventInSec: number;
  exploredCells: string[];
  trailPoints: TrailPoint[];
  activeOrder: CountrysideOrder | null;
  bestTrialTimes: Record<string, number>;
  carUpgrades: Record<ThemedCarId, number>;
  activeTrial: ActiveTrialState | null;
  activeFarmMiniGame: ActiveFarmMiniGameHud | null;
  farmHutCount: number;
  downtownBabyCount: number;
  trackedGoal: TrackedGoalInfo | null;
  nearbyInteractable: NearbyInteractable | null;
  isSprinting: boolean;
  isAirborne: boolean;
  isPointerLocked: boolean;
  lastSavedAt: number;
}

export const FUR_PALETTES: Record<
  FurColorId,
  { name: string; primary: string; belly: string; innerEar: string; swatch: string; isDark?: boolean }
> = {
  cream: {
    name: 'Cream Puff',
    primary: '#f4ead8',
    belly: '#fffaf0',
    innerEar: '#f0b0aa',
    swatch: '#f4ead8',
  },
  charcoal: {
    name: 'Charcoal Soot',
    primary: '#2c3036',
    belly: '#515761',
    innerEar: '#c98892',
    swatch: '#2c3036',
    isDark: true,
  },
  cinnamon: {
    name: 'Cinnamon',
    primary: '#c9885b',
    belly: '#f5dfc8',
    innerEar: '#e8a49c',
    swatch: '#c9885b',
  },
  espresso: {
    name: 'Cocoa Bean',
    primary: '#593b2b',
    belly: '#b58d70',
    innerEar: '#d89a98',
    swatch: '#593b2b',
    isDark: true,
  },
  pebble: {
    name: 'Pebble Gray',
    primary: '#9aa3ad',
    belly: '#e7ebef',
    innerEar: '#ebb2b0',
    swatch: '#9aa3ad',
  },
  honey: {
    name: 'Honey Oat',
    primary: '#e5b96f',
    belly: '#fcf2dc',
    innerEar: '#f0aba3',
    swatch: '#e5b96f',
  },
  peach: {
    name: 'Apricot',
    primary: '#e89a74',
    belly: '#fce5d4',
    innerEar: '#f2a2a8',
    swatch: '#e89a74',
  },
  lilac: {
    name: 'Lavender',
    primary: '#b9a8d4',
    belly: '#efeaf8',
    innerEar: '#f0b6c8',
    swatch: '#b9a8d4',
  },
  snowdrop: {
    name: 'Snowdrop',
    primary: '#f6f8fa',
    belly: '#ffffff',
    innerEar: '#f5b8bd',
    swatch: '#f6f8fa',
  },
};

export const SCARF_PALETTES: Record<
  ScarfColorId,
  { name: string; hex: string; stripe: string }
> = {
  none: { name: 'No Scarf', hex: '#000000', stripe: '#000000' },
  clover: { name: 'Clover Green', hex: '#3d9956', stripe: '#a6e08b' },
  berry: { name: 'Berry Red', hex: '#d14b5a', stripe: '#f7c2c7' },
  sunflower: { name: 'Buttercup Gold', hex: '#e8a825', stripe: '#fde89b' },
  sky: { name: 'Brook Blue', hex: '#3b8ec2', stripe: '#b7e1f7' },
  lavender: { name: 'Starlight Lilac', hex: '#8b6bc4', stripe: '#e0d1ff' },
  coral: { name: 'Orchard Coral', hex: '#e66c4c', stripe: '#ffd1be' },
  obsidian: { name: 'Midnight Plaid', hex: '#353a42', stripe: '#a2aab8' },
  sunbeam: { name: 'Sunbeam Ribbon', hex: '#ffd038', stripe: '#fff7c2' },
  knit_stripe: { name: 'Rainbow Knit', hex: '#e8685a', stripe: '#56c2d6' },
  polka_dot: { name: 'Berry Polka Dot', hex: '#d4487e', stripe: '#fff5f8' },
  candy_cane: { name: 'Candy Cane Twist', hex: '#d92b3a', stripe: '#ffffff' },
  tinsel_garland: { name: 'Sparkly Tinsel', hex: '#1e7e46', stripe: '#ffd740' },
  hanukkah_scarf: { name: 'Hanukkah Blue & Silver', hex: '#1d4ed8', stripe: '#e2e8f0' },
  kwanzaa_scarf: { name: 'Kwanzaa Unity Ribbon', hex: '#b91c1c', stripe: '#eab308' },
  bacon_scarf: { name: 'Crispy Bacon Strip', hex: '#b83e32', stripe: '#f7d8b5' },
  rainbow_boa: { name: 'Fluffy Rainbow Boa', hex: '#ff6ba8', stripe: '#5cd1ff' },
  carrot_bowtie: { name: 'Gentlebun Bowtie', hex: '#f07d2b', stripe: '#4f9e48' },
};

export const EYE_COLORS: Record<EyeColorId, { name: string; hex: string }> = {
  espresso: { name: 'Espresso', hex: '#261a14' },
  amber: { name: 'Amber Gold', hex: '#c77d1a' },
  emerald: { name: 'Meadow', hex: '#268049' },
  sky: { name: 'Brook Blue', hex: '#2b6cb0' },
};

export const MAX_PLAYER_LEVEL = 100;

export interface LevelMilestone {
  level: number;
  title: string;
  rewardLabel: string;
  carrots: number;
  goldenCarrots: number;
  clovers?: number;
  goldenSeeds?: number;
  bonusScore: number;
}

export const LEVEL_TITLE_TIERS: ReadonlyArray<{ minLevel: number; title: string }> = [
  { minLevel: 1, title: 'Little Sprout' },
  { minLevel: 3, title: 'Meadow Hopper' },
  { minLevel: 5, title: 'Clover Scout' },
  { minLevel: 8, title: 'Trailblazer Bunny' },
  { minLevel: 11, title: 'Sunbeam Seeker' },
  { minLevel: 15, title: 'Grove Wanderer' },
  { minLevel: 20, title: 'Golden Forager' },
  { minLevel: 25, title: 'Orchard Keeper' },
  { minLevel: 30, title: 'Blossom Ranger' },
  { minLevel: 35, title: 'Windmill Steward' },
  { minLevel: 40, title: 'Ridge Wayfinder' },
  { minLevel: 45, title: 'Emerald Guardian' },
  { minLevel: 50, title: 'Grand Burrow Champion' },
  { minLevel: 55, title: 'Valley Luminary' },
  { minLevel: 60, title: 'Moonpetal Sage' },
  { minLevel: 65, title: 'Sunlit Sovereign' },
  { minLevel: 70, title: 'Harvest Archmage' },
  { minLevel: 75, title: 'Starweaver Bunny' },
  { minLevel: 80, title: 'Meadow Monarch' },
  { minLevel: 85, title: 'Golden Clover Noble' },
  { minLevel: 90, title: 'Celestial Burrow Elder' },
  { minLevel: 95, title: 'Mythic Valley Legend' },
  { minLevel: 100, title: 'Eternal Bunnyburrow Crown' },
];

export const LEVEL_TITLES = LEVEL_TITLE_TIERS.map((t) => t.title);

export const LEVEL_MILESTONES: ReadonlyArray<LevelMilestone> = [
  {
    level: 5,
    title: 'Clover Scout',
    rewardLabel: '+15 Carrots · +1 Clover · +150 pts',
    carrots: 15,
    goldenCarrots: 0,
    clovers: 1,
    bonusScore: 150,
  },
  {
    level: 10,
    title: 'Trailblazer Milestone',
    rewardLabel: '+25 Carrots · +1 Golden Carrot · +250 pts',
    carrots: 25,
    goldenCarrots: 1,
    bonusScore: 250,
  },
  {
    level: 15,
    title: 'Grove Wanderer',
    rewardLabel: '+35 Carrots · +1 Golden Carrot · +2 Clovers · +350 pts',
    carrots: 35,
    goldenCarrots: 1,
    clovers: 2,
    bonusScore: 350,
  },
  {
    level: 20,
    title: 'Golden Forager',
    rewardLabel: '+45 Carrots · +1 Golden Carrot · +2 Clovers · +450 pts',
    carrots: 45,
    goldenCarrots: 1,
    clovers: 2,
    bonusScore: 450,
  },
  {
    level: 25,
    title: 'Orchard Keeper',
    rewardLabel: '+55 Carrots · +2 Golden Carrots · +2 Clovers · +550 pts',
    carrots: 55,
    goldenCarrots: 2,
    clovers: 2,
    bonusScore: 550,
  },
  {
    level: 30,
    title: 'Blossom Ranger',
    rewardLabel: '+65 Carrots · +2 Golden Carrots · +3 Clovers · +650 pts',
    carrots: 65,
    goldenCarrots: 2,
    clovers: 3,
    bonusScore: 650,
  },
  {
    level: 35,
    title: 'Windmill Steward',
    rewardLabel: '+75 Carrots · +2 Golden Carrots · +1 Golden Seed · +750 pts',
    carrots: 75,
    goldenCarrots: 2,
    goldenSeeds: 1,
    bonusScore: 750,
  },
  {
    level: 40,
    title: 'Ridge Wayfinder',
    rewardLabel: '+85 Carrots · +2 Golden Carrots · +1 Golden Seed · +850 pts',
    carrots: 85,
    goldenCarrots: 2,
    goldenSeeds: 1,
    bonusScore: 850,
  },
  {
    level: 45,
    title: 'Emerald Guardian',
    rewardLabel: '+95 Carrots · +3 Golden Carrots · +3 Clovers · +950 pts',
    carrots: 95,
    goldenCarrots: 3,
    clovers: 3,
    bonusScore: 950,
  },
  {
    level: 50,
    title: 'Grand Burrow Champion',
    rewardLabel: '+110 Carrots · +3 Golden Carrots · +1 Golden Seed · +1,000 pts',
    carrots: 110,
    goldenCarrots: 3,
    goldenSeeds: 1,
    bonusScore: 1000,
  },
  {
    level: 60,
    title: 'Moonpetal Sage',
    rewardLabel: '+125 Carrots · +3 Golden Carrots · +5 Clovers · +1,500 pts',
    carrots: 125,
    goldenCarrots: 3,
    clovers: 5,
    bonusScore: 1500,
  },
  {
    level: 70,
    title: 'Harvest Archmage',
    rewardLabel: '+150 Carrots · +4 Golden Carrots · +2 Golden Seeds · +2,000 pts',
    carrots: 150,
    goldenCarrots: 4,
    goldenSeeds: 2,
    bonusScore: 2000,
  },
  {
    level: 75,
    title: 'Starweaver Jubilee',
    rewardLabel: '+200 Carrots · +5 Golden Carrots · +2 Golden Seeds · +2,500 pts',
    carrots: 200,
    goldenCarrots: 5,
    goldenSeeds: 2,
    bonusScore: 2500,
  },
  {
    level: 80,
    title: 'Meadow Monarch',
    rewardLabel: '+225 Carrots · +5 Golden Carrots · +8 Clovers · +3,000 pts',
    carrots: 225,
    goldenCarrots: 5,
    clovers: 8,
    bonusScore: 3000,
  },
  {
    level: 90,
    title: 'Celestial Burrow Elder',
    rewardLabel: '+300 Carrots · +6 Golden Carrots · +3 Golden Seeds · +4,000 pts',
    carrots: 300,
    goldenCarrots: 6,
    goldenSeeds: 3,
    bonusScore: 4000,
  },
  {
    level: 100,
    title: 'Eternal Bunnyburrow Crown',
    rewardLabel: '+500 Carrots · +10 Golden Carrots · +5 Golden Seeds · +10,000 pts',
    carrots: 500,
    goldenCarrots: 10,
    goldenSeeds: 5,
    bonusScore: 10000,
  },
];

export function getTitleForLevel(level: number, rescuedBabiesCount = 0): string {
  let baseTitle = LEVEL_TITLE_TIERS[0].title;
  for (const tier of LEVEL_TITLE_TIERS) {
    if (level >= tier.minLevel) {
      baseTitle = tier.title;
    } else {
      break;
    }
  }
  if (rescuedBabiesCount >= 24 && level < 50) {
    return 'Burrow Guardian';
  }
  return baseTitle;
}

/**
 * XP required to advance from `level` to `level + 1`.
 * Fast early hook (Lv 1→4), then a steady polynomial climb so 20 min of play
 * lands around Lv 4–6 instead of racing to Lv 18+.
 */
export function getXpRequiredForLevel(level: number): number {
  const lvl = Math.max(1, Math.floor(level));
  if (lvl <= 50) {
    const n = lvl - 1;
    return 180 + n * 115 + Math.round(n * n * 9);
  }
  const over = lvl - 50;
  return 27424 + over * 720 + Math.round(over * over * 22);
}

export function getMinXpForLevel(targetLevel: number): number {
  const clamped = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.round(targetLevel)));
  let total = 0;
  for (let lvl = 1; lvl < clamped; lvl += 1) {
    total += getXpRequiredForLevel(lvl);
  }
  return total;
}

export function getLevelInfo(totalXp: number, rescuedBabiesCount = 0): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  let needed = getXpRequiredForLevel(1);

  while (remaining >= needed && level < MAX_PLAYER_LEVEL) {
    remaining -= needed;
    level += 1;
    needed = getXpRequiredForLevel(level);
  }

  const isMaxLevel = level >= MAX_PLAYER_LEVEL;
  const title = getTitleForLevel(level, rescuedBabiesCount);
  return {
    level,
    title,
    xpIntoLevel: isMaxLevel ? needed : remaining,
    xpForNextLevel: needed,
    progress: isMaxLevel ? 1 : Math.min(1, remaining / needed),
  };
}
