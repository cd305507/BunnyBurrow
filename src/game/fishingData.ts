import {
  FishingWaterBody,
  PINECREST_LAKE_CENTER,
  PINECREST_LAKE_RADIUS,
  STARLIGHT_POND_CENTER,
  SUNBEAM_LAKE_CENTER,
  SUNBEAM_LAKE_RADIUS,
  getRiverQuery,
} from './riverData';
import {
  FishRarity,
  FishingBaitId,
  FishingCatchResult,
  FishingRodId,
  FishingSaveState,
} from './types';

export type FishVisualShape =
  | 'minnow'
  | 'perch'
  | 'trout'
  | 'carp'
  | 'pike'
  | 'sturgeon'
  | 'catfish'
  | 'duck'
  | 'boot'
  | 'bottle';

export type FishVisualPattern =
  | 'solid'
  | 'stripes'
  | 'spots'
  | 'koi'
  | 'shimmer'
  | 'whiskers'
  | 'surprise';

export interface FishSpeciesDef {
  id: string;
  name: string;
  rarity: FishRarity;
  habitats: FishingWaterBody[];
  habitatLabel: string;
  minCm: number;
  maxCm: number;
  xpReward: number;
  carrotReward: number;
  goldenCarrots?: number;
  clovers?: number;
  fightStrength: number; // 0.35 (easy) .. 1.0 (exciting!)
  clue: string;
  description: string;
  isSurprise?: boolean;
  visual: {
    shape: FishVisualShape;
    primaryHex: string;
    secondaryHex: string;
    accentHex: string;
    finHex: string;
    pattern: FishVisualPattern;
  };
}

export interface FishingRodDef {
  id: FishingRodId;
  name: string;
  tagline: string;
  costCarrots: number;
  castMaxRange: number; // meters
  rareBonus: number; // additive multiplier to rare+ weight
  tensionEase: number; // higher = calmer tension rise
  rodColorHex: string;
  accentHex: string;
}

export interface FishingBaitDef {
  id: FishingBaitId;
  name: string;
  shortName: string;
  tagline: string;
  packSize: number;
  packCostCarrots: number;
  biteSpeedMult: number;
  rareBonus: number;
  sizeBonus: number;
  accentHex: string;
}

export interface FishingGoalDef {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  scoreReward: number;
  carrotReward: number;
  goldenCarrots?: number;
  targetCount: number;
  getProgress: (fishing: FishingSaveState) => number;
}

export interface FreeRodStandDef {
  id: string;
  name: string;
  x: number;
  z: number;
  yaw: number;
}

export const RARITY_META: Record<
  FishRarity,
  { label: string; bgHex: string; textHex: string; borderHex: string; ringHex: string }
> = {
  common: {
    label: 'Common',
    bgHex: '#edf7f0',
    textHex: '#25613b',
    borderHex: '#9fd9b0',
    ringHex: '#4bc474',
  },
  uncommon: {
    label: 'Uncommon',
    bgHex: '#e6f6fd',
    textHex: '#0c6b96',
    borderHex: '#7ccdf0',
    ringHex: '#26a9e0',
  },
  rare: {
    label: 'Rare',
    bgHex: '#efeafe',
    textHex: '#5d32c9',
    borderHex: '#b49af5',
    ringHex: '#845ef7',
  },
  epic: {
    label: 'Epic',
    bgHex: '#fdecf6',
    textHex: '#b31d6c',
    borderHex: '#f598cb',
    ringHex: '#e64998',
  },
  legendary: {
    label: 'Legendary',
    bgHex: '#fff6db',
    textHex: '#9c5a00',
    borderHex: '#f5be42',
    ringHex: '#f59e0b',
  },
  surprise: {
    label: 'Surprise!',
    bgHex: '#fff3e2',
    textHex: '#b54c0b',
    borderHex: '#f7b267',
    ringHex: '#ff8c24',
  },
};

export const FISHING_RODS: Record<FishingRodId, FishingRodDef> = {
  twig_rod: {
    id: 'twig_rod',
    name: 'Twig Rod',
    tagline: 'Free starter rod carved from willow twigs. Reliable on every Bunnyburrow shore!',
    costCarrots: 0,
    castMaxRange: 14.5,
    rareBonus: 0,
    tensionEase: 1.0,
    rodColorHex: '#8c5a32',
    accentHex: '#ef4444',
  },
  bamboo_rod: {
    id: 'bamboo_rod',
    name: 'Bramble Bamboo Rod',
    tagline: 'Flexible golden bamboo with longer casts, calmer tension, and +16% rare fish luck.',
    costCarrots: 65,
    castMaxRange: 18.0,
    rareBonus: 0.16,
    tensionEase: 1.2,
    rodColorHex: '#c89b3c',
    accentHex: '#22a055',
  },
  starlight_rod: {
    id: 'starlight_rod',
    name: 'Starlight Pro Rod',
    tagline: 'Toad’s finest gleaming rod! Extra-long cast reach, silky drag, and +35% rare & trophy odds.',
    costCarrots: 180,
    castMaxRange: 21.8,
    rareBonus: 0.35,
    tensionEase: 1.42,
    rodColorHex: '#5b5ce6',
    accentHex: '#f59e0b',
  },
};

export const FISHING_ROD_ORDER: FishingRodId[] = ['twig_rod', 'bamboo_rod', 'starlight_rod'];

export const FISHING_BAITS: Record<FishingBaitId, FishingBaitDef> = {
  none: {
    id: 'none',
    name: 'Bare Clover Hook',
    shortName: 'No Bait',
    tagline: 'Always free! Works in every river, pond, and lake across the valley.',
    packSize: 1,
    packCostCarrots: 0,
    biteSpeedMult: 1.0,
    rareBonus: 0,
    sizeBonus: 0,
    accentHex: '#64748b',
  },
  clover_crumb: {
    id: 'clover_crumb',
    name: 'Clover Crumb Bait',
    shortName: 'Clover Crumb',
    tagline: 'Tasty toasted crumbs! Faster nibbles and +15% uncommon & rare catch odds.',
    packSize: 5,
    packCostCarrots: 15,
    biteSpeedMult: 1.28,
    rareBonus: 0.15,
    sizeBonus: 0.08,
    accentHex: '#22a055',
  },
  berry_lure: {
    id: 'berry_lure',
    name: 'Sweet Berry Lure',
    shortName: 'Berry Lure',
    tagline: 'Juicy meadow spinner that draws bigger fish (+18% size) and +32% rare odds!',
    packSize: 5,
    packCostCarrots: 35,
    biteSpeedMult: 1.38,
    rareBonus: 0.32,
    sizeBonus: 0.18,
    accentHex: '#e11d64',
  },
  starlight_spinner: {
    id: 'starlight_spinner',
    name: 'Starlight Pro Spinner',
    shortName: 'Pro Spinner',
    tagline: 'Toad’s secret Fortnite-grade shimmering lure! Huge Epic & Old Whiskers magnet!',
    packSize: 3,
    packCostCarrots: 75,
    biteSpeedMult: 1.52,
    rareBonus: 0.65,
    sizeBonus: 0.28,
    accentHex: '#f59e0b',
  },
};

export const FISHING_BAIT_ORDER: FishingBaitId[] = [
  'none',
  'clover_crumb',
  'berry_lure',
  'starlight_spinner',
];

// 22 Original Bunnyburrow Fish & Charming Surprises
export const FISH_SPECIES: FishSpeciesDef[] = [
  // ---- COMMON (6) ----
  {
    id: 'clover_minnow',
    name: 'Clover Minnow',
    rarity: 'common',
    habitats: ['river', 'pond', 'sunbeam_lake', 'pinecrest_lake'],
    habitatLabel: 'All Waterways',
    minCm: 9,
    maxCm: 19,
    xpReward: 16,
    carrotReward: 5,
    fightStrength: 0.32,
    clue: 'Darts in bright little schools near any sunny shoreline.',
    description: 'A sprightly emerald-backed minnow that loves nibbling clover petals on the water.',
    visual: {
      shape: 'minnow',
      primaryHex: '#52c478',
      secondaryHex: '#d4f7dc',
      accentHex: '#228b4e',
      finHex: '#9ae6b4',
      pattern: 'shimmer',
    },
  },
  {
    id: 'buttercup_perch',
    name: 'Buttercup Perch',
    rarity: 'common',
    habitats: ['river', 'sunbeam_lake'],
    habitatLabel: 'Bramble River & Sunbeam Lake',
    minCm: 16,
    maxCm: 34,
    xpReward: 18,
    carrotReward: 6,
    fightStrength: 0.38,
    clue: 'Loves warm meadow shallows along Bramble River and Sunbeam Lake.',
    description: 'Striped like a sunny buttercup field with bright marigold fins.',
    visual: {
      shape: 'perch',
      primaryHex: '#f4b942',
      secondaryHex: '#fff5cc',
      accentHex: '#6b4e16',
      finHex: '#fb8c24',
      pattern: 'stripes',
    },
  },
  {
    id: 'brook_dace',
    name: 'Silver Brook Dace',
    rarity: 'common',
    habitats: ['river', 'pinecrest_lake'],
    habitatLabel: 'Bramble River & Pinecrest Lake',
    minCm: 12,
    maxCm: 25,
    xpReward: 17,
    carrotReward: 6,
    fightStrength: 0.35,
    clue: 'Glides through gentle moving currents along Bramble River.',
    description: 'Sleek and silvery, flashing like little coins when it leaps over ripples.',
    visual: {
      shape: 'minnow',
      primaryHex: '#7ab8d9',
      secondaryHex: '#eef8ff',
      accentHex: '#2c6c94',
      finHex: '#b3e0f7',
      pattern: 'solid',
    },
  },
  {
    id: 'pebbleshell_goby',
    name: 'Pebbleshell Goby',
    rarity: 'common',
    habitats: ['pond', 'river'],
    habitatLabel: 'Starlight Pond & Shallows',
    minCm: 10,
    maxCm: 21,
    xpReward: 18,
    carrotReward: 6,
    fightStrength: 0.36,
    clue: 'Hides among mossy pebbles in Starlight Pond and quiet river bends.',
    description: 'Chubby little bottom-dweller wearing cozy speckled stone camouflage.',
    visual: {
      shape: 'carp',
      primaryHex: '#b08968',
      secondaryHex: '#ede0d4',
      accentHex: '#6c4f37',
      finHex: '#d4a373',
      pattern: 'spots',
    },
  },
  {
    id: 'meadow_sunfish',
    name: 'Meadow Sunfish',
    rarity: 'common',
    habitats: ['sunbeam_lake', 'pond'],
    habitatLabel: 'Sunbeam Lake & Starlight Pond',
    minCm: 15,
    maxCm: 30,
    xpReward: 20,
    carrotReward: 7,
    fightStrength: 0.4,
    clue: 'Basks near lily pads in Sunbeam Mirror Lake and Starlight Pond.',
    description: 'Round and cheerful with a glowing tangerine belly and turquoise cheek marks.',
    visual: {
      shape: 'perch',
      primaryHex: '#38bdf8',
      secondaryHex: '#ff9e3b',
      accentHex: '#0284c7',
      finHex: '#fbbf24',
      pattern: 'spots',
    },
  },
  {
    id: 'bramble_chub',
    name: 'Bramble Chub',
    rarity: 'common',
    habitats: ['river', 'pinecrest_lake'],
    habitatLabel: 'Bramble River & Creek',
    minCm: 18,
    maxCm: 36,
    xpReward: 19,
    carrotReward: 7,
    fightStrength: 0.42,
    clue: 'Found swimming cheerfully beneath bridges and overhanging banks.',
    description: 'A plump countryside swimmer known for its friendly, curious nibbles.',
    visual: {
      shape: 'trout',
      primaryHex: '#6b9e78',
      secondaryHex: '#e6f4ea',
      accentHex: '#3a6646',
      finHex: '#c79a6b',
      pattern: 'solid',
    },
  },

  // ---- UNCOMMON (5) ----
  {
    id: 'blossom_shiner',
    name: 'Blossom Shiner',
    rarity: 'uncommon',
    habitats: ['river', 'pond'],
    habitatLabel: 'Orchard River & Starlight Pond',
    minCm: 16,
    maxCm: 32,
    xpReward: 28,
    carrotReward: 11,
    fightStrength: 0.48,
    clue: 'Drawn to drifting pink petals along the river and pond coves.',
    description: 'Shimmering rose-pink scales that look like fallen cherry blossoms dancing underwater.',
    visual: {
      shape: 'minnow',
      primaryHex: '#f472b6',
      secondaryHex: '#fff0f7',
      accentHex: '#be185d',
      finHex: '#fbcfe8',
      pattern: 'shimmer',
    },
  },
  {
    id: 'silver_fin_trout',
    name: 'Silver-Fin Trout',
    rarity: 'uncommon',
    habitats: ['river', 'pinecrest_lake'],
    habitatLabel: 'Bramble River & Pinecrest Lake',
    minCm: 28,
    maxCm: 56,
    xpReward: 32,
    carrotReward: 13,
    fightStrength: 0.54,
    clue: 'Thrives in cool currents and the mountain water of Pinecrest Lake.',
    description: 'A classic speckled alpine trout with a rosy stripe along its gleaming side.',
    visual: {
      shape: 'trout',
      primaryHex: '#4f9bb8',
      secondaryHex: '#f4f9fc',
      accentHex: '#e86a82',
      finHex: '#93c5d9',
      pattern: 'spots',
    },
  },
  {
    id: 'mossback_carp',
    name: 'Mossback Carp',
    rarity: 'uncommon',
    habitats: ['sunbeam_lake', 'pond'],
    habitatLabel: 'Sunbeam Lake & Starlight Pond',
    minCm: 32,
    maxCm: 64,
    xpReward: 34,
    carrotReward: 14,
    fightStrength: 0.56,
    clue: 'Cruises slowly near deep lily coves in Sunbeam Mirror Lake.',
    description: 'Broad-shouldered and gentle, with velvet-green scales and tiny golden whiskers.',
    visual: {
      shape: 'carp',
      primaryHex: '#4c956c',
      secondaryHex: '#fefae0',
      accentHex: '#2c6e49',
      finHex: '#d4a373',
      pattern: 'stripes',
    },
  },
  {
    id: 'creek_loach',
    name: 'Honey Creek Loach',
    rarity: 'uncommon',
    habitats: ['river', 'sunbeam_lake'],
    habitatLabel: 'Sunbeam Creek & River Bends',
    minCm: 18,
    maxCm: 36,
    xpReward: 30,
    carrotReward: 12,
    fightStrength: 0.5,
    clue: 'Wiggles through Sunbeam Creek and sandy river shallows.',
    description: 'A playful honey-striped swimmer that does happy loop-de-loops on the line.',
    visual: {
      shape: 'sturgeon',
      primaryHex: '#e9a83b',
      secondaryHex: '#fff4d6',
      accentHex: '#8a4b08',
      finHex: '#f7c96e',
      pattern: 'stripes',
    },
  },
  {
    id: 'willow_bluegill',
    name: 'Willow Bluegill',
    rarity: 'uncommon',
    habitats: ['sunbeam_lake', 'pond', 'river'],
    habitatLabel: 'Lakes & Calm Shores',
    minCm: 18,
    maxCm: 35,
    xpReward: 30,
    carrotReward: 12,
    fightStrength: 0.52,
    clue: 'Prefers calm shaded banks around Sunbeam Lake and docks.',
    description: 'Cobalt-blue gill flares and a shimmering jade back make it an angler favorite.',
    visual: {
      shape: 'perch',
      primaryHex: '#2563eb',
      secondaryHex: '#bfdbfe',
      accentHex: '#1e3a8a',
      finHex: '#38bdf8',
      pattern: 'stripes',
    },
  },

  // ---- RARE (4) ----
  {
    id: 'starlight_koi',
    name: 'Starlight Koi',
    rarity: 'rare',
    habitats: ['pond', 'sunbeam_lake'],
    habitatLabel: 'Starlight Pond & Sunbeam Lake',
    minCm: 36,
    maxCm: 72,
    xpReward: 52,
    carrotReward: 22,
    fightStrength: 0.66,
    clue: 'Swims in Starlight Pond and rippling hotspots at Sunbeam Mirror Lake.',
    description: 'Velvet-white koi painted with coral-orange and midnight-indigo calico patterns.',
    visual: {
      shape: 'carp',
      primaryHex: '#fff8f0',
      secondaryHex: '#ff6b35',
      accentHex: '#312e81',
      finHex: '#ffd6a5',
      pattern: 'koi',
    },
  },
  {
    id: 'emerald_pike',
    name: 'Emerald River Pike',
    rarity: 'rare',
    habitats: ['river', 'sunbeam_lake'],
    habitatLabel: 'Bramble River & Sunbeam Lake',
    minCm: 48,
    maxCm: 92,
    xpReward: 56,
    carrotReward: 25,
    fightStrength: 0.72,
    clue: 'Lurks along reedy river stretches and Sunbeam Lake drop-offs.',
    description: 'Long, sleek, and speedy with bright chartreuse markings and a bold tug!',
    visual: {
      shape: 'pike',
      primaryHex: '#16a34a',
      secondaryHex: '#dcfce7',
      accentHex: '#14532d',
      finHex: '#f59e0b',
      pattern: 'spots',
    },
  },
  {
    id: 'pinecrest_char',
    name: 'Pinecrest Glacier Char',
    rarity: 'rare',
    habitats: ['pinecrest_lake', 'river'],
    habitatLabel: 'Pinecrest Mountain Lake',
    minCm: 38,
    maxCm: 76,
    xpReward: 58,
    carrotReward: 26,
    fightStrength: 0.7,
    clue: 'Loves the crisp alpine waters of Pinecrest Lake and northern rapids.',
    description: 'Frost-blue back with glowing ember-orange fins forged in highland snowmelt.',
    visual: {
      shape: 'trout',
      primaryHex: '#0284c7',
      secondaryHex: '#e0f2fe',
      accentHex: '#f97316',
      finHex: '#fb923c',
      pattern: 'spots',
    },
  },
  {
    id: 'sunbeam_bass',
    name: 'Sunbeam Trophy Bass',
    rarity: 'rare',
    habitats: ['sunbeam_lake'],
    habitatLabel: 'Sunbeam Mirror Lake',
    minCm: 42,
    maxCm: 84,
    xpReward: 60,
    carrotReward: 28,
    fightStrength: 0.74,
    clue: 'Signature prize fish of Sunbeam Mirror Lake — loves hotspots and Berry Lures!',
    description: 'Golden-olive powerhouse that bursts out of Sunbeam Mirror Lake in sparkling arcs.',
    visual: {
      shape: 'perch',
      primaryHex: '#65a30d',
      secondaryHex: '#fef08a',
      accentHex: '#365314',
      finHex: '#eab308',
      pattern: 'stripes',
    },
  },

  // ---- EPIC (3) ----
  {
    id: 'moonpetal_sturgeon',
    name: 'Moonpetal Sturgeon',
    rarity: 'epic',
    habitats: ['sunbeam_lake', 'pinecrest_lake'],
    habitatLabel: 'Deep Lakes & Hotspots',
    minCm: 75,
    maxCm: 138,
    xpReward: 85,
    carrotReward: 42,
    goldenCarrots: 1,
    fightStrength: 0.84,
    clue: 'Patrols deep waters in Sunbeam Lake and Pinecrest Lake — hotspots help!',
    description: 'An ancient pearlescent lavender giant crowned with star-bright ridge plates.',
    visual: {
      shape: 'sturgeon',
      primaryHex: '#7c5ce6',
      secondaryHex: '#ede9fe',
      accentHex: '#4c1d95',
      finHex: '#c4b5fd',
      pattern: 'shimmer',
    },
  },
  {
    id: 'aurora_salmon',
    name: 'Aurora King Salmon',
    rarity: 'epic',
    habitats: ['pinecrest_lake', 'river'],
    habitatLabel: 'Pinecrest Lake & River Hotspots',
    minCm: 64,
    maxCm: 118,
    xpReward: 82,
    carrotReward: 40,
    goldenCarrots: 1,
    fightStrength: 0.82,
    clue: 'Surges through Pinecrest Lake and fast river hotspots.',
    description: 'Iridescent teal and coral scales that shimmer like northern lights in sunlight.',
    visual: {
      shape: 'trout',
      primaryHex: '#0d9488',
      secondaryHex: '#ffedd5',
      accentHex: '#f43f5e',
      finHex: '#2dd4bf',
      pattern: 'shimmer',
    },
  },
  {
    id: 'dewdrop_arowana',
    name: 'Dewdrop Sun Arowana',
    rarity: 'epic',
    habitats: ['sunbeam_lake', 'pond'],
    habitatLabel: 'Sunbeam Mirror Lake Hotspots',
    minCm: 60,
    maxCm: 112,
    xpReward: 88,
    carrotReward: 44,
    goldenCarrots: 1,
    fightStrength: 0.85,
    clue: 'Dances in golden rippling hotspots across Sunbeam Mirror Lake.',
    description: 'Ribbon-finned golden beauty said to bring sunny skies to Cloverfield Village.',
    visual: {
      shape: 'pike',
      primaryHex: '#f59e0b',
      secondaryHex: '#fef9c3',
      accentHex: '#b45309',
      finHex: '#fde047',
      pattern: 'shimmer',
    },
  },

  // ---- LEGENDARY (1) ----
  {
    id: 'old_whiskers',
    name: 'Old Whiskers',
    rarity: 'legendary',
    habitats: ['sunbeam_lake', 'pinecrest_lake', 'river'],
    habitatLabel: 'Sunbeam Lake, Pinecrest & Hotspots',
    minCm: 125,
    maxCm: 195,
    xpReward: 155,
    carrotReward: 85,
    goldenCarrots: 2,
    fightStrength: 0.94,
    clue: 'A legendary ancient catfish rumored to haunt deep rippling hotspots — Starlight Spinners tempt him!',
    description: 'The mythical whiskered monarch of Bunnyburrow’s waters, sporting golden barbels and a cheerful grin!',
    visual: {
      shape: 'catfish',
      primaryHex: '#334155',
      secondaryHex: '#cbd5e1',
      accentHex: '#f59e0b',
      finHex: '#64748b',
      pattern: 'whiskers',
    },
  },

  // ---- CHARMING SURPRISES (3) ----
  {
    id: 'squeaky_duck',
    name: 'Squeaky Rubber Duck',
    rarity: 'surprise',
    habitats: ['river', 'pond', 'sunbeam_lake', 'pinecrest_lake'],
    habitatLabel: 'Any Waterway (Charming Surprise!)',
    minCm: 14,
    maxCm: 22,
    xpReward: 42,
    carrotReward: 18,
    fightStrength: 0.34,
    clue: 'A bright yellow bath-time traveler bobbing around any Bunnyburrow shore!',
    description: 'SQUEAK! Someone’s cheerful tub buddy floated all the way down Bramble River!',
    isSurprise: true,
    visual: {
      shape: 'duck',
      primaryHex: '#facc15',
      secondaryHex: '#fef08a',
      accentHex: '#f97316',
      finHex: '#eab308',
      pattern: 'surprise',
    },
  },
  {
    id: 'mossy_garden_boot',
    name: 'Mossy Garden Boot',
    rarity: 'surprise',
    habitats: ['river', 'pond', 'sunbeam_lake', 'pinecrest_lake'],
    habitatLabel: 'Any Waterway (Charming Surprise!)',
    minCm: 26,
    maxCm: 36,
    xpReward: 38,
    carrotReward: 15,
    clovers: 2,
    fightStrength: 0.45,
    clue: 'An old lost wellie stuffed with lucky clovers — could turn up anywhere!',
    description: 'Poppy wondered where her spare rain boot went — and it’s sprouting lucky clovers inside!',
    isSurprise: true,
    visual: {
      shape: 'boot',
      primaryHex: '#3b8256',
      secondaryHex: '#86efac',
      accentHex: '#78350f',
      finHex: '#fde047',
      pattern: 'surprise',
    },
  },
  {
    id: 'clover_message_bottle',
    name: 'Clover Message Bottle',
    rarity: 'surprise',
    habitats: ['river', 'sunbeam_lake', 'pinecrest_lake', 'pond'],
    habitatLabel: 'Any Waterway (Charming Surprise!)',
    minCm: 20,
    maxCm: 28,
    xpReward: 65,
    carrotReward: 25,
    goldenCarrots: 1,
    fightStrength: 0.38,
    clue: 'A corked glass bottle drifting with a secret villager note inside!',
    description: 'Inside reads: “Dear angler — may your basket stay full and your paws stay cozy! — Toad & Hazel.”',
    isSurprise: true,
    visual: {
      shape: 'bottle',
      primaryHex: '#38bdf8',
      secondaryHex: '#fef3c7',
      accentHex: '#b45309',
      finHex: '#22c55e',
      pattern: 'surprise',
    },
  },
];

export const FISH_BY_ID: Record<string, FishSpeciesDef> = Object.fromEntries(
  FISH_SPECIES.map((f) => [f.id, f]),
);

// 5 Fishing Goals / Quests
export const FISHING_GOALS: FishingGoalDef[] = [
  {
    id: 'fish_first_catch',
    title: 'Catch your first fish',
    description: 'Grab a Twig Rod at Toad’s Shop or any dock, cast into water, and land your first catch!',
    xpReward: 60,
    scoreReward: 180,
    carrotReward: 15,
    targetCount: 1,
    getProgress: (f) => Math.min(1, f.totalCaught),
  },
  {
    id: 'fish_hotspot_catch',
    title: 'Hotspot Angler',
    description: 'Cast into a shimmering rippling hotspot and reel in a catch!',
    xpReward: 75,
    scoreReward: 240,
    carrotReward: 25,
    targetCount: 1,
    getProgress: (f) => Math.min(1, f.hotspotCatches),
  },
  {
    id: 'fish_species_5',
    title: 'Riverside Naturalist (5 Species)',
    description: 'Discover 5 different fish or surprises in your Fish Journal.',
    xpReward: 95,
    scoreReward: 320,
    carrotReward: 30,
    targetCount: 5,
    getProgress: (f) => Math.min(5, Object.keys(f.records).length),
  },
  {
    id: 'fish_species_12',
    title: 'Master Valley Angler (12 Species)',
    description: 'Discover 12 different species across the rivers, pond, and lakes!',
    xpReward: 145,
    scoreReward: 480,
    carrotReward: 50,
    goldenCarrots: 1,
    targetCount: 12,
    getProgress: (f) => Math.min(12, Object.keys(f.records).length),
  },
  {
    id: 'fish_old_whiskers',
    title: 'Legend of Old Whiskers',
    description: 'Hook and land the legendary catfish Old Whiskers in Sunbeam Lake, Pinecrest, or a hotspot!',
    xpReward: 210,
    scoreReward: 750,
    carrotReward: 80,
    goldenCarrots: 2,
    targetCount: 1,
    getProgress: (f) => (f.records['old_whiskers']?.count ? 1 : 0),
  },
];

// 4 Free Twig Rod Pickup Stands placed right beside major docks & lakes
function makeStandAtBank(
  id: string,
  name: string,
  xHint: number,
  zHint: number,
  side: -1 | 1,
  tangentOffset: number,
): FreeRodStandDef {
  const q = getRiverQuery(xHint, zHint);
  const bankDist = q.halfWidth + 2.55;
  const x = q.centerX + q.nx * side * bankDist + q.tx * tangentOffset;
  const z = q.centerZ + q.nz * side * bankDist + q.tz * tangentOffset;
  const yaw = Math.atan2(-q.nx * side, -q.nz * side);
  return { id, name, x, z, yaw };
}

export const FREE_ROD_STANDS: FreeRodStandDef[] = [
  // Right beside Cloverfield Home Dock (super easy to spot immediately!)
  makeStandAtBank('stand_home_dock', 'Cloverfield Free Twig Rod Stand', 30, 14, 1, -3.8),
  // Beside Starlight Pond North-East bank
  {
    id: 'stand_starlight_pond',
    name: 'Starlight Pond Rod Stand',
    x: STARLIGHT_POND_CENTER.x + 8.6,
    z: STARLIGHT_POND_CENTER.z - 8.2,
    yaw: -Math.PI * 0.75,
  },
  // Right beside Sunbeam Mirror Lake Pier
  {
    id: 'stand_sunbeam_lake',
    name: 'Sunbeam Lake Rod Stand',
    x: SUNBEAM_LAKE_CENTER.x - SUNBEAM_LAKE_RADIUS - 2.6,
    z: SUNBEAM_LAKE_CENTER.z + 6.4,
    yaw: Math.PI * 0.45,
  },
  // Beside Pinecrest Lake Boardwalk
  {
    id: 'stand_pinecrest_lake',
    name: 'Pinecrest Lake Rod Stand',
    x: PINECREST_LAKE_CENTER.x - PINECREST_LAKE_RADIUS - 2.2,
    z: PINECREST_LAKE_CENTER.z - 7.0,
    yaw: Math.PI * 0.45,
  },
];

export const WATER_BODY_LABELS: Record<FishingWaterBody, string> = {
  river: 'Bramble River',
  pond: 'Starlight Pond',
  pinecrest_lake: 'Pinecrest Lake',
  sunbeam_lake: 'Sunbeam Mirror Lake',
};

/**
 * Rolls an original Bunnyburrow fish or charming surprise based on waterway,
 * whether the cast hit a rippling hotspot, equipped rod, bait, and Perfect Hook bonus!
 */
export function rollFishCatch(params: {
  waterBody: FishingWaterBody;
  inHotspot: boolean;
  rodId: FishingRodId;
  baitId: FishingBaitId;
  perfectHook: boolean;
  existingRecords: FishingSaveState['records'];
}): FishingCatchResult {
  const { waterBody, inHotspot, rodId, baitId, perfectHook, existingRecords } = params;
  const rod = FISHING_RODS[rodId] ?? FISHING_RODS.twig_rod;
  const bait = FISHING_BAITS[baitId] ?? FISHING_BAITS.none;

  const luck = (inHotspot ? 0.85 : 0) + rod.rareBonus + bait.rareBonus + (perfectHook ? 0.14 : 0);

  // Filter species suited to this waterway (plus surprises everywhere)
  const candidates = FISH_SPECIES.filter(
    (s) => s.habitats.includes(waterBody) || s.isSurprise,
  );

  // Rarity weights tuned so normal water gives fun variety and hotspots genuinely excite!
  const rarityWeights: Record<FishRarity, number> = {
    common: Math.max(14, 54 - luck * 20),
    uncommon: 28 + luck * 6,
    rare: 11 + luck * 18,
    epic: 3.2 + luck * 11.5,
    legendary: (inHotspot ? 3.2 : 0.7) + luck * (inHotspot ? 6.5 : 2.2),
    surprise: inHotspot ? 12.5 : 8.5,
  };

  let totalWeight = 0;
  const weighted = candidates.map((species) => {
    let w = rarityWeights[species.rarity];
    // Gentle discovery nudge for uncollected species of same rarity so journal progression feels joyful
    if (!existingRecords[species.id]) {
      w *= 1.32;
    }
    // Signature Sunbeam Lake bonus for Sunbeam Bass & Old Whiskers
    if (waterBody === 'sunbeam_lake' && (species.id === 'sunbeam_bass' || species.id === 'old_whiskers')) {
      w *= 1.35;
    }
    totalWeight += w;
    return { species, w };
  });

  let roll = Math.random() * totalWeight;
  let picked = weighted[0].species;
  for (let i = 0; i < weighted.length; i++) {
    roll -= weighted[i].w;
    if (roll <= 0) {
      picked = weighted[i].species;
      break;
    }
  }

  // Size calculation (bell-like curve shifted upward by hotspot, bait, and Perfect Hook)
  const bell = (Math.random() + Math.random()) * 0.5; // 0..1 clustered around 0.5
  const sizeBoost =
    (inHotspot ? 0.16 : 0) + bait.sizeBonus + (perfectHook ? 0.1 : 0);
  const normSize = Math.min(1, Math.max(0.05, bell * 0.85 + sizeBoost * 0.72));
  const sizeCm = Number(
    (picked.minCm + (picked.maxCm - picked.minCm) * normSize).toFixed(1),
  );
  const sizeTier: FishingCatchResult['sizeTier'] =
    normSize >= 0.86
      ? 'Trophy!'
      : normSize >= 0.64
        ? 'Big'
        : normSize >= 0.28
          ? 'Standard'
          : 'Small';

  const prev = existingRecords[picked.id];
  const isNewSpecies = !prev || prev.count === 0;
  const isNewRecord = !prev || sizeCm > prev.bestSizeCm;

  const xpBonus =
    (perfectHook ? 8 : 0) +
    (inHotspot ? 10 : 0) +
    (sizeTier === 'Trophy!' ? 12 : 0) +
    (isNewSpecies ? 15 : 0);
  const xpEarned = picked.xpReward + xpBonus;
  const carrotsEarned = picked.carrotReward + (sizeTier === 'Trophy!' ? 5 : 0);

  return {
    speciesId: picked.id,
    name: picked.name,
    rarity: picked.rarity,
    sizeCm,
    sizeTier,
    isNewSpecies,
    isNewRecord,
    inHotspot,
    perfectHook,
    waterBody,
    xpEarned,
    carrotsEarned,
    goldenCarrotsEarned: picked.goldenCarrots ?? 0,
    cloversEarned: picked.clovers ?? 0,
  };
}
