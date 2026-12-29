import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LODGE_KEEPSAKES, LodgeKeepsakeId, LodgeSaveState } from './types';

// ============================================================================
// Grand Hare Lodge — 4 Wing Room Constants & 20 Searchable Spot Definitions
// ============================================================================
export const GRAND_LODGE_KITCHEN_ID = 'grand_lodge_kitchen';
export const GRAND_LODGE_LIBRARY_ID = 'grand_lodge_library';
export const GRAND_LODGE_GUESTS_ID = 'grand_lodge_guests';
export const GRAND_LODGE_CELLAR_ID = 'grand_lodge_cellar';
export const GRAND_LODGE_BATHHOUSE_ID = 'grand_lodge_bathhouse';
// Reserved IDs for the remaining 5 rooms (unlocked in next milestone)
export const GRAND_LODGE_SECRET_DEN_ID = 'grand_lodge_secret_den';
export const GRAND_LODGE_GAME_ROOM_ID = 'grand_lodge_game_room';
export const GRAND_LODGE_OBSERVATORY_ID = 'grand_lodge_observatory';
export const GRAND_LODGE_COSTUME_ATTIC_ID = 'grand_lodge_costume_attic';
export const GRAND_LODGE_TOY_WORKSHOP_ID = 'grand_lodge_toy_workshop';

export interface LodgeDirectoryRoomMeta {
  id: string;
  name: string;
  floor: 'Ground' | 'First Balcony' | 'Top Balcony';
  isSecret?: boolean;
  totalTreasures: number;
  built: boolean;
}

export const LODGE_DIRECTORY_ROOMS: readonly LodgeDirectoryRoomMeta[] = [
  { id: GRAND_LODGE_KITCHEN_ID, name: 'Kitchen', floor: 'Ground', totalTreasures: 6, built: true },
  { id: GRAND_LODGE_LIBRARY_ID, name: 'Library', floor: 'Ground', totalTreasures: 6, built: true },
  { id: GRAND_LODGE_CELLAR_ID, name: 'Cellar', floor: 'Ground', totalTreasures: 6, built: true },
  { id: GRAND_LODGE_SECRET_DEN_ID, name: 'Secret Den', floor: 'Ground', isSecret: true, totalTreasures: 6, built: false },
  { id: GRAND_LODGE_GUESTS_ID, name: 'Guest Rooms', floor: 'First Balcony', totalTreasures: 6, built: true },
  { id: GRAND_LODGE_BATHHOUSE_ID, name: 'Bubble Bathhouse', floor: 'First Balcony', totalTreasures: 6, built: true },
  { id: GRAND_LODGE_GAME_ROOM_ID, name: 'Game Room', floor: 'First Balcony', totalTreasures: 6, built: false },
  { id: GRAND_LODGE_OBSERVATORY_ID, name: 'Observatory', floor: 'Top Balcony', totalTreasures: 6, built: true },
  { id: GRAND_LODGE_COSTUME_ATTIC_ID, name: 'Costume Attic', floor: 'Top Balcony', totalTreasures: 6, built: true },
  { id: GRAND_LODGE_TOY_WORKSHOP_ID, name: 'Toy Workshop', floor: 'Top Balcony', totalTreasures: 6, built: true },
];

export type LodgeWingRoomId =
  | typeof GRAND_LODGE_KITCHEN_ID
  | typeof GRAND_LODGE_LIBRARY_ID
  | typeof GRAND_LODGE_GUESTS_ID
  | typeof GRAND_LODGE_CELLAR_ID
  | typeof GRAND_LODGE_BATHHOUSE_ID
  | typeof GRAND_LODGE_OBSERVATORY_ID
  | typeof GRAND_LODGE_COSTUME_ATTIC_ID
  | typeof GRAND_LODGE_TOY_WORKSHOP_ID;

export interface LodgeWingRoomConfig {
  id: LodgeWingRoomId;
  name: string;
  description: string;
  centerX: number;
  centerZ: number;
  halfW: number;
  halfD: number;
  height: number;
  /** World-space doorway location INSIDE Grand Hare Lodge Hall */
  hallDoorX: number;
  hallDoorY: number;
  hallDoorZ: number;
  /** Facing yaw when stepping back out into Grand Hare Lodge Hall */
  returnYaw: number;
  lightColor: number;
  lightIntensity: number;
  lightDistance: number;
  lightHeight: number;
}

export const GRAND_LODGE_WING_ROOMS: LodgeWingRoomConfig[] = [
  {
    id: GRAND_LODGE_KITCHEN_ID,
    name: 'Lodge Kitchen',
    description: 'Bubbling copper stew pots, hanging pans, stocked pantry shelves, and a flour-dusted baking table.',
    centerX: 1100,
    centerZ: 0,
    halfW: 10,
    halfD: 8,
    height: 7.6,
    hallDoorX: 1000 + 27.6,
    hallDoorY: 0,
    hallDoorZ: 5.0,
    returnYaw: -Math.PI * 0.5,
    lightColor: 0xffcf88,
    lightIntensity: 20,
    lightDistance: 36,
    lightHeight: 5.8,
  },
  {
    id: GRAND_LODGE_LIBRARY_ID,
    name: 'Lodge Library',
    description: 'Tall curved bookshelves, a rolling oak ladder, an alpine brass globe, and a glowing window seat.',
    centerX: 1150,
    centerZ: 0,
    halfW: 10,
    halfD: 8,
    height: 8.2,
    hallDoorX: 1000 - 27.6,
    hallDoorY: 0,
    hallDoorZ: -13.5,
    returnYaw: Math.PI * 0.5,
    lightColor: 0xffd79b,
    lightIntensity: 19,
    lightDistance: 36,
    lightHeight: 6.2,
  },
  {
    id: GRAND_LODGE_GUESTS_ID,
    name: 'Lodge Guest Rooms',
    description: 'A four-poster canopy bed, timber bunk beds, colorful quilts, a carved wardrobe, and fuzzy bunny slippers.',
    centerX: 1200,
    centerZ: 0,
    halfW: 10,
    halfD: 8,
    height: 7.4,
    hallDoorX: 1000 - 27.6,
    hallDoorY: 5.4,
    hallDoorZ: 8.5,
    returnYaw: Math.PI * 0.5,
    lightColor: 0xffd4a3,
    lightIntensity: 19,
    lightDistance: 36,
    lightHeight: 5.6,
  },
  {
    id: GRAND_LODGE_CELLAR_ID,
    name: 'Lodge Cellar',
    description: 'Vaulted riverstone arches, oak cider barrels, stacked harvest crates, lantern glow, and a hidden treasure corner.',
    centerX: 1250,
    centerZ: 0,
    halfW: 10,
    halfD: 8,
    height: 6.8,
    hallDoorX: 1000 + 15.2,
    hallDoorY: 0,
    hallDoorZ: -19.6,
    returnYaw: 0,
    lightColor: 0xffb866,
    lightIntensity: 18,
    lightDistance: 34,
    lightHeight: 5.2,
  },
  {
    id: GRAND_LODGE_BATHHOUSE_ID,
    name: 'Bubble Bathhouse',
    description: 'A sunlit pastel mosaic spa with a giant bubble tub, rubber duck fleet, cedar steam sauna, and squeaky surprises.',
    centerX: 2200,
    centerZ: 0,
    halfW: 14,
    halfD: 11,
    height: 9,
    hallDoorX: 1000 + 27.6,
    hallDoorY: 5.4,
    hallDoorZ: 10.5,
    returnYaw: -Math.PI * 0.5,
    lightColor: 0xdff8ff,
    lightIntensity: 24,
    lightDistance: 44,
    lightHeight: 7.4,
  },
  {
    id: GRAND_LODGE_OBSERVATORY_ID,
    name: 'Starlight Observatory',
    description: 'A midnight starry dome with a giant brass telescope, spinning golden solar-system orrery, and glowing constellations.',
    centerX: 2250,
    centerZ: 0,
    halfW: 14,
    halfD: 11,
    height: 9,
    hallDoorX: 1000 - 27.6,
    hallDoorY: 10.8,
    hallDoorZ: 10.5,
    returnYaw: Math.PI * 0.5,
    lightColor: 0xc8dcff,
    lightIntensity: 24,
    lightDistance: 46,
    lightHeight: 7.4,
  },
  {
    id: GRAND_LODGE_COSTUME_ATTIC_ID,
    name: 'Costume Attic',
    description: 'Plush plum velvet theater stage, wobbly gilded funhouse mirrors, overflowing steamer trunks, and towering wig stands.',
    centerX: 2300,
    centerZ: 0,
    halfW: 14,
    halfD: 11,
    height: 9,
    hallDoorX: 1000,
    hallDoorY: 10.8,
    hallDoorZ: 19.6,
    returnYaw: Math.PI,
    lightColor: 0xffe2c2,
    lightIntensity: 24,
    lightDistance: 46,
    lightHeight: 7.4,
  },
  {
    id: GRAND_LODGE_TOY_WORKSHOP_ID,
    name: 'Toy Workshop',
    description: 'A bright woodcraft workshop with a real running toy train circling the room, giant jack-in-the-box, and clockwork gizmos.',
    centerX: 2350,
    centerZ: 0,
    halfW: 14,
    halfD: 11,
    height: 9,
    hallDoorX: 1000 + 27.6,
    hallDoorY: 10.8,
    hallDoorZ: 10.5,
    returnYaw: -Math.PI * 0.5,
    lightColor: 0xffe6b8,
    lightIntensity: 24,
    lightDistance: 46,
    lightHeight: 7.4,
  },
];

export const LODGE_WING_ROOM_MAP: Record<string, LodgeWingRoomConfig> = Object.fromEntries(
  GRAND_LODGE_WING_ROOMS.map((r) => [r.id, r]),
);

export function isLodgeWingRoomId(id: string | null | undefined): id is LodgeWingRoomId {
  return Boolean(id && id in LODGE_WING_ROOM_MAP);
}

// ============================================================================
// 20 Searchable Spots (8 Across Hall's 3 Levels + 3 In Each Wing Room)
// ============================================================================
export const LODGE_SEARCH_COOLDOWN_MS = 20 * 60 * 1000; // 20 minutes refill

export type LodgeSearchSpotKind =
  | 'drawer'
  | 'trunk'
  | 'cupboard'
  | 'barrel'
  | 'floorboard'
  | 'click_book';

export type LodgeSearchPopKind = 'carrot' | 'berry' | 'clover' | 'keepsake';

export interface LodgeSearchSpotDef {
  id: string;
  roomId: string;
  label: string;
  kind: LodgeSearchSpotKind;
  localX: number;
  localY: number;
  localZ: number;
  rotY: number;
}

export const LODGE_SEARCH_SPOTS: LodgeSearchSpotDef[] = [
  // --- GRAND HALL: 17 Spots Across Foyer, Ground Hallways (8), Level 1 Galleries (5), Level 2 Sky Balconies (4) ---
  {
    id: 'hall_foyer_welcome_trunk',
    roomId: 'grand_hare_lodge',
    label: 'Foyer Welcome Chest',
    kind: 'trunk',
    localX: 4.5,
    localY: 0,
    localZ: 8.6,
    rotY: -0.55,
  },
  {
    id: 'hall_foyer_treat_barrel',
    roomId: 'grand_hare_lodge',
    label: 'Foyer Spiced Barrel',
    kind: 'barrel',
    localX: -4.6,
    localY: 0,
    localZ: 9.2,
    rotY: 0.45,
  },
  {
    id: 'hall_reception_drawer',
    roomId: 'grand_hare_lodge',
    label: 'Reception Desk Drawer',
    kind: 'drawer',
    localX: -12.0,
    localY: 0,
    localZ: 11.45,
    rotY: Math.PI,
  },
  {
    id: 'hall_west_corridor_trunk',
    roomId: 'grand_hare_lodge',
    label: 'West Hallway Explorer Chest',
    kind: 'trunk',
    localX: -19.5,
    localY: 0,
    localZ: 10.6,
    rotY: 0.4,
  },
  {
    id: 'hall_east_corridor_trunk',
    roomId: 'grand_hare_lodge',
    label: 'East Hallway Pantry Chest',
    kind: 'trunk',
    localX: 23.4,
    localY: 0,
    localZ: -1.2,
    rotY: -Math.PI * 0.5,
  },
  {
    id: 'hall_hearth_trunk',
    roomId: 'grand_hare_lodge',
    label: 'Hearthside Kindling Trunk',
    kind: 'trunk',
    localX: -10.8,
    localY: 0,
    localZ: -15.0,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'hall_library_floorboard',
    roomId: 'grand_hare_lodge',
    label: 'Loose Reading-Nook Floorboard',
    kind: 'floorboard',
    localX: -19.2,
    localY: 0,
    localZ: -2.2,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'hall_banquet_cupboard',
    roomId: 'grand_hare_lodge',
    label: 'Banquet Sideboard Cupboard',
    kind: 'cupboard',
    localX: 26.15,
    localY: 0,
    localZ: 13.6,
    rotY: -Math.PI * 0.5,
  },
  {
    id: 'hall_l1_west_hall_trunk',
    roomId: 'grand_hare_lodge',
    label: 'West Gallery Treasure Chest',
    kind: 'trunk',
    localX: -20.4,
    localY: 5.4,
    localZ: -1.8,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'hall_l1_east_hall_cupboard',
    roomId: 'grand_hare_lodge',
    label: 'East Gallery Curio Cupboard',
    kind: 'cupboard',
    localX: 26.2,
    localY: 5.4,
    localZ: 2.2,
    rotY: -Math.PI * 0.5,
  },
  {
    id: 'hall_l1_north_bridge_barrel',
    roomId: 'grand_hare_lodge',
    label: 'North Bridge Spiced Barrel',
    kind: 'barrel',
    localX: -10.8,
    localY: 5.4,
    localZ: -17.6,
    rotY: 0.25,
  },
  {
    id: 'hall_l1_tea_trunk',
    roomId: 'grand_hare_lodge',
    label: 'Mezzanine Quilt Trunk',
    kind: 'trunk',
    localX: -23.0,
    localY: 5.4,
    localZ: 18.0,
    rotY: Math.PI,
  },
  {
    id: 'hall_l1_portrait_drawer',
    roomId: 'grand_hare_lodge',
    label: 'Portrait Gallery Drawer',
    kind: 'drawer',
    localX: 0.0,
    localY: 5.4,
    localZ: 18.8,
    rotY: Math.PI,
  },
  {
    id: 'hall_l2_north_bridge_trunk',
    roomId: 'grand_hare_lodge',
    label: 'Sky Bridge Keepsake Chest',
    kind: 'trunk',
    localX: -11.4,
    localY: 10.8,
    localZ: -17.6,
    rotY: 0.25,
  },
  {
    id: 'hall_l2_east_hall_barrel',
    roomId: 'grand_hare_lodge',
    label: 'Top Gallery Surprise Barrel',
    kind: 'barrel',
    localX: 25.4,
    localY: 10.8,
    localZ: 2.0,
    rotY: -Math.PI * 0.5,
  },
  {
    id: 'hall_l2_stargazer_trunk',
    roomId: 'grand_hare_lodge',
    label: 'Sky-Balcony Explorer Trunk',
    kind: 'trunk',
    localX: -6.2,
    localY: 10.8,
    localZ: 14.9,
    rotY: Math.PI,
  },
  {
    id: 'hall_l2_tower_floorboard',
    roomId: 'grand_hare_lodge',
    label: 'Upper Overlook Loose Floorboard',
    kind: 'floorboard',
    localX: 11.8,
    localY: 10.8,
    localZ: -15.6,
    rotY: 0,
  },

  // --- KITCHEN (3 Spots) ---
  {
    id: 'kitchen_pantry_cupboard',
    roomId: GRAND_LODGE_KITCHEN_ID,
    label: 'Pantry Spice Cupboard',
    kind: 'cupboard',
    localX: -8.35,
    localY: 0,
    localZ: -1.4,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'kitchen_baking_drawer',
    roomId: GRAND_LODGE_KITCHEN_ID,
    label: 'Baking Table Drawer',
    kind: 'drawer',
    localX: 0.0,
    localY: 0,
    localZ: 1.55,
    rotY: 0,
  },
  {
    id: 'kitchen_cider_barrel',
    roomId: GRAND_LODGE_KITCHEN_ID,
    label: 'Spiced Cider Barrel',
    kind: 'barrel',
    localX: 7.7,
    localY: 0,
    localZ: -4.2,
    rotY: -Math.PI * 0.5,
  },

  // --- LIBRARY (3 Spots) ---
  {
    id: 'library_click_book',
    roomId: GRAND_LODGE_LIBRARY_ID,
    label: 'Book That Clicks',
    kind: 'click_book',
    localX: -8.3,
    localY: 0,
    localZ: -3.2,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'library_globe_trunk',
    roomId: GRAND_LODGE_LIBRARY_ID,
    label: 'Cartographer Trunk',
    kind: 'trunk',
    localX: 3.5,
    localY: 0,
    localZ: -4.6,
    rotY: 0,
  },
  {
    id: 'library_seat_drawer',
    roomId: GRAND_LODGE_LIBRARY_ID,
    label: 'Window Seat Drawer',
    kind: 'drawer',
    localX: 7.85,
    localY: 0,
    localZ: 0.6,
    rotY: -Math.PI * 0.5,
  },

  // --- GUEST ROOMS (3 Spots) ---
  {
    id: 'guests_wardrobe_cupboard',
    roomId: GRAND_LODGE_GUESTS_ID,
    label: 'Carved Pine Wardrobe',
    kind: 'cupboard',
    localX: -8.35,
    localY: 0,
    localZ: 2.6,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'guests_bunk_trunk',
    roomId: GRAND_LODGE_GUESTS_ID,
    label: 'Foot-of-Bunk Travel Trunk',
    kind: 'trunk',
    localX: 5.2,
    localY: 0,
    localZ: -0.4,
    rotY: 0,
  },
  {
    id: 'guests_desk_drawer',
    roomId: GRAND_LODGE_GUESTS_ID,
    label: 'Writing Desk Drawer',
    kind: 'drawer',
    localX: 7.85,
    localY: 0,
    localZ: 3.0,
    rotY: -Math.PI * 0.5,
  },

  // --- CELLAR (3 Spots) ---
  {
    id: 'cellar_oak_barrel',
    roomId: GRAND_LODGE_CELLAR_ID,
    label: 'Vintage Cider Barrel',
    kind: 'barrel',
    localX: -7.4,
    localY: 0,
    localZ: -1.4,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'cellar_crate_floorboard',
    roomId: GRAND_LODGE_CELLAR_ID,
    label: 'Loose Cellar Floorboard',
    kind: 'floorboard',
    localX: 0.4,
    localY: 0,
    localZ: -2.6,
    rotY: 0,
  },
  {
    id: 'cellar_treasure_trunk',
    roomId: GRAND_LODGE_CELLAR_ID,
    label: 'Treasure Corner Chest',
    kind: 'trunk',
    localX: 5.8,
    localY: 0,
    localZ: -5.3,
    rotY: 0,
  },

  // --- BUBBLE BATHHOUSE (4 Spots — refill every 20 min) ---
  {
    id: 'bath_linen_cupboard',
    roomId: GRAND_LODGE_BATHHOUSE_ID,
    label: 'Spa Linen Cupboard',
    kind: 'cupboard',
    localX: -12.0,
    localY: 0,
    localZ: 5.2,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'bath_vanity_drawer',
    roomId: GRAND_LODGE_BATHHOUSE_ID,
    label: 'Pearl Vanity Drawer',
    kind: 'drawer',
    localX: -8.6,
    localY: 0,
    localZ: -9.8,
    rotY: 0,
  },
  {
    id: 'bath_salt_barrel',
    roomId: GRAND_LODGE_BATHHOUSE_ID,
    label: 'Lavender Bath-Salt Barrel',
    kind: 'barrel',
    localX: 9.8,
    localY: 0,
    localZ: -8.6,
    rotY: -Math.PI * 0.35,
  },
  {
    id: 'bath_towel_trunk',
    roomId: GRAND_LODGE_BATHHOUSE_ID,
    label: 'Fluffy Towel Trunk',
    kind: 'trunk',
    localX: 11.4,
    localY: 0,
    localZ: 5.6,
    rotY: -Math.PI * 0.5,
  },

  // --- STARLIGHT OBSERVATORY (4 Spots — refill every 20 min) ---
  {
    id: 'obs_chart_drawer',
    roomId: GRAND_LODGE_OBSERVATORY_ID,
    label: 'Star-Chart Desk Drawer',
    kind: 'drawer',
    localX: -11.4,
    localY: 0,
    localZ: 4.8,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'obs_lens_cupboard',
    roomId: GRAND_LODGE_OBSERVATORY_ID,
    label: 'Brass Lens Cupboard',
    kind: 'cupboard',
    localX: -10.8,
    localY: 0,
    localZ: -7.2,
    rotY: Math.PI * 0.35,
  },
  {
    id: 'obs_meteor_trunk',
    roomId: GRAND_LODGE_OBSERVATORY_ID,
    label: 'Meteorite Specimen Trunk',
    kind: 'trunk',
    localX: 9.8,
    localY: 0,
    localZ: -7.8,
    rotY: -Math.PI * 0.3,
  },
  {
    id: 'obs_astro_book',
    roomId: GRAND_LODGE_OBSERVATORY_ID,
    label: 'Clicking Star Almanac',
    kind: 'click_book',
    localX: 11.6,
    localY: 0,
    localZ: 5.0,
    rotY: -Math.PI * 0.5,
  },

  // --- COSTUME ATTIC (4 Spots — refill every 20 min) ---
  {
    id: 'attic_velvet_trunk',
    roomId: GRAND_LODGE_COSTUME_ATTIC_ID,
    label: 'Velvet Cape Trunk',
    kind: 'trunk',
    localX: -11.2,
    localY: 0,
    localZ: 5.2,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'attic_hatbox_cupboard',
    roomId: GRAND_LODGE_COSTUME_ATTIC_ID,
    label: 'Ribbon & Hatbox Cupboard',
    kind: 'cupboard',
    localX: -11.4,
    localY: 0,
    localZ: -6.4,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'attic_vanity_drawer',
    roomId: GRAND_LODGE_COSTUME_ATTIC_ID,
    label: 'Backstage Makeup Drawer',
    kind: 'drawer',
    localX: 10.6,
    localY: 0,
    localZ: -7.4,
    rotY: -Math.PI * 0.35,
  },
  {
    id: 'attic_creaky_floorboard',
    roomId: GRAND_LODGE_COSTUME_ATTIC_ID,
    label: 'Creaky Attic Floorboard',
    kind: 'floorboard',
    localX: 9.8,
    localY: 0,
    localZ: 6.4,
    rotY: -Math.PI * 0.25,
  },

  // --- TOY WORKSHOP (4 Spots — refill every 20 min) ---
  {
    id: 'toy_tool_drawer',
    roomId: GRAND_LODGE_TOY_WORKSHOP_ID,
    label: 'Toymaker Bench Drawer',
    kind: 'drawer',
    localX: -11.5,
    localY: 0,
    localZ: 4.6,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'toy_paint_cupboard',
    roomId: GRAND_LODGE_TOY_WORKSHOP_ID,
    label: 'Wood-Paint Supply Cupboard',
    kind: 'cupboard',
    localX: -11.2,
    localY: 0,
    localZ: -6.8,
    rotY: Math.PI * 0.5,
  },
  {
    id: 'toy_block_barrel',
    roomId: GRAND_LODGE_TOY_WORKSHOP_ID,
    label: 'Wooden Blocks Barrel',
    kind: 'barrel',
    localX: 10.6,
    localY: 0,
    localZ: -7.4,
    rotY: -Math.PI * 0.35,
  },
  {
    id: 'toy_plush_trunk',
    roomId: GRAND_LODGE_TOY_WORKSHOP_ID,
    label: 'Wind-Up Toy Chest',
    kind: 'trunk',
    localX: 11.2,
    localY: 0,
    localZ: 5.4,
    rotY: -Math.PI * 0.5,
  },
];

/** Local position of the 1 one-time Golden Carrot inside the Cellar treasure corner. */
export const CELLAR_GOLDEN_CARROT_LOCAL = { x: 7.75, y: 0, z: -2.9 };

/** Local position of the Hall Keepsake Shelf right beside the fireplace (East Pier front). */
export const HALL_KEEPSAKE_SHELF_LOCAL = { x: 6.1, y: 0, z: -13.42 };

// ============================================================================
// Shared Geometry & Merger Utilities (passed shared materials from grandLodge)
// ============================================================================
export interface SharedLodgeMaterials {
  matInteriorArch: THREE.Material;
  matWarmPlaster: THREE.Material;
  matWarmGlow: THREE.Material;
  matCarvedGold: THREE.Material;
  matIron: THREE.Material;
  matAccentRed: THREE.Material;
  matAccentPine: THREE.Material;
  matDecorAtlas: THREE.Material;
  matWindowVista: THREE.Material;
  matCarrotLantern: THREE.Material;
  matContactShadowDecal: THREE.Material;
  matWarmLightPool: THREE.Material;
  stoneMat: THREE.Material;
  timberMat: THREE.Material;
  barkMat: THREE.Material;
}

export interface RoomBoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blocksCamera?: boolean;
}

const UV_TL: [number, number, number, number] = [0.008, 0.508, 0.492, 0.992];
const UV_TR: [number, number, number, number] = [0.508, 0.508, 0.992, 0.992];
const UV_BL: [number, number, number, number] = [0.008, 0.008, 0.492, 0.492];
const UV_BR: [number, number, number, number] = [0.508, 0.008, 0.992, 0.492];
const UV_DOOR_WOOD: [number, number, number, number] = [0.008, 0.008, 0.492, 0.275];

const _m4 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _v = new THREE.Vector3();
const _s = new THREE.Vector3();

function prepGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  raw.dispose();
  return g;
}

function remapUv(g: THREE.BufferGeometry, u0: number, v0: number, u1: number, v1: number): THREE.BufferGeometry {
  const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) return g;
  const du = u1 - u0;
  const dv = v1 - v0;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
  }
  uv.needsUpdate = true;
  return g;
}

function tGeo(
  raw: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
  uvQuad?: [number, number, number, number],
): THREE.BufferGeometry {
  const g = prepGeo(raw);
  if (uvQuad) remapUv(g, uvQuad[0], uvQuad[1], uvQuad[2], uvQuad[3]);
  _e.set(rx, ry, rz);
  _q.setFromEuler(_e);
  _v.set(x, y, z);
  _s.set(sx, sy, sz);
  _m4.compose(_v, _q, _s);
  g.applyMatrix4(_m4);
  return g;
}

function inwardOnly(
  geo: THREE.BufferGeometry,
  ix: number,
  iy: number,
  iz: number,
  minDot = 0.35,
): THREE.BufferGeometry {
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const outPos: number[] = [];
  const outNorm: number[] = [];
  const outUv: number[] = [];
  for (let i = 0; i + 2 < pos.count; i += 3) {
    const ax = pos.getX(i), ay = pos.getY(i), az = pos.getZ(i);
    const bx = pos.getX(i + 1), by = pos.getY(i + 1), bz = pos.getZ(i + 1);
    const cx = pos.getX(i + 2), cy = pos.getY(i + 2), cz = pos.getZ(i + 2);
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-8) continue;
    if ((nx * ix + ny * iy + nz * iz) / len < minDot) continue;
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      outPos.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
      outNorm.push(norm.getX(idx), norm.getY(idx), norm.getZ(idx));
      outUv.push(uv.getX(idx), uv.getY(idx));
    }
  }
  geo.dispose();
  const res = new THREE.BufferGeometry();
  res.setAttribute('position', new THREE.Float32BufferAttribute(outPos, 3));
  res.setAttribute('normal', new THREE.Float32BufferAttribute(outNorm, 3));
  res.setAttribute('uv', new THREE.Float32BufferAttribute(outUv, 2));
  return res;
}

class RoomMerger {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(mat: THREE.Material, geo: THREE.BufferGeometry) {
    let arr = this.buckets.get(mat);
    if (!arr) {
      arr = [];
      this.buckets.set(mat, arr);
    }
    arr.push(geo);
  }
  flush(target: THREE.Group, trackGeo: <T extends THREE.BufferGeometry>(g: T) => T) {
    for (const [mat, list] of this.buckets.entries()) {
      if (list.length === 0) continue;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(trackGeo(merged), mat);
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      target.add(mesh);
    }
    this.buckets.clear();
  }
}

// ============================================================================
// Searchable Spot Runtime Rig (Lightweight Animated Props + Item Pop!)
// ============================================================================
export interface SearchSpotRuntime {
  def: LodgeSearchSpotDef;
  group: THREE.Group;
  animPart: THREE.Object3D;
  /** Whole ready-to-search golden beacon container (floor ring + shimmer column + floating emblem). */
  sparkle: THREE.Group;
  /** Spinning floating golden diamond + orbiting halo inside the beacon. */
  beaconGem: THREE.Group;
  /** Pulsing golden floor aura ring around the treasure base. */
  beaconRing: THREE.Mesh;
  /** Base local Y of the floating beacon gem for smooth bobbing. */
  beaconBaseY: number;
  popGroup: THREE.Group;
  popMeshes: Record<LodgeSearchPopKind, THREE.Mesh>;
  animTimer: number; // >0 while playing <0.7s open + pop animation
  animDuration: number;
  activePopKind: LodgeSearchPopKind;
  basePartPos: THREE.Vector3;
  basePartRot: THREE.Euler;
}

export interface SharedSearchSpotResources {
  sparkleGeo: THREE.BufferGeometry;
  beaconHaloGeo: THREE.BufferGeometry;
  beaconRingGeo: THREE.BufferGeometry;
  beaconBeamGeo: THREE.BufferGeometry;
  beaconRingMat: THREE.Material;
  beaconBeamMat: THREE.Material;
  beaconGemMat: THREE.Material;
  beaconSpriteMat: THREE.SpriteMaterial;
  carrotPopGeo: THREE.BufferGeometry;
  berryPopGeo: THREE.BufferGeometry;
  cloverPopGeo: THREE.BufferGeometry;
  keepsakePopGeo: THREE.BufferGeometry;
  berryPopMat: THREE.Material;
  carrotPopMat: THREE.Material;
}

export function createTreasureBadgeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 256, 256);

  // Soft warm golden outer aura
  const halo = g.createRadialGradient(128, 128, 28, 128, 128, 122);
  halo.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
  halo.addColorStop(0.55, 'rgba(255, 198, 56, 0.55)');
  halo.addColorStop(1, 'rgba(255, 180, 32, 0)');
  g.fillStyle = halo;
  g.beginPath();
  g.arc(128, 128, 122, 0, Math.PI * 2);
  g.fill();

  // Crisp gold-rimmed rounded medallion disc
  g.fillStyle = '#3f2209';
  g.beginPath();
  g.arc(128, 128, 72, 0, Math.PI * 2);
  g.fill();

  const innerGrad = g.createLinearGradient(64, 56, 192, 200);
  innerGrad.addColorStop(0, '#fff4b8');
  innerGrad.addColorStop(0.45, '#ffca3a');
  innerGrad.addColorStop(1, '#d97706');
  g.strokeStyle = innerGrad;
  g.lineWidth = 14;
  g.beginPath();
  g.arc(128, 128, 66, 0, Math.PI * 2);
  g.stroke();

  // Radiant 4-point treasure sparkle star in center
  g.fillStyle = '#fff9d6';
  g.beginPath();
  const cx = 128;
  const cy = 128;
  const spikes = 4;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? 48 : 16;
    const ang = (i * Math.PI) / spikes - Math.PI * 0.5;
    const x = cx + Math.cos(ang) * r;
    const y = cy + Math.sin(ang) * r;
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fill();

  // Diagonal mini twinkle rays
  g.fillStyle = '#ffe57f';
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    g.beginPath();
    g.arc(cx + Math.cos(ang) * 34, cy + Math.sin(ang) * 34, 6.5, 0, Math.PI * 2);
    g.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSearchSpotRig(
  def: LodgeSearchSpotDef,
  mats: SharedLodgeMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  sharedGeos: SharedSearchSpotResources,
): SearchSpotRuntime {
  const group = new THREE.Group();
  group.position.set(def.localX, def.localY, def.localZ);
  group.rotation.y = def.rotY;

  let animPart: THREE.Object3D = new THREE.Group();
  let sparkleY = 1.65;

  if (def.kind === 'trunk') {
    // Rich sculpted Treasure Chest with vaulted lid, brass straps, corner mounts & golden clasp!
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.64, 0.88)), mats.timberMat);
    body.position.set(0, 0.32, 0);
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.11, 0.92)), mats.matIron);
    band.position.set(0, 0.34, 0);
    const strapL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.68, 0.93)), mats.matCarvedGold);
    strapL.position.set(-0.46, 0.34, 0);
    const strapR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.68, 0.93)), mats.matCarvedGold);
    strapR.position.set(0.46, 0.34, 0);
    const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.28, 0.1)), mats.matCarvedGold);
    clasp.position.set(0, 0.56, 0.46);
    const lockGem = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), sharedGeos.beaconGemMat);
    lockGem.position.set(0, 0.56, 0.52);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.64, -0.44);
    const lidBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.18, 0.9)), mats.matAccentRed);
    lidBase.position.set(0, 0.09, 0.44);
    const lidVault = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.43, 0.43, 1.4, 10, 1, false, 0, Math.PI)),
      mats.matAccentRed,
    );
    lidVault.rotation.z = Math.PI * 0.5;
    lidVault.position.set(0, 0.16, 0.44);
    const lidStrapL = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.445, 0.04, 6, 12, Math.PI)), mats.matCarvedGold);
    lidStrapL.rotation.y = Math.PI * 0.5;
    lidStrapL.position.set(-0.46, 0.16, 0.44);
    const lidStrapR = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.445, 0.04, 6, 12, Math.PI)), mats.matCarvedGold);
    lidStrapR.rotation.y = Math.PI * 0.5;
    lidStrapR.position.set(0.46, 0.16, 0.44);
    const lidTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.44, 0.08, 0.12)), mats.matCarvedGold);
    lidTrim.position.set(0, 0.04, 0.88);
    lidPivot.add(lidBase, lidVault, lidStrapL, lidStrapR, lidTrim);
    group.add(body, band, strapL, strapR, clasp, lockGem, lidPivot);
    animPart = lidPivot;
    sparkleY = 1.62;
  } else if (def.kind === 'drawer') {
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.62, 0.72)), mats.timberMat);
    frame.position.set(0, 0.52, -0.06);
    const drawerSlide = new THREE.Group();
    drawerSlide.position.set(0, 0.54, 0.06);
    const front = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.02, 0.42, 0.58)), mats.matInteriorArch);
    const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.06, 0.6)), mats.matCarvedGold);
    trim.position.set(0, 0.18, 0);
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 8, 6)), mats.matCarvedGold);
    knob.position.set(0, 0, 0.34);
    drawerSlide.add(front, trim, knob);
    group.add(frame, drawerSlide);
    animPart = drawerSlide;
    sparkleY = 1.52;
  } else if (def.kind === 'cupboard') {
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 1.55, 0.72)), mats.timberMat);
    cab.position.set(0, 0.78, -0.08);
    const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.34, 0.12, 0.8)), mats.matCarvedGold);
    crown.position.set(0, 1.58, -0.06);
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.56, 0.8, 0.28);
    const doorLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.12, 1.36, 0.1)), mats.matInteriorArch);
    doorLeaf.position.set(0.56, 0, 0);
    const handle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 8, 6)), mats.matCarvedGold);
    handle.position.set(0.96, 0, 0.08);
    doorPivot.add(doorLeaf, handle);
    group.add(cab, crown, doorPivot);
    animPart = doorPivot;
    sparkleY = 2.15;
  } else if (def.kind === 'barrel') {
    const barrelPivot = new THREE.Group();
    const cask = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.54, 1.08, 10)), mats.barkMat);
    cask.position.set(0, 0.54, 0);
    const hoop1 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.52, 0.045, 6, 12)), mats.matCarvedGold);
    hoop1.rotation.x = Math.PI * 0.5;
    hoop1.position.set(0, 0.32, 0);
    const hoop2 = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.51, 0.045, 6, 12)), mats.matCarvedGold);
    hoop2.rotation.x = Math.PI * 0.5;
    hoop2.position.set(0, 0.78, 0);
    const lid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 10)), mats.timberMat);
    lid.position.set(0, 1.09, 0);
    barrelPivot.add(cask, hoop1, hoop2, lid);
    group.add(barrelPivot);
    animPart = barrelPivot;
    sparkleY = 1.68;
  } else if (def.kind === 'floorboard') {
    const recess = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.03, 0.62)), mats.matIron);
    recess.position.set(0, 0.02, 0);
    const boardPivot = new THREE.Group();
    boardPivot.position.set(0, 0.04, -0.26);
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.07, 0.52)), mats.timberMat);
    plank.position.set(0, 0.03, 0.26);
    const nail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 6)), mats.matCarvedGold);
    nail.position.set(0.42, 0.05, 0.44);
    const pullRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.028, 6, 12)), mats.matCarvedGold);
    pullRing.rotation.x = Math.PI * 0.5;
    pullRing.position.set(0, 0.08, 0.26);
    boardPivot.add(plank, nail, pullRing);
    group.add(recess, boardPivot);
    animPart = boardPivot;
    sparkleY = 0.98;
  } else {
    // 'click_book' — ornate tilted storybook on shelf ledge
    const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.5)), mats.timberMat);
    ledge.position.set(0, 1.25, -0.05);
    const bookPivot = new THREE.Group();
    bookPivot.position.set(0, 1.32, 0.08);
    const book = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.62, 0.42)), mats.matAccentRed);
    book.position.set(0, 0.31, 0);
    const spineBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.1, 0.44)), mats.matCarvedGold);
    spineBand.position.set(0, 0.46, 0);
    bookPivot.add(book, spineBand);
    group.add(ledge, bookPivot);
    animPart = bookPivot;
    sparkleY = 2.32;
  }

  // Unmistakable multi-part Golden Treasure Beacon (hidden automatically when on 20-min cooldown!)
  const sparkle = new THREE.Group();
  sparkle.name = `treasure_beacon_${def.id}`;

  // 1. Pulsing golden floor aura ring directly around the treasure base
  const beaconRing = new THREE.Mesh(sharedGeos.beaconRingGeo, sharedGeos.beaconRingMat);
  beaconRing.rotation.x = -Math.PI * 0.5;
  beaconRing.position.set(0, 0.075, 0);
  sparkle.add(beaconRing);

  // 2. Soft rising golden shimmer column so players spot treasures from down the hall
  const beaconBeam = new THREE.Mesh(sharedGeos.beaconBeamGeo, sharedGeos.beaconBeamMat);
  beaconBeam.position.set(0, 1.12, 0);
  sparkle.add(beaconBeam);

  // 3. Floating faceted golden star-gem + orbiting tilted halo ring + crisp glowing star medallion
  const beaconGem = new THREE.Group();
  beaconGem.position.set(0, sparkleY, 0);
  const gemMesh = new THREE.Mesh(sharedGeos.sparkleGeo, sharedGeos.beaconGemMat);
  const haloMesh = new THREE.Mesh(sharedGeos.beaconHaloGeo, sharedGeos.beaconRingMat);
  haloMesh.rotation.x = Math.PI * 0.36;
  const badgeSprite = new THREE.Sprite(sharedGeos.beaconSpriteMat);
  badgeSprite.position.set(0, 0.56, 0);
  badgeSprite.scale.set(0.76, 0.76, 1);
  beaconGem.add(gemMesh, haloMesh, badgeSprite);
  sparkle.add(beaconGem);

  group.add(sparkle);

  // Pop-out loot visual group (animates upward during <0.7s search open!)
  const popGroup = new THREE.Group();
  popGroup.position.set(0, sparkleY - 0.2, 0);
  popGroup.visible = false;
  const carrotMesh = new THREE.Mesh(sharedGeos.carrotPopGeo, sharedGeos.carrotPopMat);
  const berryMesh = new THREE.Mesh(sharedGeos.berryPopGeo, sharedGeos.berryPopMat);
  const cloverMesh = new THREE.Mesh(sharedGeos.cloverPopGeo, mats.matAccentPine);
  const keepsakeMesh = new THREE.Mesh(sharedGeos.keepsakePopGeo, mats.matCarvedGold);
  carrotMesh.visible = false;
  berryMesh.visible = false;
  cloverMesh.visible = false;
  keepsakeMesh.visible = false;
  popGroup.add(carrotMesh, berryMesh, cloverMesh, keepsakeMesh);
  group.add(popGroup);

  return {
    def,
    group,
    animPart,
    sparkle,
    beaconGem,
    beaconRing,
    beaconBaseY: sparkleY,
    popGroup,
    popMeshes: {
      carrot: carrotMesh,
      berry: berryMesh,
      clover: cloverMesh,
      keepsake: keepsakeMesh,
    },
    animTimer: 0,
    animDuration: 0.72,
    activePopKind: 'carrot',
    basePartPos: animPart.position.clone(),
    basePartRot: animPart.rotation.clone(),
  };
}

// ============================================================================
// Hall Keepsake Display Shelf (8 Mini Sculptures + 8 Missing Silhouette Outlines)
// ============================================================================
export interface KeepsakeShelfRig {
  group: THREE.Group;
  sync: (found: LodgeKeepsakeId[]) => void;
}

export function buildHallKeepsakeShelf(
  mats: SharedLodgeMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): KeepsakeShelfRig {
  const group = new THREE.Group();
  group.name = 'lodge_keepsake_shelf';
  group.position.set(HALL_KEEPSAKE_SHELF_LOCAL.x, 0, HALL_KEEPSAKE_SHELF_LOCAL.z);

  const bm = new RoomMerger();
  // Carved warm timber display cabinet mounted on the front face of East Fireplace Pier (facing +Z)
  bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(3.8, 2.55, 0.24), 0, 2.85, 0));
  bm.add(mats.matInteriorArch, tGeo(new THREE.BoxGeometry(3.48, 2.24, 0.12), 0, 2.85, 0.1, 0, 0, 0, 1, 1, 1, UV_TL));
  // Two sturdy display shelves + crowning pediment & brass trim
  bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(3.96, 0.16, 0.56), 0, 1.85, 0.2));
  bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(3.96, 0.16, 0.56), 0, 2.95, 0.2));
  bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(4.12, 0.24, 0.62), 0, 4.18, 0.22));
  bm.add(mats.matCarvedGold, tGeo(new THREE.BoxGeometry(2.4, 0.14, 0.12), 0, 4.38, 0.42));
  bm.flush(group, trackGeo);

  // Subtle dark-gold translucent silhouette material for unfound keepsake outlines
  const silhouetteMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x3b2c1d,
      transparent: true,
      opacity: 0.42,
      wireframe: false,
    }),
  );
  const outlineRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xd9b15f,
      transparent: true,
      opacity: 0.58,
    }),
  );

  // Distinct sculpted miniature geometries for each of the 8 keepsakes
  const makeKeepsakeGeo = (id: LodgeKeepsakeId): THREE.BufferGeometry => {
    switch (id) {
      case 'pinecone_brooch':
        return trackGeo(new THREE.OctahedronGeometry(0.24, 1));
      case 'brass_compass':
        return trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 12));
      case 'hearth_teacup':
        return trackGeo(new THREE.CylinderGeometry(0.2, 0.15, 0.3, 10));
      case 'alpine_snowglobe':
        return trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
      case 'copper_ladle':
        return trackGeo(new THREE.SphereGeometry(0.2, 9, 7));
      case 'velvet_bookmark':
        return trackGeo(new THREE.BoxGeometry(0.2, 0.46, 0.08));
      case 'patchwork_charm':
        return trackGeo(new THREE.BoxGeometry(0.34, 0.34, 0.14));
      case 'cellar_lantern':
        return trackGeo(new THREE.OctahedronGeometry(0.24, 0));
    }
  };

  const slotEntries: Array<{
    id: LodgeKeepsakeId;
    foundMesh: THREE.Group;
    outlineGroup: THREE.Group;
  }> = [];

  const ringGeo = trackGeo(new THREE.TorusGeometry(0.29, 0.025, 6, 16));

  LODGE_KEEPSAKES.forEach((ks, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4); // 0 = upper shelf, 1 = lower shelf
    const sx = -1.26 + col * 0.84;
    const sy = row === 0 ? 3.32 : 2.22;
    const sz = 0.28;

    const ksGeo = makeKeepsakeGeo(ks.id);
    const ksMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: new THREE.Color(ks.accentHex),
        emissive: new THREE.Color(ks.accentHex),
        emissiveIntensity: 0.22,
      }),
    );

    const foundGroup = new THREE.Group();
    foundGroup.position.set(sx, sy, sz);
    const mainMesh = new THREE.Mesh(ksGeo, ksMat);
    if (ks.id === 'brass_compass') mainMesh.rotation.x = Math.PI * 0.5;
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 10)),
      mats.matCarvedGold,
    );
    plinth.position.y = -0.24;
    foundGroup.add(mainMesh, plinth);
    foundGroup.visible = false;
    group.add(foundGroup);

    const outlineGroup = new THREE.Group();
    outlineGroup.position.set(sx, sy, sz);
    const silMesh = new THREE.Mesh(ksGeo, silhouetteMat);
    if (ks.id === 'brass_compass') silMesh.rotation.x = Math.PI * 0.5;
    const outlineRing = new THREE.Mesh(ringGeo, outlineRingMat);
    outlineRing.position.z = -0.06;
    outlineGroup.add(silMesh, outlineRing);
    group.add(outlineGroup);

    slotEntries.push({ id: ks.id, foundMesh: foundGroup, outlineGroup });
  });

  return {
    group,
    sync: (found) => {
      const set = new Set<string>(found);
      for (const entry of slotEntries) {
        const has = set.has(entry.id);
        entry.foundMesh.visible = has;
        entry.outlineGroup.visible = !has;
      }
    },
  };
}

// ============================================================================
// Lazy Builder for All 4 Distinct Wing Rooms (< 16 Draw Calls Each, 0 New Lights!)
// ============================================================================
export interface BuiltWingRoom {
  id: LodgeWingRoomId;
  group: THREE.Group;
  colliders: RoomBoxCollider[];
  /** Optional subtle animated props (e.g., Kitchen stew bubbles, Cellar Golden Carrot) */
  animatedBubbles: THREE.Mesh[];
  goldenCarrotGroup: THREE.Group | null;
  /** Optional custom per-frame animation hook for themed wing rooms (zero allocations!) */
  updateCustom?: (time: number, dt: number, lodgeState: LodgeSaveState) => void;
}

/** Shared single-sided inward-facing 20x16 room shell with arched South Exit Door back to Grand Hall. */
function addWingRoomShell(
  bm: RoomMerger,
  cfg: LodgeWingRoomConfig,
  mats: SharedLodgeMaterials,
  wallStyle: 'logs' | 'plaster' | 'stone',
  floorUv: [number, number, number, number],
  ceilMat: THREE.Material,
) {
  const W = cfg.halfW * 2;
  const D = cfg.halfD * 2;
  const H = cfg.height;

  // Floor slab
  bm.add(mats.matInteriorArch, tGeo(new THREE.BoxGeometry(W + 0.6, 0.4, D + 0.6), 0, -0.2, 0, 0, 0, 0, 1, 1, 1, floorUv));

  // Single-sided inward-facing perimeter walls (backface-culled when camera glides outside!)
  const upperMat = wallStyle === 'plaster' ? mats.matWarmPlaster : mats.matInteriorArch;
  const upperUv = wallStyle === 'stone' ? UV_BR : UV_TL;
  const wainscotH = wallStyle === 'stone' ? H : 2.1;

  // North (z = -halfD, facing +Z — exact butt-joined wainscot & upper wall!)
  bm.add(mats.matInteriorArch, tGeo(new THREE.PlaneGeometry(W + 0.4, wainscotH), 0, wainscotH * 0.5, -cfg.halfD, 0, 0, 0, 1, 1, 1, UV_BR));
  if (wallStyle !== 'stone') {
    bm.add(upperMat, tGeo(new THREE.PlaneGeometry(W + 0.4, H - wainscotH), 0, wainscotH + (H - wainscotH) * 0.5, -cfg.halfD, 0, 0, 0, 1, 1, 1, wallStyle === 'plaster' ? undefined : upperUv));
  }
  // South (z = +halfD, facing -Z)
  bm.add(mats.matInteriorArch, tGeo(new THREE.PlaneGeometry(W + 0.4, wainscotH), 0, wainscotH * 0.5, cfg.halfD, 0, Math.PI, 0, 1, 1, 1, UV_BR));
  if (wallStyle !== 'stone') {
    bm.add(upperMat, tGeo(new THREE.PlaneGeometry(W + 0.4, H - wainscotH), 0, wainscotH + (H - wainscotH) * 0.5, cfg.halfD, 0, Math.PI, 0, 1, 1, 1, wallStyle === 'plaster' ? undefined : upperUv));
  }
  // West (x = -halfW, facing +X)
  bm.add(mats.matInteriorArch, tGeo(new THREE.PlaneGeometry(D + 0.4, wainscotH), -cfg.halfW, wainscotH * 0.5, 0, 0, Math.PI * 0.5, 0, 1, 1, 1, UV_BR));
  if (wallStyle !== 'stone') {
    bm.add(upperMat, tGeo(new THREE.PlaneGeometry(D + 0.4, H - wainscotH), -cfg.halfW, wainscotH + (H - wainscotH) * 0.5, 0, 0, Math.PI * 0.5, 0, 1, 1, 1, wallStyle === 'plaster' ? undefined : upperUv));
  }
  // East (x = +halfW, facing -X)
  bm.add(mats.matInteriorArch, tGeo(new THREE.PlaneGeometry(D + 0.4, wainscotH), cfg.halfW, wainscotH * 0.5, 0, 0, -Math.PI * 0.5, 0, 1, 1, 1, UV_BR));
  if (wallStyle !== 'stone') {
    bm.add(upperMat, tGeo(new THREE.PlaneGeometry(D + 0.4, H - wainscotH), cfg.halfW, wainscotH + (H - wainscotH) * 0.5, 0, 0, -Math.PI * 0.5, 0, 1, 1, 1, wallStyle === 'plaster' ? undefined : upperUv));
  }

  // Single-sided downward-facing ceiling + exposed timber beams
  bm.add(ceilMat, tGeo(new THREE.PlaneGeometry(W + 0.4, D + 0.4), 0, H, 0, Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));
  for (const bz of [-4.5, 0, 4.5]) {
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(W - 0.3, 0.45, 0.42), 0, H - 0.25, bz));
  }
  // Corner timber posts
  for (const cx of [-cfg.halfW + 0.3, cfg.halfW - 0.3]) {
    for (const cz of [-cfg.halfD + 0.3, cfg.halfD - 0.3]) {
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(0.55, H, 0.55), cx, H * 0.5, cz));
    }
  }

  // Arched South Exit Door (backface-culled from outside!) leading back into Grand Hall
  const addSouth = (m: THREE.Material, g: THREE.BufferGeometry) => bm.add(m, inwardOnly(g, 0, 0, -1));
  const dz = cfg.halfD - 0.16;
  addSouth(mats.timberMat, tGeo(new THREE.BoxGeometry(3.4, 4.2, 0.34), 0, 2.1, dz));
  bm.add(mats.timberMat, tGeo(new THREE.RingGeometry(1.26, 1.68, 14, 1, 0, Math.PI), 0, 3.85, dz - 0.2, 0, Math.PI));
  bm.add(mats.matWarmGlow, tGeo(new THREE.CircleGeometry(1.28, 14, 0, Math.PI), 0, 3.85, dz - 0.16, 0, Math.PI));
  addSouth(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(2.6, 3.75, 0.22), 0, 1.88, dz - 0.12, 0, Math.PI, 0, 1, 1, 1, UV_DOOR_WOOD));
  addSouth(mats.matCarvedGold, tGeo(new THREE.TorusGeometry(0.16, 0.05, 7, 12), -0.32, 1.75, dz - 0.26));
  addSouth(mats.matCarvedGold, tGeo(new THREE.TorusGeometry(0.16, 0.05, 7, 12), 0.32, 1.75, dz - 0.26));
  // Cozy woven threshold mat right in front of the exit door (cleanly layered above floor)
  bm.add(mats.matCarvedGold, tGeo(new THREE.BoxGeometry(3.4, 0.04, 1.5), 0, 0.025, cfg.halfD - 1.15));
  bm.add(mats.matAccentRed, tGeo(new THREE.BoxGeometry(2.9, 0.035, 1.15), 0, 0.068, cfg.halfD - 1.15));
}

export function buildWingRoom(
  id: LodgeWingRoomId,
  mats: SharedLodgeMaterials,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): BuiltWingRoom {
  const cfg = LODGE_WING_ROOM_MAP[id];
  const group = new THREE.Group();
  group.name = `lodge_wing_${id}`;
  group.position.set(cfg.centerX, 0, cfg.centerZ);
  group.visible = false;

  const colliders: RoomBoxCollider[] = [];
  const animatedBubbles: THREE.Mesh[] = [];
  let goldenCarrotGroup: THREE.Group | null = null;

  const addBox = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    blocksCamera = false,
  ) => {
    colliders.push({
      minX: cfg.centerX + minX,
      maxX: cfg.centerX + maxX,
      minY,
      maxY,
      minZ: cfg.centerZ + minZ,
      maxZ: cfg.centerZ + maxZ,
      blocksCamera,
    });
  };

  const bm = new RoomMerger();

  if (id === GRAND_LODGE_KITCHEN_ID) {
    // =========================================================================
    // 1. GRAND LODGE KITCHEN: Big Hearth Stove + Bubbling Pots, Hanging Pans, Pantry & Baking Table
    // =========================================================================
    addWingRoomShell(bm, cfg, mats, 'plaster', UV_BL, mats.matInteriorArch);

    // Warm copper material reused inside kitchen (1 extra material)
    const matCopper = trackMat(
      new THREE.MeshLambertMaterial({ color: 0xd97a41, emissive: 0x3b1a06, emissiveIntensity: 0.16 }),
    );
    const matFlour = trackMat(new THREE.MeshLambertMaterial({ color: 0xf7efe0 }));

    // Big Riverstone & Cast-Iron Alpine Hearth Stove (North Wall)
    bm.add(mats.stoneMat, tGeo(new THREE.BoxGeometry(6.8, 3.2, 2.3), 0, 1.6, -6.75));
    bm.add(mats.stoneMat, tGeo(new THREE.BoxGeometry(5.2, 4.4, 1.8), 0, 5.4, -7.0));
    bm.add(mats.matIron, tGeo(new THREE.BoxGeometry(5.6, 1.45, 2.05), 0, 0.85, -6.55));
    // Glowing cast-iron oven firebox doors
    bm.add(mats.matCarrotLantern, tGeo(new THREE.BoxGeometry(1.75, 0.9, 0.25), -1.25, 0.82, -5.52, 0, 0, 0, 1, 1, 1, UV_BR));
    bm.add(mats.matCarrotLantern, tGeo(new THREE.BoxGeometry(1.75, 0.9, 0.25), 1.25, 0.82, -5.52, 0, 0, 0, 1, 1, 1, UV_BR));
    // Twin gleaming copper flue pipes
    bm.add(matCopper, tGeo(new THREE.CylinderGeometry(0.32, 0.38, 4.6, 10), -1.6, 4.8, -6.3));
    bm.add(matCopper, tGeo(new THREE.CylinderGeometry(0.32, 0.38, 4.6, 10), 1.6, 4.8, -6.3));
    // 3 Large Simmering Stew & Carrot-Soup Pots on the Stovetop!
    const potXs = [-1.85, 0.0, 1.85];
    potXs.forEach((px, idx) => {
      const potR = idx === 1 ? 0.62 : 0.48;
      bm.add(idx === 1 ? matCopper : mats.matIron, tGeo(new THREE.CylinderGeometry(potR, potR * 0.9, 0.72, 12), px, 1.92, -6.25));
      bm.add(mats.matWarmGlow, tGeo(new THREE.CircleGeometry(potR * 0.88, 12), px, 2.29, -6.25, -Math.PI * 0.5));
      // Animated simmering stew bubbles rising above each pot!
      for (let b = 0; b < 3; b++) {
        const bubble = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.12 + b * 0.03, 7, 6)),
          mats.matWarmPlaster,
        );
        bubble.position.set(px + (b - 1) * 0.2, 2.45 + b * 0.25, -6.25 + (b % 2 ? 0.1 : -0.1));
        bubble.userData = { baseY: 2.38, phase: idx * 2.1 + b * 1.4 };
        group.add(bubble);
        animatedBubbles.push(bubble);
      }
    });
    addBox(-3.5, 3.5, 0, 3.5, -7.9, -5.3);

    // Center Flour-Dusted Oak Baking Table (x: -2.6..+2.6, z: -1.3..+1.3)
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(5.2, 0.22, 2.5), 0, 1.15, 0));
    for (const lx of [-2.2, 2.2]) {
      for (const lz of [-0.95, 0.95]) {
        bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(0.24, 1.12, 0.24), lx, 0.56, lz));
      }
    }
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(4.6, 0.12, 2.0), 0, 0.38, 0)); // lower shelf
    // Flour dusting patch, carved rolling pin, golden carrot pies & dough bowl!
    bm.add(matFlour, tGeo(new THREE.CylinderGeometry(0.72, 0.72, 0.03, 12), -0.9, 1.27, 0.1));
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.88, 8), -0.75, 1.35, 0.2, 0, 0.35, Math.PI * 0.5));
    bm.add(mats.matCarvedGold, tGeo(new THREE.CylinderGeometry(0.42, 0.34, 0.18, 12), 0.95, 1.35, -0.35)); // carrot pie
    bm.add(mats.matCarvedGold, tGeo(new THREE.CylinderGeometry(0.38, 0.3, 0.16, 12), 1.65, 1.34, 0.35));
    bm.add(matCopper, tGeo(new THREE.SphereGeometry(0.34, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), -1.85, 1.44, -0.45));
    addBox(-2.7, 2.7, 0, 1.4, -1.35, 1.35);

    // Suspended Overhead Wrought-Iron Hanging Pans Rack above Baking Table!
    bm.add(mats.matIron, tGeo(new THREE.BoxGeometry(4.8, 0.12, 1.6), 0, 4.1, 0));
    for (const hx of [-2.1, 2.1]) {
      for (const hz of [-0.65, 0.65]) {
        bm.add(mats.matIron, tGeo(new THREE.CylinderGeometry(0.04, 0.04, 3.5, 6), hx, 5.8, hz));
      }
    }
    // 8 Gleaming Hanging Copper & Cast-Iron Pans dangling from the rack!
    for (let i = 0; i < 8; i++) {
      const px = -1.9 + (i % 4) * 1.26;
      const pz = i < 4 ? -0.68 : 0.68;
      const isCop = i % 2 === 0;
      bm.add(mats.matIron, tGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), px, 3.75, pz));
      bm.add(isCop ? matCopper : mats.matIron, tGeo(new THREE.CylinderGeometry(0.34, 0.3, 0.12, 12), px, 3.3, pz, Math.PI * 0.5));
      bm.add(mats.matIron, tGeo(new THREE.BoxGeometry(0.08, 0.46, 0.06), px, 3.65, pz));
    }

    // West Wall: Stocked Floor-to-Ceiling Pantry Shelves (jars, flour sacks, berry crates!)
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.15, 5.4, 9.8), -9.35, 2.7, -1.0));
    for (const sy of [1.0, 2.2, 3.4, 4.6]) {
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.3, 0.14, 9.6), -9.25, sy, -1.0));
    }
    for (let j = 0; j < 10; j++) {
      const jz = -5.0 + j * 0.96;
      bm.add(j % 3 === 0 ? mats.matAccentRed : j % 3 === 1 ? mats.matCarvedGold : mats.matAccentPine,
        tGeo(new THREE.CylinderGeometry(0.18, 0.2, 0.44, 8), -8.95, 2.48, jz));
      bm.add(matFlour, tGeo(new THREE.SphereGeometry(0.28, 8, 6), -8.95, 1.32, jz, 0, 0, 0, 1, 1.2, 1));
      bm.add(j % 2 === 0 ? matCopper : mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(0.38, 0.42, 0.55), -8.95, 3.68, jz));
    }
    addBox(-10.0, -8.5, 0, 5.5, -6.0, 4.0);

    // East Wall: Sunlit Mountain Kitchen Window + Butcher-Block Counter + Cider Barrel Corner
    bm.add(mats.matWindowVista, tGeo(new THREE.PlaneGeometry(5.2, 3.4), 9.72, 3.8, 1.2, 0, -Math.PI * 0.5));
    bm.add(mats.timberMat, inwardOnly(tGeo(new THREE.BoxGeometry(0.26, 3.8, 5.6), 9.88, 3.8, 1.2), -1, 0, 0));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.5, 1.15, 6.2), 9.15, 0.58, 1.4));
    bm.add(matFlour, tGeo(new THREE.BoxGeometry(1.58, 0.14, 6.3), 9.15, 1.22, 1.4));
    bm.add(mats.barkMat, tGeo(new THREE.CylinderGeometry(0.55, 0.62, 1.15, 10), 8.6, 0.58, -5.4));
    addBox(8.2, 10.0, 0, 2.0, -6.2, 4.6);

    // Warm woven kitchen runner & painted hearth light pools (stepped Y => zero Z-fighting)
    bm.add(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(3.4, 0.06, 10.0), -5.2, 0.035, 0.0, 0, 0, 0, 1, 1, 1, UV_TR));
    bm.add(mats.matContactShadowDecal, tGeo(new THREE.PlaneGeometry(6.4, 3.6), 0, 0.088, 0, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));
    bm.add(mats.matWarmLightPool, tGeo(new THREE.PlaneGeometry(11.0, 11.0), 0, 0.115, -2.5, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR));
  } else if (id === GRAND_LODGE_LIBRARY_ID) {
    // =========================================================================
    // 2. GRAND LODGE LIBRARY: Curved Bookshelves, Rolling Ladder, Brass Globe, Reading Chairs & Glowing Window Seat
    // =========================================================================
    addWingRoomShell(bm, cfg, mats, 'logs', UV_BL, mats.matInteriorArch);

    const matGlobeBlue = trackMat(
      new THREE.MeshLambertMaterial({ color: 0x3b7ca5, emissive: 0x102838, emissiveIntensity: 0.18 }),
    );

    // Sweeping Tall Curved Bookshelves wrapping the North-West & North Library Alcove!
    const arcCount = 9;
    const arcCx = -1.2;
    const arcCz = 0.6;
    const arcR = 8.1;
    for (let i = 0; i < arcCount; i++) {
      const ang = Math.PI * 0.92 + (i / (arcCount - 1)) * Math.PI * 0.68; // wraps W -> NW -> N
      const bx = arcCx + Math.cos(ang) * arcR;
      const bz = arcCz + Math.sin(ang) * arcR;
      const rotY = Math.atan2(arcCx - bx, arcCz - bz);
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(2.14, 6.2, 0.85), bx, 3.1, bz, 0, rotY));
      bm.add(
        mats.matDecorAtlas,
        tGeo(
          new THREE.PlaneGeometry(1.9, 5.65),
          bx + Math.sin(rotY) * 0.45,
          3.08,
          bz + Math.cos(rotY) * 0.45,
          0,
          rotY,
          0,
          1,
          1,
          1,
          UV_TL,
        ),
      );
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(2.2, 0.34, 1.02), bx, 6.37, bz, 0, rotY));
      // Brass ladder rail hugging the curve
      bm.add(
        mats.matCarvedGold,
        tGeo(
          new THREE.CylinderGeometry(0.055, 0.055, 2.18, 6),
          bx + Math.sin(rotY) * 0.56,
          4.85,
          bz + Math.cos(rotY) * 0.56,
          0,
          rotY,
          Math.PI * 0.5,
        ),
      );
    }
    // Colliders framing curved bookshelves cleanly
    addBox(-10.0, -7.8, 0, 6.5, -7.8, 2.8);
    addBox(-8.2, 2.6, 0, 6.5, -7.9, -6.2);

    // Rolling Oak Library Ladder perched cleanly against the North-West Curved Shelf!
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 7), -5.65, 2.55, -5.0, -0.18, 0.58));
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 7), -4.95, 2.55, -5.45, -0.18, 0.58));
    for (let r = 0; r < 9; r++) {
      const ry = 0.55 + r * 0.52;
      const offset = (ry - 2.55) * 0.16;
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(0.86, 0.07, 0.14), -5.3 - offset * 0.55, ry, -5.22 - offset * 0.8, 0, 0.58));
    }

    // Centerpiece Ornate Brass Alpine Globe on Carved Mahogany Stand (x=0.6, z=-2.2)
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.75, 0.92, 0.32, 12), 0.6, 0.16, -2.2));
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.22, 0.34, 1.05, 10), 0.6, 0.72, -2.2));
    bm.add(mats.matCarvedGold, tGeo(new THREE.TorusGeometry(0.92, 0.075, 8, 20), 0.6, 1.95, -2.2, 0, 0.4, 0.32));
    bm.add(mats.matCarvedGold, tGeo(new THREE.TorusGeometry(0.98, 0.065, 8, 22), 0.6, 1.95, -2.2, Math.PI * 0.5));
    bm.add(matGlobeBlue, tGeo(new THREE.SphereGeometry(0.78, 14, 12), 0.6, 1.95, -2.2));
    bm.add(mats.matAccentPine, tGeo(new THREE.SphereGeometry(0.32, 8, 6), 0.92, 2.15, -1.62, 0, 0, 0, 1.2, 0.85, 0.55));
    bm.add(mats.matAccentPine, tGeo(new THREE.SphereGeometry(0.28, 8, 6), 0.15, 1.85, -1.62, 0, 0, 0, 1.0, 1.1, 0.55));
    addBox(-0.4, 1.6, 0, 2.8, -3.2, -1.2);

    // Two Deep Plush Wingback Reading Chairs & Warm Brass Floor Lamp (West/SW)
    const addReadingChair = (cx: number, cz: number, rotY: number, mat: THREE.Material) => {
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      const p = (lx: number, ly: number, lz: number): [number, number, number] => [cx + lx * cos + lz * sin, ly, cz - lx * sin + lz * cos];
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.75, 0.32, 1.65), ...p(0, 0.24, 0), 0, rotY));
      bm.add(mat, tGeo(new THREE.BoxGeometry(1.5, 0.48, 1.45), ...p(0, 0.62, 0.08), 0, rotY));
      bm.add(mat, tGeo(new THREE.BoxGeometry(1.52, 1.35, 0.46), ...p(0, 1.25, -0.55), 0, rotY));
      bm.add(mat, tGeo(new THREE.BoxGeometry(0.32, 0.88, 1.45), ...p(-0.76, 0.82, 0), 0, rotY));
      bm.add(mat, tGeo(new THREE.BoxGeometry(0.32, 0.88, 1.45), ...p(0.76, 0.82, 0), 0, rotY));
    };
    addReadingChair(-4.6, 1.8, 0.82, mats.matAccentPine);
    addReadingChair(-2.2, 4.4, 2.45, mats.matAccentRed);
    // Side table with warm reading lamp & stacked books between chairs
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.55, 0.46, 0.85, 10), -4.8, 0.42, 4.1));
    bm.add(mats.matCarvedGold, tGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.55, 8), -4.8, 1.12, 4.1));
    bm.add(mats.matWarmGlow, tGeo(new THREE.ConeGeometry(0.42, 0.48, 10), -4.8, 1.58, 4.1));
    addBox(-5.8, -3.4, 0, 1.8, 0.7, 4.9);
    addBox(-3.3, -1.1, 0, 1.8, 3.3, 5.5);

    // East Wall: GLOWING ALPINE BAY WINDOW SEAT (Panoramic Mountain Vista + Cushioned Bench + Pillows!)
    bm.add(mats.matWindowVista, tGeo(new THREE.PlaneGeometry(7.2, 4.5), 9.68, 3.75, 0.2, 0, -Math.PI * 0.5));
    bm.add(mats.timberMat, inwardOnly(tGeo(new THREE.BoxGeometry(0.32, 4.9, 7.6), 9.86, 3.75, 0.2), -1, 0, 0));
    // Cushioned velvet window bench
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(2.1, 0.9, 7.6), 8.9, 0.45, 0.2));
    bm.add(mats.matAccentRed, tGeo(new THREE.BoxGeometry(1.95, 0.28, 7.3), 8.88, 1.04, 0.2));
    // Cozy tartan throw pillows tucked into window seat corners
    bm.add(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(0.55, 0.65, 0.65), 9.25, 1.48, -2.8, 0.2, 0, 0.25, 1, 1, 1, UV_TR));
    bm.add(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(0.55, 0.65, 0.65), 9.25, 1.48, 3.2, -0.2, 0, 0.25, 1, 1, 1, UV_TR));
    bm.add(mats.matWarmGlow, tGeo(new THREE.SphereGeometry(0.28, 8, 6), 8.95, 5.95, 0.2)); // pendant reading glow
    addBox(7.8, 10.0, 0, 2.0, -3.7, 4.1);

    // Rich woven library carpet & warm reading light pools (stepped Y => zero Z-fighting)
    bm.add(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(9.6, 0.06, 8.6), -0.4, 0.035, 0.2, 0, 0, 0, 1, 1, 1, UV_TR));
    bm.add(mats.matWarmLightPool, tGeo(new THREE.PlaneGeometry(10.0, 10.0), 6.2, 0.11, 0.2, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR));
    bm.add(mats.matWarmLightPool, tGeo(new THREE.PlaneGeometry(8.5, 8.5), -2.2, 0.125, 1.6, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR));
  } else if (id === GRAND_LODGE_GUESTS_ID) {
    // =========================================================================
    // 3. GRAND LODGE GUEST ROOMS: Four-Poster Bed, Bunk Beds, Quilts, Wardrobe, Writing Desk & Bunny Slippers!
    // =========================================================================
    addWingRoomShell(bm, cfg, mats, 'plaster', UV_BL, mats.matInteriorArch);

    const matQuiltTeal = trackMat(new THREE.MeshLambertMaterial({ color: 0x3b848c }));
    const matSlipperPink = trackMat(new THREE.MeshLambertMaterial({ color: 0xf4a8b8 }));

    // North-West: GRAND FOUR-POSTER CANOPY BED (with patchwork quilt & fluffy pillows!)
    const bx = -4.8;
    const bz = -4.2;
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(4.4, 0.65, 5.2), bx, 0.42, bz));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(4.5, 2.4, 0.35), bx, 1.5, bz - 2.55)); // carved headboard
    // 4 Tall Turned Timber Canopy Posts & Overhead Canopy Frame
    for (const px of [-2.12, 2.12]) {
      for (const pz of [-2.52, 2.52]) {
        bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.14, 0.18, 4.35, 8), bx + px, 2.2, bz + pz));
        bm.add(mats.matCarvedGold, tGeo(new THREE.SphereGeometry(0.22, 8, 6), bx + px, 4.46, bz + pz));
      }
    }
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(4.5, 0.24, 0.22), bx, 4.25, bz - 2.52));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(4.5, 0.24, 0.22), bx, 4.25, bz + 2.52));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(0.22, 0.24, 4.82), bx - 2.12, 4.25, bz));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(0.22, 0.24, 4.82), bx + 2.12, 4.25, bz));
    bm.add(mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(4.02, 0.14, 4.78), bx, 4.38, bz)); // cream canopy drape
    // Plush mattress, colorful patchwork quilt & two pillows!
    bm.add(mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(4.0, 0.48, 4.8), bx, 0.94, bz));
    bm.add(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(4.12, 0.34, 3.35), bx, 1.06, bz + 0.72, 0, 0, 0, 1, 1, 1, UV_TR));
    bm.add(mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(1.5, 0.32, 0.85), bx - 0.95, 1.32, bz - 1.75));
    bm.add(mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(1.5, 0.32, 0.85), bx + 0.95, 1.32, bz - 1.75));
    addBox(bx - 2.35, bx + 2.35, 0, 4.5, bz - 2.75, bz + 2.75);

    // North-East: CHUNKY LOG TIMBER BUNK BEDS (with side ladder & cozy twin quilts!)
    const kx = 5.2;
    const kz = -4.6;
    for (const px of [-2.4, 2.4]) {
      for (const pz of [-1.45, 1.45]) {
        bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.16, 0.18, 4.2, 8), kx + px, 2.1, kz + pz));
      }
    }
    // Bottom & Top bunk decks + guardrails + colorful quilts & pillows
    for (const [by, qMat] of [
      [0.75, mats.matAccentPine],
      [2.85, matQuiltTeal],
    ] as Array<[number, THREE.Material]>) {
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(4.9, 0.24, 3.0), kx, by, kz));
      bm.add(mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(4.55, 0.36, 2.68), kx, by + 0.28, kz));
      bm.add(qMat, tGeo(new THREE.BoxGeometry(3.4, 0.26, 2.76), kx - 0.45, by + 0.36, kz));
      bm.add(mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(0.85, 0.28, 1.65), kx + 1.65, by + 0.56, kz));
    }
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(3.6, 0.22, 0.16), kx - 0.6, 3.68, kz + 1.45)); // upper bunk safety rail
    // Bunk ladder on front right
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 6), kx + 1.45, 1.65, kz + 1.56));
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.06, 0.06, 3.3, 6), kx + 2.15, 1.65, kz + 1.56));
    for (let r = 0; r < 5; r++) {
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(0.75, 0.07, 0.12), kx + 1.8, 0.55 + r * 0.58, kz + 1.56));
    }
    addBox(kx - 2.6, kx + 2.6, 0, 4.3, kz - 1.7, kz + 1.7);

    // West Wall: TALL CARVED PINE WARDROBE (next to searchable cupboard spot!)
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.5, 4.3, 3.4), -9.15, 2.15, 2.6));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.72, 0.3, 3.65), -9.12, 4.35, 2.6));
    addBox(-10.0, -8.3, 0, 4.5, 0.7, 4.5);

    // East Wall: CARVED WRITING DESK + Mountain Window + Desk Lamp + Parchment & Stool!
    bm.add(mats.matWindowVista, tGeo(new THREE.PlaneGeometry(4.4, 3.2), 9.7, 3.7, 2.8, 0, -Math.PI * 0.5));
    bm.add(mats.timberMat, inwardOnly(tGeo(new THREE.BoxGeometry(0.28, 3.6, 4.8), 9.86, 3.7, 2.8), -1, 0, 0));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.65, 0.18, 3.4), 9.0, 1.18, 2.9));
    for (const dz of [1.45, 4.35]) {
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.45, 1.15, 0.24), 9.0, 0.58, dz));
    }
    bm.add(mats.matWarmPlaster, tGeo(new THREE.BoxGeometry(0.68, 0.04, 0.92), 8.92, 1.3, 2.9, 0, 0.12)); // letter parchment
    bm.add(mats.matCarvedGold, tGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.42, 8), 9.1, 1.48, 1.95));
    bm.add(mats.matWarmGlow, tGeo(new THREE.ConeGeometry(0.32, 0.36, 9), 9.1, 1.82, 1.95)); // cozy desk lamp
    bm.add(mats.timberMat, tGeo(new THREE.CylinderGeometry(0.42, 0.46, 0.68, 10), 7.6, 0.34, 2.9)); // cushioned stool
    bm.add(mats.matAccentRed, tGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.16, 10), 7.6, 0.74, 2.9));
    addBox(8.0, 10.0, 0, 2.0, 1.1, 4.7);

    // TWO PAIRS OF ADORABLE FUZZY BUNNY SLIPPERS beside the beds!
    const addBunnySlippers = (sx: number, sz: number, rotY: number) => {
      const cos = Math.cos(rotY);
      const sin = Math.sin(rotY);
      for (const side of [-0.22, 0.22]) {
        const px = sx + side * cos;
        const pz = sz - side * sin;
        bm.add(mats.matWarmPlaster, tGeo(new THREE.SphereGeometry(0.18, 8, 6), px, 0.11, pz, 0, rotY, 0, 0.85, 0.65, 1.55));
        bm.add(matSlipperPink, tGeo(new THREE.SphereGeometry(0.07, 6, 5), px + sin * 0.18, 0.14, pz + cos * 0.18));
        // Tiny upright slipper bunny ears!
        bm.add(mats.matWarmPlaster, tGeo(new THREE.SphereGeometry(0.05, 6, 5), px - cos * 0.05 + sin * 0.1, 0.24, pz + sin * 0.05 + cos * 0.1, 0, rotY, 0.15, 0.7, 2.1, 0.7));
        bm.add(mats.matWarmPlaster, tGeo(new THREE.SphereGeometry(0.05, 6, 5), px + cos * 0.05 + sin * 0.1, 0.24, pz - sin * 0.05 + cos * 0.1, 0, rotY, -0.15, 0.7, 2.1, 0.7));
      }
    };
    addBunnySlippers(-1.85, -3.6, Math.PI * 0.5); // beside four-poster bed!
    addBunnySlippers(4.0, -2.2, 0.12); // beside bunk beds!

    // Cozy braided rugs & warm lamp pools
    bm.add(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(6.8, 0.06, 5.2), 0.2, 0.035, 1.4, 0, 0, 0, 1, 1, 1, UV_TR));
    bm.add(mats.matWarmLightPool, tGeo(new THREE.PlaneGeometry(11.0, 10.0), 0.5, 0.11, 0.2, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR));
  } else {
    // =========================================================================
    // 4. GRAND LODGE CELLAR: Vaulted Stone Arches, Oak Barrels, Crates, Lantern Glow & Treasure Corner!
    // =========================================================================
    addWingRoomShell(bm, cfg, mats, 'stone', UV_BR, mats.matInteriorArch);

    // 3 Dramatic Riverstone Barrel-Vault Arches spanning the Cellar!
    for (const az of [-4.2, 0.0, 4.2]) {
      // Heavy stone arch pilasters on left & right walls
      bm.add(mats.stoneMat, tGeo(new THREE.BoxGeometry(1.15, 4.6, 1.15), -9.35, 2.3, az));
      bm.add(mats.stoneMat, tGeo(new THREE.BoxGeometry(1.15, 4.6, 1.15), 9.35, 2.3, az));
      // Segmented stone vault rib curving overhead from x=-9.2 to x=+9.2 (alternating voussoir depth => zero Z-fighting!)
      for (let s = 0; s < 9; s++) {
        const t = (s + 0.5) / 9;
        const ang = Math.PI * (1 - t); // PI -> 0
        const rx = Math.cos(ang) * 9.0;
        const ry = 4.3 + Math.sin(ang) * 2.25;
        const vDepth = s % 2 === 0 ? 1.08 : 0.96;
        bm.add(mats.stoneMat, tGeo(new THREE.BoxGeometry(2.55, 0.65, vDepth), rx, ry, az, 0, 0, ang - Math.PI * 0.5));
      }
      // Hanging Wrought-Iron Amber Cellar Lantern suspended cleanly under each arch apex!
      bm.add(mats.matIron, tGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), 0, 5.7, az));
      bm.add(mats.matIron, tGeo(new THREE.ConeGeometry(0.45, 0.28, 6), 0, 5.1, az));
      bm.add(mats.matWarmGlow, tGeo(new THREE.OctahedronGeometry(0.36, 0), 0, 4.78, az));
    }

    // West Wall: Racked Oak Cider & Carrot-Wine Barrels (2 tiers in timber cradles!)
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.9, 0.35, 10.6), -8.85, 0.2, -1.2));
    bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(1.9, 0.28, 10.6), -8.85, 1.85, -1.2));
    for (let i = 0; i < 6; i++) {
      const bz = -5.6 + i * 1.75;
      // Lower row horizontal casks
      bm.add(mats.barkMat, tGeo(new THREE.CylinderGeometry(0.62, 0.62, 1.65, 10), -8.8, 0.98, bz, 0, 0, Math.PI * 0.5));
      bm.add(mats.matIron, tGeo(new THREE.TorusGeometry(0.64, 0.045, 6, 12), -8.35, 0.98, bz, 0, Math.PI * 0.5));
      bm.add(mats.matIron, tGeo(new THREE.TorusGeometry(0.64, 0.045, 6, 12), -9.25, 0.98, bz, 0, Math.PI * 0.5));
      // Upper row casks
      if (i % 2 === 0 || i < 4) {
        bm.add(mats.barkMat, tGeo(new THREE.CylinderGeometry(0.56, 0.56, 1.55, 10), -8.8, 2.55, bz, 0, 0, Math.PI * 0.5));
        bm.add(mats.matIron, tGeo(new THREE.TorusGeometry(0.58, 0.04, 6, 12), -8.4, 2.55, bz, 0, Math.PI * 0.5));
      }
    }
    // Standing oak barrels near South-West corner
    bm.add(mats.barkMat, tGeo(new THREE.CylinderGeometry(0.54, 0.6, 1.25, 10), -8.4, 0.62, 5.2));
    bm.add(mats.barkMat, tGeo(new THREE.CylinderGeometry(0.5, 0.56, 1.15, 10), -6.9, 0.58, 5.7));
    addBox(-10.0, -7.6, 0, 3.6, -6.8, 6.4);

    // East-South Wall: Stacked Harvest Supply Crates & Grain Sacks
    const crateSpots: Array<[number, number, number, number, number]> = [
      [8.6, 0.65, 2.2, 1.3, 0.08],
      [8.5, 0.65, 3.8, 1.3, -0.1],
      [8.65, 1.85, 2.9, 1.1, 0.22],
      [7.1, 0.55, 4.4, 1.1, 0.35],
      [8.6, 0.55, 5.4, 1.1, -0.2],
    ];
    for (const [cx, cy, cz, cs, rot] of crateSpots) {
      bm.add(mats.timberMat, tGeo(new THREE.BoxGeometry(cs, cs, cs), cx, cy, cz, 0, rot));
      bm.add(mats.matIron, tGeo(new THREE.BoxGeometry(cs + 0.06, 0.1, cs + 0.06), cx, cy, cz, 0, rot));
    }
    addBox(6.3, 10.0, 0, 2.6, 1.4, 6.2);

    // North-East TREASURE CORNER: Crimson Velvet Banner, Gleaming Gold Piles, Jeweled Goblets & Velvet Pedestal!
    bm.add(mats.matDecorAtlas, tGeo(new THREE.BoxGeometry(5.6, 0.06, 5.2), 6.2, 0.035, -4.4, 0, 0, 0, 1, 1, 1, UV_TR));
    // Crimson royal banner on NE stone wall
    bm.add(mats.matAccentRed, inwardOnly(tGeo(new THREE.BoxGeometry(2.6, 3.8, 0.12), 6.6, 3.4, -7.88), 0, 0, 1));
    bm.add(mats.matCarvedGold, inwardOnly(tGeo(new THREE.BoxGeometry(2.9, 0.18, 0.18), 6.6, 5.35, -7.84), 0, 0, 1));
    // Sparkling mounds of gold coins & stacked golden goblets in the corner!
    bm.add(mats.matCarvedGold, tGeo(new THREE.SphereGeometry(0.95, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), 8.2, 0.04, -6.2, 0, 0, 0, 1.2, 0.65, 1.1));
    bm.add(mats.matCarvedGold, tGeo(new THREE.SphereGeometry(0.68, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), 7.2, 0.04, -6.7, 0, 0, 0, 1.1, 0.55, 1.0));
    bm.add(mats.matCarvedGold, tGeo(new THREE.CylinderGeometry(0.22, 0.14, 0.45, 9), 8.7, 0.45, -5.2)); // goblet
    bm.add(mats.matWarmGlow, tGeo(new THREE.OctahedronGeometry(0.32, 0), 8.9, 2.8, -6.9)); // corner treasure lantern
    // Carved oak & crimson-velvet pedestal for the ONE-TIME GOLDEN CARROT!
    bm.add(mats.stoneMat, tGeo(new THREE.CylinderGeometry(0.55, 0.68, 0.85, 10), CELLAR_GOLDEN_CARROT_LOCAL.x, 0.42, CELLAR_GOLDEN_CARROT_LOCAL.z));
    bm.add(mats.matAccentRed, tGeo(new THREE.CylinderGeometry(0.52, 0.56, 0.18, 10), CELLAR_GOLDEN_CARROT_LOCAL.x, 0.92, CELLAR_GOLDEN_CARROT_LOCAL.z));
    addBox(7.2, 9.6, 0, 1.5, -7.6, -5.4);

    // 1 One-Time Gleaming Golden Carrot Pickup Mesh on the Cellar Treasure Pedestal!
    const gcGroup = new THREE.Group();
    gcGroup.name = 'cellar_golden_carrot';
    gcGroup.position.set(CELLAR_GOLDEN_CARROT_LOCAL.x, 1.52, CELLAR_GOLDEN_CARROT_LOCAL.z);
    const gcMat = trackMat(
      new THREE.MeshLambertMaterial({
        color: 0xffd23f,
        emissive: 0xffa800,
        emissiveIntensity: 0.68,
      }),
    );
    const gcBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.86, 10)), gcMat);
    gcBody.rotation.x = Math.PI;
    const gcLeaf1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.34, 6)), mats.matAccentPine);
    gcLeaf1.position.set(0, 0.55, 0);
    const gcLeaf2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.3, 6)), mats.matAccentPine);
    gcLeaf2.position.set(0.1, 0.52, 0.05);
    gcLeaf2.rotation.z = -0.35;
    const gcHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.045, 7, 20)), mats.matWarmGlow);
    gcHalo.rotation.x = Math.PI * 0.5;
    const gcBeamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe47a,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const gcBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.62, 3.2, 12, 1, true)), gcBeamMat);
    gcBeam.position.set(0, 0.45, 0);
    gcGroup.add(gcBody, gcLeaf1, gcLeaf2, gcHalo, gcBeam);
    group.add(gcGroup);
    goldenCarrotGroup = gcGroup;

    // Warm golden cellar lantern pools on stone floor (stepped Y => zero Z-fighting)
    bm.add(mats.matWarmLightPool, tGeo(new THREE.PlaneGeometry(9.5, 9.5), 0, 0.11, -4.2, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR));
    bm.add(mats.matWarmLightPool, tGeo(new THREE.PlaneGeometry(9.5, 9.5), 0, 0.125, 0.0, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR));
    bm.add(mats.matWarmLightPool, tGeo(new THREE.PlaneGeometry(8.5, 8.5), 6.8, 0.14, -4.6, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR));
  }

  bm.flush(group, trackGeo);

  return {
    id,
    group,
    colliders,
    animatedBubbles,
    goldenCarrotGroup,
  };
}

export function isSearchSpotReady(spotId: string, lodge: LodgeSaveState, nowMs = Date.now()): boolean {
  const last = lodge.spotCooldowns[spotId];
  if (!last || last <= 0) return true;
  return nowMs - last >= LODGE_SEARCH_COOLDOWN_MS;
}

export function getSearchSpotRemainingMinutes(spotId: string, lodge: LodgeSaveState, nowMs = Date.now()): number {
  const last = lodge.spotCooldowns[spotId];
  if (!last || last <= 0) return 0;
  const remMs = LODGE_SEARCH_COOLDOWN_MS - (nowMs - last);
  return remMs <= 0 ? 0 : Math.ceil(remMs / 60000);
}
