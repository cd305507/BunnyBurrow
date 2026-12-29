import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  GRAND_LODGE_CELLAR_ID,
  GRAND_LODGE_GUESTS_ID,
  GRAND_LODGE_ID,
  GRAND_LODGE_INTERIOR_CENTER,
  GRAND_LODGE_KITCHEN_ID,
  GRAND_LODGE_LIBRARY_ID,
  LODGE_WING_ROOM_MAP,
} from './grandLodge';
import {
  HudToast,
  LODGE_KEEPSAKES,
  LodgeHuntCarrotId,
  LodgeHuntHudState,
  LodgeSaveState,
  NearbyInteractable,
} from './types';

// ============================================================================
// Grand Hare Lodge — 6-Golden-Carrot Hunt Definitions
// ============================================================================
export const LODGE_HUNT_CARROT_ORDER: readonly LodgeHuntCarrotId[] = [
  'cellar',
  'balcony',
  'keepsakes',
  'lanterns',
  'kitchen',
  'slippers',
];

export const KITCHEN_RUSH_DURATION_SEC = 40;

const LEVEL1_Y = 5.4;
const LEVEL2_Y = 10.8;

/** 6-Carrot Display Stand right beside the Hall Keepsake Shelf (x=6.1, z=-13.42), clear of shelf interact zone. */
export const HUNT_DISPLAY_LOCAL = { x: 9.15, y: 0, z: -12.95, rotY: -0.22 };

/** Explore carrot perched at the front center of the Level 2 top balcony, clearly visible from the Hall floor below. */
export const BALCONY_CARROT_LOCAL = { x: 0, y: LEVEL2_Y, z: 9.35 };

/** Puzzle carrot that appears right in front of the Great Fireplace once all 3 Hall lanterns are lit. */
export const FIREPLACE_CARROT_LOCAL = { x: 0, y: 0.14, z: -13.0 };

/** Golden Hare Statue placed proudly in the Hall foyer once all 6 golden carrots are found. */
export const GOLDEN_HARE_STATUE_LOCAL = { x: 0, y: 0, z: 6.2 };

/** Kitchen Dinner Bell resting on the SE corner of the baking table (easy to reach on phone). */
export const KITCHEN_BELL_LOCAL = { x: 2.15, y: 1.26, z: 1.05 };

export interface HallLanternDef {
  id: string;
  floorLabel: string;
  x: number;
  y: number;
  z: number;
}

export const LODGE_HUNT_LANTERNS: readonly HallLanternDef[] = [
  { id: 'lantern_g', floorLabel: 'Ground Floor', x: -11.8, y: 0, z: 5.2 },
  { id: 'lantern_l1', floorLabel: 'First Balcony', x: 17.8, y: LEVEL1_Y, z: 4.2 },
  { id: 'lantern_l2', floorLabel: 'Top Balcony', x: -17.8, y: LEVEL2_Y, z: -3.5 },
];

export interface BunnySlipperDef {
  id: string;
  roomId:
    | typeof GRAND_LODGE_LIBRARY_ID
    | typeof GRAND_LODGE_GUESTS_ID
    | typeof GRAND_LODGE_CELLAR_ID;
  roomLabel: string;
  x: number;
  z: number;
  rotY: number;
}

export const LODGE_HUNT_SLIPPERS: readonly BunnySlipperDef[] = [
  { id: 'slipper_lib_1', roomId: GRAND_LODGE_LIBRARY_ID, roomLabel: 'Library', x: 6.6, z: -5.8, rotY: -0.65 },
  { id: 'slipper_lib_2', roomId: GRAND_LODGE_LIBRARY_ID, roomLabel: 'Library', x: -7.8, z: 6.2, rotY: 0.8 },
  { id: 'slipper_guest_1', roomId: GRAND_LODGE_GUESTS_ID, roomLabel: 'Guest Rooms', x: -8.4, z: -5.8, rotY: 0.45 },
  { id: 'slipper_guest_2', roomId: GRAND_LODGE_GUESTS_ID, roomLabel: 'Guest Rooms', x: 8.4, z: -5.8, rotY: -0.5 },
  { id: 'slipper_cellar_1', roomId: GRAND_LODGE_CELLAR_ID, roomLabel: 'Cellar', x: -5.8, z: 6.4, rotY: 0.35 },
];

export interface KitchenIngredientDef {
  id: string;
  name: string;
  kind: 'honey' | 'carrot' | 'flour' | 'apple' | 'berries' | 'cheese' | 'herbs' | 'pie';
  x: number;
  z: number;
}

export const LODGE_HUNT_KITCHEN_INGREDIENTS: readonly KitchenIngredientDef[] = [
  { id: 'ing_honey', name: 'Mountain Honey Jar', kind: 'honey', x: -5.6, z: -5.2 },
  { id: 'ing_carrot', name: 'Sweet Hearth Carrot', kind: 'carrot', x: 5.6, z: -5.6 },
  { id: 'ing_flour', name: 'Alpine Flour Sack', kind: 'flour', x: -6.8, z: -1.2 },
  { id: 'ing_apple', name: 'Crisp Orchard Apple', kind: 'apple', x: 6.6, z: -1.4 },
  { id: 'ing_berries', name: 'Wild Berry Basket', kind: 'berries', x: -6.5, z: 3.6 },
  { id: 'ing_cheese', name: 'Golden Cheese Wheel', kind: 'cheese', x: 6.2, z: 3.2 },
  { id: 'ing_herbs', name: 'Fresh Herb Bundle', kind: 'herbs', x: 0.0, z: -3.4 },
  { id: 'ing_pie', name: 'Spiced Carrot Pie', kind: 'pie', x: -2.8, z: 4.6 },
];

export interface LodgeHuntCallbacks {
  onAwardGoldenCarrot: (carrotId: LodgeHuntCarrotId, title: string, subtitle: string) => void;
  onAllSixComplete: () => void;
  onToast: (toast: Omit<HudToast, 'id' | 'createdAt'>) => void;
  onPlaySound: (
    kind: 'golden' | 'quest' | 'bell' | 'chime' | 'carrot' | 'interact',
  ) => void;
  onDismissHintCard?: () => void;
  onStateChanged: (persistImmediate: boolean) => void;
}

export interface LodgeHuntResolvedInteraction {
  info: NearbyInteractable;
  execute: () => void;
}

export interface LodgeHuntSystem {
  group: THREE.Group;
  setActiveRoom: (roomId: string | null) => void;
  syncFromSave: (lodgeState: LodgeSaveState) => void;
  reconcileRetroactiveRewards: (
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => boolean;
  recordCellarCarrotClaimed: (
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => void;
  update: (
    time: number,
    dt: number,
    activeRoomId: string | null,
    playerPos: THREE.Vector3,
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => void;
  resolveInteraction: (
    activeRoomId: string | null,
    playerPos: THREE.Vector3,
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => LodgeHuntResolvedInteraction | null;
  getHudState: (
    activeRoomId: string | null,
    lodgeState: LodgeSaveState,
  ) => LodgeHuntHudState | null;
  isKitchenRushActive: () => boolean;
  cancelActiveRun: () => void;
  dispose: () => void;
}

// ============================================================================
// Pure Helpers (Shared with Tests & Hints)
// ============================================================================
export function getMissingHuntCarrotHints(lodgeState: LodgeSaveState): string[] {
  const found = new Set<LodgeHuntCarrotId>(lodgeState.huntCarrots ?? []);
  if (lodgeState.cellarGoldenCarrotFound) found.add('cellar');

  const hints: string[] = [];
  if (!found.has('cellar')) {
    hints.push('Cellar: Search the glowing treasure corner down in the Cellar.');
  }
  if (!found.has('balcony')) {
    hints.push('Balcony: Look up to the top balcony rail overlooking the Hall.');
  }
  if (!found.has('keepsakes')) {
    const kCount = lodgeState.foundKeepsakes?.length ?? 0;
    hints.push(`Keepsakes: Collect all ${LODGE_KEEPSAKES.length} Lodge Keepsakes (${kCount}/${LODGE_KEEPSAKES.length}).`);
  }
  if (!found.has('lanterns')) {
    const lCount = lodgeState.litLanterns?.length ?? 0;
    hints.push(`Lanterns: Light 3 unlit lanterns, one on each Hall floor (${lCount}/3).`);
  }
  if (!found.has('kitchen')) {
    hints.push('Kitchen: Ring the Kitchen dinner bell and grab 8 ingredients in 40s.');
  }
  if (!found.has('slippers')) {
    const sCount = lodgeState.foundSlippers?.length ?? 0;
    hints.push(`Slippers: Find 5 lost bunny slippers in Library, Guest Rooms & Cellar (${sCount}/5).`);
  }
  return hints;
}

export function getFoundHuntCarrotCount(lodgeState: LodgeSaveState): number {
  const set = new Set<LodgeHuntCarrotId>(lodgeState.huntCarrots ?? []);
  if (lodgeState.cellarGoldenCarrotFound) set.add('cellar');
  return set.size;
}

// ============================================================================
// Vertex-Colored Rounded Geometry Builder (High Detail, 1 Draw Call per Prop)
// ============================================================================
const _tmpMat4 = new THREE.Matrix4();
const _tmpPos = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpScale = new THREE.Vector3();
const _tmpColor = new THREE.Color();

function paintPart(
  rawGeo: THREE.BufferGeometry,
  hex: number,
  tx = 0,
  ty = 0,
  tz = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.BufferGeometry {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo.clone();
  rawGeo.dispose();

  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  // Keep only position + normal so mergeGeometries never mismatches attributes
  for (const attr of Object.keys(geo.attributes)) {
    if (attr !== 'position' && attr !== 'normal') {
      geo.deleteAttribute(attr);
    }
  }

  _tmpPos.set(tx, ty, tz);
  _tmpEuler.set(rx, ry, rz);
  _tmpQuat.setFromEuler(_tmpEuler);
  _tmpScale.set(sx, sy, sz);
  _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
  geo.applyMatrix4(_tmpMat4);

  const vCount = geo.attributes.position.count;
  const colors = new Float32Array(vCount * 3);
  _tmpColor.setHex(hex);
  for (let i = 0; i < vCount; i++) {
    colors[i * 3] = _tmpColor.r;
    colors[i * 3 + 1] = _tmpColor.g;
    colors[i * 3 + 2] = _tmpColor.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) {
    throw new Error('Failed to merge lodgeHunt geometry parts');
  }
  merged.computeBoundingSphere();
  return merged;
}

function buildSculptedGoldenCarrotGeo(scale = 1, includeHalo = true): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Plump rounded golden carrot body (smooth cone + rounded shoulder dome)
  parts.push(paintPart(new THREE.ConeGeometry(0.24 * scale, 0.78 * scale, 12), 0xffd13b, 0, -0.05 * scale, 0, Math.PI));
  parts.push(paintPart(new THREE.SphereGeometry(0.24 * scale, 12, 8), 0xffe066, 0, 0.34 * scale, 0, 0, 0, 0, 1, 0.65, 1));
  // Three rounded emerald carrot leaves crowning the top
  parts.push(paintPart(new THREE.ConeGeometry(0.11 * scale, 0.38 * scale, 7), 0x2f8f4e, 0, 0.58 * scale, 0));
  parts.push(paintPart(new THREE.ConeGeometry(0.095 * scale, 0.32 * scale, 7), 0x3ea65f, 0.1 * scale, 0.55 * scale, 0.05 * scale, 0.15, 0, -0.38));
  parts.push(paintPart(new THREE.ConeGeometry(0.095 * scale, 0.32 * scale, 7), 0x267540, -0.1 * scale, 0.55 * scale, -0.04 * scale, -0.15, 0, 0.38));
  if (includeHalo) {
    parts.push(paintPart(new THREE.TorusGeometry(0.52 * scale, 0.036 * scale, 8, 20), 0xfff0a0, 0, 0.06 * scale, 0, Math.PI * 0.5));
  }
  return mergeParts(parts);
}

function buildDisplayStandGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const wood = 0x6f472b;
  const woodLight = 0x8b5b38;
  const gold = 0xe5b74a;
  const velvet = 0x9b2c2c;

  // Rounded octagonal wooden plinth base + turned column + beveled display board
  parts.push(paintPart(new THREE.CylinderGeometry(0.68, 0.8, 0.24, 10), wood, 0, 0.12, 0));
  parts.push(paintPart(new THREE.CylinderGeometry(0.54, 0.64, 0.12, 10), gold, 0, 0.28, 0));
  parts.push(paintPart(new THREE.CylinderGeometry(0.26, 0.34, 0.96, 10), woodLight, 0, 0.8, 0));
  parts.push(paintPart(new THREE.TorusGeometry(0.32, 0.06, 8, 14), gold, 0, 1.24, 0, Math.PI * 0.5));

  // Angled carved display lectern holding 6 carrot slots (tilted gently toward the Hall)
  const tilt = -0.42;
  parts.push(paintPart(new THREE.BoxGeometry(2.15, 1.38, 0.18), wood, 0, 1.82, 0.02, tilt));
  parts.push(paintPart(new THREE.BoxGeometry(1.9, 1.14, 0.14), velvet, 0, 1.84, 0.08, tilt));
  // Brass frame bars + crowning mini crest
  parts.push(paintPart(new THREE.BoxGeometry(2.22, 0.1, 0.22), gold, 0, 2.48, -0.24, tilt));
  parts.push(paintPart(new THREE.BoxGeometry(2.22, 0.1, 0.22), gold, 0, 1.22, 0.32, tilt));
  parts.push(paintPart(new THREE.SphereGeometry(0.14, 10, 8), gold, 0, 2.66, -0.32, 0, 0, 0, 1.2, 0.85, 0.85));

  return mergeParts(parts);
}

function buildMergedHallLanternPostsGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const wood = 0x674128;
  const iron = 0x2d343d;
  const brass = 0xd6a640;

  for (const l of LODGE_HUNT_LANTERNS) {
    const { x, y, z } = l;
    // Rounded timber & iron alpine pedestal post
    parts.push(paintPart(new THREE.CylinderGeometry(0.32, 0.42, 0.22, 10), iron, x, y + 0.11, z));
    parts.push(paintPart(new THREE.CylinderGeometry(0.14, 0.18, 1.55, 10), wood, x, y + 0.96, z));
    parts.push(paintPart(new THREE.TorusGeometry(0.19, 0.045, 7, 12), brass, x, y + 1.66, z, Math.PI * 0.5));
    // Wrought-iron lantern cradle (base plate, 4 slender corner ribs, pointed dome cap + finial ring)
    parts.push(paintPart(new THREE.CylinderGeometry(0.3, 0.24, 0.12, 8), iron, x, y + 1.78, z));
    for (let c = 0; c < 4; c++) {
      const a = (c / 4) * Math.PI * 2 + Math.PI * 0.25;
      parts.push(
        paintPart(
          new THREE.CylinderGeometry(0.025, 0.025, 0.66, 6),
          iron,
          x + Math.cos(a) * 0.24,
          y + 2.12,
          z + Math.sin(a) * 0.24,
        ),
      );
    }
    parts.push(paintPart(new THREE.ConeGeometry(0.36, 0.32, 8), iron, x, y + 2.58, z));
    parts.push(paintPart(new THREE.TorusGeometry(0.09, 0.028, 6, 10), brass, x, y + 2.8, z));
  }

  return mergeParts(parts);
}

function buildGoldenHarePedestalGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const stone = 0x8e8a84;
  const wood = 0x6a4328;
  const velvet = 0x9b2c2c;
  const gold = 0xe5b74a;

  // Tiered rounded alpine marble & walnut plinth with crimson cushion and gold nameplate
  parts.push(paintPart(new THREE.CylinderGeometry(1.42, 1.62, 0.28, 12), stone, 0, 0.14, 0));
  parts.push(paintPart(new THREE.CylinderGeometry(1.18, 1.32, 0.68, 12), wood, 0, 0.62, 0));
  parts.push(paintPart(new THREE.TorusGeometry(1.22, 0.07, 8, 18), gold, 0, 0.96, 0, Math.PI * 0.5));
  parts.push(paintPart(new THREE.CylinderGeometry(1.12, 1.16, 0.18, 12), velvet, 0, 1.06, 0));
  // Engraved brass plaque facing South entrance
  parts.push(paintPart(new THREE.BoxGeometry(0.95, 0.34, 0.1), gold, 0, 0.62, 1.24));

  return mergeParts(parts);
}

function buildGoldenHareSculptureGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const gold = 0xffd54f;
  const goldBright = 0xffe885;
  const goldWarm = 0xf2b52c;

  // Plump rounded seated hare body & cozy haunches
  parts.push(paintPart(new THREE.SphereGeometry(0.62, 14, 12), gold, 0, 1.66, -0.04, 0, 0, 0, 0.96, 1.12, 1.04));
  parts.push(paintPart(new THREE.SphereGeometry(0.36, 10, 8), goldWarm, -0.44, 1.38, -0.06, 0, 0, 0, 0.85, 0.78, 1.15));
  parts.push(paintPart(new THREE.SphereGeometry(0.36, 10, 8), goldWarm, 0.44, 1.38, -0.06, 0, 0, 0, 0.85, 0.78, 1.15));
  // Seated front paws + back feet
  parts.push(paintPart(new THREE.SphereGeometry(0.22, 10, 8), goldBright, -0.34, 1.24, 0.44, 0, 0, 0, 0.85, 0.55, 1.35));
  parts.push(paintPart(new THREE.SphereGeometry(0.22, 10, 8), goldBright, 0.34, 1.24, 0.44, 0, 0, 0, 0.85, 0.55, 1.35));
  // Fluffy rounded golden cotton tail
  parts.push(paintPart(new THREE.SphereGeometry(0.25, 10, 8), goldBright, 0, 1.4, -0.68));
  // Rounded head & cheerful snout cheeks
  parts.push(paintPart(new THREE.SphereGeometry(0.46, 14, 12), goldBright, 0, 2.46, 0.14, 0, 0, 0, 1.02, 0.96, 1.02));
  parts.push(paintPart(new THREE.SphereGeometry(0.22, 10, 8), gold, 0, 2.36, 0.52, 0, 0, 0, 1.15, 0.82, 0.78));
  // Tall expressive sculpted hare ears
  parts.push(paintPart(new THREE.SphereGeometry(0.16, 10, 8), goldBright, -0.22, 3.16, 0.04, -0.1, 0, 0.18, 0.82, 2.75, 0.58));
  parts.push(paintPart(new THREE.SphereGeometry(0.16, 10, 8), goldBright, 0.22, 3.16, 0.04, -0.1, 0, -0.18, 0.82, 2.75, 0.58));
  // Paws cradling a gleaming miniature golden carrot at chest height!
  parts.push(paintPart(new THREE.SphereGeometry(0.16, 8, 8), goldBright, -0.24, 1.88, 0.46));
  parts.push(paintPart(new THREE.SphereGeometry(0.16, 8, 8), goldBright, 0.24, 1.88, 0.46));
  parts.push(paintPart(new THREE.ConeGeometry(0.13, 0.54, 10), goldWarm, 0, 1.85, 0.56, Math.PI, 0, 0.22));
  // Subtle crowning laurel halo ring behind the hare
  parts.push(paintPart(new THREE.TorusGeometry(0.92, 0.045, 8, 22), goldBright, 0, 2.25, -0.15));

  return mergeParts(parts);
}

function buildKitchenBellGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const wood = 0x6f472b;
  const brass = 0xf2c14e;
  const brassBright = 0xffe48a;

  // Rounded dark walnut service pad + flared brass service bell dome + top ringer button
  parts.push(paintPart(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 12), wood, 0, 0.04, 0));
  parts.push(paintPart(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 12), brass, 0, 0.1, 0));
  parts.push(paintPart(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), brass, 0, 0.12, 0, 0, 0, 0, 1, 1.08, 1));
  parts.push(paintPart(new THREE.CylinderGeometry(0.045, 0.055, 0.09, 8), brassBright, 0, 0.4, 0));
  parts.push(paintPart(new THREE.SphereGeometry(0.08, 10, 8), brassBright, 0, 0.46, 0, 0, 0, 0, 1.15, 0.65, 1.15));

  return mergeParts(parts);
}

function buildKitchenIngredientGeo(kind: KitchenIngredientDef['kind']): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Subtle floating golden pickup ring underneath every glowing ingredient
  parts.push(paintPart(new THREE.TorusGeometry(0.46, 0.035, 6, 18), 0xffe57f, 0, -0.26, 0, Math.PI * 0.5));

  switch (kind) {
    case 'honey':
      parts.push(paintPart(new THREE.SphereGeometry(0.28, 10, 8), 0xf5a623, 0, 0.06, 0, 0, 0, 0, 1, 1.18, 1));
      parts.push(paintPart(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10), 0xfff2cc, 0, 0.38, 0));
      parts.push(paintPart(new THREE.TorusGeometry(0.22, 0.035, 6, 12), 0xd94b3d, 0, 0.31, 0, Math.PI * 0.5));
      break;
    case 'carrot':
      parts.push(paintPart(new THREE.ConeGeometry(0.21, 0.66, 10), 0xff851b, 0, 0.04, 0, Math.PI));
      parts.push(paintPart(new THREE.SphereGeometry(0.21, 10, 8), 0xff9a3c, 0, 0.36, 0, 0, 0, 0, 1, 0.6, 1));
      parts.push(paintPart(new THREE.ConeGeometry(0.11, 0.32, 6), 0x3aa357, 0, 0.56, 0));
      break;
    case 'flour':
      parts.push(paintPart(new THREE.SphereGeometry(0.32, 10, 8), 0xfaf0dc, 0, 0.08, 0, 0, 0, 0, 1.05, 1.12, 0.92));
      parts.push(paintPart(new THREE.TorusGeometry(0.17, 0.04, 6, 12), 0xc87f3c, 0, 0.36, 0, Math.PI * 0.5));
      parts.push(paintPart(new THREE.ConeGeometry(0.22, 0.2, 8), 0xf3e4c6, 0, 0.45, 0, Math.PI));
      break;
    case 'apple':
      parts.push(paintPart(new THREE.SphereGeometry(0.28, 12, 10), 0xe63946, 0, 0.1, 0, 0, 0, 0, 1.05, 0.95, 1.05));
      parts.push(paintPart(new THREE.CylinderGeometry(0.03, 0.035, 0.16, 6), 0x6b4226, 0, 0.4, 0));
      parts.push(paintPart(new THREE.SphereGeometry(0.11, 8, 6), 0x43a854, 0.11, 0.42, 0, 0, 0, -0.45, 1.25, 0.55, 0.7));
      break;
    case 'berries':
      parts.push(paintPart(new THREE.CylinderGeometry(0.32, 0.24, 0.28, 10), 0xba7c42, 0, 0.02, 0));
      parts.push(paintPart(new THREE.SphereGeometry(0.13, 8, 6), 0xa82868, -0.1, 0.22, 0.05));
      parts.push(paintPart(new THREE.SphereGeometry(0.13, 8, 6), 0xc93474, 0.11, 0.23, 0.06));
      parts.push(paintPart(new THREE.SphereGeometry(0.13, 8, 6), 0x8f225c, 0, 0.25, -0.09));
      break;
    case 'cheese':
      parts.push(paintPart(new THREE.CylinderGeometry(0.32, 0.32, 0.26, 12), 0xffcc33, 0, 0.06, 0));
      parts.push(paintPart(new THREE.CylinderGeometry(0.28, 0.28, 0.28, 12), 0xffe066, 0, 0.07, 0));
      break;
    case 'herbs':
      parts.push(paintPart(new THREE.ConeGeometry(0.24, 0.56, 8), 0x379c56, 0, 0.14, 0));
      parts.push(paintPart(new THREE.ConeGeometry(0.18, 0.44, 7), 0x52bd70, 0.12, 0.16, 0.06, 0.2, 0, -0.25));
      parts.push(paintPart(new THREE.TorusGeometry(0.13, 0.04, 6, 12), 0xe6a23c, 0, -0.04, 0, Math.PI * 0.5));
      break;
    case 'pie':
      parts.push(paintPart(new THREE.CylinderGeometry(0.36, 0.29, 0.18, 12), 0xdc9844, 0, 0.04, 0));
      parts.push(paintPart(new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), 0xf2b950, 0, 0.12, 0, 0, 0, 0, 1, 0.45, 1));
      break;
  }

  return mergeParts(parts);
}

function buildLostBunnySlipperGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const plush = 0xfff3e8;
  const blush = 0xf49bb4;
  const sole = 0xd6b092;
  const ribbon = 0xffcf4a;

  // Rounded cozy plush bunny slipper (sized generously enough to spot easily on phone!)
  parts.push(paintPart(new THREE.SphereGeometry(0.29, 12, 8), sole, 0, 0.08, 0, 0, 0, 0, 0.88, 0.35, 1.55));
  parts.push(paintPart(new THREE.SphereGeometry(0.28, 12, 10), plush, 0, 0.2, 0.04, 0, 0, 0, 0.88, 0.72, 1.48));
  // Cozy ankle cuff opening
  parts.push(paintPart(new THREE.TorusGeometry(0.19, 0.075, 8, 14), blush, 0, 0.34, -0.18, Math.PI * 0.46));
  // Cute round pink bunny nose on the toe
  parts.push(paintPart(new THREE.SphereGeometry(0.08, 8, 8), blush, 0, 0.25, 0.44));
  // Perky rounded bunny ears + blush inner ears
  parts.push(paintPart(new THREE.SphereGeometry(0.08, 8, 8), plush, -0.12, 0.46, 0.22, -0.18, 0, 0.24, 0.75, 2.2, 0.55));
  parts.push(paintPart(new THREE.SphereGeometry(0.08, 8, 8), plush, 0.12, 0.46, 0.22, -0.18, 0, -0.24, 0.75, 2.2, 0.55));
  parts.push(paintPart(new THREE.SphereGeometry(0.045, 6, 6), blush, -0.12, 0.47, 0.26, -0.18, 0, 0.24, 0.65, 1.75, 0.4));
  parts.push(paintPart(new THREE.SphereGeometry(0.045, 6, 6), blush, 0.12, 0.47, 0.26, -0.18, 0, -0.24, 0.65, 1.75, 0.4));
  // Little golden collar bow / sparkle ring so lost slippers subtly stand out from static decor
  parts.push(paintPart(new THREE.TorusGeometry(0.46, 0.025, 6, 18), ribbon, 0, 0.07, 0.04, Math.PI * 0.5));

  return mergeParts(parts);
}

// ============================================================================
// Main Grand Hare Lodge Golden Carrot Hunt System
// ============================================================================
export function createLodgeHuntSystem(): LodgeHuntSystem {
  const disposablesGeo: THREE.BufferGeometry[] = [];
  const disposablesMat: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposablesGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposablesMat.push(m);
    return m;
  };

  // Shared materials (ZERO lights added!)
  const matVertexProp = trackMat(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
    }),
  );
  const matGoldenPickup = trackMat(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: 0xffa818,
      emissiveIntensity: 0.46,
    }),
  );
  const matDisplayFoundCarrot = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffd645,
      emissive: 0xffa414,
      emissiveIntensity: 0.72,
    }),
  );
  const matDisplayOutlineCarrot = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe6c87a,
      transparent: true,
      opacity: 0.34,
      wireframe: true,
    }),
  );
  const matLanternUnlit = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0x78bce6,
      emissive: 0x265c85,
      emissiveIntensity: 0.48,
      transparent: true,
      opacity: 0.9,
    }),
  );
  const matLanternLit = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffe48f,
      emissive: 0xff9f24,
      emissiveIntensity: 0.92,
    }),
  );
  const matGoldenStatue = trackMat(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: 0xc97b08,
      emissiveIntensity: 0.44,
    }),
  );
  const matGlowingIngredient = trackMat(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: 0xffb830,
      emissiveIntensity: 0.52,
    }),
  );
  const matSlipper = trackMat(
    new THREE.MeshLambertMaterial({
      vertexColors: true,
      emissive: 0x7a4858,
      emissiveIntensity: 0.24,
    }),
  );
  const matSparkleBurst = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe46b,
    }),
  );
  const matBeaconGoldRing = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffdf66,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const matBeaconGoldBeam = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const matBeaconLanternRing = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x8be4ff,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const matBeaconLanternBeam = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x8be4ff,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const matBeaconSlipperRing = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffa6d0,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const matBeaconSlipperBeam = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffb8db,
      transparent: true,
      opacity: 0.17,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const matBeaconStar = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff3a8,
    }),
  );

  // Shared beacon geometries (zero extra lights, minimal draw calls)
  const floorRingGeo = trackGeo(new THREE.RingGeometry(0.62, 0.88, 24));
  const wideFloorRingGeo = trackGeo(new THREE.RingGeometry(0.86, 1.16, 24));
  const tallBeamGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.56, 2.8, 12, 1, true));
  const shortBeamGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.48, 2.05, 12, 1, true));
  const floatingHaloGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.036, 6, 18));
  const floatingStarGeo = trackGeo(new THREE.OctahedronGeometry(0.22, 0));

  // Root container + per-room containers
  const rootGroup = new THREE.Group();
  rootGroup.name = 'lodge_golden_carrot_hunt';
  rootGroup.visible = false;

  const hallGroup = new THREE.Group();
  hallGroup.name = 'lodge_hunt_hall';
  hallGroup.position.set(GRAND_LODGE_INTERIOR_CENTER.x, 0, GRAND_LODGE_INTERIOR_CENTER.z);
  hallGroup.visible = false;

  const kitchenCfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_KITCHEN_ID];
  const kitchenGroup = new THREE.Group();
  kitchenGroup.name = 'lodge_hunt_kitchen';
  kitchenGroup.position.set(kitchenCfg.centerX, 0, kitchenCfg.centerZ);
  kitchenGroup.visible = false;

  const libraryCfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_LIBRARY_ID];
  const libraryGroup = new THREE.Group();
  libraryGroup.name = 'lodge_hunt_library';
  libraryGroup.position.set(libraryCfg.centerX, 0, libraryCfg.centerZ);
  libraryGroup.visible = false;

  const guestsCfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_GUESTS_ID];
  const guestsGroup = new THREE.Group();
  guestsGroup.name = 'lodge_hunt_guests';
  guestsGroup.position.set(guestsCfg.centerX, 0, guestsCfg.centerZ);
  guestsGroup.visible = false;

  const cellarCfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_CELLAR_ID];
  const cellarGroup = new THREE.Group();
  cellarGroup.name = 'lodge_hunt_cellar';
  cellarGroup.position.set(cellarCfg.centerX, 0, cellarCfg.centerZ);
  cellarGroup.visible = false;

  rootGroup.add(hallGroup, kitchenGroup, libraryGroup, guestsGroup, cellarGroup);

  // --------------------------------------------------------------------------
  // 1. GRAND HALL VISUALS (11 draw calls max!)
  // --------------------------------------------------------------------------
  // 1A. 6-Carrot Display Stand (1 merged stand + 2 InstancedMeshes for found/outline slots = 3 draw calls!)
  const displayGroup = new THREE.Group();
  displayGroup.position.set(HUNT_DISPLAY_LOCAL.x, HUNT_DISPLAY_LOCAL.y, HUNT_DISPLAY_LOCAL.z);
  displayGroup.rotation.y = HUNT_DISPLAY_LOCAL.rotY;
  const displayStandMesh = new THREE.Mesh(trackGeo(buildDisplayStandGeo()), matVertexProp);
  displayGroup.add(displayStandMesh);

  const slotCarrotGeo = trackGeo(buildSculptedGoldenCarrotGeo(0.46, false));
  const displayFoundInst = new THREE.InstancedMesh(slotCarrotGeo, matDisplayFoundCarrot, 6);
  const displayOutlineInst = new THREE.InstancedMesh(slotCarrotGeo, matDisplayOutlineCarrot, 6);
  displayFoundInst.count = 0;
  displayOutlineInst.count = 6;
  const displayAuraRing = new THREE.Mesh(wideFloorRingGeo, matBeaconGoldRing);
  displayAuraRing.rotation.x = -Math.PI * 0.5;
  displayAuraRing.position.set(0, 0.06, 0.35);
  displayGroup.add(displayFoundInst, displayOutlineInst, displayAuraRing);
  hallGroup.add(displayGroup);

  // Precompute the 6 neat display slot local transforms on the tilted lectern face (2 rows of 3)
  const displaySlotMatrices: THREE.Matrix4[] = [];
  {
    const slotDummy = new THREE.Object3D();
    const tilt = -0.42;
    for (let idx = 0; idx < 6; idx++) {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const localX = (col - 1) * 0.58;
      const localBoardY = row === 0 ? 0.27 : -0.25;
      const localZOffset = 0.19;
      // Rotate board-local offset by lectern tilt around X, centered at (0, 1.84, 0.08)
      const cosT = Math.cos(tilt);
      const sinT = Math.sin(tilt);
      const sy = 1.84 + localBoardY * cosT - localZOffset * sinT;
      const sz = 0.08 + localBoardY * sinT + localZOffset * cosT;
      slotDummy.position.set(localX, sy, sz);
      slotDummy.rotation.set(tilt, 0, 0);
      slotDummy.scale.setScalar(1);
      slotDummy.updateMatrix();
      displaySlotMatrices.push(slotDummy.matrix.clone());
    }
  }

  // 1B. 3 Hall Lanterns (1 merged posts mesh + 3 globes + beckoning unlit beacons!)
  const lanternPostsMesh = new THREE.Mesh(trackGeo(buildMergedHallLanternPostsGeo()), matVertexProp);
  hallGroup.add(lanternPostsMesh);

  const lanternGlobeGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 1));
  const lanternGlobeById = new Map<string, THREE.Mesh>();
  const lanternBeaconById = new Map<
    string,
    { group: THREE.Group; ring: THREE.Mesh; halo: THREE.Mesh }
  >();
  for (const l of LODGE_HUNT_LANTERNS) {
    const globe = new THREE.Mesh(lanternGlobeGeo, matLanternUnlit);
    globe.position.set(l.x, l.y + 2.12, l.z);
    globe.scale.set(0.95, 1.25, 0.95);
    hallGroup.add(globe);
    lanternGlobeById.set(l.id, globe);

    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(l.x, l.y, l.z);
    const ring = new THREE.Mesh(floorRingGeo, matBeaconLanternRing);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.07;
    const beam = new THREE.Mesh(shortBeamGeo, matBeaconLanternBeam);
    beam.position.y = 1.2;
    const halo = new THREE.Mesh(floatingHaloGeo, matBeaconLanternRing);
    halo.position.y = 2.12;
    halo.rotation.x = Math.PI * 0.36;
    beaconGroup.add(ring, beam, halo);
    hallGroup.add(beaconGroup);
    lanternBeaconById.set(l.id, { group: beaconGroup, ring, halo });
  }

  // 1C. Balcony Explore Golden Carrot + tall golden shimmer beacon
  const bigGoldenCarrotGeo = trackGeo(buildSculptedGoldenCarrotGeo(1.18, true));
  const balconyCarrotMesh = new THREE.Mesh(bigGoldenCarrotGeo, matGoldenPickup);
  balconyCarrotMesh.position.set(
    BALCONY_CARROT_LOCAL.x,
    BALCONY_CARROT_LOCAL.y + 1.52,
    BALCONY_CARROT_LOCAL.z,
  );
  hallGroup.add(balconyCarrotMesh);

  const balconyCarrotBeaconGroup = new THREE.Group();
  balconyCarrotBeaconGroup.position.set(
    BALCONY_CARROT_LOCAL.x,
    BALCONY_CARROT_LOCAL.y,
    BALCONY_CARROT_LOCAL.z,
  );
  const balconyCarrotRing = new THREE.Mesh(wideFloorRingGeo, matBeaconGoldRing);
  balconyCarrotRing.rotation.x = -Math.PI * 0.5;
  balconyCarrotRing.position.y = 0.07;
  const balconyCarrotBeam = new THREE.Mesh(tallBeamGeo, matBeaconGoldBeam);
  balconyCarrotBeam.position.y = 1.45;
  balconyCarrotBeaconGroup.add(balconyCarrotRing, balconyCarrotBeam);
  hallGroup.add(balconyCarrotBeaconGroup);

  // 1D. Fireplace Puzzle Golden Carrot + shimmer beacon (visible only after all 3 lanterns lit!)
  const fireplaceCarrotMesh = new THREE.Mesh(bigGoldenCarrotGeo, matGoldenPickup);
  fireplaceCarrotMesh.position.set(
    FIREPLACE_CARROT_LOCAL.x,
    FIREPLACE_CARROT_LOCAL.y + 1.15,
    FIREPLACE_CARROT_LOCAL.z,
  );
  fireplaceCarrotMesh.visible = false;
  hallGroup.add(fireplaceCarrotMesh);

  const fireplaceCarrotBeaconGroup = new THREE.Group();
  fireplaceCarrotBeaconGroup.position.set(
    FIREPLACE_CARROT_LOCAL.x,
    FIREPLACE_CARROT_LOCAL.y,
    FIREPLACE_CARROT_LOCAL.z,
  );
  const fireplaceCarrotRing = new THREE.Mesh(wideFloorRingGeo, matBeaconGoldRing);
  fireplaceCarrotRing.rotation.x = -Math.PI * 0.5;
  fireplaceCarrotRing.position.y = 0.07;
  const fireplaceCarrotBeam = new THREE.Mesh(tallBeamGeo, matBeaconGoldBeam);
  fireplaceCarrotBeam.position.y = 1.45;
  fireplaceCarrotBeaconGroup.add(fireplaceCarrotRing, fireplaceCarrotBeam);
  fireplaceCarrotBeaconGroup.visible = false;
  hallGroup.add(fireplaceCarrotBeaconGroup);

  // 1E. Golden Hare Statue (2 draw calls: pedestal + golden hare, visible only at 6/6!)
  const statueGroup = new THREE.Group();
  statueGroup.position.set(
    GOLDEN_HARE_STATUE_LOCAL.x,
    GOLDEN_HARE_STATUE_LOCAL.y,
    GOLDEN_HARE_STATUE_LOCAL.z,
  );
  const statuePedestalMesh = new THREE.Mesh(trackGeo(buildGoldenHarePedestalGeo()), matVertexProp);
  const statueHareMesh = new THREE.Mesh(trackGeo(buildGoldenHareSculptureGeo()), matGoldenStatue);
  statueGroup.add(statuePedestalMesh, statueHareMesh);
  statueGroup.visible = false;
  hallGroup.add(statueGroup);

  // --------------------------------------------------------------------------
  // 2. KITCHEN VISUALS (1 Dinner Bell + beacon + 8 Glowing Ingredients)
  // --------------------------------------------------------------------------
  const kitchenBellMesh = new THREE.Mesh(trackGeo(buildKitchenBellGeo()), matVertexProp);
  kitchenBellMesh.position.set(KITCHEN_BELL_LOCAL.x, KITCHEN_BELL_LOCAL.y, KITCHEN_BELL_LOCAL.z);
  kitchenGroup.add(kitchenBellMesh);

  const kitchenBellBeaconGroup = new THREE.Group();
  kitchenBellBeaconGroup.position.set(
    KITCHEN_BELL_LOCAL.x,
    KITCHEN_BELL_LOCAL.y,
    KITCHEN_BELL_LOCAL.z,
  );
  const kitchenBellHalo = new THREE.Mesh(floatingHaloGeo, matBeaconGoldRing);
  kitchenBellHalo.rotation.x = Math.PI * 0.5;
  kitchenBellHalo.position.y = 0.24;
  const kitchenBellStar = new THREE.Mesh(floatingStarGeo, matBeaconStar);
  kitchenBellStar.position.y = 0.94;
  kitchenBellBeaconGroup.add(kitchenBellHalo, kitchenBellStar);
  kitchenGroup.add(kitchenBellBeaconGroup);

  const ingredientMeshes: Array<{ def: KitchenIngredientDef; mesh: THREE.Mesh }> = [];
  for (const def of LODGE_HUNT_KITCHEN_INGREDIENTS) {
    const mesh = new THREE.Mesh(trackGeo(buildKitchenIngredientGeo(def.kind)), matGlowingIngredient);
    mesh.position.set(def.x, 0.85, def.z);
    mesh.visible = false;
    kitchenGroup.add(mesh);
    ingredientMeshes.push({ def, mesh });
  }

  // --------------------------------------------------------------------------
  // 3. LOST BUNNY SLIPPERS (with rose-gold floor rings, shimmer beams & floating stars!)
  // --------------------------------------------------------------------------
  const sharedSlipperGeo = trackGeo(buildLostBunnySlipperGeo());
  const slipperMeshById = new Map<string, THREE.Mesh>();
  const slipperBeaconById = new Map<
    string,
    { group: THREE.Group; ring: THREE.Mesh; gem: THREE.Group }
  >();
  const roomGroupForSlipper = (roomId: BunnySlipperDef['roomId']): THREE.Group => {
    if (roomId === GRAND_LODGE_LIBRARY_ID) return libraryGroup;
    if (roomId === GRAND_LODGE_GUESTS_ID) return guestsGroup;
    return cellarGroup;
  };
  for (const s of LODGE_HUNT_SLIPPERS) {
    const parent = roomGroupForSlipper(s.roomId);
    const mesh = new THREE.Mesh(sharedSlipperGeo, matSlipper);
    mesh.position.set(s.x, 0.02, s.z);
    mesh.rotation.y = s.rotY;
    parent.add(mesh);
    slipperMeshById.set(s.id, mesh);

    const beaconGroup = new THREE.Group();
    beaconGroup.position.set(s.x, 0, s.z);
    const ring = new THREE.Mesh(floorRingGeo, matBeaconSlipperRing);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.y = 0.06;
    const beam = new THREE.Mesh(shortBeamGeo, matBeaconSlipperBeam);
    beam.position.y = 1.04;
    const gem = new THREE.Group();
    gem.position.y = 1.26;
    const star = new THREE.Mesh(floatingStarGeo, matBeaconStar);
    const halo = new THREE.Mesh(floatingHaloGeo, matBeaconSlipperRing);
    halo.rotation.x = Math.PI * 0.38;
    halo.scale.setScalar(0.84);
    gem.add(star, halo);
    beaconGroup.add(ring, beam, gem);
    parent.add(beaconGroup);
    slipperBeaconById.set(s.id, { group: beaconGroup, ring, gem });
  }

  // --------------------------------------------------------------------------
  // 4. LIGHTWEIGHT GOLDEN CELEBRATION SPARKLE BURST (1 draw call only while active!)
  // --------------------------------------------------------------------------
  const BURST_COUNT = 12;
  const burstGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
  const burstInst = new THREE.InstancedMesh(burstGeo, matSparkleBurst, BURST_COUNT);
  burstInst.visible = false;
  burstInst.frustumCulled = false;
  rootGroup.add(burstInst);

  let burstTimer = 0;
  const burstOrigin = new THREE.Vector3();
  const burstDirs: THREE.Vector3[] = [];
  for (let i = 0; i < BURST_COUNT; i++) {
    const a = (i / BURST_COUNT) * Math.PI * 2;
    burstDirs.push(new THREE.Vector3(Math.cos(a) * 1.9, 1.8 + (i % 3) * 0.55, Math.sin(a) * 1.9));
  }
  const burstDummy = new THREE.Object3D();

  const triggerSparkleBurst = (worldX: number, worldY: number, worldZ: number) => {
    burstOrigin.set(worldX, worldY, worldZ);
    burstTimer = 0.85;
    burstInst.visible = true;
  };

  // --------------------------------------------------------------------------
  // Runtime State
  // --------------------------------------------------------------------------
  let currentRoomId: string | null = null;
  let bellWobbleTimer = 0;
  let slipperHudPulseTimer = 0;
  let hintCardOpen = false;
  let lastHintCallbacks: LodgeHuntCallbacks | null = null;

  let kitchenRush: {
    timeLeft: number;
    collectedIds: Set<string>;
  } | null = null;

  const ensureLodgeHuntArrays = (lodgeState: LodgeSaveState) => {
    if (!Array.isArray(lodgeState.huntCarrots)) lodgeState.huntCarrots = [];
    if (!Array.isArray(lodgeState.litLanterns)) lodgeState.litLanterns = [];
    if (!Array.isArray(lodgeState.foundSlippers)) lodgeState.foundSlippers = [];
    if (lodgeState.cellarGoldenCarrotFound && !lodgeState.huntCarrots.includes('cellar')) {
      lodgeState.huntCarrots = [...lodgeState.huntCarrots, 'cellar'];
    }
  };

  const syncFromSave = (lodgeState: LodgeSaveState) => {
    ensureLodgeHuntArrays(lodgeState);
    const foundCarrots = new Set<LodgeHuntCarrotId>(lodgeState.huntCarrots);
    if (lodgeState.cellarGoldenCarrotFound) foundCarrots.add('cellar');

    // Update 6-carrot display slots (found glow, missing outline)
    let foundIdx = 0;
    let outlineIdx = 0;
    for (let i = 0; i < LODGE_HUNT_CARROT_ORDER.length; i++) {
      const id = LODGE_HUNT_CARROT_ORDER[i];
      if (foundCarrots.has(id)) {
        displayFoundInst.setMatrixAt(foundIdx++, displaySlotMatrices[i]);
      } else {
        displayOutlineInst.setMatrixAt(outlineIdx++, displaySlotMatrices[i]);
      }
    }
    displayFoundInst.count = foundIdx;
    displayOutlineInst.count = outlineIdx;
    displayFoundInst.instanceMatrix.needsUpdate = true;
    displayOutlineInst.instanceMatrix.needsUpdate = true;

    // Update 3 Hall lantern globes + unlit beckoning beacons
    const litSet = new Set<string>(lodgeState.litLanterns);
    for (const l of LODGE_HUNT_LANTERNS) {
      const isLit = litSet.has(l.id);
      const globe = lanternGlobeById.get(l.id);
      if (globe) {
        globe.material = isLit ? matLanternLit : matLanternUnlit;
      }
      const beacon = lanternBeaconById.get(l.id);
      if (beacon) {
        beacon.group.visible = !isLit;
      }
    }

    // Update Balcony & Fireplace Golden Carrots + beacons + Display Stand aura + Golden Hare Statue
    balconyCarrotMesh.visible = !foundCarrots.has('balcony');
    balconyCarrotBeaconGroup.visible = balconyCarrotMesh.visible;
    const allLanternsLit = LODGE_HUNT_LANTERNS.every((l) => litSet.has(l.id));
    fireplaceCarrotMesh.visible = allLanternsLit && !foundCarrots.has('lanterns');
    fireplaceCarrotBeaconGroup.visible = fireplaceCarrotMesh.visible;
    const allFound = foundCarrots.size >= LODGE_HUNT_CARROT_ORDER.length;
    displayAuraRing.visible = !allFound;
    statueGroup.visible = allFound;
    kitchenBellBeaconGroup.visible = !foundCarrots.has('kitchen') && !kitchenRush;

    // Update 5 Lost Bunny Slippers + rose-gold beacons
    const slipperSet = new Set<string>(lodgeState.foundSlippers);
    for (const s of LODGE_HUNT_SLIPPERS) {
      const show = !slipperSet.has(s.id);
      const mesh = slipperMeshById.get(s.id);
      if (mesh) {
        mesh.visible = show;
      }
      const beacon = slipperBeaconById.get(s.id);
      if (beacon) {
        beacon.group.visible = show;
      }
    }
  };

  const awardHuntCarrot = (
    carrotId: LodgeHuntCarrotId,
    title: string,
    subtitle: string,
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
    burstPos?: { x: number; y: number; z: number },
  ): boolean => {
    ensureLodgeHuntArrays(lodgeState);
    if (lodgeState.huntCarrots.includes(carrotId)) return false;

    lodgeState.huntCarrots = [...lodgeState.huntCarrots, carrotId];
    if (carrotId === 'cellar') {
      lodgeState.cellarGoldenCarrotFound = true;
    }

    syncFromSave(lodgeState);
    if (burstPos) {
      triggerSparkleBurst(burstPos.x, burstPos.y, burstPos.z);
    }

    const totalNow = getFoundHuntCarrotCount(lodgeState);
    const fullSubtitle = `${subtitle} · Lodge Hunt ${totalNow}/6`;
    callbacks.onAwardGoldenCarrot(carrotId, title, fullSubtitle);

    if (totalNow >= LODGE_HUNT_CARROT_ORDER.length) {
      callbacks.onAllSixComplete();
    }
    callbacks.onStateChanged(true);
    return true;
  };

  const reconcileRetroactiveRewards = (
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ): boolean => {
    ensureLodgeHuntArrays(lodgeState);
    let awardedAny = false;

    // 1. Existing Cellar Golden Carrot counts as found without double payout
    if (lodgeState.cellarGoldenCarrotFound && !lodgeState.huntCarrots.includes('cellar')) {
      lodgeState.huntCarrots = [...lodgeState.huntCarrots, 'cellar'];
    }

    // 3. Collect: All 8 Lodge Keepsakes -> award immediately if save already has all 8!
    if (
      lodgeState.foundKeepsakes.length >= LODGE_KEEPSAKES.length &&
      !lodgeState.huntCarrots.includes('keepsakes')
    ) {
      awardedAny =
        awardHuntCarrot(
          'keepsakes',
          'Keepsake Master Golden Carrot!',
          'All 8 Lodge Keepsakes found · +1 Golden Carrot',
          lodgeState,
          callbacks,
        ) || awardedAny;
    }

    // 6. Hide & Seek: If cloud merge completed all 5 slippers, award cleanly once
    if (
      LODGE_HUNT_SLIPPERS.every((s) => lodgeState.foundSlippers.includes(s.id)) &&
      !lodgeState.huntCarrots.includes('slippers')
    ) {
      awardedAny =
        awardHuntCarrot(
          'slippers',
          'Slipper Seeker Golden Carrot!',
          'All 5 lost bunny slippers found · +1 Golden Carrot',
          lodgeState,
          callbacks,
        ) || awardedAny;
    }

    syncFromSave(lodgeState);
    return awardedAny;
  };

  const recordCellarCarrotClaimed = (
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => {
    const wasAlreadyCounted =
      Array.isArray(lodgeState.huntCarrots) && lodgeState.huntCarrots.includes('cellar');
    lodgeState.cellarGoldenCarrotFound = true;
    ensureLodgeHuntArrays(lodgeState);
    syncFromSave(lodgeState);
    triggerSparkleBurst(
      cellarCfg.centerX + 7.75,
      1.6,
      cellarCfg.centerZ - 2.9,
    );
    if (!wasAlreadyCounted && getFoundHuntCarrotCount(lodgeState) >= LODGE_HUNT_CARROT_ORDER.length) {
      callbacks.onAllSixComplete();
    }
  };

  const hideKitchenIngredients = () => {
    for (const item of ingredientMeshes) {
      item.mesh.visible = false;
    }
  };

  const cancelActiveRun = () => {
    if (kitchenRush) {
      kitchenRush = null;
      hideKitchenIngredients();
    }
    if (hintCardOpen) {
      hintCardOpen = false;
      lastHintCallbacks?.onDismissHintCard?.();
    }
  };

  const startKitchenRush = (callbacks: LodgeHuntCallbacks) => {
    bellWobbleTimer = 0.65;
    kitchenRush = {
      timeLeft: KITCHEN_RUSH_DURATION_SEC,
      collectedIds: new Set<string>(),
    };
    for (const item of ingredientMeshes) {
      item.mesh.visible = true;
    }
    triggerSparkleBurst(
      kitchenCfg.centerX + KITCHEN_BELL_LOCAL.x,
      KITCHEN_BELL_LOCAL.y + 0.55,
      kitchenCfg.centerZ + KITCHEN_BELL_LOCAL.z,
    );
    callbacks.onPlaySound('bell');
    callbacks.onToast({
      kind: 'trial',
      title: 'Dinner Bell Rung! Kitchen Rush!',
      subtitle: `Grab all ${LODGE_HUNT_KITCHEN_INGREDIENTS.length} glowing ingredients in ${KITCHEN_RUSH_DURATION_SEC}s!`,
    });
    callbacks.onStateChanged(false);
  };

  const collectKitchenIngredient = (
    item: { def: KitchenIngredientDef; mesh: THREE.Mesh },
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => {
    if (!kitchenRush || kitchenRush.collectedIds.has(item.def.id)) return;
    kitchenRush.collectedIds.add(item.def.id);
    item.mesh.visible = false;
    const worldX = kitchenCfg.centerX + item.def.x;
    const worldZ = kitchenCfg.centerZ + item.def.z;
    triggerSparkleBurst(worldX, 1.0, worldZ);

    const count = kitchenRush.collectedIds.size;
    const total = LODGE_HUNT_KITCHEN_INGREDIENTS.length;
    if (count >= total) {
      const elapsedSec = Math.max(0.1, KITCHEN_RUSH_DURATION_SEC - kitchenRush.timeLeft);
      kitchenRush = null;
      hideKitchenIngredients();
      const awarded = awardHuntCarrot(
        'kitchen',
        'Kitchen Rush Golden Carrot!',
        `All ${total} ingredients in ${elapsedSec.toFixed(1)}s · +1 Golden Carrot`,
        lodgeState,
        callbacks,
        { x: worldX, y: 1.2, z: worldZ },
      );
      if (!awarded) {
        callbacks.onPlaySound('quest');
        callbacks.onToast({
          kind: 'discovery',
          title: 'Kitchen Rush Complete!',
          subtitle: `Grabbed all ${total} ingredients in ${elapsedSec.toFixed(1)}s! (Golden carrot already earned)`,
        });
        callbacks.onStateChanged(false);
      }
    } else {
      callbacks.onPlaySound('carrot');
      callbacks.onStateChanged(false);
    }
  };

  const collectSlipper = (
    slipper: BunnySlipperDef,
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => {
    ensureLodgeHuntArrays(lodgeState);
    if (lodgeState.foundSlippers.includes(slipper.id)) return;

    lodgeState.foundSlippers = [...lodgeState.foundSlippers, slipper.id];
    slipperHudPulseTimer = 5.5;
    syncFromSave(lodgeState);

    const cfg = LODGE_WING_ROOM_MAP[slipper.roomId];
    const wx = cfg.centerX + slipper.x;
    const wz = cfg.centerZ + slipper.z;
    triggerSparkleBurst(wx, 0.7, wz);

    const count = lodgeState.foundSlippers.length;
    const total = LODGE_HUNT_SLIPPERS.length;
    if (count >= total) {
      const awarded = awardHuntCarrot(
        'slippers',
        'Slipper Seeker Golden Carrot!',
        'All 5 lost bunny slippers found · +1 Golden Carrot',
        lodgeState,
        callbacks,
        { x: wx, y: 1.0, z: wz },
      );
      if (!awarded) {
        callbacks.onPlaySound('chime');
        callbacks.onStateChanged(true);
      }
    } else {
      callbacks.onPlaySound('chime');
      callbacks.onToast({
        kind: 'discovery',
        title: `Lost Bunny Slipper Found! (${count}/${total})`,
        subtitle: `Keep searching the Library, Guest Rooms & Cellar!`,
      });
      callbacks.onStateChanged(true);
    }
  };

  const lightHallLantern = (
    lantern: HallLanternDef,
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => {
    ensureLodgeHuntArrays(lodgeState);
    if (lodgeState.litLanterns.includes(lantern.id)) return;

    lodgeState.litLanterns = [...lodgeState.litLanterns, lantern.id];
    syncFromSave(lodgeState);

    const wx = GRAND_LODGE_INTERIOR_CENTER.x + lantern.x;
    const wy = lantern.y + 2.12;
    const wz = GRAND_LODGE_INTERIOR_CENTER.z + lantern.z;
    triggerSparkleBurst(wx, wy, wz);

    const litCount = lodgeState.litLanterns.length;
    if (litCount >= LODGE_HUNT_LANTERNS.length) {
      callbacks.onPlaySound('quest');
      callbacks.onToast({
        kind: 'discovery',
        title: 'All 3 Hall Lanterns Lit!',
        subtitle: 'A Golden Carrot appeared by the Great Fireplace!',
      });
    } else {
      callbacks.onPlaySound('chime');
      callbacks.onToast({
        kind: 'info',
        title: `${lantern.floorLabel} Lantern Lit (${litCount}/3)`,
        subtitle: 'Light one unlit lantern on each floor of the Grand Hall!',
      });
    }
    callbacks.onStateChanged(true);
  };

  const setActiveRoom = (roomId: string | null) => {
    if (currentRoomId === GRAND_LODGE_KITCHEN_ID && roomId !== GRAND_LODGE_KITCHEN_ID) {
      cancelActiveRun();
    }
    if (hintCardOpen && roomId !== GRAND_LODGE_ID) {
      hintCardOpen = false;
      lastHintCallbacks?.onDismissHintCard?.();
    }
    currentRoomId = roomId;
    const inAnyLodgeRoom =
      roomId === GRAND_LODGE_ID ||
      roomId === GRAND_LODGE_KITCHEN_ID ||
      roomId === GRAND_LODGE_LIBRARY_ID ||
      roomId === GRAND_LODGE_GUESTS_ID ||
      roomId === GRAND_LODGE_CELLAR_ID;
    rootGroup.visible = inAnyLodgeRoom;
    hallGroup.visible = roomId === GRAND_LODGE_ID;
    kitchenGroup.visible = roomId === GRAND_LODGE_KITCHEN_ID;
    libraryGroup.visible = roomId === GRAND_LODGE_LIBRARY_ID;
    guestsGroup.visible = roomId === GRAND_LODGE_GUESTS_ID;
    cellarGroup.visible = roomId === GRAND_LODGE_CELLAR_ID;
  };

  const update = (
    time: number,
    dt: number,
    activeRoomId: string | null,
    playerPos: THREE.Vector3,
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ) => {
    if (slipperHudPulseTimer > 0) {
      slipperHudPulseTimer = Math.max(0, slipperHudPulseTimer - dt);
    }

    // Animate golden sparkle burst if active
    if (burstTimer > 0) {
      burstTimer = Math.max(0, burstTimer - dt);
      const prog = 1 - burstTimer / 0.85;
      const scale = Math.max(0.01, (1 - prog) * 1.15);
      for (let i = 0; i < BURST_COUNT; i++) {
        const d = burstDirs[i];
        burstDummy.position.set(
          burstOrigin.x + d.x * prog,
          burstOrigin.y + d.y * prog - 1.4 * prog * prog,
          burstOrigin.z + d.z * prog,
        );
        burstDummy.rotation.set(time * 5 + i, time * 4 + i, 0);
        burstDummy.scale.setScalar(scale);
        burstDummy.updateMatrix();
        burstInst.setMatrixAt(i, burstDummy.matrix);
      }
      burstInst.instanceMatrix.needsUpdate = true;
      if (burstTimer <= 0) {
        burstInst.visible = false;
      }
    }

    if (hintCardOpen) {
      const stillAtDisplay =
        activeRoomId === GRAND_LODGE_ID &&
        playerPos.y <= 2.2 &&
        Math.hypot(
          playerPos.x - (GRAND_LODGE_INTERIOR_CENTER.x + HUNT_DISPLAY_LOCAL.x),
          playerPos.z - (GRAND_LODGE_INTERIOR_CENTER.z + HUNT_DISPLAY_LOCAL.z + 0.55),
        ) <= 3.5;
      if (!stillAtDisplay) {
        hintCardOpen = false;
        callbacks.onDismissHintCard?.();
      }
    }

    if (activeRoomId === GRAND_LODGE_ID) {
      const lx = playerPos.x - GRAND_LODGE_INTERIOR_CENTER.x;
      const lz = playerPos.z - GRAND_LODGE_INTERIOR_CENTER.z;

      // Animate & proximity-pickup Balcony Golden Carrot (super easy on mobile!)
      if (balconyCarrotMesh.visible) {
        balconyCarrotMesh.rotation.y = time * 1.6;
        balconyCarrotMesh.position.y = BALCONY_CARROT_LOCAL.y + 1.52 + Math.sin(time * 2.8) * 0.14;
        balconyCarrotRing.scale.setScalar(0.92 + Math.sin(time * 3.6) * 0.12);
        if (
          Math.abs(playerPos.y - BALCONY_CARROT_LOCAL.y) <= 1.8 &&
          Math.hypot(lx - BALCONY_CARROT_LOCAL.x, lz - BALCONY_CARROT_LOCAL.z) <= 1.85
        ) {
          awardHuntCarrot(
            'balcony',
            'Top Balcony Golden Carrot!',
            'Explored the Grand Hall Sky Overlook · +1 Golden Carrot',
            lodgeState,
            callbacks,
            {
              x: GRAND_LODGE_INTERIOR_CENTER.x + BALCONY_CARROT_LOCAL.x,
              y: BALCONY_CARROT_LOCAL.y + 1.6,
              z: GRAND_LODGE_INTERIOR_CENTER.z + BALCONY_CARROT_LOCAL.z,
            },
          );
        }
      }

      // Animate & proximity-pickup Fireplace Puzzle Golden Carrot
      if (fireplaceCarrotMesh.visible) {
        fireplaceCarrotMesh.rotation.y = time * 1.8;
        fireplaceCarrotMesh.position.y = FIREPLACE_CARROT_LOCAL.y + 1.15 + Math.sin(time * 3.1) * 0.12;
        fireplaceCarrotRing.scale.setScalar(0.92 + Math.sin(time * 3.8 + 1.1) * 0.12);
        if (
          Math.abs(playerPos.y - FIREPLACE_CARROT_LOCAL.y) <= 1.8 &&
          Math.hypot(lx - FIREPLACE_CARROT_LOCAL.x, lz - FIREPLACE_CARROT_LOCAL.z) <= 1.85
        ) {
          awardHuntCarrot(
            'lanterns',
            'Hearth Lanterns Golden Carrot!',
            'Lit all 3 Hall Lanterns · +1 Golden Carrot',
            lodgeState,
            callbacks,
            {
              x: GRAND_LODGE_INTERIOR_CENTER.x + FIREPLACE_CARROT_LOCAL.x,
              y: FIREPLACE_CARROT_LOCAL.y + 1.25,
              z: GRAND_LODGE_INTERIOR_CENTER.z + FIREPLACE_CARROT_LOCAL.z,
            },
          );
        }
      }

      // Gentle pulse on 6-Carrot Display Stand aura while incomplete
      if (displayAuraRing.visible) {
        displayAuraRing.scale.setScalar(0.94 + Math.sin(time * 3.1) * 0.09);
      }

      // Subtle pulse on lit lantern globes & beckoning motion on unlit lanterns
      const litLanternsArr = lodgeState.litLanterns ?? [];
      for (let i = 0; i < LODGE_HUNT_LANTERNS.length; i++) {
        const l = LODGE_HUNT_LANTERNS[i];
        const globe = lanternGlobeById.get(l.id);
        const beacon = lanternBeaconById.get(l.id);
        const isLit = litLanternsArr.includes(l.id);
        if (globe) {
          if (isLit) {
            const pulse = 1 + Math.sin(time * 5.2 + l.x) * 0.06;
            globe.scale.set(0.95 * pulse, 1.25 * pulse, 0.95 * pulse);
          } else {
            const pulse = 1 + Math.sin(time * 3.6 + i) * 0.08;
            globe.scale.set(0.98 * pulse, 1.28 * pulse, 0.98 * pulse);
          }
        }
        if (beacon && beacon.group.visible) {
          beacon.ring.scale.setScalar(0.92 + Math.sin(time * 3.8 + i * 1.4) * 0.13);
          beacon.halo.rotation.z = time * 2.1 + i;
          beacon.halo.position.y = 2.12 + Math.sin(time * 3.2 + i) * 0.12;
        }
      }
    } else if (activeRoomId === GRAND_LODGE_KITCHEN_ID) {
      if (bellWobbleTimer > 0) {
        bellWobbleTimer = Math.max(0, bellWobbleTimer - dt);
        kitchenBellMesh.rotation.z = Math.sin(bellWobbleTimer * 34) * 0.18 * (bellWobbleTimer / 0.65);
      } else {
        kitchenBellMesh.rotation.z = 0;
      }

      const showBellBeacon = !(lodgeState.huntCarrots ?? []).includes('kitchen') && !kitchenRush;
      kitchenBellBeaconGroup.visible = showBellBeacon;
      if (showBellBeacon) {
        kitchenBellHalo.scale.setScalar(0.92 + Math.sin(time * 3.8) * 0.12);
        kitchenBellStar.rotation.y = time * 2.4;
        kitchenBellStar.position.y = 0.94 + Math.sin(time * 3.6) * 0.1;
      }

      if (kitchenRush) {
        kitchenRush.timeLeft = Math.max(0, kitchenRush.timeLeft - dt);
        const lx = playerPos.x - kitchenCfg.centerX;
        const lz = playerPos.z - kitchenCfg.centerZ;

        for (let i = 0; i < ingredientMeshes.length; i++) {
          const item = ingredientMeshes[i];
          if (!item.mesh.visible) continue;
          item.mesh.rotation.y = time * 2.1 + i * 0.65;
          item.mesh.position.y = 0.85 + Math.sin(time * 3.4 + i) * 0.11;
          // Easy walk-over auto-pickup for mobile friendliness!
          if (Math.hypot(lx - item.def.x, lz - item.def.z) <= 1.75) {
            collectKitchenIngredient(item, lodgeState, callbacks);
            if (!kitchenRush) break;
          }
        }

        if (kitchenRush && kitchenRush.timeLeft <= 0) {
          kitchenRush = null;
          hideKitchenIngredients();
          callbacks.onPlaySound('interact');
          callbacks.onToast({
            kind: 'info',
            title: "Time's Up! Kitchen Rush Ended",
            subtitle: 'Free to retry — ring the Dinner Bell anytime!',
          });
          callbacks.onStateChanged(false);
        }
      }
    } else if (
      activeRoomId === GRAND_LODGE_LIBRARY_ID ||
      activeRoomId === GRAND_LODGE_GUESTS_ID ||
      activeRoomId === GRAND_LODGE_CELLAR_ID
    ) {
      const cfg = LODGE_WING_ROOM_MAP[activeRoomId];
      const lx = playerPos.x - cfg.centerX;
      const lz = playerPos.z - cfg.centerZ;
      for (let i = 0; i < LODGE_HUNT_SLIPPERS.length; i++) {
        const s = LODGE_HUNT_SLIPPERS[i];
        if (s.roomId !== activeRoomId) continue;
        const mesh = slipperMeshById.get(s.id);
        if (!mesh || !mesh.visible) continue;
        mesh.position.y = 0.04 + Math.sin(time * 2.8 + s.x) * 0.03;
        const beacon = slipperBeaconById.get(s.id);
        if (beacon && beacon.group.visible) {
          beacon.ring.scale.setScalar(0.92 + Math.sin(time * 3.8 + i) * 0.12);
          beacon.gem.rotation.y = time * 2.3 + i;
          beacon.gem.position.y = 1.26 + Math.sin(time * 3.4 + i) * 0.12;
        }
        // Easy walk-over pickup on phone if you walk right onto the slipper!
        if (Math.hypot(lx - s.x, lz - s.z) <= 1.25) {
          collectSlipper(s, lodgeState, callbacks);
          break;
        }
      }
    }
  };

  const resolveInteraction = (
    activeRoomId: string | null,
    playerPos: THREE.Vector3,
    lodgeState: LodgeSaveState,
    callbacks: LodgeHuntCallbacks,
  ): LodgeHuntResolvedInteraction | null => {
    ensureLodgeHuntArrays(lodgeState);

    if (activeRoomId === GRAND_LODGE_ID) {
      const lx = playerPos.x - GRAND_LODGE_INTERIOR_CENTER.x;
      const lz = playerPos.z - GRAND_LODGE_INTERIOR_CENTER.z;

      // 1. Balcony Explore Golden Carrot
      if (
        balconyCarrotMesh.visible &&
        Math.abs(playerPos.y - BALCONY_CARROT_LOCAL.y) <= 1.9 &&
        Math.hypot(lx - BALCONY_CARROT_LOCAL.x, lz - BALCONY_CARROT_LOCAL.z) <= 2.75
      ) {
        return {
          info: {
            id: 'lodge_hunt_balcony_carrot',
            kind: 'lodge_golden_carrot',
            label: 'Claim Top Balcony Golden Carrot!',
            actionShort: 'Grab Carrot',
            description: 'A gleaming golden carrot overlooking the Grand Hall!',
            canAct: true,
          },
          execute: () => {
            awardHuntCarrot(
              'balcony',
              'Top Balcony Golden Carrot!',
              'Explored the Grand Hall Sky Overlook · +1 Golden Carrot',
              lodgeState,
              callbacks,
              {
                x: GRAND_LODGE_INTERIOR_CENTER.x + BALCONY_CARROT_LOCAL.x,
                y: BALCONY_CARROT_LOCAL.y + 1.6,
                z: GRAND_LODGE_INTERIOR_CENTER.z + BALCONY_CARROT_LOCAL.z,
              },
            );
          },
        };
      }

      // 2. Fireplace Puzzle Golden Carrot
      if (
        fireplaceCarrotMesh.visible &&
        Math.abs(playerPos.y - FIREPLACE_CARROT_LOCAL.y) <= 1.9 &&
        Math.hypot(lx - FIREPLACE_CARROT_LOCAL.x, lz - FIREPLACE_CARROT_LOCAL.z) <= 2.75
      ) {
        return {
          info: {
            id: 'lodge_hunt_fireplace_carrot',
            kind: 'lodge_golden_carrot',
            label: 'Claim Fireplace Golden Carrot!',
            actionShort: 'Grab Carrot',
            description: 'Reward for lighting all 3 Grand Hall lanterns!',
            canAct: true,
          },
          execute: () => {
            awardHuntCarrot(
              'lanterns',
              'Hearth Lanterns Golden Carrot!',
              'Lit all 3 Hall Lanterns · +1 Golden Carrot',
              lodgeState,
              callbacks,
              {
                x: GRAND_LODGE_INTERIOR_CENTER.x + FIREPLACE_CARROT_LOCAL.x,
                y: FIREPLACE_CARROT_LOCAL.y + 1.25,
                z: GRAND_LODGE_INTERIOR_CENTER.z + FIREPLACE_CARROT_LOCAL.z,
              },
            );
          },
        };
      }

      // 3. Unlit Hall Lanterns (one per floor)
      for (const l of LODGE_HUNT_LANTERNS) {
        if (lodgeState.litLanterns.includes(l.id)) continue;
        if (Math.abs(playerPos.y - l.y) > 1.9) continue;
        if (Math.hypot(lx - l.x, lz - l.z) <= 2.75) {
          return {
            info: {
              id: `lodge_hunt_${l.id}`,
              kind: 'lodge_search',
              label: `Light ${l.floorLabel} Lantern`,
              actionShort: 'Light Lantern',
              description: `Light all 3 unlit Hall lanterns (${lodgeState.litLanterns.length}/3 lit).`,
              canAct: true,
            },
            execute: () => lightHallLantern(l, lodgeState, callbacks),
          };
        }
      }

      // 4. 6-Carrot Hunt Display Stand beside Keepsake Shelf
      if (
        playerPos.y <= 2.0 &&
        Math.hypot(lx - HUNT_DISPLAY_LOCAL.x, lz - (HUNT_DISPLAY_LOCAL.z + 0.55)) <= 2.6
      ) {
        const foundCount = getFoundHuntCarrotCount(lodgeState);
        return {
          info: {
            id: 'lodge_hunt_display',
            kind: 'lodge_golden_carrot',
            label: `Golden Carrot Display (${foundCount}/6)`,
            actionShort: foundCount >= 6 ? '6/6 Complete' : `Hints (${foundCount}/6)`,
            description:
              foundCount >= 6
                ? 'All 6 Lodge Golden Carrots found! The Golden Hare Statue shines in the Hall!'
                : 'Inspect for a one-line hint for each missing Golden Carrot.',
            canAct: true,
          },
          execute: () => {
            callbacks.onPlaySound('interact');
            const missingHints = getMissingHuntCarrotHints(lodgeState);
            if (missingHints.length === 0) {
              hintCardOpen = false;
              callbacks.onToast({
                kind: 'discovery',
                title: 'Golden Carrot Hunt Complete! (6/6)',
                subtitle: 'The Golden Hare Statue shines proudly in the Grand Hall!',
              });
            } else {
              hintCardOpen = true;
              lastHintCallbacks = callbacks;
              callbacks.onToast({
                kind: 'info',
                title: `Lodge Hunt (${foundCount}/6 Found)`,
                lines: missingHints,
                sticky: true,
              });
            }
          },
        };
      }

      // 5. Golden Hare Statue (unlocked at 6/6)
      if (
        statueGroup.visible &&
        playerPos.y <= 2.0 &&
        Math.hypot(lx - GOLDEN_HARE_STATUE_LOCAL.x, lz - GOLDEN_HARE_STATUE_LOCAL.z) <= 3.0
      ) {
        return {
          info: {
            id: 'lodge_hunt_statue',
            kind: 'lodge_golden_carrot',
            label: 'Admire Golden Hare Statue',
            actionShort: 'Admire Statue',
            description: 'Trophy for finding all 6 Grand Hare Lodge Golden Carrots!',
            canAct: true,
          },
          execute: () => {
            callbacks.onPlaySound('chime');
            triggerSparkleBurst(
              GRAND_LODGE_INTERIOR_CENTER.x + GOLDEN_HARE_STATUE_LOCAL.x,
              2.3,
              GRAND_LODGE_INTERIOR_CENTER.z + GOLDEN_HARE_STATUE_LOCAL.z,
            );
            callbacks.onToast({
              kind: 'discovery',
              title: 'Golden Hare of Pinecrest',
              subtitle: 'Honoring the finder of all 6 Grand Hare Lodge Golden Carrots!',
            });
          },
        };
      }
    } else if (activeRoomId === GRAND_LODGE_KITCHEN_ID) {
      const lx = playerPos.x - kitchenCfg.centerX;
      const lz = playerPos.z - kitchenCfg.centerZ;

      // Active Kitchen Ingredient interact fallback
      if (kitchenRush) {
        for (const item of ingredientMeshes) {
          if (!item.mesh.visible) continue;
          if (Math.hypot(lx - item.def.x, lz - item.def.z) <= 2.45) {
            return {
              info: {
                id: `lodge_hunt_${item.def.id}`,
                kind: 'lodge_golden_carrot',
                label: `Grab ${item.def.name}`,
                actionShort: 'Grab',
                description: `Kitchen Rush (${kitchenRush.collectedIds.size}/${LODGE_HUNT_KITCHEN_INGREDIENTS.length})`,
                canAct: true,
              },
              execute: () => collectKitchenIngredient(item, lodgeState, callbacks),
            };
          }
        }
      }

      // Dinner Bell on SE corner of the baking table
      if (Math.hypot(lx - KITCHEN_BELL_LOCAL.x, lz - KITCHEN_BELL_LOCAL.z) <= 2.85) {
        const alreadyWon = lodgeState.huntCarrots.includes('kitchen');
        return {
          info: {
            id: 'lodge_hunt_kitchen_bell',
            kind: 'lodge_search',
            label: kitchenRush
              ? 'Restart Kitchen Rush (40s)'
              : alreadyWon
                ? 'Ring Dinner Bell (Replay Rush)'
                : 'Ring Dinner Bell (40s Rush)',
            actionShort: kitchenRush ? 'Restart' : 'Ring Bell',
            description:
              'Grab all 8 glowing Kitchen ingredients within 40 seconds! Free to retry.',
            canAct: true,
          },
          execute: () => startKitchenRush(callbacks),
        };
      }
    } else if (
      activeRoomId === GRAND_LODGE_LIBRARY_ID ||
      activeRoomId === GRAND_LODGE_GUESTS_ID ||
      activeRoomId === GRAND_LODGE_CELLAR_ID
    ) {
      const cfg = LODGE_WING_ROOM_MAP[activeRoomId];
      const lx = playerPos.x - cfg.centerX;
      const lz = playerPos.z - cfg.centerZ;
      for (const s of LODGE_HUNT_SLIPPERS) {
        if (s.roomId !== activeRoomId) continue;
        if (lodgeState.foundSlippers.includes(s.id)) continue;
        if (Math.hypot(lx - s.x, lz - s.z) <= 2.75) {
          return {
            info: {
              id: `lodge_hunt_${s.id}`,
              kind: 'lodge_search',
              label: `Pick Up Lost Bunny Slipper (${lodgeState.foundSlippers.length}/${LODGE_HUNT_SLIPPERS.length})`,
              actionShort: 'Pick Up',
              description: `A fuzzy lost bunny slipper hidden in the ${s.roomLabel}!`,
              canAct: true,
            },
            execute: () => collectSlipper(s, lodgeState, callbacks),
          };
        }
      }
    }

    return null;
  };

  const getHudState = (
    activeRoomId: string | null,
    lodgeState: LodgeSaveState,
  ): LodgeHuntHudState | null => {
    // 1. Kitchen Rush timer: shown ONLY while the 40s Kitchen run is active
    if (activeRoomId === GRAND_LODGE_KITCHEN_ID && kitchenRush) {
      return {
        mode: 'kitchen_rush',
        title: 'Rush',
        progressText: `${kitchenRush.collectedIds.size}/${LODGE_HUNT_KITCHEN_INGREDIENTS.length}`,
        detail: 'Grab glowing ingredients!',
        timeText: `${kitchenRush.timeLeft.toFixed(1)}s`,
      };
    }

    // 2. Slipper counter: shown ONLY while in a slipper room (or briefly right after finding one)
    //    AND the player has started finding slippers (1..4 found, not yet complete!)
    const foundCount = lodgeState.foundSlippers?.length ?? 0;
    const total = LODGE_HUNT_SLIPPERS.length;
    const inSlipperRoom =
      activeRoomId === GRAND_LODGE_LIBRARY_ID ||
      activeRoomId === GRAND_LODGE_GUESTS_ID ||
      activeRoomId === GRAND_LODGE_CELLAR_ID;
    if (foundCount > 0 && foundCount < total && (inSlipperRoom || slipperHudPulseTimer > 0)) {
      return {
        mode: 'slippers',
        title: 'Slippers',
        progressText: `${foundCount}/${total}`,
        detail: 'Library, Guest Rooms & Cellar',
      };
    }

    return null;
  };

  const dispose = () => {
    for (const g of disposablesGeo) g.dispose();
    for (const m of disposablesMat) m.dispose();
    disposablesGeo.length = 0;
    disposablesMat.length = 0;
  };

  return {
    group: rootGroup,
    setActiveRoom,
    syncFromSave,
    reconcileRetroactiveRewards,
    recordCellarCarrotClaimed,
    update,
    resolveInteraction,
    getHudState,
    isKitchenRushActive: () => kitchenRush !== null,
    cancelActiveRun,
    dispose,
  };
}
