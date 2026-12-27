import * as THREE from 'three';
import { ProceduralMaterialSet } from './materials';
import { CollectibleDef, CollectibleType } from './types';
import { getWalkableHeight } from './worldData';

interface InstancedPartRef {
  mesh: THREE.Mesh;
  batchIndex: number;
}

interface InstancedBatch {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow: boolean;
  capacity: number;
  instancedMesh: THREE.InstancedMesh;
  count: number;
}

interface ActiveCollectible {
  def: CollectibleDef;
  group: THREE.Group;
  model: THREE.Group;
  ring: THREE.Mesh;
  parts: InstancedPartRef[];
  baseY: number;
  originX: number;
  originZ: number;
  collected: boolean;
  regrowAt: number; // elapsed seconds when this item naturally sprouts back
  sproutAnim: number; // 0..1 pop-up spring animation when regrowing
  magnetActive: boolean;
  phase: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export interface CollectiblesSystem {
  group: THREE.Group;
  markCollected: (ids: string[]) => void;
  resetAll: () => void;
  regrowOutdoor: (includeBonusGolden?: number) => string[];
  setActiveInterior: (interiorId: string | null) => void;
  spawnEffectBurst: (x: number, y: number, z: number, type: CollectibleType | 'splash' | 'petal', count?: number) => void;
  update: (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    onCollect: (def: CollectibleDef) => void,
    onAutoRegrow?: (regrownIds: string[]) => void,
  ) => void;
  dispose: () => void;
}

export function createCollectiblesSystem(
  defs: CollectibleDef[],
  initiallyCollectedIds: string[],
  materials: ProceduralMaterialSet,
): CollectiblesSystem {
  const group = new THREE.Group();
  const outdoorGroup = new THREE.Group();
  outdoorGroup.name = 'collectibles_outdoor';
  const burstsGroup = new THREE.Group();
  burstsGroup.name = 'collectibles_bursts';
  group.add(outdoorGroup, burstsGroup);
  const indoorGroups = new Map<string, THREE.Group>();
  let activeInteriorId: string | null = null;
  const collectedSet = new Set(initiallyCollectedIds);

  // Shared geometries
  const carrotBodyGeo = new THREE.ConeGeometry(0.17, 0.65, 10);
  carrotBodyGeo.rotateX(Math.PI);
  const frondGeo = new THREE.ConeGeometry(0.06, 0.28, 6);
  const cloverLeafGeo = new THREE.SphereGeometry(0.18, 10, 8);
  cloverLeafGeo.scale(1.15, 0.34, 1.25);
  const cloverStemGeo = new THREE.CylinderGeometry(0.032, 0.04, 0.32, 8);
  const cloverGemGeo = new THREE.SphereGeometry(0.08, 10, 8);
  const cloverBeamGeo = new THREE.CylinderGeometry(0.16, 0.36, 2.6, 12, 1, true);
  const berryOrbGeo = new THREE.SphereGeometry(0.13, 10, 8);
  const berryLeafGeo = new THREE.ConeGeometry(0.08, 0.16, 5);
  const mushStemGeo = new THREE.CylinderGeometry(0.075, 0.1, 0.28, 8);
  const mushCapGeo = new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const haloGeo = new THREE.TorusGeometry(0.46, 0.038, 8, 22);
  const groundRingGeo = new THREE.RingGeometry(0.38, 0.56, 24);
  const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
  const particleGeo = new THREE.SphereGeometry(0.075, 6, 6);

  // Shared materials
  const carrotOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xff8224,
    roughness: 0.36,
    metalness: 0.08,
    emissive: 0x6b2800,
    emissiveIntensity: 0.35,
  });
  const carrotLeafMat = new THREE.MeshStandardMaterial({
    color: 0x56c951,
    roughness: 0.55,
    metalness: 0,
  });
  const goldenMat = new THREE.MeshStandardMaterial({
    color: 0xffd54a,
    roughness: 0.16,
    metalness: 0.88,
    emissive: 0xaa6c00,
    emissiveIntensity: 0.45,
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xffeb94,
    transparent: true,
    opacity: 0.78,
  });
  // Extra-vibrant Lucky Clover palette + vertical shimmer beam so clovers pop vividly over grass!
  const cloverMat = new THREE.MeshStandardMaterial({
    color: 0x2df568,
    roughness: 0.22,
    metalness: 0.12,
    emissive: 0x169c39,
    emissiveIntensity: 0.78,
  });
  const cloverHaloMat = new THREE.MeshBasicMaterial({
    color: 0xa6ff96,
    transparent: true,
    opacity: 0.86,
  });
  const cloverBeamMat = new THREE.MeshBasicMaterial({
    color: 0x7eff96,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const berryMat = new THREE.MeshStandardMaterial({
    color: 0xd9366a,
    roughness: 0.26,
    metalness: 0.12,
    emissive: 0x660b2c,
    emissiveIntensity: 0.38,
  });
  const mushCapMat = new THREE.MeshStandardMaterial({
    color: 0xf5a638,
    roughness: 0.35,
    metalness: 0.05,
    emissive: 0x8a4500,
    emissiveIntensity: 0.42,
  });
  const mushStemMat = new THREE.MeshStandardMaterial({
    color: 0xfff5e4,
    roughness: 0.65,
  });

  const ringMats: Record<CollectibleType, THREE.MeshBasicMaterial> = {
    carrot: new THREE.MeshBasicMaterial({
      color: 0xff9a3d,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    golden_carrot: new THREE.MeshBasicMaterial({
      color: 0xffe054,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    clover: new THREE.MeshBasicMaterial({
      color: 0x7aff98,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    berry: new THREE.MeshBasicMaterial({
      color: 0xff6b9e,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    mushroom: new THREE.MeshBasicMaterial({
      color: 0xffc15e,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    apple: new THREE.MeshBasicMaterial({
      color: 0xff5a5f,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  };

  const particleMats: Record<CollectibleType | 'splash' | 'petal', THREE.MeshBasicMaterial> = {
    carrot: new THREE.MeshBasicMaterial({ color: 0xff8c3b }),
    golden_carrot: new THREE.MeshBasicMaterial({ color: 0xffe066 }),
    clover: new THREE.MeshBasicMaterial({ color: 0x45ff7c }),
    berry: new THREE.MeshBasicMaterial({ color: 0xff6b9e }),
    mushroom: new THREE.MeshBasicMaterial({ color: 0xffc15e }),
    apple: new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    splash: new THREE.MeshBasicMaterial({ color: 0xbef0ff }),
    petal: new THREE.MeshBasicMaterial({ color: 0xffb3d1 }),
  };

  // Apple basket geometries & materials
  const basketBodyGeo = new THREE.CylinderGeometry(0.32, 0.24, 0.28, 12);
  const basketRimGeo = new THREE.TorusGeometry(0.32, 0.036, 8, 18);
  const basketHandleGeo = new THREE.TorusGeometry(0.3, 0.025, 8, 16, Math.PI);
  const appleOrbGeo = new THREE.SphereGeometry(0.115, 10, 8);
  const appleStemGeo = new THREE.CylinderGeometry(0.015, 0.018, 0.08, 6);
  const basketWoodMat = new THREE.MeshStandardMaterial({
    color: 0xc28a4b,
    roughness: 0.84,
  });
  const basketRimMat = new THREE.MeshStandardMaterial({
    color: 0x996432,
    roughness: 0.78,
  });
  const appleSkinMat = new THREE.MeshStandardMaterial({
    color: 0xe63946,
    roughness: 0.24,
    metalness: 0.08,
    emissive: 0x6b0b12,
    emissiveIntensity: 0.3,
  });

  const items: ActiveCollectible[] = [];
  const bursts: BurstParticle[] = [];
  const batchBuilders: Array<{
    geometry: THREE.BufferGeometry;
    material: THREE.Material;
    castShadow: boolean;
    capacity: number;
  }> = [];
  const batchLookup = new Map<THREE.BufferGeometry, Map<THREE.Material, number>>();

  const registerOutdoorPart = (mesh: THREE.Mesh): number => {
    const geo = mesh.geometry;
    const mat = mesh.material as THREE.Material;
    let byMat = batchLookup.get(geo);
    if (!byMat) {
      byMat = new Map<THREE.Material, number>();
      batchLookup.set(geo, byMat);
    }
    let idx = byMat.get(mat);
    if (idx === undefined) {
      idx = batchBuilders.length;
      batchBuilders.push({
        geometry: geo,
        material: mat,
        castShadow: mesh.castShadow,
        capacity: 0,
      });
      byMat.set(mat, idx);
    } else if (mesh.castShadow) {
      batchBuilders[idx].castShadow = true;
    }
    batchBuilders[idx].capacity += 1;
    return idx;
  };

  const buildCarrotModel = (isGolden: boolean): THREE.Group => {
    const m = new THREE.Group();
    const root = new THREE.Mesh(carrotBodyGeo, isGolden ? goldenMat : carrotOrangeMat);
    root.position.y = 0.08;
    root.castShadow = true;
    m.add(root);

    for (let i = 0; i < 3; i++) {
      const frond = new THREE.Mesh(frondGeo, isGolden ? goldenMat : carrotLeafMat);
      const angle = (i / 3) * Math.PI * 2;
      frond.position.set(Math.cos(angle) * 0.06, 0.48, Math.sin(angle) * 0.06);
      frond.rotation.set(Math.sin(angle) * 0.35, 0, -Math.cos(angle) * 0.35);
      m.add(frond);
    }

    if (isGolden) {
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.14;
      m.add(halo);
      m.scale.setScalar(1.22);
    }
    return m;
  };

  const buildCloverModel = (): THREE.Group => {
    const m = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(cloverLeafGeo, cloverMat);
      const a = (i * Math.PI) / 2 + Math.PI / 4;
      leaf.position.set(Math.cos(a) * 0.18, 0.32, Math.sin(a) * 0.18);
      leaf.rotation.y = -a;
      m.add(leaf);
    }
    const centerPearl = new THREE.Mesh(cloverGemGeo, goldenMat);
    centerPearl.position.y = 0.36;
    m.add(centerPearl);

    const stem = new THREE.Mesh(cloverStemGeo, cloverMat);
    stem.position.y = 0.15;
    m.add(stem);

    const ringHalo = new THREE.Mesh(haloGeo, cloverHaloMat);
    ringHalo.position.y = 0.3;
    ringHalo.scale.setScalar(0.95);
    m.add(ringHalo);

    m.rotation.x = 0.25;
    m.scale.setScalar(1.52);
    return m;
  };

  const buildBerryModel = (): THREE.Group => {
    const m = new THREE.Group();
    const offsets: Array<[number, number, number]> = [
      [-0.1, 0.1, 0.06],
      [0.1, 0.1, 0.06],
      [0, 0.14, -0.09],
      [0, 0.25, 0],
    ];
    offsets.forEach(([ox, oy, oz]) => {
      const orb = new THREE.Mesh(berryOrbGeo, berryMat);
      orb.position.set(ox, oy, oz);
      orb.castShadow = true;
      m.add(orb);
    });
    const leaf = new THREE.Mesh(berryLeafGeo, carrotLeafMat);
    leaf.position.set(0.06, 0.38, 0);
    leaf.rotation.z = -0.6;
    m.add(leaf);
    return m;
  };

  const buildMushroomModel = (): THREE.Group => {
    const m = new THREE.Group();
    const stem = new THREE.Mesh(mushStemGeo, mushStemMat);
    stem.position.y = 0.14;
    stem.castShadow = true;
    const cap = new THREE.Mesh(mushCapGeo, mushCapMat);
    cap.position.y = 0.24;
    cap.castShadow = true;
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.scale.setScalar(0.72);
    halo.position.y = 0.25;
    halo.rotation.x = Math.PI / 2;
    m.add(stem, cap, halo);
    return m;
  };

  const buildAppleBasketModel = (): THREE.Group => {
    const m = new THREE.Group();
    const basket = new THREE.Mesh(basketBodyGeo, basketWoodMat);
    basket.position.y = 0.08;
    basket.castShadow = true;
    const rim = new THREE.Mesh(basketRimGeo, basketRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.21;
    const handle = new THREE.Mesh(basketHandleGeo, basketRimMat);
    handle.position.y = 0.21;
    m.add(basket, rim, handle);

    const appleOffsets: Array<[number, number, number]> = [
      [-0.13, 0.26, 0.08],
      [0.13, 0.26, 0.08],
      [-0.1, 0.26, -0.11],
      [0.11, 0.26, -0.1],
      [0.0, 0.35, 0.0],
    ];
    appleOffsets.forEach(([ox, oy, oz], idx) => {
      const a = new THREE.Mesh(appleOrbGeo, appleSkinMat);
      a.position.set(ox, oy, oz);
      a.castShadow = true;
      m.add(a);
      if (idx === 4) {
        const stem = new THREE.Mesh(appleStemGeo, basketRimMat);
        stem.position.set(ox, oy + 0.12, oz);
        const leaf = new THREE.Mesh(berryLeafGeo, carrotLeafMat);
        leaf.position.set(ox + 0.06, oy + 0.14, oz);
        leaf.rotation.z = -0.6;
        m.add(stem, leaf);
      }
    });
    m.scale.setScalar(1.06);
    return m;
  };

  defs.forEach((def, idx) => {
    const itemGroup = new THREE.Group();
    const groundY = def.interiorId ? (def.yOffset ?? 0.04) : getWalkableHeight(def.x, def.z);
    itemGroup.position.set(def.x, groundY, def.z);

    const shadow = new THREE.Mesh(shadowGeo, materials.contactShadow);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    itemGroup.add(shadow);

    const ring = new THREE.Mesh(groundRingGeo, ringMats[def.type]);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.045;
    if (def.type === 'clover') {
      ring.scale.setScalar(1.38);
      const beam = new THREE.Mesh(cloverBeamGeo, cloverBeamMat);
      beam.position.y = 1.3;
      itemGroup.add(beam);
    }
    itemGroup.add(ring);

    let model: THREE.Group;
    if (def.type === 'clover') model = buildCloverModel();
    else if (def.type === 'berry') model = buildBerryModel();
    else if (def.type === 'mushroom') model = buildMushroomModel();
    else if (def.type === 'apple') model = buildAppleBasketModel();
    else model = buildCarrotModel(def.type === 'golden_carrot');

    const baseY = def.type === 'clover' ? 0.86 : def.type === 'apple' ? 0.34 : 0.56;
    model.position.y = baseY;
    itemGroup.add(model);

    const isCollected = collectedSet.has(def.id);
    itemGroup.visible = !isCollected;
    const parts: InstancedPartRef[] = [];
    if (def.interiorId) {
      let roomColGroup = indoorGroups.get(def.interiorId);
      if (!roomColGroup) {
        roomColGroup = new THREE.Group();
        roomColGroup.name = `collectibles_interior_${def.interiorId}`;
        roomColGroup.visible = false;
        group.add(roomColGroup);
        indoorGroups.set(def.interiorId, roomColGroup);
      }
      roomColGroup.add(itemGroup);
    } else {
      itemGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          parts.push({ mesh: obj, batchIndex: registerOutdoorPart(obj) });
        }
      });
    }

    // Returning players with already-picked items get staggered 3-9 min regrowth timers
    const initialRegrow = isCollected ? 180 + ((idx * 37) % 360) : 0;

    items.push({
      def,
      group: itemGroup,
      model,
      ring,
      parts,
      baseY,
      originX: def.x,
      originZ: def.z,
      collected: isCollected,
      regrowAt: initialRegrow,
      sproutAnim: 1,
      magnetActive: false,
      phase: idx * 0.7,
    });
  });

  const instancedBatches: InstancedBatch[] = batchBuilders.map((b) => {
    const instancedMesh = new THREE.InstancedMesh(b.geometry, b.material, Math.max(1, b.capacity));
    instancedMesh.castShadow = b.castShadow;
    instancedMesh.frustumCulled = false;
    instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instancedMesh.count = 0;
    outdoorGroup.add(instancedMesh);
    return {
      geometry: b.geometry,
      material: b.material,
      castShadow: b.castShadow,
      capacity: b.capacity,
      instancedMesh,
      count: 0,
    };
  });

  const spawnBurst = (
    worldX: number,
    worldY: number,
    worldZ: number,
    type: CollectibleType | 'splash' | 'petal',
    count = 10,
  ) => {
    const mat = particleMats[type];
    const maxCap = Math.min(count, 14);
    for (let i = 0; i < maxCap; i++) {
      let b: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number } | undefined;
      for (let j = 0; j < bursts.length; j++) {
        if (bursts[j].life <= 0) {
          b = bursts[j];
          break;
        }
      }
      const angle = (i / maxCap) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.0 + Math.random() * 2.5;
      if (b) {
        b.mesh.material = mat;
        b.mesh.position.set(worldX, worldY + 0.45, worldZ);
        b.mesh.scale.setScalar(1);
        b.mesh.visible = true;
        b.vel.set(Math.cos(angle) * spd, 2.6 + Math.random() * 2.4, Math.sin(angle) * spd);
        b.life = 0.55;
      } else if (bursts.length < 72) {
        const p = new THREE.Mesh(particleGeo, mat);
        p.position.set(worldX, worldY + 0.45, worldZ);
        burstsGroup.add(p);
        bursts.push({
          mesh: p,
          vel: new THREE.Vector3(
            Math.cos(angle) * spd,
            2.6 + Math.random() * 2.4,
            Math.sin(angle) * spd,
          ),
          life: 0.55,
        });
      }
    }
  };

  let lastTimeSec = 0;
  let regrowCheckAccum = 0;

  const scheduleRegrowDelay = (type: CollectibleType): number => {
    // 5-9 minutes (300..540s) for standard harvest; 8-10 minutes (480..600s) for golden carrots
    if (type === 'golden_carrot') {
      return 480 + Math.random() * 120;
    }
    return 300 + Math.random() * 240;
  };

  const markCollected = (ids: string[]) => {
    const s = new Set(ids);
    items.forEach((item, idx) => {
      item.collected = s.has(item.def.id);
      item.regrowAt = item.collected ? lastTimeSec + 180 + ((idx * 37) % 360) : 0;
      item.sproutAnim = 1;
      item.magnetActive = false;
      item.group.position.x = item.originX;
      item.group.position.z = item.originZ;
      item.group.scale.setScalar(1);
      item.group.visible = !item.collected;
    });
  };

  const resetAll = () => {
    for (const item of items) {
      item.collected = false;
      item.regrowAt = 0;
      item.sproutAnim = 1;
      item.magnetActive = false;
      item.group.position.x = item.originX;
      item.group.position.z = item.originZ;
      item.group.scale.setScalar(1);
      item.group.visible = true;
    }
  };

  // Springtime Bell instant full bloom: regrows all standard harvest (outdoor & indoor) + up to N golden carrots!
  const regrowOutdoor = (includeBonusGolden = 3): string[] => {
    const regrownIds: string[] = [];
    let goldenCount = 0;
    for (const item of items) {
      if (!item.collected) continue;
      if (item.def.type === 'golden_carrot') {
        if (goldenCount >= includeBonusGolden) continue;
        goldenCount += 1;
      }
      item.collected = false;
      item.regrowAt = 0;
      item.sproutAnim = 0.01;
      item.magnetActive = false;
      item.group.position.x = item.originX;
      item.group.position.z = item.originZ;
      item.group.scale.setScalar(0.05);
      item.group.visible = true;
      regrownIds.push(item.def.id);
    }
    return regrownIds;
  };

  const setActiveInterior = (interiorId: string | null) => {
    activeInteriorId = interiorId;
    outdoorGroup.visible = interiorId === null;
    for (const [id, ig] of indoorGroups.entries()) {
      ig.visible = id === interiorId;
    }
  };

  const update: CollectiblesSystem['update'] = (
    time,
    dt,
    playerPos,
    onCollect,
    onAutoRegrow,
  ) => {
    lastTimeSec = time;
    regrowCheckAccum += dt;
    const shouldCheckRegrow = regrowCheckAccum >= 1.5;
    if (shouldCheckRegrow) regrowCheckAccum = 0;
    let newlyRegrown: string[] | null = null;

    const VIS_DIST_SQ = 105 * 105;
    const ANIM_DIST_SQ = 82 * 82;
    const isOutdoors = activeInteriorId === null;

    if (isOutdoors) {
      for (let i = 0; i < instancedBatches.length; i++) {
        instancedBatches[i].count = 0;
      }
    }

    for (const item of items) {
      if (item.collected) {
        if (shouldCheckRegrow && item.regrowAt > 0 && time >= item.regrowAt) {
          const rdx = playerPos.x - item.originX;
          const rdz = playerPos.z - item.originZ;
          if (rdx * rdx + rdz * rdz > 256) {
            item.collected = false;
            item.regrowAt = 0;
            item.sproutAnim = 0.01;
            item.magnetActive = false;
            item.group.position.x = item.originX;
            item.group.position.z = item.originZ;
            item.group.scale.setScalar(0.05);
            const inActiveSpace = (item.def.interiorId ?? null) === activeInteriorId;
            item.group.visible = inActiveSpace ? rdx * rdx + rdz * rdz < VIS_DIST_SQ : true;
            if (!newlyRegrown) newlyRegrown = [];
            newlyRegrown.push(item.def.id);
          }
        }
        continue;
      }

      if ((item.def.interiorId ?? null) !== activeInteriorId) {
        continue;
      }

      const dx = playerPos.x - item.group.position.x;
      const dz = playerPos.z - item.group.position.z;
      const distSq = dx * dx + dz * dz;

      // Distance-cull sub-pixel ground collectibles beyond 105m (big draw-call win, zero near-view impact!)
      const shouldShow = distSq < VIS_DIST_SQ;
      if (item.group.visible !== shouldShow) {
        item.group.visible = shouldShow;
      }
      if (!shouldShow) continue;

      if (item.sproutAnim < 1) {
        item.sproutAnim = Math.min(1, item.sproutAnim + dt * 2.4);
        const t = item.sproutAnim;
        const popScale = t < 0.7 ? (t / 0.7) * 1.15 : 1.15 - ((t - 0.7) / 0.3) * 0.15;
        item.group.scale.setScalar(Math.max(0.05, popScale));
      }

      if (distSq < ANIM_DIST_SQ) {
        item.model.rotation.y = time * 1.9 + item.phase;
        item.model.position.y = item.baseY + Math.sin(time * 2.8 + item.phase) * 0.14;
        const baseRingScale = item.def.type === 'clover' ? 1.38 : 1.0;
        const ringPulse = baseRingScale * (1 + Math.sin(time * 3.5 + item.phase) * 0.14);
        item.ring.scale.setScalar(ringPulse);
      }

      if (distSq < 16) {
        const dy = playerPos.y - item.group.position.y;
        const dist = Math.sqrt(distSq);

        if (dist < 2.6 && Math.abs(dy) < 2.6) {
          item.magnetActive = true;
        }
        if (item.magnetActive && dist > 0.01) {
          const pull = Math.min(1, dt * 11);
          item.group.position.x += dx * pull;
          item.group.position.z += dz * pull;
        }

        if (dist < 1.2 && Math.abs(dy) < 2.3) {
          item.collected = true;
          item.regrowAt = time + scheduleRegrowDelay(item.def.type);
          item.group.visible = false;
          spawnBurst(
            item.group.position.x,
            item.group.position.y,
            item.group.position.z,
            item.def.type,
          );
          onCollect(item.def);
        }
      }

      if (isOutdoors && !item.collected && item.group.visible && item.parts.length > 0) {
        item.group.updateMatrixWorld(true);
        const parts = item.parts;
        for (let p = 0; p < parts.length; p++) {
          const part = parts[p];
          const batch = instancedBatches[part.batchIndex];
          batch.instancedMesh.setMatrixAt(batch.count++, part.mesh.matrixWorld);
        }
      }
    }

    if (isOutdoors) {
      for (let i = 0; i < instancedBatches.length; i++) {
        const batch = instancedBatches[i];
        const im = batch.instancedMesh;
        im.count = batch.count;
        if (batch.count > 0) {
          im.instanceMatrix.needsUpdate = true;
        }
      }
    }

    if (newlyRegrown && newlyRegrown.length > 0 && onAutoRegrow) {
      onAutoRegrow(newlyRegrown);
    }

    for (let i = 0; i < bursts.length; i++) {
      const b = bursts[i];
      if (b.life <= 0) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.mesh.visible = false;
        continue;
      }
      b.vel.y -= 9.8 * dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.mesh.scale.setScalar(Math.max(0.05, b.life / 0.55));
    }
  };

  return {
    group,
    markCollected,
    resetAll,
    regrowOutdoor,
    setActiveInterior,
    spawnEffectBurst: spawnBurst,
    update,
    dispose: () => {
      for (let i = 0; i < instancedBatches.length; i++) {
        instancedBatches[i].instancedMesh.dispose();
      }
      [
        carrotBodyGeo,
        frondGeo,
        cloverLeafGeo,
        cloverStemGeo,
        cloverGemGeo,
        cloverBeamGeo,
        berryOrbGeo,
        berryLeafGeo,
        mushStemGeo,
        mushCapGeo,
        haloGeo,
        groundRingGeo,
        shadowGeo,
        particleGeo,
        basketBodyGeo,
        basketRimGeo,
        basketHandleGeo,
        appleOrbGeo,
        appleStemGeo,
      ].forEach((g) => g.dispose());
      [
        carrotOrangeMat,
        carrotLeafMat,
        goldenMat,
        haloMat,
        cloverMat,
        cloverHaloMat,
        cloverBeamMat,
        berryMat,
        mushCapMat,
        mushStemMat,
        basketWoodMat,
        basketRimMat,
        appleSkinMat,
        ...Object.values(ringMats),
        ...Object.values(particleMats),
      ].forEach((m) => m.dispose());
    },
  };
}
