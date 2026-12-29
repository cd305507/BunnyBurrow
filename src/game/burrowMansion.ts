import * as THREE from 'three';
import { createSign } from './signLettering';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ProceduralMaterialSet } from './materials';
import { BurrowDiggableRoomId, BurrowRoomId } from './types';

// ============================================================================
// Home Burrow Mansion — Off-Map Coordinates, Costs, Room Definitions & Types
// ============================================================================
export const BURROW_MANSION_ID = 'player_burrow';

/** Grand Hall anchor off-map, far clear of cottages (x=400..760) & Grand Hare Lodge (x=1000). */
export const BURROW_HALL_CENTER = { x: 1400, z: 0 };
export const BURROW_HALL_RADIUS = 18; // 36m wide
export const BURROW_HALL_HEIGHT = 12; // 12m tall domed hall

/** Player spawn just inside the main outdoor doorway (south / +Z side). */
export const BURROW_HALL_SPAWN = {
  x: BURROW_HALL_CENTER.x,
  z: BURROW_HALL_CENTER.z + 13.6,
};
export const BURROW_HALL_EXIT_DOOR = {
  x: BURROW_HALL_CENTER.x,
  z: BURROW_HALL_CENTER.z + 16.5,
};

/** Quest spot for 'burrow_feast' right in front of the Grand Hall's giant hearth. */
export const BURROW_FEAST_STATION = {
  x: BURROW_HALL_CENTER.x,
  z: BURROW_HALL_CENTER.z - 11.4,
};

export interface BurrowRoomCost {
  carrots: number;
  goldenCarrots?: number;
}

export interface BurrowRoomDef {
  id: BurrowRoomId;
  name: string;
  shortLabel: string;
  tagline: string;
  centerX: number;
  centerZ: number;
  /** Room radius (circular) or X half-extent (oval). */
  radiusX: number;
  /** Room Z half-extent (same as radiusX for circles). */
  radiusZ: number;
  height: number;
  /** Angle around Grand Hall perimeter in radians (0 = +Z south exit, PI = -Z hearth). */
  hallAngle?: number;
  /** If defined, this room starts sealed behind a dirt mound until dug out. */
  cost?: BurrowRoomCost;
  /** Spawn inside this room when arriving from Grand Hall. */
  spawnLocalX: number;
  spawnLocalZ: number;
  spawnYaw: number;
  /** Return portal inside this room leading back to Grand Hall. */
  returnLocalX: number;
  returnLocalZ: number;
  /** Room accent light passed to the single shared PointLight in interiors.ts. */
  lightColor: number;
  lightHeight: number;
  lightIntensity: number;
  lightDistance: number;
  lightDecay: number;
  /** Floor base color & curved earthen wall tint. */
  wallColor: number;
  floorColor: number;
  trimColor: number;
}

export const BURROW_ROOMS: Record<BurrowRoomId, BurrowRoomDef> = {
  grand_hall: {
    id: 'grand_hall',
    name: 'Grand Hall',
    shortLabel: 'Grand Hall',
    tagline: 'Great hearth, twisting tree-root chandelier & sunlit dome',
    centerX: BURROW_HALL_CENTER.x,
    centerZ: BURROW_HALL_CENTER.z,
    radiusX: BURROW_HALL_RADIUS,
    radiusZ: BURROW_HALL_RADIUS,
    height: BURROW_HALL_HEIGHT,
    spawnLocalX: 0,
    spawnLocalZ: 13.6,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 16.5,
    lightColor: 0xffe4b2,
    lightHeight: 9.6,
    lightIntensity: 18,
    lightDistance: 68,
    lightDecay: 1.35,
    wallColor: 0xeed4af,
    floorColor: 0xc28751,
    trimColor: 0x8f5b34,
  },
  bedroom: {
    id: 'bedroom',
    name: 'Cozy Bedroom',
    shortLabel: 'Bedroom',
    tagline: 'Quilted nap bed & gilded wardrobe mirror',
    centerX: 1480,
    centerZ: 0,
    radiusX: 10.5,
    radiusZ: 9.2,
    height: 8.2,
    hallAngle: -Math.PI * 0.2, // -36 deg (front-left)
    spawnLocalX: 0,
    spawnLocalZ: 4.8,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 8.2,
    lightColor: 0xffdfb8,
    lightHeight: 6.8,
    lightIntensity: 15,
    lightDistance: 46,
    lightDecay: 1.35,
    wallColor: 0xf2ccb7,
    floorColor: 0xc8905b,
    trimColor: 0xc97d68,
  },
  kitchen: {
    id: 'kitchen',
    name: 'Sunny Kitchen',
    shortLabel: 'Kitchen',
    tagline: 'Brick hearth oven, herb shelves & warm carrot tea',
    centerX: 1560,
    centerZ: 0,
    radiusX: 10.0,
    radiusZ: 10.0,
    height: 8.4,
    hallAngle: Math.PI * 0.2, // +36 deg (front-right)
    spawnLocalX: 0,
    spawnLocalZ: 5.2,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 8.8,
    lightColor: 0xffe8b0,
    lightHeight: 6.8,
    lightIntensity: 16,
    lightDistance: 46,
    lightDecay: 1.35,
    wallColor: 0xf3dda8,
    floorColor: 0xd8c3a5,
    trimColor: 0xc66b46,
  },
  living_room: {
    id: 'living_room',
    name: 'Living Room',
    shortLabel: 'Living Room',
    tagline: 'Plush sofa nook, arched fireplace & woven rug',
    centerX: 1640,
    centerZ: 0,
    radiusX: 11.2,
    radiusZ: 9.2,
    height: 8.6,
    hallAngle: -Math.PI * 0.4, // -72 deg (left)
    spawnLocalX: 0,
    spawnLocalZ: 4.8,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 8.2,
    lightColor: 0xffe4be,
    lightHeight: 7.0,
    lightIntensity: 15,
    lightDistance: 48,
    lightDecay: 1.35,
    wallColor: 0xc8dec0,
    floorColor: 0xa46f43,
    trimColor: 0x5c7f57,
  },
  sunroom: {
    id: 'sunroom',
    name: 'Sunroom Garden',
    shortLabel: 'Sunroom',
    tagline: 'Glass-ribbed skylight dome & starter planter beds',
    centerX: 1720,
    centerZ: 0,
    radiusX: 10.6,
    radiusZ: 10.6,
    height: 10.0,
    hallAngle: Math.PI * 0.4, // +72 deg (right)
    cost: { carrots: 60 },
    spawnLocalX: 0,
    spawnLocalZ: 5.5,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 9.2,
    lightColor: 0xfff3c8,
    lightHeight: 8.2,
    lightIntensity: 17,
    lightDistance: 54,
    lightDecay: 1.32,
    wallColor: 0xd6eacf,
    floorColor: 0xcbc5ad,
    trimColor: 0x5c9b64,
  },
  library: {
    id: 'library',
    name: 'Storybook Library',
    shortLabel: 'Library',
    tagline: 'Curved root bookcases, reading globe & lantern nook',
    centerX: 1800,
    centerZ: 0,
    radiusX: 10.5,
    radiusZ: 10.5,
    height: 9.5,
    hallAngle: -Math.PI * 0.6, // -108 deg (back-left)
    cost: { carrots: 90 },
    spawnLocalX: 0,
    spawnLocalZ: 5.5,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 9.1,
    lightColor: 0xffd7a4,
    lightHeight: 7.6,
    lightIntensity: 16,
    lightDistance: 50,
    lightDecay: 1.35,
    wallColor: 0xe6cdb9,
    floorColor: 0x915636,
    trimColor: 0x7c485f,
  },
  craft_studio: {
    id: 'craft_studio',
    name: 'Craft Studio',
    shortLabel: 'Craft Studio',
    tagline: 'Painter’s easel, workbench, bunting & bright skylights',
    centerX: 1880,
    centerZ: 0,
    radiusX: 10.8,
    radiusZ: 9.2,
    height: 8.5,
    hallAngle: Math.PI * 0.6, // +108 deg (back-right)
    cost: { carrots: 120 },
    spawnLocalX: 0,
    spawnLocalZ: 4.8,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 8.2,
    lightColor: 0xfff0d4,
    lightHeight: 6.8,
    lightIntensity: 16,
    lightDistance: 48,
    lightDecay: 1.35,
    wallColor: 0xc9e2ec,
    floorColor: 0xd0ac7e,
    trimColor: 0x5c8fa8,
  },
  trophy_room: {
    id: 'trophy_room',
    name: 'Trophy Room',
    shortLabel: 'Trophy Room',
    tagline: 'Curved display pedestals, velvet banners & gold dome',
    centerX: 1960,
    centerZ: 0,
    radiusX: 10.5,
    radiusZ: 10.5,
    height: 9.2,
    hallAngle: -Math.PI * 0.8, // -144 deg (far back-left)
    cost: { carrots: 150 },
    spawnLocalX: 0,
    spawnLocalZ: 5.5,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 9.1,
    lightColor: 0xffe49e,
    lightHeight: 7.4,
    lightIntensity: 16,
    lightDistance: 50,
    lightDecay: 1.35,
    wallColor: 0xbddad5,
    floorColor: 0xaf7b40,
    trimColor: 0x2c6e6a,
  },
  treehouse_loft: {
    id: 'treehouse_loft',
    name: 'Rooftop Treehouse Loft',
    shortLabel: 'Treehouse Loft',
    tagline: 'Spiral trunk staircase climbing into a sunlit canopy deck',
    centerX: 2040,
    centerZ: 0,
    radiusX: 10.8,
    radiusZ: 10.8,
    height: 10.2,
    hallAngle: Math.PI * 0.8, // +144 deg (far back-right)
    cost: { carrots: 200, goldenCarrots: 3 },
    spawnLocalX: -2.2,
    spawnLocalZ: 5.8,
    spawnYaw: Math.PI,
    returnLocalX: 0,
    returnLocalZ: 9.3,
    lightColor: 0xfff0b8,
    lightHeight: 8.6,
    lightIntensity: 17,
    lightDistance: 56,
    lightDecay: 1.32,
    wallColor: 0xf4e0be,
    floorColor: 0xb9804a,
    trimColor: 0x5f8f47,
  },
};

export const BURROW_SUBROOM_IDS: BurrowRoomId[] = [
  'bedroom',
  'kitchen',
  'living_room',
  'sunroom',
  'library',
  'craft_studio',
  'trophy_room',
  'treehouse_loft',
];

export const BURROW_DIGGABLE_IDS: BurrowDiggableRoomId[] = [
  'sunroom',
  'library',
  'craft_studio',
  'trophy_room',
  'treehouse_loft',
];

export interface BurrowActivitySpot {
  id: string;
  roomId: BurrowRoomId;
  label: string;
  x: number;
  z: number;
  y?: number;
  kind:
    | 'customize'
    | 'nap'
    | 'tea'
    | 'bake_scone'
    | 'craft_studio'
    | 'roast_marshmallow'
    | 'music_box'
    | 'gramophone'
    | 'sunroom_orchids'
    | 'sunroom_butterflies'
    | 'library_globe'
    | 'trophy_bell'
    | 'loft_spyglass'
    | 'loft_chimes'
    | 'room_treasure';
  cooldownSec: number;
  treasureName?: string;
}

/** Local room offsets for starter burrow activities (shared with interiors.ts). */
export const BURROW_MIRROR_LOCAL = { x: -2.8, z: -1.6 };
export const BURROW_BED_LOCAL = { x: 2.6, z: -3.0 };
export const BURROW_TEA_LOCAL = { x: 2.2, z: -0.8 };

/** Exact world positions of all working interactive burrow activities & collectible keepsakes across every mansion room. */
export const BURROW_ACTIVITY_SPOTS: BurrowActivitySpot[] = [
  // Grand Hall
  {
    id: 'burrow_hearth_roast',
    roomId: 'grand_hall',
    label: 'Roast Golden Marshmallow (+Speed & Carrots)',
    x: BURROW_ROOMS.grand_hall.centerX - 2.9,
    z: BURROW_ROOMS.grand_hall.centerZ - 12.8,
    kind: 'roast_marshmallow',
    cooldownSec: 20,
  },
  // Bedroom
  {
    id: 'burrow_mirror',
    roomId: 'bedroom',
    label: 'Wardrobe Mirror (Customize)',
    x: BURROW_ROOMS.bedroom.centerX + BURROW_MIRROR_LOCAL.x,
    z: BURROW_ROOMS.bedroom.centerZ + BURROW_MIRROR_LOCAL.z,
    kind: 'customize',
    cooldownSec: 0,
  },
  {
    id: 'burrow_bed',
    roomId: 'bedroom',
    label: 'Take a Cozy Nap (+Speed)',
    x: BURROW_ROOMS.bedroom.centerX + BURROW_BED_LOCAL.x,
    z: BURROW_ROOMS.bedroom.centerZ + BURROW_BED_LOCAL.z,
    kind: 'nap',
    cooldownSec: 18,
  },
  {
    id: 'burrow_music_box',
    roomId: 'bedroom',
    label: 'Wind Bunny Music Box (+Carrots & XP)',
    x: BURROW_ROOMS.bedroom.centerX + 5.6,
    z: BURROW_ROOMS.bedroom.centerZ - 2.6,
    kind: 'music_box',
    cooldownSec: 18,
  },
  {
    id: 'burrow_treasure_bedroom',
    roomId: 'bedroom',
    label: 'Collect Dreamy Moonstone Gem',
    x: BURROW_ROOMS.bedroom.centerX - 6.6,
    z: BURROW_ROOMS.bedroom.centerZ - 3.4,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Dreamy Moonstone',
  },
  // Kitchen
  {
    id: 'burrow_tea',
    roomId: 'kitchen',
    label: 'Sip Warm Carrot Tea',
    x: BURROW_ROOMS.kitchen.centerX + BURROW_TEA_LOCAL.x,
    z: BURROW_ROOMS.kitchen.centerZ + BURROW_TEA_LOCAL.z,
    kind: 'tea',
    cooldownSec: 12,
  },
  {
    id: 'burrow_kitchen_oven',
    roomId: 'kitchen',
    label: 'Bake Honey-Carrot Pie (+3 Carrots)',
    x: BURROW_ROOMS.kitchen.centerX,
    z: BURROW_ROOMS.kitchen.centerZ - 3.6,
    kind: 'bake_scone',
    cooldownSec: 22,
  },
  {
    id: 'burrow_treasure_kitchen',
    roomId: 'kitchen',
    label: 'Collect Golden Honey Drop',
    x: BURROW_ROOMS.kitchen.centerX - 6.2,
    z: BURROW_ROOMS.kitchen.centerZ - 3.2,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Golden Honey Drop',
  },
  // Living Room
  {
    id: 'burrow_gramophone',
    roomId: 'living_room',
    label: 'Play Brass Vinyl Gramophone (+Carrots)',
    x: BURROW_ROOMS.living_room.centerX + 5.2,
    z: BURROW_ROOMS.living_room.centerZ - 3.2,
    kind: 'gramophone',
    cooldownSec: 16,
  },
  {
    id: 'burrow_treasure_living',
    roomId: 'living_room',
    label: 'Collect Fireside Ruby Acorn',
    x: BURROW_ROOMS.living_room.centerX - 6.8,
    z: BURROW_ROOMS.living_room.centerZ - 2.6,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Fireside Ruby Acorn',
  },
  // Sunroom Conservatory
  {
    id: 'burrow_sunroom_water',
    roomId: 'sunroom',
    label: 'Water Golden Dewdrop Orchids (+Clover & Carrots)',
    x: BURROW_ROOMS.sunroom.centerX,
    z: BURROW_ROOMS.sunroom.centerZ + 1.2,
    kind: 'sunroom_orchids',
    cooldownSec: 22,
  },
  {
    id: 'burrow_sunroom_butterflies',
    roomId: 'sunroom',
    label: 'Call Conservatory Butterflies (+Speed)',
    x: BURROW_ROOMS.sunroom.centerX + 5.4,
    z: BURROW_ROOMS.sunroom.centerZ - 1.2,
    kind: 'sunroom_butterflies',
    cooldownSec: 16,
  },
  {
    id: 'burrow_treasure_sunroom',
    roomId: 'sunroom',
    label: 'Collect Sunbeam Emerald Seed',
    x: BURROW_ROOMS.sunroom.centerX - 5.6,
    z: BURROW_ROOMS.sunroom.centerZ - 5.0,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Sunbeam Emerald Seed',
  },
  // Library
  {
    id: 'burrow_library_globe',
    roomId: 'library',
    label: 'Spin Brass Astrolabe Globe (+Lore & Carrots)',
    x: BURROW_ROOMS.library.centerX,
    z: BURROW_ROOMS.library.centerZ + 0.8,
    kind: 'library_globe',
    cooldownSec: 16,
  },
  {
    id: 'burrow_treasure_library',
    roomId: 'library',
    label: 'Collect Starlight Bookmark Crystal',
    x: BURROW_ROOMS.library.centerX + 6.4,
    z: BURROW_ROOMS.library.centerZ - 1.6,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Starlight Bookmark Crystal',
  },
  // Craft Studio
  {
    id: 'burrow_craft_bench',
    roomId: 'craft_studio',
    label: 'Craft Studio Workshop (Create & Win Decor!)',
    x: BURROW_ROOMS.craft_studio.centerX - 1.8,
    z: BURROW_ROOMS.craft_studio.centerZ - 1.6,
    kind: 'craft_studio',
    cooldownSec: 0,
  },
  {
    id: 'burrow_treasure_craft',
    roomId: 'craft_studio',
    label: 'Collect Prism Paint Crystal',
    x: BURROW_ROOMS.craft_studio.centerX + 6.6,
    z: BURROW_ROOMS.craft_studio.centerZ - 2.2,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Prism Paint Crystal',
  },
  // Trophy Room
  {
    id: 'burrow_trophy_bell',
    roomId: 'trophy_room',
    label: 'Ring Golden Victory Bell (+Trophy Bonus)',
    x: BURROW_ROOMS.trophy_room.centerX,
    z: BURROW_ROOMS.trophy_room.centerZ + 1.2,
    kind: 'trophy_bell',
    cooldownSec: 20,
  },
  {
    id: 'burrow_treasure_trophy',
    roomId: 'trophy_room',
    label: 'Collect Gilded Laurel Gem',
    x: BURROW_ROOMS.trophy_room.centerX - 6.6,
    z: BURROW_ROOMS.trophy_room.centerZ - 4.4,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Gilded Laurel Gem',
  },
  // Treehouse Loft (Upstairs Canopy Deck!)
  {
    id: 'burrow_loft_spyglass',
    roomId: 'treehouse_loft',
    label: 'Peek Through Treetop Spyglass (+Carrots & XP)',
    x: BURROW_ROOMS.treehouse_loft.centerX - 1.6,
    z: BURROW_ROOMS.treehouse_loft.centerZ - 7.0,
    y: 3.2,
    kind: 'loft_spyglass',
    cooldownSec: 18,
  },
  {
    id: 'burrow_loft_chimes',
    roomId: 'treehouse_loft',
    label: 'Chime Canopy Wind Bells (+Breeze Speed)',
    x: BURROW_ROOMS.treehouse_loft.centerX - 6.8,
    z: BURROW_ROOMS.treehouse_loft.centerZ - 1.6,
    y: 3.2,
    kind: 'loft_chimes',
    cooldownSec: 16,
  },
  {
    id: 'burrow_treasure_loft',
    roomId: 'treehouse_loft',
    label: 'Collect Sky-Canopy Golden Acorn',
    x: BURROW_ROOMS.treehouse_loft.centerX - 6.0,
    z: BURROW_ROOMS.treehouse_loft.centerZ + 3.4,
    y: 3.2,
    kind: 'room_treasure',
    cooldownSec: 45,
    treasureName: 'Sky-Canopy Golden Acorn',
  },
];

export interface BurrowArchwayPortal {
  roomId: BurrowRoomId;
  hallX: number;
  hallZ: number;
  hallYaw: number; // Inward-facing yaw when returning from room
  /** Return spot in Grand Hall just inside the archway. */
  returnSpawnX: number;
  returnSpawnZ: number;
  wallAngle: number;
}

export interface BurrowMansionPrompt {
  id: string;
  kind: 'enter_room' | 'return_hall' | 'dig_room';
  roomId: BurrowRoomId;
  label: string;
  actionShort: string;
  description: string;
  cost?: BurrowRoomCost;
}

export interface BurrowMansionSystem {
  group: THREE.Group;
  /** Returns true if world coordinates lie inside any room of the burrow mansion. */
  containsWorldPos: (x: number, z: number) => boolean;
  /** Determines which room contains world coordinates (defaults to 'grand_hall'). */
  getRoomIdAt: (x: number, z: number) => BurrowRoomId;
  /** Returns the currently active/visible room ID. */
  getActiveRoomId: () => BurrowRoomId;
  /** Lazily builds the given room (if not built yet) and hides all other rooms. */
  showRoom: (roomId: BurrowRoomId) => void;
  /** Hides all mansion rooms (called when outdoors or inside another cottage). */
  hideAll: () => void;
  /** Syncs dug rooms from SaveData, revealing archways or dirt mounds immediately. */
  syncDugRooms: (dugRooms: BurrowDiggableRoomId[]) => void;
  /** Starts the dig-out animation (flying dirt, crumbling mound, celebration). */
  triggerDigAnimation: (
    roomId: BurrowDiggableRoomId,
    onRevealComplete: () => void,
  ) => void;
  isDigging: () => boolean;
  /** Triggers the floating sparkle/steam visual for burrow_tea or burrow_bed. */
  triggerActivityVisual: (activityId: string) => void;
  /** Shows/hides the glowing quest ring in front of the Grand Hall hearth for burrow_feast. */
  update: (time: number, dt: number, completedQuests: string[]) => void;
  /** Resolves solid wall/furniture collision inside the given room. */
  resolveCollisions: (roomId: BurrowRoomId, pos: THREE.Vector3, radius: number) => void;
  /** Returns floor elevation (handles the walkable spiral staircase in treehouse_loft!). */
  getFloorHeight: (roomId: BurrowRoomId, x: number, z: number, actorY?: number) => number;
  /** Clamps camera position softly around the active room (respects FrontSide culling). */
  clampCamera: (roomId: BurrowRoomId, target: THREE.Vector3, desiredPos: THREE.Vector3) => void;
  /** Returns light settings for the single shared PointLight in interiors.ts. */
  getRoomLightConfig: (roomId: BurrowRoomId) => {
    x: number;
    y: number;
    z: number;
    color: number;
    intensity: number;
    distance: number;
    decay: number;
  };
  /** Finds archway portals or diggable dirt mounds near the player. */
  findNearbyPortalOrMound: (
    roomId: BurrowRoomId,
    x: number,
    z: number,
    dugRooms: BurrowDiggableRoomId[],
  ) => BurrowArchwayPortal | null;
  /** Returns the world position of the archway leading to a room (for quest/navigation). */
  getArchwayForRoom: (roomId: BurrowRoomId) => BurrowArchwayPortal | null;
  /** Returns exact room spawn coordinates when entering a sub-room. */
  getRoomSpawn: (roomId: BurrowRoomId) => { x: number; y: number; z: number; yaw: number };
  /** Raycast-friendly list of nearby archway/mound targets for click-to-interact. */
  getPortalInteractables: (
    roomId: BurrowRoomId,
    dugRooms: BurrowDiggableRoomId[],
  ) => Array<{
    roomId: BurrowRoomId;
    x: number;
    y: number;
    z: number;
    label: string;
    isDug: boolean;
    cost?: BurrowRoomCost;
  }>;
  /** Updates wall and floor color tints for a room using its existing shared material (zero new materials/lights). */
  setRoomSurface: (roomId: BurrowRoomId, wallHex?: string, floorHex?: string) => void;
  /** Toggles the default starter bed in Bedroom so custom placed beds never overlap it. */
  setDefaultBedVisible: (visible: boolean) => void;
  dispose: () => void;
}

// ============================================================================
// Geometry Merging & Curve Helpers
// ============================================================================
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();

function prepGeo(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const cnt = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  raw.dispose();
  return g;
}

function txGeo(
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
): THREE.BufferGeometry {
  const g = prepGeo(raw);
  _tmpEuler.set(rx, ry, rz);
  _tmpQuat.setFromEuler(_tmpEuler);
  _tmpPos.set(x, y, z);
  _tmpScale.set(sx, sy, sz);
  _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
  g.applyMatrix4(_tmpMat4);
  return g;
}

function flipGeoWinding(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const idx = geo.index;
  if (idx) {
    const arr = idx.array as Uint16Array | Uint32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    idx.needsUpdate = true;
  } else {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute | undefined;
    for (let i = 0; i < pos.count; i += 3) {
      for (let c = 0; c < 3; c++) {
        const tmp = pos.array[(i + 1) * 3 + c];
        (pos.array as Float32Array)[(i + 1) * 3 + c] = pos.array[(i + 2) * 3 + c];
        (pos.array as Float32Array)[(i + 2) * 3 + c] = tmp;
      }
      if (uv) {
        for (let c = 0; c < 2; c++) {
          const tmp = uv.array[(i + 1) * 2 + c];
          (uv.array as Float32Array)[(i + 1) * 2 + c] = uv.array[(i + 2) * 2 + c];
          (uv.array as Float32Array)[(i + 2) * 2 + c] = tmp;
        }
      }
    }
    pos.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
  }
  geo.computeVertexNormals();
  return geo;
}

class BucketMerger {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(mat: THREE.Material, geo: THREE.BufferGeometry) {
    let arr = this.buckets.get(mat);
    if (!arr) {
      arr = [];
      this.buckets.set(mat, arr);
    }
    arr.push(geo);
  }

  flush(
    target: THREE.Group,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    opts?: { castShadow?: boolean; receiveShadow?: boolean },
  ) {
    for (const [mat, list] of this.buckets.entries()) {
      if (list.length === 0) continue;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(trackGeo(merged), mat);
      mesh.castShadow = opts?.castShadow ?? false;
      mesh.receiveShadow = opts?.receiveShadow ?? false;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      target.add(mesh);
    }
    this.buckets.clear();
  }
}

/** Creates an inward-facing curved dome wall shell (FrontSide so outer camera glides through!). */
function createCurvedDomeShell(
  radiusX: number,
  radiusZ: number,
  height: number,
  radialSegs = 40,
  heightSegs = 14,
  skylightFrac = 0.24,
): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  // Profile from floor perimeter curving gently up & inward like a sculpted storybook burrow dome
  for (let i = 0; i <= heightSegs; i++) {
    const t = i / heightSegs;
    let r: number;
    let y: number;
    if (t <= 0.42) {
      // Gentle outward belly then smooth rise for cozy curved earthen walls
      const u = t / 0.42;
      r = 1.0 + Math.sin(u * Math.PI) * 0.04;
      y = u * height * 0.48;
    } else {
      const u = (t - 0.42) / 0.58;
      // Smooth cosine arch curving gracefully toward overhead skylight ring
      const curve = Math.max(0, Math.cos(u * Math.PI * 0.5));
      r = skylightFrac + (1.0 - skylightFrac) * Math.pow(curve, 0.72);
      y = height * (0.48 + 0.52 * Math.sin(u * Math.PI * 0.5));
    }
    pts.push(new THREE.Vector2(Math.max(0.05, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.scale(radiusX, 1, radiusZ);
  return flipGeoWinding(geo);
}

// ============================================================================
// Procedural Shared Textures (Cached CanvasTextures — crisp & warm!)
// ============================================================================
function createWoodPlankTexture(baseHex: string, plankHex: string, seamHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.fillStyle = r % 2 === 0 ? baseHex : plankHex;
    ctx.fillRect(0, y, 256, rowH);
    // Soft wood grain streaks
    ctx.fillStyle = 'rgba(255,244,220,0.09)';
    for (let g = 0; g < 6; g++) {
      ctx.fillRect(0, y + 3 + g * 4.5, 256, 1.5);
    }
    // Plank seam
    ctx.fillStyle = seamHex;
    ctx.fillRect(0, y, 256, 2);
    const joint = ((r * 83 + 40) % 200) + 28;
    ctx.fillRect(joint, y, 2, rowH);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createPlasterTexture(baseHex: string, warmHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, warmHex);
  grad.addColorStop(0.55, baseHex);
  grad.addColorStop(1, '#d9bf9c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle rounded stucco stipple for storybook warmth
  for (let i = 0; i < 420; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    const rad = 2 + (i % 5);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,238,0.12)' : 'rgba(130,90,52,0.05)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function createCheckeredTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const cells = 4;
  const s = 128 / cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#f4ebd6' : '#a6c49f';
      ctx.fillRect(x * s, y * s, s, s);
      ctx.strokeStyle = 'rgba(120,96,68,0.18)';
      ctx.strokeRect(x * s + 0.5, y * s + 0.5, s - 1, s - 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function createRugTexture(outer: string, mid: string, inner: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, 256, 256);
  const rings: Array<[number, string]> = [
    [122, outer],
    [106, '#f6e7cb'],
    [94, mid],
    [68, '#f4e0be'],
    [54, inner],
    [26, '#f9eed6'],
  ];
  for (const [r, c] of rings) {
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  }
  // Braided stitch ring
  ctx.strokeStyle = 'rgba(92,58,34,0.25)';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 128, 80, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunbeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, 'rgba(255,244,196,0.55)');
  grad.addColorStop(0.55, 'rgba(255,236,170,0.22)');
  grad.addColorStop(1, 'rgba(255,232,160,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createArchSignTexture(title: string, subtitle: string, aspect: number, borderHex: string): THREE.CanvasTexture {
  return createSign({ name: title, subtitle, aspect, border: borderHex, cutout: true });
}

function createBrickHearthTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Warm cream mortar base
  ctx.fillStyle = '#d6c5ad';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 4;
  const rh = 256 / rows;
  const cw = 256 / cols;
  const palette = ['#b6533c', '#a84733', '#c46046', '#9a402e', '#bd5940'];
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : cw * 0.5;
    for (let c = -1; c <= cols; c++) {
      const x = c * cw + offset;
      const y = r * rh;
      ctx.fillStyle = palette[(r * 7 + c * 3 + 16) % palette.length];
      ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
      // Subtle top highlight & bottom shade for masonry depth
      ctx.fillStyle = 'rgba(255,226,195,0.18)';
      ctx.fillRect(x + 3, y + 3, cw - 6, 4);
      ctx.fillStyle = 'rgba(54,20,12,0.18)';
      ctx.fillRect(x + 3, y + rh - 7, cw - 6, 4);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createMantelClockFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff7e4';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b4222';
  ctx.lineWidth = 6;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = '#3b2414';
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
    ctx.lineTo(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53);
    ctx.stroke();
  }
  // Cozy 10:10 clock hands
  ctx.strokeStyle = '#24170f';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(42, 46);
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(88, 42);
  ctx.stroke();
  ctx.fillStyle = '#d9a038';
  ctx.beginPath();
  ctx.arc(64, 64, 5, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExitDoorCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  // Rich honey-oak wooden door body with vertical plank seams
  const woodGrad = ctx.createLinearGradient(0, 0, 512, 0);
  woodGrad.addColorStop(0, '#9c5f2c');
  woodGrad.addColorStop(0.5, '#b67338');
  woodGrad.addColorStop(1, '#945727');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, 0, 512, 640);

  for (let i = 1; i < 6; i++) {
    ctx.fillStyle = 'rgba(70, 36, 14, 0.32)';
    ctx.fillRect((512 / 6) * i - 2, 0, 4, 640);
  }

  // Outer carved oak border frame
  ctx.strokeStyle = '#6c3d18';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, 490, 618);

  // Upper 6-pane SUNLIT SKY & MEADOW WINDOW (bright unmistakable daylight outside!)
  const wx = 58;
  const wy = 56;
  const ww = 396;
  const wh = 248;

  // Cream painted window casing
  ctx.fillStyle = '#fff5e0';
  ctx.fillRect(wx - 14, wy - 14, ww + 28, wh + 28);

  // Bright blue sky gradient inside glass panes
  const skyGrad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
  skyGrad.addColorStop(0, '#5ec7ff');
  skyGrad.addColorStop(0.55, '#a8e6ff');
  skyGrad.addColorStop(0.8, '#e8fbff');
  skyGrad.addColorStop(1, '#c9f3a8');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(wx, wy, ww, wh);

  // Warm golden sun in top-right window pane
  const sunGrad = ctx.createRadialGradient(wx + 318, wy + 56, 8, wx + 318, wy + 56, 78);
  sunGrad.addColorStop(0, '#fff9c4');
  sunGrad.addColorStop(0.4, '#ffe169');
  sunGrad.addColorStop(1, 'rgba(255, 225, 105, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(wx, wy, ww, wh);

  // Fluffy white clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  const drawCloud = (cx: number, cy: number, s: number) => {
    ctx.beginPath();
    ctx.arc(cx, cy, 24 * s, 0, Math.PI * 2);
    ctx.arc(cx + 22 * s, cy - 8 * s, 26 * s, 0, Math.PI * 2);
    ctx.arc(cx + 46 * s, cy, 20 * s, 0, Math.PI * 2);
    ctx.fill();
  };
  drawCloud(wx + 66, wy + 72, 1.0);
  drawCloud(wx + 205, wy + 92, 0.72);

  // Rolling sunlit green Cloverfield hills at the bottom of the window
  ctx.fillStyle = '#73c75a';
  ctx.beginPath();
  ctx.moveTo(wx, wy + wh);
  ctx.quadraticCurveTo(wx + ww * 0.28, wy + wh - 66, wx + ww * 0.62, wy + wh - 34);
  ctx.quadraticCurveTo(wx + ww * 0.85, wy + wh - 56, wx + ww, wy + wh - 24);
  ctx.lineTo(wx + ww, wy + wh);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#5ab346';
  ctx.beginPath();
  ctx.moveTo(wx, wy + wh);
  ctx.quadraticCurveTo(wx + ww * 0.45, wy + wh - 38, wx + ww, wy + wh - 10);
  ctx.lineTo(wx + ww, wy + wh);
  ctx.closePath();
  ctx.fill();

  // Diagonal sunlit glass reflections
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.beginPath();
  ctx.moveTo(wx + 22, wy);
  ctx.lineTo(wx + 74, wy);
  ctx.lineTo(wx + 12, wy + wh);
  ctx.lineTo(wx, wy + wh);
  ctx.closePath();
  ctx.fill();

  // Crisp cream 6-pane mullions (3 columns x 2 rows)
  ctx.fillStyle = '#fff4de';
  ctx.fillRect(wx + ww / 3 - 7, wy, 14, wh);
  ctx.fillRect(wx + (ww * 2) / 3 - 7, wy, 14, wh);
  ctx.fillRect(wx, wy + wh / 2 - 7, ww, 14);
  ctx.strokeStyle = '#784822';
  ctx.lineWidth = 4;
  ctx.strokeRect(wx - 14, wy - 14, ww + 28, wh + 28);

  // Lower recessed cottage door panels (2 crisp beveled panels)
  const drawPanel = (px: number, py: number, pw: number, ph: number) => {
    ctx.fillStyle = '#8b4e21';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#5e3212';
    ctx.lineWidth = 8;
    ctx.strokeRect(px, py, pw, ph);
    ctx.strokeStyle = '#ca8648';
    ctx.lineWidth = 4;
    ctx.strokeRect(px + 10, py + 10, pw - 20, ph - 20);
  };
  drawPanel(54, 360, 182, 224);
  drawPanel(276, 360, 182, 224);

  // Dark wrought-iron strap hinges on the left edge
  ctx.fillStyle = '#2d2826';
  for (const hy of [140, 470]) {
    ctx.fillRect(14, hy, 96, 22);
    ctx.beginPath();
    ctx.arc(110, hy + 11, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6c6560';
    ctx.beginPath();
    ctx.arc(46, hy + 11, 4, 0, Math.PI * 2);
    ctx.arc(82, hy + 11, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2d2826';
  }

  // Gleaming brass doorknob escutcheon plate on the right side
  ctx.fillStyle = '#e5b242';
  ctx.beginPath();
  ctx.roundRect(416, 336, 42, 92, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a5d14';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#3b2412';
  ctx.beginPath();
  ctx.arc(437, 404, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(434, 404, 6, 13);

  // Cozy clover wreath centered on the middle cross rail
  const rx = 256;
  const ry = 342;
  ctx.strokeStyle = '#357a3c';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(rx, ry, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.fillStyle = i % 2 === 0 ? '#4ca850' : '#65c460';
    ctx.beginPath();
    ctx.arc(rx + Math.cos(a) * 42, ry + Math.sin(a) * 42, 11, 0, Math.PI * 2);
    ctx.fill();
  }
  // Red berry ribbon bow at bottom of wreath
  ctx.fillStyle = '#e2465e';
  ctx.beginPath();
  ctx.arc(rx - 14, ry + 40, 12, 0, Math.PI * 2);
  ctx.arc(rx + 14, ry + 40, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff6b80';
  ctx.beginPath();
  ctx.arc(rx, ry + 39, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExitSignTexture(): THREE.CanvasTexture {
  return createSign({
    name: 'Exit Outside',
    subtitle: 'To Cloverfield Meadow',
    aspect: 3.45 / 1.08,
    look: 'color',
    face: '#24763c',
    cutout: true,
    suns: true,
  });
}

function createExitDoormatTexture(): THREE.CanvasTexture {
  return createSign({
    name: 'Exit Outside',
    subtitle: 'Step Here to Leave',
    aspect: 3.7 / 1.95,
    look: 'mat',
    border: '#2c7e42',
    suns: true,
  });
}

function formatCostShort(cost?: BurrowRoomCost): string {
  if (!cost) return 'Open';
  const parts = [`${cost.carrots} Carrots`];
  if (cost.goldenCarrots && cost.goldenCarrots > 0) {
    parts.push(`${cost.goldenCarrots} Gold`);
  }
  return parts.join(' + ');
}

interface CircleCol {
  x: number;
  z: number;
  r: number;
}

// Spiral staircase & canopy loft constants for treehouse_loft (unified navAng = atan2(lx, lz) in [0, 2*PI))
const LOFT_FLOOR_Y = 3.2;
const LOFT_STAIR_INNER_R = 2.0;
const LOFT_STAIR_OUTER_R = 4.55;
// Stair begins front-right (+0.42 rad) at y=0 and sweeps counterclockwise to back-east (+2.68 rad) at y=3.2
const LOFT_STAIR_START_ANGLE = 0.42;
const LOFT_STAIR_END_ANGLE = 2.68;
const LOFT_STAIR_SPAN = LOFT_STAIR_END_ANGLE - LOFT_STAIR_START_ANGLE;
// Upper canopy balcony deck wraps seamlessly from the top landing (+2.42 rad) across North & West to South-West (+5.52 rad)
const LOFT_DECK_START_ANGLE = 2.42;
const LOFT_DECK_END_ANGLE = 5.52;

// ============================================================================
// Factory: createBurrowMansionSystem
// ============================================================================
export function createBurrowMansionSystem(
  materials: ProceduralMaterialSet,
): BurrowMansionSystem {
  const group = new THREE.Group();
  group.name = 'burrow_mansion_system';

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  // --- Shared procedural textures & rich PBR storybook materials for true 3D depth ---
  const woodTex = trackTex(createWoodPlankTexture('#c98f59', '#be824c', '#8f5b34'));
  const plasterTex = trackTex(createPlasterTexture('#f6e4c6', '#fff2dc'));
  const kitchenTileTex = trackTex(createCheckeredTileTexture());
  const rugHallTex = trackTex(createRugTexture('#c46849', '#6e9c68', '#e3b25a'));
  const rugCozyTex = trackTex(createRugTexture('#e08a72', '#f2cf7e', '#88b392'));
  const sunbeamTex = trackTex(createSunbeamTexture());

  const matWoodDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7a4b2a, roughness: 0.72, metalness: 0.05, emissive: 0x26150a, emissiveIntensity: 0.14 }),
  );
  const matWoodWarm = trackMat(
    new THREE.MeshStandardMaterial({ map: woodTex, color: 0xd9a876, roughness: 0.64, metalness: 0.06, emissive: 0x352212, emissiveIntensity: 0.14 }),
  );
  const matWoodBark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6b4327, roughness: 0.84, metalness: 0.03, emissive: 0x24140a, emissiveIntensity: 0.14 }),
  );
  const matWoodLight = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xe6c397, roughness: 0.62, metalness: 0.05, emissive: 0x362614, emissiveIntensity: 0.14 }),
  );
  const matStone = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc8bba8, roughness: 0.82, metalness: 0.04, emissive: 0x322b22, emissiveIntensity: 0.16 }),
  );
  const matBrick = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc77456, roughness: 0.8, metalness: 0.04, emissive: 0x361a0f, emissiveIntensity: 0.16 }),
  );
  const matDirt = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8b623f, roughness: 0.9, metalness: 0.02, emissive: 0x26170b, emissiveIntensity: 0.14 }),
  );
  const matGrass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6fb35b, roughness: 0.78, metalness: 0.03, emissive: 0x1e3818, emissiveIntensity: 0.2 }),
  );
  const matLeafDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4b934d, roughness: 0.74, metalness: 0.04, emissive: 0x183218, emissiveIntensity: 0.18 }),
  );
  const matCream = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.58, metalness: 0.04, emissive: 0x453824, emissiveIntensity: 0.2 }),
  );
  const matGold = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf4c24d, roughness: 0.22, metalness: 0.72, emissive: 0x6b480e, emissiveIntensity: 0.28 }),
  );
  const matCopper = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xd9804e, roughness: 0.28, metalness: 0.62, emissive: 0x45200e, emissiveIntensity: 0.22 }),
  );
  const matSkyDome = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xc6eeff }),
  );
  const matCanopyGlow = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xdcf7b5 }),
  );
  const matGlass = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xdff8ff, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.34, depthWrite: false }),
  );
  const matLanternGlow = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe49e }),
  );
  const matMushroomCap = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffa76c, roughness: 0.45, emissive: 0xff8038, emissiveIntensity: 0.52 }),
  );
  const matMushroomMint = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8ef2d2, roughness: 0.45, emissive: 0x3ed6a4, emissiveIntensity: 0.5 }),
  );
  const brickHearthTex = trackTex(createBrickHearthTexture());
  const clockFaceTex = trackTex(createMantelClockFaceTexture());
  const exitDoorTex = trackTex(createExitDoorCanvasTexture());
  const exitSignTex = trackTex(createExitSignTexture());
  const exitMatTex = trackTex(createExitDoormatTexture());

  const matBrickHearth = trackMat(
    new THREE.MeshStandardMaterial({ map: brickHearthTex, color: 0xffe4d6, roughness: 0.82, metalness: 0.03, emissive: 0x35170e, emissiveIntensity: 0.18 }),
  );
  const matStoneDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x8f8578, roughness: 0.84, metalness: 0.04, emissive: 0x221e1a, emissiveIntensity: 0.14 }),
  );
  const matFireboxDark = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x221714, roughness: 0.92, emissive: 0x331208, emissiveIntensity: 0.35 }),
  );
  const matIron = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2c2f36, roughness: 0.42, metalness: 0.72, emissive: 0x0e0f12, emissiveIntensity: 0.12 }),
  );
  const matEmberBed = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff4c1a }),
  );
  const matFireDeep = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff5a1f }),
  );
  const matFireGlow = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xff9a36 }),
  );
  const matFireCore = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffec88 }),
  );
  const matClockFace = trackMat(
    new THREE.MeshBasicMaterial({ map: clockFaceTex }),
  );
  const matExitDoorFace = trackMat(
    new THREE.MeshStandardMaterial({ map: exitDoorTex, roughness: 0.55, metalness: 0.04, emissive: 0x2a1d10, emissiveIntensity: 0.18 }),
  );
  const matExitSignFace = trackMat(
    new THREE.MeshBasicMaterial({ map: exitSignTex, transparent: true, alphaTest: 0.05 }),
  );
  const matExitDoormat = trackMat(
    new THREE.MeshStandardMaterial({ map: exitMatTex, roughness: 0.88, emissive: 0x1c301a, emissiveIntensity: 0.18 }),
  );
  const matMeadowTrim = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f8546, roughness: 0.55, metalness: 0.06, emissive: 0x0e3017, emissiveIntensity: 0.22 }),
  );
  const matSunbeam = trackMat(
    new THREE.MeshBasicMaterial({
      map: sunbeamTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      opacity: 0.16,
    }),
  );
  const matSunPool = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff0be,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.065,
    }),
  );
  const matFabricCoral = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xe3846b, emissive: 0x452018, emissiveIntensity: 0.18 }),
  );
  const matFabricSage = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x79a87c, emissive: 0x203322, emissiveIntensity: 0.18 }),
  );
  const matFabricSky = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x76b1d4, emissive: 0x1c3547, emissiveIntensity: 0.18 }),
  );
  const matFabricPlum = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x9b6891, emissive: 0x2e1a2b, emissiveIntensity: 0.18 }),
  );
  const matFabricButter = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xf4cf6b, emissive: 0x4d3a14, emissiveIntensity: 0.2 }),
  );
  const matRugHall = trackMat(
    new THREE.MeshLambertMaterial({ map: rugHallTex, emissive: 0x3b281a, emissiveIntensity: 0.18 }),
  );
  const matRugCozy = trackMat(
    new THREE.MeshLambertMaterial({ map: rugCozyTex, emissive: 0x3b2a1d, emissiveIntensity: 0.18 }),
  );
  const matTileFloor = trackMat(
    new THREE.MeshLambertMaterial({ map: kitchenTileTex, emissive: 0x363628, emissiveIntensity: 0.2 }),
  );
  const matMetal = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x7e8d96, emissive: 0x23292e, emissiveIntensity: 0.2 }),
  );
  const matMirrorGlass = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xc2ecff }),
  );

  // Per-room shared wall & floor materials (warm bright plaster tinted per room!)
  const wallMats = new Map<BurrowRoomId, THREE.MeshLambertMaterial>();
  const floorMats = new Map<BurrowRoomId, THREE.MeshLambertMaterial>();
  const trimMats = new Map<BurrowRoomId, THREE.MeshLambertMaterial>();
  for (const def of Object.values(BURROW_ROOMS)) {
    const wc = new THREE.Color(def.wallColor);
    wallMats.set(
      def.id,
      trackMat(
        new THREE.MeshLambertMaterial({
          map: plasterTex,
          color: wc,
          emissive: wc.clone().multiplyScalar(0.18),
          emissiveIntensity: 0.32,
          side: THREE.FrontSide,
        }),
      ),
    );
    const fc = new THREE.Color(def.floorColor);
    floorMats.set(
      def.id,
      trackMat(
        def.id === 'kitchen'
          ? new THREE.MeshLambertMaterial({
              map: kitchenTileTex,
              color: 0xffffff,
              emissive: 0x262218,
              emissiveIntensity: 0.16,
            })
          : new THREE.MeshLambertMaterial({
              map: woodTex,
              color: fc,
              emissive: fc.clone().multiplyScalar(0.12),
              emissiveIntensity: 0.2,
            }),
      ),
    );
    trimMats.set(
      def.id,
      trackMat(
        new THREE.MeshLambertMaterial({
          color: def.trimColor,
          emissive: new THREE.Color(def.trimColor).multiplyScalar(0.14),
          emissiveIntensity: 0.25,
        }),
      ),
    );
  }

  // Note: reuse materials.contactShadow reference safely so zero unused parameter lint error
  void materials;

  // --- Room Groups, Colliders & Lazy Build State ---
  const roomGroups = new Map<BurrowRoomId, THREE.Group>();
  const roomBuilt = new Set<BurrowRoomId>();
  const roomColliders = new Map<BurrowRoomId, CircleCol[]>();

  // Archway portal metadata inside the Grand Hall
  const archways: BurrowArchwayPortal[] = [];
  const archwayOpenVisuals = new Map<BurrowRoomId, THREE.Group>();
  const archwayMoundVisuals = new Map<BurrowDiggableRoomId, THREE.Group>();
  const moundShakeTargets = new Map<BurrowDiggableRoomId, THREE.Group>();

  // Animated elements while inside a room
  let chandelierGroup: THREE.Group | null = null;
  const animatedFlames: Array<{
    roomId: BurrowRoomId;
    mesh: THREE.Mesh;
    baseY: number;
    baseSx: number;
    baseSy: number;
    baseSz: number;
    phase: number;
    speed: number;
  }> = [];
  const animatedSparks: Array<{
    roomId: BurrowRoomId;
    mesh: THREE.Mesh;
    originX: number;
    originY: number;
    originZ: number;
    phase: number;
    riseH: number;
  }> = [];
  let feastRingMesh: THREE.Mesh | null = null;
  let feastSpreadGroup: THREE.Group | null = null;
  const activityVisuals = new Map<
    string,
    { group: THREE.Group; timer: number; baseY: number; persistent: boolean; floatAnim: boolean }
  >();
  const animatedRoomProps: Array<{
    roomId: BurrowRoomId;
    obj: THREE.Object3D;
    kind: 'butterfly' | 'spin' | 'bob_gem' | 'sway';
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
    radius?: number;
  }> = [];
  let defaultBedGroup: THREE.Group | null = null;
  let defaultBedDesiredVisible = true;
  let sunbeams: THREE.Mesh[] = [];

  // Digging particle burst pool (pre-allocated, 0 lights, super cheap!)
  const DIG_PARTICLE_COUNT = 28;
  const digParticleGroup = new THREE.Group();
  digParticleGroup.visible = false;
  const digParticleMeshes: Array<{
    mesh: THREE.Mesh;
    vx: number;
    vy: number;
    vz: number;
    rotV: number;
    isGold: boolean;
  }> = [];
  const sharedParticleDirtGeo = trackGeo(new THREE.SphereGeometry(0.18, 6, 5));
  const sharedParticleGoldGeo = trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  for (let i = 0; i < DIG_PARTICLE_COUNT; i++) {
    const isGold = i >= 18;
    const m = new THREE.Mesh(isGold ? sharedParticleGoldGeo : sharedParticleDirtGeo, isGold ? matGold : matDirt);
    m.visible = false;
    digParticleGroup.add(m);
    digParticleMeshes.push({ mesh: m, vx: 0, vy: 0, vz: 0, rotV: 0, isGold });
  }
  group.add(digParticleGroup);

  let activeDig: {
    roomId: BurrowDiggableRoomId;
    timer: number;
    duration: number;
    originX: number;
    originZ: number;
    revealed: boolean;
    onRevealComplete: () => void;
  } | null = null;

  let activeRoomId: BurrowRoomId = 'grand_hall';
  let currentDugSet = new Set<BurrowDiggableRoomId>();

  // Precompute Grand Hall archway positions
  for (const rId of BURROW_SUBROOM_IDS) {
    const def = BURROW_ROOMS[rId];
    const angle = def.hallAngle!;
    const hallX = BURROW_HALL_CENTER.x + Math.sin(angle) * (BURROW_HALL_RADIUS - 0.6);
    const hallZ = BURROW_HALL_CENTER.z + Math.cos(angle) * (BURROW_HALL_RADIUS - 0.6);
    // Step back slightly toward center so returning puts bunny cleanly beside the arch!
    const returnSpawnX = BURROW_HALL_CENTER.x + Math.sin(angle) * (BURROW_HALL_RADIUS - 3.6);
    const returnSpawnZ = BURROW_HALL_CENTER.z + Math.cos(angle) * (BURROW_HALL_RADIUS - 3.6);
    archways.push({
      roomId: rId,
      hallX,
      hallZ,
      hallYaw: angle + Math.PI, // Facing inward toward hall center
      returnSpawnX,
      returnSpawnZ,
      wallAngle: angle,
    });
  }

  // --- Shared Decorative Builders ---
  const addGlowingMushroomCluster = (
    bm: BucketMerger,
    x: number,
    z: number,
    scale = 1,
    mint = false,
  ) => {
    const capMat = mint ? matMushroomMint : matMushroomCap;
    const spots: Array<[number, number, number, number]> = [
      [0, 0, 0.34, 0.44],
      [0.32, 0.16, 0.22, 0.28],
      [-0.24, 0.22, 0.18, 0.22],
    ];
    for (const [ox, oz, cr, sh] of spots) {
      const px = x + ox * scale;
      const pz = z + oz * scale;
      bm.add(matCream, txGeo(new THREE.CylinderGeometry(cr * 0.28 * scale, cr * 0.42 * scale, sh * scale, 7), px, sh * 0.5 * scale, pz));
      bm.add(capMat, txGeo(new THREE.SphereGeometry(cr * scale, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62), px, sh * 0.88 * scale, pz, 0, 0, 0, 1, 0.72, 1));
    }
  };

  const addRoundSkylight = (
    roomGroup: THREE.Group,
    bm: BucketMerger,
    x: number,
    z: number,
    ceilingY: number,
    radius: number,
    beamDrop: number,
    trimMat: THREE.Material,
  ) => {
    // Cozy wood-rimmed skylight opening & bright sky disc
    bm.add(trimMat, txGeo(new THREE.TorusGeometry(radius, 0.28, 8, 22), x, ceilingY - 0.15, z, Math.PI * 0.5));
    const skyDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(radius * 0.96, 20)), matSkyDome);
    skyDisc.rotation.x = Math.PI * 0.5;
    skyDisc.position.set(x, ceilingY - 0.08, z);
    roomGroup.add(skyDisc);

    // Soft translucent sunbeam cone slanting gently down
    const beam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(radius * 0.86, radius * 1.65, beamDrop, 16, 1, true)),
      matSunbeam,
    );
    beam.position.set(x + 0.55, ceilingY - beamDrop * 0.5, z + 0.45);
    beam.rotation.z = -0.09;
    beam.rotation.x = 0.07;
    roomGroup.add(beam);
    sunbeams.push(beam);

    // Bright sunlit glow pool on the floor
    const pool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(radius * 1.55, 20)), matSunPool);
    pool.rotation.x = -Math.PI * 0.5;
    pool.position.set(x + 1.1, 0.035, z + 0.9);
    roomGroup.add(pool);
  };

  const addTwistingRoot = (
    bm: BucketMerger,
    pts: Array<[number, number, number]>,
    radius: number,
    segs = 12,
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts.map(([px, py, pz]) => new THREE.Vector3(px, py, pz)));
    const geo = new THREE.TubeGeometry(curve, segs, radius, 6, false);
    bm.add(matWoodBark, prepGeo(geo));
  };

  const addLanternPendant = (
    bm: BucketMerger,
    x: number,
    y: number,
    z: number,
    cordLen = 1.2,
    size = 0.34,
  ) => {
    bm.add(matWoodDark, txGeo(new THREE.CylinderGeometry(0.03, 0.03, cordLen, 5), x, y + cordLen * 0.5, z));
    bm.add(matGold, txGeo(new THREE.CylinderGeometry(size * 0.55, size * 0.72, size * 0.32, 8), x, y + size * 0.78, z));
    bm.add(matLanternGlow, txGeo(new THREE.SphereGeometry(size, 10, 8), x, y, z, 0, 0, 0, 1, 1.18, 1));
    bm.add(matGold, txGeo(new THREE.CylinderGeometry(size * 0.45, size * 0.3, size * 0.22, 8), x, y - size * 1.05, z));
  };

  const addWallSign = (
    parent: THREE.Group,
    title: string,
    subtitle: string,
    x: number,
    y: number,
    z: number,
    rotY: number,
    width = 2.6,
    height = 0.86,
    borderHex = '#8f5b34',
  ) => {
    const tex = trackTex(createArchSignTexture(title, subtitle, width / height, borderHex));
    const sMat = trackMat(new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.05 }));
    const board = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(width, height)), sMat);
    board.position.set(x, y, z);
    board.rotation.y = rotY;
    parent.add(board);
    return board;
  };

  const addReturnArchway = (
    roomGroup: THREE.Group,
    bm: BucketMerger,
    def: BurrowRoomDef,
    cols: CircleCol[],
  ) => {
    const az = def.returnLocalZ + 0.35;
    const archMat = trimMats.get(def.id)!;
    // Inward-facing (FrontSide) rounded archway so camera behind +Z wall culls it 100% cleanly!
    const topRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(1.55, 2.05, 22, 1, 0, Math.PI)), archMat);
    topRing.position.set(0, 2.35, az);
    topRing.rotation.y = Math.PI;
    roomGroup.add(topRing);
    const jambL = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 2.38)), archMat);
    jambL.position.set(-1.8, 1.19, az);
    jambL.rotation.y = Math.PI;
    const jambR = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.5, 2.38)), archMat);
    jambR.position.set(1.8, 1.19, az);
    jambR.rotation.y = Math.PI;
    roomGroup.add(jambL, jambR);
    // Warm sunlit doorway glow backplate (facing inward -Z!)
    const back = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1.6, 18, 0, Math.PI)),
      matLanternGlow,
    );
    back.position.set(0, 2.32, az + 0.08);
    back.rotation.y = Math.PI;
    roomGroup.add(back);
    const rect = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 2.35)), matLanternGlow);
    rect.position.set(0, 1.18, az + 0.08);
    rect.rotation.y = Math.PI;
    roomGroup.add(rect);
    // Cozy round doormat pointing back to the Grand Hall
    bm.add(matRugCozy, txGeo(new THREE.CylinderGeometry(1.25, 1.28, 0.04, 18), 0, 0.025, def.returnLocalZ - 0.55));
    // Overhead wooden sign (inward-facing so exterior camera culls it cleanly!)
    addWallSign(roomGroup, '← Grand Hall', '', 0, 4.54, az - 0.04, Math.PI, 2.72, 0.8, '#8f5b34');
    // Flanking pillar colliders only (keep doorway wide open!)
    cols.push({ x: def.centerX - 1.9, z: def.centerZ + az, r: 0.45 });
    cols.push({ x: def.centerX + 1.9, z: def.centerZ + az, r: 0.45 });
  };

  // ==========================================================================
  // BUILD ROOM 1: GRAND HALL (round, 36 wide x 12 high)
  // ==========================================================================
  const buildGrandHall = () => {
    const def = BURROW_ROOMS.grand_hall;
    const rg = new THREE.Group();
    rg.name = 'burrow_room_grand_hall';
    rg.position.set(def.centerX, 0, def.centerZ);
    const bm = new BucketMerger();
    const cols: CircleCol[] = [];

    // Curved earthen dome shell (inward-facing FrontSide!)
    const dome = new THREE.Mesh(
      trackGeo(createCurvedDomeShell(def.radiusX + 0.25, def.radiusZ + 0.25, def.height, 44, 16, 0.22)),
      wallMats.get('grand_hall')!,
    );
    rg.add(dome);

    // Polished warm wood floor + giant braided circular centerpiece rug
    const floor = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(def.radiusX + 0.6, 44)),
      floorMats.get('grand_hall')!,
    );
    floor.rotation.x = -Math.PI * 0.5;
    rg.add(floor);

    const rug = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(6.8, 36)),
      matRugHall,
    );
    rug.rotation.x = -Math.PI * 0.5;
    rug.position.y = 0.025;
    rg.add(rug);

    // Carved wooden baseboard ring
    bm.add(matWoodDark, txGeo(new THREE.TorusGeometry(def.radiusX - 0.12, 0.38, 8, 44), 0, 0.24, 0, Math.PI * 0.5));

    // Big central overhead skylight + 4 accent skylight rings with soft sunbeams
    addRoundSkylight(rg, bm, 0, 0, def.height - 0.15, 3.8, 10.5, matWoodBark);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      addRoundSkylight(
        rg,
        bm,
        Math.cos(a) * 9.8,
        Math.sin(a) * 9.8,
        def.height * 0.78,
        1.75,
        8.6,
        matWoodBark,
      );
    }

    // Giant curving structural tree roots arching up the dome walls between bays
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + Math.PI * 0.1;
      const sx = Math.sin(a);
      const cz = Math.cos(a);
      addTwistingRoot(
        bm,
        [
          [sx * (def.radiusX - 0.4), -0.2, cz * (def.radiusZ - 0.4)],
          [sx * (def.radiusX - 0.8), 3.6, cz * (def.radiusZ - 0.8)],
          [sx * 12.2, 8.2, cz * 12.2],
          [sx * 4.5, def.height - 0.8, cz * 4.5],
        ],
        0.52,
        14,
      );
      // Glowing mushroom clusters hugging the base of every tree root!
      addGlowingMushroomCluster(
        bm,
        sx * (def.radiusX - 1.75),
        cz * (def.radiusZ - 1.75),
        1.05,
        i % 2 === 1,
      );
      // Warm hanging wall lantern right on the root arch
      addLanternPendant(bm, sx * (def.radiusX - 2.3), 4.6, cz * (def.radiusZ - 2.3), 1.5, 0.34);
    }

    // --- Giant Twisting Tree-Root Chandelier (animated gently!) ---
    const chandelier = new THREE.Group();
    chandelier.position.set(0, 7.6, 0);
    const chBm = new BucketMerger();
    // Main interwoven root hoop + upper crown ring
    chBm.add(matWoodBark, txGeo(new THREE.TorusGeometry(3.4, 0.28, 8, 28), 0, 0, 0, Math.PI * 0.5));
    chBm.add(matWoodBark, txGeo(new THREE.TorusGeometry(1.9, 0.2, 7, 22), 0, 1.35, 0, Math.PI * 0.5));
    // Vertical root stem up toward skylight rim
    chBm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.42, 0.28, 3.8, 10), 0, 2.8, 0));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const lx = Math.cos(a) * 3.4;
      const lz = Math.sin(a) * 3.4;
      addTwistingRoot(
        chBm,
        [
          [Math.cos(a) * 0.4, 3.2, Math.sin(a) * 0.4],
          [Math.cos(a + 0.25) * 1.8, 1.6, Math.sin(a + 0.25) * 1.8],
          [lx, 0.05, lz],
        ],
        0.16,
        9,
      );
      // Glowing acorn lantern globe hanging around the chandelier rim
      addLanternPendant(chBm, lx, -0.78, lz, 0.65, 0.36);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      addLanternPendant(chBm, Math.cos(a) * 1.9, 0.72, Math.sin(a) * 1.9, 0.55, 0.28);
    }
    chBm.flush(chandelier, trackGeo);
    rg.add(chandelier);
    chandelierGroup = chandelier;

    // --- Main Outdoor Exit Door (0 deg / +Z south) — Deep Sculpted 3D Architectural Cottage Doorway! ---
    {
      const ez = def.radiusZ - 0.55;
      const doorW = 3.7;
      const doorH = 4.4;

      // 1. Thick 3D fluted cream pilasters with stepped plinth bases, capitals & carved wooden corbel brackets
      for (const side of [-1, 1]) {
        const px = side * (doorW * 0.5 + 0.3);
        bm.add(matStone, txGeo(new THREE.BoxGeometry(0.72, 0.38, 0.56), px, 0.19, ez - 0.18));
        bm.add(matCream, txGeo(new THREE.BoxGeometry(0.54, doorH + 0.16, 0.42), px, (doorH + 0.16) * 0.5 + 0.18, ez - 0.16));
        // Carved vertical fluting ribs on front face of each pilaster
        for (const rib of [-0.14, 0, 0.14]) {
          bm.add(matWoodLight, txGeo(new THREE.BoxGeometry(0.06, doorH - 0.45, 0.08), px + rib, doorH * 0.5 + 0.12, ez - 0.38));
        }
        // Stepped capital & scrolled oak corbel bracket supporting the pediment
        bm.add(matCream, txGeo(new THREE.BoxGeometry(0.72, 0.28, 0.56), px, doorH + 0.28, ez - 0.22));
        bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(0.28, 0.58, 0.48), px, doorH - 0.05, ez - 0.36));
        bm.add(matGold, txGeo(new THREE.SphereGeometry(0.11, 10, 8), px, doorH - 0.24, ez - 0.56));
      }

      // 2. Deep recessed 3D oak jambs & stepped cornice architrave + overhanging gabled pediment with timber rafters!
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(0.2, doorH, 0.46), -(doorW * 0.5 + 0.04), doorH * 0.5, ez - 0.08));
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(0.2, doorH, 0.46), doorW * 0.5 + 0.04, doorH * 0.5, ez - 0.08));
      bm.add(matCream, txGeo(new THREE.BoxGeometry(doorW + 1.5, 0.46, 0.58), 0, doorH + 0.44, ez - 0.22));
      bm.add(matMeadowTrim, txGeo(new THREE.BoxGeometry(doorW + 1.72, 0.2, 0.68), 0, doorH + 0.72, ez - 0.26));
      // Decorative dentil molding teeth under the cornice
      for (let i = -7; i <= 7; i++) {
        bm.add(matWoodLight, txGeo(new THREE.BoxGeometry(0.16, 0.16, 0.16), i * 0.32, doorH + 0.26, ez - 0.46));
      }
      // Sculpted 3D triangular gable pediment with overhanging pitched rafters & brass peak finial
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-(doorW * 0.5 + 0.76), 0);
      gableShape.lineTo(0, 1.48);
      gableShape.lineTo(doorW * 0.5 + 0.76, 0);
      gableShape.closePath();
      const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.38, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05 });
      bm.add(matCream, txGeo(gableGeo, 0, doorH + 0.8, ez - 0.36));
      // Thick 3D pitched emerald roof fascia beams meeting at peak
      bm.add(matMeadowTrim, txGeo(new THREE.BoxGeometry(3.25, 0.28, 0.72), -1.42, doorH + 1.52, ez - 0.24, 0, 0, 0.51));
      bm.add(matMeadowTrim, txGeo(new THREE.BoxGeometry(3.25, 0.28, 0.72), 1.42, doorH + 1.52, ez - 0.24, 0, 0, -0.51));
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(3.0, 0.14, 0.56), -1.35, doorH + 1.38, ez - 0.22, 0, 0, 0.51));
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(3.0, 0.14, 0.56), 1.35, doorH + 1.38, ez - 0.22, 0, 0, -0.51));
      bm.add(matGold, txGeo(new THREE.SphereGeometry(0.18, 12, 10), 0, doorH + 2.34, ez - 0.26));

      // 3. Recessed Sunlit Honey-Oak 3D Door Leaf — real 3D stiles, rails, beveled panels & 6-pane glass window!
      // Backdrop sunlit sky & hills texture slightly recessed inside the frame
      const doorFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(doorW - 0.16, doorH - 0.1)), matExitDoorFace);
      doorFace.position.set(0, doorH * 0.5, ez + 0.04);
      doorFace.rotation.y = Math.PI;
      rg.add(doorFace);

      // Thick 3D wooden door stiles (left/right/center) & horizontal rails creating deep genuine 3D relief!
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.36, doorH, 0.2), -(doorW * 0.5 - 0.18), doorH * 0.5, ez - 0.04));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.36, doorH, 0.2), doorW * 0.5 - 0.18, doorH * 0.5, ez - 0.04));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(doorW, 0.36, 0.2), 0, doorH - 0.18, ez - 0.04));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(doorW, 0.38, 0.22), 0, 2.08, ez - 0.05));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(doorW, 0.32, 0.2), 0, 0.18, ez - 0.04));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.26, 1.95, 0.18), 0, 1.05, ez - 0.04));

      // Two lower sculpted 3D beveled oak panels with nested dark-oak molding frames
      for (const sx of [-0.82, 0.82]) {
        bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(1.24, 1.48, 0.1), sx, 1.08, ez - 0.02));
        bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.96, 1.2, 0.15), sx, 1.08, ez - 0.06));
        bm.add(matWoodLight, txGeo(new THREE.BoxGeometry(0.76, 0.96, 0.17), sx, 1.08, ez - 0.07));
      }

      // Deeply recessed 3D 6-pane cottage skylight window with projecting cream window sill & 3D muntin bars!
      const winCenterY = 3.16;
      const winW = 2.86;
      const winH = 1.68;
      bm.add(matCream, txGeo(new THREE.BoxGeometry(winW + 0.18, 0.16, 0.28), 0, winCenterY - winH * 0.5 - 0.04, ez - 0.1));
      bm.add(matCream, txGeo(new THREE.BoxGeometry(winW + 0.14, 0.12, 0.2), 0, winCenterY + winH * 0.5 + 0.04, ez - 0.07));
      // 3D protruding muntin mullions (2 vertical + 1 horizontal)
      bm.add(matCream, txGeo(new THREE.BoxGeometry(0.1, winH, 0.16), -winW / 6, winCenterY, ez - 0.05));
      bm.add(matCream, txGeo(new THREE.BoxGeometry(0.1, winH, 0.16), winW / 6, winCenterY, ez - 0.05));
      bm.add(matCream, txGeo(new THREE.BoxGeometry(winW, 0.1, 0.16), 0, winCenterY, ez - 0.05));
      // Subtle translucent glass pane catchlight sitting slightly forward of the sunlit sky backdrop
      const glassPane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(winW, winH)), matGlass);
      glassPane.position.set(0, winCenterY, ez - 0.01);
      glassPane.rotation.y = Math.PI;
      rg.add(glassPane);

      // 4. Sculpted 3D Wrought-Iron Strap Hinges with rivets on the right edge (viewed from inside!)
      for (const hy of [0.95, 3.45]) {
        bm.add(matIron, txGeo(new THREE.BoxGeometry(0.86, 0.16, 0.12), doorW * 0.5 - 0.44, hy, ez - 0.14));
        bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10), doorW * 0.5 - 0.06, hy, ez - 0.15));
        bm.add(matIron, txGeo(new THREE.SphereGeometry(0.11, 8, 6), doorW * 0.5 - 0.88, hy, ez - 0.14, 0, 0, 0, 1.1, 1.1, 0.5));
        for (const rx of [0.28, 0.56]) {
          bm.add(matGold, txGeo(new THREE.SphereGeometry(0.036, 7, 6), doorW * 0.5 - rx, hy, ez - 0.21));
        }
      }

      // 5. True 3D Turned Brass Doorknob, Escutcheon Plate, Keyhole & Cute Brass Bunny Door Knocker!
      bm.add(matGold, txGeo(new THREE.BoxGeometry(0.24, 0.62, 0.08), -1.36, 1.78, ez - 0.15));
      bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.07, 0.09, 0.16, 12), -1.36, 1.88, ez - 0.22, Math.PI * 0.5));
      bm.add(matGold, txGeo(new THREE.SphereGeometry(0.14, 14, 10), -1.36, 1.88, ez - 0.34, 0, 0, 0, 1.0, 1.0, 0.82));
      bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.028, 0.036, 0.06, 8), -1.36, 1.62, ez - 0.19, Math.PI * 0.5));
      // Adorable sculpted brass bunny knocker centered on the mid-rail!
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.17, 0.036, 8, 18), 0, 1.98, ez - 0.19));
      bm.add(matGold, txGeo(new THREE.SphereGeometry(0.11, 10, 8), 0, 2.15, ez - 0.18));
      bm.add(matGold, txGeo(new THREE.CapsuleGeometry(0.034, 0.14, 5, 8), -0.06, 2.31, ez - 0.18, 0, 0, 0.2));
      bm.add(matGold, txGeo(new THREE.CapsuleGeometry(0.034, 0.14, 5, 8), 0.06, 2.31, ez - 0.18, 0, 0, -0.2));

      // 6. Real 3D Wrought-Iron & Brass Carriage Lantern Sconces flanking both pilasters!
      for (const side of [-1, 1]) {
        const sx = side * (doorW * 0.5 + 0.92);
        bm.add(matIron, txGeo(new THREE.BoxGeometry(0.24, 0.62, 0.12), sx, 3.1, ez - 0.08));
        bm.add(matIron, txGeo(new THREE.BoxGeometry(0.1, 0.1, 0.44), sx, 3.3, ez - 0.28));
        bm.add(matIron, txGeo(new THREE.ConeGeometry(0.32, 0.28, 4), sx, 3.44, ez - 0.46, 0, Math.PI * 0.25));
        bm.add(matGold, txGeo(new THREE.SphereGeometry(0.07, 8, 6), sx, 3.62, ez - 0.46));
        bm.add(matLanternGlow, txGeo(new THREE.CylinderGeometry(0.2, 0.15, 0.44, 8), sx, 3.08, ez - 0.46));
        for (let c = 0; c < 4; c++) {
          const ca = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
          bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.46, 6), sx + Math.cos(ca) * 0.2, 3.08, ez - 0.46 + Math.sin(ca) * 0.2));
        }
        bm.add(matIron, txGeo(new THREE.ConeGeometry(0.19, 0.2, 4), sx, 2.76, ez - 0.46, Math.PI, Math.PI * 0.25));
      }

      // 7. 3D Framed Wooden Signboard holding the bold emerald EXIT OUTSIDE sign!
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(3.64, 1.24, 0.16), 0, doorH + 0.96, ez - 0.38));
      bm.add(matGold, txGeo(new THREE.BoxGeometry(3.52, 1.14, 0.18), 0, doorH + 0.96, ez - 0.39));
      const exitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.42, 1.06)), matExitSignFace);
      exitSign.position.set(0, doorH + 0.96, ez - 0.49);
      exitSign.rotation.y = Math.PI;
      rg.add(exitSign);

      // 8. Carved stone threshold step + thick woven welcome doormat + sunlit pool + blooming planters!
      bm.add(matStone, txGeo(new THREE.BoxGeometry(doorW + 1.1, 0.15, 0.72), 0, 0.075, ez - 0.28));
      const exitMatMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.7, 0.065, 1.95)),
        matExitDoormat,
      );
      exitMatMesh.position.set(0, 0.035, ez - 1.55);
      exitMatMesh.rotation.y = Math.PI;
      rg.add(exitMatMesh);

      const exitSunPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.4, 24)), matSunPool);
      exitSunPool.rotation.x = -Math.PI * 0.5;
      exitSunPool.position.set(0, 0.04, ez - 2.75);
      rg.add(exitSunPool);

      for (const side of [-1, 1]) {
        const px = side * (doorW * 0.5 + 0.92);
        const pz = ez - 0.92;
        bm.add(matBrick, txGeo(new THREE.CylinderGeometry(0.46, 0.34, 0.58, 14), px, 0.29, pz));
        bm.add(matBrick, txGeo(new THREE.TorusGeometry(0.46, 0.065, 8, 16), px, 0.58, pz, Math.PI * 0.5));
        bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.48, 12, 9), px, 0.78, pz, 0, 0, 0, 1.05, 0.85, 1.05));
        bm.add(matCream, txGeo(new THREE.SphereGeometry(0.15, 8, 6), px - 0.18, 1.08, pz + 0.1));
        bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.14, 8, 6), px + 0.16, 1.12, pz - 0.08));
        bm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(0.13, 8, 6), px, 1.18, pz + 0.06));
      }

      cols.push({ x: def.centerX - 2.55, z: def.centerZ + ez - 0.55, r: 0.68 });
      cols.push({ x: def.centerX + 2.55, z: def.centerZ + ez - 0.55, r: 0.68 });

      // Grand Hall Interactive Marshmallow Roasting Spot beside the fireplace (-2.9, -12.8)
      {
        const rx = -2.9, rz = -12.8;
        bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.54, 12), rx, 0.27, rz));
        bm.add(matWoodLight, txGeo(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 6), rx + 0.22, 0.72, rz - 0.18, -0.55, 0.3, 0.2));
        bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10), rx + 0.42, 1.12, rz - 0.52, -0.55, 0.3, 0.2));
        const roastGlow = new THREE.Group();
        roastGlow.position.set(rx + 0.42, 1.38, rz - 0.52);
        for (let i = 0; i < 3; i++) {
          const st = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), matGold);
          st.position.set((i - 1) * 0.24, i * 0.14, 0);
          roastGlow.add(st);
        }
        roastGlow.visible = false;
        rg.add(roastGlow);
        activityVisuals.set('burrow_hearth_roast', { group: roastGlow, timer: 0, baseY: 1.38, persistent: false, floatAnim: true });
      }
    }

    // --- Grand Storybook Brick & Stone Fireplace (180 deg / -Z north center) ---
    // Unmistakable squat brick hearth, deep soot firebox, iron grate, stacked logs, roaring multi-tongue fire, mantel clock & tapered stone chimney!
    {
      const hz = -(def.radiusZ - 2.1);

      // 1. Wide double-tiered raised flagstone hearth base & front curb blocks (unmistakably a hearth, not a doorway!)
      bm.add(matStoneDark, txGeo(new THREE.BoxGeometry(6.8, 0.24, 3.3), 0, 0.12, hz + 0.45));
      bm.add(matStone, txGeo(new THREE.BoxGeometry(6.2, 0.22, 2.75), 0, 0.34, hz + 0.25));
      for (let i = -3; i <= 3; i++) {
        bm.add(
          i % 2 === 0 ? matStone : matStoneDark,
          txGeo(new THREE.BoxGeometry(0.84, 0.16, 0.42), i * 0.9, 0.36, hz + 1.88),
        );
      }

      // 2. Squat red-brick fireplace surround piers & heavy stone lintel (wide & low — NEVER tall like a door!)
      bm.add(matBrickHearth, txGeo(new THREE.BoxGeometry(1.38, 2.52, 1.95), -2.02, 1.7, hz + 0.05));
      bm.add(matBrickHearth, txGeo(new THREE.BoxGeometry(1.38, 2.52, 1.95), 2.02, 1.7, hz + 0.05));
      // Brick header course & carved limestone lintel + keystone across top of firebox
      bm.add(matBrickHearth, txGeo(new THREE.BoxGeometry(5.5, 0.72, 2.02), 0, 2.62, hz + 0.08));
      bm.add(matStone, txGeo(new THREE.BoxGeometry(3.4, 0.34, 0.36), 0, 2.24, hz + 1.02));
      bm.add(matStoneDark, txGeo(new THREE.BoxGeometry(0.56, 0.48, 0.44), 0, 2.26, hz + 1.06));
      // Decorative corner stone quoins on left & right brick piers
      for (const side of [-1, 1]) {
        for (let q = 0; q < 4; q++) {
          bm.add(
            q % 2 === 0 ? matStone : matStoneDark,
            txGeo(new THREE.BoxGeometry(0.36, 0.42, 0.34), side * 2.66, 0.78 + q * 0.56, hz + 0.94),
          );
        }
      }

      // 3. Deep recessed soot-darkened firebox chamber (back wall + angled brick inner cheeks + hearth firebed)
      bm.add(matFireboxDark, txGeo(new THREE.BoxGeometry(2.9, 2.0, 0.32), 0, 1.38, hz - 0.78));
      bm.add(matFireboxDark, txGeo(new THREE.BoxGeometry(0.28, 2.0, 1.75), -1.35, 1.38, hz + 0.04, 0, 0.16));
      bm.add(matFireboxDark, txGeo(new THREE.BoxGeometry(0.28, 2.0, 1.75), 1.35, 1.38, hz + 0.04, 0, -0.16));
      bm.add(matFireboxDark, txGeo(new THREE.BoxGeometry(2.85, 0.12, 1.72), 0, 0.47, hz + 0.04));

      // 4. Tapered cobblestone chimney breast soaring up into the burrow dome + brick cornice + river-stone reliefs
      bm.add(matStone, txGeo(new THREE.CylinderGeometry(1.45, 2.55, 8.2, 4), 0, 7.1, hz - 0.12, 0, Math.PI * 0.25));
      bm.add(matBrickHearth, txGeo(new THREE.BoxGeometry(4.2, 0.42, 2.35), 0, 3.35, hz - 0.05));
      bm.add(matStoneDark, txGeo(new THREE.BoxGeometry(2.75, 0.36, 1.85), 0, 9.6, hz - 0.15));
      // Scattered protruding cobbles on chimney breast for handcrafted masonry texture
      const cobbles: Array<[number, number, number, number, number]> = [
        [-1.1, 4.4, 0.62, 0.36, 0.24],
        [0.95, 4.9, 0.56, 0.34, 0.22],
        [-0.55, 5.7, 0.68, 0.38, 0.24],
        [1.15, 6.2, 0.52, 0.34, 0.2],
        [-0.92, 6.9, 0.58, 0.34, 0.22],
        [0.45, 7.6, 0.62, 0.36, 0.2],
      ];
      for (const [cx, cy, cw, ch, cd] of cobbles) {
        const zFace = hz + 1.05 - (cy - 3.2) * 0.14;
        bm.add(matStoneDark, txGeo(new THREE.BoxGeometry(cw, ch, cd), cx, cy, zFace));
      }

      // 5. Heavy carved oak mantelpiece shelf + supporting wood corbels + cozy mantel treasures!
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(6.0, 0.32, 1.32), 0, 3.08, hz + 0.68));
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(5.6, 0.14, 1.12), 0, 2.88, hz + 0.62));
      for (const side of [-1, 1]) {
        bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(0.36, 0.58, 0.68), side * 2.15, 2.62, hz + 0.92, 0.25));
      }
      // Antique wooden & brass mantel clock centered on shelf
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(0.96, 0.88, 0.42), 0, 3.68, hz + 0.82));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.46, 0.5, 0.44, 14), 0, 4.08, hz + 0.82, Math.PI * 0.5));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.34, 0.045, 8, 18), 0, 3.84, hz + 1.05));
      const clockDial = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 18)), matClockFace);
      clockDial.position.set(0, 3.84, hz + 1.06);
      rg.add(clockDial);

      // Pair of glowing brass mantel candlesticks + ceramic teapot & tiny potted ivy
      for (const side of [-1, 1]) {
        const cx = side * 1.65;
        bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.1, 10), cx, 3.29, hz + 0.88));
        bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.05, 0.07, 0.36, 8), cx, 3.5, hz + 0.88));
        bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.36, 8), cx, 3.84, hz + 0.88));
        const cFlame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.19, 8)), matFireCore);
        cFlame.position.set(cx, 4.11, hz + 0.88);
        rg.add(cFlame);
        animatedFlames.push({
          roomId: 'grand_hall',
          mesh: cFlame,
          baseY: 4.11,
          baseSx: 1,
          baseSy: 1,
          baseSz: 1,
          phase: side * 1.9,
          speed: 9.5,
        });
      }
      // Small green potted fern on left mantel edge & copper kettle on right
      bm.add(matBrick, txGeo(new THREE.CylinderGeometry(0.22, 0.17, 0.32, 10), -2.42, 3.4, hz + 0.86));
      bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.28, 9, 7), -2.42, 3.68, hz + 0.86));
      bm.add(matCopper, txGeo(new THREE.SphereGeometry(0.26, 10, 8), 2.38, 3.48, hz + 0.86));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.22, 0.035, 6, 12, Math.PI), 2.38, 3.62, hz + 0.86));

      // 6. Wrought-iron fire grate, brass-knobbed andirons, spark-guard fender & hanging iron soup cauldron!
      for (const side of [-1, 1]) {
        // Andiron upright & brass finial ball
        bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.055, 0.07, 0.72, 8), side * 0.92, 0.82, hz + 0.65));
        bm.add(matIron, txGeo(new THREE.BoxGeometry(0.12, 0.1, 0.95), side * 0.92, 0.56, hz + 0.22));
        bm.add(matGold, txGeo(new THREE.SphereGeometry(0.11, 10, 8), side * 0.92, 1.22, hz + 0.65));
      }
      // Horizontal iron grate bars across andirons
      for (let g = 0; g < 4; g++) {
        bm.add(matIron, txGeo(new THREE.BoxGeometry(1.92, 0.055, 0.06), 0, 0.62, hz - 0.1 + g * 0.24));
      }
      // Low wrought-iron & brass hearth fender rail across front of firebox opening
      bm.add(matIron, txGeo(new THREE.BoxGeometry(2.65, 0.06, 0.06), 0, 0.84, hz + 1.02));
      bm.add(matGold, txGeo(new THREE.BoxGeometry(2.72, 0.05, 0.07), 0, 0.88, hz + 1.02));
      for (let p = -5; p <= 5; p++) {
        bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), p * 0.24, 0.64, hz + 1.02));
      }
      // Cast-iron cauldron hanging over the left edge of the fire
      bm.add(matIron, txGeo(new THREE.BoxGeometry(0.75, 0.05, 0.05), -0.95, 1.88, hz + 0.05));
      bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 5), -0.68, 1.65, hz + 0.05));
      bm.add(matIron, txGeo(new THREE.SphereGeometry(0.28, 10, 8), -0.68, 1.32, hz + 0.05, 0, 0, 0, 1.05, 0.85, 1.05));

      // 7. Glowing red-orange ember bed + stacked split firewood logs + multi-tongue roaring animated flames!
      bm.add(matEmberBed, txGeo(new THREE.SphereGeometry(0.95, 12, 8), 0, 0.56, hz + 0.15, 0, 0, 0, 1.15, 0.26, 0.72));
      // 4 crossed split firewood logs resting on the iron grate
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.16, 0.18, 1.95, 8), 0, 0.74, hz + 0.24, 0, 0.18, Math.PI * 0.5));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.15, 0.16, 1.8, 8), 0.05, 0.76, hz - 0.08, 0, -0.22, Math.PI * 0.5));
      bm.add(matWoodDark, txGeo(new THREE.CylinderGeometry(0.13, 0.15, 1.45, 8), -0.32, 0.94, hz + 0.08, 0.25, 0.45, Math.PI * 0.36));
      bm.add(matWoodDark, txGeo(new THREE.CylinderGeometry(0.13, 0.15, 1.45, 8), 0.34, 0.95, hz + 0.1, -0.22, -0.42, -Math.PI * 0.36));

      // Multi-tongue sculpted flickering flame cluster (5 layered cones!)
      const flameSpecs: Array<[number, number, number, number, number, THREE.Material, number, number]> = [
        [0, 1.32, hz + 0.12, 0.52, 1.25, matFireDeep, 0.0, 7.2],
        [-0.44, 1.18, hz + 0.16, 0.34, 0.92, matFireGlow, 1.4, 8.6],
        [0.42, 1.2, hz + 0.14, 0.35, 0.96, matFireGlow, 2.7, 8.1],
        [0.05, 1.16, hz + 0.22, 0.34, 0.88, matFireCore, 0.8, 10.4],
        [-0.18, 1.1, hz + 0.24, 0.24, 0.68, matFireCore, 3.6, 11.2],
      ];
      for (const [fx, fy, fz, rad, fh, fMat, phase, spd] of flameSpecs) {
        const tongue = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(rad, fh, 9)), fMat);
        tongue.position.set(fx, fy, fz);
        rg.add(tongue);
        animatedFlames.push({
          roomId: 'grand_hall',
          mesh: tongue,
          baseY: fy,
          baseSx: 1,
          baseSy: 1,
          baseSz: 1,
          phase,
          speed: spd,
        });
      }
      // Rising glowing ember sparks inside the firebox
      const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.055, 0));
      for (let sp = 0; sp < 5; sp++) {
        const spark = new THREE.Mesh(sparkGeo, sp % 2 === 0 ? matFireCore : matFireGlow);
        const sx = (sp - 2) * 0.26;
        const sy = 1.05;
        const sz = hz + 0.15 + (sp % 2) * 0.12;
        spark.position.set(sx, sy, sz);
        rg.add(spark);
        animatedSparks.push({
          roomId: 'grand_hall',
          mesh: spark,
          originX: sx,
          originY: sy,
          originZ: sz,
          phase: sp * 1.25,
          riseH: 0.95,
        });
      }

      // 8. Fireside props on the left & right hearth wings: stacked firewood rack & wrought-iron poker tool stand!
      // Left wing: curved iron log cradle stacked with split firewood logs
      const lwx = -2.42;
      const lwz = hz + 1.32;
      bm.add(matIron, txGeo(new THREE.TorusGeometry(0.46, 0.045, 7, 14, Math.PI), lwx, 0.78, lwz - 0.22, 0, 0, Math.PI));
      bm.add(matIron, txGeo(new THREE.TorusGeometry(0.46, 0.045, 7, 14, Math.PI), lwx, 0.78, lwz + 0.22, 0, 0, Math.PI));
      for (const [ox, oy] of [[-0.18, 0.62], [0.18, 0.62], [0, 0.84], [-0.14, 0.84], [0.14, 0.84]]) {
        bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.11, 0.12, 0.82, 7), lwx + ox, oy, lwz, Math.PI * 0.5));
      }
      // Right wing: wrought-iron fireplace tool stand (poker, shovel, tongs)
      const rwx = 2.48;
      const rwz = hz + 1.36;
      bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.09, 12), rwx, 0.49, rwz));
      bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.035, 0.045, 1.35, 7), rwx, 1.18, rwz));
      bm.add(matGold, txGeo(new THREE.SphereGeometry(0.09, 8, 6), rwx, 1.88, rwz));
      for (const [ox, oz] of [[-0.14, 0.08], [0.14, 0.08], [0, -0.14]]) {
        bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 6), rwx + ox, 1.06, rwz + oz));
        bm.add(matGold, txGeo(new THREE.SphereGeometry(0.045, 6, 5), rwx + ox, 1.6, rwz + oz));
      }

      // Soft warm firelight floor pool spilling across the hearth rug
      const pool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(5.1, 24)), matSunPool);
      pool.rotation.x = -Math.PI * 0.5;
      pool.position.set(0, 0.04, hz + 3.2);
      rg.add(pool);

      // Quest showcase for 'burrow_feast' right in front of the Grand Hearth!
      const ring = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(1.1, 1.42, 28)),
        matGold,
      );
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.set(0, 0.06, BURROW_FEAST_STATION.z - def.centerZ);
      rg.add(ring);
      feastRingMesh = ring;

      const spread = new THREE.Group();
      spread.position.set(0, 0, BURROW_FEAST_STATION.z - def.centerZ);
      const sBm = new BucketMerger();
      sBm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.45, 1.45, 0.14, 20), 0, 0.82, 0));
      sBm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.32, 0.58, 0.82, 10), 0, 0.41, 0));
      sBm.add(matCream, txGeo(new THREE.CylinderGeometry(1.05, 1.08, 0.06, 20), 0, 0.9, 0));
      // Golden feast bowls & pie
      sBm.add(matGold, txGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.22, 12), 0, 1.02, 0));
      sBm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(0.24, 10, 8), -0.58, 1.02, 0.25, 0, 0, 0, 1, 0.72, 1));
      sBm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.22, 10, 8), 0.58, 1.02, -0.2, 0, 0, 0, 1, 0.75, 1));
      sBm.add(matMushroomCap, txGeo(new THREE.SphereGeometry(0.18, 9, 7), 0.35, 1.02, 0.52));
      sBm.flush(spread, trackGeo);
      spread.visible = false;
      rg.add(spread);
      feastSpreadGroup = spread;

      cols.push({ x: def.centerX, z: def.centerZ + hz + 0.15, r: 3.15 });
    }

    // --- 8 Perimeter Archways (3 Open Starter + 5 Diggable Dirt Mounds!) ---
    for (const arch of archways) {
      const rDef = BURROW_ROOMS[arch.roomId];
      const ax = arch.hallX - def.centerX;
      const az = arch.hallZ - def.centerZ;
      const inwardYaw = arch.hallYaw;
      const isDiggable = Boolean(rDef.cost);

      // Open archway group (visible once room is open/dug!)
      const openG = new THREE.Group();
      openG.position.set(ax, 0, az);
      openG.rotation.y = inwardYaw;
      const oBm = new BucketMerger();
      const tMat = trimMats.get(arch.roomId)!;
      oBm.add(tMat, txGeo(new THREE.TorusGeometry(1.9, 0.38, 10, 22, Math.PI), 0, 2.45, 0));
      oBm.add(tMat, txGeo(new THREE.CylinderGeometry(0.38, 0.48, 2.5, 10), -1.9, 1.25, 0));
      oBm.add(tMat, txGeo(new THREE.CylinderGeometry(0.38, 0.48, 2.5, 10), 1.9, 1.25, 0));
      // Cheerful sunlit interior portal glow behind arch
      const glowTop = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(1.82, 18, 0, Math.PI)),
        matLanternGlow,
      );
      glowTop.position.set(0, 2.44, -0.14);
      openG.add(glowTop);
      const glowRect = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.64, 2.48)), matLanternGlow);
      glowRect.position.set(0, 1.24, -0.14);
      openG.add(glowRect);
      // Colored welcome stepping mat just inside arch
      oBm.add(
        tMat,
        txGeo(new THREE.CylinderGeometry(1.42, 1.48, 0.05, 18), 0, 0.025, 1.15),
      );
      oBm.flush(openG, trackGeo);
      addWallSign(openG, rDef.shortLabel, '', 0, 4.86, 0.38, 0, 3.1, 0.88, `#${rDef.trimColor.toString(16).padStart(6, '0')}`);
      rg.add(openG);
      archwayOpenVisuals.set(arch.roomId, openG);

      // Undug Dirt Mound + Wooden Shovel + Room Name/Price Sign (visible ONLY while undug!)
      if (isDiggable) {
        const digId = arch.roomId as BurrowDiggableRoomId;
        const moundG = new THREE.Group();
        moundG.position.set(ax, 0, az);
        moundG.rotation.y = inwardYaw;

        const shakeG = new THREE.Group();
        const mBm = new BucketMerger();
        // Rounded earthen dirt mound plugging the future archway (no door visible!)
        mBm.add(matDirt, txGeo(new THREE.SphereGeometry(2.35, 14, 10), 0, 0.75, 0.15, 0, 0, 0, 1.12, 0.92, 0.85));
        mBm.add(matDirt, txGeo(new THREE.SphereGeometry(1.65, 12, 9), -1.0, 0.45, 0.65, 0, 0, 0, 1.1, 0.72, 0.9));
        mBm.add(matDirt, txGeo(new THREE.SphereGeometry(1.55, 12, 9), 1.05, 0.42, 0.6, 0, 0, 0, 1.05, 0.68, 0.9));
        mBm.add(matDirt, txGeo(new THREE.SphereGeometry(1.8, 12, 9), 0, 2.35, -0.1, 0, 0, 0, 1.25, 0.95, 0.58));
        // Rounded earthen clumps around mound base
        mBm.add(matStone, txGeo(new THREE.SphereGeometry(0.45, 8, 6), -1.5, 0.25, 1.4, 0, 0, 0, 1.2, 0.7, 1.0));
        mBm.add(matStone, txGeo(new THREE.SphereGeometry(0.38, 8, 6), 1.4, 0.2, 1.35, 0, 0, 0, 1.1, 0.7, 0.95));
        // Sturdy cozy bunny shovel stuck upright in the dirt mound!
        mBm.add(matMetal, txGeo(new THREE.BoxGeometry(0.62, 0.76, 0.08), 0.95, 1.75, 1.28, -0.22, 0.3, -0.18));
        mBm.add(matWoodLight, txGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.1, 8), 1.11, 2.85, 1.04, -0.22, 0.3, -0.18));
        mBm.add(matWoodBark, txGeo(new THREE.TorusGeometry(0.22, 0.06, 7, 12), 1.29, 3.85, 0.82, 0, 0.3, -0.18));
        // Sign post standing cleanly in FRONT of the dirt mound, stopping beneath the board!
        mBm.add(matWoodDark, txGeo(new THREE.CylinderGeometry(0.11, 0.14, 1.38, 8), -0.95, 0.69, 2.48));
        mBm.flush(shakeG, trackGeo);

        // Crisp readable sign clearly in front of mound with rounded transparent corners
        addWallSign(
          shakeG,
          rDef.shortLabel,
          formatCostShort(rDef.cost),
          -0.95,
          1.82,
          2.55,
          0,
          2.75,
          0.98,
          '#a65c28',
        );
        moundG.add(shakeG);
        rg.add(moundG);
        archwayMoundVisuals.set(digId, moundG);
        moundShakeTargets.set(digId, shakeG);
      }

      // Flanking arch pillar colliders (never blocks center doorway)
      const perpX = Math.cos(arch.wallAngle);
      const perpZ = -Math.sin(arch.wallAngle);
      cols.push({ x: arch.hallX + perpX * 2.15, z: arch.hallZ + perpZ * 2.15, r: 0.48 });
      cols.push({ x: arch.hallX - perpX * 2.15, z: arch.hallZ - perpZ * 2.15, r: 0.48 });
    }

    // Light cozy starter benches around the grand circle leaving HUGE open decorating space
    for (const side of [-1, 1]) {
      const bx = side * 6.8;
      const bz = -6.2;
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(2.6, 0.22, 0.92), bx, 0.62, bz, 0, side * 0.65));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.56, 8), bx - side * 0.75, 0.28, bz + 0.35));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.56, 8), bx + side * 0.75, 0.28, bz - 0.35));
      bm.add(matFabricSage, txGeo(new THREE.SphereGeometry(0.55, 10, 8), bx, 0.82, bz, 0, side * 0.65, 0, 2.0, 0.32, 0.8));
      cols.push({ x: def.centerX + bx, z: def.centerZ + bz, r: 1.05 });
    }

    bm.flush(rg, trackGeo);
    roomGroups.set('grand_hall', rg);
    roomColliders.set('grand_hall', cols);
    roomBuilt.add('grand_hall');
    group.add(rg);
  };

  // ==========================================================================
  // BUILD SUB-ROOMS (Lazily constructed the first time the player enters!)
  // ==========================================================================
  const buildRoomBase = (
    def: BurrowRoomDef,
    rg: THREE.Group,
    bm: BucketMerger,
    cols: CircleCol[],
    skylightR = 2.6,
  ) => {
    const dome = new THREE.Mesh(
      trackGeo(createCurvedDomeShell(def.radiusX + 0.2, def.radiusZ + 0.2, def.height, 36, 12, 0.24)),
      wallMats.get(def.id)!,
    );
    rg.add(dome);
    const floor = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1, 36)),
      floorMats.get(def.id)!,
    );
    floor.scale.set(def.radiusX + 0.5, def.radiusZ + 0.5, 1);
    floor.rotation.x = -Math.PI * 0.5;
    rg.add(floor);
    bm.add(
      trimMats.get(def.id)!,
      txGeo(new THREE.TorusGeometry(1, 0.032, 7, 36), 0, 0.22, 0, Math.PI * 0.5, 0, 0, def.radiusX - 0.1, def.radiusZ - 0.1, 1),
    );
    addRoundSkylight(rg, bm, 0, -0.5, def.height - 0.15, skylightR, def.height - 0.5, trimMats.get(def.id)!);
    addReturnArchway(rg, bm, def, cols);
    // Cozy corner roots & glowing mushrooms
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      addGlowingMushroomCluster(
        bm,
        Math.sin(a) * (def.radiusX - 1.55),
        Math.cos(a) * (def.radiusZ - 1.55),
        0.92,
        i % 2 === 0,
      );
      addLanternPendant(bm, Math.sin(a) * (def.radiusX - 2.6), def.height * 0.48, Math.cos(a) * (def.radiusZ - 2.6), 1.4, 0.28);
    }
  };

  const addRoomTreasureGem = (
    rg: THREE.Group,
    bm: BucketMerger,
    roomId: BurrowRoomId,
    activityId: string,
    lx: number,
    baseY: number,
    lz: number,
    gemColor: number,
    emissiveColor: number,
  ) => {
    // Carved wooden & brass display plinth
    bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.44, 0.56, 0.72, 12), lx, baseY + 0.36, lz));
    bm.add(matGold, txGeo(new THREE.TorusGeometry(0.46, 0.055, 7, 16), lx, baseY + 0.72, lz, Math.PI * 0.5));
    // Floating faceted crystal gem + golden halo ring
    const gemG = new THREE.Group();
    gemG.position.set(lx, baseY + 1.28, lz);
    const gemMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: gemColor,
        roughness: 0.14,
        metalness: 0.25,
        emissive: emissiveColor,
        emissiveIntensity: 0.62,
      }),
    );
    const crystal = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), gemMat);
    crystal.scale.set(0.86, 1.32, 0.86);
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.44, 0.032, 6, 18)), matGold);
    halo.rotation.x = Math.PI * 0.35;
    gemG.add(crystal, halo);
    rg.add(gemG);
    animatedRoomProps.push({
      roomId,
      obj: gemG,
      kind: 'bob_gem',
      baseX: lx,
      baseY: baseY + 1.28,
      baseZ: lz,
      phase: lx * 0.7 + lz * 0.5,
    });
    // Burst sparkles when collected
    const burst = new THREE.Group();
    burst.position.set(lx, baseY + 1.55, lz);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const sp = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.14, 0)), matGold);
      sp.position.set(Math.cos(a) * 0.48, (i % 2) * 0.22, Math.sin(a) * 0.48);
      burst.add(sp);
    }
    burst.visible = false;
    rg.add(burst);
    activityVisuals.set(activityId, { group: burst, timer: 0, baseY: baseY + 1.55, persistent: false, floatAnim: true });
  };

  const buildSubRoom = (roomId: BurrowRoomId) => {
    if (roomBuilt.has(roomId)) return;
    if (roomId === 'grand_hall') {
      buildGrandHall();
      return;
    }
    const def = BURROW_ROOMS[roomId];
    const rg = new THREE.Group();
    rg.name = `burrow_room_${roomId}`;
    rg.position.set(def.centerX, 0, def.centerZ);
    const bm = new BucketMerger();
    const cols: CircleCol[] = [];

    if (roomId === 'bedroom') {
      buildRoomBase(def, rg, bm, cols, 2.5);
      // Soft round rug in center leaving lots of space to decorate
      const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.0, 28)), matRugCozy);
      rug.rotation.x = -Math.PI * 0.5;
      rug.position.set(0, 0.025, 0.4);
      rg.add(rug);

      // Cozy Quilted Canopy Nap Bed (activity 'burrow_bed' at +2.6, -3.0) — hidden automatically when a custom bed is placed!
      const bx = 2.6, bz = -3.0;
      const bedG = new THREE.Group();
      const bedBm = new BucketMerger();
      bedBm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(2.8, 0.55, 3.6), bx, 0.42, bz));
      bedBm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.9, 8), bx - 1.3, 1.45, bz - 1.7));
      bedBm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.18, 0.22, 2.9, 8), bx + 1.3, 1.45, bz - 1.7));
      bedBm.add(matWoodBark, txGeo(new THREE.TorusGeometry(1.3, 0.16, 7, 16, Math.PI), bx, 2.85, bz - 1.7));
      bedBm.add(matCream, txGeo(new THREE.SphereGeometry(1.35, 14, 10), bx, 0.72, bz, 0, 0, 0, 1.0, 0.28, 1.32));
      bedBm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(1.36, 14, 10), bx, 0.78, bz + 0.55, 0, 0, 0, 1.02, 0.29, 0.94));
      bedBm.add(matCream, txGeo(new THREE.SphereGeometry(0.45, 10, 8), bx - 0.52, 0.98, bz - 1.15, 0, 0, 0, 1.15, 0.55, 0.78));
      bedBm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.42, 10, 8), bx + 0.52, 0.98, bz - 1.15, 0, 0, 0, 1.1, 0.52, 0.75));
      bedBm.flush(bedG, trackGeo);
      bedG.visible = defaultBedDesiredVisible;
      rg.add(bedG);
      defaultBedGroup = bedG;
      cols.push({ x: def.centerX + bx, z: def.centerZ + bz, r: 1.85 });
      addWallSign(rg, 'Cozy Nap Bed', '', bx, 3.5, bz - 1.65, 0, 2.1, 0.58, '#c97d68');
      // Floating nap star visual
      const napStars = new THREE.Group();
      napStars.position.set(bx, 1.9, bz);
      [-0.45, 0, 0.45].forEach((ox, i) => {
        const st = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), matGold);
        st.position.set(ox, i * 0.25, (i - 1) * 0.2);
        napStars.add(st);
      });
      napStars.visible = false;
      rg.add(napStars);
      activityVisuals.set('burrow_bed', { group: napStars, timer: 0, baseY: 1.9, persistent: false, floatAnim: true });

      // Carved Bedside Nightstand + Spinning Bunny Music Box (activity 'burrow_music_box' at +5.6, -2.6)
      const mbx = 5.6, mbz = -2.6;
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(1.15, 0.86, 0.95), mbx, 0.43, mbz, 0, -0.35));
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(1.25, 0.1, 1.05), mbx, 0.9, mbz, 0, -0.35));
      bm.add(matGold, txGeo(new THREE.SphereGeometry(0.06, 7, 6), mbx - 0.16, 0.54, mbz + 0.48));
      // Music box case + golden wind-up key
      bm.add(matFabricPlum, txGeo(new THREE.BoxGeometry(0.56, 0.32, 0.46), mbx, 1.12, mbz, 0, -0.35));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.11, 0.025, 6, 12), mbx + 0.32, 1.12, mbz + 0.12, 0, 0.4, 0));
      // Spinning miniature golden bunny figurine atop the music box
      const mbSpinner = new THREE.Group();
      mbSpinner.position.set(mbx, 1.32, mbz);
      const mbDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14)), matGold);
      const mbBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 9, 7)), matCream);
      mbBody.position.y = 0.14;
      const mbHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 9, 7)), matCream);
      mbHead.position.y = 0.29;
      const mbEarL = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.025, 0.09, 4, 6)), matCream);
      mbEarL.position.set(-0.04, 0.4, 0);
      const mbEarR = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.025, 0.09, 4, 6)), matCream);
      mbEarR.position.set(0.04, 0.4, 0);
      mbSpinner.add(mbDisc, mbBody, mbHead, mbEarL, mbEarR);
      rg.add(mbSpinner);
      animatedRoomProps.push({ roomId: 'bedroom', obj: mbSpinner, kind: 'spin', baseX: mbx, baseY: 1.32, baseZ: mbz, phase: 0.4 });
      addWallSign(rg, 'Bunny Music Box', '', mbx, 2.35, mbz, -0.45, 2.0, 0.54, '#9b6891');
      cols.push({ x: def.centerX + mbx, z: def.centerZ + mbz, r: 0.85 });
      const mbNotes = new THREE.Group();
      mbNotes.position.set(mbx, 1.9, mbz);
      [-0.35, 0, 0.35].forEach((ox, i) => {
        const n = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 8, 6)), i === 1 ? matGold : matFabricCoral);
        n.position.set(ox, i * 0.18, (i - 1) * 0.16);
        mbNotes.add(n);
      });
      mbNotes.visible = false;
      rg.add(mbNotes);
      activityVisuals.set('burrow_music_box', { group: mbNotes, timer: 0, baseY: 1.9, persistent: false, floatAnim: true });

      // Gilded Wardrobe Mirror (activity 'burrow_mirror' at -2.8, -1.6)
      const mx = -2.8, mz = -1.6;
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.35, 1.5, 0.26, 16), mx, 0.13, mz));
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(0.32, 3.2, 2.2), mx - 0.15, 1.7, mz));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(1.02, 0.14, 8, 22), mx + 0.08, 2.0, mz, 0, Math.PI * 0.5, 0, 0.85, 1.25, 1));
      const glass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.95, 22)), matMirrorGlass);
      glass.rotation.y = Math.PI * 0.5;
      glass.scale.set(0.84, 1.24, 1);
      glass.position.set(mx + 0.1, 2.0, mz);
      rg.add(glass);
      addWallSign(rg, 'Wardrobe Mirror', '', mx + 0.25, 3.7, mz, Math.PI * 0.35, 2.2, 0.58, '#c97d68');
      cols.push({ x: def.centerX + mx, z: def.centerZ + mz, r: 1.15 });

      // Collectible Dreamy Moonstone Gem
      addRoomTreasureGem(rg, bm, 'bedroom', 'burrow_treasure_bedroom', -6.6, 0, -3.4, 0xb8e6ff, 0x5ca8e8);
      cols.push({ x: def.centerX - 6.6, z: def.centerZ - 3.4, r: 0.65 });
    } else if (roomId === 'kitchen') {
      buildRoomBase(def, rg, bm, cols, 2.6);
      // Curved terracotta brick baking oven against north wall (activity 'burrow_kitchen_oven')
      bm.add(matBrickHearth, txGeo(new THREE.SphereGeometry(2.3, 18, 12), 0, 1.4, -6.2, 0, 0, 0, 1.15, 1.0, 0.85));
      bm.add(matStone, txGeo(new THREE.TorusGeometry(1.08, 0.22, 8, 16, Math.PI), 0, 1.0, -4.48));
      bm.add(matStoneDark, txGeo(new THREE.BoxGeometry(2.6, 0.22, 1.2), 0, 0.96, -4.25));
      const ovenFire = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 10, 8)), matFireGlow);
      ovenFire.position.set(0, 1.18, -4.9);
      rg.add(ovenFire);
      animatedFlames.push({ roomId: 'kitchen', mesh: ovenFire, baseY: 1.18, baseSx: 1, baseSy: 1, baseSz: 1, phase: 0.5, speed: 7.5 });
      bm.add(matBrickHearth, txGeo(new THREE.CylinderGeometry(0.55, 0.85, 5.2, 12), 0, 5.2, -6.4));
      addWallSign(rg, 'Honey-Carrot Oven', '', 0, 3.35, -4.42, 0, 2.35, 0.58, '#c66b46');
      cols.push({ x: def.centerX, z: def.centerZ - 5.8, r: 2.35 });

      // Freshly baked pie visual popping out when using oven
      const pieG = new THREE.Group();
      pieG.position.set(0, 1.24, -4.05);
      const piePan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.34, 0.14, 14)), matCopper);
      const pieCrust = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 12, 8)), matFabricButter);
      pieCrust.scale.set(1, 0.38, 1);
      pieCrust.position.y = 0.08;
      pieG.add(piePan, pieCrust);
      pieG.visible = false;
      rg.add(pieG);
      activityVisuals.set('burrow_kitchen_oven', { group: pieG, timer: 0, baseY: 1.24, persistent: true, floatAnim: false });

      // Curved baker's counter island + hanging copper pot rack above!
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.3, 1.3, 0.16, 20), -2.3, 0.92, -1.2));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.65, 0.8, 0.9, 12), -2.3, 0.45, -1.2));
      bm.add(matCopper, txGeo(new THREE.CylinderGeometry(0.32, 0.28, 0.36, 12), -2.15, 1.16, -1.25));
      bm.add(matCream, txGeo(new THREE.SphereGeometry(0.24, 10, 8), -2.65, 1.08, -0.95, 0, 0, 0, 1.2, 0.55, 1.0));
      // Hanging iron & copper pot rack overhead
      bm.add(matIron, txGeo(new THREE.TorusGeometry(1.1, 0.045, 6, 18), -2.3, 4.1, -1.2, Math.PI * 0.5));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const px = -2.3 + Math.cos(a) * 1.05;
        const pz = -1.2 + Math.sin(a) * 1.05;
        bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 5), px, 3.88, pz));
        bm.add(matCopper, txGeo(new THREE.CylinderGeometry(0.22, 0.18, 0.24, 10), px, 3.55, pz));
      }
      cols.push({ x: def.centerX - 2.3, z: def.centerZ - 1.2, r: 1.3 });

      // Cozy Carrot Tea Table (activity 'burrow_tea' at +2.2, -0.8)
      const tx = 2.2, tz = -0.8;
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.22, 1.22, 0.14, 20), tx, 0.86, tz));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.28, 0.54, 0.82, 10), tx, 0.42, tz));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.3, 12, 9), tx - 0.28, 1.08, tz - 0.12));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.18, 0.04, 6, 10, Math.PI), tx - 0.53, 1.08, tz - 0.12, 0, 0, Math.PI * 0.5));
      bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.2, 10), tx + 0.3, 1.02, tz + 0.22));
      bm.add(matFabricSage, txGeo(new THREE.CylinderGeometry(0.45, 0.42, 0.52, 12), tx + 1.45, 0.26, tz + 0.75));
      addWallSign(rg, 'Carrot Tea', '', tx, 2.25, tz, 0, 1.9, 0.56, '#c66b46');
      cols.push({ x: def.centerX + tx, z: def.centerZ + tz, r: 1.28 });

      // Tea steam visual
      const teaG = new THREE.Group();
      teaG.position.set(tx + 0.3, 1.25, tz + 0.22);
      const steam = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), matGlass);
      const cupGlow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 8, 6)), matGold);
      cupGlow.position.y = -0.15;
      teaG.add(steam, cupGlow);
      teaG.visible = false;
      rg.add(teaG);
      activityVisuals.set('burrow_tea', { group: teaG, timer: 0, baseY: 1.25, persistent: true, floatAnim: true });

      // Collectible Golden Honey Drop
      addRoomTreasureGem(rg, bm, 'kitchen', 'burrow_treasure_kitchen', -6.2, 0, -3.2, 0xffcc33, 0xe88a12);
      cols.push({ x: def.centerX - 6.2, z: def.centerZ - 3.2, r: 0.65 });
    } else if (roomId === 'living_room') {
      buildRoomBase(def, rg, bm, cols, 2.8);
      const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.6, 30)), matRugHall);
      rug.rotation.x = -Math.PI * 0.5;
      rug.position.set(0, 0.025, 0.2);
      rg.add(rug);
      // Cozy Brick & Stone Cottage Fireplace on north wall
      {
        const lhz = -7.85;
        bm.add(matStoneDark, txGeo(new THREE.BoxGeometry(4.4, 0.26, 1.95), 0, 0.13, lhz + 0.35));
        bm.add(matBrickHearth, txGeo(new THREE.BoxGeometry(0.95, 2.0, 1.28), -1.35, 1.24, lhz));
        bm.add(matBrickHearth, txGeo(new THREE.BoxGeometry(0.95, 2.0, 1.28), 1.35, 1.24, lhz));
        bm.add(matBrickHearth, txGeo(new THREE.BoxGeometry(3.75, 0.56, 1.34), 0, 1.98, lhz + 0.03));
        bm.add(matStone, txGeo(new THREE.BoxGeometry(2.15, 0.24, 0.28), 0, 1.68, lhz + 0.65));
        bm.add(matFireboxDark, txGeo(new THREE.BoxGeometry(1.9, 1.46, 0.22), 0, 1.0, lhz - 0.48));
        bm.add(matFireboxDark, txGeo(new THREE.BoxGeometry(0.2, 1.46, 1.1), -0.88, 1.0, lhz));
        bm.add(matFireboxDark, txGeo(new THREE.BoxGeometry(0.2, 1.46, 1.1), 0.88, 1.0, lhz));
        bm.add(matStone, txGeo(new THREE.CylinderGeometry(0.92, 1.65, 5.8, 4), 0, 5.15, lhz - 0.1, 0, Math.PI * 0.25));
        bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(4.2, 0.24, 0.96), 0, 2.34, lhz + 0.42));
        for (const side of [-1, 1]) {
          bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.28, 8), side * 1.35, 2.6, lhz + 0.58));
          bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 7), side * 1.35, 2.86, lhz + 0.58));
          bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 6), side * 0.56, 0.54, lhz + 0.35));
          bm.add(matGold, txGeo(new THREE.SphereGeometry(0.075, 7, 6), side * 0.56, 0.82, lhz + 0.35));
        }
        bm.add(matEmberBed, txGeo(new THREE.SphereGeometry(0.62, 10, 7), 0, 0.36, lhz + 0.05, 0, 0, 0, 1.1, 0.26, 0.72));
        bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.12, 0.13, 1.32, 7), 0, 0.5, lhz + 0.12, 0, 0.22, Math.PI * 0.5));
        bm.add(matWoodDark, txGeo(new THREE.CylinderGeometry(0.11, 0.12, 1.18, 7), 0, 0.54, lhz - 0.1, 0, -0.25, Math.PI * 0.5));
        const lrFlames: Array<[number, number, number, number, number, THREE.Material, number]> = [
          [0, 0.94, lhz + 0.05, 0.38, 0.92, matFireDeep, 0.4],
          [-0.28, 0.84, lhz + 0.1, 0.24, 0.68, matFireGlow, 1.8],
          [0.26, 0.86, lhz + 0.08, 0.25, 0.72, matFireGlow, 3.1],
          [0.02, 0.82, lhz + 0.14, 0.22, 0.62, matFireCore, 2.2],
        ];
        for (const [fx, fy, fz, rad, fh, fMat, phase] of lrFlames) {
          const fl = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(rad, fh, 8)), fMat);
          fl.position.set(fx, fy, fz);
          rg.add(fl);
          animatedFlames.push({
            roomId: 'living_room',
            mesh: fl,
            baseY: fy,
            baseSx: 1,
            baseSy: 1,
            baseSz: 1,
            phase,
            speed: 8.4,
          });
        }
        cols.push({ x: def.centerX, z: def.centerZ - 7.6, r: 2.0 });
      }
      // Cozy curved plush sofa & round coffee table with open tea tray
      bm.add(matFabricSage, txGeo(new THREE.SphereGeometry(1.9, 14, 10), 0, 0.65, -2.5, 0, 0, 0, 1.65, 0.42, 0.68));
      bm.add(matFabricSage, txGeo(new THREE.SphereGeometry(1.85, 14, 10), 0, 1.3, -3.35, 0, 0, 0, 1.65, 0.55, 0.38));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.45, 9, 7), -1.4, 1.15, -2.7));
      bm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(0.42, 9, 7), 1.4, 1.15, -2.7));
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 18), 0, 0.62, 0.2));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.3, 0.42, 0.6, 10), 0, 0.3, 0.2));
      bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.55, 0.52, 0.05, 14), 0, 0.72, 0.2));
      bm.add(matFabricCoral, txGeo(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 8), -0.18, 0.84, 0.18));
      bm.add(matFabricSky, txGeo(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 8), 0.18, 0.84, 0.24));
      cols.push({ x: def.centerX, z: def.centerZ - 2.6, r: 2.1 });
      cols.push({ x: def.centerX, z: def.centerZ + 0.2, r: 1.35 });

      // Sculpted 3D Brass-Horn Vinyl Gramophone on walnut cabinet (activity 'burrow_gramophone' at +5.2, -3.2)
      const gx = 5.2, gz = -3.2;
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(1.45, 1.05, 1.15), gx, 0.525, gz, 0, -0.5));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(1.56, 0.12, 1.24), gx, 1.08, gz, 0, -0.5));
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(0.76, 0.28, 0.76), gx, 1.28, gz, 0, -0.5));
      // Flared golden brass phonograph horn
      bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.05, 0.07, 0.46, 8), gx + 0.18, 1.56, gz - 0.12, 0.25, -0.5, 0.25));
      bm.add(matGold, txGeo(new THREE.ConeGeometry(0.46, 0.78, 14, 1, true), gx - 0.02, 1.98, gz + 0.06, Math.PI * 0.56, -0.45, -0.15));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.44, 0.045, 7, 16), gx - 0.22, 2.04, gz + 0.36, 0.12, -0.45, 0));
      // Spinning 3D black vinyl record on turntable
      const vinylDisc = new THREE.Group();
      vinylDisc.position.set(gx, 1.44, gz);
      const discMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 18)), matIron);
      const labelMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.038, 12)), matFabricCoral);
      vinylDisc.add(discMesh, labelMesh);
      rg.add(vinylDisc);
      animatedRoomProps.push({ roomId: 'living_room', obj: vinylDisc, kind: 'spin', baseX: gx, baseY: 1.44, baseZ: gz, phase: 0 });
      addWallSign(rg, 'Brass Gramophone', '', gx, 2.85, gz, -0.5, 2.2, 0.56, '#c4965a');
      cols.push({ x: def.centerX + gx, z: def.centerZ + gz, r: 1.05 });

      const gramNotes = new THREE.Group();
      gramNotes.position.set(gx, 2.35, gz);
      [-0.4, 0, 0.42].forEach((ox, i) => {
        const note = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), i === 1 ? matGold : matFabricSky);
        note.position.set(ox, i * 0.2, (i - 1) * 0.15);
        gramNotes.add(note);
      });
      gramNotes.visible = false;
      rg.add(gramNotes);
      activityVisuals.set('burrow_gramophone', { group: gramNotes, timer: 0, baseY: 2.35, persistent: false, floatAnim: true });

      // Collectible Fireside Ruby Acorn
      addRoomTreasureGem(rg, bm, 'living_room', 'burrow_treasure_living', -6.8, 0, -2.6, 0xff4d6d, 0xc81d45);
      cols.push({ x: def.centerX - 6.8, z: def.centerZ - 2.6, r: 0.65 });
    } else if (roomId === 'sunroom') {
      // Lush Botanical Conservatory & Butterfly Atrium!
      buildRoomBase(def, rg, bm, cols, 4.6);
      // Graceful arched greenhouse ribs curving up to the skylight
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        addTwistingRoot(
          bm,
          [
            [Math.sin(a) * 9.8, 0.2, Math.cos(a) * 9.8],
            [Math.sin(a) * 9.2, 4.4, Math.cos(a) * 9.2],
            [Math.sin(a) * 4.4, 9.5, Math.cos(a) * 4.4],
          ],
          0.22,
          10,
        );
      }
      // Stepping stone garden path circling the conservatory
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        bm.add(matStone, txGeo(new THREE.CylinderGeometry(0.62, 0.68, 0.06, 10), Math.sin(a) * 4.6, 0.03, Math.cos(a) * 4.6 - 0.6));
      }
      // Sculpted Dewdrop Fountain & Golden Orchid Bed centerpiece (activity 'burrow_sunroom_water')
      bm.add(matStone, txGeo(new THREE.TorusGeometry(2.15, 0.36, 10, 24), 0, 0.44, -1.2, Math.PI * 0.5));
      const poolWaterMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x5ad4e8, roughness: 0.12, metalness: 0.18, emissive: 0x1a6878, emissiveIntensity: 0.35 }),
      );
      const fountainPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(1.95, 22)), poolWaterMat);
      fountainPool.rotation.x = -Math.PI * 0.5;
      fountainPool.position.set(0, 0.48, -1.2);
      rg.add(fountainPool);
      // Tiered orchid island inside fountain + golden crystal arch
      bm.add(matStoneDark, txGeo(new THREE.CylinderGeometry(0.95, 1.15, 0.62, 14), 0, 0.62, -1.2));
      bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.92, 10, 8), -0.42, 1.08, -1.35));
      bm.add(matLeafDark, txGeo(new THREE.SphereGeometry(0.84, 10, 8), 0.48, 1.02, -1.05));
      // Blooming golden & coral orchids
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        bm.add(i % 2 === 0 ? matGold : matFabricCoral, txGeo(new THREE.SphereGeometry(0.24, 9, 7), Math.cos(a) * 0.55, 1.56 + (i % 2) * 0.18, -1.2 + Math.sin(a) * 0.55));
      }
      bm.add(matGold, txGeo(new THREE.TorusGeometry(1.45, 0.08, 7, 22, Math.PI), 0, 1.4, -1.2));
      addWallSign(rg, 'Golden Dewdrop Orchids', '', 0, 3.25, -1.2, 0, 2.65, 0.58, '#4e9b62');
      cols.push({ x: def.centerX, z: def.centerZ - 1.2, r: 2.25 });

      const orchidSparkle = new THREE.Group();
      orchidSparkle.position.set(0, 2.15, -1.2);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.18, 0)), i % 2 === 0 ? matGold : matFabricButter);
        p.position.set(Math.cos(a) * 0.85, (i % 2) * 0.25, Math.sin(a) * 0.85);
        orchidSparkle.add(p);
      }
      orchidSparkle.visible = false;
      rg.add(orchidSparkle);
      activityVisuals.set('burrow_sunroom_water', { group: orchidSparkle, timer: 0, baseY: 2.15, persistent: false, floatAnim: true });

      // Butterfly Perch Pedestal (activity 'burrow_sunroom_butterflies' at +5.4, -1.2)
      const bpx = 5.4, bpz = -1.2;
      bm.add(matStone, txGeo(new THREE.CylinderGeometry(0.65, 0.82, 1.1, 14), bpx, 0.55, bpz));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.68, 0.07, 7, 18), bpx, 1.14, bpz, Math.PI * 0.5));
      bm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(0.28, 9, 7), bpx, 1.32, bpz));
      bm.add(matGrass, txGeo(new THREE.ConeGeometry(0.32, 0.45, 7), bpx - 0.3, 1.28, bpz + 0.15, 0, 0, 0.5));
      bm.add(matGrass, txGeo(new THREE.ConeGeometry(0.32, 0.45, 7), bpx + 0.3, 1.28, bpz - 0.15, 0, 0, -0.5));
      addWallSign(rg, 'Butterfly Perch', '', bpx, 2.45, bpz, -Math.PI * 0.35, 2.1, 0.56, '#4e9b62');
      cols.push({ x: def.centerX + bpx, z: def.centerZ + bpz, r: 0.92 });

      const bfBurst = new THREE.Group();
      bfBurst.position.set(bpx, 2.0, bpz);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const m = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.15, 0)), i % 2 === 0 ? matFabricSky : matFabricButter);
        m.position.set(Math.cos(a) * 0.55, i * 0.12, Math.sin(a) * 0.55);
        bfBurst.add(m);
      }
      bfBurst.visible = false;
      rg.add(bfBurst);
      activityVisuals.set('burrow_sunroom_butterflies', { group: bfBurst, timer: 0, baseY: 2.0, persistent: false, floatAnim: true });

      // 6 Animated Conservatory Butterflies fluttering joyfully around the dome!
      const bfMats = [matFabricCoral, matFabricSky, matFabricButter, matFabricPlum, matGold, matMushroomMint];
      for (let i = 0; i < 6; i++) {
        const bfG = new THREE.Group();
        const wMat = bfMats[i % bfMats.length];
        const wingL = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.24, 8)), wMat);
        wingL.position.set(-0.18, 0, 0);
        wingL.rotation.y = 0.45;
        const wingR = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.24, 8)), wMat);
        wingR.position.set(0.18, 0, 0);
        wingR.rotation.y = -0.45;
        const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.035, 0.18, 4, 6)), matWoodDark);
        body.rotation.x = Math.PI * 0.5;
        bfG.add(wingL, wingR, body);
        const orbitR = 2.6 + (i % 3) * 1.45;
        const startY = 2.1 + (i % 3) * 0.95;
        bfG.position.set(Math.cos(i) * orbitR, startY, -1.0 + Math.sin(i) * orbitR);
        rg.add(bfG);
        animatedRoomProps.push({
          roomId: 'sunroom',
          obj: bfG,
          kind: 'butterfly',
          baseX: 0,
          baseY: startY,
          baseZ: -1.0,
          phase: i * 1.15,
          radius: orbitR,
        });
      }

      // Cedar greenhouse potting benches, glass cloche bell jars & hanging ivy baskets!
      for (const side of [-1, 1]) {
        const px = side * 6.4;
        const pz = -4.2;
        bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(2.6, 0.14, 1.1), px, 0.92, pz, 0, side * -0.42));
        bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(0.18, 0.9, 0.9), px - 1.0, 0.45, pz, 0, side * -0.42));
        bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(0.18, 0.9, 0.9), px + 1.0, 0.45, pz, 0, side * -0.42));
        // Terracotta pots + glowing crystal cloche
        bm.add(matBrick, txGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.42, 10), px - 0.55, 1.2, pz));
        bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.36, 9, 7), px - 0.55, 1.56, pz));
        bm.add(matBrick, txGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.36, 10), px + 0.55, 1.16, pz));
        bm.add(side < 0 ? matFabricSky : matFabricCoral, txGeo(new THREE.SphereGeometry(0.24, 8, 6), px + 0.55, 1.52, pz));
        const cloche = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), matGlass);
        cloche.position.set(px + 0.55, 1.32, pz);
        rg.add(cloche);
        cols.push({ x: def.centerX + px, z: def.centerZ + pz, r: 1.45 });
      }
      // Hanging floral baskets around dome
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.35;
        const hx = Math.sin(a) * 5.8;
        const hz = Math.cos(a) * 5.8;
        bm.add(matWoodDark, txGeo(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5), hx, 6.2, hz));
        bm.add(matWoodWarm, txGeo(new THREE.SphereGeometry(0.52, 10, 8, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), hx, 5.15, hz));
        bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.62, 10, 8), hx, 5.25, hz, 0, 0, 0, 1.1, 0.65, 1.1));
        bm.add(i % 2 === 0 ? matFabricCoral : matFabricButter, txGeo(new THREE.SphereGeometry(0.22, 8, 6), hx + 0.25, 5.5, hz));
      }

      // Collectible Sunbeam Emerald Seed
      addRoomTreasureGem(rg, bm, 'sunroom', 'burrow_treasure_sunroom', -5.6, 0, -5.0, 0x4ef08c, 0x1aa852);
      cols.push({ x: def.centerX - 5.6, z: def.centerZ - 5.0, r: 0.65 });
    } else if (roomId === 'library') {
      buildRoomBase(def, rg, bm, cols, 2.9);
      const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.3, 28)), matRugHall);
      rug.rotation.x = -Math.PI * 0.5;
      rug.position.y = 0.025;
      rg.add(rug);
      // Curved perimeter wooden bookcases sweeping along the back -Z wall facing the entrance!
      const bColors = [matFabricCoral, matFabricSage, matFabricSky, matFabricButter, matFabricPlum];
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * 0.14 + (i / 4) * Math.PI * 0.72;
        const bx = Math.cos(a) * 8.4;
        const bz = -Math.sin(a) * 8.4;
        const yaw = Math.atan2(-bx, -bz);
        bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(2.8, 3.8, 0.75), bx, 1.9, bz, 0, yaw));
        for (let row = 0; row < 3; row++) {
          for (let b = -2; b <= 2; b++) {
            const cMat = bColors[(i + row + b + 10) % bColors.length];
            const ox = Math.cos(yaw) * b * 0.44 + Math.sin(yaw) * 0.28;
            const oz = -Math.sin(yaw) * b * 0.44 + Math.cos(yaw) * 0.28;
            bm.add(cMat, txGeo(new THREE.BoxGeometry(0.32, 0.64, 0.46), bx + ox, 0.95 + row * 1.05, bz + oz, 0, yaw));
          }
          bm.add(
            matWoodLight,
            txGeo(
              new THREE.BoxGeometry(2.65, 0.1, 0.56),
              bx + Math.sin(yaw) * 0.22,
              0.6 + row * 1.05,
              bz + Math.cos(yaw) * 0.22,
              0,
              yaw,
            ),
          );
        }
        cols.push({ x: def.centerX + bx, z: def.centerZ + bz, r: 1.45 });
      }
      // Leaning wooden library ladder against the center-left bookcase
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.8, 7), -3.5, 1.85, -7.2, 0.22, 0.45, 0));
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.05, 0.05, 3.8, 7), -2.85, 1.85, -7.5, 0.22, 0.45, 0));
      for (let r = 0; r < 6; r++) {
        bm.add(matWoodLight, txGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 6), -3.18, 0.45 + r * 0.58, -7.35 + (5 - r) * 0.1, 0, 0.45, Math.PI * 0.5));
      }

      // Cozy reading armchair & brass banker's lamp on the west side
      bm.add(matFabricPlum, txGeo(new THREE.BoxGeometry(1.55, 0.55, 1.45), -5.6, 0.42, -1.6, 0, 0.65));
      bm.add(matFabricPlum, txGeo(new THREE.BoxGeometry(1.55, 1.15, 0.36), -6.05, 1.1, -1.95, 0, 0.65));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.36, 9, 7), -5.65, 0.86, -1.65));
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.55, 0.62, 0.78, 12), -4.5, 0.39, -3.1));
      bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.06, 0.16, 0.42, 8), -4.5, 0.98, -3.1));
      bm.add(matFabricSage, txGeo(new THREE.ConeGeometry(0.32, 0.26, 10), -4.5, 1.26, -3.1));
      cols.push({ x: def.centerX - 5.6, z: def.centerZ - 1.6, r: 1.25 });

      // Center pedestal with Interactive Spinning Brass Astrolabe Globe (activity 'burrow_library_globe')
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.85, 1.08, 1.0, 16), 0, 0.5, -1.0));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.88, 0.065, 7, 20), 0, 1.02, -1.0, Math.PI * 0.5));
      const globeGroup = new THREE.Group();
      globeGroup.position.set(0, 1.88, -1.0);
      const globeSphere = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.68, 16, 12)), matFabricSky);
      const ringA = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.84, 0.055, 8, 22)), matGold);
      ringA.rotation.set(0.45, 0, 0.35);
      const ringB = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.04, 7, 22)), matCopper);
      ringB.rotation.set(-0.55, 0.4, 0);
      globeGroup.add(globeSphere, ringA, ringB);
      rg.add(globeGroup);
      animatedRoomProps.push({ roomId: 'library', obj: globeGroup, kind: 'spin', baseX: 0, baseY: 1.88, baseZ: -1.0, phase: 0 });
      addWallSign(rg, 'Astrolabe Globe', '', 0, 3.2, -1.0, 0, 2.2, 0.56, '#7a5a8c');
      cols.push({ x: def.centerX, z: def.centerZ - 1.0, r: 1.1 });

      const globeSparkle = new THREE.Group();
      globeSparkle.position.set(0, 2.5, -1.0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const st = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), matGold);
        st.position.set(Math.cos(a) * 0.75, (i % 2) * 0.2, Math.sin(a) * 0.75);
        globeSparkle.add(st);
      }
      globeSparkle.visible = false;
      rg.add(globeSparkle);
      activityVisuals.set('burrow_library_globe', { group: globeSparkle, timer: 0, baseY: 2.5, persistent: false, floatAnim: true });

      // Collectible Starlight Bookmark Crystal
      addRoomTreasureGem(rg, bm, 'library', 'burrow_treasure_library', 6.4, 0, -1.6, 0xc996ff, 0x7b3fe4);
      cols.push({ x: def.centerX + 6.4, z: def.centerZ - 1.6, r: 0.65 });
    } else if (roomId === 'craft_studio') {
      buildRoomBase(def, rg, bm, cols, 3.0);
      const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.2, 28)), matRugCozy);
      rug.rotation.x = -Math.PI * 0.5;
      rug.position.set(0, 0.025, -0.5);
      rg.add(rug);
      // Detailed Maker's Workbench (activity 'burrow_craft_bench' -> launches Craft Studio Mini-Game!)
      bm.add(matWoodLight, txGeo(new THREE.BoxGeometry(4.1, 0.22, 1.75), -2.0, 0.96, -3.4, 0, 0.25));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.26, 0.92, 1.5), -3.5, 0.46, -2.95, 0, 0.25));
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.26, 0.92, 1.5), -0.5, 0.46, -3.85, 0, 0.25));
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(3.2, 0.14, 0.3), -2.0, 0.26, -3.4, 0, 0.25));
      // Bench pegboard backsplash + glowing paint jars & carving mallet
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(3.6, 1.45, 0.14), -2.2, 1.75, -4.15, 0, 0.25));
      bm.add(matGold, txGeo(new THREE.BoxGeometry(3.45, 0.08, 0.34), -2.15, 1.65, -4.02, 0, 0.25));
      bm.add(matFabricCoral, txGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.42, 10), -2.9, 1.26, -3.15));
      bm.add(matFabricSky, txGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 10), -2.3, 1.29, -3.35));
      bm.add(matFabricButter, txGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 10), -1.7, 1.24, -3.52));
      bm.add(matFabricSage, txGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.44, 10), -1.1, 1.27, -3.7));
      // Carved miniature carrot sculpture in progress on the bench
      bm.add(matCopper, txGeo(new THREE.ConeGeometry(0.18, 0.56, 10), -1.9, 1.28, -2.95, 0.3, 0.2, 1.25));
      addWallSign(rg, 'Craft Workshop', 'Create & Win Decor!', -2.0, 3.0, -3.85, 0.25, 2.85, 0.78, '#d97a4a');
      cols.push({ x: def.centerX - 2.0, z: def.centerZ - 3.4, r: 1.85 });

      // Painter's easel & bright sunny canvas
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.16, 2.8, 0.16), 2.3, 1.35, -3.0, -0.2, -0.35));
      bm.add(matCream, txGeo(new THREE.BoxGeometry(1.65, 1.3, 0.12), 2.3, 1.85, -2.85, -0.15, -0.35));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.32, 9, 7), 2.3, 1.9, -2.75));
      bm.add(matFabricSage, txGeo(new THREE.BoxGeometry(1.4, 0.35, 0.08), 2.3, 1.42, -2.78, -0.15, -0.35));
      cols.push({ x: def.centerX + 2.3, z: def.centerZ - 3.0, r: 1.1 });

      // Spinning Potter's Wheel & ceramic clay vase in center!
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.75, 0.92, 0.56, 14), 0, 0.28, -0.4));
      const potterWheel = new THREE.Group();
      potterWheel.position.set(0, 0.6, -0.4);
      const wheelDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.86, 0.86, 0.08, 18)), matStone);
      const vaseBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 12, 9)), matCopper);
      vaseBody.scale.set(1, 0.92, 1);
      vaseBody.position.y = 0.36;
      const vaseRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.07, 7, 14)), matFabricCoral);
      vaseRim.rotation.x = Math.PI * 0.5;
      vaseRim.position.y = 0.72;
      potterWheel.add(wheelDisc, vaseBody, vaseRim);
      rg.add(potterWheel);
      animatedRoomProps.push({ roomId: 'craft_studio', obj: potterWheel, kind: 'spin', baseX: 0, baseY: 0.6, baseZ: -0.4, phase: 0.8 });
      cols.push({ x: def.centerX, z: def.centerZ - 0.4, r: 1.05 });

      // Warm ceramic kiln on west perimeter
      bm.add(matBrickHearth, txGeo(new THREE.CylinderGeometry(1.05, 1.25, 2.2, 12), -6.2, 1.1, -0.6));
      bm.add(matBrickHearth, txGeo(new THREE.SphereGeometry(1.05, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), -6.2, 2.2, -0.6));
      const kilnGlow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.42, 12)), matFireGlow);
      kilnGlow.position.set(-5.1, 1.15, -0.6);
      kilnGlow.rotation.y = Math.PI * 0.5;
      rg.add(kilnGlow);
      cols.push({ x: def.centerX - 6.2, z: def.centerZ - 0.6, r: 1.35 });

      // Overhead cheerful ribbon bunting connected cleanly on a curved cord ring!
      bm.add(matWoodBark, txGeo(new THREE.TorusGeometry(5.6, 0.045, 6, 32), 0, 5.45, 0, Math.PI * 0.5));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const cMat = i % 3 === 0 ? matFabricCoral : i % 3 === 1 ? matFabricButter : matFabricSky;
        bm.add(cMat, txGeo(new THREE.ConeGeometry(0.32, 0.58, 6), Math.cos(a) * 5.6, 5.14, Math.sin(a) * 5.6, Math.PI));
      }

      // Collectible Prism Paint Crystal
      addRoomTreasureGem(rg, bm, 'craft_studio', 'burrow_treasure_craft', 6.6, 0, -2.2, 0xff80c8, 0xd82888);
      cols.push({ x: def.centerX + 6.6, z: def.centerZ - 2.2, r: 0.65 });
    } else if (roomId === 'trophy_room') {
      buildRoomBase(def, rg, bm, cols, 3.0);
      const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.5, 28)), matRugCozy);
      rug.rotation.x = -Math.PI * 0.5;
      rug.position.y = 0.025;
      rg.add(rug);
      // Center hero golden carrot trophy pedestal (with 3 lush leafy fronds!)
      bm.add(matStone, txGeo(new THREE.CylinderGeometry(1.4, 1.65, 1.15, 18), 0, 0.58, -1.0));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(1.35, 0.12, 8, 24), 0, 1.16, -1.0, Math.PI * 0.5));
      bm.add(matGold, txGeo(new THREE.ConeGeometry(0.55, 1.7, 14), 0, 2.25, -1.0, Math.PI));
      bm.add(matLeafDark, txGeo(new THREE.ConeGeometry(0.24, 0.95, 8), 0, 3.35, -1.0));
      bm.add(matGrass, txGeo(new THREE.ConeGeometry(0.2, 0.82, 8), -0.32, 3.25, -1.0, 0, 0, 0.48));
      bm.add(matGrass, txGeo(new THREE.ConeGeometry(0.2, 0.82, 8), 0.32, 3.25, -1.0, 0, 0, -0.48));
      cols.push({ x: def.centerX, z: def.centerZ - 1.0, r: 1.7 });

      // Ornate Golden Victory Bell on arched brass stand (activity 'burrow_trophy_bell' at 0, +1.2)
      bm.add(matWoodDark, txGeo(new THREE.BoxGeometry(1.5, 0.24, 0.72), 0, 0.12, 1.55));
      bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.95, 8), -0.58, 1.12, 1.55));
      bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.95, 8), 0.58, 1.12, 1.55));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.58, 0.07, 7, 16, Math.PI), 0, 2.08, 1.55));
      const bellGroup = new THREE.Group();
      bellGroup.position.set(0, 2.38, 1.55);
      const bellBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 0.56, 14)), matGold);
      bellBody.position.y = -0.38;
      const bellClapper = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), matCopper);
      bellClapper.position.y = -0.68;
      bellGroup.add(bellBody, bellClapper);
      rg.add(bellGroup);
      animatedRoomProps.push({ roomId: 'trophy_room', obj: bellGroup, kind: 'sway', baseX: 0, baseY: 2.38, baseZ: 1.55, phase: 0.2 });
      addWallSign(rg, 'Golden Victory Bell', '', 0, 3.15, 1.55, 0, 2.4, 0.56, '#c79338');
      cols.push({ x: def.centerX, z: def.centerZ + 1.55, r: 0.85 });

      const bellBurst = new THREE.Group();
      bellBurst.position.set(0, 2.55, 1.55);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const ring = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), matGold);
        ring.position.set(Math.cos(a) * 0.65, (i % 2) * 0.2, Math.sin(a) * 0.65);
        bellBurst.add(ring);
      }
      bellBurst.visible = false;
      rg.add(bellBurst);
      activityVisuals.set('burrow_trophy_bell', { group: bellBurst, timer: 0, baseY: 2.55, persistent: false, floatAnim: true });

      // 4 curved display pedestals around the gallery
      for (let i = 0; i < 4; i++) {
        const a = Math.PI * 0.65 + (i / 3) * Math.PI * 0.7;
        const px = Math.cos(a) * 6.8;
        const pz = -Math.sin(a) * 6.8;
        bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.75, 0.92, 1.1, 14), px, 0.55, pz));
        bm.add(matGold, txGeo(new THREE.OctahedronGeometry(0.48, 0), px, 1.65, pz));
        cols.push({ x: def.centerX + px, z: def.centerZ + pz, r: 0.95 });
      }

      // Collectible Gilded Laurel Gem
      addRoomTreasureGem(rg, bm, 'trophy_room', 'burrow_treasure_trophy', -6.6, 0, -4.4, 0xffe45c, 0xd49b12);
      cols.push({ x: def.centerX - 6.6, z: def.centerZ - 4.4, r: 0.65 });
    } else if (roomId === 'treehouse_loft') {
      // Sunlit canopy dome + giant living tree trunk + GUARDRAILED SPIRAL STAIRCASE up to furnished Canopy Loft Deck!
      const dome = new THREE.Mesh(
        trackGeo(createCurvedDomeShell(def.radiusX + 0.35, def.radiusZ + 0.35, def.height, 40, 14, 0.32)),
        wallMats.get('treehouse_loft')!,
      );
      rg.add(dome);
      const lowerFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(def.radiusX + 0.4, 36)), floorMats.get('treehouse_loft')!);
      lowerFloor.rotation.x = -Math.PI * 0.5;
      rg.add(lowerFloor);
      // Warm ground rug near entrance
      const lowRug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.4, 24)), matRugCozy);
      lowRug.rotation.x = -Math.PI * 0.5;
      lowRug.position.set(-2.4, 0.025, 4.2);
      rg.add(lowRug);

      // Panoramic sunlit canopy windows ringing the upper loft level!
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const wx = Math.sin(a) * (def.radiusX - 0.55);
        const wz = Math.cos(a) * (def.radiusZ - 0.55);
        const win = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(2.1, 16)), matCanopyGlow);
        win.position.set(wx, LOFT_FLOOR_Y + 2.8, wz);
        win.rotation.y = a + Math.PI;
        rg.add(win);
        bm.add(matWoodBark, txGeo(new THREE.TorusGeometry(2.1, 0.2, 8, 18), wx, LOFT_FLOOR_Y + 2.8, wz, 0, a + Math.PI));
      }
      addRoundSkylight(rg, bm, 0, 0, def.height - 0.15, 3.6, 7.0, matWoodBark);

      // Massive central living tree trunk soaring from floor into canopy dome with gnarled roots
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(1.55, 1.98, def.height + 0.6, 16), 0, def.height * 0.5, 0));
      cols.push({ x: def.centerX, z: def.centerZ, r: 1.95 });

      // Wide, sturdy, GUARDRAILED SPIRAL STAIRCASE using unified navAng convention (x = sin(a)*r, z = cos(a)*r)!
      const steps = 20;
      const midR = (LOFT_STAIR_INNER_R + LOFT_STAIR_OUTER_R) * 0.5;
      const treadWidth = LOFT_STAIR_OUTER_R - LOFT_STAIR_INNER_R + 0.35;
      const stairRailPts: THREE.Vector3[] = [];
      const stairMidPts: THREE.Vector3[] = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const a = LOFT_STAIR_START_ANGLE + t * LOFT_STAIR_SPAN;
        const y = t * LOFT_FLOOR_Y;
        const railR = LOFT_STAIR_OUTER_R - 0.08;
        stairRailPts.push(new THREE.Vector3(Math.sin(a) * railR, y + 1.08, Math.cos(a) * railR));
        stairMidPts.push(new THREE.Vector3(Math.sin(a) * railR, y + 0.56, Math.cos(a) * railR));
        if (s < steps) {
          const ts = (s + 0.5) / steps;
          const sa = LOFT_STAIR_START_ANGLE + ts * LOFT_STAIR_SPAN;
          const sy = ts * LOFT_FLOOR_Y;
          const sx = Math.sin(sa) * midR;
          const sz = Math.cos(sa) * midR;
          // Overlapping thick wooden tread + solid underside riser panel so nothing looks floating!
          bm.add(
            matWoodWarm,
            txGeo(new THREE.BoxGeometry(treadWidth, 0.26, 1.12), sx, sy - 0.13, sz, 0, sa + Math.PI * 0.5),
          );
          if (sy > 0.35) {
            bm.add(
              matWoodDark,
              txGeo(new THREE.BoxGeometry(treadWidth - 0.25, sy - 0.18, 0.34), sx, (sy - 0.18) * 0.5, sz, 0, sa + Math.PI * 0.5),
            );
          }
          // Vertical outer safety balusters on every step + glowing lantern newel posts every 4 steps
          const bx = Math.sin(sa) * railR;
          const bz = Math.cos(sa) * railR;
          bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.065, 0.075, 1.12, 6), bx, sy + 0.52, bz));
          if (s % 4 === 0 || s === steps - 1) {
            bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.28, 7), bx, sy + 0.62, bz));
            bm.add(matLanternGlow, txGeo(new THREE.SphereGeometry(0.16, 7, 6), bx, sy + 1.32, bz));
          }
        }
      }
      // Continuous smooth curved wooden outer handrail + mid safety rail along the entire staircase!
      bm.add(matWoodBark, prepGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stairRailPts), 32, 0.11, 7, false)));
      bm.add(matWoodWarm, prepGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stairMidPts), 32, 0.065, 6, false)));

      // Upper Canopy Loft Deck built directly in unified (sin(a)*r, cos(a)*r) coordinates!
      const outerR = def.radiusX - 0.3;
      const innerR = LOFT_STAIR_OUTER_R - 0.05;
      const deckShape = new THREE.Shape();
      const segs = 36;
      for (let i = 0; i <= segs; i++) {
        const a = LOFT_DECK_START_ANGLE + (i / segs) * (LOFT_DECK_END_ANGLE - LOFT_DECK_START_ANGLE);
        const px = Math.sin(a) * outerR;
        const py = Math.cos(a) * outerR;
        if (i === 0) deckShape.moveTo(px, py);
        else deckShape.lineTo(px, py);
      }
      for (let i = segs; i >= 0; i--) {
        const a = LOFT_DECK_START_ANGLE + (i / segs) * (LOFT_DECK_END_ANGLE - LOFT_DECK_START_ANGLE);
        // Extend inner radius inward to meet the top of the stairs cleanly across 2.42..2.86!
        const rIn = a <= 2.86 ? LOFT_STAIR_INNER_R - 0.1 : innerR;
        deckShape.lineTo(Math.sin(a) * rIn, Math.cos(a) * rIn);
      }
      deckShape.closePath();
      const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.36, bevelEnabled: false });
      deckGeo.rotateX(Math.PI * 0.5);
      bm.add(matWoodWarm, txGeo(deckGeo, 0, LOFT_FLOOR_Y, 0));

      // Sturdy timber support posts under the canopy deck perimeter
      for (const a of [2.6, 3.3, 4.1, 4.8, 5.42]) {
        const px = Math.sin(a) * (outerR - 1.1);
        const pz = Math.cos(a) * (outerR - 1.1);
        bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.18, 0.24, LOFT_FLOOR_Y, 8), px, LOFT_FLOOR_Y * 0.5, pz));
      }

      // FULL SAFETY RAILINGS along the ENTIRE open inner balcony edge (a = 2.86..5.52) AND both open deck ends!
      const balRailStart = 2.86;
      const balRailEnd = LOFT_DECK_END_ANGLE;
      const balTopPts: THREE.Vector3[] = [];
      const balMidPts: THREE.Vector3[] = [];
      const balSegs = 24;
      for (let i = 0; i <= balSegs; i++) {
        const a = balRailStart + (i / balSegs) * (balRailEnd - balRailStart);
        const rx = Math.sin(a) * (innerR + 0.12);
        const rz = Math.cos(a) * (innerR + 0.12);
        balTopPts.push(new THREE.Vector3(rx, LOFT_FLOOR_Y + 1.12, rz));
        balMidPts.push(new THREE.Vector3(rx, LOFT_FLOOR_Y + 0.56, rz));
        bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.065, 0.075, 1.12, 6), rx, LOFT_FLOOR_Y + 0.56, rz));
        if (i % 6 === 0 || i === balSegs) {
          bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.28, 7), rx, LOFT_FLOOR_Y + 0.64, rz));
          bm.add(matLanternGlow, txGeo(new THREE.SphereGeometry(0.16, 7, 6), rx, LOFT_FLOOR_Y + 1.34, rz));
        }
      }
      bm.add(matWoodBark, prepGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(balTopPts), 28, 0.11, 7, false)));
      bm.add(matWoodWarm, prepGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(balMidPts), 28, 0.065, 6, false)));

      // End safety railings closing BOTH radial ends of the canopy deck (a = LOFT_DECK_START_ANGLE & LOFT_DECK_END_ANGLE)
      for (const endA of [LOFT_DECK_START_ANGLE, LOFT_DECK_END_ANGLE]) {
        const rStart = innerR + 0.12;
        const rEnd = outerR - 0.15;
        const p0 = new THREE.Vector3(Math.sin(endA) * rStart, LOFT_FLOOR_Y + 1.12, Math.cos(endA) * rStart);
        const p1 = new THREE.Vector3(Math.sin(endA) * rEnd, LOFT_FLOOR_Y + 1.12, Math.cos(endA) * rEnd);
        bm.add(matWoodBark, prepGeo(new THREE.TubeGeometry(new THREE.LineCurve3(p0, p1), 4, 0.11, 7, false)));
        const m0 = new THREE.Vector3(p0.x, LOFT_FLOOR_Y + 0.56, p0.z);
        const m1 = new THREE.Vector3(p1.x, LOFT_FLOOR_Y + 0.56, p1.z);
        bm.add(matWoodWarm, prepGeo(new THREE.TubeGeometry(new THREE.LineCurve3(m0, m1), 4, 0.065, 6, false)));
        for (let k = 1; k <= 6; k++) {
          const rk = rStart + (k / 7) * (rEnd - rStart);
          bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.065, 0.075, 1.12, 6), Math.sin(endA) * rk, LOFT_FLOOR_Y + 0.56, Math.cos(endA) * rk));
        }
      }

      // UPSTAIRS FURNISHINGS & ACTIVITIES (y = LOFT_FLOOR_Y = 3.2):
      // 1. Sculpted Brass Treetop Spyglass on Tripod (activity 'burrow_loft_spyglass' at -1.6, 3.2, -7.0)
      const spx = -1.6, spz = -7.0;
      for (let leg = 0; leg < 3; leg++) {
        const la = (leg / 3) * Math.PI * 2 + 0.3;
        bm.add(matWoodDark, txGeo(new THREE.CylinderGeometry(0.04, 0.05, 1.38, 6), spx + Math.cos(la) * 0.28, LOFT_FLOOR_Y + 0.65, spz + Math.sin(la) * 0.28, Math.sin(la) * 0.26, 0, -Math.cos(la) * 0.26));
      }
      bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.11, 0.16, 1.35, 12), spx, LOFT_FLOOR_Y + 1.48, spz - 0.15, Math.PI * 0.42, 0.15, 0));
      bm.add(matCopper, txGeo(new THREE.TorusGeometry(0.165, 0.03, 6, 14), spx - 0.08, LOFT_FLOOR_Y + 1.65, spz - 0.72, 0.25, 0.15, 0));
      addWallSign(rg, 'Treetop Spyglass', '', spx, LOFT_FLOOR_Y + 2.65, spz, 0.2, 2.2, 0.56, '#5f8f47');
      const spySparkle = new THREE.Group();
      spySparkle.position.set(spx, LOFT_FLOOR_Y + 2.0, spz);
      for (let i = 0; i < 3; i++) {
        const st = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), matGold);
        st.position.set((i - 1) * 0.42, i * 0.15, 0);
        spySparkle.add(st);
      }
      spySparkle.visible = false;
      rg.add(spySparkle);
      activityVisuals.set('burrow_loft_spyglass', { group: spySparkle, timer: 0, baseY: LOFT_FLOOR_Y + 2.0, persistent: false, floatAnim: true });

      // 2. Canopy Wind-Chime Arch & Swaying Brass Chimes (activity 'burrow_loft_chimes' at -6.8, 3.2, -1.6)
      const chx = -6.8, chz = -1.6;
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.1, 0.14, 2.6, 8), chx, LOFT_FLOOR_Y + 1.3, chz));
      bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(1.4, 0.14, 0.14), chx + 0.42, LOFT_FLOOR_Y + 2.52, chz, 0, 0.25));
      const chimeG = new THREE.Group();
      chimeG.position.set(chx + 0.65, LOFT_FLOOR_Y + 2.48, chz);
      for (let c = 0; c < 5; c++) {
        const ca = (c / 5) * Math.PI * 2;
        const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.55 + (c % 3) * 0.16, 7)), c % 2 === 0 ? matGold : matCopper);
        tube.position.set(Math.cos(ca) * 0.22, -0.45, Math.sin(ca) * 0.22);
        chimeG.add(tube);
      }
      rg.add(chimeG);
      animatedRoomProps.push({ roomId: 'treehouse_loft', obj: chimeG, kind: 'sway', baseX: chx + 0.65, baseY: LOFT_FLOOR_Y + 2.48, baseZ: chz, phase: 1.1 });
      addWallSign(rg, 'Canopy Wind Bells', '', chx + 0.3, LOFT_FLOOR_Y + 3.15, chz, Math.PI * 0.42, 2.2, 0.56, '#5f8f47');
      const chimeBurst = new THREE.Group();
      chimeBurst.position.set(chx + 0.55, LOFT_FLOOR_Y + 2.1, chz);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const sp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 8, 6)), matFabricSky);
        sp.position.set(Math.cos(a) * 0.5, i * 0.12, Math.sin(a) * 0.5);
        chimeBurst.add(sp);
      }
      chimeBurst.visible = false;
      rg.add(chimeBurst);
      activityVisuals.set('burrow_loft_chimes', { group: chimeBurst, timer: 0, baseY: LOFT_FLOOR_Y + 2.1, persistent: false, floatAnim: true });

      // 3. Cozy Woven Canopy Nest Lounge Cushion & Starlight Tea Stool
      bm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(1.45, 14, 10), -5.0, LOFT_FLOOR_Y + 0.36, -5.2, 0, 0, 0, 1.35, 0.36, 1.1));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.58, 9, 7), -5.8, LOFT_FLOOR_Y + 0.72, -5.6));
      bm.add(matFabricSage, txGeo(new THREE.SphereGeometry(0.52, 9, 7), -4.2, LOFT_FLOOR_Y + 0.68, -5.8));
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.62, 0.56, 0.54, 12), -3.2, LOFT_FLOOR_Y + 0.27, -5.0));
      bm.add(matLanternGlow, txGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.34, 8), -3.2, LOFT_FLOOR_Y + 0.72, -5.0));

      // 4. Collectible Upstairs Sky-Canopy Golden Acorn!
      addRoomTreasureGem(rg, bm, 'treehouse_loft', 'burrow_treasure_loft', -6.0, LOFT_FLOOR_Y, 3.4, 0xffd24d, 0xd48e10);

      // DOWNSTAIRS FURNISHINGS (y = 0) so the lower canopy floor also feels alive & cozy!
      bm.add(matFabricSage, txGeo(new THREE.SphereGeometry(1.35, 12, 9), -5.8, 0.34, 2.8, 0, 0, 0, 1.2, 0.34, 1.0));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.48, 9, 7), -6.2, 0.65, 2.3));
      // Hollow-trunk firefly lantern nook on east lower floor
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.75, 0.9, 1.05, 12), 6.2, 0.52, 3.2));
      bm.add(matLanternGlow, txGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.38, 8), 6.0, 1.25, 3.1));
      bm.add(matMushroomMint, txGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.32, 8), 6.42, 1.22, 3.35));
      cols.push({ x: def.centerX + 6.2, z: def.centerZ + 3.2, r: 0.95 });

      // Warm fairy-lantern garland circling high above deck
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        addLanternPendant(bm, Math.sin(a) * 6.8, LOFT_FLOOR_Y + 3.8, Math.cos(a) * 6.8, 1.4, 0.24);
      }

      addReturnArchway(rg, bm, def, cols);
      addWallSign(rg, 'Spiral Stair Up ↑', '', 2.4, 2.15, 4.45, -0.25, 2.25, 0.58, '#5f8f47');
    }

    bm.flush(rg, trackGeo);
    rg.visible = false;
    roomGroups.set(roomId, rg);
    roomColliders.set(roomId, cols);
    roomBuilt.add(roomId);
    group.add(rg);
  };

  // Build Grand Hall eagerly on first burrow entry (NOT at initial world load!)
  const ensureRoomBuilt = (roomId: BurrowRoomId) => {
    if (!roomBuilt.has(roomId)) {
      buildSubRoom(roomId);
    }
  };

  const syncDugRooms = (dugRooms: BurrowDiggableRoomId[]) => {
    currentDugSet = new Set(dugRooms);
    for (const rId of BURROW_SUBROOM_IDS) {
      const def = BURROW_ROOMS[rId];
      const isDug = !def.cost || currentDugSet.has(rId as BurrowDiggableRoomId);
      const openG = archwayOpenVisuals.get(rId);
      if (openG) openG.visible = isDug;
      if (def.cost) {
        const moundG = archwayMoundVisuals.get(rId as BurrowDiggableRoomId);
        if (moundG) moundG.visible = !isDug;
      }
    }
  };

  const showRoom = (roomId: BurrowRoomId) => {
    ensureRoomBuilt(roomId);
    activeRoomId = roomId;
    for (const [id, rg] of roomGroups.entries()) {
      rg.visible = id === roomId;
    }
    if (roomId === 'grand_hall') {
      syncDugRooms(Array.from(currentDugSet));
    }
  };

  const hideAll = () => {
    for (const rg of roomGroups.values()) {
      rg.visible = false;
    }
    digParticleGroup.visible = false;
  };

  const spawnDigBurst = (wx: number, wy: number, wz: number, goldOnly: boolean) => {
    digParticleGroup.visible = true;
    for (let i = 0; i < digParticleMeshes.length; i++) {
      const p = digParticleMeshes[i];
      if (goldOnly && !p.isGold) continue;
      p.mesh.visible = true;
      p.mesh.position.set(wx + (Math.random() - 0.5) * 1.4, wy + Math.random() * 1.2, wz + (Math.random() - 0.5) * 1.4);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.0 + Math.random() * 4.5;
      p.vx = Math.cos(ang) * spd;
      p.vy = 3.2 + Math.random() * 4.8;
      p.vz = Math.sin(ang) * spd;
      p.rotV = (Math.random() - 0.5) * 8;
      p.mesh.scale.setScalar(0.75 + Math.random() * 0.7);
    }
  };

  const triggerDigAnimation = (
    roomId: BurrowDiggableRoomId,
    onRevealComplete: () => void,
  ) => {
    const arch = archways.find((a) => a.roomId === roomId);
    if (!arch) {
      onRevealComplete();
      return;
    }
    activeDig = {
      roomId,
      timer: 0,
      duration: 1.55,
      originX: arch.hallX,
      originZ: arch.hallZ,
      revealed: false,
      onRevealComplete,
    };
    spawnDigBurst(arch.hallX, 0.8, arch.hallZ, false);
  };

  const containsWorldPos = (x: number, z: number): boolean => {
    for (const def of Object.values(BURROW_ROOMS)) {
      if (Math.abs(x - def.centerX) <= def.radiusX + 5 && Math.abs(z - def.centerZ) <= def.radiusZ + 5) {
        return true;
      }
    }
    return false;
  };

  const getRoomIdAt = (x: number, z: number): BurrowRoomId => {
    let best: BurrowRoomId = 'grand_hall';
    let bestD = Infinity;
    for (const def of Object.values(BURROW_ROOMS)) {
      const d = Math.hypot(x - def.centerX, z - def.centerZ);
      if (d < bestD) {
        bestD = d;
        best = def.id;
      }
    }
    return best;
  };

  const getFloorHeight = (roomId: BurrowRoomId, x: number, z: number, actorY = 0): number => {
    if (roomId !== 'treehouse_loft') return 0;
    const def = BURROW_ROOMS.treehouse_loft;
    const lx = x - def.centerX;
    const lz = z - def.centerZ;
    const r = Math.hypot(lx, lz);
    const navAng = ((Math.atan2(lx, lz) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    // Upper canopy deck (north, west, and top stair landing bridge)
    if (
      navAng >= LOFT_DECK_START_ANGLE - 0.12 &&
      navAng <= LOFT_DECK_END_ANGLE + 0.12 &&
      actorY >= LOFT_FLOOR_Y - 1.15
    ) {
      const minDeckR = navAng <= 2.9 ? LOFT_STAIR_INNER_R - 0.25 : LOFT_STAIR_OUTER_R - 0.3;
      if (r >= minDeckR) {
        return LOFT_FLOOR_Y;
      }
    }

    // Walkable spiral staircase around the central trunk
    if (
      r >= LOFT_STAIR_INNER_R - 0.35 &&
      r <= LOFT_STAIR_OUTER_R + 0.4 &&
      navAng >= LOFT_STAIR_START_ANGLE - 0.22 &&
      navAng <= LOFT_STAIR_END_ANGLE + 0.28
    ) {
      const stairT = Math.max(0, Math.min(1, (navAng - LOFT_STAIR_START_ANGLE) / LOFT_STAIR_SPAN));
      const stairY = stairT * LOFT_FLOOR_Y;
      if (actorY >= stairY - 1.25) {
        return stairY;
      }
    }
    return 0;
  };

  const resolveCollisions = (roomId: BurrowRoomId, pos: THREE.Vector3, radius: number) => {
    const def = BURROW_ROOMS[roomId];
    // Smooth oval/circle perimeter containment
    const maxRx = Math.max(2, def.radiusX - radius - 0.45);
    const maxRz = Math.max(2, def.radiusZ - radius - 0.45);
    const nx = (pos.x - def.centerX) / maxRx;
    const nz = (pos.z - def.centerZ) / maxRz;
    const d = Math.hypot(nx, nz);
    if (d > 1.0) {
      pos.x = def.centerX + (nx / d) * maxRx;
      pos.z = def.centerZ + (nz / d) * maxRz;
    }

    // Treehouse Loft safety railings: keep player safely inside the spiral stair & canopy deck rails!
    if (roomId === 'treehouse_loft' && pos.y > 0.32) {
      const lx = pos.x - def.centerX;
      const lz = pos.z - def.centerZ;
      let r = Math.hypot(lx, lz);
      let navAng = ((Math.atan2(lx, lz) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const onUpperDeck = pos.y >= LOFT_FLOOR_Y - 0.55 && (navAng >= LOFT_DECK_START_ANGLE - 0.08 && navAng <= LOFT_DECK_END_ANGLE + 0.12);

      if (onUpperDeck) {
        // Only allow walking back down onto the spiral stairs through the top landing doorway (2.42..2.88)
        const inStairMouth = navAng >= LOFT_DECK_START_ANGLE - 0.04 && navAng <= 2.88;
        if (!inStairMouth) {
          // Inner balcony railing barrier
          const minBalR = LOFT_STAIR_OUTER_R + radius * 0.65;
          if (r < minBalR) r = minBalR;
        }
        // End-of-deck safety railings (can't walk off either radial end!)
        const minEndA = LOFT_DECK_START_ANGLE + 0.05;
        const maxEndA = LOFT_DECK_END_ANGLE - 0.06;
        if (navAng > maxEndA) navAng = maxEndA;
        if (navAng < minEndA && r > LOFT_STAIR_OUTER_R - 0.1) navAng = minEndA;
        pos.x = def.centerX + Math.sin(navAng) * r;
        pos.z = def.centerZ + Math.cos(navAng) * r;
      } else {
        // On the spiral staircase: clamp radially between trunk & outer safety handrail!
        const minStairR = LOFT_STAIR_INNER_R + radius * 0.45;
        const maxStairR = LOFT_STAIR_OUTER_R - radius * 0.55;
        if (r < minStairR) r = minStairR;
        if (r > maxStairR) r = maxStairR;
        pos.x = def.centerX + Math.sin(navAng) * r;
        pos.z = def.centerZ + Math.cos(navAng) * r;
      }
    }

    // Internal furniture & pillar colliders (skip downstairs-only furniture when up on the canopy loft deck!)
    const cols = roomColliders.get(roomId);
    if (cols) {
      for (const c of cols) {
        // Keep central tree trunk solid at all heights, skip lower-floor props when upstairs in treehouse_loft
        if (roomId === 'treehouse_loft' && pos.y > 2.0 && Math.hypot(c.x - def.centerX, c.z - def.centerZ) > 2.2) {
          continue;
        }
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const dist = Math.hypot(dx, dz);
        const minDist = c.r + radius;
        if (dist < minDist && dist > 0.0001) {
          const push = (minDist - dist) / dist;
          pos.x += dx * push;
          pos.z += dz * push;
        }
      }
    }
  };

  const clampCamera = (roomId: BurrowRoomId, target: THREE.Vector3, desiredPos: THREE.Vector3) => {
    const def = BURROW_ROOMS[roomId];
    // Allow camera slightly outside curved FrontSide wall so wall cleanly culls for comfortable POV!
    const padX = def.radiusX + 3.0;
    const padZ = def.radiusZ + 3.4;
    desiredPos.x = THREE.MathUtils.clamp(desiredPos.x, def.centerX - padX, def.centerX + padX);
    desiredPos.z = THREE.MathUtils.clamp(desiredPos.z, def.centerZ - padZ, def.centerZ + padZ);
    const minY = Math.max(1.6, target.y - 0.35);
    desiredPos.y = THREE.MathUtils.clamp(desiredPos.y, minY, def.height - 0.65);
  };

  const getRoomLightConfig = (roomId: BurrowRoomId) => {
    const def = BURROW_ROOMS[roomId];
    return {
      x: def.centerX,
      y: def.lightHeight,
      z: def.centerZ,
      color: def.lightColor,
      intensity: def.lightIntensity,
      distance: def.lightDistance,
      decay: def.lightDecay,
    };
  };

  const findNearbyPortalOrMound = (
    roomId: BurrowRoomId,
    x: number,
    z: number,
    _dugRooms: BurrowDiggableRoomId[],
  ): BurrowArchwayPortal | null => {
    if (roomId === 'grand_hall') {
      let best: BurrowArchwayPortal | null = null;
      let bestD = 3.85;
      for (const a of archways) {
        const d = Math.hypot(x - a.hallX, z - a.hallZ);
        if (d < bestD) {
          bestD = d;
          best = a;
        }
      }
      return best;
    }
    const def = BURROW_ROOMS[roomId];
    const dRet = Math.hypot(x - (def.centerX + def.returnLocalX), z - (def.centerZ + def.returnLocalZ));
    if (dRet < 2.2) {
      return archways.find((a) => a.roomId === roomId) ?? null;
    }
    return null;
  };

  const getArchwayForRoom = (roomId: BurrowRoomId): BurrowArchwayPortal | null =>
    archways.find((a) => a.roomId === roomId) ?? null;

  const getRoomSpawn = (roomId: BurrowRoomId) => {
    const def = BURROW_ROOMS[roomId];
    return {
      x: def.centerX + def.spawnLocalX,
      y: 0,
      z: def.centerZ + def.spawnLocalZ,
      yaw: def.spawnYaw,
    };
  };

  const getPortalInteractables = (
    roomId: BurrowRoomId,
    dugRooms: BurrowDiggableRoomId[],
  ) => {
    const dugSet = new Set(dugRooms);
    if (roomId === 'grand_hall') {
      return archways.map((a) => {
        const rDef = BURROW_ROOMS[a.roomId];
        const isDug = !rDef.cost || dugSet.has(a.roomId as BurrowDiggableRoomId);
        return {
          roomId: a.roomId,
          x: a.hallX,
          y: 1.6,
          z: a.hallZ,
          label: isDug ? `Enter ${rDef.shortLabel}` : `Dig Out ${rDef.shortLabel}`,
          isDug,
          cost: rDef.cost,
        };
      });
    }
    const def = BURROW_ROOMS[roomId];
    return [
      {
        roomId: 'grand_hall' as BurrowRoomId,
        x: def.centerX + def.returnLocalX,
        y: 1.6,
        z: def.centerZ + def.returnLocalZ,
        label: 'Return to Grand Hall',
        isDug: true,
      },
    ];
  };

  const triggerActivityVisual = (activityId: string) => {
    const v = activityVisuals.get(activityId);
    if (!v) return;
    v.group.visible = true;
    v.timer = 4.5;
  };

  const update = (time: number, dt: number, completedQuests: string[]) => {
    if (activeRoomId === 'grand_hall') {
      if (chandelierGroup) {
        chandelierGroup.rotation.y = Math.sin(time * 0.25) * 0.04;
      }
      const feastDone = completedQuests.includes('burrow_feast');
      if (feastRingMesh) {
        feastRingMesh.visible = !feastDone;
        if (!feastDone) {
          const s = 1 + Math.sin(time * 4.0) * 0.08;
          feastRingMesh.scale.set(s, s, 1);
        }
      }
      if (feastSpreadGroup) {
        feastSpreadGroup.visible = feastDone;
      }
    }

    // Animate multi-tongue flickering fireplace flames & rising ember sparks in the active room
    for (const fl of animatedFlames) {
      if (fl.roomId !== activeRoomId) continue;
      const flicker =
        1 +
        Math.sin(time * fl.speed + fl.phase) * 0.1 +
        Math.sin(time * (fl.speed * 1.65) + fl.phase * 1.7) * 0.055;
      fl.mesh.scale.set(
        fl.baseSx * (0.94 + (flicker - 1) * 0.7),
        fl.baseSy * (0.96 + (flicker - 1) * 1.75),
        fl.baseSz * (0.94 + (flicker - 1) * 0.7),
      );
      fl.mesh.position.y = fl.baseY + (flicker - 1) * 0.22;
      fl.mesh.rotation.z = Math.sin(time * (fl.speed * 0.7) + fl.phase) * 0.08;
    }
    for (const sp of animatedSparks) {
      if (sp.roomId !== activeRoomId) continue;
      const cycle = (time * 0.55 + sp.phase) % 1;
      sp.mesh.position.set(
        sp.originX + Math.sin(time * 4.2 + sp.phase * 3) * 0.14,
        sp.originY + cycle * sp.riseH,
        sp.originZ + Math.cos(time * 3.6 + sp.phase * 2) * 0.08,
      );
      const s = Math.sin(cycle * Math.PI) * 1.15;
      sp.mesh.scale.setScalar(Math.max(0.01, s));
    }

    // Gentle sunbeam shimmer
    const beamOpacity = 0.14 + Math.sin(time * 1.2) * 0.025;
    if (sunbeams.length > 0) {
      matSunbeam.opacity = beamOpacity;
    }

    // Activity visuals (steam / floating stars)
    for (const v of activityVisuals.values()) {
      if (v.timer > 0) {
        v.timer = Math.max(0, v.timer - dt);
        if (v.floatAnim) {
          v.group.position.y = v.baseY + Math.sin(time * 3.5) * 0.16;
          v.group.rotation.y = time * 1.2;
        }
        if (v.timer <= 0 && !v.persistent) {
          v.group.visible = false;
        }
      }
    }

    // Animate lively room props (conservatory butterflies, spinning wheels/globes/records, bobbing collectible gems, swaying bells)
    for (const p of animatedRoomProps) {
      if (p.roomId !== activeRoomId) continue;
      if (p.kind === 'butterfly') {
        const r = p.radius ?? 3.6;
        const ang = time * 0.65 + p.phase;
        const nx = p.baseX + Math.cos(ang) * r;
        const nz = p.baseZ + Math.sin(ang * 1.2) * (r * 0.85);
        p.obj.position.set(nx, p.baseY + Math.sin(time * 3.2 + p.phase) * 0.42, nz);
        p.obj.rotation.y = -ang + Math.PI * 0.5;
        const flap = Math.sin(time * 16 + p.phase * 3) * 0.55;
        if (p.obj.children.length >= 2) {
          p.obj.children[0].rotation.y = 0.35 + flap;
          p.obj.children[1].rotation.y = -0.35 - flap;
        }
      } else if (p.kind === 'spin') {
        p.obj.rotation.y = time * 1.15 + p.phase;
      } else if (p.kind === 'bob_gem') {
        p.obj.position.y = p.baseY + Math.sin(time * 2.8 + p.phase) * 0.14;
        p.obj.rotation.y = time * 1.5 + p.phase;
      } else if (p.kind === 'sway') {
        p.obj.rotation.z = Math.sin(time * 2.4 + p.phase) * 0.12;
        p.obj.rotation.x = Math.cos(time * 1.9 + p.phase) * 0.06;
      }
    }

    // Animate lively room props (conservatory butterflies, spinning wheels/globes/records, bobbing collectible gems, swaying bells)
    for (const p of animatedRoomProps) {
      if (p.roomId !== activeRoomId) continue;
      if (p.kind === 'butterfly') {
        const r = p.radius ?? 3.6;
        const ang = time * 0.65 + p.phase;
        const nx = p.baseX + Math.cos(ang) * r;
        const nz = p.baseZ + Math.sin(ang * 1.2) * (r * 0.85);
        p.obj.position.set(nx, p.baseY + Math.sin(time * 3.2 + p.phase) * 0.42, nz);
        p.obj.rotation.y = -ang + Math.PI * 0.5;
        const flap = Math.sin(time * 16 + p.phase * 3) * 0.55;
        if (p.obj.children.length >= 2) {
          p.obj.children[0].rotation.y = 0.35 + flap;
          p.obj.children[1].rotation.y = -0.35 - flap;
        }
      } else if (p.kind === 'spin') {
        p.obj.rotation.y = time * 1.15 + p.phase;
      } else if (p.kind === 'bob_gem') {
        p.obj.position.y = p.baseY + Math.sin(time * 2.8 + p.phase) * 0.14;
        p.obj.rotation.y = time * 1.5 + p.phase;
      } else if (p.kind === 'sway') {
        p.obj.rotation.z = Math.sin(time * 2.4 + p.phase) * 0.12;
        p.obj.rotation.x = Math.cos(time * 1.9 + p.phase) * 0.06;
      }
    }

    // Active dig-out sequence: shaking dirt mound, flying earth clods, crumbling reveal + gold celebration!
    if (activeDig) {
      activeDig.timer += dt;
      const t = Math.min(1, activeDig.timer / activeDig.duration);
      const shakeG = moundShakeTargets.get(activeDig.roomId);
      if (shakeG && !activeDig.revealed) {
        const amp = 0.08 + t * 0.14;
        shakeG.position.x = Math.sin(time * 46) * amp;
        shakeG.scale.set(1 + t * 0.04, Math.max(0.18, 1 - t * 0.9), 1 - t * 0.25);
      }
      // Mid-way dirt bursts
      if (t >= 0.45 && t < 0.48 && !activeDig.revealed) {
        spawnDigBurst(activeDig.originX, 1.4, activeDig.originZ, false);
      }
      // At completion: reveal archway & celebrate with golden sparks!
      if (t >= 0.96 && !activeDig.revealed) {
        activeDig.revealed = true;
        currentDugSet.add(activeDig.roomId);
        const moundG = archwayMoundVisuals.get(activeDig.roomId);
        if (moundG) moundG.visible = false;
        if (shakeG) {
          shakeG.position.x = 0;
          shakeG.scale.set(1, 1, 1);
        }
        const openG = archwayOpenVisuals.get(activeDig.roomId);
        if (openG) openG.visible = true;
        ensureRoomBuilt(activeDig.roomId);
        spawnDigBurst(activeDig.originX, 1.6, activeDig.originZ, true);
        activeDig.onRevealComplete();
      }
      if (activeDig.timer >= activeDig.duration + 0.85) {
        activeDig = null;
        digParticleGroup.visible = false;
      }
    }

    // Animate flying dirt / celebration particles
    if (digParticleGroup.visible) {
      for (const p of digParticleMeshes) {
        if (!p.mesh.visible) continue;
        p.vy -= 10.5 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += p.rotV * dt;
        p.mesh.rotation.y += p.rotV * 0.7 * dt;
        if (p.mesh.position.y < 0.08) {
          p.mesh.position.y = 0.08;
          p.vy = -p.vy * 0.25;
          p.vx *= 0.65;
          p.vz *= 0.65;
        }
      }
    }
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    group,
    containsWorldPos,
    getRoomIdAt,
    getActiveRoomId: () => activeRoomId,
    showRoom,
    hideAll,
    syncDugRooms,
    triggerDigAnimation,
    isDigging: () => activeDig !== null && !activeDig.revealed,
    triggerActivityVisual,
    update,
    resolveCollisions,
    getFloorHeight,
    clampCamera,
    getRoomLightConfig,
    findNearbyPortalOrMound,
    getArchwayForRoom,
    getRoomSpawn,
    getPortalInteractables,
    setRoomSurface: (roomId: BurrowRoomId, wallHex?: string, floorHex?: string) => {
      const def = BURROW_ROOMS[roomId];
      const wm = wallMats.get(roomId);
      if (wm) {
        const wc = new THREE.Color(wallHex ?? def.wallColor);
        wm.color.copy(wc);
        wm.emissive.copy(wc).multiplyScalar(0.18);
      }
      const fm = floorMats.get(roomId);
      if (fm) {
        if (roomId === 'kitchen' && !floorHex) {
          fm.color.setHex(0xffffff);
          fm.emissive.setHex(0x262218);
        } else {
          const fc = new THREE.Color(floorHex ?? def.floorColor);
          fm.color.copy(fc);
          fm.emissive.copy(fc).multiplyScalar(0.12);
        }
      }
    },
    setDefaultBedVisible: (visible: boolean) => {
      defaultBedDesiredVisible = visible;
      if (defaultBedGroup) {
        defaultBedGroup.visible = visible;
      }
    },
    dispose,
  };
}
