import * as THREE from 'three';
import { signFont } from './signLettering';
import {
  BabyBunnyDef,
  BabyMapState,
  FUR_PALETTES,
  FurColorId,
  SCARF_PALETTES,
  ScarfColorId,
} from './types';
import { createCurvedBunnyEarGeometries } from './bunnyModel';
import { isPointInRiverOrLake } from './riverData';
import { VILLAGE_PROJECTS } from './villageProjects';
import {
  BABY_BUNNIES,
  FARM_BUNNY_HUT_POS,
  LANDMARKS,
  WORLD_LAYOUT,
  getStreamDepth,
  getTerrainHeight,
  getWalkableHeight,
} from './worldData';

export const MAX_DOWNTOWN_BABIES = 20;

type BabyMode = 'lost' | 'reunion' | 'following' | 'village' | 'farm_hut';
type VillageActivity = 'well_play' | 'wander' | 'nap' | 'gather';

interface RuntimeBaby {
  def: BabyBunnyDef;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftEar: THREE.Group;
  rightEar: THREE.Group;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  tail: THREE.Mesh;
  bubbleSprite: THREE.Sprite;
  bubbleMat: THREE.SpriteMaterial;
  contactShadow: THREE.Mesh;
  mode: BabyMode;
  x: number;
  y: number;
  z: number;
  yaw: number;
  reunionTimer: number;
  followTimer: number;
  longFollow: boolean;
  followTrailTimer: number;
  hopPhase: number;
  // Village resident AI state
  villageRole: 'well' | 'wander' | 'nap';
  activity: VillageActivity;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  pauseTimer: number;
  celebrateTimer: number;
  phaseOffset: number;
  // Smooth damped animation channels (prevents jumping jitter & snapping)
  moveBlend: number;
  hopHeight: number;
  tiltX: number;
  tiltZ: number;
  bodyYawOffset: number;
  scaleX: number;
  scaleY: number;
  groundY: number;
  cachedHomeX?: number;
  cachedHomeZ?: number;
  cachedStaticRef?: ReadonlyArray<BabyKeepOutZone> | null;
  nearbyColliders?: typeof WORLD_LAYOUT.colliders;
  nearbyStaticZones?: BabyKeepOutZone[];
}

interface FloatingParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  baseScale: number;
  active: boolean;
}

export interface BabyKeepOutZone {
  x: number;
  z: number;
  radius: number;
}

export interface BabyBunnySystem {
  group: THREE.Group;
  syncRescued: (rescuedIds: string[]) => void;
  rescueBaby: (id: string, playerPos: THREE.Vector3, longFollow?: boolean) => BabyBunnyDef | null;
  triggerVillageCelebrate: (id: string) => void;
  findNearbyLostBaby: (
    playerPos: THREE.Vector3,
    maxDist?: number,
  ) => { def: BabyBunnyDef; x: number; y: number; z: number } | null;
  findNearbyVillageBaby: (
    playerPos: THREE.Vector3,
    maxDist?: number,
    facingYaw?: number,
  ) => { def: BabyBunnyDef; x: number; y: number; z: number } | null;
  getBabyPosition: (id: string) => { x: number; z: number } | null;
  getDowntownCount: () => number;
  getFarmHutCount: () => number;
  getFarmHutBunnyNames: () => string[];
  getMapStates: (
    exploredCells: string[],
    discoveredLandmarks: string[],
  ) => BabyMapState[];
  settleFollowingToVillage: () => void;
  update: (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    isInInterior: boolean,
    staticKeepOutZones?: ReadonlyArray<BabyKeepOutZone>,
    dynamicKeepOutZones?: ReadonlyArray<BabyKeepOutZone>,
  ) => void;
  dispose: () => void;
}

function normalizeAngle(a: number): number {
  let diff = a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  const diff = normalizeAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

function createExclamationBubbleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Soft outer halo
  const halo = ctx.createRadialGradient(64, 58, 16, 64, 58, 56);
  halo.addColorStop(0, 'rgba(255, 240, 196, 0.72)');
  halo.addColorStop(1, 'rgba(255, 240, 196, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(64, 58, 56, 0, Math.PI * 2);
  ctx.fill();

  // Speech bubble body
  ctx.fillStyle = '#fffdf7';
  ctx.strokeStyle = '#ec5b78';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(64, 54, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Bubble pointer tail
  ctx.fillStyle = '#fffdf7';
  ctx.beginPath();
  ctx.moveTo(52, 83);
  ctx.lineTo(64, 104);
  ctx.lineTo(76, 83);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(53, 84);
  ctx.lineTo(64, 103);
  ctx.lineTo(75, 84);
  ctx.stroke();

  // Crisp "!" mark
  ctx.fillStyle = '#e03e62';
  ctx.font = signFont(54);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 64, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createHeartGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.08);
  shape.bezierCurveTo(0, 0.22, -0.22, 0.24, -0.22, 0.06);
  shape.bezierCurveTo(-0.22, -0.08, -0.05, -0.18, 0, -0.26);
  shape.bezierCurveTo(0.05, -0.18, 0.22, -0.08, 0.22, 0.06);
  shape.bezierCurveTo(0.22, 0.24, 0, 0.22, 0, 0.08);
  return new THREE.ShapeGeometry(shape, 8);
}

// Compute a spacious, collision-free Cloverfield Village home spot for the 20 downtown resident bunnies
function getVillageSlot(index: number): {
  x: number;
  z: number;
  role: 'well' | 'wander' | 'nap';
} {
  const slot = index % MAX_DOWNTOWN_BABIES;
  // 5 play near the central Stone Well (0, -7) with generous breathing room
  if (slot < 5) {
    const angle = (slot / 5) * Math.PI * 2 + 0.35;
    const rad = 4.2 + (slot % 2) * 1.1;
    return {
      x: 0.0 + Math.cos(angle) * rad,
      z: -7.0 + Math.sin(angle) * rad,
      role: 'well',
    };
  }
  // 9 wander around the expanded Cloverfield Square, burrow lane, and garden lawns
  if (slot < 14) {
    const spots: Array<[number, number]> = [
      [7.5, -1.5],
      [-10.0, -1.5],
      [7.0, 9.0],
      [-14.5, -7.5],
      [5.5, -18.0],
      [-8.0, -21.0],
      [-20.5, 4.5],
      [-4.5, 11.5],
      [-28.0, -10.5],
    ];
    const [x, z] = spots[slot - 5];
    return { x, z, role: 'wander' };
  }
  // 6 cozy sun-nappers spread around expanded downtown lawns
  const napSpots: Array<[number, number]> = [
    [-16.5, 13.5],
    [8.5, 16.5],
    [-16.0, -25.5],
    [13.0, -26.5],
    [-34.0, 4.0],
    [-28.5, -24.0],
  ];
  const [x, z] = napSpots[slot - 14];
  return { x, z, role: 'nap' };
}

export function createBabyBunnySystem(
  contactShadowMat: THREE.MeshBasicMaterial,
  furTex?: THREE.Texture,
): BabyBunnySystem {
  const group = new THREE.Group();
  const entries: RuntimeBaby[] = [];

  // Shared lightweight geometries across all 24 babies (phone-friendly!)
  const shadowGeo = new THREE.PlaneGeometry(0.68, 0.68);
  const torsoGeo = new THREE.SphereGeometry(0.245, 16, 12);
  torsoGeo.scale(1.04, 0.96, 1.06);
  const bellyGeo = new THREE.SphereGeometry(0.18, 12, 10);
  bellyGeo.scale(0.88, 0.92, 0.62);
  const headGeo = new THREE.SphereGeometry(0.235, 16, 12);
  headGeo.scale(1.08, 0.95, 1.02);
  const snoutGeo = new THREE.SphereGeometry(0.08, 10, 8);
  snoutGeo.scale(1.12, 0.82, 0.85);
  const noseGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const eyeGeo = new THREE.SphereGeometry(0.044, 10, 8);
  const glintGeo = new THREE.SphereGeometry(0.015, 6, 6);
  const blushGeo = new THREE.SphereGeometry(0.056, 8, 8);
  blushGeo.scale(1.15, 0.72, 0.42);
  const leftBabyEarGeos = createCurvedBunnyEarGeometries({
    side: -1,
    length: 0.36,
    maxWidth: 0.074,
    maxDepth: 0.049,
    heightSegs: 12,
    radialSegs: 12,
    curveStrength: 0.9,
  });
  const rightBabyEarGeos = createCurvedBunnyEarGeometries({
    side: 1,
    length: 0.36,
    maxWidth: 0.074,
    maxDepth: 0.049,
    heightSegs: 12,
    radialSegs: 12,
    curveStrength: 0.9,
  });
  const armGeo = new THREE.SphereGeometry(0.068, 8, 8);
  armGeo.scale(0.88, 1.15, 0.9);
  const footGeo = new THREE.SphereGeometry(0.088, 10, 8);
  footGeo.scale(0.85, 0.65, 1.32);
  const tailGeo = new THREE.SphereGeometry(0.095, 10, 8);
  const scarfRingGeo = new THREE.TorusGeometry(0.18, 0.046, 8, 18);
  const scarfTailGeo = new THREE.CapsuleGeometry(0.036, 0.12, 6, 8);
  scarfTailGeo.scale(1.05, 1.0, 0.55);

  // Shared materials cached by fur/scarf ID so GPU uses very few material instances
  const furMatCache = new Map<FurColorId, THREE.MeshStandardMaterial>();
  const bellyMatCache = new Map<FurColorId, THREE.MeshStandardMaterial>();
  const innerEarMatCache = new Map<FurColorId, THREE.MeshStandardMaterial>();
  const scarfMatCache = new Map<ScarfColorId, THREE.MeshStandardMaterial>();

  const getFurMats = (furColor: FurColorId) => {
    const pal = FUR_PALETTES[furColor] ?? FUR_PALETTES.cream;
    if (!furMatCache.has(furColor)) {
      furMatCache.set(
        furColor,
        new THREE.MeshStandardMaterial({
          color: pal.primary,
          map: furTex ?? null,
          roughness: 0.88,
          metalness: 0,
        }),
      );
      bellyMatCache.set(
        furColor,
        new THREE.MeshStandardMaterial({
          color: pal.belly,
          roughness: 0.9,
          metalness: 0,
        }),
      );
      innerEarMatCache.set(
        furColor,
        new THREE.MeshStandardMaterial({
          color: pal.innerEar,
          roughness: 0.72,
          metalness: 0,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
    }
    return {
      furMat: furMatCache.get(furColor)!,
      bellyMat: bellyMatCache.get(furColor)!,
      innerEarMat: innerEarMatCache.get(furColor)!,
    };
  };

  const getScarfMat = (scarfColor: ScarfColorId) => {
    if (!scarfMatCache.has(scarfColor)) {
      const pal = SCARF_PALETTES[scarfColor] ?? SCARF_PALETTES.clover;
      scarfMatCache.set(
        scarfColor,
        new THREE.MeshStandardMaterial({
          color: pal.hex,
          roughness: 0.82,
          metalness: 0,
        }),
      );
    }
    return scarfMatCache.get(scarfColor)!;
  };

  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x221712,
    roughness: 0.12,
    metalness: 0.08,
  });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0xf48a98, roughness: 0.35 });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf69aa8,
    roughness: 0.85,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const bubbleTex = createExclamationBubbleTexture();

  // Pooled 3D Hearts (for happy reunion) & Hop Trail Puffs (for following home)
  const heartGeo = createHeartGeometry();
  const heartMatPink = new THREE.MeshBasicMaterial({
    color: 0xff5a87,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
  });
  const heartMatCoral = new THREE.MeshBasicMaterial({
    color: 0xff8ea6,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
  });
  const puffGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const puffMat = new THREE.MeshBasicMaterial({
    color: 0xfff8dc,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  const hearts: FloatingParticle[] = [];
  for (let i = 0; i < 28; i++) {
    const mesh = new THREE.Mesh(heartGeo, i % 2 === 0 ? heartMatPink : heartMatCoral);
    mesh.visible = false;
    group.add(mesh);
    hearts.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 1,
      baseScale: 1,
      active: false,
    });
  }

  const trailPuffs: FloatingParticle[] = [];
  for (let i = 0; i < 36; i++) {
    const mesh = new THREE.Mesh(puffGeo, puffMat);
    mesh.visible = false;
    group.add(mesh);
    trailPuffs.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 1,
      baseScale: 1,
      active: false,
    });
  }

  const spawnHeartsBurst = (x: number, y: number, z: number, count = 10) => {
    let spawned = 0;
    for (const p of hearts) {
      if (p.active) continue;
      const angle = (spawned / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.5;
      const speed = 0.6 + Math.random() * 0.9;
      p.active = true;
      p.age = 0;
      p.maxAge = 0.95 + Math.random() * 0.55;
      p.vx = Math.cos(angle) * speed;
      p.vy = 1.6 + Math.random() * 1.1;
      p.vz = Math.sin(angle) * speed;
      p.baseScale = 0.72 + Math.random() * 0.45;
      p.mesh.position.set(x, y + 0.65, z);
      p.mesh.scale.setScalar(p.baseScale);
      p.mesh.visible = true;
      spawned += 1;
      if (spawned >= count) break;
    }
  };

  const spawnTrailPuff = (x: number, y: number, z: number) => {
    for (const p of trailPuffs) {
      if (p.active) continue;
      p.active = true;
      p.age = 0;
      p.maxAge = 0.55 + Math.random() * 0.2;
      p.vx = (Math.random() - 0.5) * 0.3;
      p.vy = 0.35 + Math.random() * 0.25;
      p.vz = (Math.random() - 0.5) * 0.3;
      p.baseScale = 0.75 + Math.random() * 0.4;
      p.mesh.position.set(x, y + 0.14, z);
      p.mesh.scale.setScalar(p.baseScale);
      p.mesh.visible = true;
      break;
    }
  };

  const getLostY = (def: BabyBunnyDef) => {
    if (def.yOffset !== undefined && def.yOffset > 0) {
      return getTerrainHeight(def.x, def.z) + def.yOffset;
    }
    return getTerrainHeight(def.x, def.z);
  };

  BABY_BUNNIES.forEach((def, idx) => {
    const { furMat, bellyMat, innerEarMat } = getFurMats(def.furColor);
    const scarfMat = getScarfMat(def.scarfColor);

    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const contactShadow = new THREE.Mesh(shadowGeo, contactShadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.04;
    root.add(contactShadow);

    // Round chubby baby torso
    const torso = new THREE.Mesh(torsoGeo, furMat);
    torso.position.set(0, 0.28, 0);
    torso.castShadow = true;
    bodyPivot.add(torso);

    // Positioned cleanly proud of torso front (0.165 + 0.1116 > 0.2597) to eliminate Z-fighting
    const belly = new THREE.Mesh(bellyGeo, bellyMat);
    belly.position.set(0, 0.27, 0.165);
    bodyPivot.add(belly);

    // Tiny cozy scarf around the neck
    const scarfGroup = new THREE.Group();
    scarfGroup.position.set(0, 0.455, 0.02);
    const scarfRing = new THREE.Mesh(scarfRingGeo, scarfMat);
    scarfRing.rotation.x = Math.PI / 2 + 0.1;
    const scarfTail = new THREE.Mesh(scarfTailGeo, scarfMat);
    scarfTail.position.set(0.11, -0.08, 0.13);
    scarfTail.rotation.set(-0.22, 0, -0.24);
    scarfGroup.add(scarfRing, scarfTail);
    bodyPivot.add(scarfGroup);

    // Big cute round baby head
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.61, 0.04);
    bodyPivot.add(headGroup);

    const headMesh = new THREE.Mesh(headGeo, furMat);
    headMesh.castShadow = true;
    headGroup.add(headMesh);

    const snout = new THREE.Mesh(snoutGeo, bellyMat);
    snout.position.set(0, -0.04, 0.205);
    const nose = new THREE.Mesh(noseGeo, noseMat);
    nose.position.set(0, -0.008, 0.26);
    headGroup.add(snout, nose);

    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.105, 0.042, 0.194);
      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.set(side * 0.105 + 0.012, 0.056, 0.232);
      const blush = new THREE.Mesh(blushGeo, blushMat);
      blush.position.set(side * 0.156, -0.032, 0.184);
      blush.rotation.y = side * 0.45;
      headGroup.add(eye, glint, blush);
    });

    const buildBabyEar = (side: -1 | 1) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.095, 0.155, -0.015);
      const earGeos = side === -1 ? leftBabyEarGeos : rightBabyEarGeos;
      const outer = new THREE.Mesh(earGeos.outerGeo, furMat);
      outer.castShadow = true;
      const inner = new THREE.Mesh(earGeos.innerGeo, innerEarMat);
      pivot.add(outer, inner);
      return pivot;
    };
    const leftEar = buildBabyEar(-1);
    const rightEar = buildBabyEar(1);
    headGroup.add(leftEar, rightEar);

    // Stubby paws, hind feet & puff tail
    const leftArm = new THREE.Mesh(armGeo, bellyMat);
    leftArm.position.set(-0.18, 0.33, 0.13);
    const rightArm = new THREE.Mesh(armGeo, bellyMat);
    rightArm.position.set(0.18, 0.33, 0.13);

    const leftFoot = new THREE.Mesh(footGeo, bellyMat);
    leftFoot.position.set(-0.13, 0.07, 0.11);
    const rightFoot = new THREE.Mesh(footGeo, bellyMat);
    rightFoot.position.set(0.13, 0.07, 0.11);

    const tail = new THREE.Mesh(tailGeo, bellyMat);
    tail.position.set(0, 0.2, -0.25);
    bodyPivot.add(leftArm, rightArm, leftFoot, rightFoot, tail);

    // Floating soft pulsing "!" bubble visible from ~15m away
    const bubbleMat = new THREE.SpriteMaterial({
      map: bubbleTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const bubbleSprite = new THREE.Sprite(bubbleMat);
    bubbleSprite.position.set(0, 1.38, 0);
    bubbleSprite.scale.set(0.68, 0.68, 1);
    bubbleSprite.renderOrder = 25;
    bubbleSprite.visible = false;
    root.add(bubbleSprite);

    const startY = getLostY(def);
    root.position.set(def.x, startY, def.z);
    group.add(root);

    const slot = getVillageSlot(idx);
    entries.push({
      def,
      root,
      bodyPivot,
      headGroup,
      leftEar,
      rightEar,
      leftArm,
      rightArm,
      tail,
      bubbleSprite,
      bubbleMat,
      contactShadow,
      mode: 'lost',
      x: def.x,
      y: startY,
      z: def.z,
      yaw: (idx * 1.1) % (Math.PI * 2),
      reunionTimer: 0,
      followTimer: 0,
      longFollow: false,
      followTrailTimer: 0,
      hopPhase: idx * 0.7,
      villageRole: slot.role,
      activity: slot.role === 'well' ? 'well_play' : slot.role === 'nap' ? 'nap' : 'wander',
      homeX: slot.x,
      homeZ: slot.z,
      targetX: slot.x,
      targetZ: slot.z,
      pauseTimer: (idx % 5) * 0.8,
      celebrateTimer: 0,
      phaseOffset: idx * 0.93,
      moveBlend: 0,
      hopHeight: 0,
      tiltX: 0,
      tiltZ: 0,
      bodyYawOffset: 0,
      scaleX: 1,
      scaleY: 1,
      groundY: startY,
    });
  });

  const countDowntownResidents = () =>
    entries.reduce((acc, item) => acc + (item.mode === 'village' ? 1 : 0), 0);

  const placeInFarmHut = (b: RuntimeBaby) => {
    b.mode = 'farm_hut';
    b.homeX = FARM_BUNNY_HUT_POS.x;
    b.homeZ = FARM_BUNNY_HUT_POS.z;
    b.x = FARM_BUNNY_HUT_POS.x;
    b.z = FARM_BUNNY_HUT_POS.z;
    b.y = getWalkableHeight(b.x, b.z);
    b.groundY = b.y;
    b.moveBlend = 0;
    b.hopHeight = 0;
    b.bubbleSprite.visible = false;
    b.bubbleMat.opacity = 0;
    b.root.visible = false;
  };

  const placeInVillage = (b: RuntimeBaby, slotIndex?: number) => {
    const resolvedSlot = slotIndex ?? countDowntownResidents();
    if (resolvedSlot >= MAX_DOWNTOWN_BABIES) {
      placeInFarmHut(b);
      return;
    }
    const slot = getVillageSlot(resolvedSlot);
    b.villageRole = slot.role;
    b.activity = slot.role === 'well' ? 'well_play' : slot.role === 'nap' ? 'nap' : 'wander';
    b.homeX = slot.x;
    b.homeZ = slot.z;
    b.targetX = slot.x;
    b.targetZ = slot.z;
    b.mode = 'village';
    b.x = b.homeX;
    b.z = b.homeZ;
    b.y = getWalkableHeight(b.x, b.z);
    b.groundY = b.y;
    b.moveBlend = 0;
    b.hopHeight = 0;
    b.tiltX = 0;
    b.tiltZ = 0;
    b.bodyYawOffset = 0;
    b.scaleX = 1;
    b.scaleY = 1;
    b.bubbleSprite.visible = false;
    b.bubbleMat.opacity = 0;
    b.root.visible = true;
    b.root.position.set(b.x, b.y, b.z);
    b.bodyPivot.position.set(0, 0, 0);
    b.bodyPivot.rotation.set(0, 0, 0);
    b.bodyPivot.scale.set(1, 1, 1);
    b.contactShadow.scale.setScalar(1);
  };

  const syncRescued = (rescuedIds: string[]) => {
    const rankById = new Map<string, number>();
    rescuedIds.forEach((id, idx) => {
      if (!rankById.has(id)) rankById.set(id, idx);
    });

    for (const b of entries) {
      const rank = rankById.get(b.def.id);
      if (rank !== undefined) {
        if (b.mode === 'reunion' || b.mode === 'following') {
          continue;
        }
        if (rank < MAX_DOWNTOWN_BABIES) {
          if (b.mode !== 'village') {
            placeInVillage(b, rank);
          }
        } else {
          placeInFarmHut(b);
        }
      } else {
        b.mode = 'lost';
        b.x = b.def.x;
        b.z = b.def.z;
        b.y = getLostY(b.def);
        b.groundY = b.y;
        b.moveBlend = 0;
        b.hopHeight = 0;
        b.tiltX = 0;
        b.tiltZ = 0;
        b.bodyYawOffset = 0;
        b.scaleX = 1;
        b.scaleY = 1;
        b.reunionTimer = 0;
        b.followTimer = 0;
        b.root.visible = true;
        b.root.position.set(b.x, b.y, b.z);
        b.bodyPivot.position.set(0, 0, 0);
        b.bodyPivot.rotation.set(0, 0, 0);
        b.bodyPivot.scale.set(1, 1, 1);
        b.contactShadow.scale.setScalar(1);
      }
    }
  };

  const rescueBaby = (
    id: string,
    playerPos: THREE.Vector3,
    longFollow = false,
  ): BabyBunnyDef | null => {
    const entry = entries.find((b) => b.def.id === id && b.mode === 'lost');
    if (!entry) return null;
    entry.mode = 'reunion';
    entry.root.visible = true;
    entry.reunionTimer = 1.6;
    entry.longFollow = longFollow;
    entry.followTimer = longFollow ? 75.0 : 16.0;
    entry.followTrailTimer = 0;
    entry.hopPhase = 0;
    entry.bubbleSprite.visible = false;
    entry.bubbleMat.opacity = 0;
    entry.yaw = Math.atan2(playerPos.x - entry.x, playerPos.z - entry.z);
    spawnHeartsBurst(entry.x, entry.y, entry.z, 12);
    return entry.def;
  };

  const triggerVillageCelebrate = (id: string) => {
    const entry = entries.find((b) => b.def.id === id && b.mode === 'village');
    if (!entry) return;
    entry.celebrateTimer = 1.3;
    spawnHeartsBurst(entry.x, entry.y, entry.z, 6);
  };

  const settleFollowingToVillage = () => {
    for (const b of entries) {
      if (b.mode === 'reunion' || b.mode === 'following') {
        placeInVillage(b);
      }
    }
  };

  const findNearbyLostBaby: BabyBunnySystem['findNearbyLostBaby'] = (
    playerPos,
    maxDist = 3.25,
  ) => {
    let best: { def: BabyBunnyDef; x: number; y: number; z: number } | null = null;
    let bestDist = maxDist;
    for (const b of entries) {
      if (b.mode !== 'lost') continue;
      const horiz = Math.hypot(playerPos.x - b.x, playerPos.z - b.z);
      const vert = Math.abs(playerPos.y - b.y);
      if (horiz < bestDist && vert < 2.2) {
        bestDist = horiz;
        best = { def: b.def, x: b.x, y: b.y, z: b.z };
      }
    }
    return best;
  };

  const findNearbyVillageBaby: BabyBunnySystem['findNearbyVillageBaby'] = (
    playerPos,
    maxDist = 2.65,
    facingYaw,
  ) => {
    let best: { def: BabyBunnyDef; x: number; y: number; z: number } | null = null;
    let bestScore = Infinity;
    const fx = facingYaw !== undefined ? Math.sin(facingYaw) : 0;
    const fz = facingYaw !== undefined ? Math.cos(facingYaw) : 0;

    for (const b of entries) {
      if (b.mode !== 'village') continue;
      const dx = b.x - playerPos.x;
      const dz = b.z - playerPos.z;
      const horiz = Math.hypot(dx, dz);
      if (horiz >= maxDist) continue;

      let score = horiz;
      if (facingYaw !== undefined && horiz > 0.05) {
        const dot = (dx * fx + dz * fz) / horiz;
        score -= Math.max(0, dot) * 0.85;
      }
      if (score < bestScore) {
        bestScore = score;
        best = { def: b.def, x: b.x, y: b.y, z: b.z };
      }
    }
    return best;
  };

  const getBabyPosition = (id: string): { x: number; z: number } | null => {
    const entry = entries.find((b) => b.def.id === id);
    return entry ? { x: entry.x, z: entry.z } : null;
  };

  const getDowntownCount = () => countDowntownResidents();

  const getFarmHutCount = () =>
    entries.reduce((acc, item) => acc + (item.mode === 'farm_hut' ? 1 : 0), 0);

  const getFarmHutBunnyNames = () =>
    entries.filter((item) => item.mode === 'farm_hut').map((item) => item.def.name);

  let cachedExploredRef: string[] | null = null;
  let cachedExploredLen = -1;
  let cachedParsedCells: Array<{ x: number; z: number }> = [];

  const getMapStates = (
    exploredCells: string[],
    discoveredLandmarks: string[],
  ): BabyMapState[] => {
    if (cachedExploredRef !== exploredCells || cachedExploredLen !== exploredCells.length) {
      cachedExploredRef = exploredCells;
      cachedExploredLen = exploredCells.length;
      cachedParsedCells = exploredCells.map((cell) => {
        const comma = cell.indexOf(',');
        const cx = Number(cell.slice(0, comma));
        const cz = Number(cell.slice(comma + 1));
        return { x: cx * 10, z: cz * 10 };
      });
    }
    const parsedCells = cachedParsedCells;
    const activeLandmarks = LANDMARKS.filter((lm) => discoveredLandmarks.includes(lm.id));

    return entries.map((b) => {
      const rescued = b.mode !== 'lost';
      let discoveredNear = rescued;
      if (!rescued) {
        for (const c of parsedCells) {
          if (Math.hypot(b.def.x - c.x, b.def.z - c.z) <= 23) {
            discoveredNear = true;
            break;
          }
        }
        if (!discoveredNear) {
          for (const lm of activeLandmarks) {
            if (Math.hypot(b.def.x - lm.x, b.def.z - lm.z) <= 25) {
              discoveredNear = true;
              break;
            }
          }
        }
      }

      return {
        id: b.def.id,
        name: b.def.name,
        region: b.def.region,
        x: rescued ? b.homeX : b.def.x,
        z: rescued ? b.homeZ : b.def.z,
        rescued,
        discoveredNear,
        furColor: b.def.furColor,
        scarfColor: b.def.scarfColor,
      };
    });
  };

  const gatherCandidates: Array<{ entry: RuntimeBaby; dist: number }> = [];

  const update = (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    isInInterior: boolean,
    staticKeepOutZones?: ReadonlyArray<BabyKeepOutZone>,
    dynamicKeepOutZones?: ReadonlyArray<BabyKeepOutZone>,
  ) => {
    // Update floating heart & trail particles
    for (const p of hearts) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy *= 1 - dt * 1.4;
      p.mesh.rotation.y += dt * 2.8;
      const life = 1 - p.age / p.maxAge;
      p.mesh.scale.setScalar(p.baseScale * Math.sin(Math.min(1, p.age * 5) * Math.PI * 0.5) * life);
    }

    for (const p of trailPuffs) {
      if (!p.active) continue;
      p.age += dt;
      if (p.age >= p.maxAge) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const life = 1 - p.age / p.maxAge;
      p.mesh.scale.setScalar(p.baseScale * (0.4 + life * 0.8));
    }

    group.visible = !isInInterior;
    if (isInInterior) return;

    let followingRank = 0;

    // Check if the player is standing near an NPC, Order Board, car, or doorway so babies give polite space
    let playerInBusyZone = false;
    if (dynamicKeepOutZones) {
      for (let i = 0; i < dynamicKeepOutZones.length; i++) {
        const z = dynamicKeepOutZones[i];
        const r = z.radius + 1.1;
        const dx = playerPos.x - z.x;
        if (Math.abs(dx) >= r) continue;
        const dz = playerPos.z - z.z;
        if (Math.abs(dz) >= r) continue;
        if (dx * dx + dz * dz < r * r) {
          playerInBusyZone = true;
          break;
        }
      }
    }
    if (!playerInBusyZone && staticKeepOutZones) {
      for (let i = 0; i < staticKeepOutZones.length; i++) {
        const z = staticKeepOutZones[i];
        const r = z.radius + 1.1;
        const dx = playerPos.x - z.x;
        if (Math.abs(dx) >= r) continue;
        const dz = playerPos.z - z.z;
        if (Math.abs(dz) >= r) continue;
        if (dx * dx + dz * dz < r * r) {
          playerInBusyZone = true;
          break;
        }
      }
    }

    // Cap village babies greeting the player simultaneously to at most 3 closest awake babies
    gatherCandidates.length = 0;
    if (!playerInBusyZone) {
      for (const b of entries) {
        if (b.mode !== 'village' || b.villageRole === 'nap') continue;
        const d = Math.hypot(playerPos.x - b.x, playerPos.z - b.z);
        if (d < 7.5) {
          gatherCandidates.push({ entry: b, dist: d });
        }
      }
      if (gatherCandidates.length > 3) {
        gatherCandidates.sort((a, c) => a.dist - c.dist);
        gatherCandidates.length = 3;
      }
    }

    for (const b of entries) {
      if (b.mode === 'farm_hut') {
        continue;
      }
      const dxP = playerPos.x - b.x;
      const dzP = playerPos.z - b.z;
      const distToPlayer = Math.hypot(dxP, dzP);

      // LOST STATE: sit, gentle cozy tremble, look around, soft pulsing "!" bubble from ~15m away
      if (b.mode === 'lost') {
        // Phone-friendly LOD: skip per-frame animations when > 32m away
        if (distToPlayer > 32) {
          if (b.bubbleSprite.visible) {
            b.bubbleSprite.visible = false;
            b.bubbleMat.opacity = 0;
          }
          continue;
        }

        const shiver = Math.sin(time * 8.5 + b.phaseOffset) * 0.008;
        const lookAround = Math.sin(time * 1.35 + b.phaseOffset) * 0.48;
        const gentleBob = (Math.sin(time * 2.8 + b.phaseOffset) * 0.5 + 0.5) * 0.012;
        b.bodyPivot.position.set(shiver, gentleBob, 0);
        b.bodyPivot.scale.set(1, 1, 1);
        b.bodyPivot.rotation.set(0.04, 0, shiver * 0.9);
        b.headGroup.rotation.set(0.08, lookAround, Math.sin(time * 1.9 + b.phaseOffset) * 0.05);
        b.leftEar.rotation.set(0.18, 0, 0.52 + Math.sin(time * 4.5 + b.phaseOffset) * 0.06);
        b.rightEar.rotation.set(0.18, 0, -0.52 - Math.sin(time * 4.5 + b.phaseOffset) * 0.06);
        b.leftArm.position.y = 0.28;
        b.rightArm.position.y = 0.28;
        b.contactShadow.scale.setScalar(1);

        // Visible from ~15m away (fades smoothly 15m -> 17.5m)
        if (distToPlayer <= 17.5) {
          b.bubbleSprite.visible = true;
          const fade = THREE.MathUtils.clamp((17.5 - distToPlayer) / 2.5, 0, 1);
          const pulse = 0.94 + Math.sin(time * 3.8 + b.phaseOffset) * 0.08;
          b.bubbleMat.opacity = fade * (0.88 + Math.sin(time * 3.4 + b.phaseOffset) * 0.1);
          b.bubbleSprite.position.y = 1.34 + Math.sin(time * 3.0 + b.phaseOffset) * 0.07;
          b.bubbleSprite.scale.set(0.66 * pulse, 0.66 * pulse, 1);
        } else {
          b.bubbleSprite.visible = false;
          b.bubbleMat.opacity = 0;
        }
        continue;
      }

      // REUNION STATE: 2 smooth, full-arc joyful hops that land cleanly before following
      if (b.mode === 'reunion') {
        b.reunionTimer = Math.max(0, b.reunionTimer - dt);
        const p = 1 - b.reunionTimer / 1.6;
        // 2 complete smooth hops (starts at 0, lands cleanly at 0 at p=0.5 and p=1.0)
        const rawArc = Math.abs(Math.sin(p * Math.PI * 2));
        const targetHop = Math.pow(rawArc, 1.18) * 0.42;
        const targetScaleY = 1 + targetHop * 0.22;
        const targetScaleX = 1 / Math.sqrt(targetScaleY);
        const faceYaw = Math.atan2(dxP, dzP);
        b.yaw = dampAngle(b.yaw, faceYaw, 9, dt);
        b.root.rotation.y = b.yaw;

        b.hopHeight = THREE.MathUtils.damp(b.hopHeight, targetHop, 18, dt);
        b.scaleY = THREE.MathUtils.damp(b.scaleY, targetScaleY, 16, dt);
        b.scaleX = THREE.MathUtils.damp(b.scaleX, targetScaleX, 16, dt);
        b.bodyYawOffset = THREE.MathUtils.damp(b.bodyYawOffset, Math.sin(p * Math.PI * 2) * 0.24, 14, dt);
        b.tiltX = THREE.MathUtils.damp(b.tiltX, -targetHop * 0.14, 14, dt);

        b.bodyPivot.position.set(0, b.hopHeight, 0);
        b.bodyPivot.scale.set(b.scaleX, b.scaleY, b.scaleX);
        b.bodyPivot.rotation.set(b.tiltX, b.bodyYawOffset, 0);
        b.contactShadow.scale.setScalar(Math.max(0.55, 1 - b.hopHeight * 0.72));

        b.headGroup.rotation.x = THREE.MathUtils.damp(b.headGroup.rotation.x, -0.14, 12, dt);
        b.headGroup.rotation.y = THREE.MathUtils.damp(b.headGroup.rotation.y, 0, 12, dt);
        b.headGroup.rotation.z = THREE.MathUtils.damp(b.headGroup.rotation.z, Math.sin(p * Math.PI * 4) * 0.09, 12, dt);
        const earWiggle = Math.sin(p * Math.PI * 4) * 0.12;
        b.leftEar.rotation.set(-0.2 + earWiggle * 0.5, 0, 0.22 + earWiggle);
        b.rightEar.rotation.set(-0.2 + earWiggle * 0.5, 0, -0.22 - earWiggle);
        b.leftArm.position.y = 0.34 + b.hopHeight * 0.16;
        b.rightArm.position.y = 0.34 + b.hopHeight * 0.16;

        if (b.reunionTimer <= 0) {
          b.mode = 'following';
          b.hopPhase = 0;
        }
        continue;
      }

      // FOLLOWING STATE: hops smoothly behind player in a polite wide trailing arc, then settles in village
      if (b.mode === 'following') {
        followingRank += 1;
        b.followTimer -= dt;
        b.followTrailTimer -= dt;

        // Wide, polite V-trail behind/to the sides so rescued babies stay super cute without blocking the camera or play
        const backDist = (b.longFollow ? 2.55 : 2.0) + followingRank * 1.15;
        const sideSpread = b.longFollow ? 1.05 + (followingRank % 3) * 0.28 : 0.72;
        const sideOffset = (followingRank % 2 === 0 ? 1 : -1) * sideSpread;
        const targetX =
          playerPos.x - Math.sin(playerYaw) * backDist + Math.cos(playerYaw) * sideOffset;
        const targetZ =
          playerPos.z - Math.cos(playerYaw) * backDist - Math.sin(playerYaw) * sideOffset;
        const dxT = targetX - b.x;
        const dzT = targetZ - b.z;
        const distT = Math.hypot(dxT, dzT);

        let speed = 0;
        if (distT > 0.5) {
          const moveSpeed = Math.min(9.2, 4.4 + distT * 0.85);
          const step = Math.min(distT, moveSpeed * dt);
          b.x += (dxT / distT) * step;
          b.z += (dzT / distT) * step;
          b.yaw = dampAngle(b.yaw, Math.atan2(dxT, dzT), 9, dt);
          speed = moveSpeed;
        } else {
          b.yaw = dampAngle(b.yaw, Math.atan2(dxP, dzP), 7, dt);
        }

        // Prevent following babies from clipping into solid world structures or village projects
        for (const col of WORLD_LAYOUT.colliders) {
          const cdx = b.x - col.x;
          const cdz = b.z - col.z;
          const minR = col.radius + 0.36;
          const dSq = cdx * cdx + cdz * cdz;
          if (dSq < minR * minR) {
            const d = Math.sqrt(dSq) || 0.001;
            b.x = col.x + (cdx / d) * minR;
            b.z = col.z + (cdz / d) * minR;
          }
        }
        for (const vp of VILLAGE_PROJECTS) {
          const vdx = b.x - vp.x;
          const vdz = b.z - vp.z;
          const minR = 3.8 + 0.36;
          const dSq = vdx * vdx + vdz * vdz;
          if (dSq < minR * minR) {
            const d = Math.sqrt(dSq) || 0.001;
            b.x = vp.x + (vdx / d) * minR;
            b.z = vp.z + (vdz / d) * minR;
          }
        }

        const rawGroundY = getWalkableHeight(b.x, b.z);
        b.y = rawGroundY;
        b.groundY = THREE.MathUtils.damp(b.groundY, rawGroundY, 16, dt);
        b.root.position.set(b.x, b.groundY, b.z);
        b.root.rotation.y = b.yaw;

        const targetMove = speed > 0.25 ? Math.min(1, speed / 4.2) : 0;
        b.moveBlend = THREE.MathUtils.damp(b.moveBlend, targetMove, 8, dt);

        if (b.moveBlend > 0.05) {
          b.hopPhase += dt * (6.2 + b.moveBlend * 2.4);
          if (speed > 0.3 && b.followTrailTimer <= 0) {
            b.followTrailTimer = 0.26;
            spawnTrailPuff(b.x, b.groundY, b.z);
          }
        } else {
          // Smoothly finish current hop cycle cleanly on the ground
          const nearestRest = Math.round(b.hopPhase / Math.PI) * Math.PI;
          b.hopPhase = THREE.MathUtils.damp(b.hopPhase, nearestRest, 10, dt);
        }

        const hopArc = Math.pow(Math.abs(Math.sin(b.hopPhase)), 1.2) * 0.25 * b.moveBlend;
        const idleBreath = (1 - b.moveBlend) * (Math.sin(time * 2.6 + b.phaseOffset) * 0.5 + 0.5) * 0.014;
        const targetHop = hopArc + idleBreath;
        const targetScaleY = 1 + hopArc * 0.36;
        const targetScaleX = 1 / Math.sqrt(targetScaleY);
        const targetTiltX = Math.cos(b.hopPhase) * 0.11 * b.moveBlend;

        b.hopHeight = THREE.MathUtils.damp(b.hopHeight, targetHop, 18, dt);
        b.scaleY = THREE.MathUtils.damp(b.scaleY, targetScaleY, 14, dt);
        b.scaleX = THREE.MathUtils.damp(b.scaleX, targetScaleX, 14, dt);
        b.tiltX = THREE.MathUtils.damp(b.tiltX, targetTiltX, 12, dt);
        b.bodyYawOffset = THREE.MathUtils.damp(b.bodyYawOffset, 0, 12, dt);

        b.bodyPivot.position.set(0, b.hopHeight, 0);
        b.bodyPivot.scale.set(b.scaleX, b.scaleY, b.scaleX);
        b.bodyPivot.rotation.set(b.tiltX, b.bodyYawOffset, 0);
        b.contactShadow.scale.setScalar(Math.max(0.6, 1 - b.hopHeight * 0.72));

        b.headGroup.rotation.x = THREE.MathUtils.damp(b.headGroup.rotation.x, 0, 10, dt);
        b.headGroup.rotation.y = THREE.MathUtils.damp(b.headGroup.rotation.y, 0, 10, dt);
        b.headGroup.rotation.z = THREE.MathUtils.damp(b.headGroup.rotation.z, 0, 10, dt);
        const earSway = Math.sin(b.hopPhase - 0.5) * 0.11 * b.moveBlend;
        b.leftEar.rotation.set(-0.1 + earSway, 0, 0.2);
        b.rightEar.rotation.set(-0.1 + earSway, 0, -0.2);
        b.leftArm.position.y = 0.33;
        b.rightArm.position.y = 0.33;

        const distVillage = Math.hypot(b.x - 0, b.z - -6);
        const settleThreshold = b.longFollow ? 12.0 : 12.5;
        if (b.followTimer <= 0 || (distVillage < 14.5 && b.followTimer < settleThreshold)) {
          placeInVillage(b);
          spawnHeartsBurst(b.x, b.y, b.z, 5);
        }
        continue;
      }

      // VILLAGE RESIDENT STATE: play near well, wander, nap in the sun, gather around player when close
      if (distToPlayer > 34) {
        continue;
      }

      if (b.celebrateTimer > 0) {
        b.celebrateTimer = Math.max(0, b.celebrateTimer - dt);
      }

      // Lazily cache only colliders & static keep-out zones near this baby's home (cuts ~363 -> ~4 checks!)
      if (b.cachedHomeX !== b.homeX || b.cachedHomeZ !== b.homeZ) {
        b.cachedHomeX = b.homeX;
        b.cachedHomeZ = b.homeZ;
        b.nearbyColliders = WORLD_LAYOUT.colliders.filter(
          (col) => Math.abs(col.x - b.homeX) <= 15 + col.radius && Math.abs(col.z - b.homeZ) <= 15 + col.radius,
        );
        b.cachedStaticRef = null;
      }
      if (staticKeepOutZones && b.cachedStaticRef !== staticKeepOutZones) {
        b.cachedStaticRef = staticKeepOutZones;
        b.nearbyStaticZones = staticKeepOutZones.filter(
          (z) => Math.abs(z.x - b.homeX) <= 16 + z.radius && Math.abs(z.z - b.homeZ) <= 16 + z.radius,
        );
      }
      const localStaticZones = b.nearbyStaticZones;
      const localColliders = b.nearbyColliders ?? WORLD_LAYOUT.colliders;

      const clampOutOfZoneList = (
        tx: number,
        tz: number,
        zones: ReadonlyArray<BabyKeepOutZone> | undefined,
        pad: number,
      ): [number, number] => {
        let cx = tx;
        let cz = tz;
        if (!zones) return [cx, cz];
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          const safeRad = z.radius + pad;
          const kdx = cx - z.x;
          if (Math.abs(kdx) >= safeRad) continue;
          const kdz = cz - z.z;
          if (Math.abs(kdz) >= safeRad) continue;
          const distSq = kdx * kdx + kdz * kdz;
          if (distSq < safeRad * safeRad) {
            const kd = Math.sqrt(distSq);
            const nx = kd > 0.001 ? kdx / kd : Math.cos(b.phaseOffset);
            const nz = kd > 0.001 ? kdz / kd : Math.sin(b.phaseOffset);
            cx = z.x + nx * safeRad;
            cz = z.z + nz * safeRad;
          }
        }
        return [cx, cz];
      };
      const clampOutOfKeepOutZones = (tx: number, tz: number): [number, number] => {
        const [sx, sz] = clampOutOfZoneList(tx, tz, localStaticZones, 0.25);
        return clampOutOfZoneList(sx, sz, dynamicKeepOutZones, 0.25);
      };

      let moveSpeed = 0;
      const gatherRank = gatherCandidates.findIndex((c) => c.entry === b);
      const wantsGather = gatherRank !== -1;

      if (b.celebrateTimer > 0) {
        b.yaw = dampAngle(b.yaw, Math.atan2(dxP, dzP), 9, dt);
        const p = 1 - b.celebrateTimer / 1.3;
        // 2 smooth joyful hops that begin & land cleanly at y = 0
        const targetHop = Math.pow(Math.abs(Math.sin(p * Math.PI * 2)), 1.2) * 0.3;
        const targetScaleY = 1 + targetHop * 0.24;
        const targetScaleX = 1 / Math.sqrt(targetScaleY);

        b.hopHeight = THREE.MathUtils.damp(b.hopHeight, targetHop, 18, dt);
        b.scaleY = THREE.MathUtils.damp(b.scaleY, targetScaleY, 14, dt);
        b.scaleX = THREE.MathUtils.damp(b.scaleX, targetScaleX, 14, dt);
        b.tiltX = THREE.MathUtils.damp(b.tiltX, -targetHop * 0.12, 14, dt);
        b.bodyYawOffset = THREE.MathUtils.damp(b.bodyYawOffset, 0, 12, dt);

        b.bodyPivot.position.set(0, b.hopHeight, 0);
        b.bodyPivot.scale.set(b.scaleX, b.scaleY, b.scaleX);
        b.bodyPivot.rotation.set(b.tiltX, b.bodyYawOffset, 0);
        b.contactShadow.scale.setScalar(Math.max(0.6, 1 - b.hopHeight * 0.72));

        b.headGroup.rotation.x = THREE.MathUtils.damp(b.headGroup.rotation.x, -0.1, 12, dt);
        b.headGroup.rotation.y = THREE.MathUtils.damp(b.headGroup.rotation.y, 0, 12, dt);
        b.headGroup.rotation.z = THREE.MathUtils.damp(b.headGroup.rotation.z, Math.sin(p * Math.PI * 4) * 0.08, 12, dt);
        b.leftEar.rotation.set(-0.16, 0, 0.22);
        b.rightEar.rotation.set(-0.16, 0, -0.22);
        b.root.rotation.y = b.yaw;
        continue;
      }

      if (wantsGather && distToPlayer > 3.25) {
        // Polite 3-baby greeting halo (~3.1m radius) behind/beside the player
        const spreadAngle = playerYaw + Math.PI + (gatherRank - 1) * 0.72;
        const rawGx = playerPos.x + Math.sin(spreadAngle) * 3.05;
        const rawGz = playerPos.z + Math.cos(spreadAngle) * 3.05;
        const [gx, gz] = clampOutOfKeepOutZones(rawGx, rawGz);
        // Stay within Cloverfield Village bounds so they don't leave town
        if (Math.hypot(gx, gz + 5) < 15.5) {
          const dxG = gx - b.x;
          const dzG = gz - b.z;
          const dG = Math.hypot(dxG, dzG);
          if (dG > 0.55) {
            moveSpeed = Math.min(2.35, 1.1 + dG * 0.9);
            const step = Math.min(dG, moveSpeed * dt);
            b.x += (dxG / dG) * step;
            b.z += (dzG / dG) * step;
            b.yaw = dampAngle(b.yaw, Math.atan2(dxG, dzG), 7.5, dt);
          } else {
            b.yaw = dampAngle(b.yaw, Math.atan2(dxP, dzP), 7, dt);
          }
        }
      } else if (wantsGather && distToPlayer < 2.05) {
        // Gently back up a tiny step if player walks right into a greeting baby
        const awayX = b.x - playerPos.x;
        const awayZ = b.z - playerPos.z;
        const awayD = Math.hypot(awayX, awayZ) || 1;
        moveSpeed = 1.45;
        b.x += (awayX / awayD) * moveSpeed * dt;
        b.z += (awayZ / awayD) * moveSpeed * dt;
        b.yaw = dampAngle(b.yaw, Math.atan2(dxP, dzP), 7, dt);
      } else if (wantsGather) {
        b.yaw = dampAngle(b.yaw, Math.atan2(dxP, dzP), 7, dt);
      } else if (b.villageRole === 'well') {
        // Cheerfully orbit and play around the Stone Well (0, -7)
        const orbitAngle = time * 0.4 + b.phaseOffset;
        const rad = 2.95 + (b.phaseOffset % 1.0) * 0.95;
        const [tx, tz] = clampOutOfKeepOutZones(
          0.0 + Math.cos(orbitAngle) * rad,
          -7.0 + Math.sin(orbitAngle) * rad,
        );
        const dx = tx - b.x;
        const dz = tz - b.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.14) {
          moveSpeed = Math.min(1.8, d * 2.0);
          b.x += (dx / d) * moveSpeed * dt;
          b.z += (dz / d) * moveSpeed * dt;
          b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 6.5, dt);
        }
      } else if (b.villageRole === 'wander') {
        if (b.pauseTimer > 0) {
          b.pauseTimer -= dt;
        } else {
          const [tx, tz] = clampOutOfKeepOutZones(b.targetX, b.targetZ);
          const dx = tx - b.x;
          const dz = tz - b.z;
          const d = Math.hypot(dx, dz);
          if (d < 0.4) {
            b.pauseTimer = 1.8 + ((b.phaseOffset * 1.7) % 2.4);
            const a = time * 1.7 + b.phaseOffset * 3.1;
            const r = 1.6 + ((b.phaseOffset * 2.3) % 2.1);
            const [nextX, nextZ] = clampOutOfKeepOutZones(
              b.homeX + Math.cos(a) * r,
              b.homeZ + Math.sin(a) * r,
            );
            b.targetX = nextX;
            b.targetZ = nextZ;
          } else {
            moveSpeed = 1.65;
            const step = Math.min(d, moveSpeed * dt);
            b.x += (dx / d) * step;
            b.z += (dz / d) * step;
            b.yaw = dampAngle(b.yaw, Math.atan2(dx, dz), 6.5, dt);
          }
        }
      }

      const preClampX = b.x;
      const preClampZ = b.z;
      // Keep baby bunnies cleanly clear of nearby villagers, doors, chests, vehicles, stalls, docks & action spots
      if (localStaticZones) {
        const [sx, sz] = clampOutOfZoneList(b.x, b.z, localStaticZones, 0);
        b.x = sx;
        b.z = sz;
      }
      if (dynamicKeepOutZones) {
        const [dxz, dzz] = clampOutOfZoneList(b.x, b.z, dynamicKeepOutZones, 0);
        b.x = dxz;
        b.z = dzz;
      }
      if (Math.abs(b.x - preClampX) + Math.abs(b.z - preClampZ) > 0.18) {
        moveSpeed = Math.max(moveSpeed, 1.0);
      }

      // Keep village babies outside nearby solid building/structure colliders, village projects, and water
      for (let ci = 0; ci < localColliders.length; ci++) {
        const col = localColliders[ci];
        const minR = col.radius + 0.38;
        const cdx = b.x - col.x;
        if (Math.abs(cdx) >= minR) continue;
        const cdz = b.z - col.z;
        if (Math.abs(cdz) >= minR) continue;
        const dSq = cdx * cdx + cdz * cdz;
        if (dSq < minR * minR) {
          const d = Math.sqrt(dSq) || 0.001;
          b.x = col.x + (cdx / d) * minR;
          b.z = col.z + (cdz / d) * minR;
        }
      }
      for (let pi = 0; pi < VILLAGE_PROJECTS.length; pi++) {
        const vp = VILLAGE_PROJECTS[pi];
        const minR = 3.8 + 0.38;
        const vdx = b.x - vp.x;
        if (Math.abs(vdx) >= minR) continue;
        const vdz = b.z - vp.z;
        if (Math.abs(vdz) >= minR) continue;
        const dSq = vdx * vdx + vdz * vdz;
        if (dSq < minR * minR) {
          const d = Math.sqrt(dSq) || 0.001;
          b.x = vp.x + (vdx / d) * minR;
          b.z = vp.z + (vdz / d) * minR;
        }
      }
      if (
        (b.x !== preClampX || b.z !== preClampZ || moveSpeed > 0.05) &&
        (isPointInRiverOrLake(b.x, b.z, 0.8) || getStreamDepth(b.x, b.z) > 0.08)
      ) {
        b.x = b.homeX;
        b.z = b.homeZ;
      }

      const rawGroundY = getWalkableHeight(b.x, b.z);
      b.y = rawGroundY;
      b.groundY = THREE.MathUtils.damp(b.groundY, rawGroundY, 14, dt);
      b.root.position.set(b.x, b.groundY, b.z);
      b.root.rotation.y = b.yaw;

      if (b.villageRole === 'nap' && distToPlayer > 3.2) {
        // Cozy upright sun-doze pose with gentle breathing (natural proportions, no squishing)
        const breath = Math.sin(time * 1.8 + b.phaseOffset) * 0.016;
        b.moveBlend = THREE.MathUtils.damp(b.moveBlend, 0, 8, dt);
        b.hopHeight = THREE.MathUtils.damp(b.hopHeight, 0, 12, dt);
        b.scaleX = THREE.MathUtils.damp(b.scaleX, 1 + breath * 0.5, 10, dt);
        b.scaleY = THREE.MathUtils.damp(b.scaleY, 1 - breath * 0.4, 10, dt);
        b.tiltX = THREE.MathUtils.damp(b.tiltX, 0.04, 10, dt);
        b.tiltZ = THREE.MathUtils.damp(b.tiltZ, Math.sin(time * 0.9 + b.phaseOffset) * 0.025, 10, dt);

        b.bodyPivot.position.set(0, b.hopHeight, 0);
        b.bodyPivot.scale.set(b.scaleX, b.scaleY, b.scaleX);
        b.bodyPivot.rotation.set(b.tiltX, 0, b.tiltZ);
        b.contactShadow.scale.setScalar(1);
        b.headGroup.rotation.x = THREE.MathUtils.damp(b.headGroup.rotation.x, 0.22 + Math.sin(time * 1.4 + b.phaseOffset) * 0.04, 8, dt);
        b.headGroup.rotation.y = THREE.MathUtils.damp(b.headGroup.rotation.y, 0.14, 8, dt);
        b.headGroup.rotation.z = THREE.MathUtils.damp(b.headGroup.rotation.z, 0.07, 8, dt);
        b.leftEar.rotation.set(0.22, 0, 0.48);
        b.rightEar.rotation.set(0.22, 0, -0.48);
      } else {
        const targetMove = moveSpeed > 0.22 ? Math.min(1, moveSpeed / 1.8) : 0;
        b.moveBlend = THREE.MathUtils.damp(b.moveBlend, targetMove, 7.5, dt);

        if (b.moveBlend > 0.05) {
          b.hopPhase += dt * (5.6 + b.moveBlend * 1.8);
        } else {
          // Ease current hop phase smoothly to ground rest so babies never snap mid-air
          const nearestRest = Math.round(b.hopPhase / Math.PI) * Math.PI;
          b.hopPhase = THREE.MathUtils.damp(b.hopPhase, nearestRest, 9, dt);
        }

        const hopArc = Math.pow(Math.abs(Math.sin(b.hopPhase)), 1.25) * 0.17 * b.moveBlend;
        const idleBreath = (1 - b.moveBlend) * (Math.sin(time * 2.4 + b.phaseOffset) * 0.5 + 0.5) * 0.012;
        const targetHop = hopArc + idleBreath;
        const targetScaleY = 1 + hopArc * 0.32;
        const targetScaleX = 1 / Math.sqrt(targetScaleY);
        const targetTiltX = Math.cos(b.hopPhase) * 0.08 * b.moveBlend;

        b.hopHeight = THREE.MathUtils.damp(b.hopHeight, targetHop, 16, dt);
        b.scaleY = THREE.MathUtils.damp(b.scaleY, targetScaleY, 14, dt);
        b.scaleX = THREE.MathUtils.damp(b.scaleX, targetScaleX, 14, dt);
        b.tiltX = THREE.MathUtils.damp(b.tiltX, targetTiltX, 12, dt);
        b.tiltZ = THREE.MathUtils.damp(b.tiltZ, 0, 12, dt);
        b.bodyYawOffset = THREE.MathUtils.damp(b.bodyYawOffset, 0, 12, dt);

        b.bodyPivot.position.set(0, b.hopHeight, 0);
        b.bodyPivot.scale.set(b.scaleX, b.scaleY, b.scaleX);
        b.bodyPivot.rotation.set(b.tiltX, b.bodyYawOffset, b.tiltZ);
        b.contactShadow.scale.setScalar(Math.max(0.65, 1 - b.hopHeight * 0.72));

        b.headGroup.rotation.x = THREE.MathUtils.damp(b.headGroup.rotation.x, wantsGather ? -0.08 : 0, 8, dt);
        b.headGroup.rotation.y = THREE.MathUtils.damp(
          b.headGroup.rotation.y,
          Math.sin(time * 1.6 + b.phaseOffset) * 0.14,
          8,
          dt,
        );
        b.headGroup.rotation.z = THREE.MathUtils.damp(b.headGroup.rotation.z, 0, 8, dt);
        const earBounce = Math.sin(b.hopPhase - 0.5) * 0.1 * b.moveBlend;
        b.leftEar.rotation.set(-0.08 + earBounce, 0, 0.2);
        b.rightEar.rotation.set(-0.08 + earBounce, 0, -0.2);
        b.leftArm.position.y = 0.33;
        b.rightArm.position.y = 0.33;
      }
    }
  };

  return {
    group,
    syncRescued,
    rescueBaby,
    triggerVillageCelebrate,
    findNearbyLostBaby,
    findNearbyVillageBaby,
    getBabyPosition,
    getDowntownCount,
    getFarmHutCount,
    getFarmHutBunnyNames,
    getMapStates,
    settleFollowingToVillage,
    update,
    dispose: () => {
      [
        shadowGeo,
        torsoGeo,
        bellyGeo,
        headGeo,
        snoutGeo,
        noseGeo,
        eyeGeo,
        glintGeo,
        blushGeo,
        leftBabyEarGeos.outerGeo,
        leftBabyEarGeos.innerGeo,
        rightBabyEarGeos.outerGeo,
        rightBabyEarGeos.innerGeo,
        armGeo,
        footGeo,
        tailGeo,
        scarfRingGeo,
        scarfTailGeo,
        heartGeo,
        puffGeo,
      ].forEach((g) => g.dispose());
      furMatCache.forEach((m) => m.dispose());
      bellyMatCache.forEach((m) => m.dispose());
      innerEarMatCache.forEach((m) => m.dispose());
      scarfMatCache.forEach((m) => m.dispose());
      [eyeMat, glintMat, noseMat, blushMat, heartMatPink, heartMatCoral, puffMat].forEach((m) =>
        m.dispose(),
      );
      entries.forEach((b) => b.bubbleMat.dispose());
      bubbleTex.dispose();
    },
  };
}
