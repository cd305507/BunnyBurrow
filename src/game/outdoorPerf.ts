import * as THREE from 'three';

/** Objects closer than this are never hidden. */
const MIN_CULL_DISTANCE = 25;
/** Hide below this on-screen size (rendered pixels across)... */
const HIDE_BELOW_PX = 6;
/** ...and show again above this, so nothing flickers at the edge. */
const SHOW_ABOVE_PX = 8;
/** Every object is re-checked at least once in this many frames. */
const FRAMES_PER_SWEEP = 20;
/** A camera jump larger than this (doors, fast travel) re-checks everything at once. */
const CAMERA_JUMP = 8;
/** Unique geometry + material pairs loaded per frame while warming up. */
const WARM_BATCH_MAX = 120;
const WARM_BATCH_MIN = 15;

interface CullEntry {
  mesh: THREE.Mesh;
  sphere: THREE.Sphere;
  hidden: boolean;
  mask: number;
  /** Precomputed world-space sphere for frozen static meshes (avoids applyMatrix4 + getMaxScaleOnAxis per check). */
  staticCenter: THREE.Vector3 | null;
  staticRadius: number;
}

export interface OutdoorPerf {
  /** Call once per outdoor frame, right before rendering. */
  beforeRender: (camera: THREE.PerspectiveCamera, bufferHeight: number, frameSec: number) => void;
  /** Call right after that render. */
  afterRender: () => void;
  /** Call when the player goes indoors, so the next trip outside starts fresh. */
  leaveOutdoors: () => void;
  dispose: () => void;
}

/**
 * Keeps the outdoor world smooth while turning, without changing how it looks:
 * 1. Warm-up: loads geometry, textures and shaders behind the camera a few at a time,
 *    so the first look in a new direction does not hitch.
 * 2. Skips drawing far objects that would only be a few pixels wide.
 *
 * Hiding uses `layers`, never `visible`, so it cannot fight game logic that shows or hides things.
 */
export function createOutdoorPerf(
  cullRoots: THREE.Object3D[],
  warmRoots: THREE.Object3D[],
): OutdoorPerf {
  let entries: CullEntry[] = [];
  let collected = false;
  let cursor = 0;
  const lastCamPos = new THREE.Vector3(Number.POSITIVE_INFINITY, 0, 0);
  const center = new THREE.Vector3();

  let warmQueue: THREE.Mesh[] | null = null;
  let warmIndex = 0;
  let warmBatch = 60;
  let warmDone = false;
  const warming: THREE.Mesh[] = [];

  const restoreAll = () => {
    for (const e of entries) {
      if (e.hidden) e.mesh.layers.mask = e.mask;
      e.hidden = false;
    }
  };

  const canCull = (mesh: THREE.Mesh): boolean => {
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) return false;
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) return false;
    // Sky, water and other always-drawn meshes opt out of culling; leave them alone.
    if (!mesh.frustumCulled || mesh.layers.mask === 0) return false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    // Markers that draw on top of everything stay visible at any distance.
    return mats.every((m) => m.depthTest);
  };

  const collect = () => {
    restoreAll();
    entries = [];
    cursor = 0;
    for (const root of cullRoots) {
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !canCull(mesh)) return;
        const geo = mesh.geometry;
        if (!geo.boundingSphere) geo.computeBoundingSphere();
        const sphere = geo.boundingSphere;
        if (!sphere || !Number.isFinite(sphere.radius) || sphere.radius <= 0) return;
        let staticCenter: THREE.Vector3 | null = null;
        let staticRadius = sphere.radius;
        if (!mesh.matrixAutoUpdate) {
          staticCenter = sphere.center.clone().applyMatrix4(mesh.matrixWorld);
          staticRadius = sphere.radius * mesh.matrixWorld.getMaxScaleOnAxis();
        }
        entries.push({
          mesh,
          sphere,
          hidden: false,
          mask: mesh.layers.mask,
          staticCenter,
          staticRadius,
        });
      });
    }
    collected = true;
  };

  const buildWarmQueue = (): THREE.Mesh[] => {
    const queue: THREE.Mesh[] = [];
    const seen = new Map<THREE.BufferGeometry, Set<THREE.Material>>();
    for (const root of warmRoots) {
      root.traverseVisible((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.frustumCulled) return;
        let mats = seen.get(mesh.geometry);
        if (!mats) {
          mats = new Set();
          seen.set(mesh.geometry, mats);
        }
        let isNew = false;
        for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if (!mats.has(m)) {
            mats.add(m);
            isNew = true;
          }
        }
        if (isNew) queue.push(mesh);
      });
    }
    return queue;
  };

  const check = (e: CullEntry, camPos: THREE.Vector3, pxFactor: number) => {
    const { mesh, sphere } = e;
    let dist: number;
    let worldRadius: number;
    if (e.staticCenter) {
      dist = e.staticCenter.distanceTo(camPos);
      worldRadius = e.staticRadius;
    } else {
      center.copy(sphere.center).applyMatrix4(mesh.matrixWorld);
      dist = center.distanceTo(camPos);
      worldRadius = sphere.radius * mesh.matrixWorld.getMaxScaleOnAxis();
    }
    let hide = false;
    if (dist > MIN_CULL_DISTANCE) {
      const px = (2 * worldRadius * pxFactor) / dist;
      hide = px < (e.hidden ? SHOW_ABOVE_PX : HIDE_BELOW_PX);
    }
    if (hide === e.hidden) return;
    if (hide) {
      e.mask = mesh.layers.mask;
      mesh.layers.mask = 0;
    } else {
      mesh.layers.mask = e.mask;
    }
    e.hidden = hide;
  };

  const beforeRender: OutdoorPerf['beforeRender'] = (camera, bufferHeight, frameSec) => {
    if (!warmDone) {
      if (!warmQueue) warmQueue = buildWarmQueue();
      // Load less per frame on devices that are struggling, more on ones that are not.
      warmBatch =
        frameSec > 0.04
          ? Math.max(WARM_BATCH_MIN, warmBatch >> 1)
          : Math.min(WARM_BATCH_MAX, warmBatch + 10);
      const end = Math.min(warmQueue.length, warmIndex + warmBatch);
      for (; warmIndex < end; warmIndex++) {
        const mesh = warmQueue[warmIndex];
        // Drawn off-screen for one frame, which makes the GPU load it.
        if (mesh.frustumCulled) {
          mesh.frustumCulled = false;
          warming.push(mesh);
        }
      }
      return;
    }

    if (!collected) collect();
    if (entries.length === 0) return;
    const camPos = camera.position;
    const pxFactor = (camera.projectionMatrix.elements[5] * bufferHeight) / 2;
    const jumped = !(lastCamPos.distanceToSquared(camPos) < CAMERA_JUMP * CAMERA_JUMP);
    const count = jumped ? entries.length : Math.ceil(entries.length / FRAMES_PER_SWEEP);
    lastCamPos.copy(camPos);
    for (let i = 0; i < count; i++) {
      if (cursor >= entries.length) cursor = 0;
      check(entries[cursor++], camPos, pxFactor);
    }
  };

  const afterRender = () => {
    if (warmDone) return;
    for (const mesh of warming) mesh.frustumCulled = true;
    warming.length = 0;
    if (warmQueue && warmIndex >= warmQueue.length) {
      warmDone = true;
      warmQueue = null;
    }
  };

  const leaveOutdoors = () => {
    collected = false;
    lastCamPos.set(Number.POSITIVE_INFINITY, 0, 0);
  };

  return {
    beforeRender,
    afterRender,
    leaveOutdoors,
    dispose: () => {
      afterRender();
      restoreAll();
      entries = [];
      warmQueue = null;
    },
  };
}

/**
 * Three.js recalculates the position of every object each frame, even in rooms that are hidden.
 * This makes a group skip that work while it is not visible. Rendering refreshes it on the first
 * frame it is shown again, before it is drawn.
 */
export function skipUpdatesWhileHidden(objects: THREE.Object3D[]): void {
  for (const obj of objects) {
    obj.updateMatrixWorld = function (this: THREE.Object3D, force?: boolean) {
      if (!this.visible) return;
      THREE.Object3D.prototype.updateMatrixWorld.call(this, force);
    };
  }
}

const staticUpdateNoop = function (this: THREE.Object3D, force?: boolean) {
  if (force) {
    THREE.Object3D.prototype.updateMatrixWorld.call(this, true);
  }
};

/**
 * Bakes world matrices once and disables per-frame matrix updates & recursive scene-graph
 * traversal on purely static subtrees, while keeping any listed dynamic objects (plus their
 * ancestors and descendants) completely live. Identical visuals, much lower CPU cost.
 */
export function freezeStaticTree(
  root: THREE.Object3D,
  dynamicObjects?: Iterable<THREE.Object3D | null | undefined>,
): void {
  root.updateMatrixWorld(true);

  const keepDynamic = new Set<THREE.Object3D>();
  const hasDynamicDescendant = new Set<THREE.Object3D>();

  const markDynamic = (obj: THREE.Object3D) => {
    obj.traverse((desc) => {
      keepDynamic.add(desc);
    });
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      hasDynamicDescendant.add(cur);
      if (cur === root) break;
      cur = cur.parent;
    }
  };

  if (dynamicObjects) {
    for (const obj of dynamicObjects) {
      if (obj) markDynamic(obj);
    }
  }

  root.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh || obj.userData?.dynamic) {
      markDynamic(obj);
    }
  });

  const freezeNode = (obj: THREE.Object3D) => {
    if (keepDynamic.has(obj)) return;
    obj.matrixAutoUpdate = false;
    if (!hasDynamicDescendant.has(obj)) {
      // Entire subtree is 100% static: freeze every child and skip recursive traversal!
      obj.traverse((desc) => {
        desc.matrixAutoUpdate = false;
      });
      obj.updateMatrixWorld = staticUpdateNoop;
      return;
    }
    for (let i = 0; i < obj.children.length; i++) {
      freezeNode(obj.children[i]);
    }
  };

  freezeNode(root);
}
