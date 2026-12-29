import * as THREE from 'three';
import { setFittedFont, signFont, toTitleCase } from './signLettering';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ProceduralMaterialSet } from './materials';
import { LodgeSaveState } from './types';
import {
  buildHallKeepsakeShelf,
  buildWingRoom,
  BuiltWingRoom,
  CELLAR_GOLDEN_CARROT_LOCAL,
  createSearchSpotRig,
  createTreasureBadgeTexture,
  getSearchSpotRemainingMinutes,
  GRAND_LODGE_BATHHOUSE_ID,
  GRAND_LODGE_CELLAR_ID,
  GRAND_LODGE_COSTUME_ATTIC_ID,
  GRAND_LODGE_GUESTS_ID,
  GRAND_LODGE_KITCHEN_ID,
  GRAND_LODGE_LIBRARY_ID,
  GRAND_LODGE_OBSERVATORY_ID,
  GRAND_LODGE_TOY_WORKSHOP_ID,
  GRAND_LODGE_WING_ROOMS,
  HALL_KEEPSAKE_SHELF_LOCAL,
  isLodgeWingRoomId,
  isSearchSpotReady,
  KeepsakeShelfRig,
  LODGE_SEARCH_COOLDOWN_MS,
  LODGE_SEARCH_SPOTS,
  LODGE_WING_ROOM_MAP,
  LodgeSearchPopKind,
  LodgeSearchSpotDef,
  LodgeWingRoomConfig,
  LodgeWingRoomId,
  SearchSpotRuntime,
  SharedLodgeMaterials,
  SharedSearchSpotResources,
} from './grandLodgeRooms';
import type { LodgeRoomsExtraSystem } from './lodgeRoomsExtra';

export {
  CELLAR_GOLDEN_CARROT_LOCAL,
  getSearchSpotRemainingMinutes,
  GRAND_LODGE_BATHHOUSE_ID,
  GRAND_LODGE_CELLAR_ID,
  GRAND_LODGE_COSTUME_ATTIC_ID,
  GRAND_LODGE_GUESTS_ID,
  GRAND_LODGE_KITCHEN_ID,
  GRAND_LODGE_LIBRARY_ID,
  GRAND_LODGE_OBSERVATORY_ID,
  GRAND_LODGE_TOY_WORKSHOP_ID,
  GRAND_LODGE_WING_ROOMS,
  HALL_KEEPSAKE_SHELF_LOCAL,
  isLodgeWingRoomId,
  isSearchSpotReady,
  LODGE_SEARCH_COOLDOWN_MS,
  LODGE_SEARCH_SPOTS,
  LODGE_WING_ROOM_MAP,
};
export type { LodgeSearchPopKind, LodgeSearchSpotDef, LodgeWingRoomConfig, LodgeWingRoomId };

// ============================================================================
// Grand Hare Lodge — World Anchors, Interior Bounds & Collision Types
// ============================================================================
export const GRAND_LODGE_ID = 'grand_hare_lodge';

export function isGrandLodgeInteriorId(id: string | null | undefined): boolean {
  return id === GRAND_LODGE_ID || isLodgeWingRoomId(id);
}

/** World position overlooking Pinecrest Lake & Pinecrest Mountain Town, clear of river/paths/town. */
export const GRAND_LODGE_POS = { x: -120, z: -182 };
export const GRAND_LODGE_ROTATION = 0.22; // Faces SSE across Pinecrest Lake & valley

/** Interior world anchor off-map around x = 1000. */
export const GRAND_LODGE_INTERIOR_CENTER = { x: 1000, z: 0 };
export const GRAND_LODGE_INTERIOR_HALF_W = 28; // 56m wide
export const GRAND_LODGE_INTERIOR_HALF_D = 20; // 40m deep
export const GRAND_LODGE_INTERIOR_HEIGHT = 22; // 22m cathedral ridge height

const COS_R = Math.cos(GRAND_LODGE_ROTATION);
const SIN_R = Math.sin(GRAND_LODGE_ROTATION);

/** Local position of front double-door threshold mat directly in front of the double doors (doors sit at z=15.12, porch z=15..19.8). */
export const GRAND_LODGE_DOOR_LOCAL = { x: 0, z: 16.6 };

/** World-space exterior doorway mat coordinates for HOUSE_DOORS. */
export const GRAND_LODGE_OUTSIDE_DOOR = {
  x: GRAND_LODGE_POS.x + GRAND_LODGE_DOOR_LOCAL.x * COS_R + GRAND_LODGE_DOOR_LOCAL.z * SIN_R,
  z: GRAND_LODGE_POS.z - GRAND_LODGE_DOOR_LOCAL.x * SIN_R + GRAND_LODGE_DOOR_LOCAL.z * COS_R,
};

export interface LodgeBoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blocksCamera?: boolean;
  cameraOnly?: boolean;
  /** Present ONLY on upper-level main-hall overlook guardrails that the bunny can intentionally Hop over. */
  vaultRail?: {
    inwardX: number;
    inwardZ: number;
    floorY: number;
  };
}

export interface GrandLodgeSystem {
  exteriorGroup: THREE.Group;
  interiorGroup: THREE.Group;
  /** Toggle exterior near/far LOD by camera distance, and step lazy interior building when nearby. */
  updateOutdoor: (
    camPos: THREE.Vector3,
    playerPos: THREE.Vector3,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => void;
  /** Animate subtle interior firelight embers, chandelier shimmer, room animations & search pops. */
  updateInterior: (
    time: number,
    dt: number,
    activeRoomId: string,
    lodgeState: LodgeSaveState,
  ) => void;
  /** Ensure the Hall or a specific Wing Room is 100% built & pre-compiled before stepping inside. */
  ensureInteriorBuilt: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    roomId?: string,
  ) => void;
  /** Show ONLY the active lodge room (Grand Hall or 1 wing room), or hide all when outdoors/other house. */
  setInteriorVisible: (visible: boolean, activeRoomId?: string | null) => void;
  /** Sync Keepsake Shelf, Cellar Golden Carrot, and search spot ready sparkles with SaveData.lodge. */
  syncLodgeSaveVisuals: (lodgeState: LodgeSaveState) => void;
  /** Find the closest searchable spot in the active room checking BOTH height and horizontal distance. */
  findNearbySearchSpot: (roomId: string, worldPos: THREE.Vector3) => LodgeSearchSpotDef | null;
  /** Trigger the <1s open + item-pop animation for a searchable spot. */
  triggerSearchSpotAnim: (spotId: string, popKind: LodgeSearchPopKind) => void;
  /** True when standing near the one-time Golden Carrot pedestal in the Cellar. */
  isNearCellarGoldenCarrot: (roomId: string, worldPos: THREE.Vector3) => boolean;
  /** True when standing in front of the Keepsake Shelf by the Grand Hall fireplace. */
  isNearKeepsakeShelf: (roomId: string, worldPos: THREE.Vector3) => boolean;
  getExteriorWalkableHeight: (worldX: number, worldZ: number, actorY?: number) => number | null;
  resolveExteriorCollisions: (pos: THREE.Vector3, radius: number) => void;
  getExteriorCameraOccluders: () => Array<{
    cx: number;
    cz: number;
    cosR: number;
    sinR: number;
    halfW: number;
    halfD: number;
    minY: number;
    maxY: number;
  }>;
  setDoorOpen: (open01: number) => void;
  getInteriorFloorHeight: (worldX: number, worldZ: number, actorY?: number, roomId?: string) => number;
  /** Check if bunny is right next to an upper-level main-room railing when pressing Hop; returns launch velocity into Great Hall or null. */
  tryVaultBalconyRailing: (
    worldPos: THREE.Vector3,
    playerYaw: number,
    moveDirX: number,
    moveDirZ: number,
  ) => { vx: number; vz: number } | null;
  resolveInteriorCollisions: (
    pos: THREE.Vector3,
    radius: number,
    roomId?: string,
    allowVaultPass?: boolean,
  ) => void;
  clampInteriorCamera: (target: THREE.Vector3, desiredPos: THREE.Vector3, roomId?: string) => void;
  dispose: () => void;
}

// ============================================================================
// Geometry Merging & Box-Transform Helpers
// ============================================================================
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();

function prepGeoForMerge(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const cnt = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  // Keep only standard attributes so mergeGeometries never fails on mismatched buffers
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  raw.dispose();
  return g;
}

function remapUvQuad(
  g: THREE.BufferGeometry,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
): THREE.BufferGeometry {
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

function transformGeo(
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
  const g = prepGeoForMerge(raw);
  if (uvQuad) {
    remapUvQuad(g, uvQuad[0], uvQuad[1], uvQuad[2], uvQuad[3]);
  }
  _tmpEuler.set(rx, ry, rz);
  _tmpQuat.setFromEuler(_tmpEuler);
  _tmpPos.set(x, y, z);
  _tmpScale.set(sx, sy, sz);
  _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
  g.applyMatrix4(_tmpMat4);
  return g;
}

function makeTriPrismGeo(width: number, height: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  // Normalize UVs cleanly into [0,1] for atlas sampling
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + hw) / Math.max(0.1, width), pos.getY(i) / Math.max(0.1, height));
    }
    uv.needsUpdate = true;
  }
  return geo;
}

function makeSingleSidedTriGeo(width: number, height: number): THREE.BufferGeometry {
  const hw = width * 0.5;
  const positions = new Float32Array([-hw, 0, 0, hw, 0, 0, 0, height, 0]);
  const normals = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const uvs = new Float32Array([0, 0, 1, 0, 0.5, 1]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  return geo;
}

/** Keeps ONLY triangles facing inward into the room so when the camera glides outside a single-sided perimeter wall, 100% of wall-mounted doors/windows/portraits backface-cull cleanly with zero stray edges! */
function keepOnlyInwardFaces(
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
    const dot = (nx * ix + ny * iy + nz * iz) / len;
    if (dot < minDot) continue;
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

class MaterialBucketMerger {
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

// ============================================================================
// 4 Shared Procedural Texture Sheets (2048px Laptop / 1024px Phone)
// ============================================================================
interface LodgeTextureSheets {
  /** Sheet 1 (2x2): TL timber logs, TR snowy cedar shingles, BL honey floorboards, BR riverstone masonry */
  architecture: THREE.CanvasTexture;
  /** Sheet 2 (2x2): TL 2-storey bookshelf spines, TR woven lodge rug & plaid, BL wing doors & plaques, BR 4 bunny portraits + crest */
  decor: THREE.CanvasTexture;
  /** Sheet 3 (Full): Painterly sunlit mountain & Pinecrest Lake window panorama with mullions */
  windowVista: THREE.CanvasTexture;
  /** Sheet 4 (2x2): TL soft contact shadow, TR warm painted light pool, BL carrot lantern glass, BR hearth embers */
  lightShadow: THREE.CanvasTexture;
}

function makeSeededRand(seedInit: number) {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createLodgeTextureSheets(isMobile: boolean, maxAniso: number): LodgeTextureSheets {
  const S = isMobile ? 1024 : 2048;
  const H = S / 2;

  const finalize = (c: HTMLCanvasElement, repeat = false): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(4, maxAniso);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  // --- SHEET 1: Architecture Atlas (2x2) ---
  // Note: Canvas y=0 is TOP, which maps to UV v=1.0!
  // So Canvas TOP half (y: 0..H) => UV v in [0.5, 1.0], BOTTOM half (y: H..S) => UV v in [0.0, 0.5].
  const c1 = document.createElement('canvas');
  c1.width = S;
  c1.height = S;
  const g1 = c1.getContext('2d')!;
  const r1 = makeSeededRand(104729);

  // TL (u: 0..0.5, v: 0.5..1.0): Stacked mountain cedar logs with chinking & shadow bevels
  {
    g1.fillStyle = '#7b4c2a';
    g1.fillRect(0, 0, H, H);
    const rows = 8;
    const rh = H / rows;
    for (let i = 0; i < rows; i++) {
      const y0 = i * rh;
      const grad = g1.createLinearGradient(0, y0, 0, y0 + rh);
      grad.addColorStop(0, '#5a3319');
      grad.addColorStop(0.16, '#8b5731');
      grad.addColorStop(0.48, '#a46b3e');
      grad.addColorStop(0.84, '#704120');
      grad.addColorStop(1, '#3d200e');
      g1.fillStyle = grad;
      g1.fillRect(0, y0, H, rh);
      // Warm cream chinking line between logs
      g1.fillStyle = 'rgba(232, 212, 178, 0.28)';
      g1.fillRect(0, y0 + rh - Math.max(2, rh * 0.06), H, Math.max(2, rh * 0.05));
      // Wood grain streaks
      for (let k = 0; k < 24; k++) {
        g1.strokeStyle = k % 2 === 0 ? 'rgba(65,34,14,0.22)' : 'rgba(218,168,112,0.14)';
        g1.lineWidth = Math.max(1, S * 0.0014);
        const gy = y0 + rh * (0.15 + r1() * 0.7);
        g1.beginPath();
        g1.moveTo(0, gy);
        g1.bezierCurveTo(H * 0.3, gy + (r1() - 0.5) * rh * 0.25, H * 0.7, gy + (r1() - 0.5) * rh * 0.25, H, gy);
        g1.stroke();
      }
    }
  }

  // TR (u: 0.5..1.0, v: 0.5..1.0): Deep alpine slate-cedar scalloped shingles (rich visible roof!)
  {
    g1.save();
    g1.translate(H, 0);
    g1.fillStyle = '#2d3a47';
    g1.fillRect(0, 0, H, H);
    const rows = 14;
    const cols = 10;
    const rh = H / rows;
    const cw = H / cols;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x0 = c * cw + offset;
        const shade = Math.floor((r1() - 0.5) * 24);
        const warmMix = r1() > 0.65 ? 10 : 0;
        g1.fillStyle = `rgb(${54 + shade + warmMix}, ${66 + shade + Math.floor(warmMix * 0.4)}, ${82 + shade - warmMix})`;
        g1.beginPath();
        g1.roundRect(x0 + 1, y0 + 1, cw - 2, rh - 1, [2, 2, cw * 0.28, cw * 0.28]);
        g1.fill();
        // Crisp dark overlap shadow under each scalloped shingle
        g1.fillStyle = 'rgba(14, 19, 28, 0.48)';
        g1.fillRect(x0, y0 + rh - Math.max(2, rh * 0.16), cw, Math.max(2, rh * 0.16));
        // Subtle warm timber bevel highlight near top of shingle
        g1.fillStyle = 'rgba(195, 212, 232, 0.12)';
        g1.fillRect(x0 + 3, y0 + 2, cw - 6, Math.max(1.5, rh * 0.12));
      }
    }
    g1.restore();
  }

  // BL (u: 0..0.5, v: 0..0.5): Warm honey-oak great hall floorboards with subtle bevels
  {
    g1.save();
    g1.translate(0, H);
    g1.fillStyle = '#b47a47';
    g1.fillRect(0, 0, H, H);
    const planks = 12;
    const ph = H / planks;
    for (let i = 0; i < planks; i++) {
      const y0 = i * ph;
      const warm = (r1() - 0.5) * 26;
      g1.fillStyle = `rgb(${182 + warm}, ${126 + warm * 0.75}, ${74 + warm * 0.5})`;
      g1.fillRect(0, y0, H, ph);
      // Soft plank groove
      g1.fillStyle = 'rgba(64, 35, 14, 0.34)';
      g1.fillRect(0, y0, H, Math.max(1.5, ph * 0.05));
      // Staggered butt joint
      const jx = ((i * 0.37 + 0.18) % 1) * H;
      g1.fillRect(jx, y0, Math.max(1.5, H * 0.004), ph);
      // Warm highlight grain
      g1.fillStyle = 'rgba(255, 224, 172, 0.12)';
      g1.fillRect(0, y0 + ph * 0.18, H, ph * 0.22);
    }
    g1.restore();
  }

  // BR (u: 0.5..1.0, v: 0..0.5): Cyclopean mountain riverstone masonry with warm mortar AO
  {
    g1.save();
    g1.translate(H, H);
    g1.fillStyle = '#5c5a57';
    g1.fillRect(0, 0, H, H);
    const rows = 9;
    const rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      let cx = -(r % 2) * (H * 0.07);
      while (cx < H) {
        const sw = H * (0.12 + r1() * 0.12);
        const pad = Math.max(2.5, H * 0.008);
        const tone = Math.floor(118 + r1() * 44);
        const warmTint = Math.floor((r1() - 0.3) * 18);
        g1.fillStyle = `rgb(${tone + warmTint}, ${tone + Math.floor(warmTint * 0.5)}, ${tone - Math.floor(warmTint * 0.4)})`;
        g1.beginPath();
        g1.roundRect(cx + pad, y0 + pad, sw - pad * 2, rh - pad * 2, Math.max(4, H * 0.015));
        g1.fill();
        // Top sunlit bevel & bottom shadow bevel
        g1.fillStyle = 'rgba(255, 250, 238, 0.22)';
        g1.fillRect(cx + pad + 3, y0 + pad + 2, sw - pad * 2 - 6, rh * 0.16);
        g1.fillStyle = 'rgba(32, 30, 34, 0.26)';
        g1.fillRect(cx + pad + 3, y0 + rh - pad - rh * 0.16, sw - pad * 2 - 6, rh * 0.16);
        cx += sw;
      }
    }
    g1.restore();
  }

  // --- SHEET 2: Decor Atlas (2x2) ---
  const c2 = document.createElement('canvas');
  c2.width = S;
  c2.height = S;
  const g2 = c2.getContext('2d')!;
  const r2 = makeSeededRand(55901);

  // TL (u: 0..0.5, v: 0.5..1.0): Two-storey bookshelf colorful storybook spines & shelf shadows
  {
    g2.fillStyle = '#4a2b16';
    g2.fillRect(0, 0, H, H);
    const shelves = 6;
    const sh = H / shelves;
    const palette = ['#b83b3b', '#2f6d8c', '#3d7d4e', '#d18e2e', '#744c8c', '#c75d38', '#445a78', '#8c3d59'];
    for (let sIdx = 0; sIdx < shelves; sIdx++) {
      const y0 = sIdx * sh;
      // Dark interior alcove shadow
      g2.fillStyle = '#2b170b';
      g2.fillRect(0, y0 + sh * 0.1, H, sh * 0.78);
      let bx = H * 0.03;
      while (bx < H * 0.94) {
        const bw = H * (0.028 + r2() * 0.036);
        const bh = sh * (0.54 + r2() * 0.26);
        if (r2() > 0.1) {
          g2.fillStyle = palette[Math.floor(r2() * palette.length)];
          g2.fillRect(bx, y0 + sh * 0.88 - bh, bw - 2, bh);
          // Gold foil spine bands
          g2.fillStyle = 'rgba(255, 224, 130, 0.65)';
          g2.fillRect(bx + 2, y0 + sh * 0.88 - bh * 0.78, bw - 6, Math.max(2, sh * 0.03));
          g2.fillRect(bx + 2, y0 + sh * 0.88 - bh * 0.22, bw - 6, Math.max(2, sh * 0.03));
        }
        bx += bw;
      }
      // Solid oak shelf plank with top highlight
      g2.fillStyle = '#7c4c26';
      g2.fillRect(0, y0 + sh * 0.88, H, sh * 0.12);
      g2.fillStyle = 'rgba(255, 220, 165, 0.22)';
      g2.fillRect(0, y0 + sh * 0.88, H, sh * 0.03);
    }
  }

  // TR (u: 0.5..1.0, v: 0.5..1.0): Rich woven alpine hearth rug & tartan mountain blanket pattern
  {
    g2.save();
    g2.translate(H, 0);
    g2.fillStyle = '#8b2e33';
    g2.fillRect(0, 0, H, H);
    // Cream outer border & evergreen diamond band
    const pad = H * 0.06;
    g2.strokeStyle = '#f2dfc0';
    g2.lineWidth = H * 0.025;
    g2.strokeRect(pad, pad, H - pad * 2, H - pad * 2);
    g2.strokeStyle = '#2d5c45';
    g2.lineWidth = H * 0.04;
    g2.strokeRect(pad * 2.1, pad * 2.1, H - pad * 4.2, H - pad * 4.2);
    // Warm golden inner field with alpine geometric diamonds & bunny-ear motif
    g2.fillStyle = '#c45b3b';
    g2.fillRect(pad * 2.8, pad * 2.8, H - pad * 5.6, H - pad * 5.6);
    g2.fillStyle = '#f2cf7e';
    const cx = H * 0.5;
    const cy = H * 0.5;
    g2.beginPath();
    g2.moveTo(cx, cy - H * 0.22);
    g2.lineTo(cx + H * 0.24, cy);
    g2.lineTo(cx, cy + H * 0.22);
    g2.lineTo(cx - H * 0.24, cy);
    g2.closePath();
    g2.fill();
    g2.fillStyle = '#2d5c45';
    g2.beginPath();
    g2.moveTo(cx, cy - H * 0.12);
    g2.lineTo(cx + H * 0.13, cy);
    g2.lineTo(cx, cy + H * 0.12);
    g2.lineTo(cx - H * 0.13, cy);
    g2.closePath();
    g2.fill();
    // Subtle woven textile crosshatch
    g2.strokeStyle = 'rgba(255, 245, 224, 0.09)';
    g2.lineWidth = Math.max(1, S * 0.0015);
    for (let i = 0; i < H; i += Math.max(6, H / 48)) {
      g2.beginPath();
      g2.moveTo(0, i);
      g2.lineTo(H, i);
      g2.moveTo(i, 0);
      g2.lineTo(i, H);
      g2.stroke();
    }
    g2.restore();
  }

  // BL (u: 0..0.5, v: 0..0.5): 4-Row Carved Wooden Signs (top 44%) + Paneled Oak Lodge Door Leaf (bottom 56%)
  {
    g2.save();
    g2.translate(0, H);
    // Lower 56% (canvas y: 0.44*H..H => UV v: 0..0.28): Paneled oak door planks, recessed bevels & iron straps
    const doorTop = H * 0.44;
    const doorH = H - doorTop;
    g2.fillStyle = '#5c3216';
    g2.fillRect(0, doorTop, H, doorH);
    for (let p = 0; p < 6; p++) {
      const px = (p / 6) * H;
      const pw = H / 6;
      g2.fillStyle = p % 2 === 0 ? '#744221' : '#653719';
      g2.fillRect(px + 2, doorTop + 2, pw - 4, doorH - 4);
      g2.fillStyle = 'rgba(28, 12, 4, 0.42)';
      g2.fillRect(px, doorTop, 3, doorH);
    }
    // Recessed carved upper & lower door panels with warm bevel highlights
    const drawRecessedPanel = (rx: number, ry: number, rw: number, rh: number) => {
      g2.fillStyle = '#3e1f0c';
      g2.fillRect(rx, ry, rw, rh);
      g2.fillStyle = '#6c3c1d';
      g2.fillRect(rx + rw * 0.08, ry + rh * 0.08, rw * 0.84, rh * 0.84);
      g2.strokeStyle = 'rgba(235, 192, 128, 0.32)';
      g2.lineWidth = Math.max(2, H * 0.006);
      g2.strokeRect(rx + rw * 0.08, ry + rh * 0.08, rw * 0.84, rh * 0.84);
    };
    drawRecessedPanel(H * 0.14, doorTop + doorH * 0.1, H * 0.72, doorH * 0.34);
    drawRecessedPanel(H * 0.14, doorTop + doorH * 0.56, H * 0.72, doorH * 0.34);
    // Heavy forged-iron hinge straps with brass rivets
    g2.fillStyle = '#252930';
    g2.fillRect(0, doorTop + doorH * 0.22, H * 0.72, doorH * 0.075);
    g2.fillRect(0, doorTop + doorH * 0.72, H * 0.72, doorH * 0.075);
    g2.fillStyle = '#d9b15f';
    for (const rvx of [0.12, 0.34, 0.56]) {
      g2.beginPath();
      g2.arc(H * rvx, doorTop + doorH * 0.258, Math.max(2.5, H * 0.011), 0, Math.PI * 2);
      g2.arc(H * rvx, doorTop + doorH * 0.758, Math.max(2.5, H * 0.011), 0, Math.PI * 2);
      g2.fill();
    }

    // Upper 44% (4 crisp rows of carved wooden signs!)
    const rowH = H * 0.11;
    const drawPlaque = (
      x: number,
      y: number,
      w: number,
      h: number,
      label: string,
      accent: string,
      darkBg = false,
    ) => {
      g2.fillStyle = '#3b1f0d';
      g2.fillRect(x, y, w, h);
      g2.fillStyle = darkBg ? '#542d14' : '#f2dfc0';
      g2.fillRect(x + w * 0.03, y + h * 0.1, w * 0.94, h * 0.8);
      g2.strokeStyle = accent;
      g2.lineWidth = Math.max(2, H * 0.007);
      g2.strokeRect(x + w * 0.045, y + h * 0.15, w * 0.91, h * 0.7);
      g2.fillStyle = darkBg ? '#ffe4a8' : '#331a0a';
      const text = toTitleCase(label);
      setFittedFont(g2, signFont, text, Math.floor(h * 0.56), w * 0.8);
      g2.textAlign = 'center';
      g2.textBaseline = 'middle';
      g2.fillText(text, x + w * 0.5, y + h * 0.53);
    };
    const pw = H * 0.5;
    drawPlaque(0, 0, pw, rowH, 'KITCHEN', '#e08b3e');
    drawPlaque(pw, 0, pw, rowH, 'LIBRARY', '#5a94c4');
    drawPlaque(0, rowH, pw, rowH, 'GUEST ROOMS', '#62b36d');
    drawPlaque(pw, rowH, pw, rowH, 'CELLAR', '#b375d1');
    drawPlaque(0, rowH * 2, H, rowH, 'GRAND HARE LODGE', '#e6b84c', true);
    drawPlaque(0, rowH * 3, pw, rowH, 'EXIT TO PINECREST', '#d97736', true);
    drawPlaque(pw, rowH * 3, pw, rowH, 'TOWER RAMP', '#e6b84c', true);
    g2.restore();
  }

  // BR (u: 0.5..1.0, v: 0..0.5): 4 Painterly Bunny Portraits (2x2 mini-grid!)
  {
    g2.save();
    g2.translate(H, H);
    const portraits = [
      { bg: '#2e4a3d', fur: '#f4e6d2', vest: '#b83c3c', hat: '#d6a43e', title: 'Founder' },
      { bg: '#2c4166', fur: '#d9b58c', vest: '#3b7c54', hat: '#7d4c26', title: 'Explorer' },
      { bg: '#5c3448', fur: '#ffffff', vest: '#e08238', hat: '#fff7e8', title: 'Baker' },
      { bg: '#254a5c', fur: '#8f6948', vest: '#2d5894', hat: '#f2c94c', title: 'Captain' },
    ];
    const qw = H * 0.5;
    const qh = H * 0.5;
    portraits.forEach((pt, idx) => {
      const px = (idx % 2) * qw;
      const py = Math.floor(idx / 2) * qh;
      // Ornate gold border
      g2.fillStyle = '#c89838';
      g2.fillRect(px, py, qw, qh);
      g2.fillStyle = pt.bg;
      g2.fillRect(px + qw * 0.08, py + qh * 0.08, qw * 0.84, qh * 0.84);
      // Soft halo vignette behind portrait bunny
      const rg = g2.createRadialGradient(px + qw * 0.5, py + qh * 0.46, qw * 0.05, px + qw * 0.5, py + qh * 0.46, qw * 0.38);
      rg.addColorStop(0, 'rgba(255, 240, 195, 0.28)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
      g2.fillStyle = rg;
      g2.fillRect(px + qw * 0.08, py + qh * 0.08, qw * 0.84, qh * 0.84);
      // Shoulders / alpine coat
      g2.fillStyle = pt.vest;
      g2.beginPath();
      g2.ellipse(px + qw * 0.5, py + qh * 0.88, qw * 0.3, qh * 0.22, 0, Math.PI, Math.PI * 2);
      g2.fill();
      // Upright bunny ears
      g2.fillStyle = pt.fur;
      g2.beginPath();
      g2.ellipse(px + qw * 0.39, py + qh * 0.27, qw * 0.065, qh * 0.16, -0.14, 0, Math.PI * 2);
      g2.ellipse(px + qw * 0.61, py + qh * 0.27, qw * 0.065, qh * 0.16, 0.14, 0, Math.PI * 2);
      g2.fill();
      g2.fillStyle = '#f2b8c4';
      g2.beginPath();
      g2.ellipse(px + qw * 0.39, py + qh * 0.28, qw * 0.032, qh * 0.10, -0.14, 0, Math.PI * 2);
      g2.ellipse(px + qw * 0.61, py + qh * 0.28, qw * 0.032, qh * 0.10, 0.14, 0, Math.PI * 2);
      g2.fill();
      // Plush head
      g2.fillStyle = pt.fur;
      g2.beginPath();
      g2.arc(px + qw * 0.5, py + qh * 0.52, qw * 0.18, 0, Math.PI * 2);
      g2.fill();
      // Cute eyes & nose
      g2.fillStyle = '#211815';
      g2.beginPath();
      g2.arc(px + qw * 0.43, py + qh * 0.5, qw * 0.024, 0, Math.PI * 2);
      g2.arc(px + qw * 0.57, py + qh * 0.5, qw * 0.024, 0, Math.PI * 2);
      g2.fill();
      g2.fillStyle = '#e88b9c';
      g2.beginPath();
      g2.arc(px + qw * 0.5, py + qh * 0.56, qw * 0.024, 0, Math.PI * 2);
      g2.fill();
      // Accent crown/hat band
      g2.fillStyle = pt.hat;
      g2.fillRect(px + qw * 0.36, py + qh * 0.34, qw * 0.28, qh * 0.06);
    });
    g2.restore();
  }

  // --- SHEET 3: Painterly Sunlit Alpine Mountain & Pinecrest Lake Window Vista ---
  const c3 = document.createElement('canvas');
  c3.width = S;
  c3.height = S;
  const g3 = c3.getContext('2d')!;
  {
    const sky = g3.createLinearGradient(0, 0, 0, S * 0.65);
    sky.addColorStop(0, '#469be8');
    sky.addColorStop(0.55, '#9edcff');
    sky.addColorStop(1, '#fff3d4');
    g3.fillStyle = sky;
    g3.fillRect(0, 0, S, S);

    // Warm alpine sun + soft sunbeams
    const sunGrad = g3.createRadialGradient(S * 0.74, S * 0.22, S * 0.02, S * 0.74, S * 0.22, S * 0.32);
    sunGrad.addColorStop(0, 'rgba(255, 252, 232, 0.98)');
    sunGrad.addColorStop(0.3, 'rgba(255, 236, 178, 0.55)');
    sunGrad.addColorStop(1, 'rgba(255, 236, 178, 0)');
    g3.fillStyle = sunGrad;
    g3.fillRect(0, 0, S, S);

    // Fluffy sunlit clouds
    g3.fillStyle = 'rgba(255, 253, 248, 0.85)';
    [
      [0.24, 0.18, 0.12],
      [0.52, 0.14, 0.09],
      [0.84, 0.28, 0.08],
    ].forEach(([cx, cy, cr]) => {
      g3.beginPath();
      g3.arc(S * cx, S * cy, S * cr * 0.65, 0, Math.PI * 2);
      g3.arc(S * (cx + cr * 0.55), S * (cy + cr * 0.08), S * cr * 0.52, 0, Math.PI * 2);
      g3.arc(S * (cx - cr * 0.52), S * (cy + cr * 0.1), S * cr * 0.48, 0, Math.PI * 2);
      g3.fill();
    });

    // Far snow-dusted majestic mountain range
    const drawRange = (peaks: Array<[number, number]>, bodyCol: string, snowCol: string) => {
      g3.fillStyle = bodyCol;
      g3.beginPath();
      g3.moveTo(0, S);
      peaks.forEach(([px, py]) => g3.lineTo(px * S, py * S));
      g3.lineTo(S, S);
      g3.closePath();
      g3.fill();

      // Sunlit snow ribbons on summit peaks
      g3.fillStyle = snowCol;
      for (let i = 1; i < peaks.length - 1; i++) {
        const [px, py] = peaks[i];
        if (py < peaks[i - 1][1] && py < peaks[i + 1][1]) {
          g3.beginPath();
          g3.moveTo(px * S, py * S);
          g3.lineTo((px - 0.055) * S, (py + 0.09) * S);
          g3.lineTo((px - 0.015) * S, (py + 0.07) * S);
          g3.lineTo((px + 0.025) * S, (py + 0.105) * S);
          g3.lineTo((px + 0.068) * S, (py + 0.095) * S);
          g3.closePath();
          g3.fill();
        }
      }
    };

    drawRange(
      [
        [0, 0.6],
        [0.14, 0.36],
        [0.28, 0.5],
        [0.46, 0.27],
        [0.64, 0.48],
        [0.82, 0.31],
        [1.0, 0.52],
      ],
      '#6883a6',
      '#f2f8ff',
    );
    drawRange(
      [
        [0, 0.68],
        [0.2, 0.48],
        [0.38, 0.62],
        [0.62, 0.44],
        [0.86, 0.6],
        [1.0, 0.54],
      ],
      '#4f7d64',
      '#dcecf7',
    );

    // Sparkling Pinecrest Lake band
    const lakeG = g3.createLinearGradient(0, S * 0.68, 0, S * 0.85);
    lakeG.addColorStop(0, '#4bb3e6');
    lakeG.addColorStop(1, '#2a84ba');
    g3.fillStyle = lakeG;
    g3.fillRect(0, S * 0.68, S, S * 0.17);
    // Sun sparkles on lake
    g3.fillStyle = 'rgba(255, 250, 224, 0.72)';
    for (let i = 0; i < 24; i++) {
      const sy = S * (0.7 + (i / 24) * 0.13);
      const sw = S * (0.04 + (1 - i / 24) * 0.08);
      g3.fillRect(S * 0.72 - sw * 0.5 + Math.sin(i * 2.1) * S * 0.02, sy, sw, Math.max(2, S * 0.004));
    }

    // Snowy foreground pine shore silhouette
    g3.fillStyle = '#e7f2fc';
    g3.fillRect(0, S * 0.84, S, S * 0.16);
    g3.fillStyle = '#2c5e3f';
    for (let t = 0; t < 22; t++) {
      const tx = (t / 21) * S;
      const th = S * (0.1 + (t % 3) * 0.045);
      const tw = S * 0.042;
      g3.beginPath();
      g3.moveTo(tx, S * 0.92 - th);
      g3.lineTo(tx - tw, S * 0.92);
      g3.lineTo(tx + tw, S * 0.92);
      g3.closePath();
      g3.fill();
    }

    // Crisp timber window mullions framing the view
    g3.strokeStyle = '#3f2512';
    g3.lineWidth = Math.max(6, S * 0.018);
    g3.strokeRect(0, 0, S, S);
    g3.lineWidth = Math.max(4, S * 0.011);
    for (let m = 1; m <= 2; m++) {
      g3.beginPath();
      g3.moveTo((m / 3) * S, 0);
      g3.lineTo((m / 3) * S, S);
      g3.moveTo(0, (m / 3) * S);
      g3.lineTo(S, (m / 3) * S);
      g3.stroke();
    }
  }

  // --- SHEET 4: Painted Soft Shadows, Warm Light Pools, Lantern Glass & Hearth Fire (2x2) ---
  const c4 = document.createElement('canvas');
  c4.width = S;
  c4.height = S;
  const g4 = c4.getContext('2d')!;

  // TL (u: 0..0.5, v: 0.5..1.0): Soft contact shadow decal (alpha radial)
  {
    const sg = g4.createRadialGradient(H * 0.5, H * 0.5, H * 0.06, H * 0.5, H * 0.5, H * 0.46);
    sg.addColorStop(0, 'rgba(24, 14, 8, 0.58)');
    sg.addColorStop(0.6, 'rgba(24, 14, 8, 0.24)');
    sg.addColorStop(1, 'rgba(24, 14, 8, 0)');
    g4.fillStyle = sg;
    g4.fillRect(0, 0, H, H);
  }

  // TR (u: 0.5..1.0, v: 0.5..1.0): Warm painted golden hearth/chandelier light pool
  {
    const lg = g4.createRadialGradient(H * 1.5, H * 0.5, H * 0.04, H * 1.5, H * 0.5, H * 0.47);
    lg.addColorStop(0, 'rgba(255, 224, 148, 0.62)');
    lg.addColorStop(0.45, 'rgba(255, 188, 92, 0.28)');
    lg.addColorStop(1, 'rgba(255, 165, 65, 0)');
    g4.fillStyle = lg;
    g4.fillRect(H, 0, H, H);
  }

  // BL (u: 0..0.5, v: 0..0.5): Warm glowing carrot-lantern stained glass facets
  {
    g4.save();
    g4.translate(0, H);
    const cg = g4.createLinearGradient(0, 0, 0, H);
    cg.addColorStop(0, '#ffd875');
    cg.addColorStop(0.45, '#ff9a32');
    cg.addColorStop(1, '#e8661c');
    g4.fillStyle = cg;
    g4.fillRect(0, 0, H, H);
    // Warm glowing glass rib lattice
    g4.strokeStyle = 'rgba(92, 42, 12, 0.55)';
    g4.lineWidth = Math.max(3, H * 0.012);
    for (let i = 1; i < 6; i++) {
      g4.beginPath();
      g4.moveTo((i / 6) * H, 0);
      g4.lineTo((i / 6) * H, H);
      g4.moveTo(0, (i / 6) * H);
      g4.lineTo(H, (i / 6) * H);
      g4.stroke();
    }
    g4.restore();
  }

  // BR (u: 0.5..1.0, v: 0..0.5): Glowing fireplace embers & flames
  {
    g4.save();
    g4.translate(H, H);
    const fg = g4.createRadialGradient(H * 0.5, H * 0.68, H * 0.06, H * 0.5, H * 0.55, H * 0.48);
    fg.addColorStop(0, '#fff9d6');
    fg.addColorStop(0.35, '#ffb732');
    fg.addColorStop(0.72, '#e84e14');
    fg.addColorStop(1, '#4a1408');
    g4.fillStyle = fg;
    g4.fillRect(0, 0, H, H);
    g4.restore();
  }

  return {
    architecture: finalize(c1, false),
    decor: finalize(c2, false),
    windowVista: finalize(c3, false),
    lightShadow: finalize(c4, false),
  };
}

// Atlas UV quads (note: v=0.5..1.0 is canvas TOP, v=0..0.5 is canvas BOTTOM)
const UV_TL: [number, number, number, number] = [0.008, 0.508, 0.492, 0.992];
const UV_TR: [number, number, number, number] = [0.508, 0.508, 0.992, 0.992];
const UV_BL: [number, number, number, number] = [0.008, 0.008, 0.492, 0.492];
const UV_BR: [number, number, number, number] = [0.508, 0.008, 0.992, 0.492];

// Wing-door & lodge plaque sub-quads inside Sheet 2 BL (canvas y: H..2H => UV v in [0, 0.5])
const UV_DOOR_WOOD: [number, number, number, number] = [0.008, 0.008, 0.492, 0.275];
const UV_PLAQUE_KITCHEN: [number, number, number, number] = [0.008, 0.448, 0.244, 0.496];
const UV_PLAQUE_LIBRARY: [number, number, number, number] = [0.256, 0.448, 0.492, 0.496];
const UV_PLAQUE_GUESTS: [number, number, number, number] = [0.008, 0.393, 0.244, 0.441];
const UV_PLAQUE_CELLAR: [number, number, number, number] = [0.256, 0.393, 0.492, 0.441];
const UV_PLAQUE_LODGE_TITLE: [number, number, number, number] = [0.008, 0.338, 0.492, 0.386];
const UV_PLAQUE_EXIT: [number, number, number, number] = [0.008, 0.283, 0.244, 0.331];
const UV_PLAQUE_TOWER: [number, number, number, number] = [0.256, 0.283, 0.492, 0.331];

// 4 Bunny Portrait sub-quads inside Sheet 2 BR (u: 0.5..1.0, v: 0..0.5)
const UV_PORTRAITS: Array<[number, number, number, number]> = [
  [0.508, 0.258, 0.742, 0.492],
  [0.758, 0.258, 0.992, 0.492],
  [0.508, 0.008, 0.742, 0.242],
  [0.758, 0.008, 0.992, 0.242],
];

// ============================================================================
// Interior Walkable Surfaces & Multi-Level Floor / Collision Solvers
// ============================================================================
interface FlatDeck {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

interface LinearRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  startCoord: number;
  endCoord: number;
  startY: number;
  endY: number;
}

const TOWER_CX = 22.0;
const TOWER_CZ = -14.0;
const TOWER_INNER_R = 1.2;
const TOWER_OUTER_R = 5.4;
const LEVEL1_Y = 5.4;
const LEVEL2_Y = 10.8;

const INTERIOR_DECKS: FlatDeck[] = [
  // Raised walk-in stone hearth pad
  { minX: -4.2, maxX: 4.2, minZ: -18.5, maxZ: -13.6, y: 0.14 },

  // --- LEVEL 1 BALCONIES (y = 5.4) — Generous Extra-Wide Galleries, Safe North Hearth Bridge & Open Stair Exits! ---
  // Leaves open stairwell at x in [-27.6,-22.6], z in [-3.8,+5.4] for Hidden Stair A (4.2m wide landing before Stair B!)
  { minX: -22.7, maxX: -14.8, minZ: -19.8, maxZ: 19.8, y: LEVEL1_Y },
  { minX: -27.8, maxX: -22.4, minZ: -19.8, maxZ: -3.7, y: LEVEL1_Y },
  { minX: -27.8, maxX: -22.4, minZ: 5.3, maxZ: 19.8, y: LEVEL1_Y },
  // Extra-Wide South Mezzanine Portrait Gallery Bridge (12.6m deep!)
  { minX: -15.2, maxX: 15.2, minZ: 7.2, maxZ: 19.8, y: LEVEL1_Y },
  // Extra-Wide East Gallery (13.0m wide, seamlessly meeting East Tower South vestibule!)
  { minX: 14.8, maxX: 27.8, minZ: -8.8, maxZ: 19.8, y: LEVEL1_Y },
  // East Tower South Vestibule (overlaps South mouth of spiral ramp cleanly with zero gap!)
  { minX: 14.8, maxX: 25.0, minZ: -10.4, maxZ: -8.2, y: LEVEL1_Y },
  // Generous Entry Landing Pad for SE Grand Upper Stair (Level 1 -> Level 2, 3.8m deep!)
  { minX: 10.0, maxX: 15.2, minZ: -4.4, maxZ: -0.6, y: LEVEL1_Y },
  // Continuous North Walkway & Hearth-Front Promenade (connects NW & NE stairs smoothly in front of recessed chimney!)
  { minX: -15.2, maxX: -8.6, minZ: -19.8, maxZ: -12.0, y: LEVEL1_Y },
  { minX: -8.8, maxX: 8.8, minZ: -17.0, maxZ: -12.0, y: LEVEL1_Y },
  { minX: 8.6, maxX: 17.4, minZ: -19.8, maxZ: -12.0, y: LEVEL1_Y },
  { minX: 14.4, maxX: 17.4, minZ: -12.2, maxZ: -8.4, y: LEVEL1_Y },
  { minX: 14.4, maxX: 19.2, minZ: -8.8, maxZ: -5.8, y: LEVEL1_Y },

  // --- LEVEL 2 SKY BALCONIES (y = 10.8) — Full 360-Degree Upper Overlook with Safe Hearth Bridge & Roomy Stair Exits! ---
  // Leaves x in [-27.6,-22.6], z in [-16.8,-8.0] open for Hidden Stair B (3.0m deep top landing!)
  { minX: -22.7, maxX: -15.0, minZ: -19.8, maxZ: 19.8, y: LEVEL2_Y },
  { minX: -27.8, maxX: -22.4, minZ: -8.1, maxZ: 19.8, y: LEVEL2_Y },
  { minX: -27.8, maxX: -22.4, minZ: -19.8, maxZ: -16.7, y: LEVEL2_Y },
  // Extra-Wide South Sky Overlook (11.2m deep, panoramic view across carrot chandelier & fireplace!)
  { minX: -15.4, maxX: 15.4, minZ: 8.6, maxZ: 19.8, y: LEVEL2_Y },
  // Extra-Wide East Upper Gallery (12.8m wide!)
  { minX: 15.0, maxX: 27.8, minZ: -8.8, maxZ: 19.8, y: LEVEL2_Y },
  // East Tower Top South Vestibule (overlaps top exit of spiral ramp seamlessly!)
  { minX: 15.0, maxX: 25.0, minZ: -10.4, maxZ: -8.2, y: LEVEL2_Y },
  // Continuous North Sky Promenade & Hearth-Front Overlook Bridge (6.8m wide, zero chimney blockage!)
  { minX: -15.4, maxX: -8.6, minZ: -19.8, maxZ: -10.2, y: LEVEL2_Y },
  { minX: -8.8, maxX: 8.8, minZ: -17.2, maxZ: -10.2, y: LEVEL2_Y },
  { minX: 8.6, maxX: 17.4, minZ: -19.8, maxZ: -10.2, y: LEVEL2_Y },
  { minX: 14.4, maxX: 17.4, minZ: -10.4, maxZ: -8.4, y: LEVEL2_Y },
  { minX: 14.4, maxX: 19.4, minZ: -8.8, maxZ: -5.8, y: LEVEL2_Y },
];

const INTERIOR_RAMPS: LinearRamp[] = [
  // Route 1A: Grand NW Ceremonial Staircase (4.8m wide, Ground 0 -> Level 1 5.4)
  {
    minX: -14.6,
    maxX: -9.8,
    minZ: -12.2,
    maxZ: -0.6,
    axis: 'z',
    startCoord: -0.6,
    endCoord: -12.2,
    startY: 0,
    endY: LEVEL1_Y,
  },
  // Route 1B: Grand NE Ceremonial Staircase (4.8m wide, Ground 0 -> Level 1 5.4)
  {
    minX: 9.8,
    maxX: 14.6,
    minZ: -12.2,
    maxZ: -0.6,
    axis: 'z',
    startCoord: -0.6,
    endCoord: -12.2,
    startY: 0,
    endY: LEVEL1_Y,
  },
  // Route 1C: Grand SE Upper Staircase (4.4m wide, Level 1 5.4 -> Level 2 10.8)
  {
    minX: 10.4,
    maxX: 14.8,
    minZ: -1.0,
    maxZ: 8.8,
    axis: 'z',
    startCoord: -1.0,
    endCoord: 8.8,
    startY: LEVEL1_Y,
    endY: LEVEL2_Y,
  },
  // Route 2A: Spacious Hidden Stair Behind West Bookshelf — Flight A (4.8m wide, Ground 0 -> Level 1 5.4)
  {
    minX: -27.4,
    maxX: -22.6,
    minZ: -3.8,
    maxZ: 5.4,
    axis: 'z',
    startCoord: 5.4,
    endCoord: -3.8,
    startY: 0,
    endY: LEVEL1_Y,
  },
  // Route 2B: Spacious Hidden Stair Behind West Bookshelf — Flight B (4.8m wide, Level 1 5.4 -> Level 2 10.8)
  // Leaves a generous 4.2m open landing on Level 1 (-3.8 to -8.0) and a 3.0m top landing on Level 2!
  {
    minX: -27.4,
    maxX: -22.6,
    minZ: -16.8,
    maxZ: -8.0,
    axis: 'z',
    startCoord: -8.0,
    endCoord: -16.8,
    startY: LEVEL1_Y,
    endY: LEVEL2_Y,
  },
];

function evaluateInteriorFloorLocal(lx: number, lz: number, actorY?: number): number {
  const curY = actorY ?? 0;
  const maxStep = curY + 1.6;
  let bestY = 0;

  for (let i = 0; i < INTERIOR_DECKS.length; i++) {
    const d = INTERIOR_DECKS[i];
    if (lx >= d.minX && lx <= d.maxX && lz >= d.minZ && lz <= d.maxZ) {
      if (d.y <= maxStep && d.y > bestY) {
        bestY = d.y;
      }
    }
  }

  for (let i = 0; i < INTERIOR_RAMPS.length; i++) {
    const r = INTERIOR_RAMPS[i];
    if (lx >= r.minX - 0.15 && lx <= r.maxX + 0.15 && lz >= r.minZ - 0.15 && lz <= r.maxZ + 0.15) {
      const coord = r.axis === 'z' ? lz : lx;
      const t = THREE.MathUtils.clamp((coord - r.startCoord) / (r.endCoord - r.startCoord), 0, 1);
      const ry = r.startY + (r.endY - r.startY) * t;
      if (ry <= maxStep && ry > bestY) {
        bestY = ry;
      }
    }
  }

  // Route 3: East Hare-Ear Tower Continuous 2-Turn Spiral Ramp (0 -> 5.4 -> 10.8) with seamless South landings!
  const dx = lx - TOWER_CX;
  const dz = lz - TOWER_CZ;
  const rad = Math.hypot(dx, dz);
  if (rad >= TOWER_INNER_R - 0.25 && rad <= TOWER_OUTER_R + 0.45) {
    // Angle starts at South (+Z, atan2 = +PI/2) and advances clockwise around tower
    const rawAng = Math.atan2(dz, dx) - Math.PI * 0.5;
    const normAng = ((rawAng % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const t = normAng / (Math.PI * 2); // 0..1
    const yTurn0 = t * LEVEL1_Y;
    const yTurn1 = LEVEL1_Y + t * (LEVEL2_Y - LEVEL1_Y);
    if (yTurn0 <= maxStep && yTurn0 > bestY) bestY = yTurn0;
    if (yTurn1 <= maxStep && yTurn1 > bestY) bestY = yTurn1;
    // Seamless wrap-around bridges across the South mouth (t near 0 / 1) so there is NEVER a seam drop!
    if (curY >= LEVEL1_Y - 1.35 && curY <= LEVEL1_Y + 1.35 && (t < 0.18 || t > 0.86)) {
      if (LEVEL1_Y <= maxStep && LEVEL1_Y > bestY) bestY = LEVEL1_Y;
    }
    if (curY >= LEVEL2_Y - 1.35 && (t < 0.24 || t > 0.86)) {
      if (LEVEL2_Y <= maxStep && LEVEL2_Y > bestY) bestY = LEVEL2_Y;
    }
  }

  return bestY;
}

function resolveCircleVsBox3D(pos: THREE.Vector3, radius: number, box: LodgeBoxCollider) {
  // Only collide horizontally if player's vertical body [y, y+1.45] overlaps box's vertical span
  if (pos.y + 1.45 <= box.minY + 0.08 || pos.y >= box.maxY - 0.08) return;
  const cx = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
  const cz = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    pos.x += (dx / dist) * push;
    pos.z += (dz / dist) * push;
  } else {
    // Center is inside AABB — eject along shortest horizontal axis
    const dLeft = Math.abs(pos.x - box.minX);
    const dRight = Math.abs(box.maxX - pos.x);
    const dTop = Math.abs(pos.z - box.minZ);
    const dBot = Math.abs(box.maxZ - pos.z);
    const m = Math.min(dLeft, dRight, dTop, dBot);
    if (m === dLeft) pos.x = box.minX - radius;
    else if (m === dRight) pos.x = box.maxX + radius;
    else if (m === dTop) pos.z = box.minZ - radius;
    else pos.z = box.maxZ + radius;
  }
}

/** Ray segment [start -> end] vs AABB slab test; returns entry t in (0, 1] or null. */
function intersectSegmentAABB(
  sx: number,
  sy: number,
  sz: number,
  ex: number,
  ey: number,
  ez: number,
  box: LodgeBoxCollider,
): number | null {
  let tMin = 0;
  let tMax = 1;
  const dx = ex - sx;
  const dy = ey - sy;
  const dz = ez - sz;

  const checkAxis = (p0: number, d: number, bMin: number, bMax: number): boolean => {
    if (Math.abs(d) < 1e-6) {
      return p0 >= bMin && p0 <= bMax;
    }
    let t1 = (bMin - p0) / d;
    let t2 = (bMax - p0) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!checkAxis(sx, dx, box.minX, box.maxX)) return null;
  if (!checkAxis(sy, dy, box.minY, box.maxY)) return null;
  if (!checkAxis(sz, dz, box.minZ, box.maxZ)) return null;
  return tMin > 0.02 && tMin <= 1 ? tMin : null;
}

// ============================================================================
// Main Builder: createGrandHareLodge
// ============================================================================
export function createGrandHareLodge(
  materials: ProceduralMaterialSet,
  baseGroundY: number,
  isMobile: boolean,
  maxAniso: number,
  isSoftwareGl: boolean,
  lodgeRoomsExtra?: Pick<LodgeRoomsExtraSystem, 'buildExtraRoom' | 'createRoomPlaqueTexture' | 'getRoomFloorHeight'>,
): GrandLodgeSystem {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposableTexs.push(t);
    return t;
  };

  // --- Shared Texture Sheets (created once, <= 4 total!) ---
  let sheets: LodgeTextureSheets | null = null;
  const ensureSheets = (): LodgeTextureSheets => {
    if (sheets) return sheets;
    sheets = createLodgeTextureSheets(isMobile, maxAniso);
    trackTex(sheets.architecture);
    trackTex(sheets.decor);
    trackTex(sheets.windowVista);
    trackTex(sheets.lightShadow);
    return sheets;
  };

  // Create sheets immediately for exterior (reused by interior too => still 4 sheets total!)
  const texSheets = ensureSheets();

  // --- Shared Lodge Materials (Lambert for fast shading, shared across Exterior & Interior!) ---
  const matArchAtlas = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.architecture,
      color: 0xe6d6c0,
      emissive: 0x1c1008,
      emissiveIntensity: 0.14,
    }),
  );
  // Dedicated rich warm interior atlas material (prevents interior whiteout!)
  const matInteriorArch = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.architecture,
      color: 0xd0b08a,
      emissive: 0x1a0e05,
      emissiveIntensity: 0.12,
    }),
  );
  // Natural alpine snow with soft shading (never glowing flat white!)
  const matSnow = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xeaf2fa,
      emissive: 0xc2d8ee,
      emissiveIntensity: 0.03,
    }),
  );
  const matWarmPlaster = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xdcc7ab,
    }),
  );
  const matWarmGlow = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffe092,
      emissive: 0xffa430,
      emissiveIntensity: 0.85,
    }),
  );
  const matCarvedGold = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xe2b144,
      emissive: 0x6b450c,
      emissiveIntensity: 0.22,
    }),
  );
  const matIron = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0x2a3038,
    }),
  );
  const matAccentRed = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xa23333,
    }),
  );
  const matAccentPine = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0x2c6142,
    }),
  );
  const matInnerEarBlush = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xe8c5b8,
      emissive: 0x4d3025,
      emissiveIntensity: 0.1,
    }),
  );
  const matDecorAtlas = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.decor,
      color: 0xf2e6d5,
    }),
  );
  const matWindowVista = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.windowVista,
      emissive: 0xffe6bd,
      emissiveMap: texSheets.windowVista,
      emissiveIntensity: 0.42,
    }),
  );
  const matCarrotLantern = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.lightShadow,
      emissive: 0xffa230,
      emissiveMap: texSheets.lightShadow,
      emissiveIntensity: 0.92,
    }),
  );
  const matContactShadowDecal = trackMat(
    new THREE.MeshBasicMaterial({
      map: texSheets.lightShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  const matWarmLightPool = trackMat(
    new THREE.MeshBasicMaterial({
      map: texSheets.lightShadow,
      color: 0xffc066,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.09,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    }),
  );

  // ==========================================================================
  // PART 1: EXTERIOR (Near Detailed LOD <= 16 Draw Calls, Far LOD = 4 Draw Calls)
  // ==========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'grand_hare_lodge_exterior';
  exteriorGroup.position.set(GRAND_LODGE_POS.x, baseGroundY, GRAND_LODGE_POS.z);
  exteriorGroup.rotation.y = GRAND_LODGE_ROTATION;

  const nearGroup = new THREE.Group();
  const farGroup = new THREE.Group();
  farGroup.visible = false;
  exteriorGroup.add(nearGroup, farGroup);
  let leftDoorPivotRef: THREE.Group | null = null;
  let rightDoorPivotRef: THREE.Group | null = null;

  // --- Build NEAR Exterior (merged by material => ~15 draw calls total!) ---
  {
    const bm = new MaterialBucketMerger();
    const stoneMat = materials.stone;
    const timberMat = materials.woodTimber;
    const barkMat = materials.woodBark;

    // 1. Massive Cyclopean Stone Foundation Base — Recessed cleanly behind the central front doors so ZERO stone/siding cuts off the doors!
    // Core stone foundation stops at z = +14.4 (flush with front log wall, behind the arched doorway!)
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(60, 5.2, 28.8), 0, 1.9, 0, 0, 0, 0, 1, 1, 1, UV_BR));
    // Flanking front stone foundation wings ONLY outside the central front portico (x < -8.2 and x > +8.2)
    for (const side of [-1, 1]) {
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(21.8, 5.2, 1.4), side * 19.1, 1.9, 15.1, 0, 0, 0, 1, 1, 1, UV_BR));
      // Front water-table stone ledge flanking the doorway cleanly (never crossing x in [-8, +8]!)
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(22.6, 0.55, 2.4), side * 19.3, 4.6, 15.2));
    }
    // Rear & side water-table stone ledges
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(61.2, 0.55, 2.2), 0, 4.6, -15.3));
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.6, 0.55, 32.8), -30.0, 4.6, 0));
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.6, 0.55, 32.8), 30.0, 4.6, 0));
    // Stepped stone corner buttress piers
    for (const sx of [-29.8, -15.6, 15.6, 29.8]) {
      for (const sz of [-15.8, 15.8]) {
        bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(2.9, 5.6, 2.9), sx, 2.1, sz));
        bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(3.3, 0.7, 3.3), sx, 4.95, sz));
      }
    }

    // Grand Front Stone Terrace & Wide Splayed Front Steps (walkable!)
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(18.8, 1.85, 5.6), 0, 0.85, 17.6));
    // 6 wide ceremonial stone steps descending from z=19.8 down to z=23.6
    for (let s = 0; s < 6; s++) {
      const stepW = 14.4 + s * 0.58;
      const stepY = 1.5 - s * 0.25;
      const stepZ = 20.1 + s * 0.62;
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(stepW, 0.34, 0.72), 0, stepY, stepZ));
    }
    // Flanking stone step balustrades, carved hare-ear stone finials & glowing wrought-iron lantern posts
    for (const side of [-1, 1]) {
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.5, 2.35, 4.5), side * 8.4, 1.15, 21.6));
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.9, 2.9, 1.9), side * 8.4, 1.45, 23.6));
      bm.add(matSnow, transformGeo(new THREE.SphereGeometry(1.02, 8, 6), side * 8.4, 2.95, 23.6, 0, 0, 0, 1.0, 0.38, 1.0));
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.14, 0.2, 2.3, 8), side * 8.4, 4.0, 23.6));
      bm.add(matWarmGlow, transformGeo(new THREE.OctahedronGeometry(0.58, 0), side * 8.4, 5.25, 23.6));
      bm.add(matIron, transformGeo(new THREE.ConeGeometry(0.75, 0.48, 6), side * 8.4, 5.75, 23.6));
    }

    // 2. Monumental 5-Storey Stacked-Log Main Body, Notched Lincoln-Log Corners & Flanking Wings
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(32.0, 12.0, 29.0), 0, 10.4, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    for (const side of [-1, 1]) {
      bm.add(
        matArchAtlas,
        transformGeo(new THREE.BoxGeometry(15.2, 9.0, 25.0), side * 22.0, 8.9, 0, 0, 0, 0, 1, 1, 1, UV_TL),
      );
      // Warm toasted plaster half-timbered upper gable triangles on side wings
      bm.add(
        matWarmPlaster,
        transformGeo(makeTriPrismGeo(24.6, 10.2, 1.0), side * 29.4, 13.3, 0, 0, side * Math.PI * 0.5),
      );
      // Decorative half-timber king post & diagonal struts on wing side gables
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.65, 9.4, 0.65), side * 29.95, 18.0, 0));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.6, 0.55, 16.0), side * 29.95, 17.0, 0));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.55, 5.8, 0.55), side * 29.95, 15.2, -5.0, 0.62, 0, 0));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.55, 5.8, 0.55), side * 29.95, 15.2, 5.0, -0.62, 0, 0));

      // Projecting 2nd-floor wing balconies with knee braces, balusters & festive pine garlands!
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(13.6, 0.55, 3.0), side * 22.0, 9.2, 13.8));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(13.6, 0.26, 0.26), side * 22.0, 10.5, 15.1));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(13.6, 0.2, 0.2), side * 22.0, 9.65, 15.1));
      for (let bp = -5.5; bp <= 5.5; bp += 1.85) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.22, 1.25, 0.22), side * 22.0 + bp, 9.85, 15.1));
      }
      // Diagonal balcony support brackets
      for (const bx of [-5.2, 0, 5.2]) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.42, 2.6, 0.42), side * 22.0 + bx, 8.1, 13.7, 0.72));
      }
      // Festive evergreen garland swags & warm golden bulbs draped on upper wing balcony rail!
      for (let g = 0; g < 6; g++) {
        const gx = side * 22.0 - 5.0 + g * 2.0;
        const gy = 10.15 - Math.abs((g % 2) - 0.5) * 0.28;
        bm.add(matAccentPine, transformGeo(new THREE.SphereGeometry(0.52, 7, 6), gx, gy, 15.32, 0, 0, 0, 1.4, 0.65, 0.65));
        if (g % 2 === 0) {
          bm.add(matWarmGlow, transformGeo(new THREE.SphereGeometry(0.22, 6, 5), gx, gy - 0.12, 15.62));
        }
      }

      // Wraparound Ground-Level Timber Side Verandahs (left & right of grand portico!)
      const vx = side * 19.6;
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(19.6, 0.55, 4.4), vx, 1.65, 15.2));
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(19.4, 1.45, 4.2), vx, 0.7, 15.2));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(19.6, 0.24, 0.24), vx, 3.05, 17.2));
      for (let vp = -8.4; vp <= 8.4; vp += 2.8) {
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.26, 0.3, 6.2, 8), vx + vp, 4.7, 17.2));
        // Diagonal timber knee braces at verandah eave
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.22, 1.45, 0.22), vx + vp, 6.9, 16.4, 0.65));
      }
      // Sloped shingled verandah awning roof + soft snow lip along outer gutter
      bm.add(
        matArchAtlas,
        transformGeo(new THREE.BoxGeometry(20.4, 0.45, 5.4), vx, 8.1, 15.4, 0.34, 0, 0, 1, 1, 1, UV_TR),
      );
      for (let sp = -8.5; sp <= 8.5; sp += 2.8) {
        bm.add(
          matSnow,
          transformGeo(new THREE.SphereGeometry(1.15, 8, 6), vx + sp, 7.55, 17.6, 0, 0, 0, 1.45, 0.42, 0.72),
        );
      }
      // Cozy verandah storytelling props: rustic bench, stacked firewood rack, oak barrel & evergreen planter!
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(3.2, 0.24, 0.95), vx - side * 2.0, 2.45, 14.3));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(3.2, 0.85, 0.18), vx - side * 2.0, 2.95, 13.9));
      bm.add(barkMat, transformGeo(new THREE.CylinderGeometry(0.55, 0.62, 1.35, 9), vx + side * 4.5, 2.55, 14.5));
      bm.add(matIron, transformGeo(new THREE.TorusGeometry(0.58, 0.05, 6, 12), vx + side * 4.5, 2.25, 14.5, Math.PI * 0.5));
      bm.add(matIron, transformGeo(new THREE.TorusGeometry(0.58, 0.05, 6, 12), vx + side * 4.5, 2.85, 14.5, Math.PI * 0.5));
      // Firewood log rack tucked under verandah
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          bm.add(
            barkMat,
            transformGeo(new THREE.CylinderGeometry(0.18, 0.2, 1.4, 6), vx + side * (1.2 + c * 0.4), 2.12 + r * 0.32, 14.4, Math.PI * 0.5),
          );
        }
      }
      // Evergreen planter box with red winter berries & snow puff on verandah corner
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.6, 0.95, 1.6), vx + side * 7.8, 2.35, 16.0));
      bm.add(matAccentPine, transformGeo(new THREE.ConeGeometry(0.95, 2.1, 8), vx + side * 7.8, 3.65, 16.0));
      bm.add(matAccentRed, transformGeo(new THREE.SphereGeometry(0.18, 6, 5), vx + side * 7.45, 3.3, 16.55));
      bm.add(matAccentRed, transformGeo(new THREE.SphereGeometry(0.18, 6, 5), vx + side * 8.15, 3.7, 16.4));
    }

    // Protruding Notched Lincoln-Log Ends at Every Outer Corner (unmistakable mountain log cabin craft!)
    for (const cx of [-29.6, -16.0, 16.0, 29.6]) {
      for (const cz of [-14.4, 14.4]) {
        const colH = Math.abs(cx) < 20 ? 12.8 : 9.6;
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.72, 0.82, colH, 10), cx, 4.4 + colH * 0.5, cz));
        const maxLogY = Math.abs(cx) < 20 ? 15.2 : 12.6;
        const xSign = cx < 0 ? -1 : 1;
        const zSign = cz < 0 ? -1 : 1;
        for (let ly = 5.4; ly <= maxLogY; ly += 1.45) {
          bm.add(barkMat, transformGeo(new THREE.CylinderGeometry(0.42, 0.44, 1.6, 7), cx + xSign * 0.55, ly, cz, 0, 0, Math.PI * 0.5));
          bm.add(barkMat, transformGeo(new THREE.CylinderGeometry(0.42, 0.44, 1.6, 7), cx, ly + 0.65, cz + zSign * 0.55, Math.PI * 0.5));
        }
      }
    }
    // Exposed front & rear timber belt beams & decorative corbel brackets
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(61.2, 0.85, 0.95), 0, 9.1, 14.6));
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(33.8, 0.98, 1.05), 0, 16.0, 14.8));
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(61.2, 0.85, 0.95), 0, 9.1, -14.6));

    // Front & Rear Half-Timbered Cathedral Gables (warm toasted plaster + rich walnut timber X-framing!)
    for (const gz of [14.3, -14.3]) {
      const sign = gz > 0 ? 1 : -1;
      bm.add(matWarmPlaster, transformGeo(makeTriPrismGeo(31.6, 13.6, 0.85), 0, 16.0, gz));
      // Heavy diagonal A-frame bargeboard beams framing the steep cathedral gable
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(22.4, 1.25, 1.5), -8.2, 22.8, gz + sign * 0.7, 0, 0, 0.72));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(22.4, 1.25, 1.5), 8.2, 22.8, gz + sign * 0.7, 0, 0, -0.72));
      // Collar tie beam, king post & half-timber side braces
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(20.4, 0.82, 1.1), 0, 21.8, gz + sign * 0.55));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.75, 7.6, 0.9), 0, 25.6, gz + sign * 0.55));
      for (const s of [-1, 1]) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.6, 6.2, 0.75), s * 10.2, 18.6, gz + sign * 0.5, 0, 0, s * 0.35));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.55, 5.2, 0.75), s * 4.4, 24.4, gz + sign * 0.5, 0, 0, -s * 0.58));
      }
      // Carved golden finial drop under gable apex
      bm.add(matCarvedGold, transformGeo(new THREE.ConeGeometry(0.55, 2.2, 8), 0, 28.8, gz + sign * 1.15, Math.PI));
    }

    // 3. Steep Layered Alpine Shingle Roofs with ORGANIC SCULPTED SNOW DRIFTS (70% Rich Shingles Visible!)
    const addShingleRoofSlope = (
      x: number,
      y: number,
      z: number,
      lenAlongSlope: number,
      depth: number,
      tiltZ: number,
      rotY = 0,
      eaveSnowCount = 7,
      includeUpperPatch = true,
    ) => {
      // Rich dark alpine scalloped shingle roof slab (Sheet 1 TR — proudly exposed!)
      bm.add(
        matArchAtlas,
        transformGeo(new THREE.BoxGeometry(lenAlongSlope, 0.74, depth), x, y, z, 0, rotY, tiltZ, 1, 1, 1, UV_TR),
      );
      // Exposed timber fascia bargeboard along the lower eave edge
      const nx = -Math.sin(tiltZ);
      const ny = Math.cos(tiltZ);
      const tx = Math.cos(tiltZ);
      const ty = Math.sin(tiltZ);
      // Lower eave lies toward outer edge (dirSign = -1 for tiltZ > 0, +1 for tiltZ < 0)
      const eaveDir = tiltZ > 0 ? -1 : 1;
      const halfL = lenAlongSlope * 0.5;
      const toWorld = (along: number, normalOff: number, depthOff: number): [number, number, number] => {
        const lx = along * tx + normalOff * nx;
        const ly = along * ty + normalOff * ny;
        const lz = depthOff;
        const c = Math.cos(rotY);
        const s = Math.sin(rotY);
        return [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
      };
      // Chunky dark timber eave trim
      bm.add(
        timberMat,
        transformGeo(new THREE.BoxGeometry(0.45, 0.85, depth + 0.4), ...toWorld(eaveDir * (halfL - 0.1), -0.05, 0), 0, rotY, tiltZ),
      );

      // Organic scalloped pillowy snow drifts along the LOWER EAVE (varied lobes, leaving dark shingles visible above!)
      for (let i = 0; i < eaveSnowCount; i++) {
        const frac = eaveSnowCount > 1 ? i / (eaveSnowCount - 1) - 0.5 : 0;
        const dOff = frac * (depth - 2.6);
        const wave = Math.sin(i * 2.15 + x * 0.3) * 0.35;
        const lobeDepth = (depth / Math.max(2, eaveSnowCount)) * (0.76 + (i % 2) * 0.14);
        const reachUp = 2.6 + (i % 3) * 0.85 + wave;
        bm.add(
          matSnow,
          transformGeo(
            new THREE.SphereGeometry(1.0, 9, 7),
            ...toWorld(eaveDir * (halfL - reachUp * 0.36), 0.42, dOff),
            0,
            rotY,
            tiltZ,
            reachUp * 0.56,
            0.52 + (i % 2) * 0.12,
            lobeDepth * 0.72,
          ),
        );
        // Cute soft hanging snow cornice/icicle drip at eave lip
        if (i % 2 === 0) {
          bm.add(
            matSnow,
            transformGeo(
              new THREE.ConeGeometry(0.32, 1.05 + (i % 3) * 0.25, 6),
              ...toWorld(eaveDir * (halfL + 0.08), -0.2, dOff + 0.5),
              Math.PI,
              rotY,
              0,
            ),
          );
        }
      }

      // Soft pillowy snow cap hugging ONLY the top ridge edge (narrow strip ~18% of slope)
      const ridgeCount = Math.max(4, Math.floor(eaveSnowCount * 0.8));
      for (let i = 0; i < ridgeCount; i++) {
        const frac = ridgeCount > 1 ? i / (ridgeCount - 1) - 0.5 : 0;
        const dOff = frac * (depth - 2.4);
        const reachDown = 2.2 + ((i + 1) % 3) * 0.65;
        bm.add(
          matSnow,
          transformGeo(
            new THREE.SphereGeometry(1.0, 8, 6),
            ...toWorld(-eaveDir * (halfL - reachDown * 0.38), 0.42, dOff),
            0,
            rotY,
            tiltZ,
            reachDown * 0.52,
            0.48,
            (depth / ridgeCount) * 0.68,
          ),
        );
      }

      // Occasional soft mid-slope drifted snow pocket (still leaving ~70% dark shingles cleanly visible!)
      if (includeUpperPatch) {
        bm.add(
          matSnow,
          transformGeo(
            new THREE.SphereGeometry(1.0, 8, 6),
            ...toWorld(eaveDir * 0.8, 0.36, -depth * 0.22),
            0,
            rotY,
            tiltZ,
            2.1,
            0.34,
            3.2,
          ),
        );
        bm.add(
          matSnow,
          transformGeo(
            new THREE.SphereGeometry(1.0, 8, 6),
            ...toWorld(-eaveDir * 1.1, 0.36, depth * 0.24),
            0,
            rotY,
            tiltZ,
            1.8,
            0.32,
            2.8,
          ),
        );
      }
    };

    // Main Steep Cathedral Shingled Roof (soaring to y = 30.2!)
    addShingleRoofSlope(-9.6, 22.6, 0, 24.4, 35.0, 0.71, 0, 9, true);
    addShingleRoofSlope(9.6, 22.6, 0, 24.4, 35.0, -0.71, 0, 9, true);
    // Heavy carved ridge log beam + soft scalloped snow crest along peak
    bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.78, 0.78, 36.8, 10), 0, 30.2, 0, Math.PI * 0.5));
    for (let r = -15.5; r <= 15.5; r += 3.85) {
      bm.add(matSnow, transformGeo(new THREE.SphereGeometry(1.15, 8, 6), 0, 30.85, r, 0, 0, 0, 1.35, 0.58, 2.3));
    }

    // Left & Right Layered Cross-Gable Wing Shingle Roofs
    for (const side of [-1, 1]) {
      const wx = side * 22.4;
      addShingleRoofSlope(wx, 18.2, 7.6, 18.2, 20.6, 0.68, Math.PI * 0.5, 6, false);
      addShingleRoofSlope(wx, 18.2, -7.6, 18.2, 20.6, -0.68, Math.PI * 0.5, 6, false);
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.6, 0.6, 21.8, 8), wx, 23.8, 0, 0, 0, Math.PI * 0.5));
      for (let rx = -7.5; rx <= 7.5; rx += 3.75) {
        bm.add(matSnow, transformGeo(new THREE.SphereGeometry(0.95, 7, 6), wx + rx, 24.3, 0, 0, 0, 0, 2.1, 0.52, 1.25));
      }
    }

    // Grand Front Entry Portico Roof, Carved Timber Trusses & 4 Massive Timber Porch Columns
    for (const px of [-6.8, -3.2, 3.2, 6.8]) {
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.65, 2.35, 1.65), px, 2.6, 19.3));
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.54, 0.6, 6.4, 10), px, 6.5, 19.3));
      // Decorative diagonal arched knee braces under portico header
      const inward = px < 0 ? 1 : -1;
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.32, 1.9, 0.32), px + inward * 0.65, 8.85, 19.3, 0, 0, inward * 0.72));
    }
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(16.0, 0.98, 1.15), 0, 9.6, 19.3));
    bm.add(matWarmPlaster, transformGeo(makeTriPrismGeo(15.2, 5.4, 0.7), 0, 9.7, 19.2));
    // Half-timber diagonal trusses & scalloped fascia on portico gable
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(9.6, 0.65, 1.05), -3.8, 12.4, 19.55, 0, 0, 0.62));
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(9.6, 0.65, 1.05), 3.8, 12.4, 19.55, 0, 0, -0.62));
    addShingleRoofSlope(-4.5, 12.3, 17.6, 10.8, 6.8, 0.62, 0, 4, false);
    addShingleRoofSlope(4.5, 12.3, 17.6, 10.8, 6.8, -0.62, 0, 4, false);
    bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.45, 0.45, 7.6, 8), 0, 15.25, 17.6, Math.PI * 0.5));
    bm.add(matSnow, transformGeo(new THREE.SphereGeometry(0.85, 7, 6), 0, 15.65, 18.8, 0, 0, 0, 1.15, 0.5, 2.2));
    // Festive evergreen garland draped across the grand portico arch!
    for (let g = -6; g <= 6; g += 1.5) {
      const dip = Math.cos((g / 6) * Math.PI * 0.5) * 0.55;
      bm.add(matAccentPine, transformGeo(new THREE.SphereGeometry(0.48, 7, 6), g, 9.05 - dip * 0.4, 19.88, 0, 0, 0, 1.35, 0.65, 0.65));
      if (Math.abs(g) % 3 === 0) {
        bm.add(matAccentRed, transformGeo(new THREE.SphereGeometry(0.24, 6, 5), g, 8.92 - dip * 0.4, 20.18));
      } else {
        bm.add(matWarmGlow, transformGeo(new THREE.SphereGeometry(0.2, 6, 5), g, 8.85 - dip * 0.4, 20.15));
      }
    }

    // 4 Steep Shingled Dormer Gables with Snow Caps breaking the main roof slopes
    for (const side of [-1, 1]) {
      for (const dz of [-7.5, 7.5]) {
        const dx = side * 11.2;
        bm.add(matWarmPlaster, transformGeo(new THREE.BoxGeometry(3.8, 3.6, 4.2), dx, 20.4, dz));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(4.0, 0.35, 4.4), dx, 18.7, dz));
        bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(0.35, 2.3, 2.2), dx + side * 1.92, 20.5, dz));
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.42, 2.3, 0.14), dx + side * 1.96, 20.5, dz));
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.42, 0.14, 2.2), dx + side * 1.96, 20.5, dz));
        bm.add(matArchAtlas, transformGeo(new THREE.ConeGeometry(3.35, 3.5, 4), dx, 23.7, dz, 0, Math.PI * 0.25, 0, 1, 1, 1, UV_TR));
        // Soft snow cap only on upper half of dormer spire (shingles visible below!)
        bm.add(matSnow, transformGeo(new THREE.ConeGeometry(2.15, 1.7, 4), dx, 24.85, dz, 0, Math.PI * 0.25));
      }
    }

    // 4. TWO ICONIC ROUND TOWERS SHAPED LIKE UPRIGHT HARE EARS (x = ±21.2, z = -3.8, soaring to y = 39m!)
    for (const side of [-1, 1]) {
      const tx = side * 21.2;
      const tz = -3.8;
      // Sculpted stone base with buttress ribs & banded stacked-log shaft
      bm.add(stoneMat, transformGeo(new THREE.CylinderGeometry(4.55, 5.1, 6.2, 16), tx, 3.1, tz));
      bm.add(matArchAtlas, transformGeo(new THREE.CylinderGeometry(4.15, 4.45, 15.8, 16), tx, 14.0, tz, 0, 0, 0, 1, 1, 1, UV_TL));
      for (const by of [6.4, 12.0, 17.6, 21.6]) {
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(4.65, 4.65, 0.72, 16), tx, by, tz));
      }
      // Cute timber lookout gallery ring wrapping the upper tower neck (y = 21.2)
      bm.add(timberMat, transformGeo(new THREE.TorusGeometry(4.95, 0.24, 7, 18), tx, 22.4, tz, Math.PI * 0.5));
      for (let p = 0; p < 12; p++) {
        const pa = (p / 12) * Math.PI * 2;
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.14, 0.14, 1.25, 6), tx + Math.cos(pa) * 4.95, 21.8, tz + Math.sin(pa) * 4.95));
      }
      // Stacked glowing lancet tower windows with dark muntins & tiny snow-dusted window hoods
      for (const wy of [9.2, 14.8, 19.6]) {
        for (const wa of [-0.62, 0, 0.62, Math.PI]) {
          const wx = tx + Math.sin(wa) * 4.2;
          const wz = tz + Math.cos(wa) * 4.2;
          bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(1.15, 2.7, 0.35), wx, wy, wz, 0, wa));
          bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.14, 2.7, 0.44), wx, wy, wz, 0, wa));
          bm.add(matIron, transformGeo(new THREE.BoxGeometry(1.15, 0.14, 0.44), wx, wy, wz, 0, wa));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.65, 0.34, 0.62), wx, wy + 1.48, wz, 0, wa));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.55, 0.26, 0.55), wx, wy - 1.45, wz, 0, wa));
        }
      }
      // Sculpted Upright Hare-Ear Spire Crown (exposed dark shingles + cute snow-tipped peak!)
      const earCant = -side * 0.085;
      bm.add(
        matArchAtlas,
        transformGeo(
          new THREE.SphereGeometry(4.1, 14, 12),
          tx + side * 0.45,
          28.8,
          tz,
          0,
          0,
          earCant,
          0.95,
          2.35,
          0.62,
          UV_TR,
        ),
      );
      // Soft snow cap ONLY on the top ~26% tip of each hare ear (dark shingles proudly visible!)
      bm.add(
        matSnow,
        transformGeo(
          new THREE.SphereGeometry(4.26, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.28),
          tx + side * 0.48,
          29.15,
          tz - 0.04,
          0,
          0,
          earCant,
          0.98,
          2.38,
          0.66,
        ),
      );
      // Warm blush-cream inner hare-ear alcove on front face framed with timber molding
      bm.add(
        matInnerEarBlush,
        transformGeo(
          new THREE.SphereGeometry(2.55, 12, 10),
          tx + side * 0.38,
          28.2,
          tz + 1.48,
          0,
          0,
          earCant,
          0.74,
          2.18,
          0.36,
        ),
      );
      bm.add(
        matWarmGlow,
        transformGeo(
          new THREE.BoxGeometry(0.95, 7.6, 0.45),
          tx + side * 0.38,
          27.6,
          tz + 2.38,
          0,
          0,
          earCant,
        ),
      );
      // Golden finial & weathervane spire at the tip of each hare ear
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.08, 0.14, 2.2, 7), tx + side * 1.28, 39.2, tz));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.55, 10, 8), tx + side * 1.25, 38.5, tz));
    }

    // 5. Twin Towering Stepped Stone Hearth Chimneys + Cozy Smoke Puffs (y: 16..35m)
    for (const cx of [-6.4, 6.4]) {
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(4.2, 13.0, 4.2), cx, 20.5, -12.6, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(3.5, 7.5, 3.5), cx, 30.2, -12.6, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(4.5, 1.0, 4.5), cx, 34.1, -12.6));
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.45, 0.55, 1.3, 8), cx - 0.8, 35.1, -12.6));
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.45, 0.55, 1.3, 8), cx + 0.8, 35.1, -12.6));
      // Soft pillowy snow collar on chimney shoulder
      bm.add(matSnow, transformGeo(new THREE.SphereGeometry(1.15, 7, 6), cx, 34.7, -11.3, 0, 0, 0, 1.6, 0.42, 0.85));
      // Whimsical storybook chimney smoke puffs
      bm.add(matSnow, transformGeo(new THREE.SphereGeometry(1.05, 8, 6), cx + 0.4, 37.2, -12.6));
      bm.add(matSnow, transformGeo(new THREE.SphereGeometry(1.38, 8, 6), cx + 1.2, 39.4, -12.2));
    }

    // 6. MONUMENTAL ARCHED GRAND FRONT DOUBLE DOORS (Mounted cleanly proud of front wall z=14.5 on porch y=1.78 — ZERO cutoff!)
    // Deep riverstone & heavy-timber arched entrance surround (z = 14.55..15.45, resting cleanly on stone porch!)
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(7.2, 6.2, 0.9), 0, 4.88, 14.68));
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(6.1, 5.75, 0.7), 0, 4.72, 14.88));
    // Glowing upward-arching sunburst transom window crowning the double doors!
    bm.add(timberMat, transformGeo(new THREE.RingGeometry(2.48, 3.12, 18, 1, 0, Math.PI), 0, 7.24, 15.32));
    bm.add(matWarmGlow, transformGeo(new THREE.CircleGeometry(2.5, 18, 0, Math.PI), 0, 7.24, 15.26));
    // Radial iron sunburst muntins inside arched transom
    for (const ang of [-0.95, -0.45, 0, 0.45, 0.95]) {
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.14, 2.48, 0.16), Math.sin(ang) * 1.24, 7.24 + Math.cos(ang) * 1.24, 15.35, 0, 0, -ang));
    }
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(0.88, 1.15, 0.78), 0, 10.12, 15.16)); // carved keystone
    // Distinct LEFT & RIGHT full-height paneled oak door leaves mounted on hinge pivots (identical closed look, swings open smoothly!)
    const leftDoorPivot = new THREE.Group();
    leftDoorPivot.position.set(-2.59, 4.64, 15.12);
    const rightDoorPivot = new THREE.Group();
    rightDoorPivot.position.set(2.59, 4.64, 15.12);
    leftDoorPivotRef = leftDoorPivot;
    rightDoorPivotRef = rightDoorPivot;
    // Subtle warm golden interior glow visible behind the oak leaves as they swing open
    const doorwayBackdrop = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(5.1, 5.18)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0xffd27a })),
    );
    doorwayBackdrop.position.set(0, 4.64, 14.96);
    nearGroup.add(doorwayBackdrop, leftDoorPivot, rightDoorPivot);

    const buildDoorLeaf = (side: -1 | 1, pivot: THREE.Group) => {
      const innerX = -side * 1.27;
      const leaf = new THREE.Mesh(
        trackGeo(transformGeo(new THREE.BoxGeometry(2.54, 5.2, 0.36), innerX, 0, 0, 0, 0, 0, 1, 1, 1, UV_DOOR_WOOD)),
        matDecorAtlas,
      );
      const stile = new THREE.Mesh(
        trackGeo(transformGeo(new THREE.BoxGeometry(0.16, 5.25, 0.46), side === -1 ? 2.54 : -2.54, 0, 0.04)),
        matIron,
      );
      const diaFrame = new THREE.Mesh(
        trackGeo(transformGeo(new THREE.BoxGeometry(0.92, 0.92, 0.16), innerX, 1.11, 0.22, 0, 0, Math.PI * 0.25)),
        matIron,
      );
      const diaGlow = new THREE.Mesh(
        trackGeo(transformGeo(new THREE.BoxGeometry(0.68, 0.68, 0.18), innerX, 1.11, 0.24, 0, 0, Math.PI * 0.25)),
        matWarmGlow,
      );
      const plateX = innerX - side * 0.84;
      const plate = new THREE.Mesh(
        trackGeo(transformGeo(new THREE.BoxGeometry(0.32, 0.95, 0.14), plateX, -0.39, 0.22)),
        matCarvedGold,
      );
      const ring = new THREE.Mesh(
        trackGeo(transformGeo(new THREE.TorusGeometry(0.28, 0.075, 7, 14), plateX, -0.52, 0.32)),
        matCarvedGold,
      );
      pivot.add(leaf, stile, diaFrame, diaGlow, plate, ring);
    };
    buildDoorLeaf(-1, leftDoorPivot);
    buildDoorLeaf(1, rightDoorPivot);

    // Carved stone threshold step directly on porch deck
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(6.8, 0.32, 1.45), 0, 1.92, 15.42));
    // Flanking warm brass carriage lanterns right beside the front door!
    for (const side of [-1, 1]) {
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.24, 0.24, 0.72), side * 3.68, 5.65, 15.3));
      bm.add(matWarmGlow, transformGeo(new THREE.OctahedronGeometry(0.38, 0), side * 3.68, 5.25, 15.62));
      bm.add(matIron, transformGeo(new THREE.ConeGeometry(0.48, 0.35, 6), side * 3.68, 5.62, 15.62));
    }
    // Bold Carved Wooden "GRAND HARE LODGE" Signboard spanning the front portico header!
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(10.6, 1.65, 0.32), 0, 9.65, 19.86));
    bm.add(
      matDecorAtlas,
      transformGeo(new THREE.BoxGeometry(10.0, 1.32, 0.16), 0, 9.65, 20.04, 0, 0, 0, 1, 1, 1, UV_PLAQUE_LODGE_TITLE),
    );

    // Soaring 3-Storey Front & Rear Cathedral Glass Wall (glowing warm hearthlight + crisp dark iron mullions!)
    for (const gz of [14.78, -14.78]) {
      const sign = gz > 0 ? 1 : -1;
      bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(12.2, 10.6, 0.32), 0, 16.4, gz));
      bm.add(matWarmGlow, transformGeo(makeTriPrismGeo(12.2, 5.4, 0.32), 0, 21.7, gz));
      for (const mx of [-6.1, -3.05, 0, 3.05, 6.1]) {
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.28, 15.6, 0.44), mx, 18.4, gz + sign * 0.08));
      }
      for (const my of [11.2, 14.8, 18.4, 21.7]) {
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(12.6, 0.28, 0.48), 0, my, gz + sign * 0.12));
      }
    }

    // Tall Multi-Paned Shuttered Wing Windows with Flowerboxes & Winter Berries!
    for (const side of [-1, 1]) {
      for (const wz of [12.65, -12.65]) {
        const zSign = wz > 0 ? 1 : -1;
        for (const ox of [-3.8, 0, 3.8]) {
          const wx = side * 22.0 + ox;
          bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(2.1, 6.0, 0.35), wx, 8.6, wz));
          // Crisp dark cross muntins (offset in Z so horizontal & vertical bars never Z-fight)
          bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.14, 6.0, 0.4), wx, 8.6, wz + zSign * 0.06));
          bm.add(matIron, transformGeo(new THREE.BoxGeometry(2.1, 0.14, 0.44), wx, 8.6, wz + zSign * 0.09));
          bm.add(matIron, transformGeo(new THREE.BoxGeometry(2.1, 0.14, 0.44), wx, 10.3, wz + zSign * 0.09));
          // Timber header, sill & berry-red hinged shutters
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(2.8, 0.38, 0.56), wx, 11.78, wz + zSign * 0.08));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(2.6, 0.32, 0.65), wx, 5.5, wz + zSign * 0.15));
          bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(0.55, 6.0, 0.32), wx - 1.35, 8.6, wz + zSign * 0.04));
          bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(0.55, 6.0, 0.32), wx + 1.35, 8.6, wz + zSign * 0.04));
          // Evergreen window box with snow & red berries
          bm.add(matAccentPine, transformGeo(new THREE.SphereGeometry(0.62, 7, 5), wx, 5.85, wz + zSign * 0.42, 0, 0, 0, 1.85, 0.58, 0.72));
          bm.add(matAccentRed, transformGeo(new THREE.SphereGeometry(0.14, 6, 5), wx - 0.5, 6.0, wz + zSign * 0.65));
          bm.add(matAccentRed, transformGeo(new THREE.SphereGeometry(0.14, 6, 5), wx + 0.5, 6.0, wz + zSign * 0.65));
        }
      }
    }

    // Carved Golden Hare Medallion & Twin Ears Crest crowning the Grand Portico Gable!
    bm.add(matAccentPine, transformGeo(new THREE.CylinderGeometry(2.35, 2.35, 0.38, 18), 0, 12.25, 19.72, Math.PI * 0.5));
    bm.add(matCarvedGold, transformGeo(new THREE.TorusGeometry(2.32, 0.24, 8, 20), 0, 12.25, 19.9));
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.95, 10, 8), 0, 11.9, 20.02, 0, 0, 0, 1.0, 0.92, 0.45));
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.42, 8, 6), -0.48, 13.2, 20.02, 0, 0, 0.16, 0.85, 2.1, 0.4));
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.42, 8, 6), 0.48, 13.2, 20.02, 0, 0, -0.16, 0.85, 2.1, 0.4));

    // 4 Sculpted Snow-Dusted Alpine Pines flanking the lodge front corners (merged right in, 0 extra draw calls!)
    for (const [px, pz, sc] of [
      [-32.5, 16.5, 1.15],
      [-28.5, 21.0, 0.9],
      [32.5, 16.5, 1.18],
      [28.5, 21.0, 0.92],
    ]) {
      bm.add(barkMat, transformGeo(new THREE.CylinderGeometry(0.45 * sc, 0.6 * sc, 2.4 * sc, 7), px, 1.2 * sc, pz));
      bm.add(matAccentPine, transformGeo(new THREE.ConeGeometry(2.6 * sc, 4.2 * sc, 8), px, 3.8 * sc, pz));
      bm.add(matAccentPine, transformGeo(new THREE.ConeGeometry(2.0 * sc, 3.6 * sc, 8), px, 6.2 * sc, pz));
      bm.add(matAccentPine, transformGeo(new THREE.ConeGeometry(1.35 * sc, 2.9 * sc, 8), px, 8.2 * sc, pz));
      bm.add(matSnow, transformGeo(new THREE.ConeGeometry(0.95 * sc, 1.6 * sc, 7), px, 9.05 * sc, pz));
    }

    // Painted soft ground contact shadow apron underneath the lodge
    bm.add(
      matContactShadowDecal,
      transformGeo(new THREE.PlaneGeometry(74, 48), 0, 0.06, 2.2, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL),
    );

    bm.flush(nearGroup, trackGeo, { castShadow: false, receiveShadow: true });
  }

  // --- Build FAR Exterior LOD (Exact Same Iconic Shingled Roof + Snow Trim Silhouette, ONLY 4 Draw Calls!) ---
  {
    const bm = new MaterialBucketMerger();

    // 1. Stone + Log Body + Exposed Dark Shingle Roofs (1 draw call: matArchAtlas)
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(60, 4.6, 31.6), 0, 2.2, 0, 0, 0, 0, 1, 1, 1, UV_BR));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(32, 12.0, 29.0), 0, 10.4, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(15.2, 9.0, 25.0), -22, 8.9, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(15.2, 9.0, 25.0), 22, 8.9, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    // Exposed dark alpine shingle roof slopes (Sheet 1 TR!)
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(24.4, 0.9, 35.0), -9.6, 22.6, 0, 0, 0, 0.71, 1, 1, 1, UV_TR));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(24.4, 0.9, 35.0), 9.6, 22.6, 0, 0, 0, -0.71, 1, 1, 1, UV_TR));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(10.8, 0.7, 6.8), -4.5, 12.3, 17.6, 0, 0, 0.62, 1, 1, 1, UV_TR));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(10.8, 0.7, 6.8), 4.5, 12.3, 17.6, 0, 0, -0.62, 1, 1, 1, UV_TR));
    for (const side of [-1, 1]) {
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(18.2, 0.8, 20.6), side * 22.4, 18.2, 7.6, 0, Math.PI * 0.5, 0.68, 1, 1, 1, UV_TR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(18.2, 0.8, 20.6), side * 22.4, 18.2, -7.6, 0, Math.PI * 0.5, -0.68, 1, 1, 1, UV_TR));
      bm.add(matArchAtlas, transformGeo(new THREE.CylinderGeometry(4.2, 4.7, 21.6, 10), side * 21.2, 10.8, -3.8, 0, 0, 0, 1, 1, 1, UV_TL));
      bm.add(matArchAtlas, transformGeo(new THREE.SphereGeometry(4.1, 10, 8), side * 21.65, 28.8, -3.8, 0, 0, -side * 0.085, 0.95, 2.35, 0.62, UV_TR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(3.8, 19.0, 3.8), side * 6.4, 23.5, -12.6, 0, 0, 0, 1, 1, 1, UV_BR));
    }

    // 2. Sculpted Snow Ridge Caps, Eave Drifts & Hare-Ear Snow Tips (1 draw call: matSnow — NOT a white roof!)
    bm.add(matSnow, transformGeo(new THREE.CylinderGeometry(1.15, 1.35, 35.2, 8), 0, 30.6, 0, Math.PI * 0.5));
    bm.add(matSnow, transformGeo(new THREE.BoxGeometry(4.2, 0.9, 35.0), -17.2, 15.8, 0, 0, 0, 0.71));
    bm.add(matSnow, transformGeo(new THREE.BoxGeometry(4.2, 0.9, 35.0), 17.2, 15.8, 0, 0, 0, -0.71));
    for (const side of [-1, 1]) {
      bm.add(matSnow, transformGeo(new THREE.CylinderGeometry(0.95, 1.1, 20.8, 7), side * 22.4, 24.1, 0, 0, 0, Math.PI * 0.5));
      bm.add(matSnow, transformGeo(new THREE.SphereGeometry(4.26, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.28), side * 21.68, 29.15, -3.84, 0, 0, -side * 0.085, 0.98, 2.38, 0.66));
    }

    // 3. Warm Toasted Plaster Gables & Inner Hare Ears (1 draw call: matWarmPlaster)
    bm.add(matWarmPlaster, transformGeo(makeTriPrismGeo(31.6, 13.6, 0.8), 0, 16.0, 14.3));
    bm.add(matWarmPlaster, transformGeo(makeTriPrismGeo(31.6, 13.6, 0.8), 0, 16.0, -14.3));
    bm.add(matWarmPlaster, transformGeo(makeTriPrismGeo(15.2, 5.4, 0.7), 0, 9.7, 19.2));
    for (const side of [-1, 1]) {
      bm.add(matWarmPlaster, transformGeo(new THREE.SphereGeometry(2.5, 8, 6), side * 21.58, 28.2, -2.3, 0, 0, -side * 0.085, 0.74, 2.18, 0.36));
    }

    // 4. Warm Glowing Cathedral Windows & Ear Beacons (1 draw call: matWarmGlow)
    bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(12.2, 11.2, 0.4), 0, 16.8, 14.8));
    bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(12.2, 11.2, 0.4), 0, 16.8, -14.8));
    for (const side of [-1, 1]) {
      bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(9.6, 6.0, 0.4), side * 22.0, 8.6, 12.7));
      bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(1.1, 7.6, 0.45), side * 21.58, 27.6, -1.4, 0, 0, -side * 0.085));
    }

    bm.flush(farGroup, trackGeo, { castShadow: false, receiveShadow: false });
  }

  // Exterior box colliders in LOCAL lodge coordinates (leaving wide front steps & porch completely open!)
  const exteriorLocalBoxes: LodgeBoxCollider[] = [
    // Main lodge core (extends to z = +15.48 so ears & nose stay strictly outside the closed double doors!)
    { minX: -30.2, maxX: 30.2, minY: -2, maxY: 36, minZ: -16.2, maxZ: 15.48 },
    // Wraparound covered side verandah porches (outside central steps)
    { minX: -30.2, maxX: -9.4, minY: -1, maxY: 8, minZ: 14.5, maxZ: 17.6 },
    { minX: 9.4, maxX: 30.2, minY: -1, maxY: 8, minZ: 14.5, maxZ: 17.6 },
    // Front step side balustrades (open center staircase x in [-7.6, +7.6])
    { minX: -9.4, maxX: -7.5, minY: -1, maxY: 6, minZ: 15.0, maxZ: 24.6 },
    { minX: 7.5, maxX: 9.4, minY: -1, maxY: 6, minZ: 15.0, maxZ: 24.6 },
    // Front porch outer corner columns
    { minX: -7.6, maxX: -6.0, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
    { minX: 6.0, maxX: 7.6, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
    { minX: -4.0, maxX: -2.5, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
    { minX: 2.5, maxX: 4.0, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
  ];

  const getExteriorWalkableHeight = (worldX: number, worldZ: number, actorY?: number): number | null => {
    const dx = worldX - GRAND_LODGE_POS.x;
    const dz = worldZ - GRAND_LODGE_POS.z;
    if (dx * dx + dz * dz > 1600) return null;
    const lx = dx * COS_R - dz * SIN_R;
    const lz = dx * SIN_R + dz * COS_R;
    // Wide front terrace (z: 14.8..20.0) & splayed front steps (z: 20.0..24.2)
    if (Math.abs(lx) <= 8.6 && lz >= 14.8 && lz <= 24.2) {
      let stepH = 1.72;
      if (lz > 19.8) {
        const t = THREE.MathUtils.clamp((24.0 - lz) / 4.2, 0, 1);
        stepH = t * 1.72;
      }
      const targetY = baseGroundY + stepH;
      if (actorY === undefined || targetY <= actorY + 1.55) {
        return targetY;
      }
    }
    return null;
  };

  const resolveExteriorCollisions = (pos: THREE.Vector3, radius: number) => {
    const dx = pos.x - GRAND_LODGE_POS.x;
    const dz = pos.z - GRAND_LODGE_POS.z;
    if (dx * dx + dz * dz > 1800) return;
    // Transform into local lodge space, resolve boxes, transform back
    const localPos = new THREE.Vector3(
      dx * COS_R - dz * SIN_R,
      pos.y - baseGroundY,
      dx * SIN_R + dz * COS_R,
    );
    for (let i = 0; i < exteriorLocalBoxes.length; i++) {
      resolveCircleVsBox3D(localPos, radius, exteriorLocalBoxes[i]);
    }
    pos.x = GRAND_LODGE_POS.x + localPos.x * COS_R + localPos.z * SIN_R;
    pos.z = GRAND_LODGE_POS.z - localPos.x * SIN_R + localPos.z * COS_R;
  };

  // ==========================================================================
  // PART 2: LAZY INCREMENTAL INTERIOR BUILD (56 x 40 x 22 Grand Hall + 4 Lazy Wing Rooms!)
  // ==========================================================================
  const lodgeInteriorsRoot = new THREE.Group();
  lodgeInteriorsRoot.name = 'grand_hare_lodge_all_interiors';
  lodgeInteriorsRoot.visible = false;

  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'grand_hare_lodge_interior';
  interiorGroup.position.set(GRAND_LODGE_INTERIOR_CENTER.x, 0, GRAND_LODGE_INTERIOR_CENTER.z);
  interiorGroup.visible = false;
  lodgeInteriorsRoot.add(interiorGroup);

  const sharedLodgeMats: SharedLodgeMaterials = {
    matInteriorArch,
    matWarmPlaster,
    matWarmGlow,
    matCarvedGold,
    matIron,
    matAccentRed,
    matAccentPine,
    matDecorAtlas,
    matWindowVista,
    matCarrotLantern,
    matContactShadowDecal,
    matWarmLightPool,
    stoneMat: materials.stone,
    timberMat: materials.woodTimber,
    barkMat: materials.woodBark,
  };

  const sharedSpotGeos: SharedSearchSpotResources = {
    sparkleGeo: trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
    beaconHaloGeo: trackGeo(new THREE.TorusGeometry(0.46, 0.036, 6, 18)),
    beaconRingGeo: trackGeo(new THREE.RingGeometry(0.68, 0.94, 24)),
    beaconBeamGeo: trackGeo(new THREE.CylinderGeometry(0.18, 0.54, 2.15, 12, 1, true)),
    beaconRingMat: trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffdf66,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
    beaconBeamMat: trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe066,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
    beaconGemMat: trackMat(new THREE.MeshBasicMaterial({ color: 0xfff099 })),
    beaconSpriteMat: trackMat(
      new THREE.SpriteMaterial({
        map: trackTex(createTreasureBadgeTexture()),
        transparent: true,
        depthWrite: false,
      }),
    ),
    carrotPopGeo: trackGeo(new THREE.ConeGeometry(0.16, 0.54, 8)),
    berryPopGeo: trackGeo(new THREE.SphereGeometry(0.2, 8, 6)),
    cloverPopGeo: trackGeo(new THREE.TorusGeometry(0.2, 0.08, 6, 12)),
    keepsakePopGeo: trackGeo(new THREE.DodecahedronGeometry(0.26, 0)),
    berryPopMat: trackMat(
      new THREE.MeshLambertMaterial({ color: 0xc22b66, emissive: 0x5c1030, emissiveIntensity: 0.35 }),
    ),
    carrotPopMat: trackMat(
      new THREE.MeshLambertMaterial({ color: 0xff7b1c, emissive: 0x8a3900, emissiveIntensity: 0.3 }),
    ),
  };

  let keepsakeShelf: KeepsakeShelfRig | null = null;
  const wingRooms = new Map<LodgeWingRoomId, BuiltWingRoom>();
  const searchRigsByRoom = new Map<string, SearchSpotRuntime[]>();
  const searchRigById = new Map<string, SearchSpotRuntime>();
  let lastSyncedLodge: LodgeSaveState | null = null;

  const mountSearchSpotsForRoom = (roomId: string, parentGroup: THREE.Group) => {
    if (searchRigsByRoom.has(roomId)) return;
    const list: SearchSpotRuntime[] = [];
    for (const spot of LODGE_SEARCH_SPOTS) {
      if (spot.roomId !== roomId) continue;
      const rig = createSearchSpotRig(spot, sharedLodgeMats, trackGeo, sharedSpotGeos);
      parentGroup.add(rig.group);
      list.push(rig);
      searchRigById.set(spot.id, rig);
    }
    searchRigsByRoom.set(roomId, list);
  };

  const interiorBoxes: LodgeBoxCollider[] = [];
  const animatedFlames: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    baseScaleX: number;
    baseScaleY: number;
    speed: number;
    phase: number;
    swayAmp: number;
  }> = [];
  let hearthSparksInst: THREE.InstancedMesh | null = null;
  let hearthEmberBedMesh: THREE.Mesh | null = null;
  const _sparkDummy = new THREE.Object3D();
  let chandelierPivot: THREE.Group | null = null;

  const addInteriorBox = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    blocksCamera = true,
    cameraOnly = false,
    vaultRail?: { inwardX: number; inwardZ: number; floorY: number },
  ) => {
    interiorBoxes.push({
      minX: GRAND_LODGE_INTERIOR_CENTER.x + minX,
      maxX: GRAND_LODGE_INTERIOR_CENTER.x + maxX,
      minY,
      maxY,
      minZ: GRAND_LODGE_INTERIOR_CENTER.z + minZ,
      maxZ: GRAND_LODGE_INTERIOR_CENTER.z + maxZ,
      blocksCamera,
      cameraOnly,
      vaultRail,
    });
  };

  // Register ALL interior 3D box colliders immediately (lightweight pure-JS data, zero GPU work)
  // so save-loads inside the lodge have instant collision before the first rendered frame!
  const registerInteriorColliders = () => {
    if (interiorBoxes.length > 0) return;

    // 1. Great Walk-In Stone Fireplace Side Piers & Back Wall (Ground 0..5.0; Upper chimney recessed cleanly behind North Bridges!)
    addInteriorBox(-8.6, -3.5, 0, 5.05, -19.8, -13.6, true); // Ground West chimney pier
    addInteriorBox(3.5, 8.6, 0, 5.05, -19.8, -13.6, true); // Ground East chimney pier
    addInteriorBox(-3.6, 3.6, 0, 5.05, -19.8, -18.3, true); // Ground Back hearth stone wall
    addInteriorBox(-6.8, 6.8, 5.0, 10.85, -19.8, -16.8, true); // Recessed Level 1 chimney breast (leaves 4.8m North Bridge!)
    addInteriorBox(-5.4, 5.4, 10.8, 22.0, -19.8, -17.0, true); // Recessed Level 2 chimney breast (leaves 6.8m Sky Bridge!)

    // 2. Horizontal Balcony Floor Slabs (camera-only collision so camera stays cleanly below/above balconies!)
    for (const d of INTERIOR_DECKS) {
      if (d.y >= LEVEL1_Y - 0.1) {
        addInteriorBox(d.minX, d.maxX, d.y - 0.55, d.y + 0.05, d.minZ, d.maxZ, true, true);
      }
    }

    // 3. SOLID STEPPED SIDE-RAILING COLLIDERS ON ALL 5 STAIRCASES (Zero falling off stairs!)
    const STAIR_RAIL_H = 2.6;
    const STAIR_STEPS = 10;
    for (const r of INTERIOR_RAMPS) {
      for (let s = 0; s < STAIR_STEPS; s++) {
        const t0 = s / STAIR_STEPS;
        const t1 = (s + 1) / STAIR_STEPS;
        const c0 = r.startCoord + (r.endCoord - r.startCoord) * t0;
        const c1 = r.startCoord + (r.endCoord - r.startCoord) * t1;
        const y0 = r.startY + (r.endY - r.startY) * t0;
        const y1 = r.startY + (r.endY - r.startY) * t1;
        const zLo = Math.min(c0, c1) - 0.14;
        const zHi = Math.max(c0, c1) + 0.14;
        const yLo = Math.min(y0, y1) - 0.12;
        const yHi = Math.max(y0, y1) + STAIR_RAIL_H;
        // Left & Right solid handrails flanking every step (never blocks camera!)
        addInteriorBox(r.minX - 0.34, r.minX + 0.14, yLo, yHi, zLo, zHi, false);
        addInteriorBox(r.maxX - 0.14, r.maxX + 0.34, yLo, yHi, zLo, zHi, false);
      }
    }

    // 4. GAP-FREE 2.6m-TALL LEVEL 1 & LEVEL 2 BALCONY GUARDRAILS (Aligned 1:1 with widened balconies & North Bridges!)
    const railH = 2.6;
    // --- LEVEL 1 (y = 5.4..8.0) ---
    // West Gallery inner railing (x = -14.8, z: -12.1..7.4) -> vault East (+X) into Great Hall
    addInteriorBox(-15.15, -14.6, LEVEL1_Y, LEVEL1_Y + railH, -12.1, 7.4, false, false, { inwardX: 1, inwardZ: 0, floorY: LEVEL1_Y });
    // West Hidden Stair A stairwell shaft guardrails (always solid — leaves 4.2m exit landing north of z=-3.8!)
    addInteriorBox(-22.85, -22.35, LEVEL1_Y, LEVEL1_Y + railH, -3.5, 5.5, false);
    addInteriorBox(-27.9, -22.35, LEVEL1_Y, LEVEL1_Y + railH, 5.15, 5.65, false);
    // South Bridge full inner railing (x: -15.1..15.1, z = 7.2) -> vault North (-Z) into Great Hall
    addInteriorBox(-15.1, 15.1, LEVEL1_Y, LEVEL1_Y + railH, 7.0, 7.55, false, false, { inwardX: 0, inwardZ: -1, floorY: LEVEL1_Y });
    // East Gallery inner railing (south of SE stair pad: z: -1.0..7.4) -> vault West (-X) into Great Hall
    addInteriorBox(14.6, 15.15, LEVEL1_Y, LEVEL1_Y + railH, -1.0, 7.4, false, false, { inwardX: -1, inwardZ: 0, floorY: LEVEL1_Y });
    // SE Upper Stair Entry Landing Pad guardrails (widened north edge to z = -4.35!)
    addInteriorBox(9.8, 10.3, LEVEL1_Y, LEVEL1_Y + railH, -4.5, -0.75, false, false, { inwardX: -1, inwardZ: 0, floorY: LEVEL1_Y });
    addInteriorBox(9.8, 15.1, LEVEL1_Y, LEVEL1_Y + railH, -4.6, -4.1, false, false, { inwardX: 0, inwardZ: -1, floorY: LEVEL1_Y });
    // East Gallery inner railing (between SE pad and NE tower shoulder: z: -6.05..-4.2)
    addInteriorBox(14.6, 15.15, LEVEL1_Y, LEVEL1_Y + railH, -6.05, -4.2, false, false, { inwardX: -1, inwardZ: 0, floorY: LEVEL1_Y });
    // North Walkway & Hearth-Front Bridge continuous solid overlook railing (open ONLY at Grand Stair mouths [-14.6,-9.8] & [9.8,14.6]!)
    addInteriorBox(-15.1, -14.5, LEVEL1_Y, LEVEL1_Y + railH, -12.3, -11.8, false);
    addInteriorBox(-9.9, 9.9, LEVEL1_Y, LEVEL1_Y + railH, -12.3, -11.8, false);
    // NE Tower Shoulder Connector west & south guardrails
    addInteriorBox(14.2, 14.7, LEVEL1_Y, LEVEL1_Y + railH, -12.3, -5.7, false, false, { inwardX: -1, inwardZ: 0, floorY: LEVEL1_Y });
    addInteriorBox(14.2, 15.1, LEVEL1_Y, LEVEL1_Y + railH, -6.05, -5.55, false);

    // --- LEVEL 2 (y = 10.8..13.4) ---
    // West Upper Gallery inner railing (x = -15.0, z: -10.4..8.8) -> vault East (+X) into Great Hall
    addInteriorBox(-15.35, -14.8, LEVEL2_Y, LEVEL2_Y + railH, -10.4, 8.8, false, false, { inwardX: 1, inwardZ: 0, floorY: LEVEL2_Y });
    // West Hidden Stair B stairwell shaft guardrails (always solid — leaves 3.0m roomy top exit landing north of z=-16.8!)
    addInteriorBox(-22.85, -22.35, LEVEL2_Y, LEVEL2_Y + railH, -16.5, -7.9, false);
    addInteriorBox(-27.9, -22.35, LEVEL2_Y, LEVEL2_Y + railH, -8.25, -7.75, false);
    // South Sky Overlook inner railing (open mouth x in [10.4, 14.8] for SE Upper Stair top!) -> vault North (-Z)
    addInteriorBox(-15.3, 10.5, LEVEL2_Y, LEVEL2_Y + railH, 8.4, 8.95, false, false, { inwardX: 0, inwardZ: -1, floorY: LEVEL2_Y });
    addInteriorBox(14.7, 15.3, LEVEL2_Y, LEVEL2_Y + railH, 8.4, 8.95, false);
    // East Upper Gallery inner railing (x = 15.0, z: -6.0..8.8) -> vault West (-X) into Great Hall
    addInteriorBox(14.8, 15.35, LEVEL2_Y, LEVEL2_Y + railH, -6.05, 8.8, false, false, { inwardX: -1, inwardZ: 0, floorY: LEVEL2_Y });
    // Continuous North Sky Bridge & Hearth-Front Solid Overlook Railing (100% solid across entire North span — ZERO fall-off!)
    addInteriorBox(-15.3, 14.7, LEVEL2_Y, LEVEL2_Y + railH, -10.5, -9.95, false);
    addInteriorBox(14.2, 14.7, LEVEL2_Y, LEVEL2_Y + railH, -10.5, -5.7, false, false, { inwardX: -1, inwardZ: 0, floorY: LEVEL2_Y });
    addInteriorBox(14.2, 15.3, LEVEL2_Y, LEVEL2_Y + railH, -6.05, -5.55, false);

    // 5. East Tower SE Corner Seal Buttress (seals tiny dead pocket east of South Tower Archway on all floors!)
    addInteriorBox(24.3, 28.0, 0, 18.0, -11.5, -8.4, false);

    // 6. Secret West Bookshelf Wall (GROUND-FLOOR ONLY y=0..4.85 so Level 1 & Level 2 stair landings are 100% open!)
    addInteriorBox(-22.2, -21.0, 0, 4.85, -3.4, 4.8, false);
    // Companion SW Ground-Floor bookshelf flush along west wall (y=0..4.85 — completely clear of Level 1 Guest Rooms door at z=8.5!)
    addInteriorBox(-27.8, -26.2, 0, 4.85, 10.4, 18.4, false);
    // Decorative Level 2 West Wall Bookshelf (flush on west wall, clear of Hidden Stair B & Observatory door!)
    addInteriorBox(-27.8, -26.2, LEVEL2_Y, LEVEL2_Y + 4.8, -3.8, 4.2, false);

    // 7. Long Furniture & Vignettes (Box-shaped colliders with wide clear walking aisles!)
    // Deep Hearthside Sofas (3 sofas framing the central hearth rug at x=0, z=-5.5)
    addInteriorBox(-7.8, -5.8, 0, 1.6, -8.2, -2.4, false); // West sofa
    addInteriorBox(5.8, 7.8, 0, 1.6, -8.2, -2.4, false); // East sofa
    addInteriorBox(-4.2, 4.2, 0, 1.6, -0.6, 1.2, false); // South facing-hearth sofa
    // Low coffee table in lounge center
    addInteriorBox(-2.2, 2.2, 0, 0.9, -6.4, -4.4, false);
    // Long Harvest Banquet Dining Table (Moved to South-East Hall x=+10.8, z=+11.8 — 9.3m clear of NE Grand Stairs!)
    addInteriorBox(6.4, 15.2, 0, 1.4, 8.8, 14.8, false);
    // Banquet Sideboard Cupboard (East-South Wall, clear of Kitchen door!)
    addInteriorBox(25.8, 27.9, 0, 2.4, 11.8, 15.4, false);
    // Lodge Reception & Trail-Map Counter (SW Entry, x=-12.0, z=+12.5)
    addInteriorBox(-15.5, -8.5, 0, 1.45, 11.4, 13.4, false);
    // Framed 10-Room Lodge Directory Map Easel beside Reception Counter (x=-6.8, z=+12.6)
    addInteriorBox(-7.55, -6.05, 0, 2.5, 11.95, 13.25, false);
    // Firewood & Kindling Stack beside Hearth (NW Hearth shoulder)
    addInteriorBox(-10.0, -8.4, 0, 1.8, -16.8, -13.4, false);
    // Secret Library Reading Armchair & Side Table (West Alcove, clear aisle!)
    addInteriorBox(-19.2, -16.2, 0, 1.5, 1.4, 4.2, false);
    // Upper Mezzanine Portrait Gallery Velvet Bench (Level 1 South)
    addInteriorBox(-2.8, 2.8, LEVEL1_Y, LEVEL1_Y + 1.1, 14.6, 16.0, false);
    // Level 1 SW Tea Alcove (shifted to z=15.4 so Guest Rooms door at z=8.5 is completely open!)
    addInteriorBox(-26.8, -24.2, LEVEL1_Y, LEVEL1_Y + 1.6, 13.2, 17.6, false);
    // Level 2 Sky-Balcony Spyglass & Trunk Cluster (Left & Right flanks, keeping center view open!)
    addInteriorBox(-7.5, -5.0, LEVEL2_Y, LEVEL2_Y + 1.6, 15.2, 17.5, false);
    addInteriorBox(5.0, 7.5, LEVEL2_Y, LEVEL2_Y + 1.6, 15.2, 17.5, false);
  };
  registerInteriorColliders();

  // --- Incremental Build State Machine (6 small non-blocking steps!) ---
  let buildStep = 0;
  let interiorReady = false;

  const runInteriorBuildStep = (
    step: number,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => {
    const stoneMat = materials.stone;
    const timberMat = materials.woodTimber;

    if (step === 0) {
      // STEP 0: Great Hall Floor, Single-Sided Inward-Facing 56x40x22 Walls, Warm Cedar Gables & Widened Balconies
      // Perimeter walls & cathedral roof are single-sided inward-facing so the camera can glide cleanly outside them!
      const bm = new MaterialBucketMerger();

      // Rich Honey-Oak Timber Floor (56 x 40)
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(56.6, 0.5, 40.6), 0, -0.25, 0, 0, 0, 0, 1, 1, 1, UV_BL));

      // Single-sided inward-facing perimeter walls (exact butt-joined edges — zero coplanar overlap!)
      // North wall (z = -20.0, facing +Z)
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(56.4, 4.0), 0, 2.0, -20.0, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(56.4, 11.8), 0, 9.9, -20.0, 0, 0, 0, 1, 1, 1, UV_TL));
      bm.add(matInteriorArch, transformGeo(makeSingleSidedTriGeo(56.4, 7.0), 0, 15.8, -20.0, 0, 0, 0, 1, 1, 1, UV_TL));
      // South wall (z = +20.0, facing -Z)
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(56.4, 4.0), 0, 2.0, 20.0, 0, Math.PI, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(56.4, 11.8), 0, 9.9, 20.0, 0, Math.PI, 0, 1, 1, 1, UV_TL));
      bm.add(matInteriorArch, transformGeo(makeSingleSidedTriGeo(56.4, 7.0), 0, 15.8, 20.0, 0, Math.PI, 0, 1, 1, 1, UV_TL));
      // West wall (x = -28.0, facing +X)
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(40.4, 4.0), -28.0, 2.0, 0, 0, Math.PI * 0.5, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(40.4, 12.0), -28.0, 10.0, 0, 0, Math.PI * 0.5, 0, 1, 1, 1, UV_TL));
      // East wall (x = +28.0, facing -X)
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(40.4, 4.0), 28.0, 2.0, 0, 0, -Math.PI * 0.5, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(40.4, 12.0), 28.0, 10.0, 0, 0, -Math.PI * 0.5, 0, 1, 1, 1, UV_TL));

      // Single-sided downward-facing Cathedral Timber Roof Ceiling (peaking at y = 22.4!)
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(30.4, 40.8), -14.2, 18.9, 0, Math.PI * 0.5, 0, 0.24, 1, 1, 1, UV_TL));
      bm.add(matInteriorArch, transformGeo(new THREE.PlaneGeometry(30.4, 40.8), 14.2, 18.9, 0, Math.PI * 0.5, 0, -0.24, 1, 1, 1, UV_TL));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.0, 1.1, 40.2), 0, 22.0, 0));

      // Heavy Exposed Alpine Hammer-Beam Trusses spanning the Great Hall (stepped depths so joints never Z-fight!)
      for (const tz of [-14, -7, 0, 7, 14]) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(55.4, 0.72, 0.68), 0, 15.6, tz));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.58, 6.2, 0.56), 0, 19.05, tz));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(12.2, 0.48, 0.46), -9.2, 17.6, tz, 0, 0, 0.42));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(12.2, 0.48, 0.46), 9.2, 17.6, tz, 0, 0, -0.42));
      }

      // NON-OVERLAPPING Visual Level 1 & Level 2 Timber Balcony Slabs (100% butt-joined + continuous North Hearth Bridges!)
      const visualBalconyDecks: FlatDeck[] = [
        // Level 1 (y = 5.4) — exact disjoint partition matching INTERIOR_DECKS
        { minX: -22.6, maxX: -14.8, minZ: -19.8, maxZ: 19.8, y: LEVEL1_Y },
        { minX: -27.8, maxX: -22.6, minZ: -19.8, maxZ: -3.8, y: LEVEL1_Y },
        { minX: -27.8, maxX: -22.6, minZ: 5.4, maxZ: 19.8, y: LEVEL1_Y },
        { minX: -14.8, maxX: 14.8, minZ: 7.2, maxZ: 19.8, y: LEVEL1_Y },
        { minX: 14.8, maxX: 27.8, minZ: -8.4, maxZ: 19.8, y: LEVEL1_Y },
        { minX: 17.4, maxX: 25.0, minZ: -10.4, maxZ: -8.4, y: LEVEL1_Y },
        { minX: 10.0, maxX: 14.8, minZ: -4.4, maxZ: -0.6, y: LEVEL1_Y },
        { minX: -14.8, maxX: -8.6, minZ: -19.8, maxZ: -12.0, y: LEVEL1_Y },
        { minX: -8.6, maxX: 8.6, minZ: -16.8, maxZ: -12.0, y: LEVEL1_Y },
        { minX: 8.6, maxX: 17.4, minZ: -19.8, maxZ: -12.0, y: LEVEL1_Y },
        { minX: 14.4, maxX: 17.4, minZ: -12.0, maxZ: -8.4, y: LEVEL1_Y },
        { minX: 14.4, maxX: 14.8, minZ: -8.4, maxZ: -5.8, y: LEVEL1_Y },
        // Level 2 (y = 10.8) — exact disjoint partition matching INTERIOR_DECKS
        { minX: -22.6, maxX: -15.0, minZ: -19.8, maxZ: 19.8, y: LEVEL2_Y },
        { minX: -27.8, maxX: -22.6, minZ: -8.0, maxZ: 19.8, y: LEVEL2_Y },
        { minX: -27.8, maxX: -22.6, minZ: -19.8, maxZ: -16.8, y: LEVEL2_Y },
        { minX: -15.0, maxX: 15.0, minZ: 8.6, maxZ: 19.8, y: LEVEL2_Y },
        { minX: 15.0, maxX: 27.8, minZ: -8.4, maxZ: 19.8, y: LEVEL2_Y },
        { minX: 17.4, maxX: 25.0, minZ: -10.4, maxZ: -8.4, y: LEVEL2_Y },
        { minX: -15.0, maxX: -8.6, minZ: -19.8, maxZ: -10.2, y: LEVEL2_Y },
        { minX: -8.6, maxX: 8.6, minZ: -17.0, maxZ: -10.2, y: LEVEL2_Y },
        { minX: 8.6, maxX: 17.4, minZ: -19.8, maxZ: -10.2, y: LEVEL2_Y },
        { minX: 14.4, maxX: 17.4, minZ: -10.2, maxZ: -8.4, y: LEVEL2_Y },
        { minX: 14.4, maxX: 15.0, minZ: -8.4, maxZ: -5.8, y: LEVEL2_Y },
      ];
      for (const d of visualBalconyDecks) {
        const w = d.maxX - d.minX;
        const dep = d.maxZ - d.minZ;
        const cx = (d.minX + d.maxX) * 0.5;
        const cz = (d.minZ + d.maxZ) * 0.5;
        bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(w, 0.52, dep), cx, d.y - 0.26, cz, 0, 0, 0, 1, 1, 1, UV_BL));
      }

      // Supporting Balcony Log Columns (ground -> Level 2, aligned with generous extra-wide balconies!)
      const cols: Array<[number, number]> = [
        [-15.0, -11.8], [-15.0, -3.5], [-15.0, 7.5],
        [-7.5, 7.5], [7.5, 7.5],
        [15.0, 7.5], [15.0, -5.8],
      ];
      for (const [cx, cz] of cols) {
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.4, 0.46, 15.6, 10), cx, 7.8, cz));
        bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.12, 0.88, 1.12), cx, 0.44, cz));
      }

      // Balcony Top Railings, Horizontal Lower Rails & Clean Edge Fascia Trim (X vs Z spans slightly staggered so corners NEVER Z-fight!)
      const addRailSpan = (x0: number, z0: number, x1: number, z1: number, baseY: number) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        if (len < 0.05) return;
        const mx = (x0 + x1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        const ry = Math.atan2(x1 - x0, z1 - z0);
        const isXSpan = Math.abs(x1 - x0) > Math.abs(z1 - z0);
        const yOff = isXSpan ? 0.012 : 0;
        const trimW = isXSpan ? 0.24 : 0.22;
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(trimW, 0.18, len), mx, baseY + 1.12 + yOff, mz, 0, ry));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(trimW - 0.07, 0.12, len), mx, baseY + 0.24 + yOff, mz, 0, ry));
        // Clean slim outer fascia band framing ONLY the open balcony edge (zero internal seam overlap!)
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.28, 0.34, len), mx, baseY - 0.28 + yOff * 0.5, mz, 0, ry));
      };
      // Level 1 visual rails (aligned with widened balconies, roomy stairwells & continuous North Hearth Bridge!)
      addRailSpan(-14.88, -12.0, -14.88, 7.28, LEVEL1_Y);
      addRailSpan(-22.6, -3.5, -22.6, 5.4, LEVEL1_Y); // Hidden Stair A shaft East rail
      addRailSpan(-27.8, 5.4, -22.6, 5.4, LEVEL1_Y); // Hidden Stair A shaft South rail
      addRailSpan(-14.9, 7.28, 14.9, 7.28, LEVEL1_Y);
      addRailSpan(14.88, -1.0, 14.88, 7.28, LEVEL1_Y);
      addRailSpan(10.05, -4.35, 10.05, -0.85, LEVEL1_Y); // SE pad West rail
      addRailSpan(10.05, -4.35, 14.9, -4.35, LEVEL1_Y); // SE pad North rail
      addRailSpan(14.88, -5.8, 14.88, -4.35, LEVEL1_Y);
      addRailSpan(-14.9, -12.05, -14.6, -12.05, LEVEL1_Y);
      addRailSpan(-9.8, -12.05, 9.8, -12.05, LEVEL1_Y); // Continuous North Hearth Bridge overlook rail!
      addRailSpan(14.45, -12.05, 14.45, -5.8, LEVEL1_Y); // NE Tower shoulder West rail
      addRailSpan(14.45, -5.8, 14.9, -5.8, LEVEL1_Y); // NE Tower shoulder South rail

      // Level 2 visual rails (aligned with roomy Stair B landing & continuous North Sky Bridge!)
      addRailSpan(-15.08, -10.22, -15.08, 8.68, LEVEL2_Y);
      addRailSpan(-22.6, -16.5, -22.6, -8.0, LEVEL2_Y); // Hidden Stair B shaft East rail
      addRailSpan(-27.8, -8.0, -22.6, -8.0, LEVEL2_Y); // Hidden Stair B shaft South rail
      addRailSpan(-15.1, 8.68, 10.4, 8.68, LEVEL2_Y);
      addRailSpan(14.8, 8.68, 15.1, 8.68, LEVEL2_Y);
      addRailSpan(15.08, -5.8, 15.08, 8.68, LEVEL2_Y);
      addRailSpan(-15.1, -10.22, 14.45, -10.22, LEVEL2_Y); // Continuous Level 2 North Sky Bridge overlook rail!
      addRailSpan(14.45, -10.22, 14.45, -5.8, LEVEL2_Y);
      addRailSpan(14.45, -5.8, 15.1, -5.8, LEVEL2_Y);

      bm.flush(interiorGroup, trackGeo);
    } else if (step === 1) {
      // STEP 1: Walk-In Stone Fireplace with Realistic Multi-Layered Fire, 5 Stairs, Compact Doors & 3 New Level 2 Wing Doors!
      const bm = new MaterialBucketMerger();

      // --- Walk-In Colossal Stone Fireplace (Ground 0..4.95; Upper Chimney Recessed Cleanly Behind Level 1 & Level 2 Bridges!) ---
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(7.0, 0.28, 4.9), 0, 0.14, -15.95, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(5.1, 4.88, 6.2), -6.05, 2.44, -16.7, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(5.1, 4.88, 6.2), 6.05, 2.44, -16.7, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(7.0, 4.88, 1.4), 0, 2.44, -19.1, 0, 0, 0, 1, 1, 1, UV_BR));
      // Ground-floor stone lintel & carved timber mantel tucked neatly under Level 1 North Bridge slab!
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(7.2, 0.95, 6.22), 0, 4.4, -16.7, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(17.4, 0.42, 0.95), 0, 4.66, -13.45));
      // Recessed Level 1 & Level 2 Stone Chimney Flue tucked cleanly against north wall (leaving 4.8m & 6.8m walkways!)
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(13.6, 5.4, 3.0), 0, 8.1, -18.3, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(10.8, 11.4, 2.8), 0, 16.5, -18.4, 0, 0, 0, 1, 1, 1, UV_BR));
      // Golden Hare Trophy Crest mounted prominently on the recessed Level 1 chimney breast above the North Bridge!
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(14.0, 0.48, 0.65), 0, 10.62, -16.65));
      bm.add(matAccentPine, transformGeo(new THREE.CylinderGeometry(1.9, 1.9, 0.28, 18), 0, 8.2, -16.65, Math.PI * 0.5));
      bm.add(matCarvedGold, transformGeo(new THREE.TorusGeometry(1.88, 0.18, 8, 20), 0, 8.2, -16.5));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.78, 10, 8), 0, 7.9, -16.42, 0, 0, 0, 1, 0.9, 0.45));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.32, 8, 6), -0.38, 8.95, -16.42, 0, 0, 0.16, 0.85, 2.1, 0.4));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.32, 8, 6), 0.38, 8.95, -16.42, 0, 0, -0.16, 0.85, 2.1, 0.4));

      // --- DETAILED REALISTIC FIREPLACE: Wrought-Iron Andirons, Charred Split Logs, Glowing Coal Bed, Layered Flames & Rising Sparks! ---
      const matCharredWood = trackMat(new THREE.MeshLambertMaterial({ color: 0x261812, emissive: 0x3b1204, emissiveIntensity: 0.28 }));
      const matAshBed = trackMat(new THREE.MeshLambertMaterial({ color: 0x2e2624 }));
      const matEmberCoal = trackMat(new THREE.MeshBasicMaterial({ color: 0xff4512 }));
      const matFlameOuter = trackMat(new THREE.MeshBasicMaterial({ color: 0xff4b14, transparent: true, opacity: 0.88, depthWrite: false }));
      const matFlameMid = trackMat(new THREE.MeshBasicMaterial({ color: 0xff9b1f, transparent: true, opacity: 0.92, depthWrite: false }));
      const matFlameCore = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff099, transparent: true, opacity: 0.96, depthWrite: false }));

      // Forged iron log grate & twin scrolled brass-finial andirons
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(3.5, 0.12, 1.55), 0, 0.36, -17.15));
      for (const gx of [-1.45, -0.72, 0, 0.72, 1.45]) {
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.11, 0.14, 1.72), gx, 0.46, -17.15));
      }
      for (const side of [-1, 1]) {
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.2, 0.16, 1.85), side * 1.82, 0.32, -17.05));
        bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.11, 0.15, 0.95, 8), side * 1.82, 0.74, -16.15));
        bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.18, 9, 7), side * 1.82, 1.28, -16.15));
      }
      // Ash bed + scattered glowing embers & 5 stacked split charred firewood logs
      bm.add(matAshBed, transformGeo(new THREE.CylinderGeometry(1.75, 2.05, 0.22, 14), 0, 0.33, -17.15, 0, 0, 0, 1.0, 1.0, 0.65));
      const logSpecs: Array<[number, number, number, number, number, number, number, number]> = [
        [-0.35, 0.68, -17.28, 0.08, 0.28, Math.PI * 0.46, 0.24, 2.55],
        [0.42, 0.66, -17.02, -0.06, -0.34, Math.PI * 0.52, 0.23, 2.45],
        [0.0, 0.96, -17.18, 0.14, 0.05, Math.PI * 0.42, 0.21, 2.2],
        [-0.52, 0.94, -17.1, 0.22, 0.68, Math.PI * 0.36, 0.18, 1.85],
        [0.58, 0.92, -17.22, -0.18, -0.64, Math.PI * 0.62, 0.18, 1.85],
      ];
      for (const [lx, ly, lz, rx, ry, rz, rad, len] of logSpecs) {
        bm.add(matCharredWood, transformGeo(new THREE.CylinderGeometry(rad * 0.88, rad, len, 8), lx, ly, lz, rx, ry, rz));
        // Subtle glowing charred underside crack facing the ember bed
        bm.add(matEmberCoal, transformGeo(new THREE.CylinderGeometry(rad * 0.55, rad * 0.6, len * 0.72, 6), lx, ly - 0.1, lz + 0.08, rx, ry, rz));
      }

      // Pulsing glowing coal & ember cluster nestled under the logs
      const coalClusterGeos: THREE.BufferGeometry[] = [];
      for (let c = 0; c < 18; c++) {
        const ang = c * 1.65;
        const rad = 0.28 + (c % 5) * 0.26;
        const cr = 0.12 + (c % 3) * 0.055;
        coalClusterGeos.push(
          transformGeo(
            new THREE.DodecahedronGeometry(cr, 0),
            Math.cos(ang) * rad,
            0.46 + (c % 3) * 0.06,
            -17.15 + Math.sin(ang) * rad * 0.55,
            c * 0.7,
            c * 1.1,
          ),
        );
      }
      const mergedCoals = mergeGeometries(coalClusterGeos, false);
      coalClusterGeos.forEach((g) => g.dispose());
      if (mergedCoals) {
        hearthEmberBedMesh = new THREE.Mesh(trackGeo(mergedCoals), matEmberCoal);
        interiorGroup.add(hearthEmberBedMesh);
      }

      // Sculpted organic teardrop flame geometry anchored at bottom-center (y=0 -> y=1)
      const makeFlameTongueGeo = (rBase: number, h: number): THREE.BufferGeometry => {
        const pts: THREE.Vector2[] = [
          new THREE.Vector2(0.01, 0),
          new THREE.Vector2(rBase * 0.82, h * 0.14),
          new THREE.Vector2(rBase, h * 0.34),
          new THREE.Vector2(rBase * 0.68, h * 0.62),
          new THREE.Vector2(rBase * 0.28, h * 0.86),
          new THREE.Vector2(0.005, h),
        ];
        return trackGeo(new THREE.LatheGeometry(pts, 7));
      };
      const outerFlameGeo = makeFlameTongueGeo(0.42, 2.05);
      const midFlameGeo = makeFlameTongueGeo(0.32, 1.65);
      const coreFlameGeo = makeFlameTongueGeo(0.22, 1.18);

      const flameSpecs: Array<{ geo: THREE.BufferGeometry; mat: THREE.Material; x: number; y: number; z: number; sx: number; sy: number; speed: number; phase: number; sway: number }> = [
        // Outer deep orange-crimson flames
        { geo: outerFlameGeo, mat: matFlameOuter, x: -0.92, y: 0.72, z: -17.16, sx: 0.92, sy: 0.92, speed: 6.8, phase: 0.2, sway: 0.16 },
        { geo: outerFlameGeo, mat: matFlameOuter, x: -0.34, y: 0.84, z: -17.24, sx: 1.08, sy: 1.18, speed: 7.4, phase: 1.5, sway: 0.14 },
        { geo: outerFlameGeo, mat: matFlameOuter, x: 0.12, y: 0.88, z: -17.1, sx: 1.14, sy: 1.26, speed: 6.4, phase: 2.8, sway: 0.15 },
        { geo: outerFlameGeo, mat: matFlameOuter, x: 0.62, y: 0.8, z: -17.2, sx: 0.98, sy: 1.05, speed: 7.9, phase: 4.1, sway: 0.17 },
        { geo: outerFlameGeo, mat: matFlameOuter, x: 1.02, y: 0.7, z: -17.12, sx: 0.85, sy: 0.86, speed: 8.2, phase: 5.3, sway: 0.18 },
        // Mid golden-amber tongues
        { geo: midFlameGeo, mat: matFlameMid, x: -0.62, y: 0.78, z: -17.08, sx: 0.95, sy: 1.02, speed: 8.6, phase: 0.9, sway: 0.15 },
        { geo: midFlameGeo, mat: matFlameMid, x: -0.06, y: 0.9, z: -17.04, sx: 1.1, sy: 1.22, speed: 9.1, phase: 2.2, sway: 0.13 },
        { geo: midFlameGeo, mat: matFlameMid, x: 0.44, y: 0.82, z: -17.06, sx: 0.96, sy: 1.08, speed: 8.4, phase: 3.7, sway: 0.16 },
        { geo: midFlameGeo, mat: matFlameMid, x: 0.82, y: 0.74, z: -17.14, sx: 0.82, sy: 0.9, speed: 9.4, phase: 4.9, sway: 0.17 },
        // Inner white-hot yellow core tongues
        { geo: coreFlameGeo, mat: matFlameCore, x: -0.32, y: 0.76, z: -16.98, sx: 0.92, sy: 0.96, speed: 10.2, phase: 0.5, sway: 0.11 },
        { geo: coreFlameGeo, mat: matFlameCore, x: 0.08, y: 0.84, z: -16.96, sx: 1.08, sy: 1.14, speed: 10.8, phase: 2.6, sway: 0.1 },
        { geo: coreFlameGeo, mat: matFlameCore, x: 0.46, y: 0.76, z: -17.0, sx: 0.88, sy: 0.92, speed: 9.8, phase: 4.4, sway: 0.12 },
      ];
      for (const fs of flameSpecs) {
        const fm = new THREE.Mesh(fs.geo, fs.mat);
        fm.position.set(fs.x, fs.y, fs.z);
        fm.scale.set(fs.sx, fs.sy, fs.sx);
        interiorGroup.add(fm);
        animatedFlames.push({
          mesh: fm,
          baseX: fs.x,
          baseY: fs.y,
          baseZ: fs.z,
          baseScaleX: fs.sx,
          baseScaleY: fs.sy,
          speed: fs.speed,
          phase: fs.phase,
          swayAmp: fs.sway,
        });
      }

      // 18 Rising Glowing Hearth Sparks/Embers (1 InstancedMesh draw call, zero new lights!)
      const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.065, 0));
      hearthSparksInst = new THREE.InstancedMesh(sparkGeo, matFlameCore, 18);
      hearthSparksInst.frustumCulled = false;
      interiorGroup.add(hearthSparksInst);

      // --- ROUTE 1 & 2: Wide Grand Staircases & Spacious Hidden Stairway (Zero coplanar overlap on treads & carpets!) ---
      const buildStairVisual = (r: LinearRamp, carpet: boolean) => {
        const w = r.maxX - r.minX;
        const cx = (r.minX + r.maxX) * 0.5;
        const steps = 14;
        const dz = (r.endCoord - r.startCoord) / steps;
        const dy = (r.endY - r.startY) / steps;
        const stepDepth = Math.abs(dz) + 0.015;
        const stepHeight = dy + 0.04;
        const treadWidth = w - 0.32; // Sits cleanly between the two side stringer beams!
        for (let s = 0; s < steps; s++) {
          const sy = r.startY + (s + 0.5) * dy;
          const sz = r.startCoord + (s + 0.5) * dz;
          const stepTopY = sy + stepHeight * 0.5;
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(treadWidth, stepHeight, stepDepth), cx, sy, sz));
          if (carpet) {
            // Raised cleanly above stepTopY (+0.006 bottom clearance, +0.056 top) so carpet NEVER Z-fights with treads!
            bm.add(
              matAccentRed,
              transformGeo(new THREE.BoxGeometry(w * 0.62, 0.05, Math.abs(dz) - 0.015), cx, stepTopY + 0.031, sz),
            );
          }
          // Vertical stair balusters along both handrails every 2 steps
          if (s % 2 === 0) {
            for (const side of [-1, 1]) {
              bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.07, 0.08, 1.05, 6), cx + side * (w * 0.48), sy + 0.62, sz));
            }
          }
        }
        // Sloped stringer beams, handrails & carved newel posts on both sides
        const spanZ = r.endCoord - r.startCoord;
        const spanY = r.endY - r.startY;
        const hyp = Math.hypot(spanZ, spanY);
        const pitch = Math.atan2(spanY, Math.abs(spanZ)) * (spanZ < 0 ? 1 : -1);
        const midZ = (r.startCoord + r.endCoord) * 0.5;
        const midY = (r.startY + r.endY) * 0.5;
        for (const side of [-1, 1]) {
          const sx = cx + side * (w * 0.48);
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.28, 0.44, hyp), sx, midY, midZ, pitch));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.22, 0.2, hyp), sx, midY + 1.12, midZ, pitch));
          // Bottom & top carved newel posts (wider than stringers so faces never coplanar-overlap!)
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.4, 1.38, 0.4), sx, r.startY + 0.69, r.startCoord));
          bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.2, 7, 6), sx, r.startY + 1.48, r.startCoord));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.4, 1.38, 0.4), sx, r.endY + 0.69, r.endCoord));
          bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.2, 7, 6), sx, r.endY + 1.48, r.endCoord));
        }
      };
      buildStairVisual(INTERIOR_RAMPS[0], true); // NW Grand Stair
      buildStairVisual(INTERIOR_RAMPS[1], true); // NE Grand Stair
      buildStairVisual(INTERIOR_RAMPS[2], true); // SE Upper Grand Stair
      buildStairVisual(INTERIOR_RAMPS[3], false); // Hidden Stair A
      buildStairVisual(INTERIOR_RAMPS[4], false); // Hidden Stair B

      // --- ROUTE 3: CRYSTAL-CLEAR EAST HARE-EAR TOWER SPIRAL RAMP (Wide, Safe, Zero Z-Fighting!) ---
      // Central carved oak tower mast & stone plinth
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(1.12, 1.22, 17.5, 12), TOWER_CX, 8.75, TOWER_CZ));
      bm.add(stoneMat, transformGeo(new THREE.CylinderGeometry(1.42, 1.52, 1.4, 12), TOWER_CX, 0.7, TOWER_CZ));

      // 48 wide spiral ramp treads spiraling smoothly Ground (0) -> Level 1 (5.4) -> Level 2 (10.8)
      const totalSegs = 48;
      const rampWidth = TOWER_OUTER_R - TOWER_INNER_R + 0.25;
      const rMid = (TOWER_INNER_R + TOWER_OUTER_R) * 0.5;
      for (let i = 0; i < totalSegs; i++) {
        const u0 = (i + 0.5) / totalSegs;
        const turnAngle = Math.PI * 0.5 + u0 * Math.PI * 4;
        const ySeg = u0 * LEVEL2_Y;
        const px = TOWER_CX + Math.cos(turnAngle) * rMid;
        const pz = TOWER_CZ + Math.sin(turnAngle) * rMid;
        bm.add(
          matInteriorArch,
          transformGeo(
            new THREE.BoxGeometry(rampWidth, 0.26, 1.48),
            px,
            ySeg - 0.13,
            pz,
            0,
            -turnAngle,
            0,
            1,
            1,
            1,
            UV_BL,
          ),
        );
        // Crimson trail runner cleanly raised above plank top (+0.01 bottom clearance, +0.06 top)
        bm.add(
          matAccentRed,
          transformGeo(
            new THREE.BoxGeometry(rampWidth * 0.42, 0.05, 1.4),
            px,
            ySeg + 0.035,
            pz,
            0,
            -turnAngle,
          ),
        );
        // Continuous curved outer timber parapet handrail & vertical safety posts around the ramp!
        const ox = TOWER_CX + Math.cos(turnAngle) * (TOWER_OUTER_R - 0.06);
        const oz = TOWER_CZ + Math.sin(turnAngle) * (TOWER_OUTER_R - 0.06);
        const isSouthMouth = Math.sin(turnAngle) > 0.88 && Math.abs(Math.cos(turnAngle)) < 0.44;
        if (!isSouthMouth) {
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.24, 0.22, 1.42), ox, ySeg + 1.1, oz, 0, -turnAngle));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.18, 0.55, 1.38), ox, ySeg + 0.34, oz, 0, -turnAngle));
          if (i % 2 === 0) {
            bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.08, 0.09, 1.12, 6), ox, ySeg + 0.58, oz));
          }
        }
        // Warm brass lantern beacons guiding every quarter-turn!
        if (i % 6 === 2) {
          const lx = TOWER_CX + Math.cos(turnAngle) * (TOWER_OUTER_R - 0.22);
          const lz = TOWER_CZ + Math.sin(turnAngle) * (TOWER_OUTER_R - 0.22);
          bm.add(matWarmGlow, transformGeo(new THREE.SphereGeometry(0.28, 7, 6), lx, ySeg + 1.48, lz));
        }
      }

      // Grand Stone & Timber South Entrance Archway framing the East Tower Mouth (z = -8.6, x = 22.0) on ALL 3 floors!
      for (const side of [-1, 1]) {
        bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(0.95, 16.2, 0.95), TOWER_CX + side * 2.45, 8.1, -8.65));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.36, 15.9, 1.1), TOWER_CX + side * 1.88, 7.95, -8.65));
        // Warm flanking brass lanterns at Ground, Level 1 & Level 2 tower archways
        for (const ly of [3.2, LEVEL1_Y + 3.0, LEVEL2_Y + 3.0]) {
          bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.2, 0.2, 0.55), TOWER_CX + side * 2.75, ly + 0.2, -8.2));
          bm.add(matWarmGlow, transformGeo(new THREE.OctahedronGeometry(0.32, 0), TOWER_CX + side * 2.75, ly - 0.12, -8.0));
        }
      }
      // Archway lintel beams + bold carved wooden "TOWER RAMP" plaques on Ground & Level 1!
      for (const ly of [4.4, LEVEL1_Y + 4.3, LEVEL2_Y + 4.3]) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(5.6, 0.58, 0.9), TOWER_CX, ly, -8.65));
      }
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(3.8, 0.92, 0.16), TOWER_CX, 4.42, -8.12, 0, 0, 0, 1, 1, 1, UV_PLAQUE_TOWER));
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(3.8, 0.92, 0.16), TOWER_CX, LEVEL1_Y + 4.32, -8.12, 0, 0, 0, 1, 1, 1, UV_PLAQUE_TOWER));
      // Stone corner seal buttress closing dead pocket east of South Tower Archway (x: 24.5..28.0, z = -8.8)
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(3.6, 16.0, 2.2), 26.2, 8.0, -9.8, 0, 0, 0, 1, 1, 1, UV_BR));
      // Ground-floor red entry carpet (stops cleanly clear of spiral start!) & right-side timber guide rail
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(2.1, 0.05, 3.6), TOWER_CX - 1.1, 0.035, -6.7));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.22, 1.1, 3.6), TOWER_CX + 1.05, 0.55, -10.7));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.18, 7, 6), TOWER_CX + 1.05, 1.2, -8.95));

      // --- MONUMENTAL INTERIOR SOUTH EXIT DOUBLE DOOR (Strictly <= 4.72m tall so ZERO arch/sign ever pokes into Level 1!) ---
      const addSouthDoorPart = (mat: THREE.Material, geo: THREE.BufferGeometry) => {
        bm.add(mat, keepOnlyInwardFaces(geo, 0, 0, -1));
      };
      addSouthDoorPart(stoneMat, transformGeo(new THREE.BoxGeometry(6.4, 4.72, 0.52), 0, 2.36, 19.72));
      addSouthDoorPart(timberMat, transformGeo(new THREE.BoxGeometry(5.6, 3.68, 0.44), 0, 1.84, 19.62));
      // Left & Right paneled oak exit door leaves (UV_DOOR_WOOD) + iron center stile + diamond peep panes + gold rings!
      addSouthDoorPart(matDecorAtlas, transformGeo(new THREE.BoxGeometry(2.38, 3.4, 0.28), -1.24, 1.7, 19.48, 0, Math.PI, 0, 1, 1, 1, UV_DOOR_WOOD));
      addSouthDoorPart(matDecorAtlas, transformGeo(new THREE.BoxGeometry(2.38, 3.4, 0.28), 1.24, 1.7, 19.48, 0, Math.PI, 0, 1, 1, 1, UV_DOOR_WOOD));
      addSouthDoorPart(matIron, transformGeo(new THREE.BoxGeometry(0.16, 3.44, 0.36), 0, 1.72, 19.44));
      for (const side of [-1, 1]) {
        addSouthDoorPart(matIron, transformGeo(new THREE.BoxGeometry(0.76, 0.76, 0.12), side * 1.24, 2.48, 19.32, 0, 0, Math.PI * 0.25));
        addSouthDoorPart(matWarmGlow, transformGeo(new THREE.BoxGeometry(0.56, 0.56, 0.14), side * 1.24, 2.48, 19.3, 0, 0, Math.PI * 0.25));
        addSouthDoorPart(matCarvedGold, transformGeo(new THREE.BoxGeometry(0.26, 0.76, 0.12), side * 0.44, 1.62, 19.32));
        addSouthDoorPart(matCarvedGold, transformGeo(new THREE.TorusGeometry(0.22, 0.06, 7, 14), side * 0.44, 1.52, 19.24));
        // Flanking warm brass carriage lanterns inside the exit doorway (cleanly below Level 1 slab!)
        addSouthDoorPart(matIron, transformGeo(new THREE.BoxGeometry(0.2, 0.2, 0.56), side * 3.45, 3.1, 19.45));
        addSouthDoorPart(matWarmGlow, transformGeo(new THREE.OctahedronGeometry(0.32, 0), side * 3.45, 2.75, 19.18));
        addSouthDoorPart(matIron, transformGeo(new THREE.ConeGeometry(0.4, 0.28, 6), side * 3.45, 3.06, 19.18));
      }
      // Carved Wooden "EXIT TO PINECREST" Plaque neatly crowning the ground-floor exit door (y=3.80..4.66 < 4.88!)
      addSouthDoorPart(timberMat, transformGeo(new THREE.BoxGeometry(4.9, 0.9, 0.22), 0, 4.22, 19.62));
      addSouthDoorPart(matDecorAtlas, transformGeo(new THREE.BoxGeometry(4.5, 0.72, 0.14), 0, 4.22, 19.48, 0, Math.PI, 0, 1, 1, 1, UV_PLAQUE_EXIT));
      // Rich woven crimson-and-gold lodge welcome mat (cleanly layered with zero Z-fighting)
      bm.add(matCarvedGold, transformGeo(new THREE.BoxGeometry(5.0, 0.04, 2.3), 0, 0.025, 18.2));
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(4.4, 0.035, 1.85), 0, 0.068, 18.2));

      // --- WING ROOM DOORS (Every single door + sign fits strictly within 0..4.68m above its own floor — ZERO poke-through!) ---
      const addWingDoor = (
        x: number,
        y: number,
        z: number,
        rotY: number,
        plaqueUv: [number, number, number, number] | null,
        customPlaqueMat?: THREE.Material,
      ) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const addP = (mat: THREE.Material, geo: THREE.BufferGeometry) => {
          bm.add(mat, keepOnlyInwardFaces(geo, sin, 0, cos));
        };
        const push = (lx: number, ly: number, lz: number): [number, number, number] => [
          x + lx * cos + lz * sin,
          y + ly,
          z - lx * sin + lz * cos,
        ];
        const frameH = 3.52;
        const leafH = 3.22;
        const plaqueY = 4.2;
        addP(timberMat, transformGeo(new THREE.BoxGeometry(3.65, frameH, 0.42), ...push(0, frameH * 0.5, 0), 0, rotY));
        addP(matCarvedGold, transformGeo(new THREE.BoxGeometry(3.85, 0.14, 0.46), ...push(0, frameH + 0.06, 0.02), 0, rotY));
        addP(matDecorAtlas, transformGeo(new THREE.BoxGeometry(2.85, leafH, 0.28), ...push(0, leafH * 0.5, 0.14), 0, rotY, 0, 1, 1, 1, UV_DOOR_WOOD));
        addP(matIron, transformGeo(new THREE.BoxGeometry(0.12, leafH, 0.32), ...push(0, leafH * 0.5, 0.16), 0, rotY));
        for (const hy of [0.95, 2.35]) {
          addP(matIron, transformGeo(new THREE.BoxGeometry(0.9, 0.16, 0.08), ...push(-0.92, hy, 0.29), 0, rotY));
          addP(matIron, transformGeo(new THREE.BoxGeometry(0.9, 0.16, 0.08), ...push(0.92, hy, 0.29), 0, rotY));
        }
        addP(matCarvedGold, transformGeo(new THREE.TorusGeometry(0.18, 0.055, 7, 12), ...push(-0.34, 1.62, 0.32), 0, rotY));
        addP(matCarvedGold, transformGeo(new THREE.TorusGeometry(0.18, 0.055, 7, 12), ...push(0.34, 1.62, 0.32), 0, rotY));
        // Compact carved sign directly above the door lintel (top = 4.62m < 4.88m ceiling!)
        addP(timberMat, transformGeo(new THREE.BoxGeometry(3.05, 0.84, 0.18), ...push(0, plaqueY, 0.18), 0, rotY));
        if (plaqueUv) {
          addP(matDecorAtlas, transformGeo(new THREE.BoxGeometry(2.7, 0.72, 0.12), ...push(0, plaqueY, 0.28), 0, rotY, 0, 1, 1, 1, plaqueUv));
        } else if (customPlaqueMat) {
          const faceGeo = trackGeo(new THREE.PlaneGeometry(2.82, 0.7));
          const faceMesh = new THREE.Mesh(faceGeo, customPlaqueMat);
          const [fx, fy, fz] = push(0, plaqueY, 0.345);
          faceMesh.position.set(fx, fy, fz);
          faceMesh.rotation.y = rotY;
          interiorGroup.add(faceMesh);
        }
        // Flanking warm doorway sconce globes at safe chest-to-head height (y + 2.65!)
        for (const side of [-1, 1]) {
          addP(matWarmGlow, transformGeo(new THREE.SphereGeometry(0.2, 7, 6), ...push(side * 2.1, 2.65, 0.36)));
        }
        // Welcoming gold-trimmed crimson doorway mat cleanly layered above floor!
        bm.add(matCarvedGold, transformGeo(new THREE.BoxGeometry(3.3, 0.04, 1.45), ...push(0, 0.025, 1.15), 0, rotY));
        bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(2.85, 0.035, 1.1), ...push(0, 0.068, 1.15), 0, rotY));
      };

      const makeCustomPlaqueMat = (roomId: LodgeWingRoomId) =>
        lodgeRoomsExtra
          ? trackMat(
              new THREE.MeshBasicMaterial({
                map: trackTex(lodgeRoomsExtra.createRoomPlaqueTexture(roomId)),
              }),
            )
          : undefined;

      // Ground Floor Doors (y = 0)
      addWingDoor(27.72, 0, 5.0, -Math.PI * 0.5, UV_PLAQUE_KITCHEN);
      addWingDoor(-27.72, 0, -13.5, Math.PI * 0.5, UV_PLAQUE_LIBRARY);
      addWingDoor(15.2, 0, -19.72, 0, UV_PLAQUE_CELLAR);

      // Level 1 Balcony Doors (y = 5.4)
      addWingDoor(-27.72, LEVEL1_Y, 8.5, Math.PI * 0.5, UV_PLAQUE_GUESTS);
      addWingDoor(27.72, LEVEL1_Y, 10.5, -Math.PI * 0.5, null, makeCustomPlaqueMat(GRAND_LODGE_BATHHOUSE_ID));

      // Level 2 Top Balcony Doors (y = 10.8) — 3 Brand-New Interactive Rooms!
      addWingDoor(-27.72, LEVEL2_Y, 10.5, Math.PI * 0.5, null, makeCustomPlaqueMat(GRAND_LODGE_OBSERVATORY_ID));
      addWingDoor(0, LEVEL2_Y, 19.72, Math.PI, null, makeCustomPlaqueMat(GRAND_LODGE_COSTUME_ATTIC_ID));
      addWingDoor(27.72, LEVEL2_Y, 10.5, -Math.PI * 0.5, null, makeCustomPlaqueMat(GRAND_LODGE_TOY_WORKSHOP_ID));

      bm.flush(interiorGroup, trackGeo);
    } else if (step === 2) {
      // STEP 2: Giant Carrot-Shaped Lantern Chandelier, Flush Inward-Facing Mountain Windows & Spacious West Bookshelf
      const bm = new MaterialBucketMerger();

      // --- Tall Cathedral Windows with Painted Mountain View (Backface-culled from outside walls!) ---
      const addPaintedWindow = (x: number, y: number, z: number, w: number, h: number, rotY: number) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const addW = (mat: THREE.Material, geo: THREE.BufferGeometry) => {
          bm.add(mat, keepOnlyInwardFaces(geo, sin, 0, cos));
        };
        const frameD = 0.22;
        const barW = 0.34;
        addW(timberMat, transformGeo(new THREE.BoxGeometry(w + barW * 2, barW, frameD), x, y + h * 0.5 + barW * 0.5, z, 0, rotY));
        addW(timberMat, transformGeo(new THREE.BoxGeometry(w + barW * 2, barW, frameD), x, y - h * 0.5 - barW * 0.5, z, 0, rotY));
        addW(timberMat, transformGeo(new THREE.BoxGeometry(barW, h, frameD), x - cos * (w * 0.5 + barW * 0.5), y, z + sin * (w * 0.5 + barW * 0.5), 0, rotY));
        addW(timberMat, transformGeo(new THREE.BoxGeometry(barW, h, frameD), x + cos * (w * 0.5 + barW * 0.5), y, z - sin * (w * 0.5 + barW * 0.5), 0, rotY));
        addW(timberMat, transformGeo(new THREE.BoxGeometry(0.14, h, 0.14), x + sin * 0.1, y, z + cos * 0.1, 0, rotY));
        addW(timberMat, transformGeo(new THREE.BoxGeometry(w, 0.14, 0.14), x + sin * 0.13, y, z + cos * 0.13, 0, rotY));
        bm.add(
          matWindowVista,
          transformGeo(new THREE.PlaneGeometry(w, h), x + sin * 0.06, y, z + cos * 0.06, 0, rotY),
        );
      };
      // Towering South windows flanking the entrance & clerestory above Costume Attic door!
      addPaintedWindow(-11.5, 9.8, 19.84, 8.2, 11.4, Math.PI);
      addPaintedWindow(11.5, 9.8, 19.84, 8.2, 11.4, Math.PI);
      addPaintedWindow(0, 17.6, 19.84, 7.6, 3.6, Math.PI);
      // North Clerestory mountain windows flanking the giant chimney
      addPaintedWindow(-16.5, 12.6, -19.84, 7.6, 8.4, 0);
      addPaintedWindow(16.5, 12.6, -19.84, 7.6, 8.4, 0);
      // West & East Balcony Alpine Vista Windows
      addPaintedWindow(-27.84, 9.2, -3.0, 5.4, 6.4, Math.PI * 0.5);
      addPaintedWindow(27.84, 9.2, 4.5, 5.4, 6.4, -Math.PI * 0.5);
      addPaintedWindow(27.84, 13.8, -3.0, 4.8, 4.6, -Math.PI * 0.5);

      // --- Carved Oak Bookshelves (Ground-only under Level 1 so stair landings & Guest Rooms door are 100% open!) ---
      const addBookshelfUnit = (x: number, baseY: number, z: number, lenZ: number, height: number, rotY: number, withLadder = false) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const px = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.15, height, lenZ), x, baseY + height * 0.5, z, 0, rotY));
        const [fx, fz] = px(0.61, 0);
        bm.add(matDecorAtlas, transformGeo(new THREE.PlaneGeometry(lenZ - 0.5, height - 0.55), fx, baseY + height * 0.5, fz, 0, rotY + Math.PI * 0.5, 0, 1, 1, 1, UV_TL));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.42, 0.36, lenZ + 0.32), x, baseY + height + 0.08, z, 0, rotY));
        if (withLadder) {
          const [rx, rz] = px(0.76, 0);
          bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.06, 0.06, lenZ - 0.4, 6), rx, baseY + height - 0.45, rz, Math.PI * 0.5, rotY));
          const [lx1, lz1] = px(0.82, 1.4);
          const [lx2, lz2] = px(0.82, 2.05);
          bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.06, 0.06, height - 0.35, 6), lx1, baseY + (height - 0.35) * 0.5, lz1, 0, rotY, -0.05));
          bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.06, 0.06, height - 0.35, 6), lx2, baseY + (height - 0.35) * 0.5, lz2, 0, rotY, -0.05));
        }
      };
      // Secret bookshelf concealing Ground-floor Hidden Stair A (stops cleanly under Level 1 slab at y=4.72!)
      addBookshelfUnit(-21.6, 0, 0.7, 8.2, 4.72, 0, true);
      // Companion SW ground-floor bookshelf flush along west wall (clear of Level 1 Guest Rooms door at z=8.5!)
      addBookshelfUnit(-27.0, 0, 14.4, 7.8, 4.72, 0, false);
      // Level 2 West Wall Gallery Bookshelf (flush on west wall, clear of Hidden Stair B & Observatory door!)
      addBookshelfUnit(-27.0, LEVEL2_Y, 0.2, 7.8, 4.6, 0, false);

      bm.flush(interiorGroup, trackGeo);

      // --- GIANT CARROT-SHAPED LANTERN CHANDELIER (Suspended in center of Great Hall, y = 10.2..21.8!) ---
      const chGroup = new THREE.Group();
      chGroup.position.set(0, 15.2, -1.2);
      const cbm = new MaterialBucketMerger();
      // Heavy forged-iron suspension chain up to ridge beam
      cbm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.16, 0.16, 6.8, 8), 0, 3.6, 0));
      cbm.add(matCarvedGold, transformGeo(new THREE.TorusGeometry(0.62, 0.14, 8, 14), 0, 0.35, 0));
      // Giant tapered glowing carrot lantern body (pointing cleanly downward: 3.4m wide x 5.8m tall!)
      cbm.add(
        matCarrotLantern,
        transformGeo(new THREE.ConeGeometry(1.78, 5.6, 12), 0, -2.55, 0, Math.PI, 0, 0, 1, 1, 1, UV_BL),
      );
      cbm.add(
        matCarrotLantern,
        transformGeo(new THREE.SphereGeometry(1.78, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.25, 0, 0, 0, 0, 1, 0.52, 1, UV_BL),
      );
      // Forged iron rib rings hugging the giant carrot lantern
      for (const [ry, rr] of [[0.15, 1.84], [-1.3, 1.48], [-2.8, 1.05], [-4.2, 0.62]] as Array<[number, number]>) {
        cbm.add(matIron, transformGeo(new THREE.TorusGeometry(rr, 0.09, 7, 18), 0, ry, 0, Math.PI * 0.5));
      }
      // Sculpted Emerald-Green & Gold Leafy Carrot Top Crown
      for (let lf = 0; lf < 7; lf++) {
        const la = (lf / 7) * Math.PI * 2;
        cbm.add(
          matAccentPine,
          transformGeo(
            new THREE.ConeGeometry(0.45, 2.35, 6),
            Math.cos(la) * 0.65,
            1.75,
            Math.sin(la) * 0.65,
            Math.sin(la) * 0.45,
            la,
            -Math.cos(la) * 0.45,
          ),
        );
      }
      // Two Sweeping Iron Chandelier Halo Rings (holding 16 instanced mini-carrot lanterns!)
      cbm.add(matIron, transformGeo(new THREE.TorusGeometry(4.4, 0.14, 8, 28), 0, -0.8, 0, Math.PI * 0.5));
      cbm.add(matIron, transformGeo(new THREE.TorusGeometry(2.9, 0.11, 7, 22), 0, -3.1, 0, Math.PI * 0.5));
      // Radial iron spokes connecting rings to carrot lantern
      for (let sp = 0; sp < 8; sp++) {
        const sa = (sp / 8) * Math.PI * 2;
        cbm.add(matIron, transformGeo(new THREE.BoxGeometry(0.1, 0.1, 4.4), Math.cos(sa) * 2.2, -0.8, Math.sin(sa) * 2.2, 0, sa + Math.PI * 0.5));
      }
      cbm.flush(chGroup, trackGeo);

      // 16 Glowing Mini-Carrot Lanterns (1 InstancedMesh draw call!)
      const miniLanternGeo = trackGeo(remapUvQuad(prepGeoForMerge(new THREE.ConeGeometry(0.28, 0.85, 7)), ...UV_BL));
      const miniLanternInst = new THREE.InstancedMesh(miniLanternGeo, matCarrotLantern, 16);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 4.4, -1.25, Math.sin(a) * 4.4);
        dummy.rotation.set(Math.PI, a, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        miniLanternInst.setMatrixAt(i, dummy.matrix);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        dummy.position.set(Math.cos(a) * 2.9, -3.45, Math.sin(a) * 2.9);
        dummy.rotation.set(Math.PI, a, 0);
        dummy.scale.setScalar(0.82);
        dummy.updateMatrix();
        miniLanternInst.setMatrixAt(10 + i, dummy.matrix);
      }
      miniLanternInst.instanceMatrix.needsUpdate = true;
      miniLanternInst.computeBoundingSphere();
      chGroup.add(miniLanternInst);

      interiorGroup.add(chGroup);
      chandelierPivot = chGroup;
    } else if (step === 3) {
      // STEP 3: Furniture & All 8 Rich Lived-In Vignettes + Painted Soft Shadows & Light Pools!
      const bm = new MaterialBucketMerger();

      // --- Woven Mountain Rugs (Sheet 2 TR — cleanly raised above floors, no duplicate Guest Rooms mat!) ---
      // Grand Hearth Rug (15m x 10m)
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(15.2, 0.06, 10.4), 0, 0.035, -6.2, 0, 0, 0, 1, 1, 1, UV_TR));
      // Entrance Runner Rug
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(5.6, 0.06, 12.8), 0, 0.035, 10.2, 0, 0, 0, 1, 1, 1, UV_TR));
      // Banquet Hall Rug under relocated East-South dining table (clear of NE Grand Stairs!)
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(10.8, 0.06, 7.6), 10.8, 0.035, 11.8, 0, 0, 0, 1, 1, 1, UV_TR));
      // Reading Nook Rug
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(6.0, 0.06, 6.2), -17.8, 0.035, 2.8, 0, 0, 0, 1, 1, 1, UV_TR));
      // Level 1 Portrait Gallery Runner (widened South Bridge!)
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(15.0, 0.06, 4.2), 0, LEVEL1_Y + 0.035, 15.2, 0, 0, 0, 1, 1, 1, UV_TR));
      // Level 2 Sky Overlook Rug
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(12.8, 0.06, 4.0), 0, LEVEL2_Y + 0.035, 15.8, 0, 0, 0, 1, 1, 1, UV_TR));

      // --- VIGNETTE 1: Hearthside Cocoa Lounge (Deep Sofas, Folded Blankets, Coffee Table) ---
      const addDeepSofa = (x: number, y: number, z: number, len: number, rotY: number, fabricMat: THREE.Material) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const p = (lx: number, ly: number, lz: number): [number, number, number] => [
          x + lx * cos + lz * sin,
          y + ly,
          z - lx * sin + lz * cos,
        ];
        // Chunky log base & armrests
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(len, 0.35, 1.85), ...p(0, 0.25, 0), 0, rotY));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.36, 0.95, 1.9), ...p(-len * 0.48, 0.65, 0), 0, rotY));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.36, 0.95, 1.9), ...p(len * 0.48, 0.65, 0), 0, rotY));
        // Plush deep seat & tufted backrest
        bm.add(fabricMat, transformGeo(new THREE.BoxGeometry(len - 0.55, 0.52, 1.65), ...p(0, 0.66, 0.08), 0, rotY));
        bm.add(fabricMat, transformGeo(new THREE.BoxGeometry(len - 0.5, 1.05, 0.56), ...p(0, 1.18, -0.58), 0, rotY));
        // Cozy folded plaid throw blanket draped over one arm (Sheet 2 TR)
        bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(0.85, 0.62, 1.55), ...p(len * 0.36, 0.95, 0.1), 0, rotY, 0.12, 1, 1, 1, UV_TR));
        // Soft painted shadow underneath sofa (clearly above rug top at 0.065)
        bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(len + 1.2, 2.8), ...p(0, 0.088, 0), -Math.PI * 0.5, rotY, 0, 1, 1, 1, UV_TL));
      };
      addDeepSofa(-6.8, 0, -5.3, 5.4, Math.PI * 0.5, matAccentRed);
      addDeepSofa(6.8, 0, -5.3, 5.4, -Math.PI * 0.5, matAccentRed);
      addDeepSofa(0, 0, 0.3, 7.6, Math.PI, matAccentPine);
      // Low carved log coffee table with brass tea kettle & tray
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(4.2, 0.22, 1.95), 0, 0.72, -5.4));
      for (const lx of [-1.7, 1.7]) {
        for (const lz of [-0.7, 0.7]) {
          bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 7), lx, 0.36, -5.4 + lz));
        }
      }
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.32, 9, 7), -0.6, 1.04, -5.3));
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(5.2, 3.0), 0, 0.094, -5.4, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));

      // --- VIGNETTE 2: Firewood & Kindling Stack (beside West Hearth Pier) ---
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(1.9, 1.6, 0.12), -9.2, 0.85, -16.4));
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(1.9, 1.6, 0.12), -9.2, 0.85, -13.6));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.45, 0.35, 0.65, 10), -9.0, 0.35, -12.7)); // kindling basket
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(3.2, 4.4), -9.2, 0.088, -15.0, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));

      // --- VIGNETTE 3: Long Harvest Banquet Dining Table (Moved to East-South Hall x=+10.8, z=+11.8, East-West — 9.3m clear of NE Stairs!) ---
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(8.6, 0.26, 2.8), 10.8, 1.18, 11.8));
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(7.9, 0.05, 1.15), 10.8, 1.33, 11.8)); // harvest runner
      for (const tx of [7.6, 10.8, 14.0]) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.36, 1.15, 2.2), tx, 0.58, 11.8));
        // Golden candlesticks & glowing candles down the feast centerpiece
        bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8), tx, 1.54, 11.8));
        bm.add(matWarmGlow, transformGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 6), tx, 1.88, 11.8));
      }
      // Golden carrot platters & crusty loaves on table
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.62, 0.52, 0.12, 12), 9.2, 1.38, 11.8));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.62, 0.52, 0.12, 12), 12.4, 1.38, 11.8));
      // Long flanking wooden dining benches (north & south of table)
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(7.8, 0.62, 0.72), 10.8, 0.32, 9.6));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(7.8, 0.62, 0.72), 10.8, 0.32, 14.0));
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(9.6, 5.4), 10.8, 0.088, 11.8, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));
      // Banquet Sideboard Credenza on East-South Wall
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.5, 1.8, 3.2), 27.0, 0.9, 13.6));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.45, 0.35, 0.45, 10), 27.0, 2.02, 13.6));

      // --- VIGNETTE 4: Secret Library Reading Nook (West Alcove by Ajar Bookshelf) ---
      addDeepSofa(-18.0, 0, 2.8, 2.4, -0.55, matAccentPine);
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.65, 0.55, 0.85, 10), -16.4, 0.42, 1.2));
      bm.add(matWarmGlow, transformGeo(new THREE.ConeGeometry(0.45, 0.52, 10), -16.4, 1.48, 1.2));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.45, 8), -16.4, 1.05, 1.2));

      // --- VIGNETTE 5: Lodge Reception & Trail-Map Counter (SW Entry) ---
      bm.add(matInteriorArch, transformGeo(new THREE.BoxGeometry(6.8, 1.35, 1.6), -12.0, 0.68, 12.4, 0, 0, 0, 1, 1, 1, UV_TL));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(7.2, 0.18, 1.95), -12.0, 1.42, 12.4));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.22, 8, 6), -10.2, 1.62, 12.7)); // brass bell
      bm.add(matWarmPlaster, transformGeo(new THREE.BoxGeometry(1.8, 0.06, 1.15), -13.0, 1.54, 12.3, 0, 0.12)); // guest trail map
      bm.add(matWarmGlow, transformGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.48, 8), -9.2, 1.74, 12.2));
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(8.0, 3.0), -12.0, 0.088, 12.4, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));

      // --- VIGNETTE 6: Royal Bunny Portrait Gallery (Level 1 South Mezzanine — backface-culled from outside!) ---
      const portraitXs = [-6.6, -2.2, 2.2, 6.6];
      portraitXs.forEach((px, idx) => {
        bm.add(matCarvedGold, keepOnlyInwardFaces(transformGeo(new THREE.BoxGeometry(3.2, 3.4, 0.2), px, LEVEL1_Y + 2.65, 19.72), 0, 0, -1));
        bm.add(
          matDecorAtlas,
          transformGeo(new THREE.PlaneGeometry(2.65, 2.85), px, LEVEL1_Y + 2.65, 19.58, 0, Math.PI, 0, 1, 1, 1, UV_PORTRAITS[idx]),
        );
        bm.add(matWarmGlow, keepOnlyInwardFaces(transformGeo(new THREE.BoxGeometry(1.1, 0.18, 0.22), px, LEVEL1_Y + 4.5, 19.55), 0, 0, -1));
      });
      // Velvet gallery bench overlooking the Great Hall
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(5.2, 0.35, 1.3), 0, LEVEL1_Y + 0.24, 15.3));
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(4.9, 0.32, 1.15), 0, LEVEL1_Y + 0.55, 15.3));

      // --- VIGNETTE 7: Upper Tea & Blanket Mezzanine Alcove (Level 1 SW Balcony, clear of Guest Rooms door at z=8.5!) ---
      addDeepSofa(-25.4, LEVEL1_Y, 15.2, 4.0, Math.PI * 0.5, matAccentRed);
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.3, 0.72, 1.9), -23.1, LEVEL1_Y + 0.36, 15.2));
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(1.1, 0.45, 1.1), -25.4, LEVEL1_Y + 0.24, 18.0, 0, 0.3, 0, 1, 1, 1, UV_TR)); // stacked quilts

      // --- VIGNETTE 8: Sky-Balcony Stargazer & Trophy Overlook (Level 2 South Top Balcony!) ---
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(2.1, 0.95, 1.35), -6.2, LEVEL2_Y + 0.48, 16.4, 0, 0.2));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.6, 0.72, 1.05), -6.1, LEVEL2_Y + 1.3, 16.3, 0, -0.15));
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(1.2, 0.35, 0.9), 6.2, LEVEL2_Y + 0.95, 16.2, 0, -0.25, 0, 1, 1, 1, UV_TR));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(2.0, 0.8, 1.3), 6.2, LEVEL2_Y + 0.4, 16.2, 0, -0.1));
      // Brass telescope overlooking the Giant Carrot Chandelier & Fireplace!
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), 2.8, LEVEL2_Y + 0.7, 13.8, 0.2, 0, 0.15));
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), 3.4, LEVEL2_Y + 0.7, 13.8, 0.2, 0, -0.15));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.14, 0.22, 1.85, 10), 3.1, LEVEL2_Y + 1.48, 13.6, 1.38, -0.22));

      // --- Subtle Painted Warm Golden Light Pools (Stepped Y per pool + polygonOffset => zero Z-fighting!) ---
      const lightPools: Array<[number, number, number, number]> = [
        [0, 0.11, -11.5, 14.5], // Warm hearth glow spilling out of walk-in fireplace
        [0, 0.122, -1.2, 18.0], // Giant chandelier warm downward pool
        [10.8, 0.134, 11.8, 12.0], // Banquet hall candlelight pool
        [-16.5, 0.146, 2.5, 10.5], // Library nook warm pool
        [-12.0, 0.158, 12.5, 10.5], // Reception counter pool
        [TOWER_CX, 0.17, -7.8, 9.5], // East Tower Ramp archway welcome glow
        [0, LEVEL1_Y + 0.11, 15.2, 13.0], // Level 1 portrait gallery pool
        [-24.2, LEVEL1_Y + 0.122, 15.2, 10.0], // Level 1 tea nook pool
        [0, LEVEL2_Y + 0.11, 15.8, 13.5], // Level 2 sky overlook pool
      ];
      for (const [lx, ly, lz, ls] of lightPools) {
        bm.add(
          matWarmLightPool,
          transformGeo(new THREE.PlaneGeometry(ls, ls), lx, ly, lz, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR),
        );
      }

      bm.flush(interiorGroup, trackGeo);
    } else if (step === 4) {
      // STEP 4: InstancedMesh Repeated Details (Balusters, Stacked Firewood Logs, Wall Sconces, Ceramic Mugs!)
      // Only 4 extra draw calls total for ~140 rich repeated objects!!
      const dummy = new THREE.Object3D();

      // 1. Instanced Balcony Balusters (aligned 1:1 with widened Level 1 & Level 2 railings!)
      const balusterPositions: Array<[number, number, number]> = [];
      const pushSpan = (x0: number, z0: number, x1: number, z1: number, y: number, stepDist = 1.8) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const n = Math.max(2, Math.floor(len / stepDist));
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          balusterPositions.push([x0 + (x1 - x0) * t, y + 0.58, z0 + (z1 - z0) * t]);
        }
      };
      pushSpan(-14.88, -11.8, -14.88, 7.1, LEVEL1_Y, 2.0);
      pushSpan(-22.6, -5.8, -22.6, 4.4, LEVEL1_Y, 2.0);
      pushSpan(-27.4, 4.6, -22.8, 4.6, LEVEL1_Y, 1.8);
      pushSpan(-14.6, 7.28, 14.6, 7.28, LEVEL1_Y, 2.1);
      pushSpan(14.88, -0.8, 14.88, 7.1, LEVEL1_Y, 2.0);
      pushSpan(10.25, -3.0, 10.25, -0.9, LEVEL1_Y, 1.4);
      pushSpan(10.4, -3.15, 14.7, -3.15, LEVEL1_Y, 1.6);
      pushSpan(14.45, -11.8, 14.45, -6.0, LEVEL1_Y, 1.8);
      pushSpan(-15.08, -10.0, -15.08, 8.5, LEVEL2_Y, 2.0);
      pushSpan(-22.6, -17.2, -22.6, -8.0, LEVEL2_Y, 2.0);
      pushSpan(-27.4, -7.8, -22.8, -7.8, LEVEL2_Y, 1.8);
      pushSpan(-14.8, 8.68, 10.2, 8.68, LEVEL2_Y, 2.1);
      pushSpan(15.08, -5.6, 15.08, 8.5, LEVEL2_Y, 2.0);
      pushSpan(-14.8, -10.22, -8.8, -10.22, LEVEL2_Y, 1.8);
      pushSpan(8.8, -10.22, 14.3, -10.22, LEVEL2_Y, 1.8);
      pushSpan(14.45, -10.0, 14.45, -6.0, LEVEL2_Y, 1.8);

      const balusterGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 6));
      const balusterInst = new THREE.InstancedMesh(balusterGeo, timberMat, balusterPositions.length);
      balusterPositions.forEach(([bx, by, bz], idx) => {
        dummy.position.set(bx, by, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        balusterInst.setMatrixAt(idx, dummy.matrix);
      });
      balusterInst.instanceMatrix.needsUpdate = true;
      balusterInst.computeBoundingSphere();
      interiorGroup.add(balusterInst);

      // 2. Instanced Stacked Split Firewood Logs beside the Great Hearth (18 logs = 1 draw call!)
      const logGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.21, 2.5, 7));
      const logInst = new THREE.InstancedMesh(logGeo, materials.woodBark, 18);
      let lIdx = 0;
      for (let row = 0; row < 4; row++) {
        const count = 5 - (row % 2);
        for (let c = 0; c < count && lIdx < 18; c++) {
          dummy.position.set(-9.9 + c * 0.36 + (row % 2) * 0.18, 0.24 + row * 0.32, -15.0);
          dummy.rotation.set(Math.PI * 0.5, 0, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          logInst.setMatrixAt(lIdx++, dummy.matrix);
        }
      }
      logInst.instanceMatrix.needsUpdate = true;
      logInst.computeBoundingSphere();
      interiorGroup.add(logInst);

      // 3. Instanced Warm Glowing Wall Sconces lighting every corner & balcony (20 sconces = 1 draw call!)
      const sconceCoords: Array<[number, number, number]> = [
        [-27.2, 3.6, -8], [-27.2, 3.6, 6], [-27.2, 3.6, 16],
        [27.2, 3.6, -5], [27.2, 3.6, 12],
        [-14, 3.6, 19.2], [14, 3.6, 19.2],
        [-27.2, LEVEL1_Y + 3.1, -12], [-27.2, LEVEL1_Y + 3.1, 2], [-27.2, LEVEL1_Y + 3.1, 14],
        [27.2, LEVEL1_Y + 3.1, 0], [27.2, LEVEL1_Y + 3.1, 14],
        [-11.0, LEVEL1_Y + 2.4, -19.2], [11.0, LEVEL1_Y + 2.4, -19.2],
        [-27.2, LEVEL2_Y + 2.8, -8], [-27.2, LEVEL2_Y + 2.8, 10],
        [27.2, LEVEL2_Y + 2.8, 0], [27.2, LEVEL2_Y + 2.8, 12],
        [-10, LEVEL2_Y + 2.8, 19.2], [10, LEVEL2_Y + 2.8, 19.2],
      ];
      const sconceGeo = trackGeo(new THREE.OctahedronGeometry(0.36, 0));
      const sconceInst = new THREE.InstancedMesh(sconceGeo, matWarmGlow, sconceCoords.length);
      sconceCoords.forEach(([sx, sy, sz], idx) => {
        dummy.position.set(sx, sy, sz);
        dummy.rotation.set(0, idx * 0.4, 0);
        dummy.scale.set(0.85, 1.3, 0.85);
        dummy.updateMatrix();
        sconceInst.setMatrixAt(idx, dummy.matrix);
      });
      sconceInst.instanceMatrix.needsUpdate = true;
      sconceInst.computeBoundingSphere();
      interiorGroup.add(sconceInst);

      // 4. Instanced Cozy Ceramic Cocoa Mugs across the Lounge, Banquet Table, Library & Upper Tea Nook (14 mugs = 1 draw call!)
      const mugCoords: Array<[number, number, number]> = [
        // Hearth coffee table
        [-1.1, 0.96, -5.6], [0.8, 0.96, -5.1], [1.3, 0.96, -5.7],
        // Relocated East-West banquet dining table (x=10.8, z=11.8)
        [8.2, 1.44, 11.0], [9.8, 1.44, 12.6], [11.2, 1.44, 11.0], [12.0, 1.44, 12.6],
        [13.4, 1.44, 11.0], [14.1, 1.44, 12.5],
        // Reading nook side table
        [-16.1, 0.98, 1.3],
        // Reception desk
        [-11.2, 1.64, 12.6],
        // Level 1 Upper Tea Nook (SW balcony z=15.2)
        [-22.9, LEVEL1_Y + 0.84, 14.8], [-23.2, LEVEL1_Y + 0.84, 15.6],
        // Level 2 Sky Overlook trunk
        [-6.3, LEVEL2_Y + 1.8, 16.4],
      ];
      const mugGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.12, 0.26, 8));
      const mugInst = new THREE.InstancedMesh(mugGeo, matWarmPlaster, mugCoords.length);
      mugCoords.forEach(([mx, my, mz], idx) => {
        dummy.position.set(mx, my, mz);
        dummy.rotation.set(0, idx * 0.7, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        mugInst.setMatrixAt(idx, dummy.matrix);
      });
      mugInst.instanceMatrix.needsUpdate = true;
      mugInst.computeBoundingSphere();
      interiorGroup.add(mugInst);

      // 5. Hall Keepsake Display Shelf beside the Great Hearth (8 Keepsakes + Outlines!)
      if (!keepsakeShelf) {
        keepsakeShelf = buildHallKeepsakeShelf(sharedLodgeMats, trackGeo, trackMat);
        interiorGroup.add(keepsakeShelf.group);
      }

      // 6. All 8 Grand Hall Searchable Spots across Ground, Level 1 & Level 2!
      mountSearchSpotsForRoom(GRAND_LODGE_ID, interiorGroup);
      if (lastSyncedLodge) {
        syncLodgeSaveVisuals(lastSyncedLodge);
      }
    } else if (step === 5) {
      // STEP 5: Pre-compile interior materials once while hidden/unhidden briefly so entering has ZERO hitch!
      if (!isSoftwareGl) {
        const prevRoot = lodgeInteriorsRoot.visible;
        const prevVis = interiorGroup.visible;
        lodgeInteriorsRoot.visible = true;
        interiorGroup.visible = true;
        renderer.compile(scene, camera);
        interiorGroup.visible = prevVis;
        lodgeInteriorsRoot.visible = prevRoot;
      }
      interiorReady = true;
    }
  };

  const syncLodgeSaveVisuals = (lodgeState: LodgeSaveState) => {
    lastSyncedLodge = lodgeState;
    if (keepsakeShelf) {
      keepsakeShelf.sync(lodgeState.foundKeepsakes);
    }
    const cellar = wingRooms.get(GRAND_LODGE_CELLAR_ID);
    if (cellar && cellar.goldenCarrotGroup) {
      cellar.goldenCarrotGroup.visible = !lodgeState.cellarGoldenCarrotFound;
    }
    const nowMs = Date.now();
    for (const rig of searchRigById.values()) {
      rig.sparkle.visible = rig.animTimer <= 0 && isSearchSpotReady(rig.def.id, lodgeState, nowMs);
    }
  };

  const ensureWingRoomBuilt = (
    wingId: LodgeWingRoomId,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => {
    if (wingRooms.has(wingId)) return;
    const isExtraThemedRoom =
      wingId === GRAND_LODGE_BATHHOUSE_ID ||
      wingId === GRAND_LODGE_OBSERVATORY_ID ||
      wingId === GRAND_LODGE_COSTUME_ATTIC_ID ||
      wingId === GRAND_LODGE_TOY_WORKSHOP_ID;
    const built =
      isExtraThemedRoom && lodgeRoomsExtra
        ? lodgeRoomsExtra.buildExtraRoom(wingId, maxAniso, trackGeo, trackMat, trackTex)
        : buildWingRoom(wingId, sharedLodgeMats, trackGeo, trackMat);
    mountSearchSpotsForRoom(wingId, built.group);
    lodgeInteriorsRoot.add(built.group);
    wingRooms.set(wingId, built);
    if (lastSyncedLodge) {
      syncLodgeSaveVisuals(lastSyncedLodge);
    }
    if (!isSoftwareGl) {
      const prevRoot = lodgeInteriorsRoot.visible;
      const prevWing = built.group.visible;
      lodgeInteriorsRoot.visible = true;
      built.group.visible = true;
      renderer.compile(scene, camera);
      built.group.visible = prevWing;
      lodgeInteriorsRoot.visible = prevRoot;
    }
  };

  const ensureInteriorBuilt = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    roomId: string = GRAND_LODGE_ID,
  ) => {
    if (isLodgeWingRoomId(roomId)) {
      ensureWingRoomBuilt(roomId, renderer, scene, camera);
      return;
    }
    while (buildStep <= 5) {
      runInteriorBuildStep(buildStep, renderer, scene, camera);
      buildStep++;
    }
  };

  const getRoomCenter = (roomId: string): { x: number; z: number } => {
    if (isLodgeWingRoomId(roomId)) {
      const cfg = LODGE_WING_ROOM_MAP[roomId];
      return { x: cfg.centerX, z: cfg.centerZ };
    }
    return GRAND_LODGE_INTERIOR_CENTER;
  };

  let isFarLod = false;

  return {
    exteriorGroup,
    interiorGroup: lodgeInteriorsRoot,

    updateOutdoor: (camPos, playerPos, renderer, scene, camera) => {
      // Swap Near (<132m) vs Far (>142m) exterior LOD with 10m hysteresis (no popping!)
      const camDist = Math.hypot(camPos.x - GRAND_LODGE_POS.x, camPos.z - GRAND_LODGE_POS.z);
      if (!isFarLod && camDist > 142) {
        isFarLod = true;
        nearGroup.visible = false;
        farGroup.visible = true;
      } else if (isFarLod && camDist < 132) {
        isFarLod = false;
        nearGroup.visible = true;
        farGroup.visible = false;
      }

      // Lazy incremental interior build: when player first approaches within 92m,
      // build 1 small step per frame (6 frames total), pre-compile shaders, then keep cached & hidden!
      if (!interiorReady && buildStep <= 5) {
        const playerDist = Math.hypot(playerPos.x - GRAND_LODGE_POS.x, playerPos.z - GRAND_LODGE_POS.z);
        if (playerDist < 92) {
          runInteriorBuildStep(buildStep, renderer, scene, camera);
          buildStep++;
        }
      }
    },

    updateInterior: (time, dt, activeRoomId, lodgeState) => {
      if (activeRoomId === GRAND_LODGE_ID) {
        // Organic flickering & swaying layered hearth flames (never spinning cones!)
        for (let i = 0; i < animatedFlames.length; i++) {
          const fl = animatedFlames[i];
          const w1 = Math.sin(time * fl.speed + fl.phase);
          const w2 = Math.cos(time * (fl.speed * 1.37) + fl.phase * 1.7);
          const stretchY = fl.baseScaleY * (0.86 + w1 * 0.16 + w2 * 0.08);
          const pinchX = fl.baseScaleX * (0.94 - w1 * 0.08);
          fl.mesh.scale.set(pinchX, stretchY, pinchX);
          fl.mesh.rotation.z = Math.sin(time * (fl.speed * 0.65) + fl.phase) * fl.swayAmp;
          fl.mesh.rotation.x = Math.cos(time * (fl.speed * 0.55) + fl.phase * 1.2) * (fl.swayAmp * 0.7);
          fl.mesh.position.x = fl.baseX + Math.sin(time * (fl.speed * 0.5) + fl.phase) * 0.04;
        }
        if (hearthEmberBedMesh) {
          const pulse = 0.96 + Math.sin(time * 5.2) * 0.05;
          hearthEmberBedMesh.scale.set(1, pulse, 1);
        }
        if (hearthSparksInst) {
          for (let i = 0; i < 18; i++) {
            const u = (time * (0.42 + (i % 5) * 0.09) + i * 0.19) % 1;
            const ang = time * 2.2 + i * 1.7;
            const rad = 0.22 + (1 - u) * 0.65 + Math.sin(u * Math.PI * 2 + i) * 0.18;
            const sx = Math.cos(ang) * rad;
            const sy = 1.05 + u * 3.1;
            const sz = -17.15 + Math.sin(ang) * rad * 0.42;
            const sc = (1 - u) * (0.65 + (i % 3) * 0.25);
            _sparkDummy.position.set(sx, sy, sz);
            _sparkDummy.rotation.set(time * 3 + i, time * 2.4, 0);
            _sparkDummy.scale.setScalar(Math.max(0.01, sc));
            _sparkDummy.updateMatrix();
            hearthSparksInst.setMatrixAt(i, _sparkDummy.matrix);
          }
          hearthSparksInst.instanceMatrix.needsUpdate = true;
        }
        if (chandelierPivot) {
          chandelierPivot.rotation.y = Math.sin(time * 0.32) * 0.05;
        }
      } else if (isLodgeWingRoomId(activeRoomId)) {
        const wing = wingRooms.get(activeRoomId);
        if (wing) {
          // Kitchen bubbling stew pots
          for (let i = 0; i < wing.animatedBubbles.length; i++) {
            const b = wing.animatedBubbles[i];
            const phase = (time * 1.9 + i * 0.37) % 1;
            const baseY = (b.userData.baseY as number | undefined) ?? b.position.y;
            b.userData.baseY = baseY;
            b.position.y = baseY + phase * 0.34;
            const sc = Math.sin(phase * Math.PI) * 1.15;
            b.scale.setScalar(Math.max(0.05, sc));
          }
          // Cellar one-time Golden Carrot gentle levitation
          if (wing.goldenCarrotGroup && wing.goldenCarrotGroup.visible) {
            wing.goldenCarrotGroup.rotation.y = time * 1.65;
            wing.goldenCarrotGroup.position.y = 1.52 + Math.sin(time * 3.1) * 0.12;
          }
          // Custom themed wing room animations (e.g. Bubble Bathhouse ducks, bubbles, steam)
          wing.updateCustom?.(time, dt, lodgeState);
        }
      }

      // Active room searchable spots: ready sparkle pulse & <0.72s open + item-pop animations!
      const rigs = searchRigsByRoom.get(activeRoomId);
      if (rigs) {
        const nowMs = Date.now();
        for (let i = 0; i < rigs.length; i++) {
          const rig = rigs[i];
          if (rig.animTimer > 0) {
            rig.animTimer = Math.max(0, rig.animTimer - dt);
            const prog = 1 - rig.animTimer / rig.animDuration; // 0 -> 1
            // Smooth open-and-close envelope (snaps open quickly, settles smoothly by end)
            const openAmt = Math.sin(Math.min(1, prog) * Math.PI);
            rig.animPart.position.copy(rig.basePartPos);
            rig.animPart.rotation.copy(rig.basePartRot);
            if (rig.def.kind === 'trunk') {
              rig.animPart.rotation.x = rig.basePartRot.x - openAmt * 1.12;
            } else if (rig.def.kind === 'drawer') {
              rig.animPart.position.z = rig.basePartPos.z + openAmt * 0.48;
            } else if (rig.def.kind === 'cupboard') {
              rig.animPart.rotation.y = rig.basePartRot.y - openAmt * 1.25;
            } else if (rig.def.kind === 'barrel') {
              rig.animPart.position.y = rig.basePartPos.y + openAmt * 0.24;
              rig.animPart.rotation.z = rig.basePartRot.z + Math.sin(prog * Math.PI * 3) * 0.22;
            } else if (rig.def.kind === 'floorboard') {
              rig.animPart.rotation.x = rig.basePartRot.x - openAmt * 0.78;
            } else if (rig.def.kind === 'click_book') {
              rig.animPart.rotation.x = rig.basePartRot.x + openAmt * 0.56;
            }

            // Item pop arc upward & joyful spin!
            rig.popGroup.visible = true;
            const popArc = Math.sin(prog * Math.PI);
            rig.popGroup.position.y = 0.75 + popArc * 0.98;
            rig.popGroup.rotation.y = prog * Math.PI * 3.5;
            const popScale = prog < 0.18 ? prog / 0.18 : prog > 0.8 ? (1 - prog) / 0.2 : 1.08;
            rig.popGroup.scale.setScalar(Math.max(0.05, popScale));

            if (rig.animTimer <= 0) {
              rig.animPart.position.copy(rig.basePartPos);
              rig.animPart.rotation.copy(rig.basePartRot);
              rig.popGroup.visible = false;
            }
            rig.sparkle.visible = false;
          } else {
            const ready = isSearchSpotReady(rig.def.id, lodgeState, nowMs);
            rig.sparkle.visible = ready;
            if (ready) {
              rig.beaconGem.rotation.y = time * 2.2 + i;
              rig.beaconGem.position.y = rig.beaconBaseY + Math.sin(time * 3.4 + i * 1.5) * 0.14;
              const ringPulse = 0.92 + Math.sin(time * 3.8 + i * 1.7) * 0.12;
              rig.beaconRing.scale.setScalar(ringPulse);
            }
          }
        }
      }
    },

    ensureInteriorBuilt,

    setInteriorVisible: (visible, activeRoomId = null) => {
      const targetId = activeRoomId ?? GRAND_LODGE_ID;
      const showAny = visible && isGrandLodgeInteriorId(targetId);
      lodgeInteriorsRoot.visible = showAny;
      interiorGroup.visible = showAny && targetId === GRAND_LODGE_ID;
      for (const [wid, wing] of wingRooms.entries()) {
        wing.group.visible = showAny && targetId === wid;
      }
    },

    syncLodgeSaveVisuals,

    findNearbySearchSpot: (roomId, worldPos) => {
      if (!isGrandLodgeInteriorId(roomId)) return null;
      const center = getRoomCenter(roomId);
      const lx = worldPos.x - center.x;
      const lz = worldPos.z - center.z;
      let best: LodgeSearchSpotDef | null = null;
      let bestDist = 2.55;
      for (let i = 0; i < LODGE_SEARCH_SPOTS.length; i++) {
        const s = LODGE_SEARCH_SPOTS[i];
        if (s.roomId !== roomId) continue;
        // Strict height check so a spot NEVER triggers from another floor!
        if (Math.abs(worldPos.y - s.localY) > 1.85) continue;
        const d = Math.hypot(lx - s.localX, lz - s.localZ);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      return best;
    },

    triggerSearchSpotAnim: (spotId, popKind) => {
      const rig = searchRigById.get(spotId);
      if (!rig) return;
      rig.activePopKind = popKind;
      rig.animTimer = rig.animDuration;
      rig.sparkle.visible = false;
      rig.popGroup.visible = true;
      for (const k of ['carrot', 'berry', 'clover', 'keepsake'] as LodgeSearchPopKind[]) {
        rig.popMeshes[k].visible = k === popKind;
      }
    },

    isNearCellarGoldenCarrot: (roomId, worldPos) => {
      if (roomId !== GRAND_LODGE_CELLAR_ID) return false;
      const cfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_CELLAR_ID];
      const lx = worldPos.x - cfg.centerX;
      const lz = worldPos.z - cfg.centerZ;
      return (
        Math.abs(worldPos.y - CELLAR_GOLDEN_CARROT_LOCAL.y) <= 1.8 &&
        Math.hypot(lx - CELLAR_GOLDEN_CARROT_LOCAL.x, lz - CELLAR_GOLDEN_CARROT_LOCAL.z) <= 2.35
      );
    },

    isNearKeepsakeShelf: (roomId, worldPos) => {
      if (roomId !== GRAND_LODGE_ID) return false;
      const lx = worldPos.x - GRAND_LODGE_INTERIOR_CENTER.x;
      const lz = worldPos.z - GRAND_LODGE_INTERIOR_CENTER.z;
      return (
        worldPos.y <= 2.0 &&
        Math.hypot(lx - HALL_KEEPSAKE_SHELF_LOCAL.x, lz - (HALL_KEEPSAKE_SHELF_LOCAL.z + 0.9)) <= 2.95
      );
    },

    getExteriorWalkableHeight,
    resolveExteriorCollisions,
    getExteriorCameraOccluders: () => {
      const boxes: LodgeBoxCollider[] = [
        ...exteriorLocalBoxes,
        // Front stone terrace & splayed steps (camera-only so walking stays unchanged)
        { minX: -9.4, maxX: 9.4, minY: -2, maxY: 2.05, minZ: 14.8, maxZ: 24.1 },
        // Front portico gable roof & fascia overhead
        { minX: -8.6, maxX: 8.6, minY: 9.0, maxY: 16.0, minZ: 14.8, maxZ: 20.1 },
        // Twin hare-ear towers outer mass
        { minX: -26.4, maxX: -16.0, minY: -2, maxY: 40, minZ: -9.2, maxZ: 1.6 },
        { minX: 16.0, maxX: 26.4, minY: -2, maxY: 40, minZ: -9.2, maxZ: 1.6 },
      ];
      return boxes.map((b) => {
        const lx = (b.minX + b.maxX) * 0.5;
        const lz = (b.minZ + b.maxZ) * 0.5;
        return {
          cx: GRAND_LODGE_POS.x + lx * COS_R + lz * SIN_R,
          cz: GRAND_LODGE_POS.z - lx * SIN_R + lz * COS_R,
          cosR: COS_R,
          sinR: SIN_R,
          halfW: (b.maxX - b.minX) * 0.5,
          halfD: (b.maxZ - b.minZ) * 0.5,
          minY: baseGroundY + b.minY,
          maxY: baseGroundY + b.maxY,
        };
      });
    },
    setDoorOpen: (open01: number) => {
      const t = Math.max(0, Math.min(1, open01));
      const ang = t * 1.18;
      if (leftDoorPivotRef) leftDoorPivotRef.rotation.y = ang;
      if (rightDoorPivotRef) rightDoorPivotRef.rotation.y = -ang;
    },

    getInteriorFloorHeight: (worldX, worldZ, actorY, roomId = GRAND_LODGE_ID) => {
      if (isLodgeWingRoomId(roomId)) {
        const cfg = LODGE_WING_ROOM_MAP[roomId];
        return lodgeRoomsExtra?.getRoomFloorHeight(roomId, worldX - cfg.centerX, worldZ - cfg.centerZ) ?? 0;
      }
      return evaluateInteriorFloorLocal(
        worldX - GRAND_LODGE_INTERIOR_CENTER.x,
        worldZ - GRAND_LODGE_INTERIOR_CENTER.z,
        actorY,
      );
    },

    tryVaultBalconyRailing: (worldPos, playerYaw, moveDirX, moveDirZ) => {
      const hasMove = Math.hypot(moveDirX, moveDirZ) > 0.12;
      const faceX = Math.sin(playerYaw);
      const faceZ = Math.cos(playerYaw);
      let bestDist = 1.65;
      let bestVault: { vx: number; vz: number } | null = null;

      for (let i = 0; i < interiorBoxes.length; i++) {
        const box = interiorBoxes[i];
        const vr = box.vaultRail;
        if (!vr) continue;
        if (Math.abs(worldPos.y - vr.floorY) > 1.15) continue;

        const cx = THREE.MathUtils.clamp(worldPos.x, box.minX, box.maxX);
        const cz = THREE.MathUtils.clamp(worldPos.z, box.minZ, box.maxZ);
        const toRailX = cx - worldPos.x;
        const toRailZ = cz - worldPos.z;
        const dist = Math.hypot(toRailX, toRailZ);
        if (dist > bestDist) continue;

        // Player must be on the balcony side of the rail (rail lies in the inward direction toward Great Hall)
        const sideDot = toRailX * vr.inwardX + toRailZ * vr.inwardZ;
        if (sideDot < -0.18) continue;

        // If actively steering away from the railing, do a normal hop on the balcony instead of vaulting!
        if (hasMove) {
          const moveDot = moveDirX * vr.inwardX + moveDirZ * vr.inwardZ;
          if (moveDot < -0.15) continue;
        } else {
          // Standing still: require facing toward the railing/main room (or right up against it)
          const faceDot = faceX * vr.inwardX + faceZ * vr.inwardZ;
          if (faceDot < (dist <= 1.05 ? -0.15 : 0.15)) continue;
        }

        bestDist = dist;
        const launchSpeed = vr.floorY >= LEVEL2_Y - 0.5 ? 8.2 : 6.8;
        bestVault = {
          vx: vr.inwardX * launchSpeed,
          vz: vr.inwardZ * launchSpeed,
        };
      }
      return bestVault;
    },

    resolveInteriorCollisions: (pos, radius, roomId = GRAND_LODGE_ID, allowVaultPass = false) => {
      if (isLodgeWingRoomId(roomId)) {
        const cfg = LODGE_WING_ROOM_MAP[roomId];
        const wing = wingRooms.get(roomId);
        if (wing) {
          for (let i = 0; i < wing.colliders.length; i++) {
            resolveCircleVsBox3D(pos, radius, wing.colliders[i]);
          }
        }
        pos.x = THREE.MathUtils.clamp(
          pos.x,
          cfg.centerX - cfg.halfW + radius + 0.2,
          cfg.centerX + cfg.halfW - radius - 0.2,
        );
        pos.z = THREE.MathUtils.clamp(
          pos.z,
          cfg.centerZ - cfg.halfD + radius + 0.2,
          cfg.centerZ + cfg.halfD - radius - 0.2,
        );
        return;
      }

      for (let i = 0; i < interiorBoxes.length; i++) {
        const box = interiorBoxes[i];
        if (box.cameraOnly) continue;
        if (allowVaultPass && box.vaultRail) continue;
        resolveCircleVsBox3D(pos, radius, box);
      }

      // East Hare-Ear Tower Circular Radial Containment (inner mast + outer curved parapet + South archway + guide rail!)
      const lx = pos.x - GRAND_LODGE_INTERIOR_CENTER.x;
      const lz = pos.z - GRAND_LODGE_INTERIOR_CENTER.z;
      const dx = lx - TOWER_CX;
      const dz = lz - TOWER_CZ;
      const rad = Math.hypot(dx, dz);

      // 1. Central carved oak tower mast push-out (always solid!)
      const minRad = TOWER_INNER_R + radius + 0.08;
      if (rad < minRad) {
        if (rad > 1e-5) {
          const s = minRad / rad;
          pos.x = GRAND_LODGE_INTERIOR_CENTER.x + TOWER_CX + dx * s;
          pos.z = GRAND_LODGE_INTERIOR_CENTER.z + TOWER_CZ + dz * s;
        } else {
          pos.z = GRAND_LODGE_INTERIOR_CENTER.z + TOWER_CZ + minRad;
        }
      } else {
        // Check if player is aligned with the wide South Archway opening at Ground, Level 1, or Level 2
        const atLandingHeight =
          pos.y < 1.35 ||
          Math.abs(pos.y - LEVEL1_Y) < 1.25 ||
          Math.abs(pos.y - LEVEL2_Y) < 1.25;
        const inSouthArchway = atLandingHeight && dz > 2.2 && Math.abs(dx) < 2.1;

        const maxInnerRad = TOWER_OUTER_R - radius - 0.14;
        const outerWallRad = TOWER_OUTER_R + radius + 0.18;

        // 2. Inside tower: keep player safely inside curved outer timber parapet (cannot fall off spiral ramp!)
        if (!inSouthArchway && rad <= TOWER_OUTER_R + 0.25 && rad > maxInnerRad) {
          const s = maxInnerRad / rad;
          pos.x = GRAND_LODGE_INTERIOR_CENTER.x + TOWER_CX + dx * s;
          pos.z = GRAND_LODGE_INTERIOR_CENTER.z + TOWER_CZ + dz * s;
        } else if (!inSouthArchway && rad > TOWER_OUTER_R + 0.25 && rad < outerWallRad) {
          // 3. Outside tower: push away from curved outer tower shell so nobody clips in sideways!
          const s = outerWallRad / rad;
          pos.x = GRAND_LODGE_INTERIOR_CENTER.x + TOWER_CX + dx * s;
          pos.z = GRAND_LODGE_INTERIOR_CENTER.z + TOWER_CZ + dz * s;
        }
      }

      // 4. Ground-floor right-side guide rail inside South Archway (funnels player smoothly onto ascending left/clockwise Turn 0!)
      resolveCircleVsBox3D(pos, radius, {
        minX: GRAND_LODGE_INTERIOR_CENTER.x + TOWER_CX + 0.88,
        maxX: GRAND_LODGE_INTERIOR_CENTER.x + TOWER_CX + 1.24,
        minY: 0,
        maxY: 1.4,
        minZ: GRAND_LODGE_INTERIOR_CENTER.z - 12.6,
        maxZ: GRAND_LODGE_INTERIOR_CENTER.z - 8.7,
        blocksCamera: false,
      });

      // 5. South Tower Archway flanking stone jamb pillars
      for (const side of [-1, 1]) {
        resolveCircleVsBox3D(pos, radius, {
          minX: GRAND_LODGE_INTERIOR_CENTER.x + TOWER_CX + side * 2.45 - 0.48,
          maxX: GRAND_LODGE_INTERIOR_CENTER.x + TOWER_CX + side * 2.45 + 0.48,
          minY: 0,
          maxY: 16.5,
          minZ: GRAND_LODGE_INTERIOR_CENTER.z - 9.15,
          maxZ: GRAND_LODGE_INTERIOR_CENTER.z - 8.15,
          blocksCamera: false,
        });
      }
    },

    clampInteriorCamera: (target, desiredPos, roomId = GRAND_LODGE_ID) => {
      if (isLodgeWingRoomId(roomId)) {
        const cfg = LODGE_WING_ROOM_MAP[roomId];
        // Wing room perimeter walls are single-sided inward-facing so camera glides cleanly outside for an airy view!
        desiredPos.x = THREE.MathUtils.clamp(
          desiredPos.x,
          cfg.centerX - (cfg.halfW + 3.8),
          cfg.centerX + (cfg.halfW + 3.8),
        );
        desiredPos.z = THREE.MathUtils.clamp(
          desiredPos.z,
          cfg.centerZ - (cfg.halfD + 3.8),
          cfg.centerZ + (cfg.halfD + 3.8),
        );
        desiredPos.y = THREE.MathUtils.clamp(desiredPos.y, 1.15, cfg.height + 1.4);
        return;
      }

      // 1. Perimeter walls & cathedral roof are single-sided inward-facing (backface-culled from outside!),
      //    so allow the camera to glide cleanly outside them for an open, airy, non-claustrophobic view!
      desiredPos.x = THREE.MathUtils.clamp(
        desiredPos.x,
        GRAND_LODGE_INTERIOR_CENTER.x - (GRAND_LODGE_INTERIOR_HALF_W + 4.8),
        GRAND_LODGE_INTERIOR_CENTER.x + (GRAND_LODGE_INTERIOR_HALF_W + 4.8),
      );
      desiredPos.z = THREE.MathUtils.clamp(
        desiredPos.z,
        GRAND_LODGE_INTERIOR_CENTER.z - (GRAND_LODGE_INTERIOR_HALF_D + 4.8),
        GRAND_LODGE_INTERIOR_CENTER.z + (GRAND_LODGE_INTERIOR_HALF_D + 4.8),
      );
      desiredPos.y = THREE.MathUtils.clamp(desiredPos.y, 1.15, GRAND_LODGE_INTERIOR_HEIGHT + 2.0);

      // 2. For horizontal balcony slabs (cameraOnly), gently lift/dip camera Y instead of slamming zoom distance!
      for (let i = 0; i < interiorBoxes.length; i++) {
        const box = interiorBoxes[i];
        if (!box.blocksCamera || !box.cameraOnly) continue;
        const hitT = intersectSegmentAABB(
          target.x,
          target.y,
          target.z,
          desiredPos.x,
          desiredPos.y,
          desiredPos.z,
          box,
        );
        if (hitT !== null) {
          if (target.y < box.minY) {
            // Player is underneath the balcony: keep camera smoothly beneath slab so balcony doesn't slice screen
            desiredPos.y = Math.min(desiredPos.y, Math.max(1.25, box.minY - 0.35));
          } else {
            // Player is on or above the balcony: gently raise camera over the deck
            desiredPos.y = Math.max(desiredPos.y, box.maxY + 0.9);
          }
        }
      }

      // 3. Only pull forward for solid chimney piers, keeping a generous >= 4.2m distance (never face-zoomed!)
      let closestT = 1.0;
      for (let i = 0; i < interiorBoxes.length; i++) {
        const box = interiorBoxes[i];
        if (!box.blocksCamera || box.cameraOnly) continue;
        const hitT = intersectSegmentAABB(
          target.x,
          target.y,
          target.z,
          desiredPos.x,
          desiredPos.y,
          desiredPos.z,
          box,
        );
        if (hitT !== null && hitT < closestT) {
          closestT = hitT;
        }
      }
      if (closestT < 1.0) {
        const fullDist = Math.max(0.01, target.distanceTo(desiredPos));
        const minPullT = Math.min(1.0, Math.max(0.52, 4.2 / fullDist));
        const pullT = Math.max(minPullT, closestT - 0.08);
        desiredPos.x = THREE.MathUtils.lerp(target.x, desiredPos.x, pullT);
        desiredPos.y = THREE.MathUtils.lerp(target.y, desiredPos.y, pullT);
        desiredPos.z = THREE.MathUtils.lerp(target.z, desiredPos.z, pullT);
      }
    },

    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTexs.forEach((t) => t.dispose());
    },
  };
}
