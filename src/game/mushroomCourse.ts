import * as THREE from 'three';
import { getTerrainHeight } from './worldData';

export const MUSHROOM_COURSE_ID = 'mushroom_bounce_woods';
export const MUSHROOM_COURSE_NAME = 'Whispering Woods Toadstool Hop';
export const MUSHROOM_COURSE_TIME_LIMIT = 48;
export const MUSHROOM_COURSE_CENTER = { x: -94.0, z: -13.5 };
export const MUSHROOM_COURSE_START_POS = { x: -79.2, z: -11.5 };

export interface CourseMushroomDef {
  index: number;
  x: number;
  z: number;
  height: number; // Top cap surface height above terrain
  capRadius: number;
  capHex: number;
  spotHex: number;
  glowHex: number;
}

export const COURSE_MUSHROOMS: CourseMushroomDef[] = [
  { index: 0, x: -84.2, z: -14.2, height: 1.15, capRadius: 2.35, capHex: 0xe64545, spotHex: 0xfff8e7, glowHex: 0xffd166 },
  { index: 1, x: -89.6, z: -18.4, height: 1.75, capRadius: 2.3, capHex: 0xf4a825, spotHex: 0xfff8dc, glowHex: 0xffe478 },
  { index: 2, x: -95.8, z: -21.2, height: 2.3, capRadius: 2.25, capHex: 0x9b6be8, spotHex: 0xf4e8ff, glowHex: 0xd6b5ff },
  { index: 3, x: -101.8, z: -17.8, height: 2.75, capRadius: 2.3, capHex: 0x26b8a8, spotHex: 0xe2fffa, glowHex: 0x7efce8 },
  { index: 4, x: -104.2, z: -11.2, height: 2.35, capRadius: 2.3, capHex: 0xe8536a, spotHex: 0xfff1f4, glowHex: 0xffa6b8 },
  { index: 5, x: -100.6, z: -5.0, height: 2.85, capRadius: 2.25, capHex: 0xf08c24, spotHex: 0xfff6dd, glowHex: 0xffd27a },
  { index: 6, x: -94.2, z: -3.2, height: 2.2, capRadius: 2.3, capHex: 0x4dbf5e, spotHex: 0xebffed, glowHex: 0x96f7a4 },
  { index: 7, x: -88.4, z: -6.4, height: 1.75, capRadius: 2.3, capHex: 0x7a74eb, spotHex: 0xefeeff, glowHex: 0xbcb8ff },
  { index: 8, x: -83.2, z: -7.4, height: 2.35, capRadius: 2.5, capHex: 0xff5a8a, spotHex: 0xfff7b8, glowHex: 0xffe066 },
];

/**
 * Pure walkable cap height query for all 9 Whispering Woods Toadstool Hop caps.
 * Hooked directly into worldData.ts getWalkableHeight so the bunny lands cleanly on every cap!
 */
export function getMushroomCourseWalkableHeight(
  x: number,
  z: number,
  actorY?: number,
): number | null {
  // Fast bounding-box rejection outside the glade
  if (x < -108.5 || x > -79.5 || z < -25.0 || z > 0.5) return null;

  let bestY: number | null = null;
  for (let i = 0; i < COURSE_MUSHROOMS.length; i++) {
    const m = COURSE_MUSHROOMS[i];
    const d = Math.hypot(x - m.x, z - m.z);
    if (d <= m.capRadius + 0.12) {
      const baseH = getTerrainHeight(m.x, m.z);
      const frac = Math.min(1, d / (m.capRadius + 0.12));
      const dome = Math.sqrt(Math.max(0, 1 - frac * frac * 0.55));
      const topY = baseH + m.height + 0.18 * dome;
      // Only snap onto cap if actor is above stalk or querying static height
      if (actorY === undefined || actorY >= topY - 1.15) {
        if (bestY === null || topY > bestY) {
          bestY = topY;
        }
      }
    }
  }
  return bestY;
}

export interface MushroomCourseStepResult {
  bouncedCapIndex: number | null;
  bounceVy: number;
  hitTargetIndex: number | null;
  completedCourse: boolean;
  elapsedSec: number;
  timedOut: boolean;
}

export interface MushroomCourseRuntime {
  group: THREE.Group;
  isActive: () => boolean;
  startCourse: () => void;
  cancelCourse: () => void;
  getNextTargetPos: (out: THREE.Vector3) => boolean;
  getHudProgress: () => {
    active: boolean;
    name: string;
    timeLeft: number;
    elapsed: number;
    collected: number;
    total: number;
  } | null;
  update: (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    playerVelY: number,
    isMounted: boolean,
  ) => MushroomCourseStepResult;
  dispose: () => void;
}

function makeCourseSignTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3b2416';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);
  ctx.fillStyle = '#fff8e1';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText('TOADSTOOL HOP', 256, 70);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Bounce Mushroom to Mushroom!', 256, 130);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMushroomCourseSystem(): MushroomCourseRuntime {
  const group = new THREE.Group();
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

  const stalkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7ecd6, roughness: 0.78 }));
  const gillMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe5d2b0, roughness: 0.85 }));
  const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.86 }));
  const mossPadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8f4c, roughness: 0.9 }));

  const targetHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffb703,
      emissiveIntensity: 1.3,
      roughness: 0.25,
    }),
  );
  const clearedHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    }),
  );

  // Build Start Toadstool Arch & Wooden Signpost at MUSHROOM_COURSE_START_POS
  {
    const baseY = getTerrainHeight(MUSHROOM_COURSE_START_POS.x, MUSHROOM_COURSE_START_POS.z);
    const archGroup = new THREE.Group();
    archGroup.position.set(MUSHROOM_COURSE_START_POS.x, baseY, MUSHROOM_COURSE_START_POS.z);
    archGroup.rotation.y = -Math.PI * 0.68;

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 2.7, 8));
    [-1.45, 1.45].forEach((px) => {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 1.35, 0);
      post.castShadow = true;
      archGroup.add(post);

      // Cute mini red toadstool ornament atop each gate post
      const miniCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.45, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xe64545, roughness: 0.52 })),
      );
      miniCap.position.set(px, 2.66, 0);
      miniCap.castShadow = true;
      archGroup.add(miniCap);
    });

    const signTex = makeCourseSignTexture();
    texs.push(signTex);
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.15, 1.1, 0.14)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })),
    );
    signBoard.position.set(0, 2.55, 0);
    signBoard.castShadow = true;
    archGroup.add(signBoard);

    // Mossy stepping stone start mat
    const startMat = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.45, 1.6, 0.14, 16)),
      mossPadMat,
    );
    startMat.position.set(0, 0.07, 0.8);
    startMat.receiveShadow = true;
    archGroup.add(startMat);

    group.add(archGroup);
  }

  // Build all 9 giant bouncy toadstool platforms
  interface MushVisual {
    def: CourseMushroomDef;
    baseY: number;
    topY: number;
    root: THREE.Group;
    capGroup: THREE.Group;
    haloRing: THREE.Mesh;
    beaconArrow: THREE.Mesh;
    squash: number; // 0..1 animation bounce spring
    cooldown: number;
  }

  const mushVisuals: MushVisual[] = [];
  const spotGeo = trackGeo(new THREE.SphereGeometry(0.28, 8, 6));
  const beaconGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));

  for (let i = 0; i < COURSE_MUSHROOMS.length; i++) {
    const def = COURSE_MUSHROOMS[i];
    const baseY = getTerrainHeight(def.x, def.z);
    const topY = baseY + def.height + 0.18;

    const root = new THREE.Group();
    root.position.set(def.x, baseY, def.z);

    // Mossy collar base around stalk
    const mossBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(def.capRadius * 0.42, def.capRadius * 0.56, 0.24, 12)),
      mossPadMat,
    );
    mossBase.position.y = 0.12;
    mossBase.receiveShadow = true;
    root.add(mossBase);

    // Sculpted slightly-flared cream stalk
    const stalkH = Math.max(0.7, def.height - 0.18);
    const stalk = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(def.capRadius * 0.26, def.capRadius * 0.36, stalkH, 12)),
      stalkMat,
    );
    stalk.position.y = stalkH * 0.5;
    stalk.castShadow = true;
    stalk.receiveShadow = true;
    root.add(stalk);

    // Animated springy cap group (squashes & bounces on landing!)
    const capGroup = new THREE.Group();
    capGroup.position.y = stalkH;
    root.add(capGroup);

    const capMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: def.capHex,
        emissive: def.glowHex,
        emissiveIntensity: 0.14,
        roughness: 0.45,
      }),
    );
    const spotMat = trackMat(new THREE.MeshStandardMaterial({ color: def.spotHex, roughness: 0.55 }));

    // Underside gill disc
    const gills = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(def.capRadius * 0.94, def.capRadius * 0.3, 0.22, 16)),
      gillMat,
    );
    gills.position.y = 0.04;
    capGroup.add(gills);

    // Wide bouncy domed mushroom cap
    const capGeo = trackGeo(
      new THREE.SphereGeometry(def.capRadius, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    );
    const capMesh = new THREE.Mesh(capGeo, capMat);
    capMesh.scale.set(1, 0.44, 1);
    capMesh.position.y = 0.06;
    capMesh.castShadow = true;
    capMesh.receiveShadow = true;
    capGroup.add(capMesh);

    // 7 playful polka dots arranged around the mushroom cap
    for (let s = 0; s < 7; s++) {
      const isCenter = s === 0;
      const a = (s / 6) * Math.PI * 2 + i * 0.7;
      const r = isCenter ? 0 : def.capRadius * 0.56;
      const dot = new THREE.Mesh(spotGeo, spotMat);
      dot.scale.set(isCenter ? 1.45 : 1.05, 0.38, isCenter ? 1.45 : 1.05);
      dot.position.set(
        Math.cos(a) * r,
        isCenter ? def.capRadius * 0.44 + 0.05 : def.capRadius * 0.34 + 0.04,
        Math.sin(a) * r,
      );
      capGroup.add(dot);
    }

    // Floating golden target halo ring around cap (glows brightly on the active target mushroom!)
    const haloRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(def.capRadius * 0.88, 0.11, 8, 28)),
      targetHaloMat.clone(),
    );
    mats.push(haloRing.material as THREE.Material);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = 1.08;
    haloRing.visible = false;
    capGroup.add(haloRing);

    // Bobbing diamond beacon above the next target mushroom
    const beaconArrow = new THREE.Mesh(beaconGeo, targetHaloMat);
    beaconArrow.position.y = 2.15;
    beaconArrow.visible = false;
    capGroup.add(beaconArrow);

    group.add(root);
    mushVisuals.push({
      def,
      baseY,
      topY,
      root,
      capGroup,
      haloRing,
      beaconArrow,
      squash: 0,
      cooldown: 0,
    });
  }

  let active = false;
  let nextIndex = 0;
  let elapsedSec = 0;
  let timeLeft = MUSHROOM_COURSE_TIME_LIMIT;

  const syncVisualRings = () => {
    for (let i = 0; i < mushVisuals.length; i++) {
      const mv = mushVisuals[i];
      if (!active) {
        mv.haloRing.visible = false;
        mv.beaconArrow.visible = false;
      } else if (i === nextIndex) {
        mv.haloRing.visible = true;
        mv.haloRing.material = targetHaloMat;
        mv.beaconArrow.visible = true;
      } else if (i < nextIndex) {
        mv.haloRing.visible = true;
        mv.haloRing.material = clearedHaloMat;
        mv.beaconArrow.visible = false;
      } else {
        mv.haloRing.visible = false;
        mv.beaconArrow.visible = false;
      }
    }
  };

  const startCourse = () => {
    active = true;
    nextIndex = 0;
    elapsedSec = 0;
    timeLeft = MUSHROOM_COURSE_TIME_LIMIT;
    for (const mv of mushVisuals) {
      mv.cooldown = 0;
      mv.squash = 0;
    }
    syncVisualRings();
  };

  const cancelCourse = () => {
    active = false;
    nextIndex = 0;
    syncVisualRings();
  };

  const getNextTargetPos = (out: THREE.Vector3): boolean => {
    if (!active || nextIndex >= mushVisuals.length) return false;
    const mv = mushVisuals[nextIndex];
    out.set(mv.def.x, mv.topY + 1.2, mv.def.z);
    return true;
  };

  const getHudProgress = () => {
    if (!active) return null;
    return {
      active: true,
      name: MUSHROOM_COURSE_NAME,
      timeLeft,
      elapsed: elapsedSec,
      collected: nextIndex,
      total: COURSE_MUSHROOMS.length,
    };
  };

  const update = (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    playerVelY: number,
    isMounted: boolean,
  ): MushroomCourseStepResult => {
    const res: MushroomCourseStepResult = {
      bouncedCapIndex: null,
      bounceVy: 0,
      hitTargetIndex: null,
      completedCourse: false,
      elapsedSec,
      timedOut: false,
    };

    if (active) {
      elapsedSec += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      if (timeLeft <= 0) {
        active = false;
        syncVisualRings();
        res.timedOut = true;
        return res;
      }
    }

    // Animate squash-and-rebound + beacon pulse on all 9 mushrooms
    for (let i = 0; i < mushVisuals.length; i++) {
      const mv = mushVisuals[i];
      if (mv.cooldown > 0) mv.cooldown = Math.max(0, mv.cooldown - dt);

      if (mv.squash > 0.001) {
        mv.squash = Math.max(0, mv.squash - dt * 3.4);
        const spring = Math.sin(mv.squash * Math.PI * 2.5) * mv.squash * 0.28;
        mv.capGroup.scale.set(1 + spring * 0.55, Math.max(0.65, 1 - spring * 1.1), 1 + spring * 0.55);
      } else {
        mv.capGroup.scale.set(1, 1, 1);
      }

      if (mv.haloRing.visible) {
        const isNext = active && i === nextIndex;
        const pulse = isNext ? 1 + Math.sin(time * 5.2) * 0.09 : 0.95;
        mv.haloRing.scale.setScalar(pulse);
        mv.haloRing.position.y = isNext ? 1.15 + Math.sin(time * 4.2) * 0.16 : 0.72;
        if (mv.beaconArrow.visible) {
          mv.beaconArrow.rotation.y = time * 2.8;
          mv.beaconArrow.position.y = 2.2 + Math.sin(time * 4.8) * 0.24;
        }
      }
    }

    // Skip landing detection while riding a vehicle/boat or outside glade
    if (isMounted) return res;
    if (
      playerPos.x < -109 ||
      playerPos.x > -78 ||
      playerPos.z < -26 ||
      playerPos.z > 1
    ) {
      return res;
    }

    // Check landing on any course mushroom cap!
    for (let i = 0; i < mushVisuals.length; i++) {
      const mv = mushVisuals[i];
      if (mv.cooldown > 0) continue;
      const d = Math.hypot(playerPos.x - mv.def.x, playerPos.z - mv.def.z);
      const nearTop = playerPos.y >= mv.topY - 0.45 && playerPos.y <= mv.topY + 0.85;
      if (d <= mv.def.capRadius + 0.2 && nearTop && playerVelY <= 1.2) {
        mv.squash = 1.0;
        mv.cooldown = 0.45;
        res.bouncedCapIndex = i;
        // Generous bouncy toadstool trampoline lift so jumping cap-to-cap feels effortless & joyful!
        res.bounceVy = active ? 12.2 : 11.2;

        if (active && i === nextIndex) {
          res.hitTargetIndex = i;
          nextIndex += 1;
          if (nextIndex >= mushVisuals.length) {
            active = false;
            res.completedCourse = true;
            res.elapsedSec = elapsedSec;
          }
          syncVisualRings();
        }
        break;
      }
    }

    return res;
  };

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    group,
    isActive: () => active,
    startCourse,
    cancelCourse,
    getNextTargetPos,
    getHudProgress,
    update,
    dispose,
  };
}
