import * as THREE from 'three';
import { BURROW_ROOMS } from './burrowMansion';
import { FISH_SPECIES } from './fishingData';
import {
  BurrowRoomId,
  DecorSaveData,
  DecorSetId,
  DecorSlotType,
  FishingSaveState,
} from './types';

// ============================================================================
// Home Burrow Mansion Decorating System
// 4 sets x 12 items (48) + 4 set completion bonus specials = 52 unique meshes!
// Zero added lights · Shared materials · Active-room only rendering
// ============================================================================

export type DecorSource = 'starter' | 'shop' | 'orders' | 'fishing' | 'lodge' | 'set_bonus';

export interface DecorPrice {
  carrots?: number;
  goldenCarrots?: number;
}

export interface DecorSetMeta {
  id: DecorSetId;
  name: string;
  tagline: string;
  accentHex: string;
  softBgHex: string;
  borderHex: string;
  bonusItemId: string;
}

export interface DecorItemDef {
  id: string;
  name: string;
  setId: DecorSetId;
  slot: DecorSlotType;
  source: DecorSource;
  price?: DecorPrice;
  hint: string;
  accentHex: string;
  secondaryHex: string;
}

export interface DecorSpotDef {
  id: string;
  roomId: BurrowRoomId;
  label: string;
  slot: DecorSlotType;
  /** Offset relative to room center (centerX, centerZ). */
  localX: number;
  localY: number;
  localZ: number;
  rotY: number;
  scale?: number;
  /** True when mounted flat on a wall/above floor so glowing marker hovers upright. */
  isWall?: boolean;
  /** True when suspended from ceiling/arch. */
  isHanging?: boolean;
}

export interface RoomSurfaceOption {
  id: string;
  name: string;
  colorHex: string;
  accentHex: string;
  swatchHex: string;
}

export interface LodgeKeepsakeDef {
  id: string;
  name: string;
  hint: string;
  colorHex: string;
}

export const DECOR_SETS: Record<DecorSetId, DecorSetMeta> = {
  cozy_cottage: {
    id: 'cozy_cottage',
    name: 'Cozy Cottage',
    tagline: 'Quilted floral comforts, warm buttered oak & wild daisies',
    accentHex: '#c96f4c',
    softBgHex: '#fff5ec',
    borderHex: '#e6b89e',
    bonusItemId: 'cc_bonus_chest',
  },
  mountain_lodge: {
    id: 'mountain_lodge',
    name: 'Mountain Lodge',
    tagline: 'Timber bark, woven alpine plaid, glowing amber & pine cones',
    accentHex: '#3f7354',
    softBgHex: '#eff7f1',
    borderHex: '#9ec4ab',
    bonusItemId: 'ml_bonus_hearth',
  },
  garden_party: {
    id: 'garden_party',
    name: 'Garden Party',
    tagline: 'Scrolled ivory iron, blooming rose trellises & sunny teacups',
    accentHex: '#b85086',
    softBgHex: '#fdf1f7',
    borderHex: '#eab4d0',
    bonusItemId: 'gp_bonus_fountain',
  },
  starry_night: {
    id: 'starry_night',
    name: 'Starry Night',
    tagline: 'Velvet indigo clouds, brushed crescent brass & glowing orbs',
    accentHex: '#4f55b8',
    softBgHex: '#f1f2ff',
    borderHex: '#b4b8eb',
    bonusItemId: 'sn_bonus_orrery',
  },
};

export const DECOR_SET_ORDER: DecorSetId[] = [
  'cozy_cottage',
  'mountain_lodge',
  'garden_party',
  'starry_night',
];

export const DECOR_SLOT_LABELS: Record<DecorSlotType, string> = {
  bed: 'Bed',
  seating: 'Seating',
  table: 'Table',
  rug: 'Rug',
  lamp: 'Lamp',
  wall_art: 'Wall Art',
  shelf: 'Shelf',
  plant: 'Plant',
  window: 'Window',
  hanging: 'Hanging',
  tabletop: 'Tabletop',
  special: 'Set Bonus',
};

export const ROOM_WALLPAPERS: RoomSurfaceOption[] = [
  { id: 'warm_plaster', name: 'Honey Plaster', colorHex: '#eed4af', accentHex: '#f6e4c6', swatchHex: '#edd0a4' },
  { id: 'peach_blush', name: 'Peach Cream', colorHex: '#f4cbb7', accentHex: '#fbe2d4', swatchHex: '#f2bfa6' },
  { id: 'sage_meadow', name: 'Meadow Sage', colorHex: '#c4dcc0', accentHex: '#deeee0', swatchHex: '#aecfa9' },
  { id: 'butter_sun', name: 'Buttercup', colorHex: '#f5dfa2', accentHex: '#fcf0cb', swatchHex: '#f0d282' },
  { id: 'sky_breeze', name: 'Morning Sky', colorHex: '#c3e1ee', accentHex: '#dff0f7', swatchHex: '#a5d2e6' },
  { id: 'rose_petal', name: 'Petal Rose', colorHex: '#f0cdd9', accentHex: '#f9e3ea', swatchHex: '#e6b2c4' },
  { id: 'alpine_pine', name: 'Alpine Mist', colorHex: '#b9cfc2', accentHex: '#d9e7df', swatchHex: '#95b8a4' },
  { id: 'starlight_dusk', name: 'Starlight Dusk', colorHex: '#bcc0e6', accentHex: '#dcdef5', swatchHex: '#9ba1d9' },
];

export const ROOM_FLOORINGS: RoomSurfaceOption[] = [
  { id: 'warm_oak', name: 'Warm Oak', colorHex: '#c28751', accentHex: '#a46b38', swatchHex: '#be814a' },
  { id: 'honey_birch', name: 'Honey Birch', colorHex: '#dfc092', accentHex: '#c4a06d', swatchHex: '#d6b480' },
  { id: 'walnut_rich', name: 'Walnut Bark', colorHex: '#8d5634', accentHex: '#693d22', swatchHex: '#834d2c' },
  { id: 'sage_tile', name: 'Sage Tile', colorHex: '#d9e2cf', accentHex: '#9dbf98', swatchHex: '#b4cfaa' },
  { id: 'terracotta', name: 'Clay Cobble', colorHex: '#c98867', accentHex: '#a66849', swatchHex: '#c27e5b' },
  { id: 'river_stone', name: 'River Stone', colorHex: '#c7c1b3', accentHex: '#a19b8d', swatchHex: '#bbb4a4' },
  { id: 'petal_marble', name: 'Cream Marble', colorHex: '#efe2dc', accentHex: '#d6b8b0', swatchHex: '#e8d4cc' },
  { id: 'indigo_slate', name: 'Night Slate', colorHex: '#8c92b8', accentHex: '#646a8f', swatchHex: '#767ca6' },
];

export const LODGE_KEEPSAKES: LodgeKeepsakeDef[] = [
  { id: 'lodge_pinecone', name: 'Gilded Pine Cone', hint: 'Found searching Grand Hare Lodge', colorHex: '#d9a441' },
  { id: 'lodge_compass', name: 'Brass Ridge Compass', hint: 'Found searching Grand Hare Lodge', colorHex: '#c78c3a' },
  { id: 'lodge_mug', name: 'Alpine Cocoa Mug', hint: 'Found searching Grand Hare Lodge', colorHex: '#b84942' },
  { id: 'lodge_snowglobe', name: 'Frost Peak Globe', hint: 'Found searching Grand Hare Lodge', colorHex: '#7ec8e8' },
];

// ============================================================================
// 52 Decor Items (48 Base in 4x12 + 4 Completion Bonus Specials)
// Sources: 8 starter · 24 shop · 16 earn-only (6 orders, 6 fishing, 4 lodge) · 4 set_bonus
// ============================================================================
export const DECOR_ITEMS: DecorItemDef[] = [
  // ---- SET 1: COZY COTTAGE (8 starters + 2 shop + 2 earned + 1 bonus) ----
  { id: 'cc_bed', name: 'Quilted Canopy Bed', setId: 'cozy_cottage', slot: 'bed', source: 'starter', hint: 'Free starter gift', accentHex: '#e38a72', secondaryHex: '#fff3df' },
  { id: 'cc_seating', name: 'Tufted Clover Armchair', setId: 'cozy_cottage', slot: 'seating', source: 'starter', hint: 'Free starter gift', accentHex: '#7da87f', secondaryHex: '#f5dfb8' },
  { id: 'cc_table', name: 'Turned-Oak Tea Table', setId: 'cozy_cottage', slot: 'table', source: 'starter', hint: 'Free starter gift', accentHex: '#c98e59', secondaryHex: '#f7ebd2' },
  { id: 'cc_rug', name: 'Braided Blossom Rug', setId: 'cozy_cottage', slot: 'rug', source: 'starter', hint: 'Free starter gift', accentHex: '#e08a72', secondaryHex: '#f2cf7e' },
  { id: 'cc_lamp', name: 'Tulip Ceramic Lamp', setId: 'cozy_cottage', slot: 'lamp', source: 'starter', hint: 'Free starter gift', accentHex: '#f4c76b', secondaryHex: '#fff5de' },
  { id: 'cc_wall_art', name: 'Pressed Daisy Wreath', setId: 'cozy_cottage', slot: 'wall_art', source: 'starter', hint: 'Free starter gift', accentHex: '#f7f2dc', secondaryHex: '#6eaa64' },
  { id: 'cc_plant', name: 'Terracotta Daisy Pot', setId: 'cozy_cottage', slot: 'plant', source: 'starter', hint: 'Free starter gift', accentHex: '#d27352', secondaryHex: '#68a65a' },
  { id: 'cc_top_teapot', name: 'Buttered Carrot Teapot', setId: 'cozy_cottage', slot: 'tabletop', source: 'starter', hint: 'Free starter gift', accentHex: '#f4cf6b', secondaryHex: '#c96b47' },
  { id: 'cc_shelf', name: 'Scalloped Spice Hutch', setId: 'cozy_cottage', slot: 'shelf', source: 'shop', price: { carrots: 45 }, hint: 'Carpenter Furniture Shop · 45 carrots', accentHex: '#b97e4c', secondaryHex: '#f5e6cf' },
  { id: 'cc_window', name: 'Shuttered Flower Window', setId: 'cozy_cottage', slot: 'window', source: 'shop', price: { carrots: 60 }, hint: 'Carpenter Furniture Shop · 60 carrots', accentHex: '#8db88c', secondaryHex: '#d5f1ff' },
  { id: 'cc_hanging', name: 'Willow Bell Chime', setId: 'cozy_cottage', slot: 'hanging', source: 'orders', hint: 'Earned from Villager Orders', accentHex: '#b58453', secondaryHex: '#f4d37e' },
  { id: 'cc_top_books', name: 'Storybooks & Candle', setId: 'cozy_cottage', slot: 'tabletop', source: 'fishing', hint: 'Earned from Fishing Milestones', accentHex: '#cf6b5d', secondaryHex: '#f7d57e' },
  { id: 'cc_bonus_chest', name: 'Heirloom Quilt Chest', setId: 'cozy_cottage', slot: 'special', source: 'set_bonus', hint: 'Complete all 12 Cozy Cottage items', accentHex: '#d98962', secondaryHex: '#f2c157' },

  // ---- SET 2: MOUNTAIN LODGE (7 shop + 5 earned + 1 bonus) ----
  { id: 'ml_bed', name: 'Antler Log Sleigh Bed', setId: 'mountain_lodge', slot: 'bed', source: 'shop', price: { carrots: 120 }, hint: 'Carpenter Furniture Shop · 120 carrots', accentHex: '#7d5031', secondaryHex: '#b8433c' },
  { id: 'ml_seating', name: 'Plaid Wingback Chair', setId: 'mountain_lodge', slot: 'seating', source: 'shop', price: { carrots: 55 }, hint: 'Carpenter Furniture Shop · 55 carrots', accentHex: '#b54940', secondaryHex: '#593b25' },
  { id: 'ml_table', name: 'Cedar Slab Table', setId: 'mountain_lodge', slot: 'table', source: 'shop', price: { carrots: 45 }, hint: 'Carpenter Furniture Shop · 45 carrots', accentHex: '#875736', secondaryHex: '#d4b48a' },
  { id: 'ml_rug', name: 'Alpine Trail Oval Rug', setId: 'mountain_lodge', slot: 'rug', source: 'shop', price: { carrots: 30 }, hint: 'Carpenter Furniture Shop · 30 carrots', accentHex: '#4f7a59', secondaryHex: '#c95c4d' },
  { id: 'ml_lamp', name: 'Amber Pine Lantern', setId: 'mountain_lodge', slot: 'lamp', source: 'shop', price: { carrots: 25 }, hint: 'Carpenter Furniture Shop · 25 carrots', accentHex: '#e6a847', secondaryHex: '#5d4a3a' },
  { id: 'ml_wall_art', name: 'Carved Peak Medallion', setId: 'mountain_lodge', slot: 'wall_art', source: 'lodge', hint: 'Earned from Lodge Searches', accentHex: '#63432c', secondaryHex: '#d8ebf5' },
  { id: 'ml_shelf', name: 'Timber Boot Cubby', setId: 'mountain_lodge', slot: 'shelf', source: 'orders', hint: 'Earned from Villager Orders', accentHex: '#6e472b', secondaryHex: '#4b7d54' },
  { id: 'ml_plant', name: 'Mini Spruce Tub', setId: 'mountain_lodge', slot: 'plant', source: 'shop', price: { carrots: 20 }, hint: 'Carpenter Furniture Shop · 20 carrots', accentHex: '#3f7c4c', secondaryHex: '#8a5937' },
  { id: 'ml_window', name: 'Cross-Beam Pine Window', setId: 'mountain_lodge', slot: 'window', source: 'lodge', hint: 'Earned from Lodge Searches', accentHex: '#70492b', secondaryHex: '#c8ecfa' },
  { id: 'ml_hanging', name: 'Antler Lantern Mobile', setId: 'mountain_lodge', slot: 'hanging', source: 'fishing', hint: 'Earned from Fishing Milestones', accentHex: '#c9a675', secondaryHex: '#ffcf6b' },
  { id: 'ml_top_cocoa', name: 'Enamel Cocoa Mug Trio', setId: 'mountain_lodge', slot: 'tabletop', source: 'orders', hint: 'Earned from Villager Orders', accentHex: '#b84840', secondaryHex: '#fff4e3' },
  { id: 'ml_top_lantern', name: 'Pinecone Mini Brazier', setId: 'mountain_lodge', slot: 'tabletop', source: 'shop', price: { carrots: 18 }, hint: 'Carpenter Furniture Shop · 18 carrots', accentHex: '#8b5e3c', secondaryHex: '#f5a13d' },
  { id: 'ml_bonus_hearth', name: 'Antler Hearth Candelabra', setId: 'mountain_lodge', slot: 'special', source: 'set_bonus', hint: 'Complete all 12 Mountain Lodge items', accentHex: '#6e4629', secondaryHex: '#ffd166' },

  // ---- SET 3: GARDEN PARTY (8 shop + 4 earned + 1 bonus) ----
  { id: 'gp_bed', name: 'Rose Trellis Canopy Bed', setId: 'garden_party', slot: 'bed', source: 'shop', price: { goldenCarrots: 2 }, hint: 'Carpenter Furniture Shop · 2 Golden Carrots', accentHex: '#e38ab0', secondaryHex: '#fff8fc' },
  { id: 'gp_seating', name: 'Wicker Peacock Chair', setId: 'garden_party', slot: 'seating', source: 'shop', price: { carrots: 65 }, hint: 'Carpenter Furniture Shop · 65 carrots', accentHex: '#e8c78e', secondaryHex: '#e592b5' },
  { id: 'gp_table', name: 'Scrolled Garden Bistro', setId: 'garden_party', slot: 'table', source: 'shop', price: { carrots: 50 }, hint: 'Carpenter Furniture Shop · 50 carrots', accentHex: '#f7f1e6', secondaryHex: '#89ba84' },
  { id: 'gp_rug', name: 'Petal Scallop Mat', setId: 'garden_party', slot: 'rug', source: 'shop', price: { carrots: 28 }, hint: 'Carpenter Furniture Shop · 28 carrots', accentHex: '#f09ebc', secondaryHex: '#f7e58c' },
  { id: 'gp_lamp', name: 'Blossom Bud Floor Lamp', setId: 'garden_party', slot: 'lamp', source: 'shop', price: { carrots: 42 }, hint: 'Carpenter Furniture Shop · 42 carrots', accentHex: '#ffbfcf', secondaryHex: '#7eb374' },
  { id: 'gp_wall_art', name: 'Butterfly Hoop Frame', setId: 'garden_party', slot: 'wall_art', source: 'orders', hint: 'Earned from Villager Orders', accentHex: '#8ad4ea', secondaryHex: '#e6b85c' },
  { id: 'gp_shelf', name: 'Arched Conservatory Rack', setId: 'garden_party', slot: 'shelf', source: 'shop', price: { carrots: 70 }, hint: 'Carpenter Furniture Shop · 70 carrots', accentHex: '#fff6ea', secondaryHex: '#79b372' },
  { id: 'gp_plant', name: 'Rose Topiary Urn', setId: 'garden_party', slot: 'plant', source: 'shop', price: { carrots: 26 }, hint: 'Carpenter Furniture Shop · 26 carrots', accentHex: '#d95c8c', secondaryHex: '#5ca35d' },
  { id: 'gp_window', name: 'Vine-Draped Arch Window', setId: 'garden_party', slot: 'window', source: 'orders', hint: 'Earned from Villager Orders', accentHex: '#6eb06b', secondaryHex: '#d9f4ff' },
  { id: 'gp_hanging', name: 'Paper Lantern Garland', setId: 'garden_party', slot: 'hanging', source: 'fishing', hint: 'Earned from Fishing Milestones', accentHex: '#f7a5c0', secondaryHex: '#ffdf7e' },
  { id: 'gp_top_cake', name: 'Tiered Berry Cake Stand', setId: 'garden_party', slot: 'tabletop', source: 'fishing', hint: 'Earned from Fishing Milestones', accentHex: '#f5b8cb', secondaryHex: '#fff8f2' },
  { id: 'gp_top_vase', name: 'Pitcher of Peonies', setId: 'garden_party', slot: 'tabletop', source: 'shop', price: { carrots: 16 }, hint: 'Carpenter Furniture Shop · 16 carrots', accentHex: '#ff8fb3', secondaryHex: '#f2f7f2' },
  { id: 'gp_bonus_fountain', name: 'Teacup Blossom Fountain', setId: 'garden_party', slot: 'special', source: 'set_bonus', hint: 'Complete all 12 Garden Party items', accentHex: '#f2a2bf', secondaryHex: '#a3e4f5' },

  // ---- SET 4: STARRY NIGHT (7 shop + 5 earned + 1 bonus) ----
  { id: 'sn_bed', name: 'Crescent Cloud Daybed', setId: 'starry_night', slot: 'bed', source: 'shop', price: { goldenCarrots: 3 }, hint: 'Carpenter Furniture Shop · 3 Golden Carrots', accentHex: '#4f56a8', secondaryHex: '#ffd86e' },
  { id: 'sn_seating', name: 'Velvet Stargazer Chaise', setId: 'starry_night', slot: 'seating', source: 'shop', price: { carrots: 78 }, hint: 'Carpenter Furniture Shop · 78 carrots', accentHex: '#5c54a4', secondaryHex: '#f2c85b' },
  { id: 'sn_table', name: 'Astrolabe Moon Table', setId: 'starry_night', slot: 'table', source: 'shop', price: { carrots: 130 }, hint: 'Carpenter Furniture Shop · 130 carrots', accentHex: '#3f4587', secondaryHex: '#f5ca5d' },
  { id: 'sn_rug', name: 'Constellation Round Rug', setId: 'starry_night', slot: 'rug', source: 'shop', price: { carrots: 48 }, hint: 'Carpenter Furniture Shop · 48 carrots', accentHex: '#3a407a', secondaryHex: '#f7d877' },
  { id: 'sn_lamp', name: 'Orbital Moon Lamp', setId: 'starry_night', slot: 'lamp', source: 'shop', price: { carrots: 62 }, hint: 'Carpenter Furniture Shop · 62 carrots', accentHex: '#f7d66b', secondaryHex: '#8d96e8' },
  { id: 'sn_wall_art', name: 'Gilded Star Chart', setId: 'starry_night', slot: 'wall_art', source: 'lodge', hint: 'Earned from Lodge Searches', accentHex: '#2f356e', secondaryHex: '#f5cf64' },
  { id: 'sn_shelf', name: 'Curved Observatory Shelf', setId: 'starry_night', slot: 'shelf', source: 'fishing', hint: 'Earned from Fishing Milestones', accentHex: '#4a4f96', secondaryHex: '#e3b854' },
  { id: 'sn_plant', name: 'Moonpetal Glow Fern', setId: 'starry_night', slot: 'plant', source: 'shop', price: { carrots: 30 }, hint: 'Carpenter Furniture Shop · 30 carrots', accentHex: '#6bd8e6', secondaryHex: '#4f56a8' },
  { id: 'sn_window', name: 'Starlight Dome Window', setId: 'starry_night', slot: 'window', source: 'lodge', hint: 'Earned from Lodge Searches', accentHex: '#293066', secondaryHex: '#ffe585' },
  { id: 'sn_hanging', name: 'Twinkling Planet Chime', setId: 'starry_night', slot: 'hanging', source: 'fishing', hint: 'Earned from Fishing Milestones', accentHex: '#f7d66b', secondaryHex: '#7d88e8' },
  { id: 'sn_top_globe', name: 'Mini Brass Orrery', setId: 'starry_night', slot: 'tabletop', source: 'orders', hint: 'Earned from Villager Orders', accentHex: '#f0c558', secondaryHex: '#6c79de' },
  { id: 'sn_top_crystal', name: 'Starlight Wishing Jar', setId: 'starry_night', slot: 'tabletop', source: 'shop', price: { carrots: 24 }, hint: 'Carpenter Furniture Shop · 24 carrots', accentHex: '#9ed9ff', secondaryHex: '#f5d271' },
  { id: 'sn_bonus_orrery', name: 'Crescent Planetarium', setId: 'starry_night', slot: 'special', source: 'set_bonus', hint: 'Complete all 12 Starry Night items', accentHex: '#464da3', secondaryHex: '#ffe073' },
];

export const DECOR_ITEMS_BY_ID = new Map<string, DecorItemDef>(
  DECOR_ITEMS.map((item) => [item.id, item]),
);

export const BASE_DECOR_ITEMS = DECOR_ITEMS.filter((i) => i.source !== 'set_bonus');
export const SHOP_POOL_ITEMS = DECOR_ITEMS.filter((i) => i.source === 'shop');

export function getSetItems(setId: DecorSetId, includeBonus = false): DecorItemDef[] {
  return DECOR_ITEMS.filter(
    (i) => i.setId === setId && (includeBonus || i.source !== 'set_bonus'),
  );
}

export function getOwnedCountForSet(setId: DecorSetId, ownedIds: string[]): number {
  const owned = new Set(ownedIds);
  return getSetItems(setId, false).filter((i) => owned.has(i.id)).length;
}

export function getTodayKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Deterministic daily 6-item rotation at Carpenter's Village Workshop (nothing expires forever!). */
export function getDailyShopDecorItems(dateKey = getTodayKey()): DecorItemDef[] {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const pool = [...SHOP_POOL_ITEMS];
  // Fisher-Yates using deterministic Mulberry-style seed
  let seed = hash >>> 0;
  const rand = () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 6);
}

/** Returns an unowned earnable item for the given source, or null when all from that source are owned. */
export function pickEarnableDecorItem(
  source: 'orders' | 'fishing' | 'lodge',
  ownedItemIds: string[],
  rngSeed = Date.now(),
): DecorItemDef | null {
  const owned = new Set(ownedItemIds);
  const candidates = DECOR_ITEMS.filter((i) => i.source === source && !owned.has(i.id));
  if (candidates.length === 0) return null;
  const idx = Math.abs(Math.floor(rngSeed)) % candidates.length;
  return candidates[idx];
}

/** Checks if any set is newly complete (12/12 owned) and returns its unclaimed bonus item. */
export function findNewlyCompletedSetBonus(
  ownedItemIds: string[],
  claimedSetBonuses: DecorSetId[],
): { setId: DecorSetId; bonusItem: DecorItemDef } | null {
  const owned = new Set(ownedItemIds);
  const claimed = new Set(claimedSetBonuses);
  for (const setId of DECOR_SET_ORDER) {
    if (claimed.has(setId)) continue;
    const base = getSetItems(setId, false);
    if (base.every((item) => owned.has(item.id))) {
      const bonus = DECOR_ITEMS_BY_ID.get(DECOR_SETS[setId].bonusItemId);
      if (bonus) return { setId, bonusItem: bonus };
    }
  }
  return null;
}

export function formatDecorPrice(price?: DecorPrice): string {
  if (!price) return 'Free';
  const parts: string[] = [];
  if (price.carrots && price.carrots > 0) parts.push(`${price.carrots} carrots`);
  if (price.goldenCarrots && price.goldenCarrots > 0) {
    parts.push(`${price.goldenCarrots} Golden`);
  }
  return parts.join(' + ') || 'Free';
}

// ============================================================================
// Decor Spots Per Room (~8 well-spaced spots per room, clear of doors/quests!)
// ============================================================================
export const DECOR_SPOTS_BY_ROOM: Record<BurrowRoomId, DecorSpotDef[]> = {
  grand_hall: [
    { id: 'gh_rug', roomId: 'grand_hall', label: 'Center Rug', slot: 'rug', localX: 0, localY: 0.03, localZ: 3.4, rotY: 0, scale: 1.25 },
    { id: 'gh_seat_l', roomId: 'grand_hall', label: 'West Hearth Chair', slot: 'seating', localX: -5.4, localY: 0, localZ: 2.0, rotY: 1.15 },
    { id: 'gh_seat_r', roomId: 'grand_hall', label: 'East Hearth Chair', slot: 'seating', localX: 5.4, localY: 0, localZ: 2.0, rotY: -1.15 },
    { id: 'gh_table', roomId: 'grand_hall', label: 'Foyer Side Table', slot: 'table', localX: -6.2, localY: 0, localZ: 6.2, rotY: 0.5 },
    { id: 'gh_top', roomId: 'grand_hall', label: 'Foyer Tabletop', slot: 'tabletop', localX: -6.2, localY: 0.92, localZ: 6.2, rotY: 0.5 },
    { id: 'gh_lamp', roomId: 'grand_hall', label: 'Entry Lamp', slot: 'lamp', localX: 5.4, localY: 0, localZ: 8.4, rotY: -0.4 },
    { id: 'gh_plant', roomId: 'grand_hall', label: 'Grand Fern', slot: 'plant', localX: -5.4, localY: 0, localZ: 8.4, rotY: 0.4 },
    { id: 'gh_special', roomId: 'grand_hall', label: 'Heirloom Showcase', slot: 'special', localX: 6.4, localY: 0, localZ: 5.2, rotY: -0.7 },
  ],
  bedroom: [
    { id: 'br_bed', roomId: 'bedroom', label: 'Nap Bed', slot: 'bed', localX: 2.6, localY: 0, localZ: -3.0, rotY: 0 },
    { id: 'br_rug', roomId: 'bedroom', label: 'Bedroom Rug', slot: 'rug', localX: 0, localY: 0.03, localZ: 1.0, rotY: 0, scale: 0.92 },
    { id: 'br_seat', roomId: 'bedroom', label: 'Reading Chair', slot: 'seating', localX: -5.6, localY: 0, localZ: 2.0, rotY: 1.25 },
    { id: 'br_table', roomId: 'bedroom', label: 'Nightstand', slot: 'table', localX: 6.1, localY: 0, localZ: -2.4, rotY: -0.35, scale: 0.8 },
    { id: 'br_top', roomId: 'bedroom', label: 'Nightstand Item', slot: 'tabletop', localX: 6.1, localY: 0.76, localZ: -2.4, rotY: -0.35, scale: 0.9 },
    { id: 'br_lamp', roomId: 'bedroom', label: 'Bedside Lamp', slot: 'lamp', localX: 5.5, localY: 0, localZ: 2.0, rotY: -0.8 },
    { id: 'br_wall', roomId: 'bedroom', label: 'Back Wall Art', slot: 'wall_art', localX: -0.4, localY: 3.1, localZ: -8.35, rotY: 0, isWall: true },
    { id: 'br_plant', roomId: 'bedroom', label: 'Corner Plant', slot: 'plant', localX: -5.8, localY: 0, localZ: -4.8, rotY: 0.6 },
  ],
  kitchen: [
    { id: 'kt_rug', roomId: 'kitchen', label: 'Kitchen Rug', slot: 'rug', localX: 0, localY: 0.03, localZ: 1.4, rotY: 0, scale: 0.88 },
    { id: 'kt_table', roomId: 'kitchen', label: 'Tea Table', slot: 'table', localX: -5.3, localY: 0, localZ: 1.8, rotY: 0.8 },
    { id: 'kt_top', roomId: 'kitchen', label: 'Table Centerpiece', slot: 'tabletop', localX: -5.3, localY: 0.92, localZ: 1.8, rotY: 0.8 },
    { id: 'kt_seat', roomId: 'kitchen', label: 'Baker Chair', slot: 'seating', localX: -5.8, localY: 0, localZ: -2.2, rotY: 1.2 },
    { id: 'kt_shelf', roomId: 'kitchen', label: 'Spice Shelf', slot: 'shelf', localX: 5.6, localY: 0, localZ: -4.4, rotY: -0.6 },
    { id: 'kt_plant', roomId: 'kitchen', label: 'Herb Pot', slot: 'plant', localX: -4.8, localY: 0, localZ: -5.6, rotY: 0.5 },
    { id: 'kt_lamp', roomId: 'kitchen', label: 'Warm Lamp', slot: 'lamp', localX: 5.9, localY: 0, localZ: 2.2, rotY: -0.9 },
    { id: 'kt_hang', roomId: 'kitchen', label: 'Ceiling Accent', slot: 'hanging', localX: 0, localY: 5.5, localZ: 0.5, rotY: 0, isHanging: true },
  ],
  living_room: [
    { id: 'lr_rug', roomId: 'living_room', label: 'Centerpiece Rug', slot: 'rug', localX: 0, localY: 0.03, localZ: 0.4, rotY: 0, scale: 1.05 },
    { id: 'lr_seat', roomId: 'living_room', label: 'Cozy Chair', slot: 'seating', localX: -5.4, localY: 0, localZ: -1.4, rotY: 1.1 },
    { id: 'lr_seat_r', roomId: 'living_room', label: 'Reading Chair', slot: 'seating', localX: 5.4, localY: 0, localZ: -1.4, rotY: -1.1 },
    { id: 'lr_table', roomId: 'living_room', label: 'Side Table', slot: 'table', localX: 5.2, localY: 0, localZ: 2.6, rotY: -0.5, scale: 0.9 },
    { id: 'lr_top', roomId: 'living_room', label: 'Tabletop Decor', slot: 'tabletop', localX: 5.2, localY: 0.84, localZ: 2.6, rotY: -0.5 },
    { id: 'lr_lamp', roomId: 'living_room', label: 'Floor Lamp', slot: 'lamp', localX: -5.8, localY: 0, localZ: 2.6, rotY: 0.6 },
    { id: 'lr_wall', roomId: 'living_room', label: 'Wall Art', slot: 'wall_art', localX: -4.8, localY: 3.1, localZ: -7.1, rotY: 0.45, isWall: true },
    { id: 'lr_win', roomId: 'living_room', label: 'Bay Window', slot: 'window', localX: 4.8, localY: 2.9, localZ: -7.1, rotY: -0.45, isWall: true },
  ],
  sunroom: [
    { id: 'sr_rug', roomId: 'sunroom', label: 'Garden Mat', slot: 'rug', localX: 0, localY: 0.03, localZ: 3.0, rotY: 0, scale: 0.85 },
    { id: 'sr_plant_l', roomId: 'sunroom', label: 'West Planter', slot: 'plant', localX: -5.0, localY: 0, localZ: 2.0, rotY: 0.8 },
    { id: 'sr_plant_r', roomId: 'sunroom', label: 'East Planter', slot: 'plant', localX: 5.0, localY: 0, localZ: 2.0, rotY: -0.8 },
    { id: 'sr_seat', roomId: 'sunroom', label: 'Conservatory Chair', slot: 'seating', localX: -4.6, localY: 0, localZ: -2.0, rotY: 1.0 },
    { id: 'sr_table', roomId: 'sunroom', label: 'Garden Table', slot: 'table', localX: 4.6, localY: 0, localZ: -2.0, rotY: -0.9 },
    { id: 'sr_top', roomId: 'sunroom', label: 'Centerpiece', slot: 'tabletop', localX: 4.6, localY: 0.92, localZ: -2.0, rotY: -0.9 },
    { id: 'sr_hang', roomId: 'sunroom', label: 'Skylight Garland', slot: 'hanging', localX: 0, localY: 6.1, localZ: -0.5, rotY: 0, isHanging: true },
    { id: 'sr_special', roomId: 'sunroom', label: 'Center Showcase', slot: 'special', localX: 0, localY: 0, localZ: 4.2, rotY: 0 },
  ],
  library: [
    { id: 'lb_rug', roomId: 'library', label: 'Reading Rug', slot: 'rug', localX: 0, localY: 0.03, localZ: 2.4, rotY: 0, scale: 0.9 },
    { id: 'lb_seat', roomId: 'library', label: 'Reading Chair', slot: 'seating', localX: -4.8, localY: 0, localZ: 0.4, rotY: 1.2 },
    { id: 'lb_table', roomId: 'library', label: 'Study Desk', slot: 'table', localX: 4.8, localY: 0, localZ: 0.4, rotY: -1.1 },
    { id: 'lb_top', roomId: 'library', label: 'Desk Keepsake', slot: 'tabletop', localX: 4.8, localY: 0.92, localZ: 0.4, rotY: -1.1 },
    { id: 'lb_lamp', roomId: 'library', label: 'Reading Lamp', slot: 'lamp', localX: -5.4, localY: 0, localZ: 3.4, rotY: 0.6 },
    { id: 'lb_shelf', roomId: 'library', label: 'Side Shelf', slot: 'shelf', localX: 5.4, localY: 0, localZ: 3.6, rotY: -0.8 },
    { id: 'lb_plant', roomId: 'library', label: 'Fern Pot', slot: 'plant', localX: -5.4, localY: 0, localZ: -3.2, rotY: 0.5 },
    { id: 'lb_hang', roomId: 'library', label: 'Dome Chime', slot: 'hanging', localX: 0, localY: 6.0, localZ: -0.5, rotY: 0, isHanging: true },
  ],
  craft_studio: [
    { id: 'cs_rug', roomId: 'craft_studio', label: 'Studio Rug', slot: 'rug', localX: 0, localY: 0.03, localZ: 2.6, rotY: 0, scale: 0.85 },
    { id: 'cs_seat', roomId: 'craft_studio', label: 'Maker Chair', slot: 'seating', localX: -5.4, localY: 0, localZ: 1.4, rotY: 1.2 },
    { id: 'cs_table', roomId: 'craft_studio', label: 'Supply Table', slot: 'table', localX: 5.4, localY: 0, localZ: 1.4, rotY: -1.0 },
    { id: 'cs_top', roomId: 'craft_studio', label: 'Studio Prop', slot: 'tabletop', localX: 5.4, localY: 0.92, localZ: 1.4, rotY: -1.0 },
    { id: 'cs_shelf', roomId: 'craft_studio', label: 'Paint Shelf', slot: 'shelf', localX: -5.6, localY: 0, localZ: -2.6, rotY: 0.8 },
    { id: 'cs_lamp', roomId: 'craft_studio', label: 'Studio Lamp', slot: 'lamp', localX: 5.8, localY: 0, localZ: -2.4, rotY: -0.8 },
    { id: 'cs_wall', roomId: 'craft_studio', label: 'Gallery Frame', slot: 'wall_art', localX: 0, localY: 3.1, localZ: -8.25, rotY: 0, isWall: true },
    { id: 'cs_hang', roomId: 'craft_studio', label: 'Hanging Mobile', slot: 'hanging', localX: 0, localY: 5.8, localZ: 0.2, rotY: 0, isHanging: true },
  ],
  trophy_room: [
    { id: 'tr_rug', roomId: 'trophy_room', label: 'Gallery Runner', slot: 'rug', localX: 0, localY: 0.03, localZ: 3.0, rotY: 0, scale: 0.88 },
    { id: 'tr_lamp_l', roomId: 'trophy_room', label: 'West Lamp', slot: 'lamp', localX: -5.4, localY: 0, localZ: 2.0, rotY: 0.6 },
    { id: 'tr_lamp_r', roomId: 'trophy_room', label: 'East Lamp', slot: 'lamp', localX: 5.4, localY: 0, localZ: 2.0, rotY: -0.6 },
    { id: 'tr_seat', roomId: 'trophy_room', label: 'Viewing Chair', slot: 'seating', localX: 0, localY: 0, localZ: 3.6, rotY: Math.PI },
    { id: 'tr_plant', roomId: 'trophy_room', label: 'Gallery Urn', slot: 'plant', localX: -5.8, localY: 0, localZ: -2.6, rotY: 0.6 },
    { id: 'tr_shelf', roomId: 'trophy_room', label: 'Curio Shelf', slot: 'shelf', localX: 5.8, localY: 0, localZ: -2.6, rotY: -0.6 },
    { id: 'tr_wall', roomId: 'trophy_room', label: 'Honor Crest', slot: 'wall_art', localX: 0, localY: 3.4, localZ: -9.5, rotY: 0, isWall: true },
    { id: 'tr_special', roomId: 'trophy_room', label: 'Grand Reward', slot: 'special', localX: 0, localY: 0, localZ: -5.6, rotY: 0 },
  ],
  treehouse_loft: [
    { id: 'tl_bed', roomId: 'treehouse_loft', label: 'Canopy Daybed', slot: 'bed', localX: -6.6, localY: 3.0, localZ: -3.2, rotY: 0.7, scale: 0.9 },
    { id: 'tl_rug', roomId: 'treehouse_loft', label: 'Loft Rug', slot: 'rug', localX: -5.4, localY: 0.03, localZ: 1.8, rotY: 0, scale: 0.8 },
    { id: 'tl_seat', roomId: 'treehouse_loft', label: 'Window Chair', slot: 'seating', localX: 6.8, localY: 3.0, localZ: -3.4, rotY: -0.8 },
    { id: 'tl_table', roomId: 'treehouse_loft', label: 'Loft Tea Table', slot: 'table', localX: 5.4, localY: 0, localZ: 2.2, rotY: -0.6, scale: 0.85 },
    { id: 'tl_top', roomId: 'treehouse_loft', label: 'Loft Tabletop', slot: 'tabletop', localX: 5.4, localY: 0.78, localZ: 2.2, rotY: -0.6 },
    { id: 'tl_lamp', roomId: 'treehouse_loft', label: 'Landing Lamp', slot: 'lamp', localX: -5.6, localY: 0, localZ: 3.8, rotY: 0.4 },
    { id: 'tl_plant', roomId: 'treehouse_loft', label: 'Canopy Fern', slot: 'plant', localX: 5.6, localY: 0, localZ: 4.4, rotY: -0.5 },
    { id: 'tl_hang', roomId: 'treehouse_loft', label: 'Canopy Chime', slot: 'hanging', localX: 0, localY: 6.9, localZ: 2.6, rotY: 0, isHanging: true },
  ],
};

export function getItemsForSpot(slot: DecorSlotType): DecorItemDef[] {
  if (slot === 'special') {
    return DECOR_ITEMS.filter((i) => i.slot === 'special');
  }
  return DECOR_ITEMS.filter((i) => i.slot === slot);
}

// ============================================================================
// 3D Rounded Multi-Part Furniture Builder (Zero Lights, Shared Materials!)
// Every item has a distinct animated-film silhouette — NO blocky primitives!
// ============================================================================

interface SharedDecorMats {
  oak: THREE.MeshLambertMaterial;
  walnut: THREE.MeshLambertMaterial;
  birch: THREE.MeshLambertMaterial;
  cream: THREE.MeshLambertMaterial;
  gold: THREE.MeshLambertMaterial;
  brass: THREE.MeshLambertMaterial;
  iron: THREE.MeshLambertMaterial;
  clay: THREE.MeshLambertMaterial;
  sage: THREE.MeshLambertMaterial;
  pine: THREE.MeshLambertMaterial;
  coral: THREE.MeshLambertMaterial;
  rose: THREE.MeshLambertMaterial;
  plum: THREE.MeshLambertMaterial;
  indigo: THREE.MeshLambertMaterial;
  butter: THREE.MeshLambertMaterial;
  sky: THREE.MeshLambertMaterial;
  glass: THREE.MeshBasicMaterial;
  glowWarm: THREE.MeshBasicMaterial;
  glowCool: THREE.MeshBasicMaterial;
  glowSpot: THREE.MeshBasicMaterial;
  outlineGhost: THREE.MeshBasicMaterial;
}

function createSharedMats(): { mats: SharedDecorMats; list: THREE.Material[] } {
  const list: THREE.Material[] = [];
  const mk = <T extends THREE.Material>(m: T): T => {
    list.push(m);
    return m;
  };
  const lam = (color: number, em = 0x241910, emI = 0.2) =>
    mk(new THREE.MeshLambertMaterial({ color, emissive: em, emissiveIntensity: emI }));

  return {
    list,
    mats: {
      oak: lam(0xc98e59, 0x3b2412, 0.18),
      walnut: lam(0x6d452a, 0x23140b, 0.18),
      birch: lam(0xead0a8, 0x3d301e, 0.2),
      cream: lam(0xfff5e4, 0x4b402d, 0.24),
      gold: lam(0xf4c44e, 0x6b4b0e, 0.36),
      brass: lam(0xd49c45, 0x4f350c, 0.28),
      iron: lam(0x525d69, 0x1a1e24, 0.2),
      clay: lam(0xc97352, 0x3f1e14, 0.18),
      sage: lam(0x7aa97d, 0x1f3622, 0.2),
      pine: lam(0x3f7b4c, 0x16301b, 0.22),
      coral: lam(0xe3846b, 0x471f16, 0.2),
      rose: lam(0xe590b4, 0x4a2034, 0.22),
      plum: lam(0x9b5a7c, 0x321a27, 0.2),
      indigo: lam(0x464da3, 0x1d204f, 0.28),
      butter: lam(0xf4cf6b, 0x4f3c11, 0.24),
      sky: lam(0x88cde8, 0x1d4052, 0.24),
      glass: mk(new THREE.MeshBasicMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.42 })),
      glowWarm: mk(new THREE.MeshBasicMaterial({ color: 0xffe6a3 })),
      glowCool: mk(new THREE.MeshBasicMaterial({ color: 0x9cefff })),
      glowSpot: mk(
        new THREE.MeshBasicMaterial({
          color: 0xffdf7e,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
      outlineGhost: mk(
        new THREE.MeshBasicMaterial({
          color: 0xb9aa96,
          transparent: true,
          opacity: 0.26,
          wireframe: true,
        }),
      ),
    },
  };
}

function addMesh(
  parent: THREE.Object3D,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.Mesh {
  const m = new THREE.Mesh(track(geo), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

function buildLatheVase(profile: Array<[number, number]>, segs = 14): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.01, r), y));
  return new THREE.LatheGeometry(pts, segs);
}

function buildDecorMesh(
  itemId: string,
  mats: SharedDecorMats,
  track: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  g.name = `decor_item_${itemId}`;
  const a = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
    addMesh(g, track, geo, mat, x, y, z, rx, ry, rz, sx, sy, sz);

  switch (itemId) {
    // ====================== COZY COTTAGE (Hero Set!) ======================
    case 'cc_bed': {
      // Scalloped turned-oak canopy bed with plump patchwork quilt & pillows
      a(new THREE.CylinderGeometry(1.48, 1.56, 0.34, 18), mats.oak, 0, 0.28, 0, 0, 0, 0, 1.0, 1.0, 1.25);
      // Four turned finials
      const post = buildLatheVase([[0.16, 0], [0.18, 0.35], [0.11, 0.9], [0.15, 1.8], [0.1, 2.3], [0.18, 2.55], [0.06, 2.75]], 10);
      for (const [px, pz] of [[-1.18, -1.52], [1.18, -1.52], [-1.18, 1.52], [1.18, 1.52]]) {
        a(post.clone(), mats.oak, px, 0.14, pz);
      }
      // Scalloped arch headboard + canopy swag
      a(new THREE.TorusGeometry(1.18, 0.14, 8, 18, Math.PI), mats.oak, 0, 1.7, -1.52);
      a(new THREE.SphereGeometry(0.45, 10, 8), mats.coral, 0, 2.95, -1.52, 0, 0, 0, 1.2, 0.45, 0.5);
      // Plump mattress & folded coral quilt
      a(new THREE.SphereGeometry(1.26, 14, 10), mats.cream, 0, 0.62, 0, 0, 0, 0, 1.02, 0.28, 1.3);
      a(new THREE.SphereGeometry(1.29, 14, 10), mats.coral, 0, 0.72, 0.48, 0, 0, 0, 1.04, 0.29, 0.92);
      a(new THREE.SphereGeometry(0.95, 12, 8), mats.butter, 0, 0.9, 0.12, 0, 0, 0, 1.22, 0.12, 0.36);
      // Twin ruffled pillows
      a(new THREE.SphereGeometry(0.46, 10, 8), mats.cream, -0.5, 0.96, -1.05, 0, 0, 0.08, 1.15, 0.5, 0.76);
      a(new THREE.SphereGeometry(0.44, 10, 8), mats.sage, 0.5, 0.96, -1.05, 0, 0, -0.08, 1.1, 0.48, 0.74);
      break;
    }
    case 'cc_seating': {
      // Tufted rounded clover armchair with wooden splayed legs & cushion
      const leg = buildLatheVase([[0.08, 0], [0.11, 0.38]], 8);
      for (const [lx, lz, rz] of [[-0.58, -0.52, -0.18], [0.58, -0.52, 0.18], [-0.58, 0.52, -0.18], [0.58, 0.52, 0.18]]) {
        a(leg.clone(), mats.oak, lx, 0, lz, 0, 0, rz);
      }
      a(new THREE.SphereGeometry(0.88, 14, 10), mats.sage, 0, 0.56, 0.05, 0, 0, 0, 1.05, 0.38, 0.96);
      a(new THREE.SphereGeometry(0.85, 14, 10), mats.sage, 0, 1.18, -0.52, 0.18, 0, 0, 1.04, 0.72, 0.4);
      a(new THREE.TorusGeometry(0.46, 0.2, 9, 14, Math.PI), mats.sage, -0.74, 0.68, 0.02, 0, Math.PI * 0.5);
      a(new THREE.TorusGeometry(0.46, 0.2, 9, 14, Math.PI), mats.sage, 0.74, 0.68, 0.02, 0, Math.PI * 0.5);
      a(new THREE.SphereGeometry(0.32, 9, 7), mats.butter, 0, 0.92, -0.18, 0, 0, 0, 1.2, 0.72, 0.6);
      break;
    }
    case 'cc_table': {
      // Turned-oak farmhouse pedestal tea table with scalloped apron & lace runner
      const ped = buildLatheVase([[0.68, 0], [0.55, 0.12], [0.22, 0.25], [0.36, 0.5], [0.2, 0.74], [0.42, 0.84]], 14);
      a(ped, mats.oak, 0, 0, 0);
      a(new THREE.CylinderGeometry(1.18, 1.12, 0.14, 22), mats.birch, 0, 0.86, 0);
      a(new THREE.TorusGeometry(1.14, 0.05, 7, 22), mats.oak, 0, 0.82, 0, Math.PI * 0.5);
      a(new THREE.CylinderGeometry(0.76, 0.78, 0.03, 18), mats.cream, 0, 0.94, 0);
      break;
    }
    case 'cc_rug': {
      // Layered scalloped braided blossom rug
      a(new THREE.CylinderGeometry(2.5, 2.55, 0.035, 28), mats.coral, 0, 0.018, 0);
      a(new THREE.CylinderGeometry(2.05, 2.08, 0.04, 26), mats.cream, 0, 0.022, 0);
      a(new THREE.CylinderGeometry(1.52, 1.55, 0.044, 24), mats.butter, 0, 0.026, 0);
      a(new THREE.CylinderGeometry(0.88, 0.9, 0.048, 20), mats.sage, 0, 0.03, 0);
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        a(new THREE.SphereGeometry(0.32, 8, 6), mats.coral, Math.cos(ang) * 2.48, 0.02, Math.sin(ang) * 2.48, 0, 0, 0, 1, 0.12, 1);
      }
      break;
    }
    case 'cc_lamp': {
      // Ceramic bulb base + pleated tulip shade
      const base = buildLatheVase([[0.36, 0], [0.42, 0.25], [0.34, 0.56], [0.1, 0.72], [0.09, 1.55]], 14);
      a(base, mats.cream, 0, 0, 0);
      a(new THREE.CylinderGeometry(0.24, 0.58, 0.56, 16, 1, true), mats.butter, 0, 1.65, 0);
      a(new THREE.SphereGeometry(0.18, 9, 7), mats.glowWarm, 0, 1.5, 0);
      a(new THREE.TorusGeometry(0.58, 0.04, 7, 18), mats.coral, 0, 1.38, 0, Math.PI * 0.5);
      break;
    }
    case 'cc_wall_art': {
      // Pressed daisy wreath with coral bow
      a(new THREE.TorusGeometry(0.82, 0.14, 9, 24), mats.sage, 0, 0, 0);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        a(new THREE.SphereGeometry(0.16, 8, 6), mats.cream, Math.cos(ang) * 0.82, Math.sin(ang) * 0.82, 0.14);
        a(new THREE.SphereGeometry(0.08, 7, 5), mats.butter, Math.cos(ang) * 0.82, Math.sin(ang) * 0.82, 0.24);
      }
      a(new THREE.SphereGeometry(0.18, 8, 6), mats.coral, 0, -0.88, 0.16, 0, 0, 0, 1.5, 0.8, 0.6);
      break;
    }
    case 'cc_shelf': {
      // Scalloped arched spice hutch filled with rounded jars
      a(new THREE.CylinderGeometry(0.95, 1.0, 2.2, 16, 1, false, Math.PI * 0.5, Math.PI), mats.oak, 0, 1.1, -0.2);
      a(new THREE.TorusGeometry(0.94, 0.1, 8, 18, Math.PI), mats.oak, 0, 2.15, 0);
      for (const y of [0.65, 1.3, 1.9]) {
        a(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 16), mats.birch, 0, y, 0.05, 0, 0, 0, 1.0, 1.0, 0.55);
      }
      a(new THREE.SphereGeometry(0.18, 9, 7), mats.coral, -0.4, 0.86, 0.12);
      a(new THREE.CylinderGeometry(0.14, 0.16, 0.34, 10), mats.butter, 0.1, 0.86, 0.12);
      a(new THREE.CylinderGeometry(0.14, 0.15, 0.3, 10), mats.sage, 0.45, 0.84, 0.12);
      a(new THREE.SphereGeometry(0.2, 9, 7), mats.sky, -0.22, 1.52, 0.12);
      a(new THREE.CylinderGeometry(0.13, 0.16, 0.38, 10), mats.coral, 0.28, 1.52, 0.12);
      break;
    }
    case 'cc_plant': {
      // Flared terracotta pot filled with smiling white daisies
      a(buildLatheVase([[0.42, 0], [0.56, 0.68], [0.62, 0.78], [0.54, 0.84]], 14), mats.clay, 0, 0, 0);
      a(new THREE.SphereGeometry(0.54, 11, 8), mats.sage, 0, 0.96, 0, 0, 0, 0, 1.0, 0.75, 1.0);
      for (const [fx, fy, fz] of [[-0.28, 1.32, 0.15], [0.24, 1.38, -0.1], [0, 1.48, 0.18]]) {
        a(new THREE.SphereGeometry(0.19, 8, 6), mats.cream, fx, fy, fz, 0, 0, 0, 1.0, 0.45, 1.0);
        a(new THREE.SphereGeometry(0.09, 7, 5), mats.butter, fx, fy + 0.08, fz);
      }
      break;
    }
    case 'cc_window': {
      // Curved arched cottage window with sage shutters & flowerbox
      a(new THREE.CircleGeometry(0.95, 20), mats.sky, 0, 0.15, 0.02);
      a(new THREE.TorusGeometry(0.98, 0.12, 8, 22), mats.cream, 0, 0.15, 0.06);
      a(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), mats.cream, 0, 0.15, 0.08);
      a(new THREE.CylinderGeometry(0.04, 0.04, 1.9, 6), mats.cream, 0, 0.15, 0.08, 0, 0, Math.PI * 0.5);
      a(new THREE.BoxGeometry(0.45, 1.55, 0.08), mats.sage, -1.24, 0.05, 0.08, 0, 0.15);
      a(new THREE.BoxGeometry(0.45, 1.55, 0.08), mats.sage, 1.24, 0.05, 0.08, 0, -0.15);
      a(new THREE.CylinderGeometry(0.28, 0.24, 1.6, 8), mats.oak, 0, -0.92, 0.22, 0, 0, Math.PI * 0.5);
      a(new THREE.SphereGeometry(0.22, 8, 6), mats.coral, -0.35, -0.68, 0.25);
      a(new THREE.SphereGeometry(0.2, 8, 6), mats.butter, 0.25, -0.66, 0.25);
      break;
    }
    case 'cc_hanging': {
      // Woven willow hoop bell chime with dangling brass bells
      a(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 5), mats.oak, 0, 0.5, 0);
      a(new THREE.TorusGeometry(0.85, 0.07, 7, 20), mats.oak, 0, 0, 0, Math.PI * 0.5);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const bx = Math.cos(ang) * 0.85;
        const bz = Math.sin(ang) * 0.85;
        a(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 5), mats.cream, bx, -0.28, bz);
        a(new THREE.ConeGeometry(0.14, 0.26, 9), mats.gold, bx, -0.64, bz);
      }
      break;
    }
    case 'cc_top_teapot': {
      // Chubby buttered teapot with curved spout & teacup
      a(new THREE.SphereGeometry(0.28, 12, 10), mats.butter, -0.12, 0.24, 0, 0, 0, 0, 1.1, 0.9, 1.0);
      a(new THREE.TorusGeometry(0.15, 0.035, 6, 12, Math.PI), mats.gold, -0.38, 0.26, 0, 0, 0, Math.PI * 0.5);
      a(new THREE.CylinderGeometry(0.04, 0.07, 0.24, 7), mats.butter, 0.16, 0.28, 0, 0, 0, -0.7);
      a(new THREE.SphereGeometry(0.07, 7, 6), mats.coral, -0.12, 0.52, 0);
      a(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 10), mats.cream, 0.36, 0.08, 0.12);
      break;
    }
    case 'cc_top_books': {
      // Rounded storybook stack topped with glowing honey candle
      a(new THREE.BoxGeometry(0.46, 0.12, 0.34), mats.coral, 0, 0.06, 0, 0, 0.15);
      a(new THREE.BoxGeometry(0.42, 0.11, 0.32), mats.sage, 0.02, 0.17, 0, 0, -0.12);
      a(new THREE.CylinderGeometry(0.09, 0.11, 0.26, 10), mats.cream, 0, 0.35, 0);
      a(new THREE.SphereGeometry(0.055, 7, 6), mats.glowWarm, 0, 0.54, 0, 0, 0, 0, 0.8, 1.4, 0.8);
      break;
    }
    case 'cc_bonus_chest': {
      // Heirloom domed quilt chest with brass straps & folded blanket
      a(new THREE.CylinderGeometry(0.75, 0.72, 1.55, 16, 1, false, 0, Math.PI), mats.oak, 0, 0.56, 0, 0, 0, Math.PI * 0.5);
      a(new THREE.BoxGeometry(1.52, 0.56, 1.1), mats.walnut, 0, 0.28, 0);
      a(new THREE.TorusGeometry(0.56, 0.05, 7, 16, Math.PI), mats.gold, -0.45, 0.56, 0, 0, Math.PI * 0.5);
      a(new THREE.TorusGeometry(0.56, 0.05, 7, 16, Math.PI), mats.gold, 0.45, 0.56, 0, 0, Math.PI * 0.5);
      a(new THREE.SphereGeometry(0.24, 9, 7), mats.coral, 0, 1.16, 0, 0, 0, 0, 2.2, 0.55, 1.0);
      a(new THREE.SphereGeometry(0.12, 8, 6), mats.gold, 0, 0.52, 0.58);
      break;
    }

    // ====================== MOUNTAIN LODGE ======================
    case 'ml_bed': {
      // Timber log sleigh bed with curved red plaid quilt & carved antlers
      a(new THREE.CylinderGeometry(0.22, 0.24, 2.9, 10), mats.walnut, 0, 0.35, -1.48, 0, 0, Math.PI * 0.5);
      a(new THREE.CylinderGeometry(0.22, 0.24, 2.9, 10), mats.walnut, 0, 0.35, 1.48, 0, 0, Math.PI * 0.5);
      a(new THREE.BoxGeometry(2.6, 0.42, 3.05), mats.oak, 0, 0.45, 0);
      a(new THREE.SphereGeometry(1.22, 13, 9), mats.cream, 0, 0.72, 0, 0, 0, 0, 1.0, 0.28, 1.24);
      a(new THREE.SphereGeometry(1.24, 13, 9), mats.clay, 0, 0.8, 0.45, 0, 0, 0, 1.02, 0.3, 0.88);
      a(new THREE.CylinderGeometry(0.12, 0.06, 1.1, 7), mats.birch, -0.7, 1.65, -1.45, 0, 0, 0.55);
      a(new THREE.CylinderGeometry(0.12, 0.06, 1.1, 7), mats.birch, 0.7, 1.65, -1.45, 0, 0, -0.55);
      a(new THREE.SphereGeometry(0.45, 9, 7), mats.pine, -0.45, 1.02, -0.95, 0, 0, 0, 1.15, 0.48, 0.75);
      a(new THREE.SphereGeometry(0.45, 9, 7), mats.cream, 0.45, 1.02, -0.95, 0, 0, 0, 1.1, 0.46, 0.72);
      break;
    }
    case 'ml_seating': {
      // Deep alpine plaid wingback armchair
      a(new THREE.CylinderGeometry(0.75, 0.65, 0.48, 14), mats.walnut, 0, 0.24, 0);
      a(new THREE.SphereGeometry(0.86, 12, 9), mats.clay, 0, 0.58, 0.05, 0, 0, 0, 1.0, 0.36, 0.92);
      a(new THREE.SphereGeometry(0.82, 12, 9), mats.clay, 0, 1.38, -0.46, 0.12, 0, 0, 0.96, 0.95, 0.36);
      a(new THREE.SphereGeometry(0.32, 9, 7), mats.clay, -0.78, 1.62, -0.22, 0, 0, 0, 0.42, 0.95, 0.95);
      a(new THREE.SphereGeometry(0.32, 9, 7), mats.clay, 0.78, 1.62, -0.22, 0, 0, 0, 0.42, 0.95, 0.95);
      a(new THREE.SphereGeometry(0.28, 8, 6), mats.pine, 0, 0.96, -0.18, 0, 0, 0, 1.25, 0.75, 0.55);
      break;
    }
    case 'ml_table': {
      // Live-edge cedar slice slab table with crossed log trestle
      a(new THREE.CylinderGeometry(1.18, 1.22, 0.22, 18), mats.walnut, 0, 0.84, 0, 0, 0, 0, 1.15, 1, 0.92);
      a(new THREE.CylinderGeometry(1.06, 1.08, 0.06, 18), mats.birch, 0, 0.95, 0, 0, 0, 0, 1.12, 1, 0.88);
      a(new THREE.CylinderGeometry(0.16, 0.2, 1.05, 8), mats.oak, -0.5, 0.42, 0, 0, 0, -0.35);
      a(new THREE.CylinderGeometry(0.16, 0.2, 1.05, 8), mats.oak, 0.5, 0.42, 0, 0, 0, 0.35);
      break;
    }
    case 'ml_rug': {
      // Woven alpine diamond oval rug
      a(new THREE.CylinderGeometry(2.3, 2.34, 0.036, 24), mats.pine, 0, 0.018, 0, 0, 0, 0, 1.2, 1, 0.85);
      a(new THREE.CylinderGeometry(1.75, 1.78, 0.04, 22), mats.cream, 0, 0.022, 0, 0, 0, 0, 1.18, 1, 0.82);
      a(new THREE.CylinderGeometry(1.1, 1.12, 0.045, 20), mats.clay, 0, 0.026, 0, 0, 0, 0, 1.15, 1, 0.8);
      a(new THREE.OctahedronGeometry(0.45, 0), mats.butter, 0, 0.03, 0, Math.PI * 0.5, 0, 0, 1, 1, 0.08);
      break;
    }
    case 'ml_lamp': {
      // Timber-framed amber lodge lantern floor lamp
      a(new THREE.CylinderGeometry(0.32, 0.42, 0.2, 10), mats.walnut, 0, 0.1, 0);
      a(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 8), mats.walnut, 0, 0.96, 0);
      a(new THREE.CylinderGeometry(0.06, 0.06, 0.55, 6), mats.iron, 0.2, 1.78, 0, 0, 0, Math.PI * 0.5);
      a(new THREE.ConeGeometry(0.36, 0.26, 8), mats.iron, 0.44, 1.66, 0);
      a(new THREE.SphereGeometry(0.22, 9, 7), mats.glowWarm, 0.44, 1.38, 0, 0, 0, 0, 1, 1.25, 1);
      break;
    }
    case 'ml_wall_art': {
      // Round carved alpine mountain peak medallion
      a(new THREE.TorusGeometry(0.86, 0.13, 8, 22), mats.walnut, 0, 0, 0);
      a(new THREE.CircleGeometry(0.82, 20), mats.sky, 0, 0, -0.02);
      a(new THREE.ConeGeometry(0.46, 0.72, 6), mats.pine, -0.22, -0.1, 0.06);
      a(new THREE.ConeGeometry(0.55, 0.95, 6), mats.iron, 0.16, 0.02, 0.04);
      a(new THREE.ConeGeometry(0.24, 0.36, 6), mats.cream, 0.16, 0.34, 0.06);
      break;
    }
    case 'ml_shelf': {
      // Timber cubby bench rack with alpine pine accent
      a(new THREE.CylinderGeometry(0.9, 0.95, 0.16, 14), mats.oak, 0, 0.5, 0, 0, 0, 0, 1.25, 1, 0.55);
      a(new THREE.CylinderGeometry(0.9, 0.95, 0.14, 14), mats.oak, 0, 1.35, 0, 0, 0, 0, 1.25, 1, 0.55);
      a(new THREE.CylinderGeometry(0.9, 0.95, 0.16, 14), mats.oak, 0, 2.05, 0, 0, 0, 0, 1.25, 1, 0.55);
      a(new THREE.CylinderGeometry(0.11, 0.13, 2.1, 8), mats.walnut, -0.92, 1.05, 0);
      a(new THREE.CylinderGeometry(0.11, 0.13, 2.1, 8), mats.walnut, 0.92, 1.05, 0);
      a(new THREE.SphereGeometry(0.24, 8, 6), mats.clay, -0.35, 1.58, 0.05);
      a(new THREE.ConeGeometry(0.22, 0.52, 8), mats.pine, 0.38, 1.66, 0.05);
      break;
    }
    case 'ml_plant': {
      // Coopered wooden tub with tiered evergreen mini-spruce
      a(new THREE.CylinderGeometry(0.56, 0.45, 0.65, 12), mats.oak, 0, 0.32, 0);
      a(new THREE.TorusGeometry(0.52, 0.04, 6, 14), mats.iron, 0, 0.5, 0, Math.PI * 0.5);
      a(new THREE.ConeGeometry(0.68, 0.9, 10), mats.pine, 0, 1.02, 0);
      a(new THREE.ConeGeometry(0.52, 0.8, 10), mats.sage, 0, 1.54, 0);
      a(new THREE.ConeGeometry(0.32, 0.62, 9), mats.pine, 0, 1.98, 0);
      break;
    }
    case 'ml_window': {
      // Arched lodge window with bold timber cross-beams
      a(new THREE.CircleGeometry(0.96, 18), mats.sky, 0, 0.1, 0.02);
      a(new THREE.TorusGeometry(0.98, 0.14, 8, 20), mats.walnut, 0, 0.1, 0.06);
      a(new THREE.BoxGeometry(0.14, 1.9, 0.12), mats.walnut, 0, 0.1, 0.08, 0, 0, 0.78);
      a(new THREE.BoxGeometry(0.14, 1.9, 0.12), mats.walnut, 0, 0.1, 0.08, 0, 0, -0.78);
      break;
    }
    case 'ml_hanging': {
      // Suspended antler wheel holding warm amber globes
      a(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), mats.iron, 0, 0.48, 0);
      a(new THREE.TorusGeometry(0.92, 0.1, 8, 20), mats.birch, 0, 0, 0, Math.PI * 0.5);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        a(new THREE.SphereGeometry(0.18, 9, 7), mats.glowWarm, Math.cos(ang) * 0.92, -0.22, Math.sin(ang) * 0.92);
      }
      break;
    }
    case 'ml_top_cocoa': {
      // Trio of alpine enamel mugs with marshmallow foam
      for (const [mx, mz, mat] of [[-0.22, 0, mats.clay], [0.22, 0.08, mats.pine], [0, -0.18, mats.butter]] as Array<[number, number, THREE.Material]>) {
        a(new THREE.CylinderGeometry(0.12, 0.11, 0.24, 10), mat, mx, 0.12, mz);
        a(new THREE.SphereGeometry(0.09, 8, 6), mats.cream, mx, 0.24, mz, 0, 0, 0, 1, 0.55, 1);
      }
      break;
    }
    case 'ml_top_lantern': {
      // Pinecone mini brazier with ember glow
      a(new THREE.CylinderGeometry(0.24, 0.18, 0.18, 10), mats.iron, 0, 0.09, 0);
      a(new THREE.SphereGeometry(0.18, 10, 8), mats.glowWarm, 0, 0.26, 0, 0, 0, 0, 0.95, 1.35, 0.95);
      a(new THREE.ConeGeometry(0.26, 0.22, 8), mats.walnut, 0, 0.52, 0);
      break;
    }
    case 'ml_bonus_hearth': {
      // Grand antler hearth candelabra centerpiece
      a(new THREE.CylinderGeometry(0.65, 0.8, 0.34, 14), mats.iron, 0, 0.17, 0);
      a(new THREE.CylinderGeometry(0.18, 0.28, 1.35, 10), mats.walnut, 0, 0.88, 0);
      for (const side of [-1, 1]) {
        a(new THREE.TorusGeometry(0.62, 0.09, 8, 14, Math.PI), mats.birch, side * 0.52, 1.48, 0, 0, 0, Math.PI);
        a(new THREE.SphereGeometry(0.16, 9, 7), mats.glowWarm, side * 1.05, 1.65, 0, 0, 0, 0, 0.8, 1.3, 0.8);
      }
      a(new THREE.SphereGeometry(0.22, 10, 8), mats.glowWarm, 0, 1.92, 0, 0, 0, 0, 0.9, 1.4, 0.9);
      break;
    }

    // ====================== GARDEN PARTY ======================
    case 'gp_bed': {
      // Scrolled rose-trellis ivory iron canopy bed
      a(new THREE.CylinderGeometry(1.42, 1.48, 0.28, 18), mats.cream, 0, 0.26, 0, 0, 0, 0, 1, 1, 1.25);
      for (const [px, pz] of [[-1.15, -1.48], [1.15, -1.48], [-1.15, 1.48], [1.15, 1.48]]) {
        a(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 8), mats.cream, px, 1.45, pz);
        a(new THREE.SphereGeometry(0.14, 8, 6), mats.rose, px, 2.86, pz);
      }
      a(new THREE.TorusGeometry(1.15, 0.1, 8, 20, Math.PI), mats.sage, 0, 2.75, -1.48);
      a(new THREE.TorusGeometry(1.15, 0.1, 8, 20, Math.PI), mats.sage, 0, 2.75, 1.48);
      a(new THREE.SphereGeometry(1.24, 14, 10), mats.cream, 0, 0.6, 0, 0, 0, 0, 1, 0.26, 1.26);
      a(new THREE.SphereGeometry(1.26, 14, 10), mats.rose, 0, 0.68, 0.45, 0, 0, 0, 1.02, 0.27, 0.9);
      a(new THREE.SphereGeometry(0.42, 9, 7), mats.butter, 0, 0.92, -1.0, 0, 0, 0, 1.6, 0.48, 0.72);
      break;
    }
    case 'gp_seating': {
      // Fan-backed wicker peacock chair with rose cushion
      a(new THREE.CylinderGeometry(0.45, 0.62, 0.52, 14), mats.birch, 0, 0.26, 0);
      a(new THREE.SphereGeometry(0.68, 12, 9), mats.rose, 0, 0.58, 0.06, 0, 0, 0, 1, 0.3, 1);
      a(new THREE.CircleGeometry(1.1, 20, 0, Math.PI), mats.birch, 0, 0.92, -0.42);
      a(new THREE.TorusGeometry(1.1, 0.09, 8, 22, Math.PI), mats.oak, 0, 0.92, -0.42);
      break;
    }
    case 'gp_table': {
      // Scrolled ivory garden bistro table with rose runner
      a(buildLatheVase([[0.58, 0], [0.16, 0.2], [0.12, 0.72], [0.35, 0.85]], 12), mats.cream, 0, 0, 0);
      a(new THREE.CylinderGeometry(1.08, 1.04, 0.1, 22), mats.cream, 0, 0.86, 0);
      a(new THREE.TorusGeometry(1.08, 0.05, 7, 22), mats.sage, 0, 0.85, 0, Math.PI * 0.5);
      break;
    }
    case 'gp_rug': {
      // Soft rose-petal scalloped meadow rug
      a(new THREE.CylinderGeometry(2.35, 2.38, 0.036, 26), mats.sage, 0, 0.018, 0);
      a(new THREE.CylinderGeometry(1.85, 1.88, 0.042, 24), mats.rose, 0, 0.023, 0);
      a(new THREE.CylinderGeometry(1.12, 1.15, 0.048, 20), mats.butter, 0, 0.028, 0);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        a(new THREE.SphereGeometry(0.45, 9, 6), mats.rose, Math.cos(ang) * 1.9, 0.02, Math.sin(ang) * 1.9, 0, 0, 0, 1, 0.1, 1);
      }
      break;
    }
    case 'gp_lamp': {
      // Stemmed blossom-bud glowing garden lamp
      a(new THREE.CylinderGeometry(0.32, 0.4, 0.16, 12), mats.sage, 0, 0.08, 0);
      a(new THREE.CylinderGeometry(0.06, 0.09, 1.75, 8), mats.sage, 0, 0.94, 0);
      a(new THREE.SphereGeometry(0.36, 12, 10), mats.glowWarm, 0, 1.85, 0, 0, 0, 0, 1, 1.2, 1);
      a(new THREE.TorusGeometry(0.34, 0.06, 7, 14), mats.rose, 0, 1.56, 0, Math.PI * 0.5);
      break;
    }
    case 'gp_wall_art': {
      // Delicate sky butterfly hoop wall frame
      a(new THREE.TorusGeometry(0.84, 0.08, 8, 24), mats.gold, 0, 0, 0);
      a(new THREE.CircleGeometry(0.8, 20), mats.cream, 0, 0, -0.02);
      a(new THREE.SphereGeometry(0.28, 9, 7), mats.sky, -0.26, 0.14, 0.06, 0, 0, 0.4, 1.0, 0.65, 0.25);
      a(new THREE.SphereGeometry(0.28, 9, 7), mats.sky, 0.26, 0.14, 0.06, 0, 0, -0.4, 1.0, 0.65, 0.25);
      a(new THREE.SphereGeometry(0.2, 8, 6), mats.rose, -0.2, -0.18, 0.06, 0, 0, -0.3, 0.9, 0.6, 0.25);
      a(new THREE.SphereGeometry(0.2, 8, 6), mats.rose, 0.2, -0.18, 0.06, 0, 0, 0.3, 0.9, 0.6, 0.25);
      break;
    }
    case 'gp_shelf': {
      // Arched conservatory white plant rack
      a(new THREE.TorusGeometry(0.92, 0.07, 8, 18, Math.PI), mats.cream, 0, 1.9, 0);
      for (const y of [0.55, 1.22, 1.85]) {
        a(new THREE.CylinderGeometry(0.88, 0.88, 0.08, 16), mats.cream, 0, y, 0, 0, 0, 0, 1.0, 1, 0.5);
      }
      a(new THREE.CylinderGeometry(0.06, 0.06, 1.95, 7), mats.cream, -0.86, 0.95, 0);
      a(new THREE.CylinderGeometry(0.06, 0.06, 1.95, 7), mats.cream, 0.86, 0.95, 0);
      a(new THREE.SphereGeometry(0.22, 9, 7), mats.sage, -0.35, 1.48, 0);
      a(new THREE.SphereGeometry(0.18, 8, 6), mats.rose, 0.32, 1.44, 0);
      break;
    }
    case 'gp_plant': {
      // Ivory urn with spherical pink rose topiary
      a(buildLatheVase([[0.42, 0], [0.22, 0.28], [0.52, 0.72], [0.46, 0.84]], 14), mats.cream, 0, 0, 0);
      a(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 8), mats.walnut, 0, 1.15, 0);
      a(new THREE.SphereGeometry(0.62, 14, 10), mats.pine, 0, 1.65, 0);
      for (const [rx, ry, rz] of [[0.35, 1.85, 0.35], [-0.35, 1.72, 0.3], [0, 2.15, -0.15]]) {
        a(new THREE.SphereGeometry(0.18, 8, 6), mats.rose, rx, ry, rz);
      }
      break;
    }
    case 'gp_window': {
      // Vine-draped sunny arched garden window
      a(new THREE.CircleGeometry(0.95, 20), mats.sky, 0, 0.1, 0.02);
      a(new THREE.TorusGeometry(0.98, 0.1, 8, 22), mats.cream, 0, 0.1, 0.06);
      for (let i = 0; i < 6; i++) {
        const ang = Math.PI * 0.1 + (i / 5) * Math.PI * 0.8;
        a(new THREE.SphereGeometry(0.18, 8, 6), mats.sage, Math.cos(ang) * 1.0, Math.sin(ang) * 1.0, 0.12);
        if (i % 2 === 0) a(new THREE.SphereGeometry(0.11, 7, 5), mats.rose, Math.cos(ang) * 1.02, Math.sin(ang) * 1.02, 0.22);
      }
      break;
    }
    case 'gp_hanging': {
      // Cheerful ring of pastel paper lanterns
      a(new THREE.TorusGeometry(1.0, 0.03, 6, 24), mats.gold, 0, 0.15, 0, Math.PI * 0.5);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const m = i % 3 === 0 ? mats.rose : i % 3 === 1 ? mats.butter : mats.sky;
        a(new THREE.SphereGeometry(0.22, 10, 8), m, Math.cos(ang) * 1.0, -0.15, Math.sin(ang) * 1.0);
      }
      break;
    }
    case 'gp_top_cake': {
      // Tiered berry tea-party cake stand
      a(new THREE.CylinderGeometry(0.32, 0.12, 0.2, 12), mats.cream, 0, 0.1, 0);
      a(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 16), mats.cream, 0, 0.22, 0);
      a(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 14), mats.rose, 0, 0.33, 0);
      a(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), mats.cream, 0, 0.49, 0);
      a(new THREE.SphereGeometry(0.08, 7, 6), mats.coral, 0, 0.6, 0);
      break;
    }
    case 'gp_top_vase': {
      // Porcelain pitcher bursting with pink peonies
      a(buildLatheVase([[0.16, 0], [0.22, 0.18], [0.12, 0.36], [0.15, 0.44]], 12), mats.cream, 0, 0, 0);
      a(new THREE.SphereGeometry(0.14, 8, 6), mats.rose, -0.06, 0.52, 0.04);
      a(new THREE.SphereGeometry(0.13, 8, 6), mats.coral, 0.08, 0.54, -0.04);
      a(new THREE.SphereGeometry(0.1, 7, 6), mats.butter, 0, 0.62, 0);
      break;
    }
    case 'gp_bonus_fountain': {
      // Teacup blossom indoor table fountain!
      a(buildLatheVase([[0.85, 0], [0.75, 0.2], [0.28, 0.35], [0.35, 0.72]], 16), mats.cream, 0, 0, 0);
      a(new THREE.CylinderGeometry(0.95, 0.55, 0.58, 18), mats.rose, 0, 0.85, 0);
      a(new THREE.CylinderGeometry(0.84, 0.84, 0.08, 18), mats.sky, 0, 1.12, 0);
      a(new THREE.SphereGeometry(0.32, 10, 8), mats.glowCool, 0, 1.38, 0, 0, 0, 0, 0.55, 1.25, 0.55);
      a(new THREE.TorusGeometry(0.3, 0.07, 7, 12, Math.PI), mats.gold, 1.0, 0.9, 0, 0, 0, -Math.PI * 0.5);
      break;
    }

    // ====================== STARRY NIGHT ======================
    case 'sn_bed': {
      // Crescent-moon velvet indigo cloud daybed
      a(new THREE.SphereGeometry(1.42, 16, 12), mats.indigo, 0, 0.48, 0, 0, 0, 0, 1.08, 0.38, 1.3);
      a(new THREE.TorusGeometry(1.38, 0.22, 10, 22, Math.PI * 1.15), mats.gold, 0, 1.25, -1.35, 0, 0, -0.2);
      a(new THREE.SphereGeometry(0.45, 10, 8), mats.cream, -0.6, 0.96, -0.95);
      a(new THREE.SphereGeometry(0.42, 10, 8), mats.cream, 0.6, 0.96, -0.95);
      a(new THREE.SphereGeometry(1.18, 14, 10), mats.plum, 0, 0.72, 0.4, 0, 0, 0, 1.02, 0.25, 0.88);
      a(new THREE.OctahedronGeometry(0.24, 0), mats.glowWarm, 0, 2.75, -1.35);
      break;
    }
    case 'sn_seating': {
      // Curved indigo velvet stargazer chaise with brass feet
      a(new THREE.SphereGeometry(0.95, 14, 10), mats.indigo, 0, 0.52, 0, 0, 0, 0, 1.1, 0.34, 0.95);
      a(new THREE.TorusGeometry(0.86, 0.24, 9, 18, Math.PI), mats.indigo, 0, 0.72, -0.2, 0.28, 0, 0);
      a(new THREE.SphereGeometry(0.32, 9, 7), mats.gold, -0.5, 0.82, 0.02, 0, 0, 0, 1.0, 0.6, 0.6);
      for (const [lx, lz] of [[-0.65, -0.45], [0.65, -0.45], [-0.65, 0.45], [0.65, 0.45]]) {
        a(new THREE.CylinderGeometry(0.06, 0.04, 0.38, 7), mats.gold, lx, 0.19, lz);
      }
      break;
    }
    case 'sn_table': {
      // Brass astrolabe moon table with indigo glass top
      a(new THREE.TorusGeometry(0.65, 0.06, 7, 18), mats.gold, 0, 0.45, 0, 0.5, 0, 0.35);
      a(new THREE.TorusGeometry(0.65, 0.06, 7, 18), mats.gold, 0, 0.45, 0, -0.5, 0.6, 0);
      a(new THREE.CylinderGeometry(1.12, 1.12, 0.1, 24), mats.indigo, 0, 0.88, 0);
      a(new THREE.TorusGeometry(1.13, 0.05, 7, 24), mats.gold, 0, 0.88, 0, Math.PI * 0.5);
      break;
    }
    case 'sn_rug': {
      // Deep indigo constellation celestial round rug
      a(new THREE.CylinderGeometry(2.45, 2.48, 0.036, 28), mats.indigo, 0, 0.018, 0);
      a(new THREE.TorusGeometry(2.0, 0.045, 6, 28), mats.gold, 0, 0.04, 0, Math.PI * 0.5);
      a(new THREE.TorusGeometry(1.18, 0.038, 6, 22), mats.gold, 0, 0.04, 0, Math.PI * 0.5);
      a(new THREE.SphereGeometry(0.32, 10, 7), mats.butter, 0, 0.045, 0, 0, 0, 0, 1, 0.12, 1);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        a(new THREE.OctahedronGeometry(0.18, 0), mats.glowWarm, Math.cos(ang) * 1.6, 0.045, Math.sin(ang) * 1.6, 0, 0, 0, 1, 0.15, 1);
      }
      break;
    }
    case 'sn_lamp': {
      // Brass orbital crescent moon standing lamp
      a(new THREE.CylinderGeometry(0.34, 0.42, 0.14, 14), mats.gold, 0, 0.07, 0);
      a(new THREE.CylinderGeometry(0.05, 0.06, 1.85, 8), mats.gold, 0, 0.98, 0);
      a(new THREE.TorusGeometry(0.45, 0.05, 7, 18), mats.gold, 0, 1.88, 0, 0.45, 0.4);
      a(new THREE.SphereGeometry(0.28, 12, 10), mats.glowCool, 0, 1.88, 0);
      break;
    }
    case 'sn_wall_art': {
      // Gilded round star chart wall plaque
      a(new THREE.CircleGeometry(0.9, 24), mats.indigo, 0, 0, 0);
      a(new THREE.TorusGeometry(0.92, 0.09, 8, 26), mats.gold, 0, 0, 0.04);
      a(new THREE.TorusGeometry(0.55, 0.03, 6, 20), mats.gold, 0, 0, 0.05);
      for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        a(new THREE.OctahedronGeometry(0.11, 0), mats.glowWarm, Math.cos(ang) * 0.56, Math.sin(ang) * 0.56, 0.08);
      }
      break;
    }
    case 'sn_shelf': {
      // Crescent observatory curved shelf with starlight vials
      a(new THREE.TorusGeometry(1.05, 0.12, 8, 22, Math.PI * 1.1), mats.indigo, 0, 1.15, 0, 0, 0, Math.PI * 0.45);
      for (const y of [0.6, 1.25, 1.82]) {
        a(new THREE.CylinderGeometry(0.75, 0.75, 0.07, 14), mats.gold, 0, y, 0, 0, 0, 0, 1, 1, 0.45);
      }
      a(new THREE.SphereGeometry(0.16, 9, 7), mats.glowCool, -0.25, 1.46, 0);
      a(new THREE.CylinderGeometry(0.1, 0.1, 0.34, 8), mats.plum, 0.25, 1.46, 0);
      break;
    }
    case 'sn_plant': {
      // Glowing cyan-tinted moonpetal fern in indigo pot
      a(buildLatheVase([[0.42, 0], [0.54, 0.56], [0.48, 0.7]], 14), mats.indigo, 0, 0, 0);
      a(new THREE.TorusGeometry(0.49, 0.04, 7, 14), mats.gold, 0, 0.64, 0, Math.PI * 0.5);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        a(new THREE.ConeGeometry(0.16, 0.9, 6), mats.glowCool, Math.cos(ang) * 0.25, 1.0, Math.sin(ang) * 0.25, Math.sin(ang) * 0.45, 0, -Math.cos(ang) * 0.45);
      }
      break;
    }
    case 'sn_window': {
      // Deep starlit observatory oculus window
      a(new THREE.CircleGeometry(0.98, 22), mats.indigo, 0, 0.1, 0.02);
      a(new THREE.TorusGeometry(1.0, 0.1, 8, 24), mats.gold, 0, 0.1, 0.05);
      a(new THREE.SphereGeometry(0.28, 10, 8), mats.glowWarm, 0.25, 0.36, 0.08, 0, 0, 0, 1, 1, 0.25);
      for (const [sx, sy] of [[-0.45, 0.45], [-0.3, -0.35], [0.48, -0.25]]) {
        a(new THREE.OctahedronGeometry(0.09, 0), mats.glowWarm, sx, sy, 0.1);
      }
      break;
    }
    case 'sn_hanging': {
      // Twinkling brass planet chime mobile
      a(new THREE.TorusGeometry(0.95, 0.04, 7, 22), mats.gold, 0, 0.2, 0, Math.PI * 0.5);
      a(new THREE.SphereGeometry(0.28, 12, 9), mats.butter, 0, -0.2, 0);
      a(new THREE.TorusGeometry(0.45, 0.04, 6, 16), mats.gold, 0, -0.2, 0, 0.5, 0.3);
      for (let i = 0; i < 4; i++) {
        const ang = (i / 4) * Math.PI * 2;
        a(new THREE.SphereGeometry(0.14, 8, 6), mats.glowCool, Math.cos(ang) * 0.95, -0.35, Math.sin(ang) * 0.95);
      }
      break;
    }
    case 'sn_top_globe': {
      // Mini spinning brass orrery keepsake
      a(new THREE.CylinderGeometry(0.22, 0.28, 0.1, 12), mats.indigo, 0, 0.05, 0);
      a(new THREE.TorusGeometry(0.24, 0.025, 6, 16), mats.gold, 0, 0.34, 0, 0.4, 0.2);
      a(new THREE.SphereGeometry(0.12, 9, 7), mats.glowWarm, 0, 0.34, 0);
      break;
    }
    case 'sn_top_crystal': {
      // Starlight wishing jar filled with glowing blue-gold crystal
      a(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 12), mats.glass, 0, 0.2, 0);
      a(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10), mats.gold, 0, 0.42, 0);
      a(new THREE.OctahedronGeometry(0.11, 0), mats.glowCool, 0, 0.18, 0);
      break;
    }
    case 'sn_bonus_orrery': {
      // Grand Crescent Planetarium centerpiece
      a(new THREE.CylinderGeometry(0.82, 0.98, 0.48, 18), mats.indigo, 0, 0.24, 0);
      a(new THREE.TorusGeometry(0.85, 0.06, 7, 22), mats.gold, 0, 0.48, 0, Math.PI * 0.5);
      a(new THREE.TorusGeometry(0.75, 0.05, 7, 20), mats.gold, 0, 1.38, 0, 0.45, 0.2);
      a(new THREE.TorusGeometry(0.55, 0.04, 7, 18), mats.gold, 0, 1.38, 0, -0.5, 0.9);
      a(new THREE.SphereGeometry(0.32, 12, 10), mats.glowWarm, 0, 1.38, 0);
      a(new THREE.SphereGeometry(0.14, 9, 7), mats.glowCool, 0.68, 1.56, 0.22);
      break;
    }
    default: {
      // Safe soft rounded fallback cushion
      a(new THREE.SphereGeometry(0.5, 10, 8), mats.butter, 0, 0.3, 0);
    }
  }
  return g;
}

// ============================================================================
// Runtime Manager: BurrowDecorSystem
// Mounts ONLY the active room's placed furniture + glowing spots + Trophy Room!
// ============================================================================

export interface BurrowDecorSystem {
  group: THREE.Group;
  setActiveRoom: (
    roomId: BurrowRoomId | null,
    decor: DecorSaveData,
    fishing: FishingSaveState,
  ) => void;
  setDecorMode: (active: boolean, selectedSpotId: string | null, previewItemId: string | null) => void;
  syncState: (
    roomId: BurrowRoomId | null,
    decor: DecorSaveData,
    fishing: FishingSaveState,
  ) => void;
  update: (time: number) => void;
  getSpotTargets: () => Array<{ spotId: string; x: number; y: number; z: number; radius: number }>;
  dispose: () => void;
}

// Top 4 showcase fish slots in the Trophy Room
const TROPHY_FISH_POSITIONS: Array<{ x: number; z: number; rotY: number }> = [
  { x: -6.8, z: -2.0, rotY: 0.95 },
  { x: 6.8, z: -2.0, rotY: -0.95 },
  { x: -4.2, z: -6.2, rotY: 0.45 },
  { x: 4.2, z: -6.2, rotY: -0.45 },
];

// 4 Lodge Keepsake pedestal slots in the Trophy Room
const TROPHY_KEEPSAKE_POSITIONS: Array<{ x: number; z: number }> = [
  { x: -6.6, z: 1.6 },
  { x: 6.6, z: 1.6 },
  { x: -4.2, z: 5.2 },
  { x: 4.2, z: 5.2 },
];

export function createBurrowDecorSystem(): BurrowDecorSystem {
  const group = new THREE.Group();
  group.name = 'burrow_decor_system';

  const { mats, list: sharedMatList } = createSharedMats();

  // Dynamic geometry tracking per-room so switching rooms frees unused GPU buffers!
  let activeGeos: THREE.BufferGeometry[] = [];
  const trackActiveGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    activeGeos.push(g);
    return g;
  };
  const clearActiveGeos = () => {
    for (const g of activeGeos) g.dispose();
    activeGeos = [];
  };

  const placedContainer = new THREE.Group();
  const spotsContainer = new THREE.Group();
  const trophyContainer = new THREE.Group();
  group.add(placedContainer, spotsContainer, trophyContainer);

  let currentRoomId: BurrowRoomId | null = null;
  let currentDecorMode = false;
  let currentSelectedSpotId: string | null = null;
  let currentPreviewItemId: string | null = null;
  let currentDecorSnapshot: DecorSaveData | null = null;
  let currentFishingSnapshot: FishingSaveState | null = null;

  const spotMarkerMeshes: Array<{ spotId: string; mesh: THREE.Mesh; baseY: number; isWall: boolean }> = [];
  const hangingAnimTargets: THREE.Group[] = [];

  const clearContainer = (c: THREE.Group) => {
    while (c.children.length > 0) {
      c.remove(c.children[0]);
    }
  };

  const rebuildTrophyDisplays = (decor: DecorSaveData, fishing: FishingSaveState) => {
    clearContainer(trophyContainer);
    if (currentRoomId !== 'trophy_room') return;

    const def = BURROW_ROOMS.trophy_room;
    // Sort caught fish by rarity/bestSizeCm to auto-display top 4 trophies (outlines for missing!)
    const caughtSorted = Object.entries(fishing.records ?? {})
      .map(([id, rec]) => ({ id, rec, sp: FISH_SPECIES.find((f) => f.id === id) }))
      .filter((e) => e.sp && e.rec.bestSizeCm > 0)
      .sort((a, b) => b.rec.bestSizeCm - a.rec.bestSizeCm)
      .slice(0, 4);

    TROPHY_FISH_POSITIONS.forEach((pos, idx) => {
      const stand = new THREE.Group();
      stand.position.set(def.centerX + pos.x, 0, def.centerZ + pos.z);
      stand.rotation.y = pos.rotY;
      addMesh(stand, trackActiveGeo, new THREE.CylinderGeometry(0.62, 0.78, 1.05, 12), mats.cream, 0, 0.52, 0);
      addMesh(stand, trackActiveGeo, new THREE.TorusGeometry(0.6, 0.06, 6, 16), mats.gold, 0, 1.05, 0, Math.PI * 0.5);

      const entry = caughtSorted[idx];
      if (entry && entry.sp) {
        // Real caught fish sculpted trophy mounted above pedestal!
        const fColor = new THREE.Color(entry.sp.visual.primaryHex);
        const fMat = mats.gold;
        // Tint body subtly via gold/sky/coral shared material for zero-material-leak speed
        const bodyMat = entry.sp.rarity === 'legendary' ? mats.gold : entry.sp.rarity === 'epic' ? mats.rose : entry.sp.rarity === 'rare' ? mats.sky : mats.sage;
        void fColor;
        void fMat;
        addMesh(stand, trackActiveGeo, new THREE.SphereGeometry(0.42, 12, 9), bodyMat, 0, 1.62, 0, 0, 0, 0, 1.35, 0.68, 0.36);
        addMesh(stand, trackActiveGeo, new THREE.ConeGeometry(0.28, 0.42, 6), bodyMat, -0.62, 1.62, 0, 0, 0, -Math.PI * 0.5);
        addMesh(stand, trackActiveGeo, new THREE.SphereGeometry(0.06, 6, 5), mats.walnut, 0.32, 1.7, 0.14);
      } else {
        // Missing trophy fish outline silhouette
        addMesh(stand, trackActiveGeo, new THREE.SphereGeometry(0.4, 8, 6), mats.outlineGhost, 0, 1.62, 0, 0, 0, 0, 1.3, 0.65, 0.34);
      }
      trophyContainer.add(stand);
    });

    // 4 Lodge Keepsake Pedestals (filled when found, soft outline when missing!)
    const ownedKeepsakes = new Set(decor.lodgeKeepsakes ?? []);
    LODGE_KEEPSAKES.forEach((ks, idx) => {
      const pos = TROPHY_KEEPSAKE_POSITIONS[idx];
      if (!pos) return;
      const stand = new THREE.Group();
      stand.position.set(def.centerX + pos.x, 0, def.centerZ + pos.z);
      addMesh(stand, trackActiveGeo, new THREE.CylinderGeometry(0.5, 0.62, 0.88, 12), mats.oak, 0, 0.44, 0);
      addMesh(stand, trackActiveGeo, new THREE.TorusGeometry(0.48, 0.05, 6, 14), mats.brass, 0, 0.88, 0, Math.PI * 0.5);
      if (ownedKeepsakes.has(ks.id)) {
        if (ks.id === 'lodge_pinecone') {
          addMesh(stand, trackActiveGeo, new THREE.ConeGeometry(0.28, 0.56, 8), mats.gold, 0, 1.24, 0);
        } else if (ks.id === 'lodge_compass') {
          addMesh(stand, trackActiveGeo, new THREE.CylinderGeometry(0.26, 0.26, 0.1, 14), mats.brass, 0, 1.22, 0, Math.PI * 0.4);
          addMesh(stand, trackActiveGeo, new THREE.SphereGeometry(0.2, 10, 8), mats.sky, 0, 1.23, 0.04, 0, 0, 0, 1, 1, 0.35);
        } else if (ks.id === 'lodge_mug') {
          addMesh(stand, trackActiveGeo, new THREE.CylinderGeometry(0.2, 0.18, 0.36, 12), mats.clay, 0, 1.15, 0);
          addMesh(stand, trackActiveGeo, new THREE.SphereGeometry(0.14, 8, 6), mats.cream, 0, 1.32, 0, 0, 0, 0, 1, 0.5, 1);
        } else {
          addMesh(stand, trackActiveGeo, new THREE.CylinderGeometry(0.22, 0.26, 0.16, 12), mats.walnut, 0, 1.0, 0);
          addMesh(stand, trackActiveGeo, new THREE.SphereGeometry(0.28, 12, 10), mats.glass, 0, 1.32, 0);
          addMesh(stand, trackActiveGeo, new THREE.ConeGeometry(0.12, 0.26, 6), mats.pine, 0, 1.26, 0);
        }
      } else {
        addMesh(stand, trackActiveGeo, new THREE.OctahedronGeometry(0.24, 0), mats.outlineGhost, 0, 1.24, 0);
      }
      trophyContainer.add(stand);
    });
  };

  const rebuild = () => {
    clearContainer(placedContainer);
    clearContainer(spotsContainer);
    clearContainer(trophyContainer);
    spotMarkerMeshes.length = 0;
    hangingAnimTargets.length = 0;
    clearActiveGeos();

    if (!currentRoomId || !currentDecorSnapshot) return;
    const def = BURROW_ROOMS[currentRoomId];
    const spots = DECOR_SPOTS_BY_ROOM[currentRoomId] ?? [];
    const placedMap = currentDecorSnapshot.placements[currentRoomId] ?? {};

    // Mount ONLY items placed (or live-previewed!) inside the active room
    for (const spot of spots) {
      const isSelected = currentDecorMode && currentSelectedSpotId === spot.id;
      const itemId =
        isSelected && currentPreviewItemId !== null
          ? currentPreviewItemId
          : placedMap[spot.id];
      if (itemId && DECOR_ITEMS_BY_ID.has(itemId)) {
        const meshGroup = buildDecorMesh(itemId, mats, trackActiveGeo);
        meshGroup.position.set(
          def.centerX + spot.localX,
          spot.localY,
          def.centerZ + spot.localZ,
        );
        meshGroup.rotation.y = spot.rotY;
        if (spot.scale) meshGroup.scale.setScalar(spot.scale);
        placedContainer.add(meshGroup);
        if (spot.isHanging) {
          hangingAnimTargets.push(meshGroup);
        }
      }

      // Glowing spot markers visible ONLY in Decorate mode
      if (currentDecorMode) {
        const isWallOrHang = Boolean(spot.isWall || spot.isHanging);
        const markerGeo = trackActiveGeo(
          spot.slot === 'rug'
            ? new THREE.RingGeometry(1.15, 1.48, 28)
            : new THREE.RingGeometry(0.55, 0.78, 24),
        );
        const marker = new THREE.Mesh(markerGeo, mats.glowSpot);
        marker.position.set(
          def.centerX + spot.localX,
          spot.localY + (isWallOrHang ? 0 : 0.1),
          def.centerZ + spot.localZ + (spot.isWall ? 0.25 : 0),
        );
        if (!spot.isWall) {
          marker.rotation.x = -Math.PI * 0.5;
        } else {
          marker.rotation.y = spot.rotY;
        }
        if (isSelected) {
          marker.scale.setScalar(1.22);
        }
        spotsContainer.add(marker);
        spotMarkerMeshes.push({
          spotId: spot.id,
          mesh: marker,
          baseY: marker.position.y,
          isWall: Boolean(spot.isWall),
        });
      }
    }

    // Trophy Room automatically shows top fish + lodge keepsakes (with outlines for missing!)
    if (currentRoomId === 'trophy_room' && currentFishingSnapshot) {
      rebuildTrophyDisplays(currentDecorSnapshot, currentFishingSnapshot);
    }
  };

  const setActiveRoom = (
    roomId: BurrowRoomId | null,
    decor: DecorSaveData,
    fishing: FishingSaveState,
  ) => {
    currentRoomId = roomId;
    currentDecorSnapshot = decor;
    currentFishingSnapshot = fishing;
    if (!roomId) {
      currentDecorMode = false;
      currentSelectedSpotId = null;
      currentPreviewItemId = null;
    }
    rebuild();
  };

  const setDecorMode = (
    active: boolean,
    selectedSpotId: string | null,
    previewItemId: string | null,
  ) => {
    const changed =
      currentDecorMode !== active ||
      currentSelectedSpotId !== selectedSpotId ||
      currentPreviewItemId !== previewItemId;
    currentDecorMode = active;
    currentSelectedSpotId = selectedSpotId;
    currentPreviewItemId = previewItemId;
    if (changed) rebuild();
  };

  const syncState = (
    roomId: BurrowRoomId | null,
    decor: DecorSaveData,
    fishing: FishingSaveState,
  ) => {
    currentRoomId = roomId;
    currentDecorSnapshot = decor;
    currentFishingSnapshot = fishing;
    rebuild();
  };

  const update = (time: number) => {
    if (currentDecorMode && spotMarkerMeshes.length > 0) {
      for (let i = 0; i < spotMarkerMeshes.length; i++) {
        const sm = spotMarkerMeshes[i];
        const isSel = sm.spotId === currentSelectedSpotId;
        const pulse = isSel ? 1.2 + Math.sin(time * 5.0) * 0.08 : 0.96 + Math.sin(time * 3.0 + i * 0.6) * 0.08;
        sm.mesh.scale.setScalar(pulse);
        if (!sm.isWall) {
          sm.mesh.position.y = sm.baseY + Math.sin(time * 2.5 + i) * 0.03;
        }
      }
      mats.glowSpot.opacity = 0.56 + Math.sin(time * 3.6) * 0.16;
    }
    for (let i = 0; i < hangingAnimTargets.length; i++) {
      hangingAnimTargets[i].rotation.y = Math.sin(time * 0.7 + i) * 0.12;
    }
  };

  const getSpotTargets = () => {
    if (!currentRoomId || !currentDecorMode) return [];
    const def = BURROW_ROOMS[currentRoomId];
    return (DECOR_SPOTS_BY_ROOM[currentRoomId] ?? []).map((s) => ({
      spotId: s.id,
      x: def.centerX + s.localX,
      y: s.localY + (s.isWall ? 0 : 0.4),
      z: def.centerZ + s.localZ,
      radius: s.slot === 'rug' ? 1.8 : 1.3,
    }));
  };

  const dispose = () => {
    clearContainer(placedContainer);
    clearContainer(spotsContainer);
    clearContainer(trophyContainer);
    clearActiveGeos();
    for (const m of sharedMatList) m.dispose();
  };

  return {
    group,
    setActiveRoom,
    setDecorMode,
    syncState,
    update,
    getSpotTargets,
    dispose,
  };
}
