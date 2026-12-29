import * as THREE from 'three';
import { createSign } from './signLettering';
import {
  BURROW_ROOMS,
  BurrowRoomDef,
} from './burrowMansion';
import {
  DECOR_CATALOG_BY_ID,
  FREE_DECOR_COLORS,
  resolveCatalogItem,
} from './decorCatalog';
import {
  BucketKind,
  DynamicRig,
  buildStandaloneDecorGroup,
  getDecorModelTemplate,
  getDecorSharedMaterials,
} from './decorModels';
import {
  BurrowRoomId,
  DecorMount,
  DecorSaveData,
  FishingSaveState,
  FreeDecorPlacement,
} from './types';
import { LODGE_KEEPSAKES } from './burrowDecor';
import { FISH_SPECIES } from './fishingData';

const TROPHY_FISH_POSITIONS = [
  { x: -6.8, z: -2.0, rotY: 0.95 },
  { x: 6.8, z: -2.0, rotY: -0.95 },
  { x: -4.2, z: -6.2, rotY: 0.45 },
  { x: 4.2, z: -6.2, rotY: -0.45 },
];
const TROPHY_KEEPSAKE_POSITIONS = [
  { x: -6.6, z: 1.6 },
  { x: 6.6, z: 1.6 },
  { x: -4.2, z: 5.2 },
  { x: 4.2, z: 5.2 },
];

function buildInlineTrophyDisplay(decor: DecorSaveData, fishing: FishingSaveState): THREE.Group {
  const g = new THREE.Group();
  const pedGeo = new THREE.CylinderGeometry(0.56, 0.72, 0.96, 12);
  const rimGeo = new THREE.TorusGeometry(0.54, 0.055, 6, 16);
  rimGeo.rotateX(Math.PI / 2);
  const pedMat = new THREE.MeshStandardMaterial({ color: 0xf4ead7, roughness: 0.72 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdba942, roughness: 0.35, metalness: 0.35 });
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x8f887d, wireframe: true, transparent: true, opacity: 0.35 });

  const caughtSorted = Object.entries(fishing.records ?? {})
    .map(([id, rec]) => ({ id, rec, sp: FISH_SPECIES.find((f) => f.id === id) }))
    .filter((e) => e.sp && e.rec.bestSizeCm > 0)
    .sort((a, b) => b.rec.bestSizeCm - a.rec.bestSizeCm)
    .slice(0, 4);

  TROPHY_FISH_POSITIONS.forEach((pos, idx) => {
    const stand = new THREE.Group();
    stand.position.set(pos.x, 0, pos.z);
    stand.rotation.y = pos.rotY;
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = 0.48;
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.y = 0.96;
    stand.add(ped, rim);

    const entry = caughtSorted[idx];
    const fishGeo = new THREE.SphereGeometry(0.38, 10, 8);
    fishGeo.scale(1.3, 0.65, 0.34);
    if (entry?.sp) {
      const fMat = new THREE.MeshStandardMaterial({ color: entry.sp.visual.primaryHex, roughness: 0.32, metalness: 0.2 });
      const fm = new THREE.Mesh(fishGeo, fMat);
      fm.position.y = 1.52;
      stand.add(fm);
    } else {
      const gm = new THREE.Mesh(fishGeo, ghostMat);
      gm.position.y = 1.52;
      stand.add(gm);
    }
    g.add(stand);
  });

  const ownedKs = new Set(decor.lodgeKeepsakes ?? []);
  LODGE_KEEPSAKES.forEach((ks, idx) => {
    const pos = TROPHY_KEEPSAKE_POSITIONS[idx];
    if (!pos) return;
    const stand = new THREE.Group();
    stand.position.set(pos.x, 0, pos.z);
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.scale.set(0.84, 0.88, 0.84);
    ped.position.y = 0.42;
    stand.add(ped);
    const orbGeo = new THREE.OctahedronGeometry(0.26, 0);
    const m = new THREE.Mesh(
      orbGeo,
      ownedKs.has(ks.id) ? new THREE.MeshStandardMaterial({ color: ks.colorHex, roughness: 0.28, metalness: 0.35 }) : ghostMat,
    );
    m.position.y = 1.24;
    stand.add(m);
    g.add(stand);
  });
  return g;
}

/** Cute wooden outdoor signpost placed beside Carpenter's Workshop to open the ONE Furniture Store. */
export function createFurnitureStoreSign(): THREE.Group {
  const g = new THREE.Group();
  g.name = 'furniture_store_sign';
  const postMat = new THREE.MeshStandardMaterial({ color: 0x7a4c2a, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x4c9a63, roughness: 0.72 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff5e0, roughness: 0.65 });

  // Painted sign canvas texture
  const tex = createSign({ name: 'Furniture', subtitle: 'Store · Open', aspect: 2.05 / 1.02, border: '#4c9a63' });
  const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });

  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.35, 10), postMat);
  postL.position.set(-0.92, 1.17, 0);
  postL.castShadow = true;
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.35, 10), postMat);
  postR.position.set(0.92, 1.17, 0);
  postR.castShadow = true;

  const board = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.02, 0.12), [creamMat, creamMat, creamMat, creamMat, faceMat, faceMat]);
  board.position.set(0, 1.72, 0);
  board.castShadow = true;

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 0.62), roofMat);
  roof.position.set(0, 2.34, 0);
  roof.castShadow = true;

  // Mini sofa figurine sitting on the roof peak for instant readability!
  const sofa = buildStandaloneDecorGroup('plush_sofa', 0);
  sofa.group.scale.setScalar(0.32);
  sofa.group.position.set(0, 2.43, 0);

  g.add(postL, postR, board, roof, sofa.group);
  return g;
}

// ============================================================================
// FREE-FORM DECOR RUNTIME SYSTEM (Active Room Only · InstancedMesh Batched)
// - Identical static (itemId, variant, colorIndex) items share InstancedMesh
// - Dynamic animated items (pancake squish, duck salute, volcano, rockets)
//   get lightweight interactive groups for silky procedural animations
// - Zero new lights added anywhere in the scene
// ============================================================================

export const DOOR_CLEARANCE_RADIUS = 2.1;
export const DECOR_MIN_SCALE = 0.45;
export const DECOR_MAX_SCALE = 2.4;
export const DECOR_SNAP_GRID = 0.5;
export const DECOR_SNAP_DEG = 15;

export function makeDecorUid(): string {
  return `d_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function hexStringToInt(hex: string): number {
  return parseInt(hex.replace('#', ''), 16) || 0xffffff;
}

export function snapValue(val: number, step: number): number {
  return Math.round(val / step) * step;
}

/** Computes a realistic, always-visible ceiling mount height inside the room's vaulted dome. */
export function getCeilingMountY(room: BurrowRoomDef, localX = 0, localZ = 0): number {
  const maxRx = Math.max(1.2, room.radiusX - 1.6);
  const maxRz = Math.max(1.2, room.radiusZ - 1.6);
  const radialFrac = Math.min(1, Math.hypot(localX / maxRx, localZ / maxRz));
  // Keep chandeliers and mobiles clearly visible in camera view (never above the dome roof!)
  const domeRoofAtPoint = room.height * (1 - 0.22 * radialFrac * radialFrac);
  return round2(Math.min(domeRoofAtPoint - 0.85, 5.45));
}

/** Clamps a placement safely inside the curved room oval while keeping doorway clear. */
export function clampPlacementToRoom(
  room: BurrowRoomDef,
  p: FreeDecorPlacement,
  allInRoom: FreeDecorPlacement[],
  snapEnabled: boolean,
): FreeDecorPlacement {
  const item = resolveCatalogItem(p.i);
  const scale = Math.max(DECOR_MIN_SCALE, Math.min(DECOR_MAX_SCALE, p.s || 1));
  const rad = (item?.radius ?? 0.6) * scale;
  const mount: DecorMount = p.m ?? item?.mount ?? 'f';

  let x = p.x;
  let y = p.y;
  let z = p.z;
  let r = ((p.r % 360) + 360) % 360;
  let parentUid = p.p;

  if (snapEnabled && mount !== 'w') {
    r = snapValue(r, DECOR_SNAP_DEG) % 360;
  }

  // If stacked on a parent item, snap Y right on top of parent's top surface
  if (parentUid) {
    const parent = allInRoom.find((o) => o.u === parentUid && o.u !== p.u);
    const parentItem = parent ? resolveCatalogItem(parent.i) : undefined;
    if (parent && parentItem?.canSupportStack) {
      const topY = (parentItem.stackTopY ?? parentItem.height) * (parent.s || 1);
      const maxOffset = Math.max(0.15, (parentItem.radius - 0.15) * (parent.s || 1));
      const dx = x - parent.x;
      const dz = z - parent.z;
      const dist = Math.hypot(dx, dz);
      if (dist > maxOffset) {
        const k = maxOffset / dist;
        x = parent.x + dx * k;
        z = parent.z + dz * k;
      }
      y = parent.y + topY;
      return { ...p, x: round2(x), y: round2(y), z: round2(z), r: Math.round(r), s: round2(scale), p: parent.u, m: 'o' };
    }
    parentUid = undefined;
  }

  if (mount === 'c') {
    const maxRx = Math.max(1.2, room.radiusX - 2.2);
    const maxRz = Math.max(1.2, room.radiusZ - 2.2);
    if (snapEnabled) {
      x = snapValue(x, DECOR_SNAP_GRID);
      z = snapValue(z, DECOR_SNAP_GRID);
    }
    const nx = x / maxRx;
    const nz = z / maxRz;
    const len = Math.hypot(nx, nz);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    y = getCeilingMountY(room, x, z);
    return { ...p, x: round2(x), y: round2(y), z: round2(z), r: Math.round(r), s: round2(scale), p: undefined, m: 'c' };
  }

  if (mount === 'w') {
    // If near center (initial placement), face the visible north wall rather than behind the camera!
    const angle = Math.hypot(x, z) < 0.25 ? Math.PI : Math.atan2(x, z);
    const wallRx = Math.max(2, room.radiusX - 0.68);
    const wallRz = Math.max(2, room.radiusZ - 0.68);
    x = Math.sin(angle) * wallRx;
    z = Math.cos(angle) * wallRz;
    const defaultWallY = y <= 0.1 ? 2.65 : y;
    y = Math.max(1.25, Math.min(Math.min(room.height - 2.4, 4.6), defaultWallY));
    r = ((Math.atan2(-x, -z) * 180) / Math.PI + 360) % 360;
    return { ...p, x: round2(x), y: round2(y), z: round2(z), r: Math.round(r), s: round2(scale), p: undefined, m: 'w' };
  }

  // Floor (or unstacked tabletop item resting on floor)
  if (snapEnabled) {
    x = snapValue(x, DECOR_SNAP_GRID);
    z = snapValue(z, DECOR_SNAP_GRID);
  }
  const maxRx = Math.max(1.4, room.radiusX - Math.min(rad, room.radiusX * 0.45) - 0.55);
  const maxRz = Math.max(1.4, room.radiusZ - Math.min(rad, room.radiusZ * 0.45) - 0.55);
  const nx = x / maxRx;
  const nz = z / maxRz;
  const len = Math.hypot(nx, nz);
  if (len > 1) {
    x /= len;
    z /= len;
  }

  // Keep a small clear space at the doorway so the player can always enter & exit!
  const doorDx = x - room.returnLocalX;
  const doorDz = z - room.returnLocalZ;
  const doorDist = Math.hypot(doorDx, doorDz);
  if (doorDist < DOOR_CLEARANCE_RADIUS + Math.min(rad * 0.55, 0.9)) {
    const pushR = DOOR_CLEARANCE_RADIUS + Math.min(rad * 0.55, 0.9);
    const ang = doorDist > 0.05 ? Math.atan2(doorDx, doorDz) : Math.PI;
    x = room.returnLocalX + Math.sin(ang) * pushR;
    z = room.returnLocalZ + Math.cos(ang) * pushR;
    // Re-clamp slightly inward toward room center
    const rx2 = x / maxRx;
    const rz2 = z / maxRz;
    const len2 = Math.hypot(rx2, rz2);
    if (len2 > 1) {
      x /= len2;
      z /= len2;
    }
  }

  return {
    ...p,
    x: round2(x),
    y: 0,
    z: round2(z),
    r: Math.round(r),
    s: round2(scale),
    p: undefined,
    m: item?.mount === 'o' ? 'o' : 'f',
  };
}

/** Moves a table/item and carries every stacked child item along with it! */
export function movePlacementWithChildren(
  list: FreeDecorPlacement[],
  uid: string,
  targetX: number,
  targetZ: number,
  room: BurrowRoomDef,
  snapEnabled: boolean,
  tryStackOnTables = true,
): FreeDecorPlacement[] {
  const idx = list.findIndex((p) => p.u === uid);
  if (idx < 0) return list;
  const cur = list[idx];
  const item = resolveCatalogItem(cur.i);

  let nextCandidate: FreeDecorPlacement = { ...cur, x: targetX, z: targetZ, p: undefined };

  // Check if dragged over a stackable parent (only for stackable clutter/non-tables)
  if (tryStackOnTables && item && !item.canSupportStack && item.mount !== 'c' && item.mount !== 'w') {
    let bestParent: FreeDecorPlacement | null = null;
    let bestDist = Infinity;
    for (const o of list) {
      if (o.u === uid) continue;
      const oItem = resolveCatalogItem(o.i);
      if (!oItem?.canSupportStack) continue;
      const catchR = oItem.radius * (o.s || 1) * 1.05;
      const d = Math.hypot(targetX - o.x, targetZ - o.z);
      if (d < catchR && d < bestDist) {
        bestDist = d;
        bestParent = o;
      }
    }
    if (bestParent) {
      nextCandidate.p = bestParent.u;
      nextCandidate.m = 'o';
    }
  }

  const clamped = clampPlacementToRoom(room, nextCandidate, list, snapEnabled);
  const dx = clamped.x - cur.x;
  const dz = clamped.z - cur.z;

  return list.map((p) => {
    if (p.u === uid) return clamped;
    if (p.p === uid) {
      return {
        ...p,
        x: round2(p.x + dx),
        z: round2(p.z + dz),
      };
    }
    return p;
  });
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Finds a safe open floor spot inside the room if the bunny ended up inside placed furniture. */
export function findOpenFloorPos(
  room: BurrowRoomDef,
  list: FreeDecorPlacement[],
  startX: number,
  startZ: number,
): { x: number; z: number } {
  const localX = startX - room.centerX;
  const localZ = startZ - room.centerZ;
  const isBlocked = (lx: number, lz: number) => {
    for (const p of list) {
      if (p.m === 'c' || p.m === 'w' || p.p) continue;
      const item = resolveCatalogItem(p.i);
      const r = (item?.radius ?? 0.6) * (p.s || 1) * 0.72 + 0.38;
      if (Math.hypot(lx - p.x, lz - p.z) < r) return true;
    }
    return false;
  };
  if (!isBlocked(localX, localZ)) return { x: startX, z: startZ };

  // Spiral out looking for open floor near spawn/center
  const candidates: Array<[number, number]> = [[room.spawnLocalX, room.spawnLocalZ], [0, 0]];
  for (let rad = 1.2; rad <= Math.min(room.radiusX, room.radiusZ) - 1.5; rad += 1.0) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      candidates.push([localX + Math.sin(a) * rad, localZ + Math.cos(a) * rad]);
    }
  }
  for (const [cx, cz] of candidates) {
    const nx = cx / (room.radiusX - 1.4);
    const nz = cz / (room.radiusZ - 1.4);
    if (Math.hypot(nx, nz) > 0.95) continue;
    if (!isBlocked(cx, cz)) return { x: room.centerX + cx, z: room.centerZ + cz };
  }
  return { x: room.centerX + room.spawnLocalX, z: room.centerZ + room.spawnLocalZ };
}

interface DynamicEntry {
  uid: string;
  itemId: string;
  group: THREE.Group;
  rig: DynamicRig | null;
  funTimer: number;
  funDuration: number;
  tintMats: THREE.MeshStandardMaterial[];
}

export interface DecorDrawStats {
  activeRoom: BurrowRoomId | null;
  itemCount: number;
  instancedBatches: number;
  instancedCount: number;
  dynamicCount: number;
  estimatedDrawCalls: number;
}

const _mat4 = new THREE.Matrix4();
const _pos = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scl = new THREE.Vector3();
const _ray = new THREE.Raycaster();
const _floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _hit = new THREE.Vector3();

export class FreeDecorSystem {
  public readonly root = new THREE.Group();
  private readonly staticGroup = new THREE.Group();
  private readonly dynamicGroup = new THREE.Group();
  private readonly previewGroup = new THREE.Group();
  private readonly trophyGroup = new THREE.Group();
  private readonly ringMesh: THREE.Mesh;

  private activeRoomId: BurrowRoomId | null = null;
  private activePlacements: FreeDecorPlacement[] = [];
  private instancedBatches: THREE.InstancedMesh[] = [];
  private batchMaterials: THREE.MeshStandardMaterial[] = [];
  private dynamicEntries: DynamicEntry[] = [];
  private funTimers = new Map<string, { timer: number; duration: number }>();

  private previewMesh: { group: THREE.Group; dynamic: DynamicRig | null; dispose: () => void } | null = null;
  private previewKey = '';
  private previewPlacement: FreeDecorPlacement | null = null;
  private selectedUid: string | null = null;
  private ringBaseRadius = 1;

  private elapsedTime = 0;

  constructor() {
    this.root.name = 'free_decor_system';
    this.root.add(this.staticGroup, this.dynamicGroup, this.previewGroup, this.trophyGroup);

    const ringGeo = new THREE.RingGeometry(0.86, 1.04, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x3ec477,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.ringMesh = new THREE.Mesh(ringGeo, ringMat);
    this.ringMesh.visible = false;
    this.ringMesh.position.y = 0.04;
    this.root.add(this.ringMesh);
  }

  public syncRoom(
    roomId: BurrowRoomId | null,
    decor: DecorSaveData,
    fishing: FishingSaveState,
    selectedUid: string | null,
    preview: FreeDecorPlacement | null,
  ): void {
    this.selectedUid = selectedUid;
    this.previewPlacement = preview;

    if (!roomId) {
      this.clearRoom();
      this.activeRoomId = null;
      return;
    }

    const room = BURROW_ROOMS[roomId];
    this.activeRoomId = roomId;
    this.root.position.set(room.centerX, 0, room.centerZ);

    const rawList = decor.freePlacements?.[roomId] ?? [];
    this.activePlacements = rawList;
    this.rebuildActiveMeshes(roomId, rawList, decor, fishing);
    this.rebuildPreview(preview);
    this.updateSelectionRing(rawList, preview);
  }

  public updateSelectionAndPreview(
    selectedUid: string | null,
    preview: FreeDecorPlacement | null,
  ): void {
    this.selectedUid = selectedUid;
    this.previewPlacement = preview;
    this.rebuildPreview(preview);
    this.updateSelectionRing(this.activePlacements, preview);
  }

  public triggerFun(uid: string, duration = 1.35): void {
    this.funTimers.set(uid, { timer: duration, duration });
    const entry = this.dynamicEntries.find((e) => e.uid === uid);
    if (entry) {
      entry.funTimer = duration;
      entry.funDuration = duration;
    }
  }

  public update(dt: number): void {
    this.elapsedTime += dt;
    for (const entry of this.dynamicEntries) {
      const f = this.funTimers.get(entry.uid);
      if (f && f.timer > 0) {
        f.timer = Math.max(0, f.timer - dt);
        entry.funTimer = f.timer;
        entry.funDuration = f.duration;
        if (f.timer === 0) this.funTimers.delete(entry.uid);
      } else {
        entry.funTimer = 0;
      }
      entry.rig?.update(this.elapsedTime, dt, entry.funTimer, entry.funDuration);
    }

    if (this.previewMesh?.dynamic) {
      this.previewMesh.dynamic.update(this.elapsedTime, dt, 0, 0);
    }

    if (this.ringMesh.visible) {
      const pulse = 1 + Math.sin(this.elapsedTime * 5.2) * 0.05;
      const r = this.ringBaseRadius * pulse;
      this.ringMesh.scale.set(r, 1, r);
    }
  }

  /** Projects a pointer NDC point onto the active room's floor or stacked table height. */
  public raycastFloorPoint(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
    planeY = 0,
  ): { localX: number; localZ: number } | null {
    if (!this.activeRoomId) return null;
    const room = BURROW_ROOMS[this.activeRoomId];
    _floorPlane.constant = -planeY;
    _ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    if (!_ray.ray.intersectPlane(_floorPlane, _hit)) return null;
    return {
      localX: _hit.x - room.centerX,
      localZ: _hit.z - room.centerZ,
    };
  }

  /** Simple fast sphere-distance ray pick against items in the current room. */
  public pickPlacementAtPointer(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
  ): FreeDecorPlacement | null {
    if (!this.activeRoomId) return null;
    const room = BURROW_ROOMS[this.activeRoomId];
    _ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);

    let best: FreeDecorPlacement | null = null;
    let bestT = Infinity;

    for (const p of this.activePlacements) {
      const item = resolveCatalogItem(p.i);
      const scale = p.s || 1;
      const rad = Math.max(0.55, (item?.radius ?? 0.7) * scale * 0.9);
      const h = (item?.height ?? 1.0) * scale;
      const cy = p.m === 'c' ? p.y - h * 0.5 : p.y + h * 0.48;
      const center = new THREE.Vector3(room.centerX + p.x, cy, room.centerZ + p.z);
      const sphere = new THREE.Sphere(center, Math.max(rad, h * 0.52));
      const hitPt = new THREE.Vector3();
      if (_ray.ray.intersectSphere(sphere, hitPt)) {
        const dist = camera.position.distanceTo(hitPt);
        // Slight preference for smaller stacked clutter on top of tables!
        const bias = p.p ? -0.35 : 0;
        if (dist + bias < bestT) {
          bestT = dist + bias;
          best = p;
        }
      }
    }
    return best;
  }

  public getStats(): DecorDrawStats {
    let instancedCount = 0;
    for (const b of this.instancedBatches) instancedCount += b.count;
    return {
      activeRoom: this.activeRoomId,
      itemCount: this.activePlacements.length,
      instancedBatches: this.instancedBatches.length,
      instancedCount,
      dynamicCount: this.dynamicEntries.length,
      estimatedDrawCalls: this.instancedBatches.length + this.dynamicEntries.length * 2,
    };
  }

  public dispose(): void {
    this.clearRoom();
    if (this.previewMesh) {
      this.previewMesh.dispose();
      this.previewMesh = null;
    }
    this.ringMesh.geometry.dispose();
    (this.ringMesh.material as THREE.Material).dispose();
  }

  private clearRoom(): void {
    for (const im of this.instancedBatches) {
      this.staticGroup.remove(im);
      im.dispose();
    }
    this.instancedBatches = [];
    for (const m of this.batchMaterials) m.dispose();
    this.batchMaterials = [];

    for (const d of this.dynamicEntries) {
      this.dynamicGroup.remove(d.group);
      d.rig?.dispose();
      for (const m of d.tintMats) m.dispose();
    }
    this.dynamicEntries = [];

    while (this.trophyGroup.children.length > 0) {
      this.trophyGroup.remove(this.trophyGroup.children[0]);
    }
    this.ringMesh.visible = false;
  }

  private rebuildActiveMeshes(
    roomId: BurrowRoomId,
    list: FreeDecorPlacement[],
    decor: DecorSaveData,
    fishing: FishingSaveState,
  ): void {
    this.clearRoom();
    const room = BURROW_ROOMS[roomId];
    const shared = getDecorSharedMaterials();

    // Group identical static items by (catalogId, variant, colorIndex) for InstancedMesh batching!
    const staticGroups = new Map<string, { itemId: string; variant: number; colorIdx: number; items: FreeDecorPlacement[] }>();
    const ceilingChainPositions: Array<{ x: number; y: number; z: number; topY: number }> = [];

    for (const rawP of list) {
      const cat = resolveCatalogItem(rawP.i);
      const itemId = cat ? cat.id : rawP.i;
      const effMount = rawP.m ?? cat?.mount ?? 'f';
      const effY =
        effMount === 'c'
          ? Math.min(rawP.y, getCeilingMountY(room, rawP.x, rawP.z))
          : rawP.y;
      const p: FreeDecorPlacement = effY !== rawP.y ? { ...rawP, y: effY, m: effMount } : rawP;
      if (effMount === 'c') {
        ceilingChainPositions.push({ x: p.x, y: p.y, z: p.z, topY: room.height + 0.2 });
      }
      const variant = p.v ?? 0;
      const colorIdx = p.c ?? 0;
      const tpl = getDecorModelTemplate(itemId, variant);

      if (tpl.hasDynamic) {
        // Dynamic animated item (pancake bed, soup bathtub, volcano, rocket throne Lv2)
        const colorHex = hexStringToInt(FREE_DECOR_COLORS[colorIdx]?.hex ?? '#ffffff');
        const built = buildStandaloneDecorGroup(itemId, variant, colorHex);
        built.group.position.set(p.x, p.y, p.z);
        built.group.rotation.y = (p.r * Math.PI) / 180;
        built.group.scale.setScalar(p.s || 1);
        this.dynamicGroup.add(built.group);

        const f = this.funTimers.get(p.u);
        this.dynamicEntries.push({
          uid: p.u,
          itemId,
          group: built.group,
          rig: built.dynamic,
          funTimer: f?.timer ?? 0,
          funDuration: f?.duration ?? 0,
          tintMats: [],
        });
      } else {
        const key = `${itemId}|${variant}|${colorIdx}`;
        let g = staticGroups.get(key);
        if (!g) {
          g = { itemId, variant, colorIdx, items: [] };
          staticGroups.set(key, g);
        }
        g.items.push(p);
      }
    }

    // Add slender brass suspension rods from every ceiling-mounted item up to the vaulted ceiling
    if (ceilingChainPositions.length > 0) {
      const rodGeo = new THREE.CylinderGeometry(0.024, 0.024, 1, 8);
      const rodMat = new THREE.MeshStandardMaterial({
        color: 0xdba942,
        roughness: 0.28,
        metalness: 0.65,
      });
      this.batchMaterials.push(rodMat);
      const rodIm = new THREE.InstancedMesh(rodGeo, rodMat, ceilingChainPositions.length);
      for (let i = 0; i < ceilingChainPositions.length; i++) {
        const c = ceilingChainPositions[i];
        const len = Math.max(0.4, c.topY - c.y);
        _pos.set(c.x, c.y + len * 0.5, c.z);
        _euler.set(0, 0, 0);
        _quat.setFromEuler(_euler);
        _scl.set(1, len, 1);
        _mat4.compose(_pos, _quat, _scl);
        rodIm.setMatrixAt(i, _mat4);
      }
      rodIm.instanceMatrix.needsUpdate = true;
      rodIm.computeBoundingSphere();
      this.staticGroup.add(rodIm);
      this.instancedBatches.push(rodIm);
    }

    // Build InstancedMesh per (itemId, variant, colorIdx) and bucket (matte/glossy/emissive)
    staticGroups.forEach((group) => {
      const tpl = getDecorModelTemplate(group.itemId, group.variant);
      const colorHex = hexStringToInt(FREE_DECOR_COLORS[group.colorIdx]?.hex ?? '#ffffff');
      const count = group.items.length;

      (['matte', 'glossy', 'emissive'] as BucketKind[]).forEach((bucket) => {
        const geo = tpl.staticGeos[bucket];
        if (!geo) return;

        let mat: THREE.MeshStandardMaterial = shared[bucket];
        if (bucket !== 'emissive' && colorHex !== 0xffffff) {
          mat = shared[bucket].clone();
          mat.color.setHex(colorHex);
          this.batchMaterials.push(mat);
        }

        const im = new THREE.InstancedMesh(geo, mat, count);
        im.castShadow = bucket !== 'emissive';
        im.receiveShadow = bucket !== 'emissive';
        for (let i = 0; i < count; i++) {
          const p = group.items[i];
          _pos.set(p.x, p.y, p.z);
          _euler.set(0, (p.r * Math.PI) / 180, 0);
          _quat.setFromEuler(_euler);
          const s = p.s || 1;
          _scl.set(s, s, s);
          _mat4.compose(_pos, _quat, _scl);
          im.setMatrixAt(i, _mat4);
        }
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        this.staticGroup.add(im);
        this.instancedBatches.push(im);
      });
    });

    // Preserve Trophy Room automatic fish/keepsake display!
    if (roomId === 'trophy_room') {
      const trophyDisplay = buildInlineTrophyDisplay(decor, fishing);
      this.trophyGroup.add(trophyDisplay);
    }
  }

  private rebuildPreview(preview: FreeDecorPlacement | null): void {
    if (!preview) {
      if (this.previewMesh) {
        this.previewGroup.remove(this.previewMesh.group);
        this.previewMesh.dispose();
        this.previewMesh = null;
        this.previewKey = '';
      }
      return;
    }

    const cat = resolveCatalogItem(preview.i);
    const itemId = cat ? cat.id : preview.i;
    const variant = preview.v ?? 0;
    const colorIdx = preview.c ?? 0;
    const isCeiling = (preview.m ?? cat?.mount) === 'c';
    const key = `${itemId}|${variant}|${colorIdx}|${isCeiling ? 'c' : 'f'}`;

    if (key !== this.previewKey || !this.previewMesh) {
      if (this.previewMesh) {
        this.previewGroup.remove(this.previewMesh.group);
        this.previewMesh.dispose();
      }
      const colorHex = hexStringToInt(FREE_DECOR_COLORS[colorIdx]?.hex ?? '#ffffff');
      const built = buildStandaloneDecorGroup(itemId, variant, colorHex);
      if (isCeiling) {
        const rodGeo = new THREE.CylinderGeometry(0.025, 0.025, 7.5, 8);
        const rodMat = new THREE.MeshStandardMaterial({ color: 0xdba942, roughness: 0.28, metalness: 0.65 });
        const rod = new THREE.Mesh(rodGeo, rodMat);
        rod.position.y = 3.75;
        built.group.add(rod);
        const origDispose = built.dispose;
        built.dispose = () => {
          origDispose();
          rodGeo.dispose();
          rodMat.dispose();
        };
      }
      this.previewMesh = built;
      this.previewGroup.add(this.previewMesh.group);
      this.previewKey = key;
    }

    const room = this.activeRoomId ? BURROW_ROOMS[this.activeRoomId] : null;
    const renderY =
      isCeiling && room ? Math.min(preview.y, getCeilingMountY(room, preview.x, preview.z)) : preview.y;
    this.previewMesh.group.position.set(preview.x, renderY, preview.z);
    this.previewMesh.group.rotation.y = (preview.r * Math.PI) / 180;
    this.previewMesh.group.scale.setScalar(preview.s || 1);
  }

  private updateSelectionRing(
    list: FreeDecorPlacement[],
    preview: FreeDecorPlacement | null,
  ): void {
    const target =
      preview ??
      (this.selectedUid ? list.find((p) => p.u === this.selectedUid) ?? null : null);
    if (!target) {
      this.ringMesh.visible = false;
      return;
    }
    const item = DECOR_CATALOG_BY_ID.get(target.i) ?? resolveCatalogItem(target.i);
    const rad = Math.max(0.55, (item?.radius ?? 0.9) * (target.s || 1) * 0.96);
    this.ringBaseRadius = rad;
    this.ringMesh.position.set(target.x, target.m === 'c' ? 0.05 : target.y + 0.04, target.z);
    this.ringMesh.scale.set(rad, 1, rad);
    (this.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(
      preview ? 0x3ec477 : 0xf4a635,
    );
    this.ringMesh.visible = true;
  }
}
