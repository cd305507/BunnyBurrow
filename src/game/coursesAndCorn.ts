import * as THREE from 'three';
import type { ActiveFarmMiniGameHud } from './farmMiniGames';
import {
  CORNFIELD_ZONE,
  getTerrainHeight,
  HORSE_ARENA_ZONE,
} from './worldData';

export type JumpExecutionGrade = 'PERFECT' | 'GREAT' | 'CLEAN' | 'RUBBED';

export interface JumpBreakdownEntry {
  jumpNumber: number;
  jumpName: string;
  grade: JumpExecutionGrade;
  points: number;
  faults: number;
  heightM: number;
  centeredPct: number;
}

export interface JudgeScoreEntry {
  name: string;
  role: string;
  coatColor: string;
  accentColor: string;
  score: number; // out of 10 (e.g. 9.5)
  comment: string;
}

export interface HorseScorecardResult {
  totalJumps: number;
  cleanJumps: number;
  perfectJumps: number;
  faults: number;
  elapsedSec: number;
  parTimeSec: number;
  avgClearHeight: number;
  totalScore: number;
  ribbon: string;
  ribbonColor: string;
  judges: JudgeScoreEntry[];
  jumpBreakdown: JumpBreakdownEntry[];
  xpReward: number;
  carrotReward: number;
  goldenCarrotReward: number;
  isNewBest: boolean;
}

export interface TractorCourseResult {
  gatesCleared: number;
  totalGates: number;
  cornHarvested: number;
  elapsedSec: number;
  won: boolean;
  xpReward: number;
  carrotReward: number;
  goldenCarrotReward: number;
  isNewBest: boolean;
}

export interface CornHarvestEvent {
  count: number;
  positions: Array<{ x: number; y: number; z: number }>;
}

export interface HorseJumpEvent {
  jumpIndex: number;
  jumpName: string;
  grade: JumpExecutionGrade;
  points: number;
  runningScore: number;
  clean: boolean;
  heightAboveGround: number;
  centeredPct: number;
  judgeScores: [number, number, number];
}

export type ActiveCourseKind = 'horse_jumping' | 'tractor_course' | null;

// Entrance signpost placed cleanly beside the straight north corral-to-arena approach
export const HORSE_ARENA_SIGN_POS = {
  x: HORSE_ARENA_ZONE.x - 19.5,
  z: HORSE_ARENA_ZONE.z + HORSE_ARENA_ZONE.halfD + 0.8,
};

// Spawn aligned directly with the wide-open approach to Jump 1
export const HORSE_ARENA_START_POS = {
  x: HORSE_ARENA_ZONE.x - 18.0,
  z: HORSE_ARENA_ZONE.z + 11.5,
  yaw: Math.PI, // facing straight north (-Z) toward Jump 1
};

export const TRACTOR_COURSE_SIGN_POS = {
  x: CORNFIELD_ZONE.x - 6.0,
  z: CORNFIELD_ZONE.z - CORNFIELD_ZONE.halfD - 1.8,
};

export const TRACTOR_COURSE_START_POS = {
  x: CORNFIELD_ZONE.x,
  z: CORNFIELD_ZONE.z - CORNFIELD_ZONE.halfD + 2.5,
  yaw: 0, // facing straight south (+Z) into the dense Golden Cornfield
};

interface CornStalk {
  index: number;
  x: number;
  z: number;
  baseY: number;
  rotY: number;
  scale: number;
  harvested: boolean;
  growFactor: number; // 0.01 (stubble) -> 1 (full golden stalk)
  regrowTimer: number;
}

interface JumpDef {
  id: string;
  name: string;
  kind: 'cross' | 'vertical' | 'oxer' | 'wall' | 'water' | 'brush' | 'finale';
  x: number;
  z: number;
  yaw: number; // normal direction is (sin(yaw), cos(yaw))
  halfSpan: number;
  primaryColor: number;
  secondaryColor: number;
}

interface JumpRuntime extends JumpDef {
  group: THREE.Group;
  railsGroup: THREE.Group;
  markerRing: THREE.Mesh;
  markerArrow: THREE.Mesh;
  wobbleTimer: number;
  groundY: number;
}

interface TractorGateDef {
  x: number;
  z: number;
  yaw: number;
  halfWidth: number;
}

interface TractorGateRuntime extends TractorGateDef {
  group: THREE.Group;
  archMat: THREE.MeshStandardMaterial;
  markerRing: THREE.Mesh;
  beacon: THREE.Mesh;
  groundY: number;
}

interface JudgeActor {
  name: string;
  role: string;
  coatHex: string;
  accentHex: string;
  group: THREE.Group;
  armGroup: THREE.Group;
  paddleMesh: THREE.Mesh;
  paddleRaise: number;
  paddleTarget: number;
  paddleTimer: number;
  currentScore: number;
}

// 7 generously spaced equestrian jumps around the enlarged 52x36m arena!
// Every jump has wide 6.2–7.0m spans & long 14–18m smooth approach lanes for easy steering.
const JUMP_DEFS: JumpDef[] = [
  {
    id: 'jump_1_cross',
    name: 'Cross-Rail Opener',
    kind: 'cross',
    x: HORSE_ARENA_ZONE.x - 18.0,
    z: HORSE_ARENA_ZONE.z + 1.5,
    yaw: Math.PI,
    halfSpan: 3.2,
    primaryColor: 0xf07b32,
    secondaryColor: 0xfff8eb,
  },
  {
    id: 'jump_2_vertical',
    name: 'Meadow Vertical',
    kind: 'vertical',
    x: HORSE_ARENA_ZONE.x - 12.5,
    z: HORSE_ARENA_ZONE.z - 11.0,
    yaw: Math.PI * 0.5,
    halfSpan: 3.2,
    primaryColor: 0x26925c,
    secondaryColor: 0xfffaf0,
  },
  {
    id: 'jump_3_oxer',
    name: 'Buttercup Oxer',
    kind: 'oxer',
    x: HORSE_ARENA_ZONE.x + 5.5,
    z: HORSE_ARENA_ZONE.z - 11.0,
    yaw: Math.PI * 0.5,
    halfSpan: 3.35,
    primaryColor: 0xebb126,
    secondaryColor: 0xfffcf2,
  },
  {
    id: 'jump_4_wall',
    name: 'Cottage Stone Wall',
    kind: 'wall',
    x: HORSE_ARENA_ZONE.x + 18.0,
    z: HORSE_ARENA_ZONE.z - 2.0,
    yaw: 0,
    halfSpan: 3.25,
    primaryColor: 0x9aa2a6,
    secondaryColor: 0xe6d8c3,
  },
  {
    id: 'jump_5_water',
    name: 'Blue Brook Water-Tray',
    kind: 'water',
    x: HORSE_ARENA_ZONE.x + 11.0,
    z: HORSE_ARENA_ZONE.z + 10.5,
    yaw: -Math.PI * 0.5,
    halfSpan: 3.35,
    primaryColor: 0x3ea8e6,
    secondaryColor: 0xffffff,
  },
  {
    id: 'jump_6_brush',
    name: 'Blossom Brush Box',
    kind: 'brush',
    x: HORSE_ARENA_ZONE.x - 6.0,
    z: HORSE_ARENA_ZONE.z + 10.5,
    yaw: -Math.PI * 0.5,
    halfSpan: 3.25,
    primaryColor: 0x3c8f4f,
    secondaryColor: 0xf7a8c2,
  },
  {
    id: 'jump_7_finale',
    name: 'Grand Champion Finale',
    kind: 'finale',
    x: HORSE_ARENA_ZONE.x + 0.0,
    z: HORSE_ARENA_ZONE.z - 0.5,
    yaw: Math.PI,
    halfSpan: 3.55,
    primaryColor: 0xd93c36,
    secondaryColor: 0xfff8e6,
  },
];

// 12 wide slalom gates weaving across the expanded 48x44m Golden Cornfield!
const TRACTOR_GATE_DEFS: TractorGateDef[] = [
  { x: CORNFIELD_ZONE.x, z: CORNFIELD_ZONE.z - 13.5, yaw: 0, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x - 9.5, z: CORNFIELD_ZONE.z - 7.0, yaw: -0.35, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x - 15.0, z: CORNFIELD_ZONE.z + 2.5, yaw: 0.15, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x - 12.0, z: CORNFIELD_ZONE.z + 13.0, yaw: 0.65, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x - 1.5, z: CORNFIELD_ZONE.z + 16.0, yaw: Math.PI * 0.5, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x + 9.5, z: CORNFIELD_ZONE.z + 14.5, yaw: Math.PI * 0.72, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x + 15.5, z: CORNFIELD_ZONE.z + 6.0, yaw: Math.PI, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x + 14.5, z: CORNFIELD_ZONE.z - 5.5, yaw: Math.PI, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x + 9.0, z: CORNFIELD_ZONE.z - 14.5, yaw: -Math.PI * 0.6, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x - 2.0, z: CORNFIELD_ZONE.z - 2.5, yaw: 0.25, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x + 6.0, z: CORNFIELD_ZONE.z + 5.5, yaw: -0.45, halfWidth: 3.6 },
  { x: CORNFIELD_ZONE.x, z: CORNFIELD_ZONE.z + 1.5, yaw: Math.PI, halfWidth: 3.8 },
];

function createSignTexture(title: string, subtitle: string, accent: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff9ec';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    ctx.fillStyle = '#2d1f14';
    ctx.font = '800 44px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, canvas.width / 2, 74);
    ctx.fillStyle = accent;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, canvas.width / 2, 130);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPaddleTexture(score: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const isHigh = score >= 9;
    const isMid = score >= 7 && score < 9;
    ctx.fillStyle = isHigh ? '#fef7dc' : isMid ? '#f4faf6' : '#fff0eb';
    ctx.fillRect(0, 0, 160, 160);
    ctx.strokeStyle = isHigh ? '#d98a18' : isMid ? '#2f8c56' : '#cc4d2e';
    ctx.lineWidth = 14;
    ctx.strokeRect(8, 8, 144, 144);
    ctx.fillStyle = isHigh ? '#b56804' : isMid ? '#1f6a3e' : '#a8341a';
    ctx.font = '900 84px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(score), 80, 84);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredBannerTexture(colorA: string, colorB: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sq = 32;
    for (let y = 0; y < 2; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
        ctx.fillRect(x * sq, y * sq, sq, sq);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStripedPoleMaterial(hexA: number, hexB: number): THREE.MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const colA = `#${hexA.toString(16).padStart(6, '0')}`;
    const colB = `#${hexB.toString(16).padStart(6, '0')}`;
    for (let i = 0; i < 8; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? colA : colB;
      ctx.fillRect(i * 32, 0, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.48 });
}

export interface CoursesAndCornSystem {
  group: THREE.Group;
  isCourseActive: () => boolean;
  getActiveCourseKind: () => ActiveCourseKind;
  startHorseJumping: () => void;
  startTractorCourse: () => void;
  cancelCourse: () => void;
  regrowAllCorn: () => number;
  getHud: () => ActiveFarmMiniGameHud | null;
  getNearestTarget: (pos: THREE.Vector3) => { x: number; z: number; label: string } | null;
  harvestCornAt: (
    x: number,
    z: number,
    yaw: number,
    speed: number,
    time: number,
  ) => CornHarvestEvent;
  update: (
    time: number,
    dt: number,
    horse: {
      active: boolean;
      x: number;
      y: number;
      z: number;
      grounded: boolean;
      speed: number;
    },
    tractor: {
      active: boolean;
      x: number;
      z: number;
      speed: number;
    },
    callbacks: {
      onHorseJump?: (ev: HorseJumpEvent) => void;
      onHorseCourseFinish?: (res: HorseScorecardResult) => void;
      onTractorGate?: (cleared: number, total: number) => void;
      onTractorCourseFinish?: (res: TractorCourseResult) => void;
    },
  ) => void;
  dispose: () => void;
}

export function createCoursesAndCornSystem(): CoursesAndCornSystem {
  const group = new THREE.Group();
  group.name = 'courses_and_corn';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(obj: T): T => {
    disposables.push(obj);
    return obj;
  };

  // Shared materials
  const whiteWoodMat = track(new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.56 }));
  const warmWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.72 }));
  const darkWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.8 }));
  const goldMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf7be3b,
      emissive: 0xd98a18,
      emissiveIntensity: 0.32,
      roughness: 0.34,
    }),
  );
  const soilMat = track(new THREE.MeshStandardMaterial({ color: 0x6e4b2a, roughness: 0.94 }));
  const furrowMat = track(new THREE.MeshStandardMaterial({ color: 0x583a1f, roughness: 0.96 }));
  const sandMat = track(new THREE.MeshStandardMaterial({ color: 0xe6cfa4, roughness: 0.95 }));
  const turfTrimMat = track(new THREE.MeshStandardMaterial({ color: 0x76b852, roughness: 0.88 }));
  const hayMat = track(new THREE.MeshStandardMaterial({ color: 0xdfba4e, roughness: 0.9 }));
  const barrelRedMat = track(new THREE.MeshStandardMaterial({ color: 0xc93b32, roughness: 0.52 }));
  const creamMat = track(new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.58 }));
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x9aa3a8, roughness: 0.85 }));
  const blueWaterMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3eb2f0,
      roughness: 0.16,
      metalness: 0.12,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const bushMat = track(new THREE.MeshStandardMaterial({ color: 0x3a8448, roughness: 0.86 }));
  const blossomPinkMat = track(new THREE.MeshStandardMaterial({ color: 0xf8a7c3, roughness: 0.65 }));

  const createSignpost = (
    x: number,
    z: number,
    rotY: number,
    title: string,
    subtitle: string,
    accentHex: string,
  ): THREE.Group => {
    const sg = new THREE.Group();
    const gy = getTerrainHeight(x, z);
    sg.position.set(x, gy, z);
    sg.rotation.y = rotY;

    const postGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 2.5, 8));
    const pL = new THREE.Mesh(postGeo, darkWoodMat);
    pL.position.set(-1.15, 1.25, 0);
    pL.castShadow = true;
    const pR = new THREE.Mesh(postGeo, darkWoodMat);
    pR.position.set(1.15, 1.25, 0);
    pR.castShadow = true;

    const boardGeo = track(new THREE.BoxGeometry(2.85, 1.08, 0.14));
    const signTex = track(createSignTexture(title, subtitle, accentHex));
    const faceMat = track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }));
    const board = new THREE.Mesh(boardGeo, [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      faceMat,
      faceMat,
    ]);
    board.position.set(0, 2.15, 0);
    board.castShadow = true;

    const capGeo = track(new THREE.BoxGeometry(3.05, 0.14, 0.24));
    const cap = new THREE.Mesh(capGeo, warmWoodMat);
    cap.position.set(0, 2.74, 0);

    sg.add(pL, pR, board, cap);
    return sg;
  };

  // =========================================================================
  // 1. EXPANDED DENSE 48x44m GOLDEN CORNFIELD (0 OVERLAP WITH POND!)
  // =========================================================================
  const cornGroup = new THREE.Group();
  cornGroup.name = 'golden_cornfield';
  group.add(cornGroup);

  const soilW = CORNFIELD_ZONE.halfW * 2 - 1.2;
  const soilD = CORNFIELD_ZONE.halfD * 2 - 1.2;

  const soilGeo = track(new THREE.PlaneGeometry(soilW, soilD, 22, 20));
  soilGeo.rotateX(-Math.PI / 2);
  const soilPosAttr = soilGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < soilPosAttr.count; i += 1) {
    const wx = CORNFIELD_ZONE.x + soilPosAttr.getX(i);
    const wz = CORNFIELD_ZONE.z + soilPosAttr.getZ(i);
    soilPosAttr.setY(i, getTerrainHeight(wx, wz) + 0.055);
  }
  soilGeo.computeVertexNormals();
  const soilMesh = new THREE.Mesh(soilGeo, soilMat);
  soilMesh.position.set(CORNFIELD_ZONE.x, 0, CORNFIELD_ZONE.z);
  soilMesh.receiveShadow = true;
  cornGroup.add(soilMesh);

  // Outer perimeter wooden posts along east/west flanks (open north/south staging lanes!)
  const cornPostGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 1.08, 8));
  const cornRailGeo = track(new THREE.BoxGeometry(4.5, 0.1, 0.08));
  for (const sx of [-1, 1]) {
    for (let z = -CORNFIELD_ZONE.halfD + 2; z <= CORNFIELD_ZONE.halfD - 2; z += 5.0) {
      const wx = CORNFIELD_ZONE.x + sx * (CORNFIELD_ZONE.halfW - 0.5);
      const wz = CORNFIELD_ZONE.z + z;
      const post = new THREE.Mesh(cornPostGeo, warmWoodMat);
      post.position.set(wx, getTerrainHeight(wx, wz) + 0.52, wz);
      post.castShadow = true;
      cornGroup.add(post);
    }
    for (let z = -CORNFIELD_ZONE.halfD + 4.5; z <= CORNFIELD_ZONE.halfD - 4.5; z += 5.0) {
      const wx = CORNFIELD_ZONE.x + sx * (CORNFIELD_ZONE.halfW - 0.5);
      const wz = CORNFIELD_ZONE.z + z;
      const rail = new THREE.Mesh(cornRailGeo, darkWoodMat);
      rail.rotation.y = Math.PI / 2;
      rail.position.set(wx, getTerrainHeight(wx, wz) + 0.72, wz);
      cornGroup.add(rail);
    }
  }

  // Dense soil furrow strips
  const furrowGeo = track(new THREE.BoxGeometry(0.85, 0.05, soilD - 4.0));
  for (let rx = -20.5; rx <= 20.5; rx += 2.25) {
    const wx = CORNFIELD_ZONE.x + rx;
    const f = new THREE.Mesh(furrowGeo, furrowMat);
    f.position.set(wx, getTerrainHeight(wx, CORNFIELD_ZONE.z) + 0.06, CORNFIELD_ZONE.z);
    f.receiveShadow = true;
    cornGroup.add(f);
  }

  // Pack ~460 lush golden corn stalks in dense tall rows!
  const cornStalks: CornStalk[] = [];
  for (let rowX = -20.25; rowX <= 20.25; rowX += 2.25) {
    for (let colZ = -18.0; colZ <= 18.0; colZ += 1.48) {
      // Small clear launch pad where tractor parks at north entrance
      if (Math.abs(rowX) < 3.4 && colZ < -14.5) continue;
      const wx = CORNFIELD_ZONE.x + rowX + Math.sin(rowX * 2.9 + colZ * 1.1) * 0.14;
      const wz = CORNFIELD_ZONE.z + colZ + Math.cos(colZ * 2.1 + rowX * 0.8) * 0.12;
      cornStalks.push({
        index: cornStalks.length,
        x: wx,
        z: wz,
        baseY: getTerrainHeight(wx, wz),
        rotY: (rowX * 1.7 + colZ * 0.9) % (Math.PI * 2),
        scale: 0.95 + Math.abs(Math.sin(wx * 0.65 + wz * 0.55)) * 0.25,
        harvested: false,
        growFactor: 1,
        regrowTimer: 0,
      });
    }
  }

  const stalkCount = cornStalks.length;

  // Procedural Canvas kernel-row texture for plump golden corn cobs
  const cobCanvas = document.createElement('canvas');
  cobCanvas.width = 128;
  cobCanvas.height = 128;
  const cctx = cobCanvas.getContext('2d');
  if (cctx) {
    cctx.fillStyle = '#d99316';
    cctx.fillRect(0, 0, 128, 128);
    const cols = 10;
    const rows = 14;
    const cw = 128 / cols;
    const rh = 128 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const kx = c * cw + cw * 0.5;
        const ky = r * rh + rh * 0.5;
        const shade = ((r * 7 + c * 13) % 5) * 6;
        cctx.fillStyle = `rgb(${252 - shade}, ${212 - shade}, ${54 + Math.floor(shade * 0.6)})`;
        cctx.beginPath();
        cctx.ellipse(kx, ky, cw * 0.42, rh * 0.42, 0, 0, Math.PI * 2);
        cctx.fill();
        cctx.fillStyle = 'rgba(255, 250, 210, 0.55)';
        cctx.beginPath();
        cctx.ellipse(kx - cw * 0.12, ky - rh * 0.12, cw * 0.16, rh * 0.14, 0, 0, Math.PI * 2);
        cctx.fill();
      }
    }
    // Delicate golden silk tuft hint near the cob tip
    cctx.fillStyle = 'rgba(235, 194, 96, 0.55)';
    cctx.fillRect(0, 0, 128, 12);
  }
  const cobTex = track(new THREE.CanvasTexture(cobCanvas));
  cobTex.colorSpace = THREE.SRGBColorSpace;
  cobTex.wrapS = THREE.RepeatWrapping;
  cobTex.wrapT = THREE.ClampToEdgeWrapping;

  // Curved arching corn frond leaf geometry (organic drooping blade with V-crease)
  const makeArchingLeafGeo = (len: number, width: number) => {
    const geo = new THREE.PlaneGeometry(len, width, 6, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      // Shift pivot to base (x = 0 -> tip x = len)
      const u = (lx + len * 0.5) / len; // 0 at stalk, 1 at tip
      const taper = Math.sin(Math.min(1, u * 0.92 + 0.08) * Math.PI);
      const archY = Math.sin(u * Math.PI * 0.78) * 0.24 - u * u * 0.34;
      const vFold = Math.abs(ly) * 0.18;
      pos.setXYZ(i, u * len, archY + vFold, ly * (0.35 + 0.65 * taper));
    }
    geo.computeVertexNormals();
    return track(geo);
  };

  // Segmented tapered green stalk
  const stalkGeo = track(new THREE.CylinderGeometry(0.052, 0.115, 2.24, 7, 3));
  stalkGeo.translate(0, 1.12, 0);
  const stalkMat = track(new THREE.MeshStandardMaterial({ color: 0x5aa636, roughness: 0.78 }));
  const stalkMesh = new THREE.InstancedMesh(stalkGeo, stalkMat, stalkCount);
  stalkMesh.castShadow = true;
  stalkMesh.receiveShadow = true;
  stalkMesh.frustumCulled = false;

  // Dual layered curved arching corn leaves (4 lush blades per stalk via 2 opposing pairs)
  const leafBladeA = makeArchingLeafGeo(0.92, 0.24);
  const leafBladeB = makeArchingLeafGeo(0.76, 0.2);
  const leafMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x6eb83e,
      roughness: 0.72,
      side: THREE.DoubleSide,
    }),
  );
  const leafUpperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x82c94b,
      roughness: 0.68,
      side: THREE.DoubleSide,
    }),
  );
  const leafLowerMesh = new THREE.InstancedMesh(leafBladeA, leafMat, stalkCount * 2);
  const leafUpperMesh = new THREE.InstancedMesh(leafBladeB, leafUpperMat, stalkCount * 2);
  leafLowerMesh.frustumCulled = false;
  leafUpperMesh.frustumCulled = false;

  // Plump golden kernel-textured corn cob
  const cobGeo = track(new THREE.CapsuleGeometry(0.135, 0.42, 6, 10));
  const cobMat = track(
    new THREE.MeshStandardMaterial({
      map: cobTex,
      color: 0xffffff,
      emissive: 0x8f6206,
      emissiveIntensity: 0.14,
      roughness: 0.42,
    }),
  );
  const cobMesh = new THREE.InstancedMesh(cobGeo, cobMat, stalkCount);
  cobMesh.frustumCulled = false;

  // Pale-green leafy husk cup hugging the base of each golden cob
  const huskGeo = track(new THREE.CylinderGeometry(0.165, 0.11, 0.34, 7, 1, true));
  const huskMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa4d162,
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
  );
  const huskMesh = new THREE.InstancedMesh(huskGeo, huskMat, stalkCount);
  huskMesh.frustumCulled = false;

  // Feathery golden-tan corn tassel crowning each stalk top
  const tasselGeo = track(new THREE.ConeGeometry(0.15, 0.46, 6));
  tasselGeo.translate(0, 0.23, 0);
  const tasselMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6c465,
      emissive: 0x7a5c14,
      emissiveIntensity: 0.1,
      roughness: 0.82,
    }),
  );
  const tasselMesh = new THREE.InstancedMesh(tasselGeo, tasselMat, stalkCount);
  tasselMesh.frustumCulled = false;

  // Harvested golden stubble
  const stubbleGeo = track(new THREE.CylinderGeometry(0.085, 0.11, 0.24, 6));
  stubbleGeo.translate(0, 0.12, 0);
  const stubbleMat = track(new THREE.MeshStandardMaterial({ color: 0xc9a84a, roughness: 0.9 }));
  const stubbleMesh = new THREE.InstancedMesh(stubbleGeo, stubbleMat, stalkCount);
  stubbleMesh.frustumCulled = false;

  cornGroup.add(
    stalkMesh,
    leafLowerMesh,
    leafUpperMesh,
    cobMesh,
    huskMesh,
    tasselMesh,
    stubbleMesh,
  );

  // Subtle organic per-stalk color variation so the golden field feels alive
  const _tintCol = new THREE.Color();
  for (let i = 0; i < cornStalks.length; i++) {
    const hShift = ((i * 37) % 11) / 11;
    _tintCol.setHSL(0.25 + (hShift - 0.5) * 0.035, 0.52, 0.44 + (hShift - 0.5) * 0.06);
    stalkMesh.setColorAt(i, _tintCol);
    _tintCol.setHSL(0.12 + (hShift - 0.5) * 0.02, 0.78, 0.58 + (hShift - 0.5) * 0.06);
    tasselMesh.setColorAt(i, _tintCol);
  }
  if (stalkMesh.instanceColor) stalkMesh.instanceColor.needsUpdate = true;
  if (tasselMesh.instanceColor) tasselMesh.instanceColor.needsUpdate = true;

  const _dummy = new THREE.Object3D();
  const updateCornInstance = (stalk: CornStalk, sway = 0) => {
    const gf = stalk.growFactor;
    const idx2 = stalk.index * 2;
    if (gf > 0.04) {
      const sXZ = stalk.scale * (0.42 + 0.58 * gf);
      const sY = stalk.scale * gf;
      const sc = stalk.scale * gf;

      // Stalk
      _dummy.position.set(stalk.x, stalk.baseY + 0.04, stalk.z);
      _dummy.rotation.set(sway * 0.04, stalk.rotY, sway * 0.05);
      _dummy.scale.set(sXZ, sY, sXZ);
      _dummy.updateMatrix();
      stalkMesh.setMatrixAt(stalk.index, _dummy.matrix);

      // Two opposing lower arching leaves
      _dummy.position.set(stalk.x, stalk.baseY + 0.04 + 0.88 * sY, stalk.z);
      _dummy.rotation.set(0.08, stalk.rotY + 0.3, 0.14 + sway * 0.05);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      leafLowerMesh.setMatrixAt(idx2, _dummy.matrix);

      _dummy.position.set(stalk.x, stalk.baseY + 0.04 + 1.02 * sY, stalk.z);
      _dummy.rotation.set(-0.06, stalk.rotY + Math.PI + 0.45, 0.16 - sway * 0.05);
      _dummy.scale.set(sc * 0.94, sc * 0.94, sc * 0.94);
      _dummy.updateMatrix();
      leafLowerMesh.setMatrixAt(idx2 + 1, _dummy.matrix);

      // Two opposing upper arching leaves rotated ~90° for full lush canopy
      _dummy.position.set(stalk.x, stalk.baseY + 0.04 + 1.48 * sY, stalk.z);
      _dummy.rotation.set(0.1, stalk.rotY + Math.PI * 0.52, 0.22 + sway * 0.06);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      leafUpperMesh.setMatrixAt(idx2, _dummy.matrix);

      _dummy.position.set(stalk.x, stalk.baseY + 0.04 + 1.62 * sY, stalk.z);
      _dummy.rotation.set(-0.08, stalk.rotY + Math.PI * 1.54, 0.24 - sway * 0.06);
      _dummy.scale.set(sc * 0.9, sc * 0.9, sc * 0.9);
      _dummy.updateMatrix();
      leafUpperMesh.setMatrixAt(idx2 + 1, _dummy.matrix);

      // Plump kernel-textured golden cob + leafy husk cup
      const cobX = stalk.x + Math.cos(stalk.rotY) * 0.17 * gf;
      const cobY = stalk.baseY + 0.04 + 1.24 * sY;
      const cobZ = stalk.z + Math.sin(stalk.rotY) * 0.17 * gf;
      _dummy.position.set(cobX, cobY, cobZ);
      _dummy.rotation.set(0.22, stalk.rotY, -0.42);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      cobMesh.setMatrixAt(stalk.index, _dummy.matrix);

      _dummy.position.set(
        stalk.x + Math.cos(stalk.rotY) * 0.12 * gf,
        stalk.baseY + 0.04 + 1.1 * sY,
        stalk.z + Math.sin(stalk.rotY) * 0.12 * gf,
      );
      _dummy.rotation.set(0.22, stalk.rotY, -0.42);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      huskMesh.setMatrixAt(stalk.index, _dummy.matrix);

      // Feathery golden tassel crown on top of the stalk
      _dummy.position.set(stalk.x, stalk.baseY + 0.04 + 2.2 * sY, stalk.z);
      _dummy.rotation.set(sway * 0.07, stalk.rotY * 1.3, sway * 0.08);
      _dummy.scale.set(sc, sc, sc);
      _dummy.updateMatrix();
      tasselMesh.setMatrixAt(stalk.index, _dummy.matrix);
    } else {
      _dummy.position.set(stalk.x, stalk.baseY - 2, stalk.z);
      _dummy.scale.set(0.001, 0.001, 0.001);
      _dummy.updateMatrix();
      stalkMesh.setMatrixAt(stalk.index, _dummy.matrix);
      leafLowerMesh.setMatrixAt(idx2, _dummy.matrix);
      leafLowerMesh.setMatrixAt(idx2 + 1, _dummy.matrix);
      leafUpperMesh.setMatrixAt(idx2, _dummy.matrix);
      leafUpperMesh.setMatrixAt(idx2 + 1, _dummy.matrix);
      cobMesh.setMatrixAt(stalk.index, _dummy.matrix);
      huskMesh.setMatrixAt(stalk.index, _dummy.matrix);
      tasselMesh.setMatrixAt(stalk.index, _dummy.matrix);
    }

    const stubVis = stalk.harvested ? 1 : 0.001;
    _dummy.position.set(stalk.x, stalk.baseY + 0.04, stalk.z);
    _dummy.rotation.set(0, stalk.rotY, 0);
    _dummy.scale.set(stubVis, stubVis, stubVis);
    _dummy.updateMatrix();
    stubbleMesh.setMatrixAt(stalk.index, _dummy.matrix);
  };

  const flushCornMatrices = () => {
    stalkMesh.instanceMatrix.needsUpdate = true;
    leafLowerMesh.instanceMatrix.needsUpdate = true;
    leafUpperMesh.instanceMatrix.needsUpdate = true;
    cobMesh.instanceMatrix.needsUpdate = true;
    huskMesh.instanceMatrix.needsUpdate = true;
    tasselMesh.instanceMatrix.needsUpdate = true;
    stubbleMesh.instanceMatrix.needsUpdate = true;
  };

  for (const s of cornStalks) updateCornInstance(s, 0);
  flushCornMatrices();

  // Perimeter hay bales & farm barrels framing the big cornfield course (cones removed!)
  const hayGeo = track(new THREE.CylinderGeometry(0.85, 0.85, 1.35, 12));
  hayGeo.rotateZ(Math.PI / 2);
  const barrelGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 1.05, 12));

  const propPositions: Array<{ kind: 'hay' | 'barrel'; x: number; z: number; rot: number }> = [
    { kind: 'hay', x: CORNFIELD_ZONE.x - 21.8, z: CORNFIELD_ZONE.z - 16.5, rot: 0.4 },
    { kind: 'hay', x: CORNFIELD_ZONE.x + 21.8, z: CORNFIELD_ZONE.z + 16.5, rot: -0.3 },
    { kind: 'hay', x: CORNFIELD_ZONE.x + 21.8, z: CORNFIELD_ZONE.z - 16.5, rot: 0.75 },
    { kind: 'hay', x: CORNFIELD_ZONE.x - 21.8, z: CORNFIELD_ZONE.z + 16.5, rot: -0.5 },
    { kind: 'barrel', x: CORNFIELD_ZONE.x - 6.8, z: CORNFIELD_ZONE.z + 8.5, rot: 0 },
    { kind: 'barrel', x: CORNFIELD_ZONE.x + 6.8, z: CORNFIELD_ZONE.z - 8.5, rot: 0 },
  ];
  for (const pp of propPositions) {
    const gy = getTerrainHeight(pp.x, pp.z);
    if (pp.kind === 'hay') {
      const m = new THREE.Mesh(hayGeo, hayMat);
      m.position.set(pp.x, gy + 0.78, pp.z);
      m.rotation.y = pp.rot;
      m.castShadow = true;
      m.receiveShadow = true;
      cornGroup.add(m);
    } else {
      const m = new THREE.Mesh(barrelGeo, barrelRedMat);
      m.position.set(pp.x, gy + 0.54, pp.z);
      m.castShadow = true;
      cornGroup.add(m);
    }
  }

  cornGroup.add(
    createSignpost(
      TRACTOR_COURSE_SIGN_POS.x,
      TRACTOR_COURSE_SIGN_POS.z,
      0,
      'Golden Cornfield',
      '12-Gate Harvest Course',
      '#d96b14',
    ),
  );

  // 12 Tractor course glowing gates
  const gatePoleGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 3.3, 8));
  const gateBannerGeo = track(new THREE.BoxGeometry(7.2, 0.65, 0.12));
  const checkerTex = track(createCheckeredBannerTexture('#e86a17', '#fff8eb'));
  const gateRingGeo = track(new THREE.RingGeometry(2.5, 3.15, 24));
  gateRingGeo.rotateX(-Math.PI / 2);
  const gateBeaconGeo = track(new THREE.OctahedronGeometry(0.48, 0));

  const tractorGates: TractorGateRuntime[] = TRACTOR_GATE_DEFS.map((def) => {
    const gg = new THREE.Group();
    const gy = getTerrainHeight(def.x, def.z);
    gg.position.set(def.x, gy, def.z);
    gg.rotation.y = def.yaw;
    gg.visible = false;

    const archMat = track(
      new THREE.MeshStandardMaterial({
        map: checkerTex,
        emissive: 0xff9a2e,
        emissiveIntensity: 0.25,
        roughness: 0.42,
      }),
    );

    const pL = new THREE.Mesh(gatePoleGeo, whiteWoodMat);
    pL.position.set(-def.halfWidth, 1.65, 0);
    pL.castShadow = true;
    const pR = new THREE.Mesh(gatePoleGeo, whiteWoodMat);
    pR.position.set(def.halfWidth, 1.65, 0);
    pR.castShadow = true;
    const top = new THREE.Mesh(gateBannerGeo, archMat);
    top.position.set(0, 3.15, 0);

    const markerRing = new THREE.Mesh(
      gateRingGeo,
      track(
        new THREE.MeshBasicMaterial({
          color: 0xffb32c,
          transparent: true,
          opacity: 0.54,
          side: THREE.DoubleSide,
        }),
      ),
    );
    markerRing.position.y = 0.14;

    const beacon = new THREE.Mesh(gateBeaconGeo, goldMat);
    beacon.position.y = 4.35;

    gg.add(pL, pR, top, markerRing, beacon);
    cornGroup.add(gg);

    return {
      ...def,
      group: gg,
      archMat,
      markerRing,
      beacon,
      groundY: gy,
    };
  });

  // =========================================================================
  // 2. ENLARGED 52x36m HORSE SHOW-JUMPING ARENA, 7 WIDE JUMPS & 3 JUDGES
  // =========================================================================
  const arenaGroup = new THREE.Group();
  arenaGroup.name = 'horse_jumping_arena';
  group.add(arenaGroup);

  const arW = HORSE_ARENA_ZONE.halfW * 2;
  const arD = HORSE_ARENA_ZONE.halfD * 2;

  const sandGeo = track(new THREE.PlaneGeometry(arW - 0.8, arD - 0.8, 24, 18));
  sandGeo.rotateX(-Math.PI / 2);
  const sandPosAttr = sandGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sandPosAttr.count; i += 1) {
    const wx = HORSE_ARENA_ZONE.x + sandPosAttr.getX(i);
    const wz = HORSE_ARENA_ZONE.z + sandPosAttr.getZ(i);
    sandPosAttr.setY(i, getTerrainHeight(wx, wz) + 0.05);
  }
  sandGeo.computeVertexNormals();
  const sandMesh = new THREE.Mesh(sandGeo, sandMat);
  sandMesh.position.set(HORSE_ARENA_ZONE.x, 0, HORSE_ARENA_ZONE.z);
  sandMesh.receiveShadow = true;
  arenaGroup.add(sandMesh);

  // Subtle green dressage center stripe border
  const borderGeo = track(new THREE.PlaneGeometry(arW - 3.6, 0.5));
  borderGeo.rotateX(-Math.PI / 2);
  const bN = new THREE.Mesh(borderGeo, turfTrimMat);
  bN.position.set(
    HORSE_ARENA_ZONE.x,
    getTerrainHeight(HORSE_ARENA_ZONE.x, HORSE_ARENA_ZONE.z - HORSE_ARENA_ZONE.halfD + 1.4) + 0.065,
    HORSE_ARENA_ZONE.z - HORSE_ARENA_ZONE.halfD + 1.4,
  );
  arenaGroup.add(bN);

  // White equestrian post-and-rail fencing with WIDE 18m south entrance aligned directly north of Horse Corral (128,4)!
  const fencePostGeo = track(new THREE.BoxGeometry(0.22, 1.15, 0.22));
  const fenceRailGeo = track(new THREE.BoxGeometry(4.0, 0.11, 0.09));
  const addFenceSegment = (x1: number, z1: number, x2: number, z2: number) => {
    const mx = (x1 + x2) * 0.5;
    const mz = (z1 + z2) * 0.5;
    const len = Math.hypot(x2 - x1, z2 - z1);
    const ang = Math.atan2(x2 - x1, z2 - z1);
    const g = new THREE.Group();
    const gy = getTerrainHeight(mx, mz);
    g.position.set(mx, gy, mz);
    g.rotation.y = ang + Math.PI * 0.5;
    const rTop = new THREE.Mesh(fenceRailGeo, whiteWoodMat);
    rTop.scale.x = len / 4.0;
    rTop.position.y = 0.92;
    rTop.castShadow = true;
    const rMid = new THREE.Mesh(fenceRailGeo, whiteWoodMat);
    rMid.scale.x = len / 4.0;
    rMid.position.y = 0.52;
    g.add(rTop, rMid);
    arenaGroup.add(g);

    const p = new THREE.Mesh(fencePostGeo, whiteWoodMat);
    p.position.set(x1, getTerrainHeight(x1, z1) + 0.58, z1);
    p.castShadow = true;
    arenaGroup.add(p);
  };

  const hx = HORSE_ARENA_ZONE.halfW;
  const hz = HORSE_ARENA_ZONE.halfD;
  // North rail
  for (let x = -hx; x < hx; x += 6.5) {
    addFenceSegment(
      HORSE_ARENA_ZONE.x + x,
      HORSE_ARENA_ZONE.z - hz,
      HORSE_ARENA_ZONE.x + Math.min(hx, x + 6.5),
      HORSE_ARENA_ZONE.z - hz,
    );
  }
  // West & East rails
  for (let z = -hz; z < hz; z += 6) {
    addFenceSegment(
      HORSE_ARENA_ZONE.x - hx,
      HORSE_ARENA_ZONE.z + z,
      HORSE_ARENA_ZONE.x - hx,
      HORSE_ARENA_ZONE.z + Math.min(hz, z + 6),
    );
    addFenceSegment(
      HORSE_ARENA_ZONE.x + hx,
      HORSE_ARENA_ZONE.z + z,
      HORSE_ARENA_ZONE.x + hx,
      HORSE_ARENA_ZONE.z + Math.min(hz, z + 6),
    );
  }
  // South rail: WIDE OPEN from x=122..140 directly aligned straight north of Horse Corral (128,4)!
  for (let x = -5; x < hx; x += 6.2) {
    addFenceSegment(
      HORSE_ARENA_ZONE.x + x,
      HORSE_ARENA_ZONE.z + hz,
      HORSE_ARENA_ZONE.x + Math.min(hx, x + 6.2),
      HORSE_ARENA_ZONE.z + hz,
    );
  }

  // Corner flower planter boxes
  const planterGeo = track(new THREE.BoxGeometry(1.5, 0.55, 1.5));
  const flowerSphereGeo = track(new THREE.SphereGeometry(0.3, 8, 6));
  for (const [cx, cz] of [
    [-hx + 1.4, -hz + 1.4],
    [hx - 1.4, -hz + 1.4],
    [-hx + 1.4, hz - 1.4],
    [hx - 1.4, hz - 1.4],
  ]) {
    const wx = HORSE_ARENA_ZONE.x + cx;
    const wz = HORSE_ARENA_ZONE.z + cz;
    const pg = new THREE.Group();
    pg.position.set(wx, getTerrainHeight(wx, wz), wz);
    const box = new THREE.Mesh(planterGeo, warmWoodMat);
    box.position.y = 0.27;
    pg.add(box);
    for (let i = 0; i < 4; i += 1) {
      const fl = new THREE.Mesh(flowerSphereGeo, i % 2 === 0 ? blossomPinkMat : goldMat);
      fl.position.set(Math.cos(i * 1.57) * 0.36, 0.65, Math.sin(i * 1.57) * 0.36);
      pg.add(fl);
    }
    arenaGroup.add(pg);
  }

  arenaGroup.add(
    createSignpost(
      HORSE_ARENA_SIGN_POS.x,
      HORSE_ARENA_SIGN_POS.z,
      0,
      'Show-Jumping Arena',
      'Scored Jumps · 3 Judges',
      '#1e7e4c',
    ),
  );

  // Build all 7 wide, well-spaced equestrian jumps
  const wingPostGeo = track(new THREE.BoxGeometry(0.24, 1.82, 0.24));
  const wingFootGeo = track(new THREE.BoxGeometry(0.48, 0.14, 1.25));
  const capBallGeo = track(new THREE.SphereGeometry(0.18, 10, 8));
  const nextRingGeo = track(new THREE.RingGeometry(2.1, 2.75, 28));
  nextRingGeo.rotateX(-Math.PI / 2);
  const nextArrowGeo = track(new THREE.ConeGeometry(0.48, 1.0, 6));
  nextArrowGeo.rotateX(Math.PI);

  const jumps: JumpRuntime[] = JUMP_DEFS.map((def) => {
    const jg = new THREE.Group();
    const gy = getTerrainHeight(def.x, def.z);
    jg.position.set(def.x, gy, def.z);
    jg.rotation.y = def.yaw;

    const poleMat = track(createStripedPoleMaterial(def.primaryColor, def.secondaryColor));
    const accentMat = track(new THREE.MeshStandardMaterial({ color: def.primaryColor, roughness: 0.5 }));
    const spanW = def.halfSpan * 2;
    const poleGeo = track(new THREE.CylinderGeometry(0.09, 0.09, spanW - 0.1, 10));
    poleGeo.rotateZ(Math.PI / 2);

    for (const side of [-1, 1]) {
      const sx = side * def.halfSpan;
      const post = new THREE.Mesh(wingPostGeo, whiteWoodMat);
      post.position.set(sx, 0.91, 0);
      post.castShadow = true;
      const foot = new THREE.Mesh(wingFootGeo, whiteWoodMat);
      foot.position.set(sx, 0.07, 0);
      const ball = new THREE.Mesh(capBallGeo, accentMat);
      ball.position.set(sx, 1.9, 0);
      jg.add(post, foot, ball);
    }

    const railsGroup = new THREE.Group();
    jg.add(railsGroup);

    if (def.kind === 'cross') {
      const p1 = new THREE.Mesh(poleGeo, poleMat);
      p1.position.set(0, 0.82, 0);
      p1.rotation.z = 0.2;
      p1.castShadow = true;
      const p2 = new THREE.Mesh(poleGeo, poleMat);
      p2.position.set(0, 0.82, 0);
      p2.rotation.z = -0.2;
      p2.castShadow = true;
      railsGroup.add(p1, p2);
    } else if (def.kind === 'oxer') {
      for (const dz of [-0.45, 0.45]) {
        const topP = new THREE.Mesh(poleGeo, poleMat);
        topP.position.set(0, 1.15, dz);
        topP.castShadow = true;
        const lowP = new THREE.Mesh(poleGeo, poleMat);
        lowP.position.set(0, 0.62, dz);
        railsGroup.add(topP, lowP);
      }
    } else if (def.kind === 'wall') {
      const wallBox = new THREE.Mesh(
        track(new THREE.BoxGeometry(spanW - 0.15, 0.9, 0.42)),
        stoneMat,
      );
      wallBox.position.set(0, 0.45, 0);
      wallBox.castShadow = true;
      const coping = new THREE.Mesh(
        track(new THREE.BoxGeometry(spanW - 0.08, 0.14, 0.54)),
        creamMat,
      );
      coping.position.set(0, 0.95, 0);
      railsGroup.add(wallBox, coping);
    } else if (def.kind === 'water') {
      const trayFrame = new THREE.Mesh(
        track(new THREE.BoxGeometry(spanW - 0.1, 0.12, 1.65)),
        whiteWoodMat,
      );
      trayFrame.position.set(0, 0.06, 0);
      const waterSurface = new THREE.Mesh(
        track(new THREE.PlaneGeometry(spanW - 0.35, 1.42)),
        blueWaterMat,
      );
      waterSurface.rotation.x = -Math.PI / 2;
      waterSurface.position.set(0, 0.13, 0);
      const topP = new THREE.Mesh(poleGeo, poleMat);
      topP.position.set(0, 1.05, 0);
      topP.castShadow = true;
      jg.add(trayFrame, waterSurface);
      railsGroup.add(topP);
    } else if (def.kind === 'brush') {
      const box = new THREE.Mesh(
        track(new THREE.BoxGeometry(spanW - 0.16, 0.68, 0.55)),
        bushMat,
      );
      box.position.set(0, 0.34, 0);
      box.castShadow = true;
      const topP = new THREE.Mesh(poleGeo, poleMat);
      topP.position.set(0, 1.1, 0);
      topP.castShadow = true;
      railsGroup.add(box, topP);
      for (let bx = -2.2; bx <= 2.2; bx += 0.88) {
        const fl = new THREE.Mesh(flowerSphereGeo, blossomPinkMat);
        fl.scale.setScalar(0.65);
        fl.position.set(bx, 0.72, 0.25);
        railsGroup.add(fl);
      }
    } else {
      const heights = def.kind === 'finale' ? [0.46, 0.86, 1.22] : [0.58, 1.08];
      for (const h of heights) {
        const p = new THREE.Mesh(poleGeo, poleMat);
        p.position.set(0, h, 0);
        p.castShadow = true;
        railsGroup.add(p);
      }
    }

    const markerRing = new THREE.Mesh(
      nextRingGeo,
      track(
        new THREE.MeshBasicMaterial({
          color: 0xf7be3b,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        }),
      ),
    );
    markerRing.position.set(0, 0.14, 0);
    markerRing.visible = false;

    const markerArrow = new THREE.Mesh(nextArrowGeo, goldMat);
    markerArrow.position.set(0, 3.25, 0);
    markerArrow.visible = false;

    jg.add(markerRing, markerArrow);
    arenaGroup.add(jg);

    return {
      ...def,
      group: jg,
      railsGroup,
      markerRing,
      markerArrow,
      wobbleTimer: 0,
      groundY: gy,
    };
  });

  // =========================================================================
  // 3. RAISED JUDGES' BOOTH WITH 3 BUNNY JUDGES & ANIMATED SCORE PADDLES
  // =========================================================================
  const boothX = HORSE_ARENA_ZONE.x;
  const boothZ = HORSE_ARENA_ZONE.z - HORSE_ARENA_ZONE.halfD - 2.6;
  const boothY = getTerrainHeight(boothX, boothZ);
  const boothGroup = new THREE.Group();
  boothGroup.position.set(boothX, boothY, boothZ);
  arenaGroup.add(boothGroup);

  const deck = new THREE.Mesh(track(new THREE.BoxGeometry(10.0, 1.15, 3.6)), warmWoodMat);
  deck.position.set(0, 0.58, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  boothGroup.add(deck);

  const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 3.0, 0.25)), creamMat);
  backWall.position.set(0, 2.55, -1.5);
  backWall.castShadow = true;
  const boothPostGeo = track(new THREE.CylinderGeometry(0.11, 0.12, 3.05, 8));
  for (const px of [-4.6, 4.6]) {
    const p = new THREE.Mesh(boothPostGeo, darkWoodMat);
    p.position.set(px, 2.65, 1.45);
    p.castShadow = true;
    boothGroup.add(p);
  }
  const awningMat = track(createStripedPoleMaterial(0x1f7f50, 0xfff8eb));
  const awning = new THREE.Mesh(track(new THREE.BoxGeometry(10.4, 0.22, 4.2)), awningMat);
  awning.position.set(0, 4.18, 0.12);
  awning.rotation.x = 0.14;
  awning.castShadow = true;
  boothGroup.add(backWall, awning);

  const table = new THREE.Mesh(track(new THREE.BoxGeometry(9.0, 0.94, 0.95)), darkWoodMat);
  table.position.set(0, 1.6, 0.95);
  table.castShadow = true;
  const cloth = new THREE.Mesh(
    track(new THREE.BoxGeometry(9.1, 0.25, 1.05)),
    track(new THREE.MeshStandardMaterial({ color: 0xf7be3b, roughness: 0.55 })),
  );
  cloth.position.set(0, 2.06, 0.95);
  boothGroup.add(table, cloth);

  const paddleTextures = new Map<number, THREE.CanvasTexture>();
  for (let s = 6; s <= 10; s += 1) {
    paddleTextures.set(s, track(createPaddleTexture(s)));
  }

  const buildJudgeBunny = (
    name: string,
    role: string,
    offsetX: number,
    coatHex: string,
    accentHex: string,
  ): JudgeActor => {
    const jg = new THREE.Group();
    jg.position.set(offsetX, 1.15, 0.0);

    const furMat = track(new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.72 }));
    const vestMat = track(new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.56 }));
    const earInnerMat = track(new THREE.MeshStandardMaterial({ color: 0xf5b3c4, roughness: 0.8 }));
    const eyeMat = track(new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: 0.25 }));

    const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.42, 0.45, 6, 12)), vestMat);
    torso.position.y = 0.72;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.41, 14, 12)), furMat);
    head.position.y = 1.48;
    head.castShadow = true;
    const snout = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 8)), creamMat);
    snout.scale.set(1.2, 0.82, 0.8);
    snout.position.set(0, 1.38, 0.34);

    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.11, 0.52, 4, 8)), furMat);
      ear.position.set(side * 0.17, 2.02, -0.02);
      ear.rotation.z = side * 0.12;
      const inner = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.055, 0.34, 4, 6)), earInnerMat);
      inner.position.set(side * 0.17, 2.0, 0.06);
      inner.rotation.z = side * 0.12;
      const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.052, 8, 8)), eyeMat);
      eye.position.set(side * 0.15, 1.54, 0.35);
      jg.add(ear, inner, eye);
    }

    const armGroup = new THREE.Group();
    armGroup.position.set(0.48, 1.05, 0.25);
    const armMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8)), vestMat);
    armMesh.position.set(0, 0.28, 0);
    const handle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6)), warmWoodMat);
    handle.position.set(0, 0.62, 0);
    const paddleMat = track(
      new THREE.MeshStandardMaterial({
        map: paddleTextures.get(10)!,
        roughness: 0.38,
      }),
    );
    const paddleMesh = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.72, 0.72, 0.08)),
      [warmWoodMat, warmWoodMat, warmWoodMat, warmWoodMat, paddleMat, paddleMat],
    );
    paddleMesh.position.set(0, 1.08, 0);
    armGroup.add(armMesh, handle, paddleMesh);
    armGroup.rotation.x = 1.15;

    jg.add(torso, head, snout, armGroup);
    boothGroup.add(jg);

    return {
      name,
      role,
      coatHex,
      accentHex,
      group: jg,
      armGroup,
      paddleMesh,
      paddleRaise: 0,
      paddleTarget: 0,
      paddleTimer: 0,
      currentScore: 10,
    };
  };

  const judges: JudgeActor[] = [
    buildJudgeBunny('Judge Barnaby', 'Accuracy', -2.9, '#d9c5a8', '#25446b'),
    buildJudgeBunny('Judge Clover', 'Jump Form', 0, '#f7f2e8', '#2e7d54'),
    buildJudgeBunny('Judge Poppy', 'Rhythm & Pace', 2.9, '#c7b09d', '#b8425e'),
  ];

  const boothSignTex = track(createSignTexture('JUDGES BOOTH', 'Show-Jumping Panel', '#1e7e4c'));
  const boothSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(5.0, 0.88, 0.16)),
    [
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      darkWoodMat,
      track(new THREE.MeshStandardMaterial({ map: boothSignTex, roughness: 0.45 })),
      darkWoodMat,
    ],
  );
  boothSign.position.set(0, 4.55, 1.98);
  boothGroup.add(boothSign);

  // =========================================================================
  // 4. ACTIVE COURSE STATE MACHINES
  // =========================================================================
  let activeCourse: ActiveCourseKind = null;
  let elapsedCourse = 0;

  // Horse Show-Jumping state
  let nextJumpIdx = 0;
  let cleanJumps = 0;
  let perfectJumps = 0;
  let totalFaults = 0;
  let runningHorseScore = 0;
  let lastJumpBanner = '';
  let clearHeightSum = 0;
  let jumpBreakdown: JumpBreakdownEntry[] = [];
  let lastHorseX = 0;
  let lastHorseZ = 0;
  let horseTrackPrimed = false;
  let horseBestScore = 0;

  // Tractor Obstacle Course state (longer 115s run!)
  let nextGateIdx = 0;
  let tractorCornCount = 0;
  let tractorTrackPrimed = false;
  let tractorBestTime = Infinity;
  const TRACTOR_COURSE_LIMIT_SEC = 115;

  const setJudgeScore = (judge: JudgeActor, score: number, holdSec = 2.8) => {
    const clamped = Math.max(6, Math.min(10, Math.round(score)));
    judge.currentScore = clamped;
    const tex = paddleTextures.get(clamped);
    if (tex) {
      const mats = judge.paddleMesh.material as THREE.MeshStandardMaterial[];
      mats[4].map = tex;
      mats[4].needsUpdate = true;
      mats[5].map = tex;
      mats[5].needsUpdate = true;
    }
    judge.paddleTarget = 1;
    judge.paddleTimer = holdSec;
  };

  const regrowAllCorn = (): number => {
    let regrown = 0;
    for (const s of cornStalks) {
      if (s.harvested || s.growFactor < 0.99) {
        s.harvested = false;
        s.growFactor = 1;
        s.regrowTimer = 0;
        regrown += 1;
        updateCornInstance(s, 0);
      }
    }
    if (regrown > 0) {
      flushCornMatrices();
    }
    return regrown;
  };

  const harvestCornAt = (
    x: number,
    z: number,
    yaw: number,
    speed: number,
    _time: number,
  ): CornHarvestEvent => {
    const positions: Array<{ x: number; y: number; z: number }> = [];
    if (Math.abs(speed) < 0.35) return { count: 0, positions };

    if (
      Math.abs(x - CORNFIELD_ZONE.x) > CORNFIELD_ZONE.halfW + 2.5 ||
      Math.abs(z - CORNFIELD_ZONE.z) > CORNFIELD_ZONE.halfD + 2.5
    ) {
      return { count: 0, positions };
    }

    // Harvest right underneath & trailing behind the tractor mower deck
    const cutX = x - Math.sin(yaw) * 0.65;
    const cutZ = z - Math.cos(yaw) * 0.65;
    let changed = false;

    for (const s of cornStalks) {
      if (s.harvested) continue;
      if (Math.hypot(s.x - cutX, s.z - cutZ) <= 2.45) {
        s.harvested = true;
        s.growFactor = 0.01;
        s.regrowTimer = 65; // stays cleared longer so your harvest trails really stand out!
        updateCornInstance(s, 0);
        positions.push({ x: s.x, y: s.baseY + 0.95, z: s.z });
        changed = true;
        if (activeCourse === 'tractor_course') {
          tractorCornCount += 1;
        }
      }
    }

    if (changed) {
      flushCornMatrices();
    }
    return { count: positions.length, positions };
  };

  const startHorseJumping = () => {
    activeCourse = 'horse_jumping';
    elapsedCourse = 0;
    nextJumpIdx = 0;
    cleanJumps = 0;
    perfectJumps = 0;
    totalFaults = 0;
    runningHorseScore = 0;
    lastJumpBanner = '';
    clearHeightSum = 0;
    jumpBreakdown = [];
    horseTrackPrimed = false;
    for (const g of tractorGates) g.group.visible = false;
    for (const j of jumps) {
      j.wobbleTimer = 0;
      j.railsGroup.rotation.set(0, 0, 0);
      j.railsGroup.position.set(0, 0, 0);
    }
    for (const jg of judges) {
      jg.paddleTarget = 0;
      jg.paddleTimer = 0;
    }
  };

  const startTractorCourse = () => {
    activeCourse = 'tractor_course';
    elapsedCourse = 0;
    nextGateIdx = 0;
    tractorCornCount = 0;
    tractorTrackPrimed = false;
    regrowAllCorn();
    for (const j of jumps) {
      j.markerRing.visible = false;
      j.markerArrow.visible = false;
    }
    for (const g of tractorGates) {
      g.group.visible = true;
    }
  };

  const cancelCourse = () => {
    activeCourse = null;
    horseTrackPrimed = false;
    tractorTrackPrimed = false;
    for (const j of jumps) {
      j.markerRing.visible = false;
      j.markerArrow.visible = false;
    }
    for (const g of tractorGates) g.group.visible = false;
  };

  const getHud = (): ActiveFarmMiniGameHud | null => {
    if (!activeCourse) return null;
    if (activeCourse === 'horse_jumping') {
      const next = jumps[nextJumpIdx];
      const prefix = lastJumpBanner ? `${lastJumpBanner} · ` : '';
      return {
        kind: 'horse_jumping',
        title: `Show-Jumping · ${runningHorseScore} pts`,
        subtitle: next
          ? `${prefix}Next: ${next.name} · Faults ${totalFaults}`
          : 'Finishing course...',
        progress: nextJumpIdx,
        total: jumps.length,
        timeRemainingSec: Math.max(0, 110 - elapsedCourse),
      };
    }
    return {
      kind: 'tractor_course',
      title: 'Tractor Cornfield Course',
      subtitle: `Corn Harvested: ${tractorCornCount}/${stalkCount} · Drive the golden gates!`,
      progress: nextGateIdx,
      total: tractorGates.length,
      timeRemainingSec: Math.max(0, TRACTOR_COURSE_LIMIT_SEC - elapsedCourse),
    };
  };

  const getNearestTarget = (_pos: THREE.Vector3): { x: number; z: number; label: string } | null => {
    if (activeCourse === 'horse_jumping') {
      const j = jumps[nextJumpIdx];
      return j ? { x: j.x, z: j.z, label: j.name } : null;
    }
    if (activeCourse === 'tractor_course') {
      const g = tractorGates[nextGateIdx];
      return g ? { x: g.x, z: g.z, label: `Gate ${nextGateIdx + 1}` } : null;
    }
    return null;
  };

  const update = (
    time: number,
    dt: number,
    horse: {
      active: boolean;
      x: number;
      y: number;
      z: number;
      grounded: boolean;
      speed: number;
    },
    tractor: {
      active: boolean;
      x: number;
      z: number;
      speed: number;
    },
    callbacks: {
      onHorseJump?: (ev: HorseJumpEvent) => void;
      onHorseCourseFinish?: (res: HorseScorecardResult) => void;
      onTractorGate?: (cleared: number, total: number) => void;
      onTractorCourseFinish?: (res: TractorCourseResult) => void;
    },
  ) => {
    // 1. Gently regrow harvested corn stalks
    let cornChanged = false;
    for (const s of cornStalks) {
      if (s.harvested) {
        s.regrowTimer -= dt;
        if (s.regrowTimer <= 0) {
          s.harvested = false;
          s.growFactor = 0.08;
          cornChanged = true;
        }
      } else if (s.growFactor < 0.999) {
        s.growFactor = Math.min(1, s.growFactor + dt * 0.55);
        cornChanged = true;
      }
    }
    if (cornChanged) {
      for (const s of cornStalks) updateCornInstance(s, 0);
      flushCornMatrices();
    }

    // 2. Wobble rails on rub
    for (const j of jumps) {
      if (j.wobbleTimer > 0) {
        j.wobbleTimer = Math.max(0, j.wobbleTimer - dt);
        j.railsGroup.rotation.x = Math.sin(j.wobbleTimer * 28) * 0.16 * j.wobbleTimer;
        j.railsGroup.position.y = Math.abs(Math.sin(j.wobbleTimer * 20)) * 0.08 * j.wobbleTimer;
      } else if (j.railsGroup.rotation.x !== 0) {
        j.railsGroup.rotation.x = 0;
        j.railsGroup.position.y = 0;
      }
    }

    // 3. Animate the 3 Bunny Judges raising their paddles
    for (let i = 0; i < judges.length; i += 1) {
      const jg = judges[i];
      if (jg.paddleTimer > 0) {
        jg.paddleTimer = Math.max(0, jg.paddleTimer - dt);
        if (jg.paddleTimer <= 0) jg.paddleTarget = 0;
      }
      jg.paddleRaise = THREE.MathUtils.damp(jg.paddleRaise, jg.paddleTarget, 7.5, dt);
      jg.armGroup.rotation.x = THREE.MathUtils.lerp(1.15, -0.08, jg.paddleRaise);
      jg.group.position.y = 1.15 + Math.sin(time * 2.2 + i * 1.1) * 0.03 + jg.paddleRaise * 0.06;
    }

    // 4. Active Horse Show-Jumping Course progression with formal per-jump grading
    if (activeCourse === 'horse_jumping') {
      elapsedCourse += dt;
      for (let i = 0; i < jumps.length; i += 1) {
        const isNext = i === nextJumpIdx;
        jumps[i].markerRing.visible = isNext;
        jumps[i].markerArrow.visible = isNext;
        if (isNext) {
          const pulse = 1 + Math.sin(time * 6) * 0.1;
          jumps[i].markerRing.scale.set(pulse, pulse, 1);
          jumps[i].markerArrow.position.y = 3.15 + Math.sin(time * 4.5) * 0.25;
          jumps[i].markerArrow.rotation.y = time * 1.8;
        }
      }

      if (horse.active) {
        if (!horseTrackPrimed) {
          lastHorseX = horse.x;
          lastHorseZ = horse.z;
          horseTrackPrimed = true;
        } else {
          const targetJump = jumps[nextJumpIdx];
          if (targetJump) {
            const c = Math.cos(targetJump.yaw);
            const s = Math.sin(targetJump.yaw);
            const prevDx = lastHorseX - targetJump.x;
            const prevDz = lastHorseZ - targetJump.z;
            const curDx = horse.x - targetJump.x;
            const curDz = horse.z - targetJump.z;

            const prevLocalZ = prevDx * s + prevDz * c;
            const curLocalZ = curDx * s + curDz * c;
            const curLocalX = curDx * c - curDz * s;

            const crossed =
              Math.abs(curLocalX) <= targetJump.halfSpan + 1.35 &&
              prevLocalZ * curLocalZ <= 0 &&
              Math.abs(curLocalZ - prevLocalZ) < 5.5;

            if (crossed) {
              const heightAboveGround = Math.max(0, horse.y - targetJump.groundY);
              const centerNorm = Math.min(1, Math.abs(curLocalX) / targetJump.halfSpan);
              const centeredPct = Math.round((1 - centerNorm * 0.85) * 100);
              const clean = !horse.grounded || heightAboveGround >= 0.62;

              let grade: JumpExecutionGrade;
              let pts: number;
              let faultsAdded = 0;
              let s1: number;
              let s2: number;
              let s3: number;

              if (!clean) {
                grade = 'RUBBED';
                pts = 25;
                faultsAdded = 4;
                targetJump.wobbleTimer = 0.85;
                s1 = 6;
                s2 = 7;
                s3 = 7;
              } else if (heightAboveGround >= 1.15 && centerNorm <= 0.58) {
                grade = 'PERFECT';
                pts = 150;
                perfectJumps += 1;
                cleanJumps += 1;
                s1 = 10;
                s2 = 10;
                s3 = 10;
              } else if (heightAboveGround >= 0.82 && centerNorm <= 0.78) {
                grade = 'GREAT';
                pts = 115;
                cleanJumps += 1;
                s1 = 9;
                s2 = 9;
                s3 = elapsedCourse <= 80 ? 9 : 8;
              } else {
                grade = 'CLEAN';
                pts = 85;
                cleanJumps += 1;
                s1 = 8;
                s2 = 8;
                s3 = 8;
              }

              if (clean) {
                clearHeightSum += Math.max(0.82, heightAboveGround);
              }
              totalFaults += faultsAdded;
              runningHorseScore += pts;
              lastJumpBanner = `${grade}! +${pts}`;

              jumpBreakdown.push({
                jumpNumber: nextJumpIdx + 1,
                jumpName: targetJump.name,
                grade,
                points: pts,
                faults: faultsAdded,
                heightM: Number(heightAboveGround.toFixed(2)),
                centeredPct,
              });

              setJudgeScore(judges[0], s1);
              setJudgeScore(judges[1], s2);
              setJudgeScore(judges[2], s3);

              callbacks.onHorseJump?.({
                jumpIndex: nextJumpIdx,
                jumpName: targetJump.name,
                grade,
                points: pts,
                runningScore: runningHorseScore,
                clean,
                heightAboveGround,
                centeredPct,
                judgeScores: [s1, s2, s3],
              });

              nextJumpIdx += 1;
              if (nextJumpIdx >= jumps.length) {
                const parTimeSec = 80;
                const avgClearHeight = cleanJumps > 0 ? clearHeightSum / cleanJumps : 0;
                const accScore = Math.max(
                  6.0,
                  Math.min(10, Number((10 - (totalFaults / 4) * 0.8).toFixed(1))),
                );
                const styleScore = Math.max(
                  6.0,
                  Math.min(
                    10,
                    Number(
                      (
                        6.8 +
                        (cleanJumps / jumps.length) * 1.9 +
                        (perfectJumps / jumps.length) * 0.9 +
                        Math.min(0.4, avgClearHeight * 0.25)
                      ).toFixed(1),
                    ),
                  ),
                );
                const rhythmPenalty = Math.max(0, (elapsedCourse - parTimeSec) * 0.08);
                const rhythmScore = Math.max(
                  6.0,
                  Math.min(
                    10,
                    Number((9.5 - rhythmPenalty + (cleanJumps === jumps.length ? 0.5 : 0)).toFixed(1)),
                  ),
                );
                const speedBonus = Math.max(0, Math.round((parTimeSec - elapsedCourse) * 2.5));
                const totalScore = Math.max(
                  200,
                  runningHorseScore + speedBonus + Math.round((accScore + styleScore + rhythmScore) * 12),
                );
                const isNewBest = totalScore > horseBestScore;
                if (isNewBest) horseBestScore = totalScore;

                const avg = (accScore + styleScore + rhythmScore) / 3;
                let ribbon = 'Green Ribbon · Finisher';
                let ribbonColor = '#2e9e5c';
                let xpReward = 65;
                let carrotReward = 8;
                let goldenCarrotReward = 0;

                if (totalFaults === 0 && avg >= 9.0) {
                  ribbon = 'Blue Ribbon · Grand Champion';
                  ribbonColor = '#2563eb';
                  xpReward = 150;
                  carrotReward = 18;
                  goldenCarrotReward = 2;
                } else if (totalFaults <= 4 && avg >= 8.0) {
                  ribbon = 'Red Ribbon · Reserve Champion';
                  ribbonColor = '#dc2626';
                  xpReward = 115;
                  carrotReward = 14;
                  goldenCarrotReward = 1;
                } else if (totalFaults <= 8) {
                  ribbon = 'Yellow Ribbon · Classic Clear';
                  ribbonColor = '#d97706';
                  xpReward = 85;
                  carrotReward = 10;
                  goldenCarrotReward = 1;
                }

                setJudgeScore(judges[0], Math.round(accScore), 5.5);
                setJudgeScore(judges[1], Math.round(styleScore), 5.5);
                setJudgeScore(judges[2], Math.round(rhythmScore), 5.5);

                const res: HorseScorecardResult = {
                  totalJumps: jumps.length,
                  cleanJumps,
                  perfectJumps,
                  faults: totalFaults,
                  elapsedSec: Number(elapsedCourse.toFixed(1)),
                  parTimeSec,
                  avgClearHeight: Number(avgClearHeight.toFixed(2)),
                  totalScore,
                  ribbon,
                  ribbonColor,
                  jumpBreakdown: [...jumpBreakdown],
                  xpReward,
                  carrotReward,
                  goldenCarrotReward,
                  isNewBest,
                  judges: [
                    {
                      name: judges[0].name,
                      role: judges[0].role,
                      coatColor: judges[0].coatHex,
                      accentColor: judges[0].accentHex,
                      score: accScore,
                      comment:
                        totalFaults === 0
                          ? `Spotless clear round with ${perfectJumps} Perfect leaps!`
                          : totalFaults <= 4
                            ? 'Lovely clean lines with just one gentle rub.'
                            : 'Brave round—leap slightly earlier approaching rails!',
                    },
                    {
                      name: judges[1].name,
                      role: judges[1].role,
                      coatColor: judges[1].coatHex,
                      accentColor: judges[1].accentHex,
                      score: styleScore,
                      comment:
                        avgClearHeight >= 1.4
                          ? 'Breathtaking arc and centered hooves over the poles!'
                          : avgClearHeight >= 0.95
                            ? 'Steady, balanced jumping form across the arena.'
                            : 'Aim closer to center and tap Space with confidence.',
                    },
                    {
                      name: judges[2].name,
                      role: judges[2].role,
                      coatColor: judges[2].coatHex,
                      accentColor: judges[2].accentHex,
                      score: rhythmScore,
                      comment:
                        elapsedCourse <= 60
                          ? 'Sparkling gallop pace from opener to finale!'
                          : elapsedCourse <= parTimeSec
                            ? 'Smooth, confident rhythm well inside par time.'
                            : 'Nice control—hold Shift to gallop between jumps!',
                    },
                  ],
                };
                cancelCourse();
                callbacks.onHorseCourseFinish?.(res);
              }
            }
          }
          lastHorseX = horse.x;
          lastHorseZ = horse.z;
        }
      }
    }

    // 5. Active 12-Gate Tractor Obstacle Course progression
    if (activeCourse === 'tractor_course') {
      elapsedCourse += dt;
      for (let i = 0; i < tractorGates.length; i += 1) {
        const g = tractorGates[i];
        const isNext = i === nextGateIdx;
        const isPassed = i < nextGateIdx;
        g.group.visible = !isPassed;
        g.markerRing.visible = isNext;
        g.beacon.visible = isNext;
        if (isNext) {
          const pulse = 1 + Math.sin(time * 6) * 0.1;
          g.markerRing.scale.set(pulse, pulse, 1);
          g.beacon.rotation.y = time * 2.2;
          g.beacon.position.y = 4.25 + Math.sin(time * 4) * 0.25;
          g.archMat.emissiveIntensity = 0.55 + Math.sin(time * 6) * 0.25;
        } else {
          g.archMat.emissiveIntensity = 0.12;
        }
      }

      if (elapsedCourse >= TRACTOR_COURSE_LIMIT_SEC) {
        const cleared = nextGateIdx;
        const corn = tractorCornCount;
        cancelCourse();
        callbacks.onTractorCourseFinish?.({
          gatesCleared: cleared,
          totalGates: tractorGates.length,
          cornHarvested: corn,
          elapsedSec: TRACTOR_COURSE_LIMIT_SEC,
          won: false,
          xpReward: 30,
          carrotReward: 5,
          goldenCarrotReward: 0,
          isNewBest: false,
        });
      } else if (tractor.active) {
        if (!tractorTrackPrimed) {
          tractorTrackPrimed = true;
        } else {
          const g = tractorGates[nextGateIdx];
          if (g) {
            const d = Math.hypot(tractor.x - g.x, tractor.z - g.z);
            if (d <= g.halfWidth + 1.25) {
              nextGateIdx += 1;
              callbacks.onTractorGate?.(nextGateIdx, tractorGates.length);
              if (nextGateIdx >= tractorGates.length) {
                const finishSec = Number(elapsedCourse.toFixed(1));
                const isNewBest = finishSec < tractorBestTime;
                if (isNewBest) tractorBestTime = finishSec;
                const corn = tractorCornCount;
                const bonusCarrots = Math.min(28, Math.floor(corn / 4));
                cancelCourse();
                callbacks.onTractorCourseFinish?.({
                  gatesCleared: tractorGates.length,
                  totalGates: tractorGates.length,
                  cornHarvested: corn,
                  elapsedSec: finishSec,
                  won: true,
                  xpReward: 130 + Math.min(90, corn),
                  carrotReward: 14 + bonusCarrots,
                  goldenCarrotReward: 2,
                  isNewBest,
                });
              }
            }
          }
        }
      }
    }
  };

  return {
    group,
    isCourseActive: () => activeCourse !== null,
    getActiveCourseKind: () => activeCourse,
    startHorseJumping,
    startTractorCourse,
    cancelCourse,
    regrowAllCorn,
    getHud,
    getNearestTarget,
    harvestCornAt,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
