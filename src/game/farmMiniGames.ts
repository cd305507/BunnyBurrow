import * as THREE from 'three';
import { isPointInRiverOrLake } from './riverData';
import { getTerrainHeight, MEADOW_BARN_POS } from './worldData';

export type FarmMiniGameKind =
  | 'egg_scramble'
  | 'sheep_roundup'
  | 'horse_jumping'
  | 'tractor_course';

export interface ActiveFarmMiniGameHud {
  kind: FarmMiniGameKind;
  title: string;
  subtitle: string;
  progress: number;
  total: number;
  timeRemainingSec: number;
}

export interface FarmMiniGameResult {
  kind: FarmMiniGameKind;
  won: boolean;
  progress: number;
  total: number;
  elapsedSec: number;
}

export interface FarmMiniGameSystem {
  group: THREE.Group;
  isActive: () => boolean;
  getActiveKind: () => FarmMiniGameKind | null;
  startEggScramble: () => void;
  startSheepRoundup: () => void;
  cancel: () => void;
  getHud: () => ActiveFarmMiniGameHud | null;
  getNearestTarget: (playerPos: THREE.Vector3) => { x: number; z: number; label: string } | null;
  update: (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    onEggOrSheepPoint: (kind: FarmMiniGameKind, count: number, total: number) => void,
    onFinish: (result: FarmMiniGameResult) => void,
    onLambTagged?: (lambPos: { x: number; y: number; z: number }, followingCount: number, totalRemaining: number) => void,
  ) => void;
  dispose: () => void;
}

// Curated dry Buttercup Farm spots verified clear of Barn, Bunny Hut, Corral, Hay & Creek
const EGG_SPAWN_POOL: Array<[number, number]> = [
  [79, 44],
  [89, 46],
  [95, 38],
  [93, 27],
  [104, 28],
  [110, 38],
  [109, 52],
  [94, 51],
  [118, 30],
  [122, 14],
  [102, 18],
  [85, 22],
];

const SHEEP_SPAWN_POOL: Array<[number, number]> = [
  [106, 38],
  [108, 16],
  [122, 24],
  [98, 52],
  [120, 44],
];

const ROUNDUP_PEN_POS = { x: MEADOW_BARN_POS.x + 2.5, z: MEADOW_BARN_POS.z + 9.5 };
const ROUNDUP_PEN_RADIUS = 5.0;

interface EggActor {
  group: THREE.Group;
  x: number;
  z: number;
  baseY: number;
  collected: boolean;
  phase: number;
}

interface RunawayLambActor {
  group: THREE.Group;
  haloMesh: THREE.Mesh;
  x: number;
  z: number;
  yaw: number;
  vx: number;
  vz: number;
  following: boolean;
  herded: boolean;
  phase: number;
}

export function createFarmMiniGameSystem(): FarmMiniGameSystem {
  const group = new THREE.Group();
  group.name = 'FarmMiniGamesGroup';

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  let activeKind: FarmMiniGameKind | null = null;
  let timeRemaining = 0;
  let elapsed = 0;
  let totalCount = 0;
  let progressCount = 0;

  // --- Pool 1: 10 Glowing Pastel & Golden Farm Eggs ---
  const eggColors = [0xffd54f, 0xff8fab, 0x72efdd, 0xc77dff, 0xffb703];
  const eggGeo = trackGeo(new THREE.SphereGeometry(0.32, 14, 12));
  eggGeo.scale(0.84, 1.28, 0.84);
  const eggRingGeo = trackGeo(new THREE.TorusGeometry(0.54, 0.055, 8, 18));
  const eggBeaconGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.28, 2.8, 10, 1, true));
  const eggBeaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  const eggs: EggActor[] = [];
  for (let i = 0; i < 10; i++) {
    const eg = new THREE.Group();
    const isGolden = i % 3 === 0;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isGolden ? 0xffd54f : eggColors[i % eggColors.length],
        emissive: isGolden ? 0xd98a0b : 0x5c3a6e,
        emissiveIntensity: isGolden ? 0.55 : 0.22,
        roughness: 0.25,
        metalness: isGolden ? 0.55 : 0.12,
      }),
    );
    const mesh = new THREE.Mesh(eggGeo, mat);
    mesh.position.y = 0.52;
    mesh.castShadow = true;
    const ring = new THREE.Mesh(eggRingGeo, mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.08;
    const beacon = new THREE.Mesh(eggBeaconGeo, eggBeaconMat);
    beacon.position.y = 1.6;
    eg.add(mesh, ring, beacon);
    eg.visible = false;
    group.add(eg);
    eggs.push({ group: eg, x: 0, z: 0, baseY: 0, collected: true, phase: i * 0.9 });
  }

  // --- Pool 2: 5 Runaway Golden-Halo Lambs + Glowing Barn Roundup Pen Ring ---
  const penRingGroup = new THREE.Group();
  const penY = getTerrainHeight(ROUNDUP_PEN_POS.x, ROUNDUP_PEN_POS.z);
  penRingGroup.position.set(ROUNDUP_PEN_POS.x, penY + 0.12, ROUNDUP_PEN_POS.z);
  const penMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const penTorus = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(ROUNDUP_PEN_RADIUS, 0.16, 8, 36)),
    penMat,
  );
  penTorus.rotation.x = Math.PI / 2;
  const penFill = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(ROUNDUP_PEN_RADIUS - 0.15, 28)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x86efac,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  penFill.rotation.x = -Math.PI / 2;
  const penBeacon = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.15, 2.6, 12.5, 16, 1, true)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  );
  penBeacon.position.y = 6.2;
  penRingGroup.add(penTorus, penFill, penBeacon);
  penRingGroup.visible = false;
  group.add(penRingGroup);

  const woolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.92 }));
  const faceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3b32, roughness: 0.8 }));
  const haloMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.95 }),
  );
  const haloFollowingMat = trackMat(
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.95 }),
  );
  const lambBodyGeo = trackGeo(new THREE.SphereGeometry(0.42, 12, 10));
  const lambHeadGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
  const lambHaloGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 16));

  const lambs: RunawayLambActor[] = [];
  for (let i = 0; i < 5; i++) {
    const lg = new THREE.Group();
    const b1 = new THREE.Mesh(lambBodyGeo, woolMat);
    b1.position.set(0, 0.52, 0);
    b1.castShadow = true;
    const b2 = new THREE.Mesh(lambBodyGeo, woolMat);
    b2.scale.setScalar(0.8);
    b2.position.set(0, 0.56, -0.26);
    const hd = new THREE.Mesh(lambHeadGeo, faceMat);
    hd.position.set(0, 0.62, 0.44);
    const halo = new THREE.Mesh(lambHaloGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.32, 0);
    lg.add(b1, b2, hd, halo);
    lg.visible = false;
    group.add(lg);
    lambs.push({
      group: lg,
      haloMesh: halo,
      x: 0,
      z: 0,
      yaw: 0,
      vx: 0,
      vz: 0,
      following: false,
      herded: true,
      phase: i * 1.4,
    });
  }

  const hideAll = () => {
    eggs.forEach((e) => {
      e.collected = true;
      e.group.visible = false;
    });
    lambs.forEach((l) => {
      l.following = false;
      l.herded = true;
      l.haloMesh.material = haloMat;
      l.group.visible = false;
    });
    penRingGroup.visible = false;
  };

  const startEggScramble = () => {
    hideAll();
    activeKind = 'egg_scramble';
    timeRemaining = 40;
    elapsed = 0;
    totalCount = eggs.length;
    progressCount = 0;

    // Pick 10 positions from EGG_SPAWN_POOL with tiny random jitter
    const shuffled = [...EGG_SPAWN_POOL].sort(() => Math.random() - 0.5);
    for (let i = 0; i < eggs.length; i++) {
      const [bx, bz] = shuffled[i % shuffled.length];
      const ex = bx + (Math.random() - 0.5) * 3.0;
      const ez = bz + (Math.random() - 0.5) * 3.0;
      const ey = getTerrainHeight(ex, ez);
      eggs[i].x = ex;
      eggs[i].z = ez;
      eggs[i].baseY = ey;
      eggs[i].collected = false;
      eggs[i].group.position.set(ex, ey, ez);
      eggs[i].group.visible = true;
    }
  };

  const startSheepRoundup = () => {
    hideAll();
    activeKind = 'sheep_roundup';
    timeRemaining = 50;
    elapsed = 0;
    totalCount = lambs.length;
    progressCount = 0;
    penRingGroup.visible = true;

    for (let i = 0; i < lambs.length; i++) {
      const [lx, lz] = SHEEP_SPAWN_POOL[i];
      const ly = getTerrainHeight(lx, lz);
      lambs[i].x = lx;
      lambs[i].z = lz;
      lambs[i].vx = 0;
      lambs[i].vz = 0;
      lambs[i].yaw = Math.random() * Math.PI * 2;
      lambs[i].following = false;
      lambs[i].herded = false;
      lambs[i].haloMesh.material = haloMat;
      lambs[i].group.position.set(lx, ly, lz);
      lambs[i].group.visible = true;
    }
  };

  const cancel = () => {
    activeKind = null;
    hideAll();
  };

  const getHud = (): ActiveFarmMiniGameHud | null => {
    if (!activeKind) return null;
    if (activeKind === 'egg_scramble') {
      return {
        kind: activeKind,
        title: 'Golden Egg Scramble',
        subtitle: `Collect all ${totalCount} glowing farm eggs!`,
        progress: progressCount,
        total: totalCount,
        timeRemainingSec: Math.max(0, timeRemaining),
      };
    }
    const followingCount = lambs.filter((l) => l.following && !l.herded).length;
    return {
      kind: activeKind,
      title: 'Sunny Sheep Roundup',
      subtitle:
        followingCount > 0
          ? `${followingCount} ${followingCount === 1 ? 'lamb' : 'lambs'} following! Lead to the green Barn Pen!`
          : 'Run up to golden-halo lambs so they follow you to the Barn Pen!',
      progress: progressCount,
      total: totalCount,
      timeRemainingSec: Math.max(0, timeRemaining),
    };
  };

  const getNearestTarget = (
    playerPos: THREE.Vector3,
  ): { x: number; z: number; label: string } | null => {
    if (!activeKind) return null;
    if (activeKind === 'egg_scramble') {
      let best: EggActor | null = null;
      let bestD = Infinity;
      for (const e of eggs) {
        if (e.collected) continue;
        const d = Math.hypot(e.x - playerPos.x, e.z - playerPos.z);
        if (d < bestD) {
          bestD = d;
          best = e;
        }
      }
      return best ? { x: best.x, z: best.z, label: 'Golden Egg' } : null;
    }
    let bestL: RunawayLambActor | null = null;
    let bestD = Infinity;
    let followingCount = 0;
    for (const l of lambs) {
      if (l.herded) continue;
      if (l.following) {
        followingCount += 1;
        continue;
      }
      const d = Math.hypot(l.x - playerPos.x, l.z - playerPos.z);
      if (d < bestD) {
        bestD = d;
        bestL = l;
      }
    }
    if (!bestL && followingCount > 0) {
      return { x: ROUNDUP_PEN_POS.x, z: ROUNDUP_PEN_POS.z, label: 'Green Barn Pen' };
    }
    if (!bestL) return null;
    return { x: bestL.x, z: bestL.z, label: 'Golden-Halo Lamb' };
  };

  const update: FarmMiniGameSystem['update'] = (
    time,
    dt,
    playerPos,
    onEggOrSheepPoint,
    onFinish,
    onLambTagged,
  ) => {
    if (!activeKind) return;

    elapsed += dt;
    timeRemaining -= dt;

    if (activeKind === 'egg_scramble') {
      for (const e of eggs) {
        if (e.collected) continue;
        e.group.position.y = e.baseY + Math.sin(time * 3.8 + e.phase) * 0.14;
        e.group.rotation.y = time * 2.2 + e.phase;
        const dist = Math.hypot(playerPos.x - e.x, playerPos.z - e.z);
        if (dist < 2.05) {
          e.collected = true;
          e.group.visible = false;
          progressCount += 1;
          onEggOrSheepPoint('egg_scramble', progressCount, totalCount);
          if (progressCount >= totalCount) {
            const res: FarmMiniGameResult = {
              kind: 'egg_scramble',
              won: true,
              progress: progressCount,
              total: totalCount,
              elapsedSec: elapsed,
            };
            cancel();
            onFinish(res);
            return;
          }
        }
      }
    } else if (activeKind === 'sheep_roundup') {
      const pulse = 1 + Math.sin(time * 4.2) * 0.05;
      penTorus.scale.setScalar(pulse);
      penBeacon.rotation.y = time * 0.8;

      let followIdx = 0;
      for (const l of lambs) {
        if (l.herded) continue;
        const dxP = playerPos.x - l.x;
        const dzP = playerPos.z - l.z;
        const distP = Math.hypot(dxP, dzP);

        // Immediately tag any golden-halo lamb when the player runs near it!
        if (!l.following && distP < 3.7) {
          l.following = true;
          l.haloMesh.material = haloFollowingMat;
          const lyNow = getTerrainHeight(l.x, l.z);
          const remainingUntagged = lambs.filter((x) => !x.herded && !x.following).length;
          const followingCount = lambs.filter((x) => !x.herded && x.following).length;
          onLambTagged?.({ x: l.x, y: lyNow + 0.9, z: l.z }, followingCount, remainingUntagged);
        }

        if (l.following) {
          // Cute bouncy follow train straight behind the bunny toward the Barn Pen!
          const desiredDist = 1.9 + followIdx * 1.45;
          followIdx += 1;
          if (distP > desiredDist) {
            const pullSpeed = Math.min(10.5, 4.2 + (distP - desiredDist) * 2.4);
            l.vx = (dxP / (distP || 1)) * pullSpeed;
            l.vz = (dzP / (distP || 1)) * pullSpeed;
          } else {
            const damp = Math.exp(-7 * dt);
            l.vx *= damp;
            l.vz *= damp;
          }
          const nextX = l.x + l.vx * dt;
          const nextZ = l.z + l.vz * dt;
          if (!isPointInRiverOrLake(nextX, nextZ, 2.0)) {
            l.x = nextX;
            l.z = nextZ;
          }
        } else {
          // Subtle playful waiting hop & pulsing golden halo so player instantly spots untagged lambs
          l.vx *= Math.exp(-4 * dt);
          l.vz *= Math.exp(-4 * dt);
        }

        const spd = Math.hypot(l.vx, l.vz);
        if (spd > 0.35) {
          l.yaw = Math.atan2(l.vx, l.vz);
        } else {
          // Face the player eagerly when waiting or stopped
          l.yaw = Math.atan2(dxP, dzP);
        }
        const ly = getTerrainHeight(l.x, l.z);
        const hop = l.following
          ? Math.abs(Math.sin(time * 10.5 + l.phase)) * (spd > 0.4 ? 0.32 : 0.14)
          : Math.abs(Math.sin(time * 3.6 + l.phase)) * 0.14;
        l.haloMesh.position.y = 1.32 + Math.sin(time * 4.5 + l.phase) * 0.12;
        l.haloMesh.scale.setScalar(l.following ? 1.15 : 1 + Math.sin(time * 5 + l.phase) * 0.12);
        l.group.position.set(l.x, ly + hop, l.z);
        l.group.rotation.y = l.yaw;

        // Check if lamb (or the player leading a following lamb) reached the glowing green Barn Pen!
        const distPen = Math.hypot(l.x - ROUNDUP_PEN_POS.x, l.z - ROUNDUP_PEN_POS.z);
        const playerDistPen = Math.hypot(playerPos.x - ROUNDUP_PEN_POS.x, playerPos.z - ROUNDUP_PEN_POS.z);
        if (distPen < ROUNDUP_PEN_RADIUS + 1.0 || (l.following && playerDistPen < ROUNDUP_PEN_RADIUS)) {
          l.herded = true;
          l.following = false;
          l.group.visible = false;
          progressCount += 1;
          onEggOrSheepPoint('sheep_roundup', progressCount, totalCount);
          if (progressCount >= totalCount) {
            const res: FarmMiniGameResult = {
              kind: 'sheep_roundup',
              won: true,
              progress: progressCount,
              total: totalCount,
              elapsedSec: elapsed,
            };
            cancel();
            onFinish(res);
            return;
          }
        }
      }
    }

    if (timeRemaining <= 0) {
      const res: FarmMiniGameResult = {
        kind: activeKind,
        won: false,
        progress: progressCount,
        total: totalCount,
        elapsedSec: elapsed,
      };
      cancel();
      onFinish(res);
    }
  };

  return {
    group,
    isActive: () => activeKind !== null,
    getActiveKind: () => activeKind,
    startEggScramble,
    startSheepRoundup,
    cancel,
    getHud,
    getNearestTarget,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}
