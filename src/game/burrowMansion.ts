import * as THREE from 'three';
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
  kind: 'customize' | 'nap' | 'tea';
  cooldownSec: number;
}

/** Local room offsets for starter burrow activities (shared with interiors.ts). */
export const BURROW_MIRROR_LOCAL = { x: -2.8, z: -1.6 };
export const BURROW_BED_LOCAL = { x: 2.6, z: -3.0 };
export const BURROW_TEA_LOCAL = { x: 2.2, z: -0.8 };

/** Exact world positions of the working burrow activities inside their new mansion rooms. */
export const BURROW_ACTIVITY_SPOTS: BurrowActivitySpot[] = [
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
    id: 'burrow_tea',
    roomId: 'kitchen',
    label: 'Sip Warm Carrot Tea',
    x: BURROW_ROOMS.kitchen.centerX + BURROW_TEA_LOCAL.x,
    z: BURROW_ROOMS.kitchen.centerZ + BURROW_TEA_LOCAL.z,
    kind: 'tea',
    cooldownSec: 12,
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

function createArchSignTexture(title: string, subtitle: string, bgHex: string, borderHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 384, 128);
  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(8, 8, 368, 112, 26);
  ctx.fill();
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#3b2414';
  ctx.font = 'bold 34px "Trebuchet MS", "Nunito", sans-serif';
  ctx.fillText(title, 192, subtitle ? 48 : 64);

  if (subtitle) {
    ctx.fillStyle = '#9c4318';
    ctx.font = 'bold 26px "Trebuchet MS", "Nunito", sans-serif';
    ctx.fillText(subtitle, 192, 88);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);

  // Rich meadow-emerald plaque with golden sunlit border (stands out instantly from cream room signs!)
  const grad = ctx.createLinearGradient(0, 10, 0, 150);
  grad.addColorStop(0, '#2e8b47');
  grad.addColorStop(1, '#1d6634');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(10, 10, 492, 140, 28);
  ctx.fill();

  ctx.strokeStyle = '#ffd966';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(22, 22, 468, 116, 20);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff9dc';
  ctx.font = 'bold 46px "Trebuchet MS", "Nunito", sans-serif';
  ctx.fillText('☀ EXIT OUTSIDE ☀', 256, 62);

  ctx.fillStyle = '#ffe588';
  ctx.font = 'bold 28px "Trebuchet MS", "Nunito", sans-serif';
  ctx.fillText('TO CLOVERFIELD MEADOW', 256, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createExitDoormatTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  // Warm woven coir base with bright emerald outer border
  ctx.fillStyle = '#2c7e42';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#e7c17c';
  ctx.beginPath();
  ctx.roundRect(18, 18, 476, 220, 22);
  ctx.fill();
  ctx.strokeStyle = '#b47a38';
  ctx.lineWidth = 8;
  ctx.stroke();
  // Subtle woven fiber lines
  ctx.fillStyle = 'rgba(130, 82, 32, 0.14)';
  for (let y = 32; y < 226; y += 12) {
    ctx.fillRect(28, y, 456, 3);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#1f5e31';
  ctx.font = 'bold 54px "Trebuchet MS", "Nunito", sans-serif';
  ctx.fillText('☀ EXIT OUTSIDE ☀', 256, 108);
  ctx.fillStyle = '#6c3e16';
  ctx.font = 'bold 30px "Trebuchet MS", "Nunito", sans-serif';
  ctx.fillText('STEP HERE TO LEAVE', 256, 174);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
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

// Spiral staircase constants for treehouse_loft
const LOFT_FLOOR_Y = 3.0;
const LOFT_STAIR_INNER_R = 1.9;
const LOFT_STAIR_OUTER_R = 4.55;
// Stair wraps from angle +0.15 rad (front-right landing at y=0) counterclockwise around the center trunk
const LOFT_STAIR_START_ANGLE = 0.0;
const LOFT_STAIR_SPAN = Math.PI * 1.45; // ~261 deg smooth climb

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

  // --- Shared procedural textures & warm bright storybook materials ---
  const woodTex = trackTex(createWoodPlankTexture('#c98f59', '#be824c', '#8f5b34'));
  const plasterTex = trackTex(createPlasterTexture('#f6e4c6', '#fff2dc'));
  const kitchenTileTex = trackTex(createCheckeredTileTexture());
  const rugHallTex = trackTex(createRugTexture('#c46849', '#6e9c68', '#e3b25a'));
  const rugCozyTex = trackTex(createRugTexture('#e08a72', '#f2cf7e', '#88b392'));
  const sunbeamTex = trackTex(createSunbeamTexture());

  const matWoodDark = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x7c4e2e, emissive: 0x2c1a0e, emissiveIntensity: 0.16 }),
  );
  const matWoodWarm = trackMat(
    new THREE.MeshLambertMaterial({ map: woodTex, color: 0xd9a876, emissive: 0x3b2615, emissiveIntensity: 0.16 }),
  );
  const matWoodBark = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x6e472b, emissive: 0x29180c, emissiveIntensity: 0.16 }),
  );
  const matWoodLight = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xe6c397, emissive: 0x3b2b18, emissiveIntensity: 0.16 }),
  );
  const matStone = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xc8bba8, emissive: 0x3a3228, emissiveIntensity: 0.18 }),
  );
  const matBrick = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xc77456, emissive: 0x3d1e12, emissiveIntensity: 0.18 }),
  );
  const matDirt = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x8b623f, emissive: 0x2b1b0e, emissiveIntensity: 0.16 }),
  );
  const matGrass = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x6fb35b, emissive: 0x23401c, emissiveIntensity: 0.22 }),
  );
  const matLeafDark = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x4b934d, emissive: 0x1c381c, emissiveIntensity: 0.2 }),
  );
  const matCream = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xfff5e4, emissive: 0x4d3f2a, emissiveIntensity: 0.22 }),
  );
  const matGold = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xf2bf49, emissive: 0x704d12, emissiveIntensity: 0.35 }),
  );
  const matCopper = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xd9804e, emissive: 0x4d2511, emissiveIntensity: 0.25 }),
  );
  const matSkyDome = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xc6eeff }),
  );
  const matCanopyGlow = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xdcf7b5 }),
  );
  const matGlass = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.26, depthWrite: false }),
  );
  const matLanternGlow = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe49e }),
  );
  const matMushroomCap = trackMat(
    new THREE.MeshLambertMaterial({ color: 0xffa76c, emissive: 0xff8038, emissiveIntensity: 0.55 }),
  );
  const matMushroomMint = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x8ef2d2, emissive: 0x3ed6a4, emissiveIntensity: 0.52 }),
  );
  const brickHearthTex = trackTex(createBrickHearthTexture());
  const clockFaceTex = trackTex(createMantelClockFaceTexture());
  const exitDoorTex = trackTex(createExitDoorCanvasTexture());
  const exitSignTex = trackTex(createExitSignTexture());
  const exitMatTex = trackTex(createExitDoormatTexture());

  const matBrickHearth = trackMat(
    new THREE.MeshLambertMaterial({ map: brickHearthTex, color: 0xffe4d6, emissive: 0x3b1a10, emissiveIntensity: 0.2 }),
  );
  const matStoneDark = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x8f8578, emissive: 0x26221d, emissiveIntensity: 0.16 }),
  );
  const matFireboxDark = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x221714, emissive: 0x331208, emissiveIntensity: 0.35 }),
  );
  const matIron = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x2a2c30, emissive: 0x0e0f12, emissiveIntensity: 0.15 }),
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
    new THREE.MeshBasicMaterial({ map: exitDoorTex }),
  );
  const matExitSignFace = trackMat(
    new THREE.MeshBasicMaterial({ map: exitSignTex, transparent: true, alphaTest: 0.05 }),
  );
  const matExitDoormat = trackMat(
    new THREE.MeshLambertMaterial({ map: exitMatTex, emissive: 0x223820, emissiveIntensity: 0.22 }),
  );
  const matMeadowTrim = trackMat(
    new THREE.MeshLambertMaterial({ color: 0x2f8546, emissive: 0x10361b, emissiveIntensity: 0.26 }),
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
    bgHex = '#f9ebd2',
    borderHex = '#8f5b34',
  ) => {
    const tex = trackTex(createArchSignTexture(title, subtitle, bgHex, borderHex));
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
    addWallSign(roomGroup, '← Grand Hall', '', 0, 4.45, az - 0.04, Math.PI, 2.1, 0.62, '#f9ebd2', '#8f5b34');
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

    // --- Main Outdoor Exit Door (0 deg / +Z south — inward-facing FrontSide so camera culls cleanly!) ---
    // Distinct rectangular gabled cottage front door with sunlit 6-pane sky window, white trim, emerald EXIT sign & woven exit mat!
    {
      const ez = def.radiusZ - 0.55;
      const doorW = 3.65;
      const doorH = 4.35;

      // Crisp cream cottage pilasters & top cornice trim (inward-facing FrontSide planes)
      const trimLeft = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, doorH + 0.35)), matCream);
      trimLeft.position.set(-(doorW * 0.5 + 0.22), (doorH + 0.35) * 0.5, ez - 0.01);
      trimLeft.rotation.y = Math.PI;
      const trimRight = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, doorH + 0.35)), matCream);
      trimRight.position.set(doorW * 0.5 + 0.22, (doorH + 0.35) * 0.5, ez - 0.01);
      trimRight.rotation.y = Math.PI;
      const trimHeader = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(doorW + 1.25, 0.52)), matCream);
      trimHeader.position.set(0, doorH + 0.22, ez - 0.02);
      trimHeader.rotation.y = Math.PI;

      // Meadow-green accent outer molding & peaked storybook gable pediment above the door
      const greenBorderTop = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(doorW + 1.48, 0.18)), matMeadowTrim);
      greenBorderTop.position.set(0, doorH + 0.52, ez - 0.03);
      greenBorderTop.rotation.y = Math.PI;
      const gableShape = new THREE.Shape();
      gableShape.moveTo(-(doorW * 0.5 + 0.78), 0);
      gableShape.lineTo(0, 1.38);
      gableShape.lineTo(doorW * 0.5 + 0.78, 0);
      gableShape.closePath();
      const gablePediment = new THREE.Mesh(trackGeo(new THREE.ShapeGeometry(gableShape)), matCream);
      gablePediment.position.set(0, doorH + 0.58, ez - 0.01);
      gablePediment.rotation.y = Math.PI;
      // Gable roof trim chevrons in meadow-green
      const roofLeft = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.15, 0.22)), matMeadowTrim);
      roofLeft.position.set(-1.35, doorH + 1.28, ez - 0.03);
      roofLeft.rotation.y = Math.PI;
      roofLeft.rotation.z = -0.49;
      const roofRight = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.15, 0.22)), matMeadowTrim);
      roofRight.position.set(1.35, doorH + 1.28, ez - 0.03);
      roofRight.rotation.y = Math.PI;
      roofRight.rotation.z = 0.49;

      // Detailed sunlit 6-pane sky-window honey-oak cottage front door (inward-facing FrontSide!)
      const doorFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(doorW, doorH)), matExitDoorFace);
      doorFace.position.set(0, doorH * 0.5, ez + 0.04);
      doorFace.rotation.y = Math.PI;

      // Gleaming raised 3D brass doorknob highlight (FrontSide hemisphere/disc facing inward)
      const knobPlate = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.19, 14)), matGold);
      knobPlate.position.set(-1.3, 1.72, ez - 0.02);
      knobPlate.rotation.y = Math.PI;

      // Bold emerald-green & gold EXIT OUTSIDE sign centered right over the lintel (impossible to confuse with room signs!)
      const exitSign = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.45, 1.08)), matExitSignFace);
      exitSign.position.set(0, doorH + 0.92, ez - 0.08);
      exitSign.rotation.y = Math.PI;

      // Flanking warm daylight carriage lantern sconces (FrontSide facing inward)
      for (const side of [-1, 1]) {
        const sconceGlow = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.28, 12)), matLanternGlow);
        sconceGlow.position.set(side * (doorW * 0.5 + 0.72), 3.15, ez - 0.03);
        sconceGlow.rotation.y = Math.PI;
        const sconceCap = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.46, 0.14)), matMeadowTrim);
        sconceCap.position.set(side * (doorW * 0.5 + 0.72), 3.46, ez - 0.04);
        sconceCap.rotation.y = Math.PI;
        rg.add(sconceGlow, sconceCap);
      }

      rg.add(
        trimLeft,
        trimRight,
        trimHeader,
        greenBorderTop,
        gablePediment,
        roofLeft,
        roofRight,
        doorFace,
        knobPlate,
        exitSign,
      );

      // Stone threshold sill + distinctive rectangular woven "☀ EXIT OUTSIDE ☀" welcome mat
      bm.add(matStone, txGeo(new THREE.BoxGeometry(doorW + 0.9, 0.12, 0.55), 0, 0.06, ez - 0.2));
      const exitMatMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.7, 0.055, 1.95)),
        matExitDoormat,
      );
      exitMatMesh.position.set(0, 0.03, ez - 1.45);
      exitMatMesh.rotation.y = Math.PI;
      rg.add(exitMatMesh);

      // Soft sunlit pool spilling onto the floor in front of the glass-paned exit door
      const exitSunPool = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(3.4, 24)), matSunPool);
      exitSunPool.rotation.x = -Math.PI * 0.5;
      exitSunPool.position.set(0, 0.04, ez - 2.65);
      rg.add(exitSunPool);

      // Flanking cheerful potted clover & daisy welcome planters beside the exit trim
      for (const side of [-1, 1]) {
        const px = side * (doorW * 0.5 + 0.85);
        const pz = ez - 0.85;
        bm.add(matBrick, txGeo(new THREE.CylinderGeometry(0.44, 0.34, 0.56, 12), px, 0.28, pz));
        bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.46, 10, 8), px, 0.72, pz, 0, 0, 0, 1.05, 0.82, 1.05));
        bm.add(matCream, txGeo(new THREE.SphereGeometry(0.14, 8, 6), px - 0.18, 1.02, pz + 0.1));
        bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.13, 8, 6), px + 0.16, 1.06, pz - 0.08));
      }

      cols.push({ x: def.centerX - 2.45, z: def.centerZ + ez - 0.45, r: 0.65 });
      cols.push({ x: def.centerX + 2.45, z: def.centerZ + ez - 0.45, r: 0.65 });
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
      addWallSign(openG, rDef.shortLabel, '', 0, 4.75, 0.38, 0, 2.4, 0.68, '#fff2d8', `#${rDef.trimColor.toString(16).padStart(6, '0')}`);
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
          '#fff6e4',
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
      addWallSign(rg, 'Cozy Nap Bed', '', bx, 3.5, bz - 1.65, 0, 2.1, 0.58, '#fff2df', '#c97d68');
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
      addWallSign(rg, 'Wardrobe Mirror', '', mx + 0.25, 3.7, mz, Math.PI * 0.35, 2.2, 0.58, '#fff2df', '#c97d68');
      cols.push({ x: def.centerX + mx, z: def.centerZ + mz, r: 1.15 });
    } else if (roomId === 'kitchen') {
      buildRoomBase(def, rg, bm, cols, 2.6);
      // Curved terracotta brick baking oven against north wall
      bm.add(matBrick, txGeo(new THREE.SphereGeometry(2.3, 16, 12), 0, 1.4, -6.2, 0, 0, 0, 1.15, 1.0, 0.85));
      bm.add(matStone, txGeo(new THREE.TorusGeometry(1.05, 0.22, 8, 16, Math.PI), 0, 1.0, -4.5));
      const ovenFire = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.65, 10, 8)), matFireGlow);
      ovenFire.position.set(0, 1.05, -4.9);
      rg.add(ovenFire);
      bm.add(matBrick, txGeo(new THREE.CylinderGeometry(0.55, 0.85, 5.2, 12), 0, 5.2, -6.4));
      cols.push({ x: def.centerX, z: def.centerZ - 5.8, r: 2.35 });

      // Curved baker's counter island (light starter furniture)
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.3, 1.3, 0.16, 20), -2.3, 0.92, -1.2));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.65, 0.8, 0.9, 12), -2.3, 0.45, -1.2));
      bm.add(matCopper, txGeo(new THREE.CylinderGeometry(0.32, 0.28, 0.36, 12), -2.15, 1.16, -1.25));
      cols.push({ x: def.centerX - 2.3, z: def.centerZ - 1.2, r: 1.3 });

      // Cozy Carrot Tea Table (activity 'burrow_tea' at +2.2, -0.8)
      const tx = 2.2, tz = -0.8;
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.22, 1.22, 0.14, 20), tx, 0.86, tz));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.28, 0.54, 0.82, 10), tx, 0.42, tz));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.3, 12, 9), tx - 0.28, 1.08, tz - 0.12));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.18, 0.04, 6, 10, Math.PI), tx - 0.53, 1.08, tz - 0.12, 0, 0, Math.PI * 0.5));
      bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.2, 10), tx + 0.3, 1.02, tz + 0.22));
      // Cute round stool
      bm.add(matFabricSage, txGeo(new THREE.CylinderGeometry(0.45, 0.42, 0.52, 12), tx + 1.45, 0.26, tz + 0.75));
      addWallSign(rg, 'Carrot Tea', '', tx, 2.25, tz, 0, 1.9, 0.56, '#fff6df', '#c66b46');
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
    } else if (roomId === 'living_room') {
      buildRoomBase(def, rg, bm, cols, 2.8);
      const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.6, 30)), matRugHall);
      rug.rotation.x = -Math.PI * 0.5;
      rug.position.set(0, 0.025, 0.2);
      rg.add(rug);
      // Cozy Brick & Stone Cottage Fireplace on north wall (raised hearth, recessed firebox, grate, logs, mantel & chimney!)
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
        // Tapered chimney breast & thick oak mantel with candlesticks
        bm.add(matStone, txGeo(new THREE.CylinderGeometry(0.92, 1.65, 5.8, 4), 0, 5.15, lhz - 0.1, 0, Math.PI * 0.25));
        bm.add(matWoodBark, txGeo(new THREE.BoxGeometry(4.2, 0.24, 0.96), 0, 2.34, lhz + 0.42));
        for (const side of [-1, 1]) {
          bm.add(matGold, txGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.28, 8), side * 1.35, 2.6, lhz + 0.58));
          bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 7), side * 1.35, 2.86, lhz + 0.58));
          bm.add(matIron, txGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 6), side * 0.56, 0.54, lhz + 0.35));
          bm.add(matGold, txGeo(new THREE.SphereGeometry(0.075, 7, 6), side * 0.56, 0.82, lhz + 0.35));
        }
        // Embers, stacked logs & multi-tongue animated fire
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
      // Cozy curved plush sofa & round coffee table
      bm.add(matFabricSage, txGeo(new THREE.SphereGeometry(1.9, 14, 10), 0, 0.65, -2.5, 0, 0, 0, 1.65, 0.42, 0.68));
      bm.add(matFabricSage, txGeo(new THREE.SphereGeometry(1.85, 14, 10), 0, 1.3, -3.35, 0, 0, 0, 1.65, 0.55, 0.38));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.45, 9, 7), -1.4, 1.15, -2.7));
      bm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(0.42, 9, 7), 1.4, 1.15, -2.7));
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(1.35, 1.35, 0.14, 18), 0, 0.62, 0.2));
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.3, 0.42, 0.6, 10), 0, 0.3, 0.2));
      cols.push({ x: def.centerX, z: def.centerZ - 2.6, r: 2.1 });
      cols.push({ x: def.centerX, z: def.centerZ + 0.2, r: 1.35 });
    } else if (roomId === 'sunroom') {
      // Bright botanical glass-ribbed conservatory dome (ribs offset so camera entrance is wide open!)
      buildRoomBase(def, rg, bm, cols, 4.6);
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
      // Circular stone fountain/planter centerpiece + lush botanical blooms
      bm.add(matStone, txGeo(new THREE.TorusGeometry(2.1, 0.38, 10, 24), 0, 0.45, -1.2, Math.PI * 0.5));
      bm.add(matDirt, txGeo(new THREE.CylinderGeometry(1.9, 1.9, 0.52, 22), 0, 0.26, -1.2));
      bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.95, 10, 8), -0.5, 0.9, -1.4));
      bm.add(matLeafDark, txGeo(new THREE.SphereGeometry(0.85, 10, 8), 0.7, 0.85, -0.9));
      bm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(0.32, 8, 6), 0.2, 1.45, -1.2));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.28, 8, 6), -0.7, 1.55, -1.3));
      cols.push({ x: def.centerX, z: def.centerZ - 1.2, r: 2.2 });
      // Two perimeter curved planter boxes
      for (const side of [-1, 1]) {
        const px = side * 6.4;
        const pz = -3.8;
        bm.add(matBrick, txGeo(new THREE.CylinderGeometry(1.4, 1.25, 0.75, 14), px, 0.38, pz));
        bm.add(matGrass, txGeo(new THREE.SphereGeometry(0.82, 9, 7), px, 1.05, pz));
        bm.add(side < 0 ? matFabricSky : matFabricCoral, txGeo(new THREE.SphereGeometry(0.28, 8, 6), px + 0.3, 1.55, pz));
        cols.push({ x: def.centerX + px, z: def.centerZ + pz, r: 1.45 });
      }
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
          // Light wooden shelf ledge under each row of colorful books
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
      // Center pedestal with glowing brass globe
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.85, 1.05, 1.0, 14), 0, 0.5, -1.0));
      bm.add(matFabricSky, txGeo(new THREE.SphereGeometry(0.68, 14, 10), 0, 1.85, -1.0));
      bm.add(matGold, txGeo(new THREE.TorusGeometry(0.8, 0.06, 7, 20), 0, 1.85, -1.0, 0.4, 0, 0.35));
      cols.push({ x: def.centerX, z: def.centerZ - 1.0, r: 1.05 });
    } else if (roomId === 'craft_studio') {
      buildRoomBase(def, rg, bm, cols, 3.0);
      const rug = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.2, 28)), matRugCozy);
      rug.rotation.x = -Math.PI * 0.5;
      rug.position.set(0, 0.025, -0.5);
      rg.add(rug);
      // Curved maker's workbench + colorful yarn/paint jars (framed cleanly for portrait & desktop)
      bm.add(matWoodLight, txGeo(new THREE.BoxGeometry(3.8, 0.2, 1.65), -2.0, 0.95, -3.4, 0, 0.25));
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.92, 8), -3.2, 0.46, -3.0));
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.24, 0.28, 0.92, 8), -0.8, 0.46, -3.8));
      bm.add(matFabricCoral, txGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.42, 10), -2.7, 1.25, -3.2));
      bm.add(matFabricSky, txGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.48, 10), -2.0, 1.28, -3.45));
      bm.add(matFabricButter, txGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 10), -1.35, 1.24, -3.6));
      cols.push({ x: def.centerX - 2.0, z: def.centerZ - 3.4, r: 1.7 });

      // Painter's easel & bright sunny canvas
      bm.add(matWoodWarm, txGeo(new THREE.BoxGeometry(0.16, 2.8, 0.16), 2.3, 1.35, -3.0, -0.2, -0.35));
      bm.add(matCream, txGeo(new THREE.BoxGeometry(1.65, 1.3, 0.12), 2.3, 1.85, -2.85, -0.15, -0.35));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.32, 9, 7), 2.3, 1.9, -2.75));
      cols.push({ x: def.centerX + 2.3, z: def.centerZ - 3.0, r: 1.1 });

      // Cozy center pottery stool & ceramic clay vase
      bm.add(matWoodWarm, txGeo(new THREE.CylinderGeometry(0.95, 1.1, 0.62, 14), 0, 0.31, -0.4));
      bm.add(matCopper, txGeo(new THREE.SphereGeometry(0.45, 12, 9), 0, 0.92, -0.4, 0, 0, 0, 1.0, 0.85, 1.0));
      bm.add(matFabricCoral, txGeo(new THREE.TorusGeometry(0.24, 0.08, 7, 14), 0, 1.26, -0.4, Math.PI * 0.5));
      cols.push({ x: def.centerX, z: def.centerZ - 0.4, r: 1.05 });

      // Overhead cheerful ribbon bunting connected cleanly on a curved cord ring!
      bm.add(matWoodBark, txGeo(new THREE.TorusGeometry(5.6, 0.045, 6, 32), 0, 5.45, 0, Math.PI * 0.5));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const cMat = i % 3 === 0 ? matFabricCoral : i % 3 === 1 ? matFabricButter : matFabricSky;
        bm.add(cMat, txGeo(new THREE.ConeGeometry(0.32, 0.58, 6), Math.cos(a) * 5.6, 5.14, Math.sin(a) * 5.6, Math.PI));
      }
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
      // 4 curved display pedestals around the gallery
      for (let i = 0; i < 4; i++) {
        const a = Math.PI * 0.65 + (i / 3) * Math.PI * 0.7;
        const px = Math.cos(a) * 6.8;
        const pz = -Math.sin(a) * 6.8;
        bm.add(matCream, txGeo(new THREE.CylinderGeometry(0.75, 0.92, 1.1, 14), px, 0.55, pz));
        bm.add(matGold, txGeo(new THREE.OctahedronGeometry(0.48, 0), px, 1.65, pz));
        cols.push({ x: def.centerX + px, z: def.centerZ + pz, r: 0.95 });
      }
    } else if (roomId === 'treehouse_loft') {
      // Sunlit canopy dome + giant central living tree trunk + WALKABLE SPIRAL STAIRCASE up to Loft Deck (y = 3.0)!
      const dome = new THREE.Mesh(
        trackGeo(createCurvedDomeShell(def.radiusX + 0.35, def.radiusZ + 0.35, def.height, 40, 14, 0.32)),
        wallMats.get('treehouse_loft')!,
      );
      rg.add(dome);
      // Ground landing floor (y=0)
      const lowerFloor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(def.radiusX + 0.4, 36)), floorMats.get('treehouse_loft')!);
      lowerFloor.rotation.x = -Math.PI * 0.5;
      rg.add(lowerFloor);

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

      // Massive central living tree trunk soaring from floor into canopy dome
      bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(1.55, 1.95, def.height + 0.6, 16), 0, def.height * 0.5, 0));
      cols.push({ x: def.centerX, z: def.centerZ, r: 1.8 });

      // Smooth walkable wooden SPIRAL STAIRCASE wrapping around the trunk from y=0 to y=3.0!
      const steps = 18;
      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const a = LOFT_STAIR_START_ANGLE + t * LOFT_STAIR_SPAN;
        const y = t * LOFT_FLOOR_Y;
        const midR = (LOFT_STAIR_INNER_R + LOFT_STAIR_OUTER_R) * 0.5;
        const sx = Math.sin(a) * midR;
        const sz = Math.cos(a) * midR;
        bm.add(
          matWoodWarm,
          txGeo(new THREE.BoxGeometry(2.6, 0.24, 1.25), sx, y - 0.12, sz, 0, a + Math.PI * 0.5),
        );
        // Cute curved wooden rope-rail post on outer edge
        if (s % 3 === 0) {
          const rx = Math.sin(a) * (LOFT_STAIR_OUTER_R - 0.12);
          const rz = Math.cos(a) * (LOFT_STAIR_OUTER_R - 0.12);
          bm.add(matWoodBark, txGeo(new THREE.CylinderGeometry(0.1, 0.12, 1.05, 7), rx, y + 0.5, rz));
          bm.add(matLanternGlow, txGeo(new THREE.SphereGeometry(0.16, 7, 6), rx, y + 1.08, rz));
        }
      }

      // Open-front crescent canopy loft deck at y = LOFT_FLOOR_Y (leaves +Z entrance wide open!)
      const deckShape = new THREE.Shape();
      const outerR = def.radiusX - 0.35;
      const innerR = LOFT_STAIR_OUTER_R + 0.25;
      const startAng = Math.PI * 0.8; // West-south edge (-0.81, +0.59) -> after rotateX(+PI/2): (-x, +z)
      const endAng = Math.PI * 2.2;   // East-south edge (+0.81, +0.59) -> covers full north & sides!
      deckShape.absarc(0, 0, outerR, startAng, endAng, false);
      deckShape.absarc(0, 0, innerR, endAng, startAng, true);
      deckShape.closePath();
      const deckGeo = new THREE.ExtrudeGeometry(deckShape, { depth: 0.35, bevelEnabled: false, curveSegments: 32 });
      deckGeo.rotateX(Math.PI * 0.5);
      bm.add(matWoodWarm, txGeo(deckGeo, 0, LOFT_FLOOR_Y, 0));

      // Cozy loft cushion nook & open-front balcony guard rail curving around the back loft
      bm.add(matFabricCoral, txGeo(new THREE.SphereGeometry(1.4, 12, 9), 0, LOFT_FLOOR_Y + 0.35, -7.2, 0, 0, 0, 1.4, 0.36, 1.1));
      bm.add(matFabricButter, txGeo(new THREE.SphereGeometry(0.65, 9, 7), -0.9, LOFT_FLOOR_Y + 0.72, -7.6));
      bm.add(
        matWoodBark,
        txGeo(
          new THREE.TorusGeometry(innerR + 0.1, 0.15, 7, 26, endAng - startAng),
          0,
          LOFT_FLOOR_Y + 0.9,
          0,
          Math.PI * 0.5,
          0,
          startAng,
        ),
      );
      // Warm fairy-lantern garland circling high above deck
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        addLanternPendant(bm, Math.sin(a) * 6.8, LOFT_FLOOR_Y + 3.8, Math.cos(a) * 6.8, 1.4, 0.24);
      }

      addReturnArchway(rg, bm, def, cols);
      addWallSign(rg, 'Spiral Stair Up ↑', '', 2.8, 2.2, 4.8, 0, 2.1, 0.58, '#fff4dc', '#5f8f47');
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
    // Walkable spiral staircase around the central trunk
    if (r >= LOFT_STAIR_INNER_R - 0.35 && r <= LOFT_STAIR_OUTER_R + 0.45) {
      let ang = Math.atan2(lx, lz);
      if (ang < 0) ang += Math.PI * 2;
      if (ang <= LOFT_STAIR_SPAN + 0.25) {
        const stairT = Math.max(0, Math.min(1, ang / LOFT_STAIR_SPAN));
        const stairY = stairT * LOFT_FLOOR_Y;
        if (actorY >= stairY - 1.15) {
          return stairY;
        }
      }
    }
    // Upper canopy crescent balcony deck (north & sides, open front +Z entrance)
    if (r > LOFT_STAIR_OUTER_R + 0.1 && lz < r * 0.58 && actorY >= LOFT_FLOOR_Y - 1.0) {
      return LOFT_FLOOR_Y;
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

    // Internal furniture & pillar colliders
    const cols = roomColliders.get(roomId);
    if (cols) {
      for (const c of cols) {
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
