import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BunnyRig, createBunnyRig, createCurvedBunnyEarGeometries } from '../bunnyModel';
import { BunnyAppearance } from '../types';
import { createBrigadeBossManager } from './bossModels';
import {
  PooledHeroGnome,
  createGnomeSharedAssets,
  createPooledHeroGnome,
  updatePooledHeroGnome,
} from './gnomeModel';
import {
  createBrigadeTextureBundle,
  drawCarvedGateSignCanvas,
} from './materialsAndTextures';
import {
  BossDefeatAnim,
  BossHazard,
  BossWarningZone,
  BridgePickup,
  BrigadeBunnyMember,
  BrigadeBurstEvent,
  CarrotShot,
  EnemyEntity,
  GateOption,
  GatePair,
  MAX_VISUAL_SQUAD,
  PLAYER_Z,
  STAGE_CHAPTERS,
  getGateSwayOffset,
  isBossKind,
} from './types';

export const BRIDGE_HALF_WIDTH = 6.2;
export const BRIDGE_LENGTH_Z = 72;
const BRIDGE_DECK_LEN = 132;
const SCENERY_SPAN_Z = 112;

export function simToWorldX(u: number): number {
  return u * BRIDGE_HALF_WIDTH;
}

export function simToWorldZ(simZ: number): number {
  return ((simZ - PLAYER_Z) / PLAYER_Z) * BRIDGE_LENGTH_Z;
}

/** Normalizes BufferGeometries before merging so mergeGeometries never fails on mismatched attributes. */
function mergeNormalized(parts: THREE.BufferGeometry[], keepUv = false): THREE.BufferGeometry {
  const cleaned = parts.map((raw) => {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!g.getAttribute('normal')) {
      g.computeVertexNormals();
    }
    for (const key of Object.keys(g.attributes)) {
      if (key !== 'position' && key !== 'normal' && !(keepUv && key === 'uv')) {
        g.deleteAttribute(key);
      }
    }
    raw.dispose();
    return g;
  });
  const merged = mergeGeometries(cleaned, false);
  cleaned.forEach((g) => g.dispose());
  if (!merged) {
    return new THREE.BoxGeometry(0.5, 0.5, 0.5);
  }
  return merged;
}

/** Builds a sagging catenary rope pair (upper + lower rope) spanning one post-to-post bay along Z. */
function buildSaggingRopeBayGeometry(bayLength: number): THREE.BufferGeometry {
  const makeStrand = (yHigh: number, sag: number, radius: number) => {
    const pts: THREE.Vector3[] = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = (t - 0.5) * bayLength;
      const y = yHigh - Math.sin(t * Math.PI) * sag;
      pts.push(new THREE.Vector3(0, y, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 12, radius, 7, false);
  };
  return mergeNormalized(
    [
      makeStrand(1.16, 0.2, 0.068),
      makeStrand(0.62, 0.14, 0.056),
    ],
    true,
  );
}

/** Builds a sculpted arched timber gate frame with carved stone plinths. */
function buildCarvedGateArchGeometry(): THREE.BufferGeometry {
  const postProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.23, 0.34),
    new THREE.Vector2(0.18, 0.44),
    new THREE.Vector2(0.16, 2.25),
    new THREE.Vector2(0.21, 2.42),
    new THREE.Vector2(0.16, 2.52),
  ];
  const leftPost = new THREE.LatheGeometry(postProfile, 12).translate(-2.38, 0, 0);
  const rightPost = new THREE.LatheGeometry(postProfile, 12).translate(2.38, 0, 0);

  // Curved storybook arch spanning from (-2.38, 2.42) up to (0, 3.55) and down to (2.38, 2.42)
  const archPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const ang = Math.PI * (1 - t);
    const x = Math.cos(ang) * 2.38;
    const y = 2.42 + Math.sin(ang) * 1.12;
    archPts.push(new THREE.Vector3(x, y, 0));
  }
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  const archBeam = new THREE.TubeGeometry(archCurve, 20, 0.185, 10, false);

  // Carved wooden keystone medallion at top center of arch
  const keystone = new THREE.CylinderGeometry(0.35, 0.3, 0.4, 10)
    .rotateX(Math.PI / 2)
    .translate(0, 3.56, 0);

  return mergeNormalized([leftPost, rightPost, archBeam, keystone]);
}

/** Builds sculpted 3D clover vines & four-leaf clovers wrapping a positive gate arch. */
function buildCloverVineWrapGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Winding vine spirals around both posts
  for (const side of [-1, 1] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const ang = t * Math.PI * 3.4;
      const x = side * 2.38 + Math.cos(ang) * 0.21;
      const z = Math.sin(ang) * 0.21;
      const y = 0.42 + t * 2.15;
      pts.push(new THREE.Vector3(x, y, z));
    }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.045, 6, false));

    // Plump clover leaf clusters tucked along the vines
    for (let k = 0; k < 5; k++) {
      const y = 0.68 + k * 0.44;
      const ang = k * 1.45;
      const cx = side * 2.38 + Math.cos(ang) * 0.24;
      const cz = Math.sin(ang) * 0.24 + 0.04;
      for (let leaf = 0; leaf < 4; leaf++) {
        const la = (leaf / 4) * Math.PI * 2 + 0.4;
        parts.push(
          new THREE.SphereGeometry(0.11, 7, 6)
            .scale(1.1, 0.9, 0.55)
            .translate(cx + Math.cos(la) * 0.09, y + Math.sin(la) * 0.09, cz),
        );
      }
    }
  }

  // Clover clusters crowning the arch top
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const ang = Math.PI * (1 - t);
    const cx = Math.cos(ang) * 2.42;
    const cy = 2.48 + Math.sin(ang) * 1.18;
    const cz = i % 2 === 0 ? 0.14 : -0.06;
    for (let leaf = 0; leaf < 4; leaf++) {
      const la = (leaf / 4) * Math.PI * 2 + 0.4;
      parts.push(
        new THREE.SphereGeometry(0.12, 7, 6)
          .scale(1.1, 0.9, 0.55)
          .translate(cx + Math.cos(la) * 0.1, cy + Math.sin(la) * 0.1, cz),
      );
    }
  }

  return mergeNormalized(parts);
}

/** Builds twisted bramble vines & jagged thorns wrapping a hazard gate arch. */
function buildThornVineWrapGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1] as const) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const ang = t * Math.PI * 3.0;
      pts.push(
        new THREE.Vector3(
          side * 2.38 + Math.cos(ang) * 0.22,
          0.42 + t * 2.1,
          Math.sin(ang) * 0.22,
        ),
      );
    }
    parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.055, 6, false));

    // Sharp curved briar thorns poking outward
    for (let k = 0; k < 6; k++) {
      const y = 0.65 + k * 0.36;
      const outDir = side * (k % 2 === 0 ? 1 : -0.7);
      parts.push(
        new THREE.ConeGeometry(0.085, 0.38, 6)
          .rotateZ(-outDir * 1.1)
          .translate(side * 2.38 + outDir * 0.24, y, 0.1),
      );
    }
  }

  // Crown of thorns along the arch top
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    const ang = Math.PI * (1 - t);
    const cx = Math.cos(ang) * 2.46;
    const cy = 2.48 + Math.sin(ang) * 1.22;
    parts.push(
      new THREE.ConeGeometry(0.095, 0.44, 6)
        .rotateZ(ang - Math.PI * 0.5)
        .translate(cx, cy, 0.08),
    );
  }

  return mergeNormalized(parts);
}

type MinorOtherKind = 'mole' | 'brute' | 'barrel';

interface PooledGatePortal {
  root: THREE.Group;
  frameMesh: THREE.Mesh;
  cloverWrapMesh: THREE.Mesh;
  thornWrapMesh: THREE.Mesh;
  signMesh: THREE.Mesh;
  posFrameMat: THREE.MeshStandardMaterial;
  negFrameMat: THREE.MeshStandardMaterial;
  cloverMat: THREE.MeshStandardMaterial;
  thornMat: THREE.MeshStandardMaterial;
  signMat: THREE.MeshBasicMaterial;
  signCanvas: HTMLCanvasElement;
  signCtx: CanvasRenderingContext2D;
  signTex: THREE.CanvasTexture;
  boundKey: string;
}

interface PooledOtherEnemyVisual {
  kind: MinorOtherKind;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  flashTargets: Array<{ mat: THREE.MeshStandardMaterial; baseHex: number }>;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
}

interface ActiveSpark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: THREE.Color;
  size: number;
  age: number;
  maxAge: number;
}

interface ActiveRing {
  active: boolean;
  x: number;
  y: number;
  z: number;
  color: THREE.Color;
  age: number;
  maxAge: number;
}

export interface BrigadeSceneAssets {
  scene: THREE.Scene;
  leaderRig: BunnyRig;
  syncFromSimulation: (params: {
    dt: number;
    timeSec: number;
    scroll: number;
    stage: number;
    phase: 'ready' | 'playing' | 'paused' | 'ended';
    herdU: number;
    herdVelU: number;
    shieldCharges: number;
    feverActive: boolean;
    members: BrigadeBunnyMember[];
    gates: GatePair[];
    pickups: BridgePickup[];
    enemies: EnemyEntity[];
    bossDefeatAnim: BossDefeatAnim | null;
    bossWarningZone: BossWarningZone;
    bossHazards: BossHazard[];
    shots: CarrotShot[];
    pendingBursts: BrigadeBurstEvent[];
  }) => void;
  dispose: () => void;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _targetFog = new THREE.Color();
const _targetBank = new THREE.Color();
const _targetHill = new THREE.Color();
const _targetSun = new THREE.Color();
const _targetFoliage = new THREE.Color();
const _targetCrown = new THREE.Color();
const _targetSkyZenith = new THREE.Color();
const _targetSkyMid = new THREE.Color();
const _targetWaterDeep = new THREE.Color();
const _targetWaterShallow = new THREE.Color();

export function buildBrigadeScene(
  playerAppearance: BunnyAppearance,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  isPhone: boolean,
): BrigadeSceneAssets {
  const scene = new THREE.Scene();
  const ch0 = STAGE_CHAPTERS[0];
  scene.background = new THREE.Color(ch0.skyMid);
  scene.fog = new THREE.FogExp2(ch0.fogHex, 0.0046);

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

  // --- Calibrated Animated-Film Lighting Rig (rich contrast, grounded shadows, zero wash-out!) ---
  const hemiLight = new THREE.HemisphereLight(0xcdeaff, 0x2f5e24, 0.72);
  hemiLight.position.set(0, 52, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffebd0, 1.58);
  sunLight.position.set(18, 30, 14);
  sunLight.castShadow = !isSoftwareGl;
  const shadowSize = isPhone ? 512 : 1024;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 78;
  sunLight.shadow.camera.left = -15;
  sunLight.shadow.camera.right = 15;
  sunLight.shadow.camera.top = 20;
  sunLight.shadow.camera.bottom = -16;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  sunLight.target.position.set(0, 0, -14);
  scene.add(sunLight);
  scene.add(sunLight.target);

  const rimLight = new THREE.DirectionalLight(0x88c9ff, 0.42);
  rimLight.position.set(-16, 16, -24);
  scene.add(rimLight);

  // --- Procedural PBR Textures & Shaders ---
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const texBundle = createBrigadeTextureBundle(aniso);

  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: texBundle.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    }),
  );

  // --- 1. Painterly Storybook Sky Dome ---
  const skyDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(148, 28, 18)),
    texBundle.skyDomeMat,
  );
  scene.add(skyDome);

  // --- 2. Clover Brook Worn Plank Bridge, Carved Curbs, Turned Posts, Rope Rails, Hanging Lanterns & Flower Boxes ---
  const deckMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texBundle.plankAlbedoTex,
      bumpMap: texBundle.plankBumpTex,
      bumpScale: 0.045,
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.0,
    }),
  );
  const deckMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(BRIDGE_HALF_WIDTH * 2, 0.58, BRIDGE_DECK_LEN)),
    deckMat,
  );
  deckMesh.position.set(0, -0.29, -BRIDGE_DECK_LEN * 0.5 + 24);
  deckMesh.receiveShadow = true;
  scene.add(deckMesh);

  // Rich dark-walnut carved timber curb beams lining the left & right edges of the deck
  const timberCurbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b3f1e,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const curbGeo = trackGeo(
    mergeNormalized([
      new THREE.BoxGeometry(0.46, 0.34, BRIDGE_DECK_LEN).translate(0, 0.16, 0),
      new THREE.CylinderGeometry(0.14, 0.14, BRIDGE_DECK_LEN, 8)
        .rotateX(Math.PI / 2)
        .translate(0, 0.34, 0),
    ]),
  );
  for (const side of [-1, 1] as const) {
    const curb = new THREE.Mesh(curbGeo, timberCurbMat);
    curb.position.set(side * (BRIDGE_HALF_WIDTH + 0.18), 0, -BRIDGE_DECK_LEN * 0.5 + 24);
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // Turned wooden railing posts (LatheGeometry with rounded finial knobs!)
  const bayCount = 12;
  const baySpacing = SCENERY_SPAN_Z / bayCount;
  const postProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.24, 0),
    new THREE.Vector2(0.22, 0.25),
    new THREE.Vector2(0.16, 0.34),
    new THREE.Vector2(0.15, 1.24),
    new THREE.Vector2(0.21, 1.34),
    new THREE.Vector2(0.15, 1.44),
    new THREE.Vector2(0.2, 1.56),
    new THREE.Vector2(0.14, 1.66),
    new THREE.Vector2(0.01, 1.7),
  ];
  const postGeo = trackGeo(new THREE.LatheGeometry(postProfile, 12));
  const postWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7a4b26,
      roughness: 0.74,
      metalness: 0.04,
    }),
  );
  const postMesh = new THREE.InstancedMesh(postGeo, postWoodMat, bayCount * 2);
  postMesh.frustumCulled = false;
  postMesh.castShadow = !isSoftwareGl;
  scene.add(postMesh);

  // Carved stone bridge piers descending into Clover Brook for grounded architectural depth
  const pierGeo = trackGeo(
    mergeNormalized([
      new THREE.BoxGeometry(0.95, 2.2, 1.35).translate(0, -1.25, 0),
      new THREE.BoxGeometry(1.18, 0.34, 1.62).translate(0, -0.32, 0),
    ]),
  );
  const pierMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b7075,
      roughness: 0.88,
      metalness: 0.05,
    }),
  );
  const pierMesh = new THREE.InstancedMesh(pierGeo, pierMat, bayCount * 2);
  pierMesh.frustumCulled = false;
  scene.add(pierMesh);

  // Sagging braided rope rails connecting every pair of posts (1 InstancedMesh!)
  const ropeBayGeo = trackGeo(buildSaggingRopeBayGeometry(baySpacing));
  const ropeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texBundle.ropeTex,
      color: 0xd9b37c,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const ropeMesh = new THREE.InstancedMesh(ropeBayGeo, ropeMat, bayCount * 2);
  ropeMesh.frustumCulled = false;
  scene.add(ropeMesh);

  // Festive cloth pennant bunting hanging along the rope rails!
  const pennantGeo = trackGeo(
    mergeNormalized([
      new THREE.ConeGeometry(0.24, 0.54, 4).rotateX(Math.PI).translate(0, 0.78, -1.6),
      new THREE.ConeGeometry(0.24, 0.54, 4).rotateX(Math.PI).translate(0, 0.68, 0),
      new THREE.ConeGeometry(0.24, 0.54, 4).rotateX(Math.PI).translate(0, 0.78, 1.6),
    ]),
  );
  const pennantMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.68,
      metalness: 0.0,
    }),
  );
  const pennantMesh = new THREE.InstancedMesh(pennantGeo, pennantMat, bayCount * 2);
  pennantMesh.frustumCulled = false;
  const pennantPalette = [0xe84855, 0xf7b82b, 0x2ec47b, 0x38a3f1];
  for (let i = 0; i < bayCount * 2; i++) {
    pennantMesh.setColorAt(i, _color.setHex(pennantPalette[i % pennantPalette.length]));
  }
  if (pennantMesh.instanceColor) pennantMesh.instanceColor.needsUpdate = true;
  scene.add(pennantMesh);

  // Warm hanging brass & wrought-iron lanterns on alternating posts (3 InstancedMeshes!)
  const lanternPairs = 6; // every 2nd post on both sides = 12 lanterns
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.56, 0),
    new THREE.Vector3(0, 2.28, 0),
    new THREE.Vector3(-0.24, 2.52, 0),
    new THREE.Vector3(-0.46, 2.38, 0),
  ]);
  const lanternFrameGeo = trackGeo(
    mergeNormalized([
      new THREE.TubeGeometry(hookCurve, 12, 0.045, 7, false),
      new THREE.ConeGeometry(0.24, 0.22, 8).translate(-0.46, 2.24, 0), // brass lantern roof
      new THREE.CylinderGeometry(0.18, 0.14, 0.1, 8).translate(-0.46, 1.76, 0), // brass lantern base
      new THREE.SphereGeometry(0.06, 7, 6).translate(-0.46, 2.38, 0), // finial ring
    ]),
  );
  const lanternBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c4738,
      emissive: 0x2a1d12,
      emissiveIntensity: 0.14,
      roughness: 0.42,
      metalness: 0.45,
    }),
  );
  const lanternFrameMesh = new THREE.InstancedMesh(
    lanternFrameGeo,
    lanternBrassMat,
    lanternPairs * 2,
  );
  lanternFrameMesh.frustumCulled = false;
  scene.add(lanternFrameMesh);

  const lanternGlassGeo = trackGeo(
    new THREE.CylinderGeometry(0.16, 0.13, 0.36, 8).translate(-0.46, 1.98, 0),
  );
  const lanternGlassMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xffe494 }),
  );
  const lanternGlassMesh = new THREE.InstancedMesh(
    lanternGlassGeo,
    lanternGlassMat,
    lanternPairs * 2,
  );
  lanternGlassMesh.frustumCulled = false;
  scene.add(lanternGlassMesh);

  // Soft glowing halo aura around each lantern
  const lanternGlowGeo = trackGeo(new THREE.SphereGeometry(0.32, 8, 6).translate(-0.46, 1.98, 0));
  const lanternGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd978,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    }),
  );
  const lanternGlowMesh = new THREE.InstancedMesh(
    lanternGlowGeo,
    lanternGlowMat,
    lanternPairs * 2,
  );
  lanternGlowMesh.frustumCulled = false;
  scene.add(lanternGlowMesh);

  // Bridge-edge lush flower tufts & daisies tucked along the curbs (2 InstancedMeshes!)
  const bridgeFlowerCount = 24;
  const bridgeLeafGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.24, 8, 6).scale(1.1, 0.72, 1.4).translate(0, 0.32, 0),
      new THREE.SphereGeometry(0.19, 8, 6).scale(1.0, 0.75, 1.1).translate(0.1, 0.38, 0.28),
      new THREE.SphereGeometry(0.18, 8, 6).scale(1.0, 0.75, 1.1).translate(-0.08, 0.36, -0.26),
    ]),
  );
  const bridgeLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x389435,
      roughness: 0.84,
      metalness: 0.0,
    }),
  );
  const bridgeLeafMesh = new THREE.InstancedMesh(bridgeLeafGeo, bridgeLeafMat, bridgeFlowerCount);
  bridgeLeafMesh.frustumCulled = false;
  scene.add(bridgeLeafMesh);

  const bridgeBloomGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.1, 7, 6).scale(1.2, 0.65, 1.2).translate(0.06, 0.56, 0.08),
      new THREE.SphereGeometry(0.085, 7, 6).scale(1.2, 0.65, 1.2).translate(-0.06, 0.54, -0.2),
      new THREE.SphereGeometry(0.09, 7, 6).scale(1.2, 0.65, 1.2).translate(0.12, 0.52, 0.32),
    ]),
  );
  const bridgeBloomMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0.0,
    }),
  );
  const bridgeBloomMesh = new THREE.InstancedMesh(
    bridgeBloomGeo,
    bridgeBloomMat,
    bridgeFlowerCount,
  );
  bridgeBloomMesh.frustumCulled = false;
  const bridgeBloomPalette = [0xffe566, 0xff92b8, 0xfff8e2, 0x72e5ff];
  for (let i = 0; i < bridgeFlowerCount; i++) {
    bridgeBloomMesh.setColorAt(i, _color.setHex(bridgeBloomPalette[i % bridgeBloomPalette.length]));
  }
  if (bridgeBloomMesh.instanceColor) bridgeBloomMesh.instanceColor.needsUpdate = true;
  scene.add(bridgeBloomMesh);

  // --- 3. Moving Sunlit Brook Water, Lily Pads & Lush Grassy Riverbanks ---
  const waterMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(58, BRIDGE_DECK_LEN + 24)),
    texBundle.brookWaterMat,
  );
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -1.68, -BRIDGE_DECK_LEN * 0.5 + 22);
  scene.add(waterMesh);

  // Floating lily pads & dainty water-lily blossoms bobbing on the brook!
  const lilyCount = 18;
  const lilyPadGeo = trackGeo(
    new THREE.CylinderGeometry(0.62, 0.58, 0.06, 12, 1, false, 0.25, Math.PI * 1.85),
  );
  const lilyPadMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2f993e,
      roughness: 0.68,
      metalness: 0.0,
    }),
  );
  const lilyPadMesh = new THREE.InstancedMesh(lilyPadGeo, lilyPadMat, lilyCount);
  lilyPadMesh.frustumCulled = false;
  scene.add(lilyPadMesh);

  const lilyFlowerGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.13, 8, 6).scale(1.1, 0.8, 1.1).translate(0, 0.11, 0),
      new THREE.SphereGeometry(0.11, 7, 5).scale(1.5, 0.55, 0.8).translate(0.14, 0.08, 0),
      new THREE.SphereGeometry(0.11, 7, 5).scale(1.5, 0.55, 0.8).translate(-0.14, 0.08, 0),
      new THREE.SphereGeometry(0.11, 7, 5).scale(0.8, 0.55, 1.5).translate(0, 0.08, 0.14),
      new THREE.SphereGeometry(0.11, 7, 5).scale(0.8, 0.55, 1.5).translate(0, 0.08, -0.14),
    ]),
  );
  const lilyFlowerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffb3d1,
      roughness: 0.58,
      metalness: 0.0,
    }),
  );
  const lilyFlowerMesh = new THREE.InstancedMesh(lilyFlowerGeo, lilyFlowerMat, lilyCount);
  lilyFlowerMesh.frustumCulled = false;
  scene.add(lilyFlowerMesh);

  // Lush Clover Brook meadow banks (zero chalky emissive so grass stays rich & deep!)
  const bankMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: texBundle.meadowTex,
      color: new THREE.Color(ch0.bankTop),
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  const bankGeo = trackGeo(new THREE.BoxGeometry(48, 2.0, BRIDGE_DECK_LEN + 24));
  for (const side of [-1, 1] as const) {
    const bank = new THREE.Mesh(bankGeo, bankMat);
    bank.position.set(side * 36.5, -1.6, -BRIDGE_DECK_LEN * 0.5 + 22);
    scene.add(bank);
  }

  // Rolling distant hills with distinct cooler atmospheric hue for true depth layering
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(ch0.hillHex),
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 18, 12));
  const hillDefs: Array<[number, number, number, number, number, number]> = [
    [-38, -5.5, -96, 34, 14.5, 18],
    [0, -6.5, -106, 40, 13.5, 16],
    [38, -5.5, -94, 32, 15, 18],
    [-64, -7, -86, 26, 11, 16],
    [64, -7, -86, 26, 11, 16],
  ];
  for (const [hx, hy, hz, sx, sy, sz] of hillDefs) {
    const h = new THREE.Mesh(hillGeo, hillMat);
    h.position.set(hx, hy, hz);
    h.scale.set(sx, sy, sz);
    scene.add(h);
  }

  // Sculpted warm-lit clouds with subtle shading (not blown-out emissive slabs!)
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffdf8,
      emissive: 0xcfe8ff,
      emissiveIntensity: 0.14,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const cloudPuffGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(2.6, 12, 10).scale(1.15, 0.85, 0.95),
      new THREE.SphereGeometry(3.3, 12, 10).scale(1.1, 0.92, 0.95).translate(2.5, 0.7, 0.2),
      new THREE.SphereGeometry(2.4, 12, 10).scale(1.15, 0.82, 0.95).translate(5.2, -0.05, -0.1),
      new THREE.SphereGeometry(2.3, 12, 10).scale(1.12, 0.82, 0.95).translate(-2.3, -0.15, 0.1),
    ]),
  );
  const cloudCount = 8;
  const cloudMesh = new THREE.InstancedMesh(cloudPuffGeo, cloudMat, cloudCount);
  cloudMesh.frustumCulled = false;
  scene.add(cloudMesh);

  // --- 4. Lush Rounded Clover Brook Meadow Trees (Lathe Trunks + Sculpted Multi-Lobe Canopies) ---
  const treeCount = 24;
  const trunkProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.76, 0), // gentle root flare!
    new THREE.Vector2(0.56, 0.65),
    new THREE.Vector2(0.45, 2.0),
    new THREE.Vector2(0.36, 3.6),
    new THREE.Vector2(0.24, 4.3),
  ];
  const trunkGeo = trackGeo(new THREE.LatheGeometry(trunkProfile, 10));
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x613b1f,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  const treeTrunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  treeTrunkMesh.frustumCulled = false;
  scene.add(treeTrunkMesh);

  // Plump toy-like multi-lobe meadow canopy
  const foliageGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(1.75, 12, 10).scale(1.08, 0.92, 1.05).translate(-1.05, 4.15, 0.15),
      new THREE.SphereGeometry(1.7, 12, 10).scale(1.06, 0.92, 1.05).translate(1.08, 3.95, 0.32),
      new THREE.SphereGeometry(1.55, 12, 10).scale(1.05, 0.9, 1.05).translate(0.12, 4.0, -0.95),
      new THREE.SphereGeometry(2.15, 12, 10).scale(1.04, 0.95, 1.04).translate(0, 5.25, -0.05),
    ]),
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(ch0.treeFoliageHex),
      roughness: 0.84,
      metalness: 0.0,
    }),
  );
  const treeFoliageMesh = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCount);
  treeFoliageMesh.frustumCulled = false;
  scene.add(treeFoliageMesh);

  // Sunlit bright upper highlight crown puffs
  const crownGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(1.22, 10, 8).scale(1.12, 0.86, 1.05).translate(-0.28, 6.45, 0.24),
      new THREE.SphereGeometry(0.95, 10, 8).scale(1.1, 0.85, 1.05).translate(0.85, 5.65, 0.55),
    ]),
  );
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(ch0.treeCrownHex),
      roughness: 0.78,
      metalness: 0.0,
    }),
  );
  const treeCrownMesh = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
  treeCrownMesh.frustumCulled = false;
  scene.add(treeCrownMesh);

  // Bright meadow wildflower & clover patches along both banks (1 InstancedMesh)
  const flowerCount = 36;
  const flowerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.68,
      metalness: 0.0,
    }),
  );
  const flowerGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.32, 8, 6).scale(1.2, 0.65, 1.2),
      new THREE.SphereGeometry(0.24, 8, 6).scale(1.2, 0.65, 1.2).translate(0.52, -0.02, 0.32),
      new THREE.SphereGeometry(0.26, 8, 6).scale(1.2, 0.65, 1.2).translate(-0.44, -0.01, -0.28),
      new THREE.SphereGeometry(0.22, 8, 6).scale(1.2, 0.65, 1.2).translate(0.18, 0.04, -0.45),
    ]),
  );
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
  flowerMesh.frustumCulled = false;
  const flowerPalette = [0xffdc4a, 0xff8bb8, 0xfff4cc, 0x70deff];
  for (let i = 0; i < flowerCount; i++) {
    flowerMesh.setColorAt(i, _color.setHex(flowerPalette[i % flowerPalette.length]));
  }
  if (flowerMesh.instanceColor) flowerMesh.instanceColor.needsUpdate = true;
  scene.add(flowerMesh);

  // Cozy arched wooden side footbridges crossing the brook
  const sideBridgeCount = 6;
  const sideBridgeWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f5d32,
      roughness: 0.82,
      metalness: 0.0,
    }),
  );
  const sideBridgeDeckGeo = trackGeo(
    mergeNormalized([
      new THREE.BoxGeometry(5.6, 0.24, 2.0).translate(0, 0.14, 0),
      new THREE.CylinderGeometry(0.08, 0.08, 5.6, 8)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.92, 0.9),
      new THREE.CylinderGeometry(0.08, 0.08, 5.6, 8)
        .rotateZ(Math.PI / 2)
        .translate(0, 0.92, -0.9),
      new THREE.CylinderGeometry(0.09, 0.11, 0.9, 8).translate(-2.4, 0.5, 0.9),
      new THREE.CylinderGeometry(0.09, 0.11, 0.9, 8).translate(0, 0.5, 0.9),
      new THREE.CylinderGeometry(0.09, 0.11, 0.9, 8).translate(2.4, 0.5, 0.9),
      new THREE.CylinderGeometry(0.09, 0.11, 0.9, 8).translate(-2.4, 0.5, -0.9),
      new THREE.CylinderGeometry(0.09, 0.11, 0.9, 8).translate(0, 0.5, -0.9),
      new THREE.CylinderGeometry(0.09, 0.11, 0.9, 8).translate(2.4, 0.5, -0.9),
    ]),
  );
  const sideBridgeMesh = new THREE.InstancedMesh(
    sideBridgeDeckGeo,
    sideBridgeWoodMat,
    sideBridgeCount,
  );
  sideBridgeMesh.frustumCulled = false;
  scene.add(sideBridgeMesh);

  // --- 5. Leader Bunny (Player's Actual createBunnyRig with Outfit) + Clover Shield & Fever Aura ---
  const leaderRig = createBunnyRig(playerAppearance, contactShadowMat);
  leaderRig.root.rotation.y = Math.PI; // face forward down -Z
  leaderRig.root.scale.setScalar(1.08);
  scene.add(leaderRig.root);

  const leaderShieldMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x52f7c5,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const leaderShieldMesh = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.95, 0.08, 10, 28).rotateX(Math.PI / 2)),
    leaderShieldMat,
  );
  leaderShieldMesh.visible = false;
  scene.add(leaderShieldMesh);

  const leaderFeverMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd54a,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const leaderFeverMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(0.85, 1.32, 24).rotateX(-Math.PI / 2)),
    leaderFeverMat,
  );
  leaderFeverMesh.visible = false;
  scene.add(leaderFeverMesh);

  // --- 6. Plush Toy-Like Squad Bunnies (Zero chalky emissive so fur shading & scarves look crisp!) ---
  const maxSquadInstances = MAX_VISUAL_SQUAD;
  const squadFurMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.0,
    }),
  );
  const squadInnerEarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.76,
      metalness: 0.0,
    }),
  );
  const squadTailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.84,
      metalness: 0.0,
    }),
  );
  const squadScarfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.0,
    }),
  );

  const leftEarGeos = createCurvedBunnyEarGeometries({
    side: -1,
    length: 0.66,
    maxWidth: 0.145,
    maxDepth: 0.1,
    heightSegs: 8,
    radialSegs: 8,
  });
  const rightEarGeos = createCurvedBunnyEarGeometries({
    side: 1,
    length: 0.66,
    maxWidth: 0.145,
    maxDepth: 0.1,
    heightSegs: 8,
    radialSegs: 8,
  });

  leftEarGeos.outerGeo.rotateZ(0.15);
  leftEarGeos.outerGeo.translate(-0.145, 1.07, -0.02);
  rightEarGeos.outerGeo.rotateZ(-0.15);
  rightEarGeos.outerGeo.translate(0.145, 1.07, -0.02);

  leftEarGeos.innerGeo.rotateZ(0.15);
  leftEarGeos.innerGeo.translate(-0.145, 1.07, -0.02);
  rightEarGeos.innerGeo.rotateZ(-0.15);
  rightEarGeos.innerGeo.translate(0.145, 1.07, -0.02);

  // Plump plush pear-shaped bunny torso (LatheGeometry) + chubby cheeks + rounded hind paws
  const bunnyBodyProfile = [
    new THREE.Vector2(0.01, 0.08),
    new THREE.Vector2(0.32, 0.14),
    new THREE.Vector2(0.37, 0.34),
    new THREE.Vector2(0.33, 0.56),
    new THREE.Vector2(0.24, 0.72),
    new THREE.Vector2(0.01, 0.76),
  ];
  const squadFurGeo = trackGeo(
    mergeNormalized([
      new THREE.LatheGeometry(bunnyBodyProfile, 14),
      // Plump plush head + chubby side cheeks
      new THREE.SphereGeometry(0.33, 12, 10).scale(1.06, 0.96, 0.98).translate(0, 0.91, -0.04),
      new THREE.SphereGeometry(0.14, 9, 7).scale(1.1, 0.9, 0.9).translate(-0.22, 0.85, -0.08),
      new THREE.SphereGeometry(0.14, 9, 7).scale(1.1, 0.9, 0.9).translate(0.22, 0.85, -0.08),
      // Cute rounded hind paws
      new THREE.SphereGeometry(0.13, 8, 6).scale(0.92, 0.65, 1.42).translate(-0.19, 0.09, -0.06),
      new THREE.SphereGeometry(0.13, 8, 6).scale(0.92, 0.65, 1.42).translate(0.19, 0.09, -0.06),
      leftEarGeos.outerGeo,
      rightEarGeos.outerGeo,
    ]),
  );
  const squadInnerEarGeo = trackGeo(
    mergeNormalized([leftEarGeos.innerGeo, rightEarGeos.innerGeo]),
  );
  // Extra-fluffy sculpted cotton puff tail facing the camera!
  const squadTailGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.17, 10, 8).translate(0, 0.34, 0.35),
      new THREE.SphereGeometry(0.11, 8, 6).translate(0.08, 0.38, 0.4),
      new THREE.SphereGeometry(0.11, 8, 6).translate(-0.07, 0.31, 0.41),
    ]),
  );
  // Cozy knitted scarf collar + plump knot + fluttering tapered ribbon tail
  const squadScarfGeo = trackGeo(
    mergeNormalized([
      new THREE.TorusGeometry(0.25, 0.082, 8, 16).rotateX(Math.PI / 2).translate(0, 0.68, -0.02),
      new THREE.SphereGeometry(0.095, 8, 6).translate(0.09, 0.66, 0.24),
      new THREE.CapsuleGeometry(0.065, 0.24, 6, 8)
        .rotateX(0.42)
        .rotateZ(-0.16)
        .translate(0.13, 0.5, 0.31),
    ]),
  );
  const squadShadowGeo = trackGeo(new THREE.PlaneGeometry(0.92, 0.92).rotateX(-Math.PI / 2));

  const squadFurMesh = new THREE.InstancedMesh(squadFurGeo, squadFurMat, maxSquadInstances);
  const squadInnerEarMesh = new THREE.InstancedMesh(
    squadInnerEarGeo,
    squadInnerEarMat,
    maxSquadInstances,
  );
  const squadTailMesh = new THREE.InstancedMesh(squadTailGeo, squadTailMat, maxSquadInstances);
  const squadScarfMesh = new THREE.InstancedMesh(squadScarfGeo, squadScarfMat, maxSquadInstances);
  const squadShadowMesh = new THREE.InstancedMesh(
    squadShadowGeo,
    contactShadowMat,
    maxSquadInstances,
  );

  squadFurMesh.castShadow = !isSoftwareGl;
  for (const m of [
    squadFurMesh,
    squadInnerEarMesh,
    squadTailMesh,
    squadScarfMesh,
    squadShadowMesh,
  ]) {
    m.count = 0;
    m.frustumCulled = false;
    scene.add(m);
  }

  // --- 7. Carved Arched Gates Wrapped in 3D Clover (Good) or Thorns (Bad) ---
  const gatePosFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9e6c3d,
      emissive: 0x38220c,
      emissiveIntensity: 0.16,
      roughness: 0.78,
      metalness: 0.0,
    }),
  );
  const gateNegFrameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c2b2b,
      emissive: 0x260c0c,
      emissiveIntensity: 0.16,
      roughness: 0.82,
      metalness: 0.0,
    }),
  );
  const cloverWrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4bd66c,
      emissive: 0x185c28,
      emissiveIntensity: 0.24,
      roughness: 0.72,
      metalness: 0.0,
    }),
  );
  const thornWrapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b1f29,
      emissive: 0x400f18,
      emissiveIntensity: 0.22,
      roughness: 0.75,
      metalness: 0.05,
    }),
  );

  const gateArchGeo = trackGeo(buildCarvedGateArchGeometry());
  const cloverWrapGeo = trackGeo(buildCloverVineWrapGeometry());
  const thornWrapGeo = trackGeo(buildThornVineWrapGeometry());
  const gateSignGeo = trackGeo(new THREE.PlaneGeometry(4.54, 3.24).translate(0, 1.72, 0.06));

  const gatePool: PooledGatePortal[] = [];
  for (let i = 0; i < 12; i++) {
    const root = new THREE.Group();
    root.visible = false;

    // Per-slot cloned materials allow smooth per-gate fade-out as each gate reaches the squad!
    const posFrameMat = trackMat(gatePosFrameMat.clone());
    const negFrameMat = trackMat(gateNegFrameMat.clone());
    const cloverMat = trackMat(cloverWrapMat.clone());
    const thornMat = trackMat(thornWrapMat.clone());

    const frameMesh = new THREE.Mesh(gateArchGeo, posFrameMat);
    frameMesh.castShadow = !isSoftwareGl;
    root.add(frameMesh);

    const cloverWrapMesh = new THREE.Mesh(cloverWrapGeo, cloverMat);
    const thornWrapMesh = new THREE.Mesh(thornWrapGeo, thornMat);
    root.add(cloverWrapMesh, thornWrapMesh);

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 236;
    const signCtx = signCanvas.getContext('2d')!;
    const signTex = trackTex(new THREE.CanvasTexture(signCanvas));
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = Math.min(4, aniso);

    const signMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: signTex,
        transparent: true,
        opacity: 1,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const signMesh = new THREE.Mesh(gateSignGeo, signMat);
    root.add(signMesh);

    scene.add(root);
    gatePool.push({
      root,
      frameMesh,
      cloverWrapMesh,
      thornWrapMesh,
      signMesh,
      posFrameMat,
      negFrameMat,
      cloverMat,
      thornMat,
      signMat,
      signCanvas,
      signCtx,
      signTex,
      boundKey: '',
    });
  }

  // --- 8. Hero Animated-Film Gnome Pool (with Walk, Hit & Defeat Animations!) ---
  const gnomeShared = createGnomeSharedAssets();
  const gnomePool: PooledHeroGnome[] = Array.from({ length: 18 }, () => {
    const g = createPooledHeroGnome(gnomeShared, contactShadowMat, isSoftwareGl || isPhone, trackMat);
    scene.add(g.root);
    return g;
  });
  // Track active gnomes by enemy.id so we preserve recoil springs and trigger pop-tumble defeat!
  const gnomeByEnemyId = new Map<number, PooledHeroGnome>();
  const gnomeLastPos = new Map<number, { x: number; z: number; simZ: number }>();

  // --- 9. Sculpted Enemy Pools (Miner Mole, Shielded Iron Brute, Gold-Banded Treasure Barrel) ---
  const hpBgGeo = trackGeo(new THREE.PlaneGeometry(1.5, 0.2));
  const hpFillGeo = trackGeo(new THREE.PlaneGeometry(1.42, 0.13));
  const hpBgMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1b1008 }));

  const moleMoundGeo = trackGeo(
    mergeNormalized([
      new THREE.CylinderGeometry(0.88, 1.16, 0.44, 12).translate(0, 0.22, 0),
      new THREE.SphereGeometry(0.32, 7, 5).translate(-0.68, 0.26, 0.35),
      new THREE.SphereGeometry(0.3, 7, 5).translate(0.7, 0.24, 0.28),
      new THREE.SphereGeometry(0.28, 7, 5).translate(0.15, 0.25, 0.72),
    ]),
  );
  const moleBodyGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.68, 12, 10).scale(1.04, 1.08, 0.96).translate(0, 0.86, 0),
      // Chunky front digging paws
      new THREE.SphereGeometry(0.24, 8, 6).scale(1.2, 0.7, 1.2).translate(-0.56, 0.62, 0.45),
      new THREE.SphereGeometry(0.24, 8, 6).scale(1.2, 0.7, 1.2).translate(0.56, 0.62, 0.45),
    ]),
  );
  const moleSnoutGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.36, 10, 8).scale(1.08, 0.85, 0.92).translate(0, 0.76, 0.5),
      new THREE.SphereGeometry(0.16, 8, 6).translate(0, 0.92, 0.74),
    ]),
  );
  const moleHelmetGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(0, 1.14, -0.02),
      new THREE.CylinderGeometry(0.72, 0.72, 0.09, 14).translate(0, 1.16, 0.04),
      // Goggle rims
      new THREE.TorusGeometry(0.15, 0.045, 6, 12).translate(-0.22, 1.02, 0.54),
      new THREE.TorusGeometry(0.15, 0.045, 6, 12).translate(0.22, 1.02, 0.54),
    ]),
  );
  const moleLampGeo = trackGeo(
    new THREE.SphereGeometry(0.14, 8, 6).translate(0, 1.46, 0.5),
  );

  const bruteBodyGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.86, 12, 10).scale(1.16, 1.02, 0.94).translate(0, 0.92, 0),
      new THREE.SphereGeometry(0.54, 10, 8).translate(0, 1.76, 0.08),
      // Beefy forearms
      new THREE.CapsuleGeometry(0.24, 0.52, 6, 8).rotateZ(0.35).translate(-0.88, 0.95, 0.28),
      new THREE.CapsuleGeometry(0.24, 0.52, 6, 8).rotateZ(-0.35).translate(0.88, 0.95, 0.28),
    ]),
  );
  const bruteArmorGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.4, 8, 6).translate(-0.86, 1.32, 0),
      new THREE.SphereGeometry(0.4, 8, 6).translate(0.86, 1.32, 0),
      new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56).translate(0, 1.84, 0.08),
      new THREE.ConeGeometry(0.15, 0.52, 6).rotateZ(0.68).translate(-0.58, 2.12, 0.08),
      new THREE.ConeGeometry(0.15, 0.52, 6).rotateZ(-0.68).translate(0.58, 2.12, 0.08),
      // Riveted round warshield held forward!
      new THREE.CylinderGeometry(0.76, 0.76, 0.16, 14).rotateX(Math.PI / 2).translate(-0.46, 0.98, 0.76),
    ]),
  );
  const bruteGoldGeo = trackGeo(
    mergeNormalized([
      new THREE.TorusGeometry(0.59, 0.075, 6, 14).rotateX(Math.PI / 2).translate(0, 1.86, 0.08),
      new THREE.TorusGeometry(0.74, 0.06, 6, 14).translate(-0.46, 0.98, 0.82),
      new THREE.SphereGeometry(0.18, 8, 6).translate(-0.46, 0.98, 0.86),
      new THREE.SphereGeometry(0.1, 6, 5).translate(-0.2, 1.76, 0.6),
      new THREE.SphereGeometry(0.1, 6, 5).translate(0.2, 1.76, 0.6),
    ]),
  );

  // Rounded oak Treasure Barrel (LatheGeometry!) with gleaming gold hoops & glowing carrot crest
  const barrelProfile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.56, 0.02),
    new THREE.Vector2(0.72, 0.34),
    new THREE.Vector2(0.78, 0.72),
    new THREE.Vector2(0.72, 1.1),
    new THREE.Vector2(0.58, 1.38),
    new THREE.Vector2(0.01, 1.42),
  ];
  const barrelWoodGeo = trackGeo(new THREE.LatheGeometry(barrelProfile, 14));
  const barrelGoldGeo = trackGeo(
    mergeNormalized([
      new THREE.TorusGeometry(0.72, 0.065, 8, 18).rotateX(Math.PI / 2).translate(0, 0.32, 0),
      new THREE.TorusGeometry(0.73, 0.065, 8, 18).rotateX(Math.PI / 2).translate(0, 1.08, 0),
      new THREE.TorusGeometry(0.58, 0.055, 8, 16).rotateX(Math.PI / 2).translate(0, 1.38, 0),
    ]),
  );
  const barrelCarrotGeo = trackGeo(
    mergeNormalized([
      new THREE.ConeGeometry(0.24, 0.66, 8).rotateX(Math.PI).translate(0, 0.72, 0.78),
      new THREE.OctahedronGeometry(0.26, 0).translate(0, 1.66, 0),
    ]),
  );

  const enemyShadowGeo = trackGeo(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2));

  const createOtherEnemyVisual = (
    kind: MinorOtherKind,
  ): PooledOtherEnemyVisual => {
    const root = new THREE.Group();
    root.visible = false;
    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const flashTargets: Array<{ mat: THREE.MeshStandardMaterial; baseHex: number }> = [];
    const addPart = (
      geo: THREE.BufferGeometry,
      hex: number,
      flashable = false,
      castShadow = true,
      roughness = 0.74,
      metalness = 0.06,
      emissiveHex = 0x000000,
      emissiveInt = 0,
    ) => {
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness,
          metalness,
          emissive: emissiveHex,
          emissiveIntensity: emissiveInt,
        }),
      );
      if (flashable) flashTargets.push({ mat, baseHex: hex });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = castShadow && !isSoftwareGl;
      bodyGroup.add(mesh);
      return mesh;
    };

    const shadow = new THREE.Mesh(enemyShadowGeo, contactShadowMat);
    shadow.position.y = 0.025;
    shadow.scale.setScalar(
      kind === 'brute' ? 1.38 : kind === 'mole' ? 1.25 : 1.05,
    );
    root.add(shadow);

    let hpY = 2.65;
    if (kind === 'mole') {
      addPart(moleMoundGeo, 0x5c3a21, false, false, 0.92, 0);
      addPart(moleBodyGeo, 0x594235, true, true, 0.82, 0);
      addPart(moleSnoutGeo, 0xf2a5a0, false, false, 0.72, 0);
      addPart(moleHelmetGeo, 0xe0a122, false, true, 0.35, 0.48);
      addPart(moleLampGeo, 0xfff5b0, false, false, 0.2, 0, 0xffe46b, 0.9);
      hpY = 2.3;
    } else if (kind === 'brute') {
      addPart(bruteBodyGeo, 0x4b3832, true, true, 0.82, 0);
      addPart(bruteArmorGeo, 0x435366, true, true, 0.38, 0.55);
      addPart(bruteGoldGeo, 0xf7c33e, false, false, 0.32, 0.65, 0x8f5500, 0.2);
      hpY = 2.85;
    } else {
      addPart(barrelWoodGeo, 0x915324, true, true, 0.78, 0);
      addPart(barrelGoldGeo, 0xffca3a, false, false, 0.28, 0.68, 0x704500, 0.22);
      addPart(barrelCarrotGeo, 0x59f0ff, false, false, 0.25, 0.1, 0x22d3ee, 0.68);
      hpY = 2.25;
    }

    const hpBarGroup = new THREE.Group();
    hpBarGroup.position.set(0, hpY, 0);
    const bg = new THREE.Mesh(hpBgGeo, hpBgMat);
    const hpFillMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x52e068 }));
    const hpFillMesh = new THREE.Mesh(hpFillGeo, hpFillMat);
    hpFillMesh.position.z = 0.02;
    hpBarGroup.add(bg, hpFillMesh);
    hpBarGroup.visible = false;
    root.add(hpBarGroup);

    scene.add(root);
    return {
      kind,
      root,
      bodyGroup,
      flashTargets,
      hpBarGroup,
      hpFillMesh,
      hpFillMat,
    };
  };

  const otherEnemyPools: Record<MinorOtherKind, PooledOtherEnemyVisual[]> = {
    mole: Array.from({ length: 8 }, () => createOtherEnemyVisual('mole')),
    brute: Array.from({ length: 6 }, () => createOtherEnemyVisual('brute')),
    barrel: Array.from({ length: 5 }, () => createOtherEnemyVisual('barrel')),
  };

  // --- 9a. Spinning Golden Carrot Gems on Bridge Deck (Collectibles to weave for!) ---
  const maxPickups = 24;
  const pickupGeo = trackGeo(
    mergeNormalized([
      new THREE.OctahedronGeometry(0.36, 0).scale(0.85, 1.35, 0.85).translate(0, 0.88, 0),
      new THREE.ConeGeometry(0.18, 0.34, 5).translate(0, 1.46, 0),
    ]),
  );
  const pickupMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x8a4b00,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.38,
    }),
  );
  const pickupMesh = new THREE.InstancedMesh(pickupGeo, pickupMat, maxPickups);
  pickupMesh.count = 0;
  pickupMesh.frustumCulled = false;
  scene.add(pickupMesh);

  const pickupRingGeo = trackGeo(new THREE.RingGeometry(0.38, 0.56, 16).rotateX(-Math.PI / 2));
  const pickupRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe46b,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const pickupRingMesh = new THREE.InstancedMesh(pickupRingGeo, pickupRingMat, maxPickups);
  pickupRingMesh.count = 0;
  pickupRingMesh.frustumCulled = false;
  scene.add(pickupRingMesh);

  // --- 9b. 4 Unique World Boss Rigs (Badger, Goose, Snail, Owl) + 3D Warning Strip + Hazards ---
  const bossManager = createBrigadeBossManager(scene, contactShadowMat, isSoftwareGl);

  // --- 10. Sculpted 3D Carrots with Lush Leafy Crown & Short Glowing Trail (3 InstancedMeshes!) ---
  const maxShots = 96;
  const carrotProfile = [
    new THREE.Vector2(0.005, -0.44), // rounded tip pointing forward (-Z after rotateX)
    new THREE.Vector2(0.055, -0.32),
    new THREE.Vector2(0.098, -0.16),
    new THREE.Vector2(0.132, 0.02),
    new THREE.Vector2(0.152, 0.18),
    new THREE.Vector2(0.145, 0.28),
    new THREE.Vector2(0.08, 0.34),
    new THREE.Vector2(0.005, 0.35),
  ];
  const carrotBodyGeo = trackGeo(
    new THREE.LatheGeometry(carrotProfile, 10).rotateX(Math.PI / 2),
  );
  // Lush 3-frond leafy carrot crown!
  const carrotLeafGeo = trackGeo(
    mergeNormalized([
      new THREE.CapsuleGeometry(0.042, 0.22, 4, 6).rotateX(Math.PI / 2 + 0.26).translate(0, 0.05, 0.44),
      new THREE.CapsuleGeometry(0.038, 0.2, 4, 6)
        .rotateX(Math.PI / 2 - 0.18)
        .rotateY(0.32)
        .translate(0.06, -0.02, 0.43),
      new THREE.CapsuleGeometry(0.038, 0.2, 4, 6)
        .rotateX(Math.PI / 2 - 0.18)
        .rotateY(-0.32)
        .translate(-0.06, -0.02, 0.43),
    ]),
  );
  // Short glowing motion streak trailing behind each flying carrot!
  const carrotTrailGeo = trackGeo(
    new THREE.ConeGeometry(0.13, 1.35, 7).rotateX(Math.PI / 2).translate(0, 0, 1.02),
  );

  const carrotBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x5c2604,
      emissiveIntensity: 0.28,
      roughness: 0.46,
      metalness: 0.0,
    }),
  );
  const carrotLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x45d158,
      emissive: 0x164e1e,
      emissiveIntensity: 0.25,
      roughness: 0.72,
      metalness: 0.0,
    }),
  );
  const carrotTrailMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );

  const shotBodyMesh = new THREE.InstancedMesh(carrotBodyGeo, carrotBodyMat, maxShots);
  const shotLeafMesh = new THREE.InstancedMesh(carrotLeafGeo, carrotLeafMat, maxShots);
  const shotTrailMesh = new THREE.InstancedMesh(carrotTrailGeo, carrotTrailMat, maxShots);
  for (const m of [shotBodyMesh, shotLeafMesh, shotTrailMesh]) {
    m.count = 0;
    m.frustumCulled = false;
    scene.add(m);
  }

  // --- 11. Juicy Impact Splash Droplets & Luminous Expanding Rings (2 InstancedMeshes!) ---
  const maxSparks = 200;
  const sparkGeo = trackGeo(new THREE.SphereGeometry(0.135, 8, 6).scale(1.0, 1.25, 1.0));
  const sparkMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, maxSparks);
  sparkMesh.count = 0;
  sparkMesh.frustumCulled = false;
  scene.add(sparkMesh);

  const sparks: ActiveSpark[] = Array.from({ length: maxSparks }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    color: new THREE.Color(0xffffff),
    size: 1,
    age: 0,
    maxAge: 0.4,
  }));
  let sparkCursor = 0;

  const maxRings = 28;
  const ringGeo = trackGeo(new THREE.RingGeometry(0.32, 0.56, 18));
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const ringMesh = new THREE.InstancedMesh(ringGeo, ringMat, maxRings);
  ringMesh.count = 0;
  ringMesh.frustumCulled = false;
  scene.add(ringMesh);

  const rings: ActiveRing[] = Array.from({ length: maxRings }, () => ({
    active: false,
    x: 0,
    y: 0,
    z: 0,
    color: new THREE.Color(0xffffff),
    age: 0,
    maxAge: 0.25,
  }));
  let ringCursor = 0;

  const spawn3DBurst = (ev: BrigadeBurstEvent) => {
    const bx = simToWorldX(ev.u);
    const bz = simToWorldZ(ev.z);
    const by = ev.yOffset;
    const burstCount = Math.min(28, ev.count + 2);
    for (let i = 0; i < burstCount; i++) {
      const sp = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % maxSparks;
      const ang = (i / Math.max(1, burstCount)) * Math.PI * 2 + Math.random() * 0.55;
      const spd = 2.8 + Math.random() * 5.2;
      sp.active = true;
      sp.x = bx;
      sp.y = by;
      sp.z = bz;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = 2.8 + Math.random() * 4.2;
      sp.vz = Math.sin(ang) * spd * 0.72;
      // Blend juicy orange/cream sparkle tones into warm bursts
      sp.color.set(ev.color);
      if (i % 3 === 0) sp.color.lerp(_color.setHex(0xfff7d6), 0.55);
      sp.size = 0.7 + Math.random() * 0.9;
      sp.age = 0;
      sp.maxAge = 0.34 + Math.random() * 0.24;
    }
    const rg = rings[ringCursor];
    ringCursor = (ringCursor + 1) % maxRings;
    rg.active = true;
    rg.x = bx;
    rg.y = by;
    rg.z = bz;
    rg.color.set(ev.color);
    rg.age = 0;
    rg.maxAge = 0.26;
  };

  // --- Per-Frame Sync from Simulation ---
  const syncFromSimulation: BrigadeSceneAssets['syncFromSimulation'] = ({
    dt,
    timeSec,
    scroll,
    stage,
    phase,
    herdU,
    herdVelU,
    shieldCharges,
    feverActive,
    members,
    gates,
    pickups,
    enemies,
    bossDefeatAnim,
    bossWarningZone,
    bossHazards,
    shots,
    pendingBursts,
  }) => {
    const isPaused = phase === 'paused';

    // 1. Smoothly blend rich high-contrast chapter atmosphere with distinct horizon hill separation
    const chapter = STAGE_CHAPTERS[(stage - 1) % STAGE_CHAPTERS.length];
    const blend = Math.min(1, dt * 2.8);
    _targetFog.set(chapter.fogHex);
    _targetBank.set(chapter.bankTop);
    _targetHill.set(chapter.hillHex);
    _targetSun.set(chapter.sunHex);
    _targetFoliage.set(chapter.treeFoliageHex);
    _targetCrown.set(chapter.treeCrownHex);
    _targetSkyZenith.set(chapter.skyTop);
    _targetSkyMid.set(chapter.skyMid);
    _targetWaterDeep.set(chapter.waterHex);
    _targetWaterShallow.set(chapter.waterHex).offsetHSL(-0.02, 0.1, 0.16);

    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.lerp(_targetFog, blend);
    }
    texBundle.skyDomeMat.uniforms.uSkyZenith.value.lerp(_targetSkyZenith, blend);
    texBundle.skyDomeMat.uniforms.uSkyMid.value.lerp(_targetSkyMid, blend);
    texBundle.skyDomeMat.uniforms.uSkyHorizon.value.lerp(_targetFog, blend);

    texBundle.brookWaterMat.uniforms.uTime.value = timeSec;
    texBundle.brookWaterMat.uniforms.uScroll.value = scroll;
    texBundle.brookWaterMat.uniforms.uDeepColor.value.lerp(_targetWaterDeep, blend);
    texBundle.brookWaterMat.uniforms.uShallowColor.value.lerp(_targetWaterShallow, blend);
    texBundle.brookWaterMat.uniforms.uFogColor.value.lerp(_targetFog, blend);

    bankMat.color.lerp(_targetBank, blend);
    hillMat.color.lerp(_targetHill, blend);
    sunLight.color.lerp(_targetSun, blend);
    foliageMat.color.lerp(_targetFoliage, blend);
    crownMat.color.lerp(_targetCrown, blend);

    // 2. Scroll worn plank deck, stone piers, turned posts, rope rails, pennants, lanterns & brook scenery
    const deckScroll = scroll * 14.5;
    texBundle.plankAlbedoTex.offset.y = -deckScroll * 0.26;
    texBundle.plankBumpTex.offset.y = -deckScroll * 0.26;
    texBundle.meadowTex.offset.y = -deckScroll * 0.16;

    const bayShift = (scroll * 42) % baySpacing;
    let lanternIdx = 0;
    for (let i = 0; i < bayCount; i++) {
      const bz = -82 + i * baySpacing + bayShift;
      for (let s = 0; s < 2; s++) {
        const side = s === 0 ? -1 : 1;
        const idx = i * 2 + s;
        const px = side * (BRIDGE_HALF_WIDTH + 0.22);

        // Turned railing post
        _dummy.position.set(px, 0.24, bz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        postMesh.setMatrixAt(idx, _dummy.matrix);
        pierMesh.setMatrixAt(idx, _dummy.matrix);

        // Sagging braided rope bay + fluttering pennant bunting spanning post-to-post
        _dummy.position.set(px, 0.24, bz + baySpacing * 0.5);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        ropeMesh.setMatrixAt(idx, _dummy.matrix);

        const breeze = Math.sin(timeSec * 3.8 + i * 0.9 + s) * 0.14;
        _dummy.rotation.set(0, 0, breeze);
        _dummy.updateMatrix();
        pennantMesh.setMatrixAt(idx, _dummy.matrix);

        // Hanging warm brass lantern on every 2nd post (inward-facing shepherd's hook!)
        if (i % 2 === 0 && lanternIdx < lanternPairs * 2) {
          const sway = Math.sin(timeSec * 2.4 + i * 1.1 + s) * 0.04;
          _dummy.position.set(px, 0.24, bz);
          _dummy.rotation.set(sway, side === 1 ? 0 : Math.PI, 0);
          _dummy.scale.set(1, 1, 1);
          _dummy.updateMatrix();
          lanternFrameMesh.setMatrixAt(lanternIdx, _dummy.matrix);
          lanternGlassMesh.setMatrixAt(lanternIdx, _dummy.matrix);

          const flicker = 0.94 + Math.sin(timeSec * 6.5 + i * 1.9) * 0.09;
          _dummy.scale.setScalar(flicker);
          _dummy.updateMatrix();
          lanternGlowMesh.setMatrixAt(lanternIdx, _dummy.matrix);
          lanternIdx++;
        }

        // Lush clover & daisy flower tufts nestled against the wooden curb
        const fx = side * (BRIDGE_HALF_WIDTH + 0.02);
        _dummy.position.set(fx, 0.08, bz + baySpacing * 0.5);
        _dummy.rotation.set(0, (i * 1.3 + s * 2.4) % (Math.PI * 2), 0);
        _dummy.scale.setScalar(0.92 + (i % 3) * 0.1);
        _dummy.updateMatrix();
        bridgeLeafMesh.setMatrixAt(idx, _dummy.matrix);
        bridgeBloomMesh.setMatrixAt(idx, _dummy.matrix);
      }
    }
    postMesh.instanceMatrix.needsUpdate = true;
    pierMesh.instanceMatrix.needsUpdate = true;
    ropeMesh.instanceMatrix.needsUpdate = true;
    pennantMesh.instanceMatrix.needsUpdate = true;
    lanternFrameMesh.instanceMatrix.needsUpdate = true;
    lanternGlassMesh.instanceMatrix.needsUpdate = true;
    lanternGlowMesh.instanceMatrix.needsUpdate = true;
    bridgeLeafMesh.instanceMatrix.needsUpdate = true;
    bridgeBloomMesh.instanceMatrix.needsUpdate = true;

    // Floating lily pads & blossoms drifting along the brook below
    const lilySpacing = SCENERY_SPAN_Z / 9;
    const lilyShift = (scroll * 26) % lilySpacing;
    for (let i = 0; i < 9; i++) {
      const lz = -82 + i * lilySpacing + lilyShift;
      for (let s = 0; s < 2; s++) {
        const side = s === 0 ? -1 : 1;
        const idx = i * 2 + s;
        const lx = side * (8.1 + ((i * 5 + s * 3) % 4) * 1.05);
        const bob = Math.sin(timeSec * 2.2 + i * 1.4 + s) * 0.04;
        _dummy.position.set(lx, -1.62 + bob, lz);
        _dummy.rotation.set(0, i * 1.1 + s * 2.2 + Math.sin(timeSec + i) * 0.08, 0);
        _dummy.scale.setScalar(0.85 + ((i + s) % 3) * 0.14);
        _dummy.updateMatrix();
        lilyPadMesh.setMatrixAt(idx, _dummy.matrix);

        // Put dainty water-lily flowers on half the pads
        if ((i + s) % 2 === 0) {
          lilyFlowerMesh.setMatrixAt(idx, _dummy.matrix);
        } else {
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          lilyFlowerMesh.setMatrixAt(idx, _dummy.matrix);
        }
      }
    }
    lilyPadMesh.instanceMatrix.needsUpdate = true;
    lilyFlowerMesh.instanceMatrix.needsUpdate = true;

    // Drifting storybook clouds
    for (let i = 0; i < cloudCount; i++) {
      const cx = ((i * 22 + timeSec * 1.2) % 140) - 70;
      const cy = 17 + (i % 3) * 3.8;
      const cz = -82 - (i % 2) * 14;
      _dummy.position.set(cx, cy, cz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1.0 + (i % 3) * 0.28);
      _dummy.updateMatrix();
      cloudMesh.setMatrixAt(i, _dummy.matrix);
    }
    cloudMesh.instanceMatrix.needsUpdate = true;

    // Scrolling Clover Brook meadow trees
    const treeSpacing = SCENERY_SPAN_Z / 12;
    const treeShift = (scroll * 32) % treeSpacing;
    for (let i = 0; i < 12; i++) {
      const tz = -84 + i * treeSpacing + treeShift;
      for (let s = 0; s < 2; s++) {
        const side = s === 0 ? -1 : 1;
        const idx = i * 2 + s;
        const tx = side * (16.4 + ((i + s) % 3) * 2.6);
        const tScale = 0.9 + ((i * 7 + s * 3) % 5) * 0.09;
        _dummy.position.set(tx, -0.78, tz);
        _dummy.rotation.set(0, (i * 1.7 + s * 2.1) % (Math.PI * 2), 0);
        _dummy.scale.setScalar(tScale);
        _dummy.updateMatrix();
        treeTrunkMesh.setMatrixAt(idx, _dummy.matrix);
        treeFoliageMesh.setMatrixAt(idx, _dummy.matrix);
        treeCrownMesh.setMatrixAt(idx, _dummy.matrix);
      }
    }
    treeTrunkMesh.instanceMatrix.needsUpdate = true;
    treeFoliageMesh.instanceMatrix.needsUpdate = true;
    treeCrownMesh.instanceMatrix.needsUpdate = true;

    // Meadow wildflower clusters
    const flowerSpacing = SCENERY_SPAN_Z / 18;
    const flowerShift = (scroll * 32) % flowerSpacing;
    for (let i = 0; i < 18; i++) {
      const fz = -84 + i * flowerSpacing + flowerShift;
      for (let s = 0; s < 2; s++) {
        const side = s === 0 ? -1 : 1;
        const idx = i * 2 + s;
        const fx = side * (13.6 + ((i * 3 + s) % 4) * 1.15);
        _dummy.position.set(fx, -0.58, fz);
        _dummy.rotation.set(0, i * 0.9, 0);
        _dummy.scale.setScalar(0.95);
        _dummy.updateMatrix();
        flowerMesh.setMatrixAt(idx, _dummy.matrix);
      }
    }
    flowerMesh.instanceMatrix.needsUpdate = true;

    // Side footbridges spanning the brook
    const sbSpacing = SCENERY_SPAN_Z / 3;
    const sbShift = (scroll * 32) % sbSpacing;
    for (let i = 0; i < 3; i++) {
      const sbz = -78 + i * sbSpacing + sbShift;
      for (let s = 0; s < 2; s++) {
        const side = s === 0 ? -1 : 1;
        const idx = i * 2 + s;
        _dummy.position.set(side * 10.0, -0.96, sbz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        sideBridgeMesh.setMatrixAt(idx, _dummy.matrix);
      }
    }
    sideBridgeMesh.instanceMatrix.needsUpdate = true;

    // 3. Leader Bunny (actual player createBunnyRig with outfit)
    const leaderX = simToWorldX(herdU);
    const leaderZ = simToWorldZ(PLAYER_Z - 0.025);
    const isMoving = phase === 'playing';
    const steerTilt = THREE.MathUtils.clamp(-herdVelU * 0.16, -0.26, 0.26);
    const hopHeight = isMoving ? Math.abs(Math.sin(timeSec * 12.5)) * 0.22 : 0;

    leaderRig.root.position.set(leaderX, hopHeight, leaderZ);
    leaderRig.root.rotation.set(0, Math.PI + steerTilt * 0.7, steerTilt * 0.6);
    leaderRig.contactShadow.position.y = -hopHeight + 0.03;
    leaderRig.updateAnimation({
      time: timeSec,
      dt: isPaused ? 0 : dt,
      speed: isMoving ? (feverActive ? 15.5 : 12.5) : phase === 'ready' ? 2.2 : 0,
      isSprinting: isMoving,
      isGrounded: hopHeight < 0.04,
      verticalVelocity: isMoving ? Math.cos(timeSec * 12.5) * 2.4 : 0,
      squeakTimer: 0,
    });

    // Leader Clover Shield & Fever Surge auras
    leaderShieldMesh.visible = shieldCharges > 0;
    if (shieldCharges > 0) {
      const sp = 1 + Math.sin(timeSec * 6.5) * 0.06;
      leaderShieldMesh.position.set(leaderX, 0.72 + hopHeight * 0.4, leaderZ);
      leaderShieldMesh.rotation.set(0.24, timeSec * 2.8, Math.sin(timeSec * 3.1) * 0.18);
      leaderShieldMesh.scale.setScalar(sp);
      leaderShieldMat.opacity = shieldCharges >= 2 ? 0.62 : 0.42;
    }
    leaderFeverMesh.visible = feverActive;
    if (feverActive) {
      const fp = 1.05 + Math.sin(timeSec * 14) * 0.14;
      leaderFeverMesh.position.set(leaderX, 0.06, leaderZ);
      leaderFeverMesh.rotation.z = timeSec * 4.5;
      leaderFeverMesh.scale.setScalar(fp);
    }

    // 4. Plush Squad Bunnies via InstancedMesh
    const squadCount = Math.max(0, Math.min(maxSquadInstances, members.length - 1));
    for (let i = 0; i < squadCount; i++) {
      const m = members[i + 1];
      const mu = Math.max(-0.82, Math.min(0.82, herdU + m.offsetU));
      const wx = simToWorldX(mu);
      const wz = leaderZ + 0.92 + m.offsetZ * 25;
      const hopPhase = Math.sin(timeSec * 12 + m.phase);
      const hop = isMoving
        ? Math.abs(hopPhase) * 0.26
        : Math.abs(Math.sin(timeSec * 4.5 + m.phase)) * 0.06;
      const scale = m.isBaby ? 0.68 : 0.79;
      const stretchY = isMoving ? 1 + (hop - 0.1) * 0.45 : 1;
      const squashXZ = isMoving ? 1 - (hop - 0.1) * 0.22 : 1;
      const yaw = steerTilt * 0.65 + Math.sin(timeSec * 6 + m.phase) * 0.06;

      _dummy.position.set(wx, hop, wz);
      _dummy.rotation.set(0, yaw, steerTilt * 0.5);
      _dummy.scale.set(scale * squashXZ, scale * stretchY, scale * squashXZ);
      _dummy.updateMatrix();

      squadFurMesh.setMatrixAt(i, _dummy.matrix);
      squadInnerEarMesh.setMatrixAt(i, _dummy.matrix);
      squadTailMesh.setMatrixAt(i, _dummy.matrix);
      squadScarfMesh.setMatrixAt(i, _dummy.matrix);

      squadFurMesh.setColorAt(i, _color.set(m.fur));
      squadInnerEarMesh.setColorAt(i, _color.set(m.earInner));
      squadTailMesh.setColorAt(i, _color.set(m.belly));
      squadScarfMesh.setColorAt(i, _color.set(m.scarf));

      _dummy.position.set(wx, 0.028, wz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(scale * Math.max(0.6, 1 - hop * 0.7));
      _dummy.updateMatrix();
      squadShadowMesh.setMatrixAt(i, _dummy.matrix);
    }
    squadFurMesh.count = squadCount;
    squadInnerEarMesh.count = squadCount;
    squadTailMesh.count = squadCount;
    squadScarfMesh.count = squadCount;
    squadShadowMesh.count = squadCount;
    if (squadCount > 0) {
      squadFurMesh.instanceMatrix.needsUpdate = true;
      squadInnerEarMesh.instanceMatrix.needsUpdate = true;
      squadTailMesh.instanceMatrix.needsUpdate = true;
      squadScarfMesh.instanceMatrix.needsUpdate = true;
      squadShadowMesh.instanceMatrix.needsUpdate = true;
      if (squadFurMesh.instanceColor) squadFurMesh.instanceColor.needsUpdate = true;
      if (squadInnerEarMesh.instanceColor) squadInnerEarMesh.instanceColor.needsUpdate = true;
      if (squadTailMesh.instanceColor) squadTailMesh.instanceColor.needsUpdate = true;
      if (squadScarfMesh.instanceColor) squadScarfMesh.instanceColor.needsUpdate = true;
    }

    // 5. Sync Carved Clover & Thorn Gates (stay crisp & readable until g.z=0.72, then fade out cleanly before reaching squad!)
    let gateIdx = 0;
    const gateFadeStartZ = 0.72;
    const gateFadeEndZ = PLAYER_Z - 0.005;
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      if (g.z >= gateFadeEndZ) continue;
      const sway = getGateSwayOffset(g, timeSec);
      const gz = simToWorldZ(g.z);
      const rawT =
        g.z <= gateFadeStartZ
          ? 0
          : Math.min(1, (g.z - gateFadeStartZ) / Math.max(0.001, gateFadeEndZ - gateFadeStartZ));
      const smoothT = rawT * rawT * (3 - 2 * rawT);
      const gateAlpha = Math.max(0, 1 - smoothT);
      if (gateAlpha <= 0.02) continue;
      const isFading = gateAlpha < 0.99;

      const bindPortal = (opt: GateOption, side: -1 | 1) => {
        if (gateIdx >= gatePool.length) return;
        const slot = gatePool[gateIdx++];
        slot.root.visible = true;
        slot.root.position.set(simToWorldX(side * 0.5 + sway), 0, gz);

        const activeFrameMat = opt.positive ? slot.posFrameMat : slot.negFrameMat;
        const activeWrapMat = opt.positive ? slot.cloverMat : slot.thornMat;
        slot.frameMesh.material = activeFrameMat;
        slot.frameMesh.castShadow = !isSoftwareGl && !isFading;
        slot.cloverWrapMesh.visible = opt.positive;
        slot.thornWrapMesh.visible = !opt.positive;

        activeFrameMat.transparent = isFading;
        activeFrameMat.opacity = gateAlpha;
        activeFrameMat.depthWrite = !isFading;
        activeWrapMat.transparent = isFading;
        activeWrapMat.opacity = gateAlpha;
        activeWrapMat.depthWrite = !isFading;
        slot.signMat.opacity = gateAlpha;

        const hitPop = 1 + (opt.hitFlash ?? 0) * 0.95;
        const pulse = (0.97 + Math.sin(timeSec * 5.2 + side) * 0.035) * hitPop;
        slot.signMesh.scale.set(hitPop, pulse, 1);

        const key = `${g.id}_${side}_${opt.labelTop}_${opt.labelBottom}_${opt.positive}_${opt.chargeHits ?? 0}`;
        if (slot.boundKey !== key) {
          slot.boundKey = key;
          drawCarvedGateSignCanvas(slot.signCtx, opt);
          slot.signTex.needsUpdate = true;
        }
      };

      if (!g.leftTriggered) bindPortal(g.left, -1);
      if (!g.rightTriggered) bindPortal(g.right, 1);
    }
    for (let i = gateIdx; i < gatePool.length; i++) {
      gatePool[i].root.visible = false;
    }

    // 5b. Sync Collectible Spinning Golden Carrot Gems along Bridge Lanes
    let visiblePickups = 0;
    for (let i = 0; i < pickups.length && visiblePickups < maxPickups; i++) {
      const p = pickups[i];
      if (p.collected) continue;
      const px = simToWorldX(p.u);
      const pz = simToWorldZ(p.z);
      const bob = Math.sin(timeSec * 5.5 + p.phase) * 0.16;
      const sc = p.kind === 'fever' ? 1.2 : 0.95;

      _dummy.position.set(px, bob, pz);
      _dummy.rotation.set(0, timeSec * 3.2 + p.phase, 0);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      pickupMesh.setMatrixAt(visiblePickups, _dummy.matrix);
      pickupMesh.setColorAt(visiblePickups, _color.setHex(p.kind === 'fever' ? 0x54f2ff : 0xffb326));

      _dummy.position.set(px, 0.05, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(0.88 + Math.sin(timeSec * 6 + p.phase) * 0.14);
      _dummy.updateMatrix();
      pickupRingMesh.setMatrixAt(visiblePickups, _dummy.matrix);
      visiblePickups++;
    }
    pickupMesh.count = visiblePickups;
    pickupRingMesh.count = visiblePickups;
    if (visiblePickups > 0) {
      pickupMesh.instanceMatrix.needsUpdate = true;
      pickupRingMesh.instanceMatrix.needsUpdate = true;
      if (pickupMesh.instanceColor) pickupMesh.instanceColor.needsUpdate = true;
    }

    // 6. Sync Hero Animated-Film Gnomes (preserving per-ID recoil + playing defeat pop-tumble!)
    const activeGnomeIds = new Set<number>();
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.defeated || e.kind !== 'gnome') continue;
      activeGnomeIds.add(e.id);
      let vis = gnomeByEnemyId.get(e.id);
      if (!vis) {
        vis = gnomePool.find((slot) => slot.boundEnemyId === -1 && !slot.defeating);
        if (!vis) continue;
        vis.boundEnemyId = e.id;
        vis.recoil = 0;
        vis.prevHp = e.hp;
        vis.defeating = false;
        gnomeByEnemyId.set(e.id, vis);
      }
      const ex = simToWorldX(e.u);
      const ez = simToWorldZ(e.z);
      vis.root.visible = true;
      vis.root.position.set(ex, 0, ez);
      gnomeLastPos.set(e.id, { x: ex, z: ez, simZ: e.z });
      updatePooledHeroGnome(
        vis,
        gnomeShared,
        dt,
        timeSec,
        e.phase,
        e.hp,
        e.maxHp,
        e.hitFlash,
        isPaused,
      );
    }

    // Detect newly defeated gnomes and trigger their comedic pop-tumble animation!
    for (const [enemyId, vis] of gnomeByEnemyId.entries()) {
      if (!activeGnomeIds.has(enemyId)) {
        const last = gnomeLastPos.get(enemyId);
        gnomeByEnemyId.delete(enemyId);
        gnomeLastPos.delete(enemyId);
        vis.boundEnemyId = -1;
        // Only play pop-tumble if killed during active play before passing the player line
        if (phase === 'playing' && last && last.simZ < PLAYER_Z - 0.05) {
          vis.defeating = true;
          vis.defeatAge = 0;
          vis.defeatStartX = last.x;
          vis.defeatStartZ = last.z;
          vis.defeatVelX = (enemyId % 2 === 0 ? 1 : -1) * (1.8 + (enemyId % 3) * 0.65);
          vis.defeatSpinDir = enemyId % 2 === 0 ? 1 : -1;
        } else {
          vis.defeating = false;
          vis.root.visible = false;
        }
      }
    }

    // Advance any gnomes currently playing their defeat pop-tumble!
    for (let i = 0; i < gnomePool.length; i++) {
      const slot = gnomePool[i];
      if (slot.defeating) {
        if (phase === 'ready') {
          slot.defeating = false;
          slot.root.visible = false;
        } else {
          updatePooledHeroGnome(slot, gnomeShared, dt, timeSec, 0, 0, 1, 0, isPaused);
        }
      }
    }

    // 7. Sync Other Enemies (Mole, Brute, Barrel) + Active World Boss!
    const usedOther: Record<MinorOtherKind, number> = {
      mole: 0,
      brute: 0,
      barrel: 0,
    };
    let activeBossEntity: EnemyEntity | null = null;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.defeated || e.kind === 'gnome') continue;
      if (isBossKind(e.kind)) {
        activeBossEntity = e;
        continue;
      }
      const pool = otherEnemyPools[e.kind];
      const idx = usedOther[e.kind];
      if (idx >= pool.length) continue;
      usedOther[e.kind] = idx + 1;

      const vis = pool[idx];
      vis.root.visible = true;
      const ex = simToWorldX(e.u);
      const ez = simToWorldZ(e.z);
      vis.root.position.set(ex, 0, ez);

      if (e.kind === 'barrel') {
        vis.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 5 + e.phase)) * 0.14;
        vis.bodyGroup.rotation.y = Math.sin(timeSec * 2.5 + e.phase) * 0.24;
      } else if (e.kind === 'brute') {
        vis.bodyGroup.position.y = Math.abs(Math.sin(timeSec * 9 + e.phase)) * 0.2;
        vis.bodyGroup.rotation.z = Math.sin(timeSec * 8 + e.phase) * 0.08;
      } else {
        vis.bodyGroup.position.y = Math.sin(timeSec * 5 + e.phase) * 0.1;
        vis.bodyGroup.rotation.z = 0;
      }

      const flashing = e.hitFlash > 0;
      for (let f = 0; f < vis.flashTargets.length; f++) {
        const ft = vis.flashTargets[f];
        ft.mat.color.setHex(flashing ? 0xfff5d0 : ft.baseHex);
      }

      const showHp = e.hp < e.maxHp;
      vis.hpBarGroup.visible = showHp;
      if (showHp) {
        const pct = Math.max(0.02, Math.min(1, e.hp / Math.max(1, e.maxHp)));
        vis.hpFillMesh.scale.x = pct;
        vis.hpFillMesh.position.x = -(1 - pct) * 0.71;
        vis.hpFillMat.color.setHex(pct > 0.45 ? 0x52e068 : pct > 0.22 ? 0xffc83d : 0xff5a52);
      }
    }
    (Object.keys(otherEnemyPools) as MinorOtherKind[]).forEach((kind) => {
      const pool = otherEnemyPools[kind];
      for (let i = usedOther[kind]; i < pool.length; i++) {
        pool[i].root.visible = false;
      }
    });

    bossManager.sync({
      timeSec,
      phase,
      activeBoss: activeBossEntity,
      defeatAnim: bossDefeatAnim,
      warningZone: bossWarningZone,
      hazards: bossHazards,
      simToWorldX,
      simToWorldZ,
    });

    // 8. Sync 3D Sculpted Carrots + Leafy Crowns + Short Glowing Motion Trails
    const shotCount = Math.min(maxShots, shots.length);
    for (let i = 0; i < shotCount; i++) {
      const s = shots[i];
      const sx = simToWorldX(s.u);
      const sz = simToWorldZ(s.z);
      const sc = s.golden ? 1.2 : 1.05;
      _dummy.position.set(sx, 0.92, sz);
      _dummy.rotation.set(0, -s.vu * 0.35, timeSec * 13 + i);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      shotBodyMesh.setMatrixAt(i, _dummy.matrix);
      shotLeafMesh.setMatrixAt(i, _dummy.matrix);
      shotBodyMesh.setColorAt(i, _color.setHex(s.golden ? 0xffd54a : 0xff7e26));

      // Non-spinning smooth trailing speed cone right behind the carrot
      _dummy.rotation.set(0, -s.vu * 0.35, 0);
      _dummy.scale.set(sc * 0.95, sc * 0.95, sc * 1.05);
      _dummy.updateMatrix();
      shotTrailMesh.setMatrixAt(i, _dummy.matrix);
      shotTrailMesh.setColorAt(i, _color.setHex(s.golden ? 0xfff094 : 0xffbe63));
    }
    shotBodyMesh.count = shotCount;
    shotLeafMesh.count = shotCount;
    shotTrailMesh.count = shotCount;
    if (shotCount > 0) {
      shotBodyMesh.instanceMatrix.needsUpdate = true;
      shotLeafMesh.instanceMatrix.needsUpdate = true;
      shotTrailMesh.instanceMatrix.needsUpdate = true;
      if (shotBodyMesh.instanceColor) shotBodyMesh.instanceColor.needsUpdate = true;
      if (shotTrailMesh.instanceColor) shotTrailMesh.instanceColor.needsUpdate = true;
    }

    // 9. Consume Burst Events & Step Juicy 3D Impact Splash Droplets + Rings
    while (pendingBursts.length > 0) {
      const ev = pendingBursts.pop();
      if (ev) spawn3DBurst(ev);
    }

    let visibleSparks = 0;
    for (let i = 0; i < maxSparks; i++) {
      const sp = sparks[i];
      if (!sp.active) continue;
      if (!isPaused) {
        sp.age += dt;
        if (sp.age >= sp.maxAge) {
          sp.active = false;
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        sp.vy -= 14.5 * dt;
        if (sp.y < 0.08) {
          sp.y = 0.08;
          sp.vy *= -0.35;
        }
      }
      const alpha = Math.max(0.01, 1 - sp.age / sp.maxAge);
      _dummy.position.set(sp.x, sp.y, sp.z);
      _dummy.rotation.set(sp.age * 7, sp.age * 5, 0);
      _dummy.scale.setScalar(sp.size * alpha);
      _dummy.updateMatrix();
      sparkMesh.setMatrixAt(visibleSparks, _dummy.matrix);
      sparkMesh.setColorAt(visibleSparks, sp.color);
      visibleSparks++;
    }
    sparkMesh.count = visibleSparks;
    if (visibleSparks > 0) {
      sparkMesh.instanceMatrix.needsUpdate = true;
      if (sparkMesh.instanceColor) sparkMesh.instanceColor.needsUpdate = true;
    }

    let visibleRings = 0;
    for (let i = 0; i < maxRings; i++) {
      const rg = rings[i];
      if (!rg.active) continue;
      if (!isPaused) {
        rg.age += dt;
        if (rg.age >= rg.maxAge) {
          rg.active = false;
          continue;
        }
      }
      const t = rg.age / rg.maxAge;
      _dummy.position.set(rg.x, rg.y, rg.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(0.65 + t * 2.4);
      _dummy.updateMatrix();
      ringMesh.setMatrixAt(visibleRings, _dummy.matrix);
      ringMesh.setColorAt(visibleRings, rg.color);
      visibleRings++;
    }
    ringMesh.count = visibleRings;
    if (visibleRings > 0) {
      ringMesh.instanceMatrix.needsUpdate = true;
      if (ringMesh.instanceColor) ringMesh.instanceColor.needsUpdate = true;
    }
  };

  const dispose = () => {
    leaderRig.dispose();
    texBundle.dispose();
    gnomeShared.dispose();
    bossManager.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    scene,
    leaderRig,
    syncFromSimulation,
    dispose,
  };
}
