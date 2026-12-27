import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCurvedBunnyEarGeometries } from './bunnyModel';
import { createSignLabelTexture, ProceduralMaterialSet } from './materials';
import { CollectibleType } from './types';
import { isPointInRiverOrLake } from './riverData';
import { VILLAGE_PROJECTS } from './villageProjects';
import {
  APPLE_ORCHARD_TREES,
  ARCADE_BOOTH_LOCATIONS,
  BABY_HIDING_BUSHES,
  BRIDGE_X,
  BRIDGE_Z,
  BUILDING_TERRACES,
  BUILDINGS,
  BuildingPlacement,
  CELEBRATION_CAKE_POS,
  DOWNTOWN_ARCADE_ARCH_POS,
  DOWNTOWN_ARCADE_GUIDE_POS,
  FARM_ANIMALS,
  FARM_BUNNY_HUT_POS,
  FARM_DUCK_POND_POS,
  FARM_EGG_GAME_POS,
  FARM_HORSE_CORRAL_POS,
  FARM_SHEEP_GAME_POS,
  HOLLOW_LOG,
  HOP_ROCKS,
  HOUSE_DOORS,
  LAND_CHESTS,
  MEADOW_BARN_POS,
  MEADOW_HAY_COORDS,
  NORTH_BRIDGE_X,
  NORTH_BRIDGE_Z,
  ORDER_BOARD_POS,
  OUTDOOR_ACTIVITY_SPOTS,
  POND_CENTER,
  POND_ISLAND_RADIUS,
  POND_RADIUS,
  POND_STEPPING_STONES,
  RIDGE_CRYSTAL_ARCH_POS,
  ROCK_PILLAR,
  TRIAL_COURSES,
  WATERFALLS,
  WORLD_LAYOUT,
  WORLD_MESH_SIZE,
  getPathFactor,
  getPondWaterY,
  getRegionAt,
  getRockPillarTopY,
  getSnowWeight,
  getStreamCenterX,
  getStreamDepth,
  getTerrainHeight,
} from './worldData';

export interface WorldEnvironment {
  group: THREE.Group;
  triggerMushroomBounce: (index: number) => void;
  triggerRegrowBellSwing: () => void;
  triggerCrystalArchChime: () => void;
  triggerSqueakReaction: (playerPos: THREE.Vector3) => void;
  triggerAppleTreeShake: (treeId: string) => void;
  triggerWindmillBurst: () => void;
  triggerCakeCelebrate: () => void;
  triggerAnimalHeart: (animalId: string) => void;
  triggerOutdoorSpot: (spotId: string) => void;
  setTractorState: (x: number, y: number, z: number, yaw: number, speed: number, steer: number, driving: boolean, honkTimer: number) => void;
  setHorseState: (horseId: string, x: number, y: number, z: number, yaw: number, speed: number, ridden: boolean, airborne: boolean) => void;
  setFarmHutCount: (count: number) => void;
  triggerFarmHutWave: () => void;
  setOpenedLandChests: (openedIds: string[]) => void;
  setOrderBoardReady: (ready: boolean) => void;
  playOrderDeliveryExchange: (fromPos: THREE.Vector3, items: CollectibleType[]) => void;
  setWaypoint: (x: number | null, z: number | null, ready?: boolean) => void;
  setActiveTrial: (courseId: string | null, collectedMask: number) => void;
  setCompletedQuests: (completedQuests: string[]) => void;
  attachExteriorLandmark: (landmarkGroup: THREE.Object3D) => void;
  updateShaderUniforms: (camPos: THREE.Vector3, playerPos: THREE.Vector3, time: number) => void;
  update: (
    time: number,
    dt: number,
    playerSpeed?: number,
    onBushRustle?: (x: number, y: number, z: number) => void,
  ) => void;
  dispose: () => void;
}

interface ButterflyActor {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  centerX: number;
  centerZ: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
  exciteTimer: number;
  scatterX: number;
  scatterY: number;
  scatterZ: number;
  scatterTimer: number;
}

interface BouncyMushroomActor {
  group: THREE.Group;
  baseScale: number;
  bouncePhase: number;
}

interface ChimneySmokePuff {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
}

function mergeCleanGeos(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  const merged = mergeGeometries(nonIndexed, false);
  nonIndexed.forEach((g) => g.dispose());
  geos.forEach((g) => g.dispose());
  if (!merged) {
    return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  }
  return merged;
}

export function buildWorldEnvironment(materials: ProceduralMaterialSet): WorldEnvironment {
  const group = new THREE.Group();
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

  // Shared shader uniforms for wind, tree occlusion fade, grass/flower bend & clouds
  const uTime = { value: 0 };
  const uCamPos = { value: new THREE.Vector3() };
  const uPlayerPos = { value: new THREE.Vector3() };
  const uBendPos = { value: new THREE.Vector4(0, -100, 0, 1) };

  const applyPlantBend = (mat: THREE.MeshStandardMaterial, heightScale: number, swayAmp = 0.08) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uTime;
      shader.uniforms.uBendPos = uBendPos;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime;
          uniform vec4 uBendPos;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float hFrac = clamp(position.y / ${heightScale.toFixed(2)}, 0.0, 1.0);
          #ifdef USE_INSTANCING
            vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
          #else
            vec3 instPos = vec3(0.0);
          #endif
          float gust = sin(uTime * 2.1 + instPos.x * 0.22 + instPos.z * 0.18) * ${swayAmp.toFixed(3)};
          transformed.x += gust * hFrac;
          transformed.z += cos(uTime * 1.7 + instPos.z * 0.25) * ${(swayAmp * 0.55).toFixed(3)} * hFrac;
          vec2 toPlant = instPos.xz - uBendPos.xz;
          float pDist = length(toPlant);
          float yDiff = abs(instPos.y - uBendPos.y);
          if (pDist < 2.25 && yDiff < 1.65) {
            float push = smoothstep(2.25, 0.22, pDist) * smoothstep(1.65, 0.25, yDiff) * uBendPos.w;
            vec2 dir = pDist > 0.001 ? toPlant / pDist : vec2(1.0, 0.0);
            float bendAmt = push * 0.44 * hFrac * hFrac;
            transformed.x += dir.x * bendAmt;
            transformed.z += dir.y * bendAmt;
            transformed.y -= push * 0.14 * hFrac;
          }`,
        );
    };
  };

  // Smooth camera-to-bunny sightline dither fade into tree materials
  const applySightlineFade = (mat: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCamPos = uCamPos;
      shader.uniforms.uPlayerPos = uPlayerPos;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vTreeWorldPos;`,
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          #ifdef USE_INSTANCING
            vTreeWorldPos = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vTreeWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          #endif`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform vec3 uCamPos;
          uniform vec3 uPlayerPos;
          varying vec3 vTreeWorldPos;`,
        )
        .replace(
          '#include <dithering_fragment>',
          `vec3 seg = uPlayerPos - uCamPos;
          float segLenSq = max(0.001, dot(seg, seg));
          float tProj = clamp(dot(vTreeWorldPos - uCamPos, seg) / segLenSq, 0.0, 1.0);
          if (tProj > 0.04 && tProj < 0.94) {
            vec3 closest = uCamPos + seg * tProj;
            float dLine = length(vTreeWorldPos - closest);
            float visibility = smoothstep(0.9, 2.7, dLine);
            if (visibility < 0.97) {
              float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
              if (visibility < noise) discard;
            }
          }
          #include <dithering_fragment>`,
        );
    };
  };

  // ---------------------------------------------------------------------------
  // 0. Painterly Gradient Sky Dome & Soft Sunlit Clouds
  // ---------------------------------------------------------------------------
  const skyDomeGeo = trackGeo(new THREE.SphereGeometry(640, 32, 20));
  const skyDomeMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(35, 52, 28).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uSunDir;
        varying vec3 vWorldDir;
        void main() {
          float h = clamp(vWorldDir.y, 0.0, 1.0);
          vec3 horizon = vec3(0.78, 0.93, 1.00);
          vec3 midSky = vec3(0.42, 0.79, 0.99);
          vec3 zenith = vec3(0.22, 0.58, 0.94);
          vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.26, h));
          col = mix(col, zenith, smoothstep(0.22, 0.85, h));
          float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
          col += vec3(1.0, 0.96, 0.84) * pow(sunDot, 14.0) * 0.52;
          col += vec3(1.0, 0.99, 0.92) * smoothstep(0.994, 0.999, sunDot) * 0.95;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyDomeGeo, skyDomeMat);
  skyDome.renderOrder = -100;
  skyDome.frustumCulled = false;
  group.add(skyDome);

  const cloudGroups: Array<{ group: THREE.Group; speed: number; baseX: number; baseZ: number }> = [];
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.96,
      metalness: 0,
      emissive: 0xe3f2ff,
      emissiveIntensity: 0.26,
    }),
  );
  const puffGeo = trackGeo(new THREE.SphereGeometry(2.9, 16, 12));
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const angle = (i / 16) * Math.PI * 2;
    const dist = 62 + (i % 3) * 38;
    const cx = Math.cos(angle) * dist;
    const cz = Math.sin(angle) * dist;
    const puffs = [
      [0, 0, 0, 1.3],
      [2.6, -0.35, 0.4, 0.98],
      [-2.5, -0.4, -0.3, 0.94],
      [1.1, 0.58, -0.5, 0.88],
      [-1.0, 0.45, 0.45, 0.82],
    ];
    puffs.forEach(([px, py, pz, ps]) => {
      const m = new THREE.Mesh(puffGeo, cloudMat);
      m.position.set(px, py, pz);
      m.scale.set(ps * 1.28, ps * 0.72, ps);
      cg.add(m);
    });
    cg.position.set(cx, 40 + (i % 4) * 3.8, cz);
    cg.rotation.y = i * 0.6;
    group.add(cg);
    cloudGroups.push({ group: cg, speed: 0.55 + (i % 3) * 0.22, baseX: cx, baseZ: cz });
  }

  // ---------------------------------------------------------------------------
  // 1. High-Resolution Sculpted Countryside Terrain + Smooth Biomes + Detailed Snow!
  // ---------------------------------------------------------------------------
  const createSnowDetailTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    // Base crisp sunlit alpine snow with cool sky-shadow undertone
    ctx.fillStyle = '#f3f8ff';
    ctx.fillRect(0, 0, 512, 512);
    // Soft wind-sculpted sastrugi snowdrift ripples
    for (let i = 0; i < 42; i++) {
      const y = (i / 42) * 512;
      const grad = ctx.createLinearGradient(0, y - 14, 0, y + 18);
      grad.addColorStop(0, 'rgba(205, 224, 245, 0)');
      grad.addColorStop(0.45, 'rgba(186, 212, 238, 0.26)');
      grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.42)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        const wy = y + Math.sin(x * 0.024 + i * 0.9) * 8 + Math.cos(x * 0.049 - i * 0.4) * 3;
        ctx.lineTo(x, wy);
      }
      ctx.lineTo(512, y + 22);
      ctx.lineTo(0, y + 22);
      ctx.closePath();
      ctx.fill();
    }
    // Fine powdery snow grain + cool ice-blue dimples + crisp white crystal sparkles
    let seed = 41291;
    const rnd = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 4200; i++) {
      const sx = rnd() * 512;
      const sy = rnd() * 512;
      const r = 0.6 + rnd() * 2.2;
      ctx.fillStyle =
        i % 5 === 0
          ? 'rgba(255, 255, 255, 0.92)'
          : i % 3 === 0
            ? 'rgba(176, 204, 234, 0.22)'
            : 'rgba(222, 236, 250, 0.3)';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 1);
    return trackTex(tex);
  };
  const snowDetailMap = createSnowDetailTexture();

  const segs = 196;
  const terrainGeo = trackGeo(
    new THREE.PlaneGeometry(WORLD_MESH_SIZE, WORLD_MESH_SIZE, segs, segs),
  );
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const rockMask = new Float32Array(posAttr.count);
  const snowMask = new Float32Array(posAttr.count);

  const grassVillage = new THREE.Color('#6ec05b');
  const villageCobble = new THREE.Color('#dfd3be');
  const grassMeadow = new THREE.Color('#b6d64b');
  const meadowGolden = new THREE.Color('#d2da52');
  const grassWoods = new THREE.Color('#2d5f41');
  const woodsMoss = new THREE.Color('#234c34');
  const grassOrchard = new THREE.Color('#77d188');
  const orchardPetal = new THREE.Color('#efb6cc');
  // LOCKED: do not change unless Carolyn asks for this by name.
  const grassRidge = new THREE.Color('#8e9396');
  const ridgeStone = new THREE.Color('#b3afa5');
  const ridgePebble = new THREE.Color('#7d8184');
  const grassMountain = new THREE.Color('#4a8769');
  const mountainSlate = new THREE.Color('#97948c');
  const snowPowder = new THREE.Color('#f6faff');
  const snowShadow = new THREE.Color('#dce9f8');
  const pathDirt = new THREE.Color('#d4ac76');
  const pathEdge = new THREE.Color('#b69e66');
  const streamSand = new THREE.Color('#c8ae82');
  const tmpColor = new THREE.Color();
  const cWoods = new THREE.Color();
  const cMeadow = new THREE.Color();
  const cOrchard = new THREE.Color();
  const cRidge = new THREE.Color();
  const cMountain = new THREE.Color();

  const smoothB = (e0: number, e1: number, v: number) => {
    const t = Math.max(0, Math.min(1, (v - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = getTerrainHeight(x, z);
    posAttr.setY(i, y);

    const pathFactor = getPathFactor(x, z);
    const streamDepth = getStreamDepth(x, z);

    const wave = Math.sin(x * 0.13) * Math.cos(z * 0.13) * 0.06;
    const patchNoise = Math.sin(x * 0.19 + 0.7) * Math.cos(z * 0.17 - 0.5) * 0.5 + 0.5;
    const pebbleGrain = Math.sin(x * 0.78 + z * 0.62) * Math.cos(x * 0.53 - z * 0.84) * 0.5 + 0.5;
    const biomeWarp = Math.sin(x * 0.045) * 6.5 + Math.cos(z * 0.045) * 6.5;

    // Smooth continuous biome weights — eliminates ALL harsh straight color strips!
    const wRidge = smoothB(-18, -38, x + biomeWarp * 0.6) * smoothB(28, 46, z + biomeWarp * 0.6);
    const wMountain = Math.max(
      smoothB(-54, -84, x + biomeWarp * 0.5) * smoothB(-72, -104, z + biomeWarp * 0.5),
      1 - smoothB(36, 56, Math.hypot(x - -132, z - -124)),
    );
    const wWoodsRaw = Math.max(
      smoothB(-40, -64, x + biomeWarp * 0.55) * (1 - smoothB(26, 44, z + biomeWarp * 0.55)),
      smoothB(-22, -44, x + biomeWarp * 0.45) * smoothB(-40, -62, z + biomeWarp * 0.45),
    );
    const wWoods = wWoodsRaw * (1 - wMountain * 0.85) * (1 - wRidge * 0.9);
    const wOrchard = smoothB(18, 38, x + biomeWarp * 0.55) * smoothB(-16, -36, z + biomeWarp * 0.55);
    const wMeadow = Math.max(
      smoothB(18, 40, x + biomeWarp * 0.55) * (1 - smoothB(-18, -36, z + biomeWarp * 0.55)),
      smoothB(32, 54, z + biomeWarp * 0.55) * (1 - smoothB(-18, -38, x + biomeWarp * 0.55)),
    );

    cMountain.copy(grassMountain);
    const mRockiness = Math.min(1, Math.max(0, (y - 1.0) * 0.18) + patchNoise * 0.42);
    cMountain.lerp(mountainSlate, mRockiness);
    if (pebbleGrain > 0.55) cMountain.lerp(ridgePebble, (pebbleGrain - 0.55) * 0.65);

    cWoods.copy(grassWoods).lerp(woodsMoss, patchNoise * 0.55);
    cMeadow.copy(grassMeadow).lerp(meadowGolden, patchNoise * 0.42);
    cOrchard.copy(grassOrchard);
    if (patchNoise > 0.62) cOrchard.lerp(orchardPetal, (patchNoise - 0.62) * 1.15);

    cRidge.copy(grassRidge).lerp(ridgeStone, Math.min(1, Math.max(0.28, (y - 1.2) * 0.16) + patchNoise * 0.5));
    cRidge.lerp(ridgePebble, pebbleGrain * 0.34);

    // Blend softly from village base through each organic region weight
    tmpColor.copy(grassVillage);
    if (wMeadow > 0.001) tmpColor.lerp(cMeadow, wMeadow);
    if (wOrchard > 0.001) tmpColor.lerp(cOrchard, wOrchard);
    if (wWoods > 0.001) tmpColor.lerp(cWoods, wWoods);
    if (wMountain > 0.001) tmpColor.lerp(cMountain, wMountain);
    if (wRidge > 0.001) tmpColor.lerp(cRidge, wRidge);

    let rMask = Math.min(
      1,
      wRidge * 0.94 + wMountain * Math.max(0, (mRockiness - 0.25) * 1.25),
    );

    // Blend lush forested foothills & sunlit granite outcrops onto the outer valley rim (r > 222)
    // so the valley border merges organically into the distant mountain ranges instead of turning blank white
    const distFromCenter = Math.hypot(x, z);
    const outerRimBlend = smoothB(220, 266, distFromCenter);
    if (outerRimBlend > 0.001) {
      const rimRock = smoothB(6.5, 15.5, y + patchNoise * 3.8);
      cMountain.set('#4c8550').lerp(mountainSlate, rimRock * 0.78);
      if (pebbleGrain > 0.45) cMountain.lerp(ridgePebble, (pebbleGrain - 0.45) * 0.55 * rimRock);
      tmpColor.lerp(cMountain, outerRimBlend * 0.82);
      rMask = Math.max(rMask, outerRimBlend * rimRock * 0.82);
    }

    tmpColor.offsetHSL(wave * 0.1, 0.02, wave * 0.28);

    // Organic high-detail alpine & winter snow blend (Pinecrest Mountain Town, Northern Highlands, Starlight Peak)
    let sMask = getSnowWeight(x, z, y);
    if (streamDepth > 0.06) {
      sMask *= Math.max(0, 1 - streamDepth * 2.8);
    }
    if (sMask > 0.01) {
      const snowTint = snowPowder.clone().lerp(snowShadow, (1 - patchNoise) * 0.42 + (1 - pebbleGrain) * 0.16);
      tmpColor.lerp(snowTint, sMask);
      rMask *= 1 - sMask * 0.92;
    }

    if (streamDepth > 0.04) {
      tmpColor.lerp(streamSand, Math.min(1, streamDepth * 1.15));
      rMask *= Math.max(0, 1 - streamDepth * 2.5);
    }
    if (pathFactor > 0.02 && streamDepth < 0.15) {
      const distVillageWell = Math.hypot(x - 0, z - -7);
      const isSquareCobble = distVillageWell < 10.6;
      if (isSquareCobble) {
        tmpColor.lerp(villageCobble, Math.min(1, pathFactor * 0.92));
        rMask = Math.max(rMask, Math.min(0.85, pathFactor * 0.9));
      } else if (pathFactor < 0.35) {
        tmpColor.lerp(pathEdge, (pathFactor / 0.35) * (1 - sMask * 0.45));
      } else {
        tmpColor.lerp(pathDirt, Math.min(1, (pathFactor - 0.12) * 1.05) * (1 - sMask * 0.55));
      }
      sMask *= Math.max(0.2, 1 - pathFactor * 0.72);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
    rockMask[i] = rMask;
    snowMask[i] = sMask;
  }

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.setAttribute('aRockMask', new THREE.BufferAttribute(rockMask, 1));
  terrainGeo.setAttribute('aSnowMask', new THREE.BufferAttribute(snowMask, 1));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: materials.grassTurfMap,
      bumpMap: materials.terrainBumpMap,
      bumpScale: 0.085,
      vertexColors: true,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  // Seamlessly blend clover turf, hand-laid slate flagstones, AND powdery sparkling alpine snow!
  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uStoneMap = { value: materials.stone.map };
    shader.uniforms.uSnowMap = { value: snowDetailMap };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aRockMask;
        attribute float aSnowMask;
        varying float vRockMask;
        varying float vSnowMask;
        varying vec2 vTerrainXZ;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vRockMask = aRockMask;
        vSnowMask = aSnowMask;
        vTerrainXZ = position.xz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform sampler2D uStoneMap;
        uniform sampler2D uSnowMap;
        varying float vRockMask;
        varying float vSnowMask;
        varying vec2 vTerrainXZ;`,
      )
      .replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 sampledGrass = texture2D( map, vMapUv );
          vec4 sampledStone = texture2D( uStoneMap, vTerrainXZ * 0.19 );
          vec4 sampledSnow = texture2D( uSnowMap, vTerrainXZ * 0.085 );
          vec4 baseTex = mix( sampledGrass, sampledStone * 1.18, clamp(vRockMask, 0.0, 1.0) );
          float snowAmt = smoothstep(0.08, 0.72, vSnowMask);
          vec4 blendedTex = mix( baseTex, sampledSnow * 1.08, snowAmt );
          // Crisp sunlit snow crystal micro-sparkles across real snow drifts
          float sparkleCell = fract(sin(dot(floor(vTerrainXZ * 4.8), vec2(12.9898, 78.233))) * 43758.5453);
          float sparkle = smoothstep(0.955, 0.996, sparkleCell) * snowAmt * 0.36;
          diffuseColor *= blendedTex;
          diffuseColor.rgb += vec3(sparkle * 0.92, sparkle * 0.97, sparkle * 1.05);
        #endif`,
      );
  };
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Scatter sculpted 3D powdery snowdrift mounds & frosted snowbanks across snowy alpine terrain!
  {
    const driftGeo = trackGeo(new THREE.SphereGeometry(1.0, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52));
    const driftMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4f9ff,
        map: snowDetailMap,
        roughness: 0.72,
        metalness: 0.04,
      }),
    );
    const driftMatrices: THREE.Matrix4[] = [];
    const driftDummy = new THREE.Object3D();
    for (let i = 0; i < 160; i++) {
      const angle = (i * 2.39996) % (Math.PI * 2);
      const rad = 74 + ((i * 37.3) % 148);
      const sx = Math.cos(angle) * rad;
      const sz = Math.sin(angle) * rad;
      const sy = getTerrainHeight(sx, sz);
      if (getSnowWeight(sx, sz, sy) < 0.52) continue;
      if (getPathFactor(sx, sz) > 0.2 || getStreamDepth(sx, sz) > 0.05 || isPointInRiverOrLake(sx, sz, 4.5)) continue;
      if (HOUSE_DOORS.some((d) => Math.hypot(sx - d.outsideX, sz - d.outsideZ) < 8.0)) continue;
      if (BUILDING_TERRACES.some((p) => Math.hypot(sx - p.x, sz - p.z) < p.innerR + 2.5)) continue;
      const rx = 2.0 + (i % 5) * 0.72;
      const ry = 0.32 + (i % 4) * 0.14;
      const rz = 1.6 + ((i + 2) % 4) * 0.65;
      driftDummy.position.set(sx, sy - 0.08, sz);
      driftDummy.rotation.set(0, (i * 0.91) % Math.PI, 0);
      driftDummy.scale.set(rx, ry, rz);
      driftDummy.updateMatrix();
      driftMatrices.push(driftDummy.matrix.clone());
    }
    if (driftMatrices.length > 0) {
      const driftInst = new THREE.InstancedMesh(driftGeo, driftMat, driftMatrices.length);
      driftMatrices.forEach((m, idx) => driftInst.setMatrixAt(idx, m));
      driftInst.receiveShadow = true;
      driftInst.instanceMatrix.needsUpdate = true;
      driftInst.computeBoundingSphere();
      group.add(driftInst);
    }
  }

  // Scatter flat beveled 3D slate flagstones across non-snowy Starlight Ridge rocky ground!
  {
    const slabGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.32, 0.14, 7));
    const slabMatrices: THREE.Matrix4[] = [];
    const slabDummy = new THREE.Object3D();
    for (let i = 0; i < 85; i++) {
      const sx = -120 + ((i * 37.7) % 86);
      const sz = 44 + ((i * 53.3) % 76);
      if (getRegionAt(sx, sz).id !== 'ridge') continue;
      const sy = getTerrainHeight(sx, sz);
      if (getSnowWeight(sx, sz, sy) > 0.45) continue;
      if (getStreamDepth(sx, sz) > 0.05 || isPointInRiverOrLake(sx, sz, 4.2)) continue;
      if (HOUSE_DOORS.some((d) => Math.hypot(sx - d.outsideX, sz - d.outsideZ) < 6.2)) continue;
      slabDummy.position.set(sx, sy + 0.02, sz);
      slabDummy.rotation.set(0, ((i * 1.37) % Math.PI), 0);
      slabDummy.scale.set(0.8 + (i % 4) * 0.34, 1, 0.68 + ((i + 2) % 3) * 0.35);
      slabDummy.updateMatrix();
      slabMatrices.push(slabDummy.matrix.clone());
    }
    if (slabMatrices.length > 0) {
      const slabInst = new THREE.InstancedMesh(slabGeo, materials.stone, slabMatrices.length);
      slabMatrices.forEach((m, idx) => slabInst.setMatrixAt(idx, m));
      slabInst.receiveShadow = true;
      slabInst.instanceMatrix.needsUpdate = true;
      group.add(slabInst);
    }
  }

  // ---------------------------------------------------------------------------
  // 2 & 3. Bramble River, Pinecrest Lake & 6 Walkable Bridges are built by riverWorld.ts
  // ---------------------------------------------------------------------------
  const lilyPads: Array<{ mesh: THREE.Group; baseY: number; phase: number }> = [];

  // ---------------------------------------------------------------------------
  // 4. Storybook Cottages, Home Burrow, Order Board, Regrow Bell & Windmill
  // ---------------------------------------------------------------------------
  let windmillBlades: THREE.Group | null = null;
  let millhouseWheel: THREE.Group | null = null;
  let observatoryTelescope: THREE.Group | null = null;
  let windmillRibbonsGroup: THREE.Group | null = null;
  let marketBasketVisual: THREE.Group | null = null;
  let brookWishVisual: THREE.Group | null = null;
  let woodsRingVisual: THREE.Group | null = null;
  let regrowBellMesh: THREE.Group | null = null;
  let regrowBellSwingTimer = 0;

  const smokePuffs: ChimneySmokePuff[] = [];
  const smokeGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
  const smokeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1.0,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );

  const addChimneySmoke = (wx: number, wy: number, wz: number, seed: number) => {
    for (let k = 0; k < 4; k++) {
      const m = new THREE.Mesh(smokeGeo, smokeMat);
      m.position.set(wx, wy + k * 0.65, wz);
      group.add(m);
      smokePuffs.push({
        mesh: m,
        baseX: wx,
        baseY: wy,
        baseZ: wz,
        phase: seed + k * 0.25,
        speed: 0.36 + (seed % 3) * 0.04,
      });
    }
  };

  const flowerboxWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7b4c28, roughness: 0.85 }),
  );
  const flowerRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf46b78, roughness: 0.65 }),
  );
  const flowerGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd84f, roughness: 0.65 }),
  );
  const flowerLeafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4ca64a, roughness: 0.85 }),
  );

  const buildBurrow = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const moundMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5ab14c,
        map: materials.grassTurfMap,
        roughness: 0.9,
        metalness: 0,
      }),
    );
    const doorTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x542e16, roughness: 0.76 }),
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xeec153, roughness: 0.24, metalness: 0.86 }),
    );
    const glowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffebb0,
        emissive: 0xffb347,
        emissiveIntensity: 1.45,
        roughness: 0.25,
      }),
    );
    const shutterMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3a8a63, roughness: 0.65 }),
    );
    const wreathLeafMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x3b8f42, roughness: 0.75 }),
    );
    const berryBowMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe64a6c, roughness: 0.55 }),
    );
    const potMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc96f4b, roughness: 0.78 }));
    const daisyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.55 }));
    const lavenderMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb58df5, roughness: 0.6 }));

    // 1. Sculpted 360-degree stone masonry foundation skirt encircling the entire burrow
    const stoneSkirt = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.42, 4.72, 0.92, 28)),
      materials.stone,
    );
    stoneSkirt.position.y = 0.42;
    stoneSkirt.castShadow = true;
    stoneSkirt.receiveShadow = true;
    g.add(stoneSkirt);

    // 2. Lush layered earth-mound dome roof + mossy garden lip overhang
    const mound = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(4.25, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.54)),
      moundMat,
    );
    mound.scale.set(1.12, 0.88, 1.06);
    mound.position.y = 0.28;
    mound.castShadow = true;
    mound.receiveShadow = true;
    g.add(mound);

    // Sunlit Brass & Glass Skylight Dome crowning the roof center!
    const skylightRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.92, 0.11, 10, 24)),
      brassMat,
    );
    skylightRim.rotation.x = Math.PI / 2;
    skylightRim.position.set(0.35, 3.82, -0.2);
    const skylightDome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.88, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      glowMat,
    );
    skylightDome.position.set(0.35, 3.82, -0.2);
    g.add(skylightRim, skylightDome);

    // Blooming wildflower tufts & mossy garden pockets scattered across the grassy roof 360° around
    const roofFlowerMats = [daisyMat, flowerRedMat, lavenderMat, berryBowMat];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + 0.25;
      const rad = 2.1 + (i % 3) * 0.68;
      const rx = Math.cos(a) * rad * 1.08;
      const rz = Math.sin(a) * rad * 1.02;
      const normR = Math.min(0.92, rad / 4.2);
      const ry = 0.28 + Math.sqrt(Math.max(0.05, 1 - normR * normR)) * 4.25 * 0.88;
      const tuft = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 8, 6)), wreathLeafMat);
      tuft.scale.set(1.2, 0.65, 1.2);
      tuft.position.set(rx, ry, rz);
      const bloom = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.11, 8, 6)),
        roofFlowerMats[i % roofFlowerMats.length],
      );
      bloom.position.set(rx, ry + 0.16, rz);
      g.add(tuft, bloom);
    }

    // 3. Unmistakable Storybook Gabled Entry Porch & Tall Arched Wooden Front Door (projects proudly past mound!)
    const vestibuleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf7ecd7, roughness: 0.88 }),
    );
    const doorOakMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9b5a2c,
        map: materials.woodPlank.map,
        roughness: 0.65,
        metalness: 0.04,
      }),
    );
    const shingleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x8b4630, roughness: 0.82 }),
    );
    const ironMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2a2f36, roughness: 0.45, metalness: 0.72 }),
    );

    // Solid cream plaster & stone entry vestibule housing jutting cleanly forward past the mound skirt
    const vestBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.05, 0.72, 1.38)),
      materials.stone,
    );
    vestBase.position.set(0, 0.36, 4.08);
    vestBase.castShadow = true;
    vestBase.receiveShadow = true;
    const vestWall = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.86, 2.38, 1.24)),
      vestibuleMat,
    );
    vestWall.position.set(0, 1.66, 4.08);
    vestWall.castShadow = true;
    vestWall.receiveShadow = true;
    g.add(vestBase, vestWall);

    // Timber corner posts & lintel framing the vestibule facade
    [-1.4, 1.4].forEach((tx) => {
      const tPost = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 2.75, 0.18)),
        materials.woodTimber,
      );
      tPost.position.set(tx, 1.48, 4.66);
      tPost.castShadow = true;
      g.add(tPost);
    });
    const lintelBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.15, 0.22, 0.22)),
      materials.woodTimber,
    );
    lintelBeam.position.set(0, 2.78, 4.68);
    lintelBeam.castShadow = true;
    g.add(lintelBeam);

    // Pitched Cedar-Shingle Gable Porch Roof overhanging the doorway + twin front porch columns
    for (const side of [-1, 1]) {
      const slope = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.92, 0.16, 1.85)),
        shingleMat,
      );
      slope.position.set(side * 0.82, 3.22, 4.44);
      slope.rotation.z = -side * 0.44;
      slope.castShadow = true;
      g.add(slope);
    }
    const ridgeCap = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 1.9, 8)),
      materials.woodTimber,
    );
    ridgeCap.rotation.x = Math.PI / 2;
    ridgeCap.position.set(0, 3.64, 4.44);
    g.add(ridgeCap);

    // Triangular cream gable pediment filling the front roof peak
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-1.42, 0);
    gableShape.lineTo(1.42, 0);
    gableShape.lineTo(0, 0.78);
    gableShape.closePath();
    const gableMesh = new THREE.Mesh(
      trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.18, bevelEnabled: false })),
      vestibuleMat,
    );
    gableMesh.position.set(0, 2.82, 4.54);
    g.add(gableMesh);

    // Crisp painted "HOME BURROW" wooden nameplate above the front door
    const plaqueCanvas = document.createElement('canvas');
    plaqueCanvas.width = 512;
    plaqueCanvas.height = 128;
    const plCtx = plaqueCanvas.getContext('2d')!;
    plCtx.fillStyle = '#4a2a14';
    plCtx.fillRect(0, 0, 512, 128);
    plCtx.strokeStyle = '#f2c85b';
    plCtx.lineWidth = 10;
    plCtx.strokeRect(10, 10, 492, 108);
    plCtx.fillStyle = '#fff3cf';
    plCtx.font = '900 54px "Trebuchet MS", system-ui, sans-serif';
    plCtx.textAlign = 'center';
    plCtx.textBaseline = 'middle';
    plCtx.fillText('HOME BURROW', 256, 66);
    const plaqueTex = new THREE.CanvasTexture(plaqueCanvas);
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    const plaqueMat = trackMat(new THREE.MeshLambertMaterial({ map: plaqueTex }));
    const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.42, 0.08)), plaqueMat);
    plaque.position.set(0, 2.88, 4.84);
    g.add(plaque);

    // Tall, Classic Arched Honey-Oak Front Door (mounted proud at z=4.72 — 100% unmistakable!)
    const doorFrameLeft = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 2.38, 0.18)),
      doorTrimMat,
    );
    doorFrameLeft.position.set(-0.82, 1.28, 4.72);
    const doorFrameRight = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.18, 2.38, 0.18)),
      doorTrimMat,
    );
    doorFrameRight.position.set(0.82, 1.28, 4.72);
    const doorFrameTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.82, 0.18, 0.18)),
      doorTrimMat,
    );
    doorFrameTop.position.set(0, 2.46, 4.72);
    const doorSill = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, 0.14, 0.28)),
      materials.stone,
    );
    doorSill.position.set(0, 0.12, 4.76);
    g.add(doorFrameLeft, doorFrameRight, doorFrameTop, doorSill);

    // Main wooden door slab with raised horizontal rail & vertical plank grooves
    const doorSlab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.46, 2.24, 0.12)),
      doorOakMat,
    );
    doorSlab.position.set(0, 1.28, 4.71);
    doorSlab.castShadow = true;
    g.add(doorSlab);

    [-0.36, 0, 0.36].forEach((px) => {
      const seam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 2.18, 0.03)), doorTrimMat);
      seam.position.set(px, 1.28, 4.77);
      g.add(seam);
    });
    const midRail = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.38, 0.12, 0.04)),
      doorTrimMat,
    );
    midRail.position.set(0, 1.12, 4.78);
    g.add(midRail);

    // Warm glowing 4-pane cottage door window in the upper half of the door!
    const doorWinFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.82, 0.78, 0.06)),
      doorTrimMat,
    );
    doorWinFrame.position.set(0, 1.78, 4.78);
    const doorWinGlass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.68, 0.64)),
      glowMat,
    );
    doorWinGlass.position.set(0, 1.78, 4.815);
    const doorWinH = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.7, 0.045, 0.03)),
      doorTrimMat,
    );
    doorWinH.position.set(0, 1.78, 4.82);
    const doorWinV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.045, 0.66, 0.03)),
      doorTrimMat,
    );
    doorWinV.position.set(0, 1.78, 4.82);
    g.add(doorWinFrame, doorWinGlass, doorWinH, doorWinV);

    // Forged iron strap hinges on left + gleaming brass handle & plate on right
    [0.62, 1.94].forEach((hy) => {
      const hinge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.08, 0.04)), ironMat);
      hinge.position.set(-0.52, hy, 4.78);
      g.add(hinge);
    });
    const handlePlate = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.28, 0.04)),
      brassMat,
    );
    handlePlate.position.set(0.54, 1.12, 4.78);
    const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 12, 10)), brassMat);
    knob.position.set(0.54, 1.12, 4.86);
    const wreath = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.24, 0.06, 8, 14)),
      wreathLeafMat,
    );
    wreath.position.set(0, 1.78, 4.83);
    const wreathBow = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.075, 8, 8)),
      berryBowMat,
    );
    wreathBow.position.set(0, 1.54, 4.87);
    g.add(handlePlate, knob, wreath, wreathBow);

    // 4. Five Unmistakably Window-Shaped Rectangular 6-Pane Cottage Windows (Raised above door height with sills, curtains & flowerboxes!)
    const curtainMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.9 }));
    const windowAngles = [
      { angle: 0.62, r: 4.18, y: 1.88 },  // Front-right
      { angle: -0.62, r: 4.18, y: 1.88 }, // Front-left
      { angle: 1.72, r: 4.38, y: 1.86 },  // East side
      { angle: -1.72, r: 4.38, y: 1.86 }, // West side
      { angle: Math.PI, r: 4.22, y: 1.88 }, // Rear garden window!
    ];
    windowAngles.forEach(({ angle, r, y: wy }) => {
      const wg = new THREE.Group();
      wg.position.set(Math.sin(angle) * r, wy, Math.cos(angle) * r);
      wg.rotation.y = angle;

      // Crisp rectangular outer wood casing & painted cream frame (clearly wider than tall)
      const winCasing = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.38, 0.96, 0.34)),
        materials.woodTimber,
      );
      winCasing.position.z = -0.06;
      const winGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.14, 0.74)), glowMat);
      winGlass.position.z = 0.12;

      // Top lintel & protruding carved stone windowsill ledge
      const lintel = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.52, 0.14, 0.4)),
        materials.woodTimber,
      );
      lintel.position.set(0, 0.5, 0.01);
      const sill = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.48, 0.13, 0.42)),
        materials.stone,
      );
      sill.position.set(0, -0.49, 0.08);

      // Subtle tied-back cream curtains flanking inner glass corners
      [-0.44, 0.44].forEach((cx) => {
        const curtain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.7, 0.03)), curtainMat);
        curtain.position.set(cx, 0, 0.132);
        wg.add(curtain);
      });

      // Classic 3×2 cottage muntin bars (1 horizontal, 2 vertical)
      const mH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.055, 0.05)), materials.woodTimber);
      mH.position.z = 0.145;
      [-0.19, 0.19].forEach((vx) => {
        const mV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.76, 0.05)), materials.woodTimber);
        mV.position.set(vx, 0, 0.145);
        wg.add(mV);
      });

      // Painted emerald wooden shutters flanking each rectangular window
      [-0.84, 0.84].forEach((sx) => {
        const shutter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.84, 0.07)), shutterMat);
        shutter.position.set(sx, 0, 0.09);
        shutter.rotation.y = sx < 0 ? 0.24 : -0.24;
        wg.add(shutter);
      });

      // Overflowing wooden window flowerbox tucked beneath the stone windowsill!
      const fBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.22, 0.3)), materials.woodPlank);
      fBox.position.set(0, -0.66, 0.18);
      wg.add(winCasing, winGlass, lintel, sill, mH, fBox);
      [-0.4, -0.14, 0.14, 0.4].forEach((fx, fi) => {
        const fl = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.11, 8, 6)),
          roofFlowerMats[fi % roofFlowerMats.length],
        );
        fl.position.set(fx, -0.49, 0.22);
        wg.add(fl);
      });
      g.add(wg);
    });

    // 5. Sculpted Cobblestone Chimney with Twin Pots & Brass Cap
    const chimney = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.46, 0.58, 2.2, 14)),
      materials.stone,
    );
    chimney.position.set(-1.55, 3.05, -0.55);
    chimney.castShadow = true;
    const chimneyRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.58, 0.5, 0.26, 14)),
      materials.stone,
    );
    chimneyRim.position.set(-1.55, 4.12, -0.55);
    const chimPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.42, 10)), potMat);
    chimPot.position.set(-1.55, 4.42, -0.55);
    g.add(chimney, chimneyRim, chimPot);

    // 6. Twin Warm Porch Lanterns Flanking Entrance + Stone Entry Stoop & Woven WELCOME Doormat!
    [-1.42, 1.42].forEach((lx) => {
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.72, 10)),
        materials.woodTimber,
      );
      post.position.set(lx, 1.36, 5.15);
      post.castShadow = true;
      const lantern = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.36, 0.3)), glowMat);
      lantern.position.set(lx, 2.18, 5.28);
      const roofCap = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.28, 0.22, 6)),
        materials.woodTimber,
      );
      roofCap.position.set(lx, 2.46, 5.28);
      g.add(post, lantern, roofCap);
    });

    const step = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.25, 0.18, 1.55)),
      materials.stone,
    );
    step.position.set(0, 0.08, 5.26);
    step.receiveShadow = true;
    g.add(step);

    // Crisp woven "WELCOME" doormat sitting cleanly on the stone stoop right under burrowDoor!
    const matCanvas = document.createElement('canvas');
    matCanvas.width = 256;
    matCanvas.height = 128;
    const mCtx = matCanvas.getContext('2d')!;
    mCtx.fillStyle = '#c48349';
    mCtx.fillRect(0, 0, 256, 128);
    mCtx.strokeStyle = '#3b6d4a';
    mCtx.lineWidth = 14;
    mCtx.strokeRect(10, 10, 236, 108);
    mCtx.fillStyle = '#2d1c10';
    mCtx.font = '900 42px "Trebuchet MS", system-ui, sans-serif';
    mCtx.textAlign = 'center';
    mCtx.textBaseline = 'middle';
    mCtx.fillText('WELCOME', 128, 66);
    const welcomeTex = new THREE.CanvasTexture(matCanvas);
    welcomeTex.colorSpace = THREE.SRGBColorSpace;
    const welcomeMat = trackMat(new THREE.MeshLambertMaterial({ map: welcomeTex }));
    const doormat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.05, 0.86)), welcomeMat);
    doormat.position.set(0, 0.19, 5.38);
    doormat.receiveShadow = true;
    g.add(doormat);

    // 7. Side & Rear 360° Details: Stacked Firewood Nook (West), Garden Bench & Vine Trellis (East/Back), Wheelbarrow!
    // Stacked firewood shelter on West flank
    const woodRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.1, 1.65)), materials.woodTimber);
    woodRoof.position.set(-4.65, 1.15, 0.5);
    woodRoof.rotation.z = 0.22;
    g.add(woodRoof);
    const fLogGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.72, 8));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4 - r; c++) {
        const log = new THREE.Mesh(fLogGeo, materials.woodBark);
        log.rotation.z = Math.PI / 2;
        log.position.set(-4.65, 0.22 + r * 0.21, 0.02 + c * 0.24 + r * 0.12);
        log.castShadow = true;
        g.add(log);
      }
    }

    // Cozy oak garden bench & blooming trellis on East flank
    const benchSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.09, 1.55)), materials.woodPlank);
    benchSeat.position.set(4.85, 0.48, 0.2);
    benchSeat.castShadow = true;
    const benchBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.55, 1.55)), materials.woodPlank);
    benchBack.position.set(4.58, 0.78, 0.2);
    g.add(benchSeat, benchBack);
    [-0.58, 0.58].forEach((bz) => {
      const bLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.46, 0.1)), materials.woodTimber);
      bLeg.position.set(4.85, 0.23, 0.2 + bz);
      g.add(bLeg);
    });

    // Rear arched berry-vine garden trellis behind the burrow so the back view is charming too!
    const backTrellis = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.75, 0.11, 8, 20, Math.PI)),
      materials.woodTimber,
    );
    backTrellis.position.set(0, 0.2, -4.65);
    g.add(backTrellis);
    for (let t = 0; t < 7; t++) {
      const ta = (t / 6) * Math.PI;
      const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 6)), wreathLeafMat);
      leaf.position.set(Math.cos(ta) * 1.75, 0.2 + Math.sin(ta) * 1.75, -4.65);
      const fl = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.1, 7, 6)),
        roofFlowerMats[t % roofFlowerMats.length],
      );
      fl.position.set(Math.cos(ta) * 1.82, 0.28 + Math.sin(ta) * 1.82, -4.75);
      g.add(leaf, fl);
    }

    // 8. Cozy Bunny Mailbox & Potted Wildflowers Flanking Entrance
    const mbPost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 1.08, 8)),
      materials.woodTimber,
    );
    mbPost.position.set(-2.45, 0.54, 4.35);
    mbPost.castShadow = true;
    const mbBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.4, 0.28, 0.54)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.55 })),
    );
    mbBox.position.set(-2.45, 1.14, 4.35);
    mbBox.castShadow = true;
    const mbRoof = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.54, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xffb3c1, roughness: 0.55 })),
    );
    mbRoof.rotation.x = Math.PI / 2;
    mbRoof.position.set(-2.45, 1.28, 4.35);
    const mbFlag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.24, 0.1)), brassMat);
    mbFlag.position.set(-2.22, 1.26, 4.42);
    g.add(mbPost, mbBox, mbRoof, mbFlag);

    [-1.48, 1.48].forEach((px) => {
      const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.19, 0.34, 12)), potMat);
      pot.position.set(px, 0.2, 4.18);
      const bush = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.3, 10, 8)), flowerLeafMat);
      bush.position.set(px, 0.44, 4.18);
      const b1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), daisyMat);
      b1.position.set(px - 0.1, 0.62, 4.22);
      const b2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), flowerRedMat);
      b2.position.set(px + 0.1, 0.58, 4.14);
      g.add(pot, bush, b1, b2);
    });

    // Unobstructed freestanding front-yard hanging signpost
    const burrowPost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.07, 0.085, 2.45, 10)),
      materials.woodTimber,
    );
    burrowPost.position.set(2.38, 1.22, 4.55);
    burrowPost.castShadow = true;
    const burrowArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.68, 0.1, 0.1)),
      materials.woodTimber,
    );
    burrowArm.position.set(2.96, 2.38, 4.55);
    burrowArm.castShadow = true;
    const burrowSignTex = trackTex(createSignLabelTexture('Home', 'Burrow'));
    const burrowSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.52, 0.58, 0.1)),
      trackMat(new THREE.MeshStandardMaterial({ map: burrowSignTex, roughness: 0.65 })),
    );
    burrowSign.position.set(3.06, 1.98, 4.55);
    burrowSign.rotation.y = -0.18;
    burrowSign.castShadow = true;
    g.add(burrowPost, burrowArm, burrowSign);

    const burrowWelcomeMat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.65, 0.08, 0.92)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf7c96d,
          emissive: 0xd98a2b,
          emissiveIntensity: 0.42,
          roughness: 0.7,
        }),
      ),
    );
    burrowWelcomeMat.position.set(0, 0.2, 4.78);
    g.add(burrowWelcomeMat);

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y - 0.15, b.z);
    g.rotation.y = b.rotation;
    const sc = b.scale ?? 1;
    g.scale.setScalar(sc);
    group.add(g);

    const localChim = new THREE.Vector3(-1.55 * sc, 4.58 * sc, -0.55 * sc).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      b.rotation,
    );
    addChimneySmoke(b.x + localChim.x, y - 0.15 + localChim.y, b.z + localChim.z, 0.15);

    // Cozy rounded flagstone stepping-stone path from Home Burrow to Cloverfield Square + Garden spur
    const stepStoneGeo = trackGeo(new THREE.CylinderGeometry(0.54, 0.62, 0.1, 14));
    const stepStoneMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.9 }),
    );
    const stepCoords: Array<[number, number, number]> = [
      // Continuous flagstone walkway straight from Home Burrow door (0, 27.3) north to Cloverfield Square (0, -1.4)
      [0.0, 25.4, 1.06],
      [0.24, 23.8, 0.96],
      [-0.22, 22.1, 1.02],
      [0.2, 20.4, 0.95],
      [-0.24, 18.7, 1.0],
      [0.22, 17.0, 0.96],
      [-0.2, 15.3, 1.02],
      [0.24, 13.6, 0.95],
      [0.0, 11.8, 1.04],
      [0.32, 9.9, 0.92],
      [-0.26, 8.2, 1.0],
      [0.24, 6.6, 0.94],
      [-0.22, 5.0, 1.02],
      [0.2, 3.4, 0.95],
      [-0.18, 1.8, 1.0],
      [0.14, 0.2, 0.96],
      [-0.1, -1.4, 1.04],
      // Curved side spur leading directly toward Your Burrow Garden north archway (-18.0, 51.95)
      [-12.6, 35.4, 0.94],
      [-13.6, 38.0, 0.96],
      [-14.7, 40.7, 0.94],
      [-15.7, 43.4, 0.98],
      [-16.6, 46.1, 0.96],
      [-17.4, 48.7, 1.0],
      [-18.0, 51.1, 1.02],
    ];
    stepCoords.forEach(([sx, sz, sscale], idx) => {
      const stone = new THREE.Mesh(stepStoneGeo, stepStoneMat);
      stone.scale.set(sscale * 1.15, 1, sscale * 0.88);
      stone.rotation.y = idx * 0.7;
      stone.position.set(sx, getTerrainHeight(sx, sz) + 0.02, sz);
      stone.receiveShadow = true;
      group.add(stone);
    });
  };

  const buildCottage = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const id = b.id;
    const isGarden = id === 'poppy_cottage';
    const isBakery = id === 'hazel_bakery';
    const isExplorer = id === 'oliver_cottage';
    const isMillhouse = id === 'millhouse_loft';
    const isObservatory = id === 'starlight_observatory';

    const thatchMat = trackMat(materials.thatchWarm.clone());
    if (isGarden) {
      thatchMat.color.setHex(0x6fa863);
    } else if (isBakery) {
      thatchMat.color.setHex(0xc4584c);
    } else if (isExplorer) {
      thatchMat.color.setHex(0x3f6b4b);
    } else if (isMillhouse) {
      thatchMat.color.setHex(0xd47644);
    } else if (b.roofColor) {
      const tint = new THREE.Color(b.roofColor);
      thatchMat.color.setHex(0xe5b865).lerp(tint, 0.35);
    }

    const wallMat = isExplorer
      ? trackMat(new THREE.MeshStandardMaterial({ color: 0x875633, roughness: 0.88 }))
      : isObservatory
        ? trackMat(new THREE.MeshStandardMaterial({ color: 0xdce4f5, roughness: 0.78 }))
        : isBakery
          ? trackMat(new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.82 }))
          : isGarden
            ? trackMat(new THREE.MeshStandardMaterial({ color: 0xf7f6e6, roughness: 0.82 }))
            : materials.cottageWall;

    const trimMat = isObservatory
      ? trackMat(new THREE.MeshStandardMaterial({ color: 0x35436e, roughness: 0.75 }))
      : isGarden
        ? trackMat(new THREE.MeshStandardMaterial({ color: 0x4b7748, roughness: 0.78 }))
        : materials.woodTimber;

    const windowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: isObservatory ? 0xc7d2fe : 0xffe8a3,
        emissive: isObservatory ? 0x6366f1 : 0xffb84d,
        emissiveIntensity: isObservatory ? 1.1 : 0.92,
        roughness: 0.22,
      }),
    );

    // Natural mossy-earth & low stone sill skirt so hillside cottages blend seamlessly without a giant cement block
    const earthSkirtMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c7d48, roughness: 0.94 }),
    );
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.45, 4.35, 2.2, 8)),
      earthSkirtMat,
    );
    plinth.position.y = -0.95;
    plinth.rotation.y = Math.PI / 8;
    plinth.scale.set(1.05, 1, 0.88);
    plinth.receiveShadow = true;
    const plinthTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.6, 0.52, 4.6)),
      materials.stone,
    );
    plinthTrim.position.y = 0.28;
    plinthTrim.receiveShadow = true;
    plinthTrim.castShadow = true;
    g.add(plinth, plinthTrim);

    const walls = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.2, 3.0, 4.2)),
      wallMat,
    );
    walls.position.y = 2.02;
    walls.castShadow = true;
    walls.receiveShadow = true;
    g.add(walls);

    // Log-cabin horizontal logs for Oliver's Explorer Den (keeping front door & windows clear)
    if (isExplorer) {
      const logMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.88 }));
      const fullFrontLogGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 5.42, 10));
      fullFrontLogGeo.rotateZ(Math.PI / 2);
      const cornerFrontLogGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.72, 10));
      cornerFrontLogGeo.rotateZ(Math.PI / 2);
      const sideLogGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 4.42, 10));
      sideLogGeo.rotateX(Math.PI / 2);
      for (let row = 0; row < 6; row++) {
        const ly = 0.72 + row * 0.48;
        // Back wall keeps full horizontal logs
        const bl = new THREE.Mesh(fullFrontLogGeo, logMat);
        bl.position.set(0, ly, -2.08);
        bl.castShadow = true;
        g.add(bl);

        // Front wall: top row spans full width above the porch; lower rows trim corners only so doorway & windows stay clear
        if (row === 5) {
          const fl = new THREE.Mesh(fullFrontLogGeo, logMat);
          fl.position.set(0, ly, 2.08);
          fl.castShadow = true;
          g.add(fl);
        } else {
          [-2.32, 2.32].forEach((cx) => {
            const cl = new THREE.Mesh(cornerFrontLogGeo, logMat);
            cl.position.set(cx, ly, 2.08);
            cl.castShadow = true;
            g.add(cl);
          });
        }

        [-2.58, 2.58].forEach((lx) => {
          const sl = new THREE.Mesh(sideLogGeo, logMat);
          sl.position.set(lx, ly, 0);
          sl.castShadow = true;
          g.add(sl);
        });
      }
    }

    const beamGeo = trackGeo(new THREE.BoxGeometry(0.24, 3.05, 0.24));
    [
      [-2.55, -2.05],
      [2.55, -2.05],
      [-2.55, 2.05],
      [2.55, 2.05],
    ].forEach(([bx, bz]) => {
      const beam = new THREE.Mesh(beamGeo, trimMat);
      beam.position.set(bx, 2.02, bz);
      beam.castShadow = true;
      g.add(beam);
    });
    const crossBeam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.32, 0.18, 4.32)),
      trimMat,
    );
    crossBeam.position.y = 3.45;
    crossBeam.castShadow = true;
    g.add(crossBeam);

    if (isObservatory) {
      // Distinctive Deep Indigo Copper Observatory Dome + Gold Collar + Brass Telescope!
      const domeMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x2c3c73,
          metalness: 0.42,
          roughness: 0.36,
        }),
      );
      const goldMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf0c24b,
          metalness: 0.78,
          roughness: 0.24,
        }),
      );
      const drum = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.68, 2.85, 0.95, 24)),
        trimMat,
      );
      drum.position.y = 3.92;
      drum.castShadow = true;
      const goldCollar = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(2.68, 0.13, 10, 28)),
        goldMat,
      );
      goldCollar.rotation.x = Math.PI / 2;
      goldCollar.position.y = 4.38;
      const dome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.66, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5)),
        domeMat,
      );
      dome.position.y = 4.36;
      dome.castShadow = true;
      const domeSlit = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 1.5, 2.75)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x161f42, roughness: 0.5 })),
      );
      domeSlit.position.set(0, 5.4, 0.85);
      domeSlit.rotation.x = 0.22;
      g.add(drum, goldCollar, dome, domeSlit);

      // Rotating Brass Sky Telescope protruding from the dome!
      const scopePivot = new THREE.Group();
      scopePivot.position.set(0, 5.45, 0.2);
      const tube = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.32, 2.9, 16)),
        goldMat,
      );
      tube.rotation.x = Math.PI * 0.32;
      tube.position.set(0, 0.62, 1.18);
      tube.castShadow = true;
      const lensRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.28, 0.06, 10, 18)),
        goldMat,
      );
      lensRim.position.set(0, 1.38, 2.38);
      lensRim.rotation.x = Math.PI * 0.32;
      const lensGlass = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.25, 16)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xa5f3fc,
            emissive: 0x38bdf8,
            emissiveIntensity: 0.95,
          }),
        ),
      );
      lensGlass.position.set(0, 1.4, 2.41);
      lensGlass.rotation.x = -Math.PI * 0.18;
      scopePivot.add(tube, lensRim, lensGlass);
      g.add(scopePivot);
      observatoryTelescope = scopePivot;
    } else if (isExplorer) {
      // Steep woodland A-frame pitched cabin roof
      const gableRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(4.2, 2.95, 4)),
        thatchMat,
      );
      gableRoof.rotation.y = Math.PI / 4;
      gableRoof.scale.set(1.06, 1.0, 0.92);
      gableRoof.position.y = 4.9;
      gableRoof.castShadow = true;
      gableRoof.receiveShadow = true;
      g.add(gableRoof);
    } else {
      // Standard warm rounded thatch / shingle roof
      const mainRoof = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(2.65, 3.65, 2.65, 20, 4)),
        thatchMat,
      );
      mainRoof.scale.set(1.06, 1.0, 0.9);
      mainRoof.position.y = 4.68;
      mainRoof.castShadow = true;
      mainRoof.receiveShadow = true;
      g.add(mainRoof);

      const eaves = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(3.25, 0.36, 12, 28)),
        thatchMat,
      );
      eaves.rotation.x = Math.PI / 2;
      eaves.scale.set(1.06, 0.88, 1.0);
      eaves.position.y = 3.52;
      eaves.castShadow = true;
      g.add(eaves);

      const roofCap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(2.68, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)),
        thatchMat,
      );
      roofCap.scale.set(1.06, 0.62, 0.9);
      roofCap.position.y = 5.65;
      roofCap.castShadow = true;
      g.add(roofCap);
    }

    if (!isObservatory) {
      const dormerBody = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.5, 1.35, 1.35)),
        wallMat,
      );
      dormerBody.position.set(0, 4.25, 2.1);
      dormerBody.castShadow = true;
      const dormerRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.35, 1.1, 4)),
        thatchMat,
      );
      dormerRoof.rotation.y = Math.PI / 4;
      dormerRoof.scale.set(1.05, 1.0, 1.15);
      dormerRoof.position.set(0, 5.25, 2.15);
      dormerRoof.castShadow = true;
      const atticWin = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.32, 16)),
        windowMat,
      );
      atticWin.position.set(0, 4.35, 2.79);
      const atticTrim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.33, 0.055, 8, 18)),
        trimMat,
      );
      atticTrim.position.set(0, 4.35, 2.78);
      g.add(dormerBody, dormerRoof, atticWin, atticTrim);
    }

    const doorArch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.2, 18)),
      materials.woodTimber,
    );
    doorArch.rotation.x = Math.PI / 2;
    doorArch.position.set(0, 2.05, 2.13);
    const doorRect = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.16, 1.65, 0.2)),
      materials.woodTimber,
    );
    doorRect.position.set(0, 1.25, 2.13);
    const doorFrame = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.62, 0.09, 10, 18, Math.PI)),
      materials.woodPlank,
    );
    doorFrame.position.set(0, 2.05, 2.16);
    const doorKnob = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.08, 10, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b84c, metalness: 0.85, roughness: 0.25 })),
    );
    doorKnob.position.set(0.35, 1.35, 2.26);
    g.add(doorArch, doorRect, doorFrame, doorKnob);

    const doorMat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.5, 0.08, 0.85)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xf7c96d,
          emissive: 0xd98a2b,
          emissiveIntensity: 0.46,
          roughness: 0.65,
        }),
      ),
    );
    doorMat.position.set(0, 0.05, 3.25);
    g.add(doorMat);

    const winGeo = trackGeo(new THREE.BoxGeometry(0.86, 0.86, 0.14));
    const boxGeo = trackGeo(new THREE.BoxGeometry(1.02, 0.22, 0.34));
    const blossomGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));
    [-1.48, 1.48].forEach((wx) => {
      const win = new THREE.Mesh(winGeo, windowMat);
      win.position.set(wx, 2.15, 2.12);
      const sill = new THREE.Mesh(boxGeo, flowerboxWoodMat);
      sill.position.set(wx, 1.62, 2.26);
      sill.castShadow = true;
      g.add(win, sill);

      [-0.3, 0, 0.3].forEach((ox, idx) => {
        const fl = new THREE.Mesh(
          blossomGeo,
          idx === 1 ? flowerGoldMat : flowerRedMat,
        );
        fl.position.set(wx + ox, 1.79, 2.28);
        const lf = new THREE.Mesh(blossomGeo, flowerLeafMat);
        lf.scale.set(1.2, 0.7, 1.0);
        lf.position.set(wx + ox * 0.7, 1.74, 2.24);
        g.add(fl, lf);
      });
    });

    const chimney = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.82, 2.4, 0.82)),
      materials.stone,
    );
    chimney.position.set(1.6, 5.0, -0.8);
    chimney.castShadow = true;
    const chimneyCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.98, 0.22, 0.98)),
      materials.stone,
    );
    chimneyCap.position.set(1.6, 6.22, -0.8);
    g.add(chimney, chimneyCap);

    // Freestanding timber yard signpost placed clear of awnings, porch roofs, and doorway mat
    const addHangingShopSign = (
      line1: string,
      line2: string,
      side: 'left' | 'right' = 'right',
    ) => {
      const dir = side === 'right' ? 1 : -1;
      const postX = dir * 2.15;
      const postZ = 3.55;
      const post = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.065, 0.085, 3.85, 10)),
        trimMat,
      );
      post.position.set(postX, 0.52, postZ);
      post.castShadow = true;
      const cap = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.1, 8, 8)),
        trimMat,
      );
      cap.position.set(postX, 2.46, postZ);
      const crossArm = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.76, 0.1, 0.1)),
        trimMat,
      );
      crossArm.position.set(postX + dir * 0.68, 2.34, postZ);
      crossArm.castShadow = true;
      const tex = trackTex(createSignLabelTexture(line1, line2));
      const board = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.56, 0.58, 0.1)),
        trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })),
      );
      board.position.set(postX + dir * 0.78, 1.94, postZ);
      board.rotation.y = dir * -0.18;
      board.castShadow = true;
      g.add(post, cap, crossArm, board);
    };

    // -------------------------------------------------------------------------
    // Structure-specific exterior architecture & props (leaving z=3.25 mat open)
    // -------------------------------------------------------------------------
    if (isGarden) {
      // Poppy's Flower Shop: Glass Conservatory Side Wing + Striped Garden Awning + Flower Cart
      addHangingShopSign("Poppy's", 'Flower Shop', 'right');

      const glassMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xd1fae5,
          emissive: 0x6ee7b7,
          emissiveIntensity: 0.22,
          transparent: true,
          opacity: 0.56,
          roughness: 0.15,
        }),
      );
      const wingBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.9, 2.6, 2.85)),
        materials.stone,
      );
      wingBase.position.set(-3.45, -0.75, -0.2);
      wingBase.castShadow = true;
      const wingGlass = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.68, 1.85, 2.58)),
        glassMat,
      );
      wingGlass.position.set(-3.45, 1.45, -0.2);
      const wingRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.75, 1.05, 4)),
        glassMat,
      );
      wingRoof.rotation.y = Math.PI / 4;
      wingRoof.scale.set(0.85, 1.0, 1.18);
      wingRoof.position.set(-3.45, 2.9, -0.2);
      const greenhousePlant = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.55, 10, 8)),
        flowerLeafMat,
      );
      greenhousePlant.position.set(-3.45, 1.15, -0.2);
      g.add(wingBase, wingGlass, wingRoof, greenhousePlant);

      // Green & Cream striped awning
      const awnG = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca66b, roughness: 0.78 }));
      const awnW = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.78 }));
      const awnSlat = trackGeo(new THREE.BoxGeometry(0.52, 0.08, 0.95));
      for (let i = 0; i < 8; i++) {
        const s = new THREE.Mesh(awnSlat, i % 2 === 0 ? awnG : awnW);
        s.position.set(-1.82 + i * 0.52, 2.68, 2.56);
        s.rotation.x = 0.28;
        s.castShadow = true;
        g.add(s);
      }

      // Front flower cart / stand tucked on left (-2.05, 2.65)
      const stand = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, 0.62, 0.68)),
        materials.woodPlank,
      );
      stand.position.set(-2.05, 0.52, 2.62);
      stand.castShadow = true;
      g.add(stand);
      const pinkFlowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 }));
      const blueFlowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.55 }));
      [-2.35, -2.05, -1.75].forEach((fx, idx) => {
        const pot = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.11, 0.2, 8)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0xc96f4b, roughness: 0.8 })),
        );
        pot.position.set(fx, 0.93, 2.62);
        const bloom = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.17, 8, 6)),
          idx === 0 ? pinkFlowerMat : idx === 1 ? flowerGoldMat : blueFlowerMat,
        );
        bloom.position.set(fx, 1.12, 2.62);
        g.add(pot, bloom);
      });
    } else if (isBakery) {
      // Hazel's Bakery: Striped Berry-Red Awning + Exterior Brick Baker's Oven + Café Bistro Table
      addHangingShopSign("Hazel's", 'Bakery', 'left');

      const awnR = trackMat(new THREE.MeshStandardMaterial({ color: 0xd94e5c, roughness: 0.78 }));
      const awnC = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.78 }));
      const awnSlat = trackGeo(new THREE.BoxGeometry(0.52, 0.08, 1.0));
      for (let i = 0; i < 8; i++) {
        const s = new THREE.Mesh(awnSlat, i % 2 === 0 ? awnR : awnC);
        s.position.set(-1.82 + i * 0.52, 2.68, 2.58);
        s.rotation.x = 0.28;
        s.castShadow = true;
        g.add(s);
      }

      // Glowing Pastry Display Case under left front window
      const pastryCase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.05, 0.52, 0.45)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: 0xfef3c7,
            transparent: true,
            opacity: 0.58,
            roughness: 0.15,
          }),
        ),
      );
      pastryCase.position.set(-1.52, 1.15, 2.34);
      const loafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd98a3c, roughness: 0.65 }));
      [-1.72, -1.5, -1.3].forEach((lx) => {
        const loaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), loafMat);
        loaf.scale.set(1.3, 0.8, 0.9);
        loaf.position.set(lx, 1.06, 2.34);
        g.add(loaf);
      });
      g.add(pastryCase);

      // Exterior Brick Dome Baker's Oven on +X wall
      const brickMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb4533c, roughness: 0.85 }));
      const ovenBase = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.45, 1.1, 1.65)),
        materials.stone,
      );
      ovenBase.position.set(3.25, 0.55, -0.35);
      ovenBase.castShadow = true;
      const ovenDome = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.88, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52)),
        brickMat,
      );
      ovenDome.position.set(3.25, 1.08, -0.35);
      ovenDome.castShadow = true;
      const ovenFlue = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 2.6, 12)),
        brickMat,
      );
      ovenFlue.position.set(3.25, 2.85, -0.35);
      ovenFlue.castShadow = true;
      const ember = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.28, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xff9233, emissive: 0xff5a1f, emissiveIntensity: 1.5 })),
      );
      ember.rotation.y = Math.PI / 2;
      ember.position.set(4.02, 1.25, -0.35);
      g.add(ovenBase, ovenDome, ovenFlue, ember);

      // Cozy front bistro table + stools at (2.08, 2.7)
      const bistroTop = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 16)),
        materials.woodPlank,
      );
      bistroTop.position.set(2.08, 0.82, 2.68);
      const bistroLeg = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.78, 10)),
        materials.woodTimber,
      );
      bistroLeg.position.set(2.08, 0.42, 2.68);
      const miniTart = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.08, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 })),
      );
      miniTart.position.set(2.08, 0.9, 2.68);
      g.add(bistroTop, bistroLeg, miniTart);
    } else if (isExplorer) {
      // Oliver's Explorer Den: Timber Porch Canopy + Crates & Trail Barrel + Giant Toadstools
      addHangingShopSign("Oliver's", 'Explorer Den', 'right');

      const porchDeck = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.8, 0.25, 0.95)),
        materials.woodPlank,
      );
      porchDeck.position.set(0, 0.42, 2.52);
      porchDeck.receiveShadow = true;
      const porchRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.95, 0.14, 1.15)),
        thatchMat,
      );
      porchRoof.position.set(0, 2.72, 2.62);
      porchRoof.rotation.x = 0.22;
      porchRoof.castShadow = true;
      [-1.72, 1.72].forEach((px) => {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.35, 10)),
          materials.woodTimber,
        );
        post.position.set(px, 1.62, 2.92);
        post.castShadow = true;
        g.add(post);
      });
      g.add(porchDeck, porchRoof);

      // Stacked explorer crates & trail barrel at right front
      const crate1 = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.56, 0.68)),
        materials.woodPlank,
      );
      crate1.position.set(2.1, 0.52, 2.48);
      crate1.rotation.y = 0.18;
      crate1.castShadow = true;
      const barrel = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.3, 0.72, 12)),
        materials.woodTimber,
      );
      barrel.position.set(-2.05, 0.58, 2.48);
      barrel.castShadow = true;
      g.add(crate1, barrel);

      // Decorative giant woodland toadstools on left flank
      const capMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6495c, roughness: 0.62 }));
      const stemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.8 }));
      [
        [-3.05, 0.9, 1.0],
        [-3.45, 0.25, 0.68],
      ].forEach(([mx, mz, ms]) => {
        const st = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.16 * ms, 0.22 * ms, 0.65 * ms, 10)),
          stemMat,
        );
        st.position.set(mx, 0.32 * ms, mz);
        const cp = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.55 * ms, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
          capMat,
        );
        cp.position.set(mx, 0.64 * ms, mz);
        cp.castShadow = true;
        g.add(st, cp);
      });
    } else if (isMillhouse) {
      // Windmill Millhouse: Turning Side Timber Wheel + Loft Grain Pulley + Burlap Flour Sacks
      addHangingShopSign('Windmill', 'Millhouse', 'left');

      const wheelPivot = new THREE.Group();
      wheelPivot.position.set(2.85, 2.15, 0);
      const rim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.18, 0.1, 10, 24)),
        materials.woodTimber,
      );
      rim.rotation.y = Math.PI / 2;
      wheelPivot.add(rim);
      const spokeGeo = trackGeo(new THREE.BoxGeometry(0.1, 2.32, 0.14));
      for (let i = 0; i < 4; i++) {
        const sp = new THREE.Mesh(spokeGeo, materials.woodPlank);
        sp.rotation.x = (i * Math.PI) / 4;
        wheelPivot.add(sp);
      }
      const hub = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.45, 12)),
        materials.stone,
      );
      hub.rotation.z = Math.PI / 2;
      wheelPivot.add(hub);
      g.add(wheelPivot);
      millhouseWheel = wheelPivot;

      // Overhead loft pulley beam & hanging flour sack
      const pulleyBeam = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.18, 1.35)),
        materials.woodTimber,
      );
      pulleyBeam.position.set(0, 5.15, 2.85);
      const sackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6d2ab, roughness: 0.92 }));
      const hangSack = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.28, 10, 8)),
        sackMat,
      );
      hangSack.scale.set(0.9, 1.35, 0.9);
      hangSack.position.set(0, 4.45, 3.32);
      g.add(pulleyBeam, hangSack);

      // Stacked flour sacks & orchard berry crate on front corners
      [
        [1.92, 0.48, 2.52],
        [2.32, 0.44, 2.48],
      ].forEach(([sx, sy, sz]) => {
        const sack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), sackMat);
        sack.scale.set(1.0, 1.25, 0.85);
        sack.position.set(sx, sy, sz);
        sack.castShadow = true;
        g.add(sack);
      });
    } else if (isObservatory) {
      // Barnaby's Observatory: Stone Stargazing Turret + Starlight Crystal Lantern Posts
      addHangingShopSign("Barnaby's", 'Observatory', 'right');

      const turretMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c3c73, metalness: 0.38, roughness: 0.4 }));
      const turretBase = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.05, 1.22, 6.2, 18)),
        materials.stone,
      );
      turretBase.position.set(-3.05, 0.75, -0.35);
      turretBase.castShadow = true;
      const turretSpire = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.22, 1.85, 18)),
        turretMat,
      );
      turretSpire.position.set(-3.05, 4.75, -0.35);
      turretSpire.castShadow = true;
      const finial = new THREE.Mesh(
        trackGeo(new THREE.OctahedronGeometry(0.24, 0)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.2 })),
      );
      finial.position.set(-3.05, 5.85, -0.35);
      g.add(turretBase, turretSpire, finial);

      const starCrystalMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xc4b5fd,
          emissive: 0x8b5cf6,
          emissiveIntensity: 1.35,
          roughness: 0.2,
        }),
      );
      [-1.72, 1.72].forEach((lx) => {
        const post = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 3.15, 10)),
          trimMat,
        );
        post.position.set(lx, 0.2, 2.75);
        post.castShadow = true;
        const orb = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.24, 0)), starCrystalMat);
        orb.position.set(lx, 1.92, 2.75);
        g.add(post, orb);
      });
    }

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y - 0.1, b.z);
    g.rotation.y = b.rotation;
    const sc = b.scale ?? 1;
    g.scale.setScalar(sc);
    group.add(g);

    const localChim = new THREE.Vector3(1.6 * sc, 6.45 * sc, -0.8 * sc).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      b.rotation,
    );
    addChimneySmoke(b.x + localChim.x, y - 0.1 + localChim.y, b.z + localChim.z, Math.abs(b.x) * 0.17);
  };

  const buildStall = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const awningMat1 = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe36b5b, roughness: 0.82 }),
    );
    const awningMat2 = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.82 }),
    );

    const counter = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.2, 1.0, 1.3)),
      materials.woodPlank,
    );
    counter.position.y = 0.5;
    counter.castShadow = true;
    counter.receiveShadow = true;
    g.add(counter);

    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.5, 10));
    [-1.4, 1.4].forEach((px) => {
      const pole = new THREE.Mesh(poleGeo, materials.woodTimber);
      pole.position.set(px, 1.25, -0.5);
      pole.castShadow = true;
      g.add(pole);
    });

    const slatGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.1, 1.9));
    for (let i = 0; i < 6; i++) {
      const slat = new THREE.Mesh(slatGeo, i % 2 === 0 ? awningMat1 : awningMat2);
      slat.position.set(-1.4 + i * 0.56, 2.45, 0.05);
      slat.rotation.x = 0.25;
      slat.castShadow = true;
      g.add(slat);
    }

    const crate1 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 0.42, 0.65)),
      materials.woodTimber,
    );
    crate1.position.set(-0.88, 1.21, 0.02);
    crate1.rotation.y = 0.1;
    crate1.castShadow = true;
    const crate2 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.75, 0.36, 0.58)),
      materials.woodTimber,
    );
    crate2.position.set(0.82, 1.18, 0.04);
    crate2.rotation.y = -0.14;
    crate2.castShadow = true;
    g.add(crate1, crate2);

    // Always-visible bustling seed shop display: colorful seed packet racks, potted sprouts, mini sunflower & watering can!
    const packetColors = [0xff8c24, 0x2ec46a, 0xe83b72, 0xffcf2e, 0x67b7f7];
    const packetGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.24, 0.04));
    packetColors.forEach((hex, idx) => {
      const pMat = trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 }));
      const pkt = new THREE.Mesh(packetGeo, pMat);
      pkt.position.set(-0.36 + idx * 0.18, 1.13, 0.16);
      pkt.rotation.x = -0.28;
      pkt.castShadow = true;
      g.add(pkt);
    });

    // Terracotta pots with lush sprouts & a cheerful golden sunflower right on the stall
    const potMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc86b3c, roughness: 0.78 }));
    const sproutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3ec456, roughness: 0.52 }));
    const sunPetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffd02b, roughness: 0.45 }));
    const potGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 10));
    const leafBallGeo = trackGeo(new THREE.IcosahedronGeometry(0.14, 1));
    [
      { x: -0.95, y: 1.52, z: -0.05, bloom: false },
      { x: -0.68, y: 1.52, z: 0.08, bloom: true },
      { x: 0.76, y: 1.47, z: -0.04, bloom: false },
    ].forEach((p) => {
      const pot = new THREE.Mesh(potGeo, potMat);
      pot.position.set(p.x, p.y, p.z);
      const tuft = new THREE.Mesh(leafBallGeo, sproutMat);
      tuft.position.set(p.x, p.y + 0.18, p.z);
      g.add(pot, tuft);
      if (p.bloom) {
        const flower = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), sunPetalMat);
        flower.position.set(p.x, p.y + 0.36, p.z);
        g.add(flower);
      }
    });

    // Glass seed jars & sky-blue watering can on the right edge
    const jarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffe8a3, roughness: 0.25, metalness: 0.1 }),
    );
    const jarCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.7 }));
    [-0.18, 0.04, 0.26].forEach((jx, idx) => {
      const jar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10)), jarMat);
      jar.position.set(jx, 1.11, -0.22);
      const lid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.086, 0.086, 0.05, 10)), jarCapMat);
      lid.position.set(jx, 1.24, -0.22);
      const accent = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.05, 8, 6)),
        trackMat(new THREE.MeshStandardMaterial({ color: packetColors[idx % packetColors.length], roughness: 0.5 })),
      );
      accent.position.set(jx, 1.09, -0.22);
      g.add(jar, lid, accent);
    });

    const canBlueMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4ca6e8, roughness: 0.35, metalness: 0.25 }),
    );
    const canBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 0.26, 12)), canBlueMat);
    canBody.position.set(1.36, 1.13, -0.14);
    const canSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.05, 0.24, 8)), canBlueMat);
    canSpout.position.set(1.19, 1.19, -0.14);
    canSpout.rotation.z = 0.85;
    g.add(canBody, canSpout);

    // Quest reward: overflowing crisp carrots in baskets when 'market_restock' completes!
    const restockGroup = new THREE.Group();
    const cMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff8224, roughness: 0.4 }));
    const cGeo = trackGeo(new THREE.ConeGeometry(0.09, 0.34, 8));
    cGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(cGeo, cMat);
      c.position.set(-0.7 + (i % 3) * 0.15, 1.48, (i > 2 ? 0.1 : -0.1));
      c.rotation.y = i * 0.5;
      restockGroup.add(c);
    }
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(cGeo, cMat);
      c.position.set(0.45 + (i % 3) * 0.14, 1.42, (i > 2 ? 0.1 : -0.05));
      c.rotation.y = -i * 0.6;
      restockGroup.add(c);
    }
    restockGroup.visible = false;
    g.add(restockGroup);
    marketBasketVisual = restockGroup;

    // Crisp "Oliver's Seeds" hanging sign on the front awning of the market stall
    const seedSignTex = trackTex(createSignLabelTexture("Oliver's", 'Seed Shop'));
    const seedSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.55, 0.52, 0.09)),
      trackMat(new THREE.MeshStandardMaterial({ map: seedSignTex, roughness: 0.65 })),
    );
    seedSign.position.set(0, 2.75, 0.45);
    seedSign.castShadow = true;
    g.add(seedSign);

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y, b.z);
    g.rotation.y = b.rotation;
    group.add(g);
  };

  const buildWell = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.15, 1.25, 0.95, 20)),
      materials.stone,
    );
    base.position.y = 0.47;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const waterDisk = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.92, 20)),
      materials.water,
    );
    waterDisk.rotation.x = -Math.PI / 2;
    waterDisk.position.y = 0.72;
    g.add(waterDisk);

    const postGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 1.8, 10));
    [-0.9, 0.9].forEach((px) => {
      const post = new THREE.Mesh(postGeo, materials.woodTimber);
      post.position.set(px, 1.6, 0);
      post.castShadow = true;
      g.add(post);
    });

    const roof = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(1.48, 1.1, 12)),
      materials.thatchWarm,
    );
    roof.position.y = 2.85;
    roof.castShadow = true;
    g.add(roof);

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y, b.z);
    group.add(g);
  };

  const buildSignpost = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 2.3, 12)),
      materials.woodTimber,
    );
    post.position.y = 1.15;
    post.castShadow = true;
    g.add(post);

    const signTex1 = trackTex(createSignLabelTexture('Cloverfield', 'Village'));
    const signMat1 = trackMat(
      new THREE.MeshStandardMaterial({ map: signTex1, roughness: 0.78 }),
    );
    const sign1 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.42, 0.44, 0.11)),
      signMat1,
    );
    sign1.position.set(0.38, 1.92, 0);
    sign1.rotation.y = 0.18;
    sign1.castShadow = true;
    g.add(sign1);

    const signTex2 = trackTex(createSignLabelTexture('Meadows ->'));
    const signMat2 = trackMat(
      new THREE.MeshStandardMaterial({ map: signTex2, roughness: 0.78 }),
    );
    const sign2 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.32, 0.38, 0.1)),
      signMat2,
    );
    sign2.position.set(-0.32, 1.44, 0);
    sign2.rotation.y = -0.35;
    sign2.castShadow = true;
    g.add(sign2);

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y, b.z);
    g.rotation.y = b.rotation;
    group.add(g);
  };

  // Delivery Market & Dispatch Pavilion live state & 3D goods/parcel exchange pool
  let orderBoardReady = false;
  let orderBoardReadyRibbon: THREE.Group | null = null;
  let orderBoardRingMat: THREE.MeshBasicMaterial | null = null;
  let orderBoardLanternPivot: THREE.Group | null = null;
  let orderWeathervanePivot: THREE.Group | null = null;
  let orderScaleBeam: THREE.Group | null = null;
  let orderScaleTipTimer = 0;
  let orderClerkGroup: THREE.Group | null = null;
  let orderClerkLeftArm: THREE.Mesh | null = null;
  let orderClerkRightArm: THREE.Mesh | null = null;
  let orderClerkCheerTimer = 0;
  let orderBasketGroup: THREE.Group | null = null;
  let orderBasketBounce = 0;
  let orderCartGroup: THREE.Group | null = null;
  let orderCartBounce = 0;
  const orderBasketWorldPos = new THREE.Vector3(ORDER_BOARD_POS.x, 0.55, ORDER_BOARD_POS.z);
  const orderCounterWorldPos = new THREE.Vector3(ORDER_BOARD_POS.x, 1.2, ORDER_BOARD_POS.z);
  const orderCartParcels: THREE.Group[] = [];
  const orderCartSlotWorldPositions: THREE.Vector3[] = [];
  let orderCartFillCount = 2; // Start with 2 neatly packed village parcels already in the handcart

  interface OrderParcelFlight {
    group: THREE.Group;
    active: boolean;
    delay: number;
    t: number;
    duration: number;
    startX: number;
    startY: number;
    startZ: number;
    endX: number;
    endY: number;
    endZ: number;
    targetSlot: number;
  }
  let orderParcelFlight: OrderParcelFlight | null = null;

  // Brigade Rally Pavilion & Dual-Location Arcade Booth live animation handles
  const brigadeFlags: Array<{ mesh: THREE.Mesh; phase: number; baseY: number }> = [];
  const brigadeEmblemPivots: THREE.Group[] = [];
  const brigadeTrainingBunnies: Array<{ group: THREE.Group; phase: number; baseY: number }> = [];
  const brigadeRingMats: THREE.MeshBasicMaterial[] = [];
  const hopRunEmblemPivots: THREE.Group[] = [];
  const hopRunRingMats: THREE.MeshBasicMaterial[] = [];
  const hopRunFlags: Array<{ mesh: THREE.Mesh; phase: number; baseY: number }> = [];
  const hareVesterEmblemPivots: THREE.Group[] = [];
  const hareVesterRingMats: THREE.MeshBasicMaterial[] = [];
  const hareVesterFlags: Array<{ mesh: THREE.Mesh; phase: number; baseY: number }> = [];
  const rootLootRingMats: THREE.MeshBasicMaterial[] = [];
  const rootLootFireflies: Array<{ mesh: THREE.Mesh; phase: number; radius: number; baseY: number }> = [];
  const rootLootFlags: Array<{ mesh: THREE.Mesh; phase: number; baseY: number }> = [];

  interface DeliveryArcProp {
    group: THREE.Group;
    carrotMesh: THREE.Group;
    goldenMesh: THREE.Group;
    berryMesh: THREE.Group;
    mushroomMesh: THREE.Group;
    cloverMesh: THREE.Group;
    active: boolean;
    delay: number;
    t: number;
    duration: number;
    settleTimer: number;
    startX: number;
    startY: number;
    startZ: number;
    endX: number;
    endY: number;
    endZ: number;
    arcHeight: number;
    spinSpeed: number;
  }

  interface RewardOrbArc {
    mesh: THREE.Mesh;
    active: boolean;
    delay: number;
    t: number;
    duration: number;
    startX: number;
    startY: number;
    startZ: number;
    endX: number;
    endY: number;
    endZ: number;
    arcHeight: number;
  }

  const deliveryProps: DeliveryArcProp[] = [];
  const rewardOrbs: RewardOrbArc[] = [];

  const createOrderSlipTexture = (
    title: string,
    accentHex: string,
    iconType: 'carrot' | 'berry' | 'clover',
  ): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 300;
    const ctx = c.getContext('2d')!;

    // Warm parchment paper
    ctx.fillStyle = '#fff8e2';
    ctx.fillRect(0, 0, 256, 300);
    ctx.strokeStyle = '#d9be8c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 292);

    // Top colored header band
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 16, 228, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 128, 35);

    // Cute hand-drawn harvest illustration
    ctx.save();
    ctx.translate(128, 126);
    if (iconType === 'carrot') {
      ctx.fillStyle = '#ff7e26';
      ctx.beginPath();
      ctx.moveTo(0, 44);
      ctx.lineTo(-24, -22);
      ctx.lineTo(24, -22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#9c4008';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#33b558';
      ctx.beginPath();
      ctx.ellipse(-10, -34, 8, 16, -0.35, 0, Math.PI * 2);
      ctx.ellipse(0, -38, 8, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(10, -34, 8, 16, 0.35, 0, Math.PI * 2);
      ctx.fill();
    } else if (iconType === 'berry') {
      ctx.fillStyle = '#d9386a';
      [
        [-16, 6],
        [16, 6],
        [0, 22],
        [-10, -12],
        [10, -12],
      ].forEach(([bx, by]) => {
        ctx.beginPath();
        ctx.arc(bx, by, 15, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = '#40b359';
      ctx.beginPath();
      ctx.ellipse(-14, -30, 14, 7, -0.4, 0, Math.PI * 2);
      ctx.ellipse(14, -30, 14, 7, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#2db85c';
      [
        [-18, -16],
        [18, -16],
        [-18, 16],
        [18, 16],
      ].forEach(([lx, ly]) => {
        ctx.beginPath();
        ctx.arc(lx, ly, 18, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = '#1b7a3a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(4, 34, 14, 44);
      ctx.stroke();
    }
    ctx.restore();

    // Cozy handwritten order lines
    ctx.fillStyle = '#755a3b';
    ctx.fillRect(36, 198, 184, 9);
    ctx.fillStyle = '#a38968';
    ctx.fillRect(36, 220, 148, 8);
    ctx.fillRect(36, 240, 168, 8);

    // Small star reward corner
    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.arc(212, 260, 16, 0, Math.PI * 2);
    ctx.fill();

    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const createCorkTexture = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#ba8550';
    ctx.fillRect(0, 0, 256, 160);
    for (let i = 0; i < 650; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 160;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(92,58,28,0.22)' : 'rgba(235,196,144,0.24)';
      ctx.fillRect(x, y, 3 + (i % 4), 2 + (i % 3));
    }
    const tex = trackTex(new THREE.CanvasTexture(c));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  const buildOrderBoard = (b: BuildingPlacement) => {
    const g = new THREE.Group();

    const amberAwningMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe88623, roughness: 0.65 }),
    );
    const creamAwningMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfff5de, roughness: 0.72 }),
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf0be43,
        emissive: 0x8a5a08,
        emissiveIntensity: 0.28,
        metalness: 0.72,
        roughness: 0.25,
      }),
    );
    const clerkFurMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf4dec1, roughness: 0.85 }),
    );
    const clerkInnerEarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf6b5c0, roughness: 0.75 }),
    );
    const clerkApronMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2a9455, roughness: 0.7 }),
    );
    const clerkEyeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x261812, roughness: 0.25 }),
    );
    const kraftBoxMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd4a162, roughness: 0.85 }),
    );
    const ribbonRedMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe2475e, roughness: 0.45 }),
    );
    const ribbonGoldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.35 }),
    );
    const ribbonMintMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x35b878, roughness: 0.45 }),
    );

    // Wide flagstone market terrace pad
    const pad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.85, 3.05, 0.16, 24)),
      materials.stone,
    );
    pad.position.y = 0.07;
    pad.receiveShadow = true;
    g.add(pad);

    // 4 sturdy timber pavilion corner posts on stone footings
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 10));
    const footGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.23, 0.28, 10));
    [
      [-1.85, -1.18],
      [1.85, -1.18],
      [-1.85, 1.02],
      [1.85, 1.02],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(postGeo, materials.woodTimber);
      p.position.set(px, 1.65, pz);
      p.castShadow = true;
      const foot = new THREE.Mesh(footGeo, materials.stone);
      foot.position.set(px, 0.26, pz);
      g.add(p, foot);
    });

    // Warm Amber & Cream Striped Pitched Market Canopy (unmistakable warm gold silhouette!)
    const stripeCount = 7;
    const stripeW = 4.34 / stripeCount;
    const stripeSlopeGeo = trackGeo(new THREE.BoxGeometry(stripeW + 0.01, 0.14, 1.72));
    for (let i = 0; i < stripeCount; i++) {
      const sx = -2.17 + (i + 0.5) * stripeW;
      const mat = i % 2 === 0 ? amberAwningMat : creamAwningMat;
      const frontSlope = new THREE.Mesh(stripeSlopeGeo, mat);
      frontSlope.position.set(sx, 3.58, 0.62);
      frontSlope.rotation.x = 0.46;
      frontSlope.castShadow = true;
      const backSlope = new THREE.Mesh(stripeSlopeGeo, mat);
      backSlope.position.set(sx, 3.58, -0.78);
      backSlope.rotation.x = -0.46;
      backSlope.castShadow = true;
      g.add(frontSlope, backSlope);

      // Scalloped front awning valance tabs
      const scallop = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(stripeW * 0.46, stripeW * 0.46, 0.08, 10)),
        mat,
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(sx, 3.12, 1.38);
      g.add(scallop);
    }
    const ridgeBeam = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.1, 0.1, 4.46, 10)),
      materials.woodTimber,
    );
    ridgeBeam.rotation.z = Math.PI / 2;
    ridgeBeam.position.set(0, 4.02, -0.08);
    g.add(ridgeBeam);

    // --- 5.4m TALL GOLDEN CARROT WEATHERVANE FINIAL (visible from far across the valley!) ---
    const vaneTower = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 1.35, 10)),
      brassMat,
    );
    vaneTower.position.set(0, 4.7, -0.08);
    const vaneCross1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.05, 0.05)), brassMat);
    vaneCross1.position.set(0, 4.65, -0.08);
    const vaneCross2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.95)), brassMat);
    vaneCross2.position.set(0, 4.65, -0.08);
    g.add(vaneTower, vaneCross1, vaneCross2);

    const weathervanePivot = new THREE.Group();
    weathervanePivot.position.set(0, 5.32, -0.08);
    const vaneRod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 0.06, 0.06)), brassMat);
    const vaneCarrotBody = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.24, 0.92, 12)),
      brassMat,
    );
    vaneCarrotBody.rotation.z = -Math.PI / 2;
    vaneCarrotBody.position.set(0.35, 0, 0);
    const vaneLeafMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3bd46b,
        emissive: 0x157a34,
        emissiveIntensity: 0.3,
        roughness: 0.4,
      }),
    );
    [-0.14, 0, 0.14].forEach((ly, idx) => {
      const lf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.36, 7)), vaneLeafMat);
      lf.rotation.z = Math.PI / 2 + (idx - 1) * 0.32;
      lf.position.set(-0.28, ly * 0.9, 0);
      weathervanePivot.add(lf);
    });
    const vaneTail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.04)), brassMat);
    vaneTail.position.set(-0.72, 0, 0);
    weathervanePivot.add(vaneRod, vaneCarrotBody, vaneTail);
    g.add(weathervanePivot);
    orderWeathervanePivot = weathervanePivot;

    // Large readable fascia signboard mounted proud of awning scallops: "VILLAGE ORDERS · Delivery Market"
    const headerTex = trackTex(createSignLabelTexture('VILLAGE ORDERS', 'Delivery Market'));
    const headerFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.78, 0.84, 0.14)),
      materials.woodTimber,
    );
    headerFrame.position.set(0, 3.2, 1.52);
    headerFrame.castShadow = true;
    const headerSign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 0.68, 0.05)),
      trackMat(new THREE.MeshStandardMaterial({ map: headerTex, roughness: 0.46 })),
    );
    headerSign.position.set(0, 3.2, 1.6);
    g.add(headerFrame, headerSign);

    // Hanging warm brass lantern on front-right eave
    const hookBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.52, 0.06, 0.06)),
      materials.woodTimber,
    );
    hookBar.position.set(2.05, 2.82, 1.02);
    g.add(hookBar);

    const lanternPivot = new THREE.Group();
    lanternPivot.position.set(2.26, 2.8, 1.02);
    const lanternCap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.17, 0.15, 8)),
      materials.woodTimber,
    );
    lanternCap.position.y = -0.14;
    const lanternGlass = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.13, 0.1, 0.28, 10)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffe49c,
          emissive: 0xffb338,
          emissiveIntensity: 0.95,
          roughness: 0.25,
        }),
      ),
    );
    lanternGlass.position.y = -0.32;
    lanternPivot.add(lanternCap, lanternGlass);
    g.add(lanternPivot);
    orderBoardLanternPivot = lanternPivot;

    // --- BACK-WALL ORDER CORKBOARD WITH 3 ILLUSTRATED SLIPS ---
    const frameBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.85, 1.48, 0.14)),
      materials.woodTimber,
    );
    frameBack.position.set(0, 1.82, -1.16);
    frameBack.castShadow = true;
    const corkMat = trackMat(
      new THREE.MeshStandardMaterial({ map: createCorkTexture(), roughness: 0.92 }),
    );
    const corkFront = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.6, 1.26, 0.05)),
      corkMat,
    );
    corkFront.position.set(0, 1.82, -1.09);
    g.add(frameBack, corkFront);

    const slipSpecs: Array<{
      x: number;
      y: number;
      rot: number;
      title: string;
      accent: string;
      pinColor: number;
      icon: 'carrot' | 'berry' | 'clover';
    }> = [
      { x: -0.82, y: 1.84, rot: 0.05, title: 'BAKERY', accent: '#e07a22', pinColor: 0xe6455d, icon: 'carrot' },
      { x: 0.0, y: 1.8, rot: -0.03, title: 'GARDEN', accent: '#d64579', pinColor: 0x2fb85d, icon: 'berry' },
      { x: 0.82, y: 1.85, rot: -0.06, title: 'VILLAGE', accent: '#2da05e', pinColor: 0xf5b324, icon: 'clover' },
    ];
    const slipGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.74, 0.025));
    const pinGeo = trackGeo(new THREE.SphereGeometry(0.045, 10, 8));
    slipSpecs.forEach((s) => {
      const slipTex = createOrderSlipTexture(s.title, s.accent, s.icon);
      const slip = new THREE.Mesh(
        slipGeo,
        trackMat(new THREE.MeshStandardMaterial({ map: slipTex, roughness: 0.85 })),
      );
      slip.position.set(s.x, s.y, -1.05);
      slip.rotation.z = s.rot;
      const pin = new THREE.Mesh(
        pinGeo,
        trackMat(new THREE.MeshStandardMaterial({ color: s.pinColor, roughness: 0.35 })),
      );
      pin.position.set(s.x, s.y + 0.3, -1.02);
      g.add(slip, pin);
    });

    // --- FRONT TIMBER SERVICE COUNTER + BRASS BALANCE SCALE + LEDGER ---
    const counterBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.25, 0.92, 0.72)),
      materials.woodPlank,
    );
    counterBase.position.set(0, 0.6, 0.72);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;
    const counterTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.48, 0.12, 0.92)),
      materials.woodTimber,
    );
    counterTop.position.set(0, 1.09, 0.72);
    counterTop.castShadow = true;
    g.add(counterBase, counterTop);

    // Animated Brass Balance Scale on counter left-center
    const scaleStand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.04, 0.14, 0.42, 10)),
      brassMat,
    );
    scaleStand.position.set(-0.78, 1.35, 0.72);
    g.add(scaleStand);
    const scaleBeam = new THREE.Group();
    scaleBeam.position.set(-0.78, 1.54, 0.72);
    const beamBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.04, 0.04)), brassMat);
    const panGeo = trackGeo(new THREE.CylinderGeometry(0.15, 0.11, 0.04, 12));
    const cordGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 6));
    [-0.31, 0.31].forEach((px) => {
      const cord = new THREE.Mesh(cordGeo, brassMat);
      cord.position.set(px, -0.11, 0);
      const pan = new THREE.Mesh(panGeo, brassMat);
      pan.position.set(px, -0.22, 0);
      scaleBeam.add(cord, pan);
    });
    scaleBeam.add(beamBar);
    g.add(scaleBeam);
    orderScaleBeam = scaleBeam;

    // Open Order Ledger Book + Wax Seal Stamp on counter center-right
    const ledger = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.05, 0.34)),
      creamAwningMat,
    );
    ledger.position.set(0.45, 1.18, 0.76);
    ledger.rotation.y = -0.18;
    const stampHandle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.045, 0.14, 8)),
      ribbonRedMat,
    );
    stampHandle.position.set(0.84, 1.22, 0.8);
    g.add(ledger, stampHandle);

    // --- LIVE ANIMATED STATION CLERK BUNNY BEHIND THE COUNTER! ---
    const clerk = new THREE.Group();
    clerk.position.set(0.05, 0.16, -0.06);
    const clerkBody = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.36, 14, 12)),
      clerkFurMat,
    );
    clerkBody.scale.set(0.95, 1.18, 0.88);
    clerkBody.position.y = 0.62;
    clerkBody.castShadow = true;
    const clerkApron = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.31, 0.38, 0.56, 14, 1, false, -Math.PI * 0.45, Math.PI * 0.9)),
      clerkApronMat,
    );
    clerkApron.position.set(0, 0.62, 0.04);
    const clerkHead = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.3, 14, 12)),
      clerkFurMat,
    );
    clerkHead.scale.set(1.04, 0.96, 1.0);
    clerkHead.position.y = 1.22;
    clerkHead.castShadow = true;

    // Cute plush curved bunny ears for the Station Clerk!
    ([-1, 1] as const).forEach((side) => {
      const { outerGeo, innerGeo } = createCurvedBunnyEarGeometries({
        side,
        length: 0.46,
        maxWidth: 0.145,
        maxDepth: 0.095,
        curveStrength: 1.0,
      });
      trackGeo(outerGeo);
      trackGeo(innerGeo);
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.13, 1.44, 0);
      earPivot.rotation.z = -side * 0.1;
      earPivot.add(
        new THREE.Mesh(outerGeo, clerkFurMat),
        new THREE.Mesh(innerGeo, clerkInnerEarMat),
      );
      clerk.add(earPivot);
    });

    // Clerk eyes, nose, cheeks, & green grocer visor cap
    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.042, 8, 8));
    [-0.11, 0.11].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, clerkEyeMat);
      eye.position.set(ex, 1.25, 0.26);
      clerk.add(eye);
    });
    const nose = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.036, 8, 8)),
      clerkInnerEarMat,
    );
    nose.position.set(0, 1.18, 0.295);
    const capCrown = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      clerkApronMat,
    );
    capCrown.position.set(0, 1.38, 0.02);
    const capBrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.36, 0.035, 0.22)),
      clerkApronMat,
    );
    capBrim.position.set(0, 1.41, 0.23);
    capBrim.rotation.x = 0.15;

    // Animated arms that wave & cheer when orders are delivered!
    const armGeo = trackGeo(new THREE.CapsuleGeometry(0.075, 0.24, 6, 8));
    const leftArm = new THREE.Mesh(armGeo, clerkFurMat);
    leftArm.position.set(-0.34, 0.92, 0.18);
    leftArm.rotation.set(-0.55, 0, 0.45);
    const rightArm = new THREE.Mesh(armGeo, clerkFurMat);
    rightArm.position.set(0.34, 0.92, 0.18);
    rightArm.rotation.set(-0.55, 0, -0.45);
    clerk.add(clerkBody, clerkApron, clerkHead, nose, capCrown, capBrim, leftArm, rightArm);
    g.add(clerk);
    orderClerkGroup = clerk;
    orderClerkLeftArm = leftArm;
    orderClerkRightArm = rightArm;

    // --- WOVEN WICKER DELIVERY BASKET AT FRONT-RIGHT OF COUNTER ---
    const basketGroup = new THREE.Group();
    basketGroup.position.set(1.22, 0.14, 1.36);
    const wickerMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc98c44, roughness: 0.88 }),
    );
    const wickerDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x996228, roughness: 0.9 }),
    );
    const clothMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe85a68, roughness: 0.8 }),
    );
    const basketBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.5, 0.37, 0.48, 16)),
      wickerMat,
    );
    basketBody.position.y = 0.24;
    basketBody.castShadow = true;
    const basketRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.5, 0.06, 10, 20)),
      wickerDarkMat,
    );
    basketRim.rotation.x = Math.PI / 2;
    basketRim.position.y = 0.48;
    const basketCloth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.47, 0.46, 0.08, 16)),
      clothMat,
    );
    basketCloth.position.y = 0.44;
    const basketInterior = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.45, 16)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x7a4a1c, roughness: 0.95 })),
    );
    basketInterior.rotation.x = -Math.PI / 2;
    basketInterior.position.y = 0.485;

    [-0.48, 0.48].forEach((hx) => {
      const handle = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.12, 0.032, 8, 12, Math.PI)),
        wickerDarkMat,
      );
      handle.position.set(hx, 0.48, 0);
      handle.rotation.y = Math.PI / 2;
      basketGroup.add(handle);
    });
    basketGroup.add(basketBody, basketRim, basketCloth, basketInterior);
    g.add(basketGroup);
    orderBasketGroup = basketGroup;

    // Stacked decorative harvest crates on front-left side
    const crate1 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.74, 0.5, 0.56)),
      materials.woodPlank,
    );
    crate1.position.set(-1.38, 0.39, 1.32);
    crate1.rotation.y = 0.26;
    crate1.castShadow = true;
    const crate2 = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.56, 0.38, 0.46)),
      materials.woodPlank,
    );
    crate2.position.set(-1.34, 0.83, 1.3);
    crate2.rotation.y = -0.14;
    crate2.castShadow = true;
    g.add(crate1, crate2);

    // --- PARKED WOODEN DELIVERY HANDCART (visibly fills with ribbon-wrapped parcels!) ---
    const cartGroup = new THREE.Group();
    cartGroup.position.set(2.58, 0.12, 0.15);
    cartGroup.rotation.y = 0.34;

    const cartBed = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.48, 0.14, 1.05)),
      materials.woodPlank,
    );
    cartBed.position.y = 0.48;
    cartBed.castShadow = true;
    const sideRailFront = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.48, 0.32, 0.07)),
      materials.woodTimber,
    );
    sideRailFront.position.set(0, 0.66, 0.5);
    const sideRailBack = sideRailFront.clone();
    sideRailBack.position.z = -0.5;
    const endRailL = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.07, 0.32, 1.05)),
      materials.woodTimber,
    );
    endRailL.position.set(-0.72, 0.66, 0);
    const endRailR = endRailL.clone();
    endRailR.position.x = 0.72;
    cartGroup.add(cartBed, sideRailFront, sideRailBack, endRailL, endRailR);

    // Two spoked wooden wheels + push handles
    const wheelRimGeo = trackGeo(new THREE.TorusGeometry(0.36, 0.055, 8, 16));
    const wheelHubGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 10));
    const spokeGeo = trackGeo(new THREE.BoxGeometry(0.66, 0.04, 0.04));
    [-0.58, 0.58].forEach((wz) => {
      const wg = new THREE.Group();
      wg.position.set(0, 0.36, wz);
      const rim = new THREE.Mesh(wheelRimGeo, materials.woodTimber);
      const hub = new THREE.Mesh(wheelHubGeo, brassMat);
      hub.rotation.x = Math.PI / 2;
      const sp1 = new THREE.Mesh(spokeGeo, materials.woodTimber);
      const sp2 = new THREE.Mesh(spokeGeo, materials.woodTimber);
      sp2.rotation.z = Math.PI / 2;
      wg.add(rim, hub, sp1, sp2);
      cartGroup.add(wg);
    });
    [-0.36, 0.36].forEach((hz) => {
      const handle = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.76, 8)),
        materials.woodTimber,
      );
      handle.rotation.z = Math.PI / 2 - 0.18;
      handle.position.set(1.06, 0.62, hz);
      cartGroup.add(handle);
    });

    // Helper to build a cozy ribbon-wrapped delivery parcel box
    const makeParcelBox = (ribbonMat: THREE.Material) => {
      const pg = new THREE.Group();
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.32, 0.36)), kraftBoxMat);
      box.castShadow = true;
      const rib1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.335, 0.075)), ribbonMat);
      const rib2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.335, 0.38)), ribbonMat);
      const bow = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 8, 8)), ribbonMat);
      bow.position.y = 0.19;
      pg.add(box, rib1, rib2, bow);
      return pg;
    };

    // 6 neatly arranged stackable parcel slots inside the handcart
    const parcelRibbonMats = [
      ribbonRedMat,
      ribbonGoldMat,
      ribbonMintMat,
      ribbonGoldMat,
      ribbonRedMat,
      ribbonMintMat,
    ];
    const parcelLocalSlots: Array<[number, number, number, number]> = [
      [-0.44, 0.71, -0.22, 0.08],
      [0.02, 0.71, -0.22, -0.05],
      [0.44, 0.71, -0.2, 0.1],
      [-0.42, 0.71, 0.22, -0.07],
      [0.04, 0.71, 0.22, 0.06],
      [-0.18, 1.03, 0.0, 0.12],
    ];
    orderCartParcels.length = 0;
    parcelLocalSlots.forEach(([px, py, pz, ry], idx) => {
      const parcel = makeParcelBox(parcelRibbonMats[idx % parcelRibbonMats.length]);
      parcel.position.set(px, py, pz);
      parcel.rotation.y = ry;
      parcel.visible = idx < orderCartFillCount;
      cartGroup.add(parcel);
      orderCartParcels.push(parcel);
    });
    g.add(cartGroup);
    orderCartGroup = cartGroup;

    // Golden Ready-to-Deliver Star Badge above front gable (glows when player can deliver!)
    const readyRibbon = new THREE.Group();
    readyRibbon.position.set(0, 4.48, 0.95);
    const starBadge = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffd94a,
          emissive: 0xffaa18,
          emissiveIntensity: 0.9,
          roughness: 0.2,
          metalness: 0.35,
        }),
      ),
    );
    const starHalo = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.44, 0.04, 8, 20)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffe478,
          transparent: true,
          opacity: 0.8,
        }),
      ),
    );
    readyRibbon.add(starBadge, starHalo);
    readyRibbon.visible = false;
    g.add(readyRibbon);
    orderBoardReadyRibbon = readyRibbon;

    // Ground interact beacon ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffb324,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      }),
    );
    orderBoardRingMat = ringMat;
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.96, 3.28, 32)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.07;
    g.add(ring);

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y, b.z);
    g.rotation.y = b.rotation;
    group.add(g);

    // Compute world-space anchors for basket, counter exchange, and each handcart parcel slot
    g.updateMatrixWorld(true);
    orderBasketWorldPos.set(1.22, 0.62, 1.36).applyMatrix4(g.matrixWorld);
    orderCounterWorldPos.set(0.0, 1.38, 0.72).applyMatrix4(g.matrixWorld);
    orderCartSlotWorldPositions.length = 0;
    parcelLocalSlots.forEach(([px, py, pz]) => {
      const wp = new THREE.Vector3(px, py, pz).applyMatrix4(cartGroup.matrixWorld);
      orderCartSlotWorldPositions.push(wp);
    });

    // Flying ribbon-wrapped parcel box (arcs from counter into the wooden handcart!)
    const flyingParcelGroup = makeParcelBox(ribbonRedMat);
    flyingParcelGroup.visible = false;
    group.add(flyingParcelGroup);
    orderParcelFlight = {
      group: flyingParcelGroup,
      active: false,
      delay: 0,
      t: 0,
      duration: 0.72,
      startX: orderCounterWorldPos.x,
      startY: orderCounterWorldPos.y,
      startZ: orderCounterWorldPos.z,
      endX: orderCounterWorldPos.x,
      endY: orderCounterWorldPos.y,
      endZ: orderCounterWorldPos.z,
      targetSlot: 0,
    };

    // Pre-build zero-GC 3D goods exchange props pool (up to 10 flying goods + 8 golden reward orbs)
    const propCarrotBodyGeo = trackGeo(new THREE.ConeGeometry(0.11, 0.36, 10));
    const propCarrotLeafGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.16, 7));
    const propBerryGeo = trackGeo(new THREE.SphereGeometry(0.09, 10, 8));
    const propMushCapGeo = trackGeo(
      new THREE.SphereGeometry(0.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    );
    const propMushStemGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.07, 0.16, 8));
    const propCloverLeafGeo = trackGeo(new THREE.CircleGeometry(0.09, 10));
    const rewardOrbGeo = trackGeo(new THREE.OctahedronGeometry(0.12, 0));

    const propCarrotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff7b1c, roughness: 0.45 }));
    const propGoldenMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd23f,
        emissive: 0xd98a16,
        emissiveIntensity: 0.45,
        metalness: 0.45,
        roughness: 0.25,
      }),
    );
    const propGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x32b858, roughness: 0.55 }));
    const propBerryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9386a, roughness: 0.4 }));
    const propMushCapMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd94436, roughness: 0.5 }));
    const propMushStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7ecd8, roughness: 0.7 }));
    const propCloverMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3ce072,
        emissive: 0x1a9942,
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide,
      }),
    );
    const rewardOrbMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe46b,
      }),
    );

    const makeCarrotMesh = (mat: THREE.Material) => {
      const cg = new THREE.Group();
      const body = new THREE.Mesh(propCarrotBodyGeo, mat);
      body.rotation.x = Math.PI;
      const leaf = new THREE.Mesh(propCarrotLeafGeo, propGreenMat);
      leaf.position.y = 0.22;
      cg.add(body, leaf);
      return cg;
    };

    const makeBerryMesh = () => {
      const bg = new THREE.Group();
      [
        [-0.07, 0, 0.04],
        [0.07, 0, 0.04],
        [0, 0.06, -0.05],
      ].forEach(([bx, by, bz]) => {
        const s = new THREE.Mesh(propBerryGeo, propBerryMat);
        s.position.set(bx, by, bz);
        bg.add(s);
      });
      return bg;
    };

    const makeMushroomMesh = () => {
      const mg = new THREE.Group();
      const stem = new THREE.Mesh(propMushStemGeo, propMushStemMat);
      stem.position.y = -0.04;
      const cap = new THREE.Mesh(propMushCapGeo, propMushCapMat);
      cap.position.y = 0.02;
      mg.add(stem, cap);
      return mg;
    };

    const makeCloverMesh = () => {
      const clg = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2;
        const leaf = new THREE.Mesh(propCloverLeafGeo, propCloverMat);
        leaf.rotation.x = -Math.PI / 2;
        leaf.position.set(Math.cos(ang) * 0.075, 0, Math.sin(ang) * 0.075);
        clg.add(leaf);
      }
      return clg;
    };

    for (let i = 0; i < 10; i++) {
      const propGroup = new THREE.Group();
      const carrotMesh = makeCarrotMesh(propCarrotMat);
      const goldenMesh = makeCarrotMesh(propGoldenMat);
      const berryMesh = makeBerryMesh();
      const mushroomMesh = makeMushroomMesh();
      const cloverMesh = makeCloverMesh();
      propGroup.add(carrotMesh, goldenMesh, berryMesh, mushroomMesh, cloverMesh);
      propGroup.visible = false;
      group.add(propGroup);
      deliveryProps.push({
        group: propGroup,
        carrotMesh,
        goldenMesh,
        berryMesh,
        mushroomMesh,
        cloverMesh,
        active: false,
        delay: 0,
        t: 0,
        duration: 0.6,
        settleTimer: 0,
        startX: 0,
        startY: 0,
        startZ: 0,
        endX: 0,
        endY: 0,
        endZ: 0,
        arcHeight: 1.8,
        spinSpeed: 5,
      });
    }

    for (let i = 0; i < 8; i++) {
      const orb = new THREE.Mesh(rewardOrbGeo, rewardOrbMat);
      orb.visible = false;
      group.add(orb);
      rewardOrbs.push({
        mesh: orb,
        active: false,
        delay: 0,
        t: 0,
        duration: 0.55,
        startX: 0,
        startY: 0,
        startZ: 0,
        endX: 0,
        endY: 0,
        endZ: 0,
        arcHeight: 1.6,
      });
    }
  };

  const setOrderBoardReady = (ready: boolean) => {
    orderBoardReady = ready;
    if (orderBoardReadyRibbon) {
      orderBoardReadyRibbon.visible = ready;
    }
  };

  const playOrderDeliveryExchange = (fromPos: THREE.Vector3, items: CollectibleType[]) => {
    const count = Math.min(deliveryProps.length, Math.max(1, items.length));
    orderClerkCheerTimer = 2.6;
    orderScaleTipTimer = 1.9;

    for (let i = 0; i < deliveryProps.length; i++) {
      const p = deliveryProps[i];
      if (i >= count) {
        p.active = false;
        p.group.visible = false;
        continue;
      }
      const kind = items[i] ?? 'carrot';
      p.carrotMesh.visible = kind === 'carrot';
      p.goldenMesh.visible = kind === 'golden_carrot';
      p.berryMesh.visible = kind === 'berry';
      p.mushroomMesh.visible = kind === 'mushroom';
      p.cloverMesh.visible = kind === 'clover';

      const spreadAngle = (i / count) * Math.PI * 2;
      const spreadR = 0.09 + (i % 3) * 0.085;
      // Half the harvest arcs right onto the counter scale & half into the wicker drop-off basket!
      const toCounter = i % 2 === 0;
      const targetBase = toCounter ? orderCounterWorldPos : orderBasketWorldPos;
      p.active = true;
      p.delay = i * 0.08;
      p.t = 0;
      p.duration = 0.58;
      p.settleTimer = toCounter ? 1.15 : 18.0; // Counter items get boxed into a parcel; basket items stay piled!
      p.startX = fromPos.x;
      p.startY = fromPos.y + 0.85;
      p.startZ = fromPos.z;
      p.endX = targetBase.x + Math.cos(spreadAngle) * spreadR;
      p.endY = targetBase.y + 0.04 + Math.floor(i / 4) * 0.08;
      p.endZ = targetBase.z + Math.sin(spreadAngle) * spreadR;
      p.arcHeight = 1.7 + (i % 3) * 0.25;
      p.spinSpeed = 5.5 + (i % 4) * 1.4;
      p.group.position.set(p.startX, p.startY, p.startZ);
      p.group.scale.setScalar(1.15);
      p.group.visible = false;
    }

    // Pack a fresh ribbon-wrapped parcel on the counter and toss it cleanly into the Delivery Handcart!
    if (orderParcelFlight && orderCartSlotWorldPositions.length > 0) {
      const nextSlot = orderCartFillCount % orderCartSlotWorldPositions.length;
      orderCartFillCount = Math.min(orderCartSlotWorldPositions.length, orderCartFillCount + 1);
      const slotPos = orderCartSlotWorldPositions[nextSlot];
      orderParcelFlight.active = true;
      orderParcelFlight.delay = 0.52 + Math.min(4, count) * 0.06;
      orderParcelFlight.t = 0;
      orderParcelFlight.duration = 0.72;
      orderParcelFlight.startX = orderCounterWorldPos.x;
      orderParcelFlight.startY = orderCounterWorldPos.y + 0.14;
      orderParcelFlight.startZ = orderCounterWorldPos.z;
      orderParcelFlight.endX = slotPos.x;
      orderParcelFlight.endY = slotPos.y;
      orderParcelFlight.endZ = slotPos.z;
      orderParcelFlight.targetSlot = nextSlot;
      orderParcelFlight.group.position.set(
        orderParcelFlight.startX,
        orderParcelFlight.startY,
        orderParcelFlight.startZ,
      );
      orderParcelFlight.group.visible = false;
    }

    // Golden reward orbs arc back from the Clerk's counter straight to the player!
    const baseReturnDelay = 0.48 + count * 0.06;
    for (let i = 0; i < rewardOrbs.length; i++) {
      const orb = rewardOrbs[i];
      orb.active = true;
      orb.delay = baseReturnDelay + i * 0.055;
      orb.t = 0;
      orb.duration = 0.55;
      orb.startX = orderCounterWorldPos.x + Math.cos(i * 1.3) * 0.22;
      orb.startY = orderCounterWorldPos.y + 0.22;
      orb.startZ = orderCounterWorldPos.z + Math.sin(i * 1.3) * 0.22;
      orb.endX = fromPos.x;
      orb.endY = fromPos.y + 1.05;
      orb.endZ = fromPos.z;
      orb.arcHeight = 1.65 + (i % 3) * 0.35;
      orb.mesh.visible = false;
    }
  };

  const buildRegrowBell = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.75, 0.9, 0.45, 14)),
      materials.stone,
    );
    base.position.y = 0.22;
    base.castShadow = true;
    g.add(base);

    [-0.55, 0.55].forEach((px) => {
      const p = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 2.1, 10)),
        materials.woodTimber,
      );
      p.position.set(px, 1.25, 0);
      p.castShadow = true;
      g.add(p);
    });
    const topBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.45, 0.16, 0.18)),
      materials.woodTimber,
    );
    topBar.position.set(0, 2.32, 0);
    g.add(topBar);

    const bellPivot = new THREE.Group();
    bellPivot.position.set(0, 2.26, 0);
    const bellBody = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.32, 0.48, 16)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x73f297,
          emissive: 0x229c46,
          emissiveIntensity: 0.45,
          metalness: 0.55,
          roughness: 0.25,
        }),
      ),
    );
    bellBody.position.y = -0.32;
    bellPivot.add(bellBody);
    g.add(bellPivot);
    regrowBellMesh = bellPivot;

    const ring = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.1, 1.38, 24)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x67e883,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        }),
      ),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    g.add(ring);

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y, b.z);
    g.rotation.y = b.rotation;
    group.add(g);
  };

  let windmillBurstTimer = 0;
  const buildWindmill = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const mossBaseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5e8a4a, roughness: 0.94 }));
    const millFoundation = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.65, 3.85, 2.2, 18)),
      mossBaseMat,
    );
    millFoundation.position.y = -0.82;
    millFoundation.receiveShadow = true;
    const stoneTrim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.58, 2.82, 0.72, 18)),
      materials.stone,
    );
    stoneTrim.position.y = 0.36;
    stoneTrim.receiveShadow = true;
    stoneTrim.castShadow = true;
    const tower = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.7, 2.5, 9.5, 20)),
      materials.cottageWall,
    );
    tower.position.y = 4.75;
    tower.castShadow = true;
    // Wooden mill door & stacked flour sacks showing the Windmill Grain Activity!
    const millDoor = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.05, 1.85, 0.16)),
      materials.woodTimber,
    );
    millDoor.position.set(0, 1.25, 2.38);
    const sackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe8d9b8, roughness: 0.9 }));
    const sack1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 10, 8)), sackMat);
    sack1.scale.set(1, 1.25, 0.9);
    sack1.position.set(1.25, 0.65, 2.15);
    const sack2 = sack1.clone();
    sack2.scale.set(0.85, 1.05, 0.85);
    sack2.position.set(-1.18, 0.56, 2.15);
    g.add(millFoundation, stoneTrim, tower, millDoor, sack1, sack2);

    const cap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(2.18, 2.45, 20)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xb95346, roughness: 0.82 })),
    );
    cap.position.y = 10.7;
    cap.castShadow = true;
    g.add(cap);

    const bladesHub = new THREE.Group();
    bladesHub.position.set(0, 8.6, 1.9);
    const sailMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.78, side: THREE.DoubleSide }),
    );
    for (let i = 0; i < 4; i++) {
      const arm = new THREE.Group();
      arm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 4.6, 0.18)),
        materials.woodTimber,
      );
      spar.position.y = 2.3;
      const sail = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.0, 3.6)), sailMat);
      sail.position.set(0.55, 2.6, 0.05);
      arm.add(spar, sail);
      bladesHub.add(arm);
    }
    g.add(bladesHub);
    windmillBlades = bladesHub;

    const ribbons = new THREE.Group();
    const ribMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffc83d,
        emissive: 0xd98a16,
        emissiveIntensity: 0.45,
      }),
    );
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const flag = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.7, 0.08)), ribMat);
      flag.position.set(Math.cos(a) * 2.15, 7.6, Math.sin(a) * 2.15);
      flag.rotation.y = -a;
      ribbons.add(flag);
    }
    ribbons.visible = false;
    g.add(ribbons);
    windmillRibbonsGroup = ribbons;

    const y = getTerrainHeight(b.x, b.z);
    g.position.set(b.x, y - 0.3, b.z);
    g.rotation.y = b.rotation;
    g.scale.setScalar(b.scale ?? 1);
    group.add(g);
  };

  const buildBrigadePost = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const postMat = materials.woodTimber;
    const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.72 }));
    const mintMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2ec486,
        emissive: 0x0f7a4d,
        emissiveIntensity: 0.25,
        roughness: 0.4,
      }),
    );
    const roseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf45d82,
        emissive: 0xb8284e,
        emissiveIntensity: 0.25,
        roughness: 0.42,
      }),
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd54a,
        emissive: 0xa86b08,
        emissiveIntensity: 0.35,
        metalness: 0.68,
        roughness: 0.24,
      }),
    );
    const hayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6be5a, roughness: 0.9 }));
    const springMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7b8894, metalness: 0.65, roughness: 0.35 }),
    );
    const dummyWoodMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf0cfa0, roughness: 0.78 }),
    );
    const dummyInnerEarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf6a5b8, roughness: 0.72 }),
    );
    const carrotOrangeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xff7e1f, roughness: 0.45 }),
    );

    // Wide circular rally arena pad
    const pad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.9, 3.12, 0.14, 26)),
      materials.stone,
    );
    pad.position.y = 0.06;
    pad.receiveShadow = true;
    g.add(pad);

    // Striped Rose & Cream Rally Archway Columns (x = -1.8, +1.8)
    const bandGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 12));
    [-1.8, 1.8].forEach((px) => {
      const plinth = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.34, 0.32, 12)),
        materials.stone,
      );
      plinth.position.set(px, 0.24, 0.55);
      g.add(plinth);
      for (let k = 0; k < 7; k++) {
        const band = new THREE.Mesh(bandGeo, k % 2 === 0 ? roseMat : creamMat);
        band.position.set(px, 0.58 + k * 0.44, 0.55);
        band.castShadow = true;
        g.add(band);
      }
    });

    // Overhead Checkered Starting Gate Beam + Readable "BUNNY BRIGADE" Banner
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.24, 0.28)), postMat);
    beam.position.set(0, 3.58, 0.55);
    beam.castShadow = true;
    g.add(beam);

    // Rose & Mint checkered trim blocks across top of archway
    const checkGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.24, 0.3));
    for (let i = 0; i < 10; i++) {
      const ck = new THREE.Mesh(checkGeo, i % 2 === 0 ? roseMat : mintMat);
      ck.position.set(-1.71 + i * 0.38, 3.82, 0.55);
      g.add(ck);
    }

    const signTex = trackTex(createSignLabelTexture('BUNNY BRIGADE', 'Squad Rally Arena!'));
    const signFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.78, 0.9, 0.14)),
      roseMat,
    );
    signFrame.position.set(0, 3.08, 0.74);
    signFrame.castShadow = true;
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.58, 0.74, 0.05)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.44 })),
    );
    signBoard.position.set(0, 3.08, 0.82);
    g.add(signFrame, signBoard);

    // --- GIANT SPINNING CARROT-SQUAD EMBLEM MEDALLION OVERHEAD (y = 4.65m) ---
    const emblemPivot = new THREE.Group();
    emblemPivot.position.set(0, 4.65, 0.55);
    const medRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.62, 0.08, 10, 24)), goldMat);
    const medBack = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 18)),
      mintMat,
    );
    medBack.rotation.x = Math.PI / 2;
    const medCarrot = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.2, 0.66, 10)),
      carrotOrangeMat,
    );
    medCarrot.rotation.z = Math.PI;
    medCarrot.position.set(0, -0.05, 0.08);
    const medCarrotBack = medCarrot.clone();
    medCarrotBack.position.z = -0.08;
    const medLeaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.24, 7)), mintMat);
    medLeaf.position.set(0, 0.36, 0);
    emblemPivot.add(medRing, medBack, medCarrot, medCarrotBack, medLeaf);
    g.add(emblemPivot);
    brigadeEmblemPivots.push(emblemPivot);

    // --- TWIN 5.6m TALL FLUTTERING PENNANT FLAGPOLES (unmistakable skyline landmark!) ---
    const flagpoleGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.09, 5.55, 10));
    const finialGeo = trackGeo(new THREE.SphereGeometry(0.15, 10, 8));
    const pennantGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.52, 0.04));
    pennantGeo.translate(0.59, 0, 0); // Pivot cleanly from pole edge so it waves like a real flag!
    const subPennantGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.38, 0.04));
    subPennantGeo.translate(0.46, 0, 0);

    [-2.25, 2.25].forEach((fx, idx) => {
      const fp = new THREE.Mesh(flagpoleGeo, creamMat);
      fp.position.set(fx, 2.8, 0.55);
      fp.castShadow = true;
      const finial = new THREE.Mesh(finialGeo, goldMat);
      finial.position.set(fx, 5.62, 0.55);
      const topFlag = new THREE.Mesh(pennantGeo, idx === 0 ? roseMat : mintMat);
      topFlag.position.set(fx, 5.18, 0.55);
      const lowFlag = new THREE.Mesh(subPennantGeo, idx === 0 ? mintMat : roseMat);
      lowFlag.position.set(fx, 4.52, 0.55);
      g.add(fp, finial, topFlag, lowFlag);
      brigadeFlags.push(
        { mesh: topFlag, phase: idx * 1.9, baseY: 5.18 },
        { mesh: lowFlag, phase: idx * 1.9 + 0.85, baseY: 4.52 },
      );
    });

    // --- FENCED MINI AGILITY TRAINING PADDOCK BEHIND THE ARCHWAY ---
    const fencePostGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.88, 8));
    const fencePosts: Array<[number, number]> = [
      [-2.15, -0.35],
      [-2.15, -1.75],
      [-0.75, -2.05],
      [0.75, -2.05],
      [2.15, -1.75],
      [2.15, -0.35],
    ];
    fencePosts.forEach(([fx, fz]) => {
      const fp = new THREE.Mesh(fencePostGeo, creamMat);
      fp.position.set(fx, 0.5, fz);
      fp.castShadow = true;
      g.add(fp);
    });
    // Fence horizontal rails connecting posts
    for (let i = 0; i < fencePosts.length - 1; i++) {
      const [x1, z1] = fencePosts[i];
      const [x2, z2] = fencePosts[i + 1];
      const len = Math.hypot(x2 - x1, z2 - z1);
      const ang = Math.atan2(x2 - x1, z2 - z1);
      const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.1, len)), creamMat);
      rail.position.set((x1 + x2) * 0.5, 0.72, (z1 + z2) * 0.5);
      rail.rotation.y = ang;
      g.add(rail);
    }

    // Two mini red-and-white agility hop hurdles inside the paddock
    const hurdlePostGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 0.56, 8));
    const hurdleBarGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 8));
    [
      [-0.95, -0.88, 0.16],
      [0.95, -0.88, -0.16],
    ].forEach(([hx, hz, ry]) => {
      const hg = new THREE.Group();
      hg.position.set(hx, 0.12, hz);
      hg.rotation.y = ry;
      [-0.45, 0.45].forEach((ox) => {
        const hp = new THREE.Mesh(hurdlePostGeo, creamMat);
        hp.position.set(ox, 0.28, 0);
        hg.add(hp);
      });
      const bar = new THREE.Mesh(hurdleBarGeo, roseMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 0.44;
      hg.add(bar);
      g.add(hg);
    });

    // Golden Hay Bale with Carrot-Bullseye Target at rear center
    const hayBale = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.76, 0.62)), hayMat);
    hayBale.position.set(0, 0.5, -1.55);
    hayBale.castShadow = true;
    const bullOuter = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.32, 16)), roseMat);
    bullOuter.position.set(0, 0.54, -1.23);
    const bullMid = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.21, 16)), creamMat);
    bullMid.position.set(0, 0.54, -1.22);
    const bullCore = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.1, 12)), goldMat);
    bullCore.position.set(0, 0.54, -1.21);
    g.add(hayBale, bullOuter, bullMid, bullCore);

    // Bright Rally Bass Drum beside front-left archway post!
    const drumStand = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.28, 0.36, 0.42, 10)),
      postMat,
    );
    drumStand.position.set(-2.38, 0.32, 1.38);
    const drumBody = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.48, 16)),
      roseMat,
    );
    drumBody.position.set(-2.38, 0.74, 1.38);
    drumBody.castShadow = true;
    const drumHead = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 16)),
      creamMat,
    );
    drumHead.position.set(-2.38, 0.99, 1.38);
    const drumRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.36, 0.035, 8, 18)),
      goldMat,
    );
    drumRim.rotation.x = Math.PI / 2;
    drumRim.position.set(-2.38, 0.98, 1.38);
    g.add(drumStand, drumBody, drumHead, drumRim);

    // Two cute Animated Spring-Mounted Wooden Training Bunnies bouncing inside the paddock!
    const dummyBodyGeo = trackGeo(new THREE.SphereGeometry(0.26, 12, 10));
    const dummyHeadGeo = trackGeo(new THREE.SphereGeometry(0.22, 12, 10));
    const springGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.32, 8));
    [
      [-1.12, -1.52, 0.35],
      [1.12, -1.52, -0.35],
    ].forEach(([bx, bz, ry], idx) => {
      const spring = new THREE.Mesh(springGeo, springMat);
      spring.position.set(bx, 0.28, bz);
      g.add(spring);

      const dummy = new THREE.Group();
      dummy.position.set(bx, 0.44, bz);
      dummy.rotation.y = ry;
      const body = new THREE.Mesh(dummyBodyGeo, dummyWoodMat);
      body.scale.set(0.95, 1.15, 0.85);
      body.position.y = 0.25;
      body.castShadow = true;
      const bandana = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.18, 0.05, 8, 14)),
        idx === 0 ? roseMat : mintMat,
      );
      bandana.rotation.x = Math.PI / 2;
      bandana.position.y = 0.48;
      const head = new THREE.Mesh(dummyHeadGeo, dummyWoodMat);
      head.position.y = 0.66;
      dummy.add(body, bandana, head);

      ([-1, 1] as const).forEach((side) => {
        const { outerGeo, innerGeo } = createCurvedBunnyEarGeometries({
          side,
          length: 0.34,
          maxWidth: 0.11,
          maxDepth: 0.075,
          curveStrength: 1.0,
        });
        trackGeo(outerGeo);
        trackGeo(innerGeo);
        const ep = new THREE.Group();
        ep.position.set(side * 0.095, 0.82, 0);
        ep.rotation.z = -side * 0.1;
        ep.add(
          new THREE.Mesh(outerGeo, dummyWoodMat),
          new THREE.Mesh(innerGeo, dummyInnerEarMat),
        );
        dummy.add(ep);
      });
      g.add(dummy);
      brigadeTrainingBunnies.push({ group: dummy, phase: idx * 2.1, baseY: 0.44 });
    });

    // Ground interact beacon ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf45d82,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
      }),
    );
    brigadeRingMats.push(ringMat);
    const padRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.98, 3.3, 32)), ringMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.07;
    g.add(padRing);

    g.position.set(b.x, getTerrainHeight(b.x, b.z), b.z);
    g.rotation.y = b.rotation;
    group.add(g);
  };

  const buildHopRunBooth = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.72 }));
    const timberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.85 }));
    const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c381f, roughness: 0.88 }));
    const redMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe64a55, roughness: 0.55 }));
    const mintMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x35b36d, roughness: 0.55 }));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffcf40, roughness: 0.28, metalness: 0.7 }),
    );
    const paperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffef5, roughness: 0.8 }));
    const carrotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff8a24, roughness: 0.55 }));

    // Stone-trimmed wooden floor pad
    const floorBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.8, 0.16, 2.7)),
      materials.woodPlank,
    );
    floorBase.position.y = 0.08;
    floorBase.receiveShadow = true;
    g.add(floorBase);

    // Registration counter desk
    const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.9, 1.05, 0.85)), timberMat);
    desk.position.set(0, 0.62, 0.45);
    desk.castShadow = true;
    desk.receiveShadow = true;
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.16, 0.14, 1.06)), creamMat);
    deskTop.position.set(0, 1.18, 0.45);
    deskTop.castShadow = true;
    g.add(desk, deskTop);

    // Checkered front skirt panel on counter
    const skirtCanvas = document.createElement('canvas');
    skirtCanvas.width = 256;
    skirtCanvas.height = 96;
    const skCtx = skirtCanvas.getContext('2d')!;
    skCtx.fillStyle = '#fff8e8';
    skCtx.fillRect(0, 0, 256, 96);
    const sq = 32;
    for (let ry = 0; ry < 3; ry++) {
      for (let cx = 0; cx < 8; cx++) {
        if ((ry + cx) % 2 === 0) {
          skCtx.fillStyle = '#e64a55';
          skCtx.fillRect(cx * sq, ry * sq, sq, sq);
        }
      }
    }
    const skirtTex = new THREE.CanvasTexture(skirtCanvas);
    skirtTex.colorSpace = THREE.SRGBColorSpace;
    const skirt = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.74, 0.72)),
      trackMat(new THREE.MeshStandardMaterial({ map: skirtTex, roughness: 0.7 })),
    );
    skirt.position.set(0, 0.62, 0.89);
    g.add(skirt);

    // Clipboard & Registration Sheet on desk
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.62)), darkWoodMat);
    board.position.set(-0.78, 1.27, 0.48);
    board.rotation.y = 0.22;
    const sheet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.02, 0.5)), paperMat);
    sheet.position.set(-0.78, 1.3, 0.49);
    sheet.rotation.y = 0.22;
    const clip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.08)), goldMat);
    clip.position.set(-0.82, 1.32, 0.25);
    clip.rotation.y = 0.22;
    g.add(board, sheet, clip);

    // Shiny mini trophy cup on right corner of counter
    const cupBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.2, 0.14, 12)), darkWoodMat);
    cupBase.position.set(0.95, 1.32, 0.48);
    const cupStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.06, 0.22, 10)), goldMat);
    cupStem.position.set(0.95, 1.48, 0.48);
    const cupBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.11, 0.3, 14)), goldMat);
    cupBowl.position.set(0.95, 1.68, 0.48);
    cupBowl.castShadow = true;
    g.add(cupBase, cupStem, cupBowl);

    // Four stout timber corner posts supporting striped awning
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.05, 10));
    [
      [-1.55, 0.72],
      [1.55, 0.72],
      [-1.55, -0.82],
      [1.55, -0.82],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(px, 1.62, pz);
      post.castShadow = true;
      g.add(post);
    });

    // Striped red-and-cream pitched awning roof
    const awningCanvas = document.createElement('canvas');
    awningCanvas.width = 256;
    awningCanvas.height = 128;
    const awCtx = awningCanvas.getContext('2d')!;
    for (let i = 0; i < 8; i++) {
      awCtx.fillStyle = i % 2 === 0 ? '#e64a55' : '#fff8ea';
      awCtx.fillRect(i * 32, 0, 32, 128);
    }
    const awningTex = new THREE.CanvasTexture(awningCanvas);
    awningTex.colorSpace = THREE.SRGBColorSpace;
    const awningMat = trackMat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.62 }));
    const awningRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.85, 0.22, 2.25)), awningMat);
    awningRoof.position.set(0, 3.16, -0.05);
    awningRoof.rotation.x = 0.16;
    awningRoof.castShadow = true;
    g.add(awningRoof);

    // Scalloped front awning valance
    const scallopGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
    for (let i = 0; i < 8; i++) {
      const sc = new THREE.Mesh(scallopGeo, i % 2 === 0 ? redMat : creamMat);
      sc.scale.set(1.0, 0.75, 0.45);
      sc.position.set(-1.68 + i * 0.48, 2.94, 1.02);
      g.add(sc);
    }

    // Bold double-sided "HOP-RUN! MINI-GAME" overhead sign
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 160;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#fff9e6';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#1d8c52';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = '#e04250';
    ctx.font = 'bold 58px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOP-RUN!', 256, 62);
    ctx.fillStyle = '#1a5c38';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText('★ MINI-GAME · ENTER ★', 256, 118);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.15, 1.02, 0.16)), darkWoodMat);
    signFrame.position.set(0, 3.68, 0.55);
    signFrame.castShadow = true;
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.98, 0.88, 0.18)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 })),
    );
    signBoard.position.set(0, 3.68, 0.55);
    g.add(signFrame, signBoard);

    // Triangular pennant bunting across the front beam
    const buntGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.34, 3));
    const buntColors = [goldMat, mintMat, redMat, creamMat];
    for (let i = 0; i < 7; i++) {
      const flag = new THREE.Mesh(buntGeo, buntColors[i % buntColors.length]);
      flag.rotation.z = Math.PI;
      flag.scale.set(1, 1, 0.2);
      flag.position.set(-1.35 + i * 0.45, 2.72 - Math.sin((i / 6) * Math.PI) * 0.14, 0.82);
      g.add(flag);
    }

    // Twin fluttering race flagpoles flanking the booth
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 4.9, 10));
    const flagGeo = trackGeo(new THREE.BoxGeometry(1.05, 0.46, 0.04));
    flagGeo.translate(0.525, 0, 0);
    [-2.05, 2.05].forEach((fx, idx) => {
      const pole = new THREE.Mesh(poleGeo, creamMat);
      pole.position.set(fx, 2.45, 0.45);
      pole.castShadow = true;
      const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.13, 10, 8)), goldMat);
      finial.position.set(fx, 4.95, 0.45);
      const pennant = new THREE.Mesh(flagGeo, idx === 0 ? goldMat : mintMat);
      pennant.position.set(fx, 4.55, 0.45);
      g.add(pole, finial, pennant);
      hopRunFlags.push({ mesh: pennant, phase: idx * 1.7, baseY: 4.55 });
    });

    // Floating spinning golden carrot-ribbon emblem overhead
    const emblemPivot = new THREE.Group();
    emblemPivot.position.set(0, 4.88, 0.55);
    const outerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.56, 0.08, 10, 24)), goldMat);
    const innerDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.49, 0.49, 0.07, 18)), mintMat);
    innerDisc.rotation.x = Math.PI / 2;
    const carrotBody = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.19, 0.62, 10)), carrotMat);
    carrotBody.rotation.z = Math.PI;
    carrotBody.position.set(0, -0.04, 0.08);
    const carrotBack = carrotBody.clone();
    carrotBack.position.z = -0.08;
    const carrotLeaf = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.13, 0.22, 7)), mintMat);
    carrotLeaf.position.set(0, 0.34, 0);
    emblemPivot.add(outerRing, innerDisc, carrotBody, carrotBack, carrotLeaf);
    g.add(emblemPivot);
    hopRunEmblemPivots.push(emblemPivot);

    // Pulsing mint-gold ground beacon ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffc83d,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
      }),
    );
    hopRunRingMats.push(ringMat);
    const padRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.55, 2.9, 32)), ringMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.06;
    g.add(padRing);

    g.position.set(b.x, getTerrainHeight(b.x, b.z), b.z);
    g.rotation.y = b.rotation;
    group.add(g);
  };

  const buildHareVesterBooth = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8ea, roughness: 0.72 }));
    const timberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.85 }));
    const darkWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x56341c, roughness: 0.88 }));
    const tractorGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a964f, roughness: 0.45 }));
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffcf3d, roughness: 0.3, metalness: 0.65 }),
    );
    const hayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6b94c, roughness: 0.9 }));
    const barnRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcf3f36, roughness: 0.58 }));
    const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.85 }));

    // Wide wooden platform pad
    const floorBase = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 0.16, 3.0)),
      materials.woodPlank,
    );
    floorBase.position.y = 0.08;
    floorBase.receiveShadow = true;
    g.add(floorBase);

    // Timber booth counter
    const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.05, 0.9)), timberMat);
    desk.position.set(0, 0.62, 0.45);
    desk.castShadow = true;
    const deskTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.48, 0.14, 1.12)), creamMat);
    deskTop.position.set(0, 1.18, 0.45);
    deskTop.castShadow = true;
    g.add(desk, deskTop);

    // Corn-bale booth trim flanking the counter
    [
      [-1.92, 0.55, 0.15],
      [1.92, 0.55, -0.18],
      [-1.88, -0.35, -0.08],
      [1.9, -0.38, 0.12],
    ].forEach(([bx, bz, ry], idx) => {
      const bale = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.58, 0.58)), hayMat);
      bale.position.set(bx, idx < 2 ? 0.37 : 0.37, bz);
      bale.rotation.y = ry;
      bale.castShadow = true;
      bale.receiveShadow = true;
      g.add(bale);
    });
    // Stacked upper hay bale on left
    const topBale = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.84, 0.5, 0.52)), hayMat);
    topBale.position.set(-1.92, 0.91, 0.52);
    topBale.rotation.y = -0.12;
    topBale.castShadow = true;
    g.add(topBale);

    // Parked miniature green-and-gold "JOHN HARE" tractor prop on counter-side pad!
    const miniTractor = new THREE.Group();
    miniTractor.position.set(1.38, 0.2, 1.25);
    miniTractor.rotation.y = -0.45;
    const trBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.44, 1.05)), tractorGreenMat);
    trBody.position.set(0, 0.38, 0);
    trBody.castShadow = true;
    const trStripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.79, 0.1, 0.85)), goldMat);
    trStripe.position.set(0, 0.42, 0.08);
    const trCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.42, 0.5)), creamMat);
    trCab.position.set(0, 0.72, -0.2);
    const trStack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.065, 0.42, 8)), tireMat);
    trStack.position.set(0.22, 0.74, 0.32);
    const rearWheelGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 14));
    rearWheelGeo.rotateZ(Math.PI / 2);
    const frontWheelGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12));
    frontWheelGeo.rotateZ(Math.PI / 2);
    [-0.44, 0.44].forEach((wx) => {
      const rw = new THREE.Mesh(rearWheelGeo, tireMat);
      rw.position.set(wx, 0.28, -0.32);
      const rr = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 10)).rotateZ(Math.PI / 2), goldMat);
      rr.position.set(wx, 0.28, -0.32);
      const fw = new THREE.Mesh(frontWheelGeo, tireMat);
      fw.position.set(wx * 0.92, 0.18, 0.34);
      miniTractor.add(rw, rr, fw);
    });
    // Spinning front cutter bar prop on mini tractor
    const cutterBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.14, 0.22)), goldMat);
    cutterBar.position.set(0, 0.18, 0.62);
    miniTractor.add(trBody, trStripe, trCab, trStack, cutterBar);
    g.add(miniTractor);

    // Four sturdy timber posts + green & cream County Fair pitched awning
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.1, 0.12, 3.15, 10));
    [
      [-1.72, 0.78],
      [1.72, 0.78],
      [-1.72, -0.82],
      [1.72, -0.82],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(px, 1.66, pz);
      post.castShadow = true;
      g.add(post);
    });

    const awningCanvas = document.createElement('canvas');
    awningCanvas.width = 256;
    awningCanvas.height = 128;
    const awCtx = awningCanvas.getContext('2d')!;
    for (let i = 0; i < 8; i++) {
      awCtx.fillStyle = i % 2 === 0 ? '#2a964f' : '#fff6de';
      awCtx.fillRect(i * 32, 0, 32, 128);
    }
    const awningTex = new THREE.CanvasTexture(awningCanvas);
    awningTex.colorSpace = THREE.SRGBColorSpace;
    const awningRoof = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.25, 0.22, 2.35)),
      trackMat(new THREE.MeshStandardMaterial({ map: awningTex, roughness: 0.6 })),
    );
    awningRoof.position.set(0, 3.24, -0.02);
    awningRoof.rotation.x = 0.16;
    awningRoof.castShadow = true;
    g.add(awningRoof);

    // Bold painted wooden "HARE-VESTER" overhead sign
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 160;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#fff6de';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#2a964f';
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.fillStyle = '#195f32';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HARE-VESTER', 256, 62);
    ctx.fillStyle = '#c87707';
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillText('★ TRACTOR DERBY · PLAY ★', 256, 118);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 1.06, 0.16)), darkWoodMat);
    signFrame.position.set(0, 3.78, 0.56);
    signFrame.castShadow = true;
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.26, 0.92, 0.18)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.44 })),
    );
    signBoard.position.set(0, 3.78, 0.56);
    g.add(signFrame, signBoard);

    // County Fair triangular bunting along the front beam
    const buntGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.34, 3));
    const buntColors = [goldMat, barnRedMat, tractorGreenMat, creamMat];
    for (let i = 0; i < 8; i++) {
      const flag = new THREE.Mesh(buntGeo, buntColors[i % buntColors.length]);
      flag.rotation.z = Math.PI;
      flag.scale.set(1, 1, 0.2);
      flag.position.set(-1.54 + i * 0.44, 2.78 - Math.sin((i / 7) * Math.PI) * 0.15, 0.85);
      g.add(flag);
    }

    // Twin tall fluttering pennants flanking the booth
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.075, 5.1, 10));
    const flagGeo = trackGeo(new THREE.BoxGeometry(1.1, 0.48, 0.04));
    flagGeo.translate(0.55, 0, 0);
    [-2.35, 2.35].forEach((fx, idx) => {
      const pole = new THREE.Mesh(poleGeo, creamMat);
      pole.position.set(fx, 2.55, 0.45);
      pole.castShadow = true;
      const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), goldMat);
      finial.position.set(fx, 5.15, 0.45);
      const pennant = new THREE.Mesh(flagGeo, idx === 0 ? goldMat : barnRedMat);
      pennant.position.set(fx, 4.72, 0.45);
      g.add(pole, finial, pennant);
      hareVesterFlags.push({ mesh: pennant, phase: idx * 2.0, baseY: 4.72 });
    });

    // Overhead spinning golden corn-wheel emblem
    const emblemPivot = new THREE.Group();
    emblemPivot.position.set(0, 5.02, 0.56);
    const outerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.58, 0.09, 10, 24)), goldMat);
    const cob = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.2, 0.48, 6, 12)), goldMat);
    cob.rotation.z = 0.25;
    const huskL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.52, 6)), tractorGreenMat);
    huskL.position.set(-0.18, -0.18, 0);
    huskL.rotation.z = 0.45;
    const huskR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.52, 6)), tractorGreenMat);
    huskR.position.set(0.18, -0.18, 0);
    huskR.rotation.z = -0.45;
    emblemPivot.add(outerRing, cob, huskL, huskR);
    g.add(emblemPivot);
    hareVesterEmblemPivots.push(emblemPivot);

    // Pulsing golden-green ground prompt ring
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffcf38,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
      }),
    );
    hareVesterRingMats.push(ringMat);
    const padRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.85, 3.22, 32)), ringMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.y = 0.06;
    g.add(padRing);

    g.position.set(b.x, getTerrainHeight(b.x, b.z), b.z);
    g.rotation.y = b.rotation;
    group.add(g);
  };

  const buildRootLootArch = (b: BuildingPlacement) => {
    const g = new THREE.Group();
    const barkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.9, metalness: 0.02 }),
    );
    const barkDarkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x452915, roughness: 0.95 }),
    );
    const ropeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd9b878, roughness: 0.85 }),
    );
    const mossMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x43b558, roughness: 0.82 }),
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd23f,
        emissive: 0xd4960a,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );

    // Giant hollow tree stump body
    const stump = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.05, 2.55, 3.6, 16)), barkMat);
    stump.position.y = 1.8;
    stump.castShadow = true;
    stump.receiveShadow = true;
    g.add(stump);

    // Spreading surface roots around base
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      // Leave the front tunnel entrance clear
      if (Math.sin(a) > 0.55) continue;
      const root = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 1.8, 7)), barkMat);
      root.position.set(Math.cos(a) * 2.45, 0.35, Math.sin(a) * 2.45);
      root.rotation.z = -Math.cos(a) * 1.15;
      root.rotation.x = Math.sin(a) * 1.15;
      root.castShadow = true;
      g.add(root);
    }

    // Lush mossy crown cap atop the stump
    const mossCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.18, 2.1, 0.38, 16)), mossMat);
    mossCap.position.y = 3.62;
    mossCap.castShadow = true;
    g.add(mossCap);

    // Little decorative toadstool sprouting beside the arch
    const stem = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 0.52, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xf7eed8, roughness: 0.8 })),
    );
    stem.position.set(-2.15, 0.26, 1.05);
    const cap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe64a3e, roughness: 0.55 })),
    );
    cap.position.set(-2.15, 0.48, 1.05);
    g.add(stem, cap);

    // Dark cozy burrow tunnel opening on front + warm glowing interior
    const tunnelBacking = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(1.18, 20, 0, Math.PI)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x1c1108,
          side: THREE.DoubleSide,
        }),
      ),
    );
    tunnelBacking.position.set(0, 0.05, 2.28);
    const tunnelLower = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.36, 1.15)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x1c1108, side: THREE.DoubleSide })),
    );
    tunnelLower.position.set(0, 0.62, 2.27);
    const glowPlane = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.95, 18, 0, Math.PI)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffd268,
          transparent: true,
          opacity: 0.26,
          side: THREE.DoubleSide,
        }),
      ),
    );
    glowPlane.position.set(0, 0.42, 2.3);
    g.add(tunnelBacking, tunnelLower, glowPlane);

    // Thick braided rope arch rim framing the tunnel mouth
    const ropeArch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.24, 0.16, 10, 24, Math.PI)), ropeMat);
    ropeArch.position.set(0, 1.12, 2.25);
    const ropePostL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 1.15, 10)), ropeMat);
    ropePostL.position.set(-1.24, 0.56, 2.25);
    const ropePostR = ropePostL.clone();
    ropePostR.position.x = 1.24;
    g.add(ropeArch, ropePostL, ropePostR);

    // Painted wooden "ROOT & LOOT" signpost above the burrow arch
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sctx = signCanvas.getContext('2d');
    if (sctx) {
      sctx.fillStyle = '#3b2412';
      sctx.fillRect(0, 0, 512, 128);
      sctx.fillStyle = '#fdf4dc';
      sctx.strokeStyle = '#d49a24';
      sctx.lineWidth = 10;
      sctx.fillRect(10, 10, 492, 108);
      sctx.strokeRect(10, 10, 492, 108);
      sctx.fillStyle = '#1b5e35';
      sctx.font = '900 54px "Outfit", sans-serif';
      sctx.textAlign = 'center';
      sctx.textBaseline = 'middle';
      sctx.fillText('ROOT & LOOT', 256, 54);
      sctx.fillStyle = '#b8680a';
      sctx.font = '800 22px "Plus Jakarta Sans", sans-serif';
      sctx.fillText('★ 2D PLATFORMER ★', 256, 94);
    }
    const signTex = trackTex(new THREE.CanvasTexture(signCanvas));
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signBoard = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.25, 0.84, 0.18)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })),
    );
    signBoard.position.set(0, 3.05, 2.38);
    signBoard.castShadow = true;
    const postL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 1.4, 8)), barkDarkMat);
    postL.position.set(-1.35, 2.55, 2.25);
    const postR = postL.clone();
    postR.position.x = 1.35;
    g.add(signBoard, postL, postR);

    // Fluttering clover bunting flags
    const flagCols = [0x2bc468, 0xffd23f, 0x2bc468, 0xffd23f, 0x2bc468];
    flagCols.forEach((col, idx) => {
      const fx = (idx - 2) * 0.72;
      const pennant = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.22, 0.44, 3)),
        trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 })),
      );
      pennant.rotation.x = Math.PI;
      const baseY = 3.88 - Math.abs(idx - 2) * 0.08;
      pennant.position.set(fx, baseY, 1.95);
      g.add(pennant);
      rootLootFlags.push({ mesh: pennant, phase: idx * 1.15, baseY });
    });

    // Golden clover finial peeking above the stump
    const finial = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.32, 0)), goldMat);
    finial.position.set(0, 4.55, 1.6);
    g.add(finial);

    // Warm glowing firefly motes orbiting the entrance
    const fireflyMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xffe878 }),
    );
    for (let i = 0; i < 6; i++) {
      const mote = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 8)), fireflyMat);
      const radius = 0.8 + (i % 3) * 0.52;
      const baseY = 0.85 + (i % 4) * 0.45;
      mote.position.set(Math.cos(i) * radius, baseY, 2.55);
      g.add(mote);
      rootLootFireflies.push({ mesh: mote, phase: i * 1.05, radius, baseY });
    }

    // Pulsing emerald-gold beacon ring on ground
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x45e07d,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
      }),
    );
    rootLootRingMats.push(ringMat);
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.75, 3.12, 32)), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);

    g.position.set(b.x, getTerrainHeight(b.x, b.z), b.z);
    g.rotation.y = b.rotation;
    group.add(g);
  };

  for (const b of BUILDINGS) {
    if (b.kind === 'burrow') buildBurrow(b);
    else if (b.kind === 'cottage') buildCottage(b);
    else if (b.kind === 'stall') buildStall(b);
    else if (b.kind === 'well') buildWell(b);
    else if (b.kind === 'signpost') buildSignpost(b);
    else if (b.kind === 'order_board') buildOrderBoard(b);
    else if (b.kind === 'regrow_bell') buildRegrowBell(b);
    else if (b.kind === 'brigade_post') buildBrigadePost(b);
    else if (b.kind === 'hop_run_booth') buildHopRunBooth(b);
    else if (b.kind === 'hare_vester_booth') buildHareVesterBooth(b);
    else if (b.kind === 'root_loot_arch') buildRootLootArch(b);
    else if (b.kind === 'windmill') buildWindmill(b);
  }

  // --- CLOVERFIELD ARCADE PLAZA: Full 4-Booth Courtyard, Centered Marquee Arch, Perimeter Border, Booth Banners & Arcade Guide ---
  // Unmistakably unites ALL 4 downtown mini-game stands (z = -24 to z = +17.5) into one clear, lively Arcade District!
  {
    const arcadeGroup = new THREE.Group();
    arcadeGroup.name = 'cloverfield_arcade_plaza';

    // 1. Full-Length Rounded-Rectangle Checkered Carnival Courtyard Pad spanning ALL 4 booths (z = -27.7..+21.2)
    const plazaCx = -32.2;
    const plazaCz = -3.25;
    const plazaW = 18.6;
    const plazaD = 49.0;
    const plazaY = getTerrainHeight(plazaCx, plazaCz);
    const plazaCanvas = document.createElement('canvas');
    plazaCanvas.width = 512;
    plazaCanvas.height = 1024;
    const pctx = plazaCanvas.getContext('2d')!;
    pctx.clearRect(0, 0, 512, 1024);

    // Rounded carnival courtyard silhouette
    const rr = 64;
    pctx.save();
    pctx.beginPath();
    pctx.moveTo(16 + rr, 16);
    pctx.lineTo(496 - rr, 16);
    pctx.quadraticCurveTo(496, 16, 496, 16 + rr);
    pctx.lineTo(496, 1008 - rr);
    pctx.quadraticCurveTo(496, 1008, 496 - rr, 1008);
    pctx.lineTo(16 + rr, 1008);
    pctx.quadraticCurveTo(16, 1008, 16, 1008 - rr);
    pctx.lineTo(16, 16 + rr);
    pctx.quadraticCurveTo(16, 16, 16 + rr, 16);
    pctx.closePath();
    pctx.fillStyle = '#e6d3b3';
    pctx.fill();
    pctx.lineWidth = 22;
    pctx.strokeStyle = '#b93f38';
    pctx.stroke();
    pctx.clip();

    // Warm cream & terracotta carnival checkerboard tiles across entire arcade row
    const tile = 32;
    for (let ty = 0; ty < 1024; ty += tile) {
      for (let tx = 0; tx < 512; tx += tile) {
        const even = ((tx / tile + ty / tile) & 1) === 0;
        pctx.fillStyle = even ? '#f0e2c8' : '#dca980';
        pctx.fillRect(tx, ty, tile, tile);
      }
    }
    // Crisp golden inner trim border
    pctx.strokeStyle = '#f6c94c';
    pctx.lineWidth = 10;
    pctx.strokeRect(28, 28, 456, 968);

    // Center golden star medallion directly inside the centered Arcade Archway!
    pctx.beginPath();
    pctx.arc(320, 512, 78, 0, Math.PI * 2);
    pctx.fillStyle = '#c9433d';
    pctx.fill();
    pctx.lineWidth = 9;
    pctx.strokeStyle = '#f6c94c';
    pctx.stroke();
    pctx.fillStyle = '#ffe580';
    pctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI * 0.5;
      const r = i % 2 === 0 ? 52 : 23;
      const sx = 320 + Math.cos(a) * r;
      const sy = 512 + Math.sin(a) * r;
      if (i === 0) pctx.moveTo(sx, sy);
      else pctx.lineTo(sx, sy);
    }
    pctx.closePath();
    pctx.fill();
    pctx.restore();

    const plazaTex = new THREE.CanvasTexture(plazaCanvas);
    plazaTex.colorSpace = THREE.SRGBColorSpace;
    plazaTex.anisotropy = 4;
    const plazaMat = trackMat(
      new THREE.MeshLambertMaterial({
        map: plazaTex,
        transparent: true,
        alphaTest: 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    const plazaGeo = trackGeo(new THREE.PlaneGeometry(plazaW, plazaD, 8, 18));
    plazaGeo.rotateX(-Math.PI * 0.5);
    const pPos = plazaGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pPos.count; i++) {
      const wx = plazaCx + pPos.getX(i);
      const wz = plazaCz + pPos.getZ(i);
      pPos.setY(i, getTerrainHeight(wx, wz) - plazaY + 0.08);
    }
    plazaGeo.computeVertexNormals();
    const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
    plazaMesh.position.set(plazaCx, plazaY, plazaCz);
    plazaMesh.receiveShadow = true;
    arcadeGroup.add(plazaMesh);

    // 2. Grand Centered "★ CLOVERFIELD ARCADE ★" Marquee Entrance Archway facing Cloverfield Square!
    const archGroup = new THREE.Group();
    const ax = DOWNTOWN_ARCADE_ARCH_POS.x;
    const az = DOWNTOWN_ARCADE_ARCH_POS.z;
    const ay = getTerrainHeight(ax, az);
    archGroup.position.set(ax, ay, az);
    archGroup.rotation.y = DOWNTOWN_ARCADE_ARCH_POS.rotation;

    const arcadeRedMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xd93c3c }));
    const arcadeCreamMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xfff4dd }));
    const arcadeGoldMat = trackMat(
      new THREE.MeshLambertMaterial({ color: 0xf7c53b, emissive: 0x7c4e08, emissiveIntensity: 0.28 }),
    );
    const arcadeBulbMat = trackMat(
      new THREE.MeshLambertMaterial({ color: 0xfff3b0, emissive: 0xffc13b, emissiveIntensity: 0.92 }),
    );

    // Two wide flanking stone-footed timber pillars (6.2m center-to-center => super wide walk-through!)
    for (const side of [-1, 1]) {
      const px = side * 3.1;
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.88, 0.94)), materials.stone);
      plinth.position.set(px, 0.44, 0);
      plinth.castShadow = true;
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 4.9, 10)), materials.woodTimber);
      post.position.set(px, 2.82, 0);
      post.castShadow = true;
      const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.33, 10, 8)), arcadeGoldMat);
      finial.position.set(px, 5.4, 0);
      const band1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.275, 0.275, 0.36, 10)), arcadeRedMat);
      band1.position.set(px, 2.1, 0);
      const band2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 10)), arcadeCreamMat);
      band2.position.set(px, 2.46, 0);
      const lantern = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.27, 0)), arcadeBulbMat);
      lantern.position.set(px - side * 0.48, 3.7, 0.32);
      archGroup.add(plinth, post, finial, band1, band2, lantern);
    }

    const headerBacking = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.0, 1.56, 0.56)), materials.woodTimber);
    headerBacking.position.set(0, 4.84, 0);
    headerBacking.castShadow = true;
    archGroup.add(headerBacking);

    for (let s = -4; s <= 4; s++) {
      const strip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.79, 0.14, 1.5)),
        Math.abs(s) % 2 === 0 ? arcadeRedMat : arcadeCreamMat,
      );
      strip.position.set(s * 0.79, 5.68, 0.18);
      strip.rotation.x = 0.22;
      strip.castShadow = true;
      archGroup.add(strip);
    }

    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    signCanvas.height = 256;
    const sctx = signCanvas.getContext('2d')!;
    const bgGrad = sctx.createLinearGradient(0, 0, 0, 256);
    bgGrad.addColorStop(0, '#3a1d4f');
    bgGrad.addColorStop(1, '#1e1033');
    sctx.fillStyle = bgGrad;
    sctx.fillRect(0, 0, 1024, 256);
    sctx.strokeStyle = '#f8c948';
    sctx.lineWidth = 14;
    sctx.strokeRect(14, 14, 996, 228);
    sctx.strokeStyle = '#ff6b57';
    sctx.lineWidth = 5;
    sctx.strokeRect(28, 28, 968, 200);
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillStyle = '#ffe56b';
    sctx.font = '900 76px "Trebuchet MS", system-ui, sans-serif';
    sctx.fillText('★ CLOVERFIELD ARCADE ★', 512, 104);
    sctx.fillStyle = '#ffd6c2';
    sctx.font = '800 38px "Trebuchet MS", system-ui, sans-serif';
    sctx.fillText('4 MINI-GAME STANDS · PRIZES & HIGH SCORES', 512, 184);

    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    signTex.anisotropy = 4;
    const signMat = trackMat(
      new THREE.MeshLambertMaterial({
        map: signTex,
        emissive: 0x3b2458,
        emissiveIntensity: 0.35,
      }),
    );
    const signFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.5, 1.36)), signMat);
    signFront.position.set(0, 4.84, 0.3);
    const signBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.5, 1.36)), signMat);
    signBack.position.set(0, 4.84, -0.3);
    signBack.rotation.y = Math.PI;
    archGroup.add(signFront, signBack);

    const crestDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.64, 0.64, 0.18, 16)), arcadeRedMat);
    crestDisc.rotation.x = Math.PI * 0.5;
    crestDisc.position.set(0, 6.32, 0.14);
    const crestRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.64, 0.09, 8, 18)), arcadeGoldMat);
    crestRing.position.set(0, 6.32, 0.24);
    const crestStar = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.38, 0)), arcadeBulbMat);
    crestStar.position.set(0, 6.32, 0.26);
    archGroup.add(crestDisc, crestRing, crestStar);

    const bulbGeo = trackGeo(new THREE.SphereGeometry(0.095, 7, 6));
    const bulbPositions: Array<[number, number, number]> = [];
    for (let i = 0; i < 11; i++) {
      const bx = -3.1 + (i / 10) * 6.2;
      bulbPositions.push([bx, 5.56, 0.34], [bx, 4.12, 0.34]);
    }
    const bulbInst = new THREE.InstancedMesh(bulbGeo, arcadeBulbMat, bulbPositions.length);
    const bDummy = new THREE.Object3D();
    bulbPositions.forEach(([bx, by, bz], i) => {
      bDummy.position.set(bx, by, bz);
      bDummy.scale.setScalar(1);
      bDummy.updateMatrix();
      bulbInst.setMatrixAt(i, bDummy.matrix);
    });
    bulbInst.instanceMatrix.needsUpdate = true;
    archGroup.add(bulbInst);
    arcadeGroup.add(archGroup);

    // 3. Full-Span Overhead Pennant Bunting & Lantern Poles Uniting ALL 4 Booths (North End to South End!)
    const aCos = Math.cos(DOWNTOWN_ARCADE_ARCH_POS.rotation);
    const aSin = Math.sin(DOWNTOWN_ARCADE_ARCH_POS.rotation);
    const leftArchTop = new THREE.Vector3(ax - 3.1 * aCos, ay + 5.05, az + 3.1 * aSin);
    const rightArchTop = new THREE.Vector3(ax + 3.1 * aCos, ay + 5.05, az - 3.1 * aSin);

    const poleCoords: Array<[number, number]> = [
      [-24.2, -26.4], // 0: North-East entrance corner beside Hare-vester
      [-39.8, -26.4], // 1: North-West back corner behind Hare-vester
      [-41.2, -10.5], // 2: Mid-North back pole behind Root & Loot
      [-40.6, 3.5],   // 3: Mid-South back pole behind Bunny Brigade
      [-39.2, 20.4],  // 4: South-West back corner behind Hop-Run
      [-24.2, 20.4],  // 5: South-East entrance corner beside Hop-Run
    ];
    const poleTops: THREE.Vector3[] = [];
    for (const [px, pz] of poleCoords) {
      const py = getTerrainHeight(px, pz);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 4.7, 8)), materials.woodTimber);
      pole.position.set(px, py + 2.35, pz);
      pole.castShadow = true;
      const stripe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.135, 0.35, 8)), arcadeRedMat);
      stripe.position.set(px, py + 2.5, pz);
      const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 8, 6)), arcadeBulbMat);
      cap.position.set(px, py + 4.82, pz);
      arcadeGroup.add(pole, stripe, cap);
      poleTops.push(new THREE.Vector3(px, py + 4.6, pz));
    }

    const buntingSpans: Array<[THREE.Vector3, THREE.Vector3]> = [
      [rightArchTop, poleTops[0]],
      [poleTops[0], poleTops[1]],
      [poleTops[1], poleTops[2]],
      [poleTops[2], poleTops[3]],
      [poleTops[3], poleTops[4]],
      [poleTops[4], poleTops[5]],
      [poleTops[5], leftArchTop],
    ];
    const pennantColors = [0xff4b4b, 0xffcc29, 0x2ec4b6, 0xa855f7];
    const pennantMats = pennantColors.map((c) => trackMat(new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })));
    const pennantGeo = trackGeo(new THREE.ConeGeometry(0.25, 0.58, 3));
    pennantGeo.rotateX(Math.PI);
    const stringBulbPositions: THREE.Vector3[] = [];

    for (const [pA, pB] of buntingSpans) {
      const spanLen = pA.distanceTo(pB);
      const steps = Math.max(7, Math.round(spanLen / 2.2));
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const sag = Math.sin(t * Math.PI) * 0.72;
        const fx = THREE.MathUtils.lerp(pA.x, pB.x, t);
        const fy = THREE.MathUtils.lerp(pA.y, pB.y, t) - sag;
        const fz = THREE.MathUtils.lerp(pA.z, pB.z, t);
        const flag = new THREE.Mesh(pennantGeo, pennantMats[i % pennantMats.length]);
        flag.position.set(fx, fy - 0.25, fz);
        flag.rotation.y = Math.atan2(pB.x - pA.x, pB.z - pA.z);
        arcadeGroup.add(flag);
        if (i % 2 === 1) {
          stringBulbPositions.push(new THREE.Vector3(fx, fy, fz));
        }
      }
    }
    if (stringBulbPositions.length > 0) {
      const strBulbInst = new THREE.InstancedMesh(bulbGeo, arcadeBulbMat, stringBulbPositions.length);
      stringBulbPositions.forEach((pt, idx) => {
        bDummy.position.copy(pt);
        bDummy.scale.setScalar(1.08);
        bDummy.updateMatrix();
        strBulbInst.setMatrixAt(idx, bDummy.matrix);
      });
      strBulbInst.instanceMatrix.needsUpdate = true;
      arcadeGroup.add(strBulbInst);
    }

    // 4. Clean Low Carnival Perimeter Rail & Lantern Bollards Along North, West & South Courtyard Edges (Front Open!)
    const railRuns: Array<[[number, number], [number, number]]> = [
      [[-24.2, -26.4], [-39.8, -26.4]], // North edge
      [[-39.8, -26.4], [-41.2, -10.5]], // Back-north edge
      [[-41.2, -10.5], [-40.6, 3.5]],   // Back-mid edge
      [[-40.6, 3.5], [-39.2, 20.4]],    // Back-south edge
      [[-39.2, 20.4], [-24.2, 20.4]],   // South edge
    ];
    for (const [[x1, z1], [x2, z2]] of railRuns) {
      const segLen = Math.hypot(x2 - x1, z2 - z1);
      const posts = Math.max(2, Math.round(segLen / 5.2));
      for (let i = 0; i <= posts; i++) {
        const t = i / posts;
        const bx = THREE.MathUtils.lerp(x1, x2, t);
        const bz = THREE.MathUtils.lerp(z1, z2, t);
        const by = getTerrainHeight(bx, bz);
        const bollard = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.05, 8)),
          i % 2 === 0 ? arcadeCreamMat : arcadeRedMat,
        );
        bollard.position.set(bx, by + 0.52, bz);
        bollard.castShadow = true;
        const topBall = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.14, 7, 6)),
          i % 2 === 0 ? arcadeGoldMat : arcadeBulbMat,
        );
        topBall.position.set(bx, by + 1.12, bz);
        arcadeGroup.add(bollard, topBall);
      }
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      const my = getTerrainHeight(mx, mz);
      const rail = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.1, 0.12, segLen)),
        materials.woodTimber,
      );
      rail.position.set(mx, my + 0.82, mz);
      rail.rotation.y = Math.atan2(x2 - x1, z2 - z1);
      arcadeGroup.add(rail);
    }

    // 5. Standing Interactive "ARCADE GUIDE" Directory Board right inside the Arcade Entrance!
    {
      const gx = DOWNTOWN_ARCADE_GUIDE_POS.x;
      const gz = DOWNTOWN_ARCADE_GUIDE_POS.z;
      const gy = getTerrainHeight(gx, gz);
      const guideGroup = new THREE.Group();
      guideGroup.position.set(gx, gy, gz);
      guideGroup.rotation.y = DOWNTOWN_ARCADE_GUIDE_POS.rotation;

      for (const sx of [-0.92, 0.92]) {
        const leg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 2.35, 8)),
          materials.woodTimber,
        );
        leg.position.set(sx, 1.18, 0);
        leg.castShadow = true;
        guideGroup.add(leg);
      }
      const boardBack = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.22, 1.48, 0.14)),
        materials.woodTimber,
      );
      boardBack.position.set(0, 1.72, 0);
      boardBack.castShadow = true;
      const awning = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.42, 0.14, 0.62)),
        arcadeRedMat,
      );
      awning.position.set(0, 2.52, 0.14);
      awning.rotation.x = 0.25;
      guideGroup.add(boardBack, awning);

      const gCanvas = document.createElement('canvas');
      gCanvas.width = 512;
      gCanvas.height = 340;
      const gctx = gCanvas.getContext('2d')!;
      gctx.fillStyle = '#24143a';
      gctx.fillRect(0, 0, 512, 340);
      gctx.strokeStyle = '#f8c948';
      gctx.lineWidth = 10;
      gctx.strokeRect(10, 10, 492, 320);
      gctx.textAlign = 'center';
      gctx.fillStyle = '#ffe56b';
      gctx.font = '900 36px "Trebuchet MS", system-ui, sans-serif';
      gctx.fillText('★ ARCADE GUIDE ★', 256, 52);

      const guideRows: Array<[string, string, string]> = [
        ['#f59f00', '1. HARE-VESTER', 'Corn Tractor Derby'],
        ['#40c057', '2. ROOT & LOOT', 'Underground Adventure'],
        ['#9775fa', '3. BUNNY BRIGADE', 'Herd Action Runner'],
        ['#f06595', '4. HOP-RUN SHOW', 'Obstacle Championship'],
      ];
      gctx.textAlign = 'left';
      guideRows.forEach(([col, name, desc], idx) => {
        const y = 104 + idx * 48;
        gctx.fillStyle = col;
        gctx.fillRect(36, y - 16, 16, 26);
        gctx.fillStyle = '#ffffff';
        gctx.font = '900 24px "Trebuchet MS", system-ui, sans-serif';
        gctx.fillText(name, 66, y + 4);
        gctx.fillStyle = '#d3c4e8';
        gctx.font = '700 18px "Trebuchet MS", system-ui, sans-serif';
        gctx.fillText(desc, 294, y + 4);
      });
      gctx.textAlign = 'center';
      gctx.fillStyle = '#8ef0a8';
      gctx.font = '900 22px "Trebuchet MS", system-ui, sans-serif';
      gctx.fillText('TAP OR PRESS E TO OPEN ALL GAMES', 256, 306);

      const gTex = new THREE.CanvasTexture(gCanvas);
      gTex.colorSpace = THREE.SRGBColorSpace;
      const gMat = trackMat(new THREE.MeshLambertMaterial({ map: gTex }));
      const gFront = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.04, 1.32)), gMat);
      gFront.position.set(0, 1.72, 0.08);
      guideGroup.add(gFront);
      arcadeGroup.add(guideGroup);
    }

    // 6. Bold Overhead Color-Coded Game Banners Floating Cleanly Above Each Downtown Arcade Booth!
    const boothMeta: Record<string, { title: string; sub: string; bg: string; accent: string }> = {
      hare_vester: {
        title: 'HARE-VESTER',
        sub: 'TRACTOR DERBY',
        bg: '#7c3f00',
        accent: '#ffba3b',
      },
      root_loot: {
        title: 'ROOT & LOOT',
        sub: 'BURROW QUEST',
        bg: '#1b5e2b',
        accent: '#7bf097',
      },
      brigade: {
        title: 'BUNNY BRIGADE',
        sub: 'HERD ACTION',
        bg: '#45247a',
        accent: '#c7a4ff',
      },
      hop_run: {
        title: 'HOP-RUN',
        sub: 'JUMP SHOW',
        bg: '#7a1c46',
        accent: '#ff9bc7',
      },
    };
    for (const booth of ARCADE_BOOTH_LOCATIONS) {
      if (booth.placement !== 'downtown') continue;
      const meta = boothMeta[booth.game];
      if (!meta) continue;
      const by = getTerrainHeight(booth.x, booth.z);
      const bCanvas = document.createElement('canvas');
      bCanvas.width = 512;
      bCanvas.height = 144;
      const bctx = bCanvas.getContext('2d')!;
      bctx.fillStyle = meta.bg;
      bctx.fillRect(0, 0, 512, 144);
      bctx.strokeStyle = meta.accent;
      bctx.lineWidth = 10;
      bctx.strokeRect(8, 8, 496, 128);
      bctx.textAlign = 'center';
      bctx.textBaseline = 'middle';
      bctx.fillStyle = '#ffffff';
      bctx.font = '900 54px "Trebuchet MS", system-ui, sans-serif';
      bctx.fillText(meta.title, 256, 56);
      bctx.fillStyle = meta.accent;
      bctx.font = '800 28px "Trebuchet MS", system-ui, sans-serif';
      bctx.fillText(`★ ${meta.sub} ★`, 256, 108);

      const bTex = new THREE.CanvasTexture(bCanvas);
      bTex.colorSpace = THREE.SRGBColorSpace;
      const bMat = trackMat(
        new THREE.MeshLambertMaterial({
          map: bTex,
          emissive: 0x221a2e,
          emissiveIntensity: 0.25,
        }),
      );
      const bannerGrp = new THREE.Group();
      bannerGrp.position.set(booth.x + 0.45, by + 5.15, booth.z);
      bannerGrp.rotation.y = booth.rotation;
      const bBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.96, 0.16)), materials.woodTimber);
      const bFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.32, 0.86)), bMat);
      bFace.position.z = 0.09;
      const bBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.32, 0.86)), bMat);
      bBack.position.z = -0.09;
      bBack.rotation.y = Math.PI;
      bannerGrp.add(bBox, bFace, bBack);
      arcadeGroup.add(bannerGrp);
    }

    group.add(arcadeGroup);
  }

  // Hazel's Grand Celebration Cake (unlocked & baked after rescuing 18+ babies!)
  const celebrationCakeVisual = new THREE.Group();
  const cakeTable = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.15, 1.0, 0.72, 18)),
    materials.woodPlank,
  );
  cakeTable.position.y = 0.36;
  cakeTable.castShadow = true;
  const cakeCloth = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.22, 1.24, 0.14, 20)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.7 })),
  );
  cakeCloth.position.y = 0.74;
  const frostingCream = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.5 }));
  const frostingBerry = trackMat(new THREE.MeshStandardMaterial({ color: 0xf26b8a, roughness: 0.45 }));
  const frostingGold = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffd147, emissive: 0xff9b1a, emissiveIntensity: 0.45 }),
  );
  const tier1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.84, 0.88, 0.42, 20)), frostingCream);
  tier1.position.y = 1.0;
  tier1.castShadow = true;
  const tier2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.6, 0.64, 0.36, 18)), frostingBerry);
  tier2.position.y = 1.38;
  tier2.castShadow = true;
  const tier3 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.4, 0.3, 16)), frostingCream);
  tier3.position.y = 1.7;
  tier3.castShadow = true;
  celebrationCakeVisual.add(cakeTable, cakeCloth, tier1, tier2, tier3);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const candle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 8)), frostingBerry);
    candle.position.set(Math.cos(a) * 0.22, 1.96, Math.sin(a) * 0.22);
    const flame = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 8, 8)), frostingGold);
    flame.position.set(Math.cos(a) * 0.22, 2.12, Math.sin(a) * 0.22);
    celebrationCakeVisual.add(candle, flame);
  }
  let cakeCelebrateTimer = 0;
  celebrationCakeVisual.position.set(
    CELEBRATION_CAKE_POS.x,
    getTerrainHeight(CELEBRATION_CAKE_POS.x, CELEBRATION_CAKE_POS.z),
    CELEBRATION_CAKE_POS.z,
  );
  celebrationCakeVisual.visible = false;
  group.add(celebrationCakeVisual);

  // Tranquil Countryside Pond + Central Island + Stepping Stones
  const pondGroup = new THREE.Group();
  const pondWaterY = getPondWaterY();
  const pondWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(POND_RADIUS - 0.55, 36)),
    materials.water,
  );
  pondWater.rotation.x = -Math.PI / 2;
  pondWater.position.set(POND_CENTER.x, pondWaterY, POND_CENTER.z);
  pondWater.renderOrder = -10;
  pondGroup.add(pondWater);

  // Decorative smooth rim rocks around pond bank + stepping stones
  const pondRimGeo = trackGeo(new THREE.DodecahedronGeometry(0.55, 1));
  pondRimGeo.scale(1.25, 0.65, 1.0);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rx = POND_CENTER.x + Math.cos(a) * (POND_RADIUS - 0.45);
    const rz = POND_CENTER.z + Math.sin(a) * (POND_RADIUS - 0.45);
    // Keep stepping-stone approach open on the north rim
    if (Math.hypot(rx - POND_STEPPING_STONES[0].x, rz - POND_STEPPING_STONES[0].z) < 2.4) continue;
    const rimStone = new THREE.Mesh(pondRimGeo, materials.stone);
    rimStone.position.set(rx, getTerrainHeight(rx, rz) + 0.16, rz);
    rimStone.rotation.y = a * 2.1;
    rimStone.castShadow = true;
    pondGroup.add(rimStone);
  }

  for (const st of POND_STEPPING_STONES) {
    const stone = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(st.radius * 0.92, st.radius * 1.05, 0.65, 14)),
      materials.stone,
    );
    stone.position.set(st.x, pondWaterY - 0.12, st.z);
    stone.castShadow = true;
    stone.receiveShadow = true;
    pondGroup.add(stone);
  }

  // Pond lily pads floating gracefully around the island
  const pondPadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3da858, roughness: 0.72 }));
  const pondPadGeo = trackGeo(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 14));
  [
    [5.8, 39.2],
    [14.4, 38.4],
    [15.2, 44.5],
    [5.6, 46.0],
    [11.4, 48.6],
  ].forEach(([lx, lz], idx) => {
    const pad = new THREE.Mesh(pondPadGeo, pondPadMat);
    pad.position.set(lx, pondWaterY + 0.04, lz);
    pad.rotation.y = idx * 1.1;
    pondGroup.add(pad);
  });

  // Little flower patch on Pond Island
  const islandBlossomMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff8bb4, roughness: 0.5 }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const fx = POND_CENTER.x + Math.cos(a) * (POND_ISLAND_RADIUS * 0.65);
    const fz = POND_CENTER.z + Math.sin(a) * (POND_ISLAND_RADIUS * 0.65);
    const fl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), islandBlossomMat);
    fl.position.set(fx, getTerrainHeight(fx, fz) + 0.12, fz);
    pondGroup.add(fl);
  }
  group.add(pondGroup);

  // Whispering Woods Bounce Rock Pillar (reachable via adjacent red toadstool!)
  const pillarBaseY = getTerrainHeight(ROCK_PILLAR.x, ROCK_PILLAR.z);
  const pillarTopY = getRockPillarTopY();
  const pillarHeight = pillarTopY - pillarBaseY + 0.35;
  const pillarGroup = new THREE.Group();
  const pillarBody = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(ROCK_PILLAR.radius * 0.94, ROCK_PILLAR.radius * 1.15, pillarHeight, 14)),
    materials.stone,
  );
  pillarBody.position.set(ROCK_PILLAR.x, pillarBaseY + pillarHeight * 0.5 - 0.35, ROCK_PILLAR.z);
  pillarBody.castShadow = true;
  pillarBody.receiveShadow = true;
  const pillarMossCap = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(ROCK_PILLAR.radius * 0.98, ROCK_PILLAR.radius * 1.0, 0.28, 16)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x4f9952, roughness: 0.88 })),
  );
  pillarMossCap.position.set(ROCK_PILLAR.x, pillarTopY - 0.12, ROCK_PILLAR.z);
  pillarMossCap.receiveShadow = true;
  pillarGroup.add(pillarBody, pillarMossCap);
  group.add(pillarGroup);

  // Hoppable Scenic Rocks for medium/hard hidden baby bunnies
  const hopRockGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 2));
  for (const hr of HOP_ROCKS) {
    const mesh = new THREE.Mesh(hopRockGeo, materials.stone);
    const baseY = getTerrainHeight(hr.x, hr.z);
    mesh.position.set(hr.x, baseY + hr.height * 0.45, hr.z);
    mesh.scale.set(hr.radius * 1.04, hr.height * 0.88, hr.radius * 1.04);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  // Dedicated Baby Hiding Bushes (lush leafy ring with bright berries + rustle animation!)
  const hidingBushMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8e4c, roughness: 0.88 }));
  const hidingBerryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe64566, roughness: 0.4 }));
  const hidingLeafGeo = trackGeo(new THREE.IcosahedronGeometry(0.58, 2));
  const hidingBerryGeo = trackGeo(new THREE.SphereGeometry(0.085, 8, 6));
  const hidingBushActors: Array<{
    group: THREE.Group;
    x: number;
    y: number;
    z: number;
    shake: number;
    cooldown: number;
  }> = [];
  for (const hb of BABY_HIDING_BUSHES) {
    const bg = new THREE.Group();
    const by = getTerrainHeight(hb.x, hb.z);
    bg.position.set(hb.x, by, hb.z);
    // Open horseshoe tuft so the hiding baby peeks out adorably
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const puff = new THREE.Mesh(hidingLeafGeo, hidingBushMat);
      puff.position.set(Math.cos(a) * 0.68 * hb.scale, 0.42 * hb.scale, Math.sin(a) * 0.68 * hb.scale);
      puff.scale.setScalar(0.85 * hb.scale);
      bg.add(puff);
      if (hb.hasBerries && i % 2 === 0) {
        const berry = new THREE.Mesh(hidingBerryGeo, hidingBerryMat);
        berry.position.set(Math.cos(a) * 1.0 * hb.scale, 0.56 * hb.scale, Math.sin(a) * 1.0 * hb.scale);
        bg.add(berry);
      }
    }
    group.add(bg);
    hidingBushActors.push({ group: bg, x: hb.x, y: by, z: hb.z, shake: 0, cooldown: 0 });
  }

  // ===========================================================================
  // Scenic Waterfalls (With Hidden Walk-In Alcoves Behind the Falling Water!)
  // ===========================================================================
  const waterfallCurtainTex = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#a6f0ff');
    grad.addColorStop(0.5, '#59d0f2');
    grad.addColorStop(1, '#e6fbff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 28; i++) {
      const sx = (i * 19) % 128;
      const sy = (i * 37) % 256;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(sx, sy, 5, 52);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return trackTex(tex);
  })();

  const waterfallCurtainMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: waterfallCurtainTex,
      color: 0xbef4ff,
      roughness: 0.14,
      transparent: true,
      opacity: 0.78,
      clearcoat: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const waterfallFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0fcff,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  const waterfallMossMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x4ca15a, roughness: 0.88 }),
  );
  const waterfallMistPuffs: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];

  for (const wf of WATERFALLS) {
    const wg = new THREE.Group();
    const wy = getTerrainHeight(wf.x, wf.z);
    wg.position.set(wf.x, wy - 0.15, wf.z);
    wg.rotation.y = wf.rotation;

    // Rocky arched bluff framing the secret alcove behind the waterfall curtain
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1.9, 2));
    const leftPillar = new THREE.Mesh(rockGeo, materials.stone);
    leftPillar.scale.set(0.95, 1.9, 1.15);
    leftPillar.position.set(-2.35, 2.3, 0.25);
    leftPillar.castShadow = true;
    leftPillar.receiveShadow = true;

    const rightPillar = new THREE.Mesh(rockGeo, materials.stone);
    rightPillar.scale.set(0.95, 1.9, 1.15);
    rightPillar.position.set(2.35, 2.3, 0.25);
    rightPillar.castShadow = true;
    rightPillar.receiveShadow = true;

    const backWall = new THREE.Mesh(rockGeo, materials.stone);
    backWall.scale.set(2.05, 1.95, 0.85);
    backWall.position.set(0, 2.4, -2.15);
    backWall.castShadow = true;
    backWall.receiveShadow = true;

    const topLedge = new THREE.Mesh(rockGeo, materials.stone);
    topLedge.scale.set(2.35, 0.85, 1.5);
    topLedge.position.set(0, 4.75, -0.35);
    topLedge.castShadow = true;

    const mossCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      waterfallMossMat,
    );
    mossCap.scale.set(1.45, 0.48, 0.95);
    mossCap.position.set(0, 5.1, -0.35);

    // Falling translucent water curtain (walk right through to reach the alcove behind!)
    const curtain = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.15, 4.95, 8, 12)),
      waterfallCurtainMat,
    );
    curtain.position.set(0, 2.45, 1.72);
    curtain.rotation.x = -0.1;

    // Splash pool & bubbling foam at the waterfall base
    const pool = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(2.75, 24)),
      materials.water,
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.2, 3.1);

    const foamGeo = trackGeo(new THREE.SphereGeometry(0.42, 10, 8));
    for (let f = 0; f < 6; f++) {
      const puff = new THREE.Mesh(foamGeo, waterfallFoamMat);
      const px = -1.25 + f * 0.5;
      puff.position.set(px, 0.32, 2.0 + (f % 2) * 0.25);
      puff.scale.set(1.15, 0.65, 1.0);
      wg.add(puff);
      waterfallMistPuffs.push({ mesh: puff, baseY: 0.32, phase: f * 1.1 });
    }

    wg.add(leftPillar, rightPillar, backWall, topLedge, mossCap, curtain, pool);
    group.add(wg);
  }

  // ===========================================================================
  // Giant Hollow Mossy Log Tunnel in Whispering Woods (Smooth thick-walled arch!)
  // ===========================================================================
  {
    const lg = new THREE.Group();
    const ly = getTerrainHeight(HOLLOW_LOG.x, HOLLOW_LOG.z);
    lg.position.set(HOLLOW_LOG.x, ly, HOLLOW_LOG.z);
    lg.rotation.y = HOLLOW_LOG.rotation;

    const barkOuterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x614027,
        roughness: 0.9,
        metalness: 0.02,
      }),
    );
    const barkInnerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x996d44,
        roughness: 0.84,
        metalness: 0.02,
      }),
    );
    const mossyCarpetMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x56a352,
        roughness: 0.92,
      }),
    );
    const shelfCapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4a842,
        roughness: 0.48,
        emissive: 0x703900,
        emissiveIntensity: 0.14,
      }),
    );
    const shelfUnderMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xfff0d4, roughness: 0.72 }),
    );

    // Build a smooth, genuinely thick-walled arched hollow log via ExtrudeGeometry!
    // Cross-section lies in XY (sx = horizontal width, sy = height) and extrudes along +Z,
    // then rotates Y by +PI/2 so the tunnel runs smoothly along local X from -length/2 to +length/2.
    const centerY = 0.56;
    const innerR = HOLLOW_LOG.radius - 0.02; // 1.63m clear inner height/width
    const outerR = HOLLOW_LOG.radius + 0.36; // 2.01m thick solid outer bark
    const aStart = -0.32; // Sunk gently below ground so both walls root into earth
    const aEnd = Math.PI + 0.32;
    const steps = 36;

    const outerShape = new THREE.Shape();
    for (let i = 0; i <= steps; i++) {
      const a = aStart + (i / steps) * (aEnd - aStart);
      // Subtle organic bark ridges without jaggedness
      const barkWave = Math.sin(a * 9) * 0.035 + Math.cos(a * 5) * 0.025;
      const r = outerR + barkWave;
      const sx = Math.cos(a) * r;
      const sy = centerY + Math.sin(a) * r;
      if (i === 0) outerShape.moveTo(sx, sy);
      else outerShape.lineTo(sx, sy);
    }
    for (let i = steps; i >= 0; i--) {
      const a = aStart + (i / steps) * (aEnd - aStart);
      const sx = Math.cos(a) * innerR;
      const sy = centerY + Math.sin(a) * innerR;
      outerShape.lineTo(sx, sy);
    }
    outerShape.closePath();

    const outerGeo = trackGeo(
      new THREE.ExtrudeGeometry(outerShape, {
        depth: HOLLOW_LOG.length - 0.24,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.09,
        bevelSegments: 4,
        curveSegments: 24,
      }),
    );
    outerGeo.translate(0, 0, -(HOLLOW_LOG.length - 0.24) / 2);
    outerGeo.rotateY(Math.PI / 2);

    const logBody = new THREE.Mesh(outerGeo, barkOuterMat);
    logBody.castShadow = true;
    logBody.receiveShadow = true;
    lg.add(logBody);

    // Warm lighter heartwood lining hugging the smooth curved inner tunnel ceiling
    const innerShape = new THREE.Shape();
    const liningThick = 0.05;
    for (let i = 0; i <= 28; i++) {
      const a = aStart + 0.06 + (i / 28) * (aEnd - aStart - 0.12);
      const sx = Math.cos(a) * (innerR + 0.02);
      const sy = centerY + Math.sin(a) * (innerR + 0.02);
      if (i === 0) innerShape.moveTo(sx, sy);
      else innerShape.lineTo(sx, sy);
    }
    for (let i = 28; i >= 0; i--) {
      const a = aStart + 0.06 + (i / 28) * (aEnd - aStart - 0.12);
      const sx = Math.cos(a) * (innerR - liningThick);
      const sy = centerY + Math.sin(a) * (innerR - liningThick);
      innerShape.lineTo(sx, sy);
    }
    innerShape.closePath();

    const innerGeo = trackGeo(
      new THREE.ExtrudeGeometry(innerShape, {
        depth: HOLLOW_LOG.length - 0.18,
        bevelEnabled: false,
      }),
    );
    innerGeo.translate(0, 0, -(HOLLOW_LOG.length - 0.18) / 2);
    innerGeo.rotateY(Math.PI / 2);
    const innerLining = new THREE.Mesh(innerGeo, barkInnerMat);
    innerLining.receiveShadow = true;
    lg.add(innerLining);

    // Soft mossy earth carpet tucked inside the tunnel floor
    const floorStrip = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.42, 1.48, 0.12, 20)),
      mossyCarpetMat,
    );
    floorStrip.scale.set(2.55, 1, 1);
    floorStrip.position.set(0, -0.02, 0);
    floorStrip.receiveShadow = true;
    lg.add(floorStrip);

    // Gnarled tapered root buttresses anchoring the thick outer walls into the forest floor
    const rootGeo = trackGeo(new THREE.CapsuleGeometry(0.24, 1.05, 8, 12));
    [
      [-3.1, 0.35, 1.98, 0.45, 0.25],
      [-0.8, 0.32, 2.02, 0.55, -0.15],
      [2.5, 0.35, 1.98, 0.48, -0.32],
      [-2.6, 0.35, -1.98, -0.46, -0.25],
      [0.4, 0.32, -2.02, -0.52, 0.2],
      [3.0, 0.35, -1.98, -0.45, 0.3],
    ].forEach(([rx, ry, rz, rotX, rotY]) => {
      const root = new THREE.Mesh(rootGeo, barkOuterMat);
      root.position.set(rx, ry, rz);
      root.rotation.set(rotX, rotY, 0);
      root.castShadow = true;
      root.receiveShadow = true;
      lg.add(root);
    });

    // Plush velvety moss pillows draped smoothly along the curved top spine of the log
    const mossGeo = trackGeo(new THREE.SphereGeometry(0.82, 16, 12));
    [
      [-2.5, 2.48, 0.12, 1.35, 0.34, 1.05],
      [-0.7, 2.54, -0.14, 1.5, 0.38, 1.15],
      [1.15, 2.5, 0.18, 1.4, 0.36, 1.05],
      [2.65, 2.46, -0.08, 1.2, 0.32, 0.95],
    ].forEach(([mx, my, mz, sx, sy, sz]) => {
      const m = new THREE.Mesh(mossGeo, waterfallMossMat);
      m.position.set(mx, my, mz);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      m.receiveShadow = true;
      lg.add(m);
    });

    // Rounded storybook shelf mushrooms nestled snugly into the thick outer bark
    const shelfCapGeo = trackGeo(
      new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    );
    const shelfRimGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.22, 0.06, 14));
    [
      [-2.1, 1.25, 1.92, 1.05],
      [-1.7, 1.02, 1.98, 0.72],
      [0.8, 1.52, -1.86, 1.1],
      [1.25, 1.28, -1.94, 0.78],
      [2.3, 1.18, 1.95, 0.95],
      [-0.4, 1.65, 1.78, 0.82],
    ].forEach(([sx, sy, sz, sc]) => {
      const sg = new THREE.Group();
      sg.position.set(sx, sy, sz);
      sg.scale.set(sc * 1.15, sc * 0.65, sc * 0.95);
      const cap = new THREE.Mesh(shelfCapGeo, shelfCapMat);
      cap.castShadow = true;
      const under = new THREE.Mesh(shelfRimGeo, shelfUnderMat);
      under.position.y = -0.01;
      sg.add(cap, under);
      lg.add(sg);
    });

    group.add(lg);
  }

  // Deep Mushroom Grove luminous toadstool ring around (-68, -68)
  const groveGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7ef7b2,
      emissive: 0x26b872,
      emissiveIntensity: 0.85,
      roughness: 0.35,
    }),
  );
  const groveStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0ead6, roughness: 0.84 }));
  const groveStemGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 1.35, 10));
  const groveCapGeo = trackGeo(new THREE.SphereGeometry(0.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const gx = -68 + Math.cos(a) * 4.4;
    const gz = -68 + Math.sin(a) * 4.4;
    const gy = getTerrainHeight(gx, gz);
    const mg = new THREE.Group();
    const st = new THREE.Mesh(groveStemGeo, groveStemMat);
    st.position.y = 0.65;
    const cap = new THREE.Mesh(groveCapGeo, groveGlowMat);
    cap.position.y = 1.25;
    mg.add(st, cap);
    mg.position.set(gx, gy, gz);
    mg.scale.setScalar(0.95 + (i % 3) * 0.28);
    group.add(mg);
  }

  // Warm Village & Regional Path Lanterns
  const pathLanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffebb0,
      emissive: 0xffb347,
      emissiveIntensity: 1.4,
      roughness: 0.25,
    }),
  );
  const lanternPoleGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.3, 10));
  const lanternBulbGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.28));
  [
    [-3.2, 4],
    [3.2, -1],
    [11.0, -12.5],
    [-12, -18],
    [14.0, -40.0],
    [-32, 38],
  ].forEach(([lx, lz]) => {
    const ly = getTerrainHeight(lx, lz);
    const pole = new THREE.Mesh(lanternPoleGeo, materials.woodTimber);
    pole.position.set(lx, ly + 1.15, lz);
    pole.castShadow = true;
    const bulb = new THREE.Mesh(lanternBulbGeo, pathLanternMat);
    bulb.position.set(lx, ly + 2.35, lz);
    group.add(pole, bulb);
  });

  // ---------------------------------------------------------------------------
  // 5. Carrot Garden Beds, Split-Rail Fences, Sunbell, Crystal Arch & Trial Rings
  // ---------------------------------------------------------------------------
  const soilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.96 }));
  const fenceGroup = new THREE.Group();
  for (let row = -1; row <= 1; row++) {
    const bed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.2, 0.32, 1.4)), soilMat);
    const bx = 46;
    const bz = 10 + row * 2.4;
    bed.position.set(bx, getTerrainHeight(bx, bz) + 0.1, bz);
    bed.receiveShadow = true;
    bed.castShadow = true;
    fenceGroup.add(bed);
  }
  const fPostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.095, 0.98, 8));

  const addFenceLine = (pts: Array<[number, number]>) => {
    for (let i = 0; i < pts.length; i++) {
      const [fx, fz] = pts[i];
      const fy = getTerrainHeight(fx, fz);
      const post = new THREE.Mesh(fPostGeo, materials.woodTimber);
      post.position.set(fx, fy + 0.46, fz);
      post.castShadow = true;
      fenceGroup.add(post);

      if (i < pts.length - 1) {
        const [nx, nz] = pts[i + 1];
        const ny = getTerrainHeight(nx, nz);
        const dx = nx - fx;
        const dz = nz - fz;
        const len = Math.hypot(dx, dz);
        const yaw = -Math.atan2(dz, dx);
        const railGeo = trackGeo(new THREE.BoxGeometry(len, 0.095, 0.085));
        [0.36, 0.68].forEach((ry) => {
          const rail = new THREE.Mesh(railGeo, materials.woodPlank);
          rail.position.set((fx + nx) * 0.5, (fy + ny) * 0.5 + ry, (fz + nz) * 0.5);
          rail.rotation.y = yaw;
          rail.castShadow = true;
          fenceGroup.add(rail);
        });
      }
    }
  };

  addFenceLine([
    [42.2, 6.2],
    [45.6, 6.2],
    [49.0, 6.2],
  ]);
  addFenceLine([
    [9.0, 2.8],
    [12.5, 2.5],
    [16.0, 2.1],
  ]);
  addFenceLine([
    [39.5, -10.5],
    [43.0, -10.2],
    [46.5, -9.8],
  ]);
  group.add(fenceGroup);

  // Overlook Sunbell at Buttercup Hill Overlook (x=66, z=24)
  const bellPostY = getTerrainHeight(66, 24);
  const bellFrame = new THREE.Group();
  bellFrame.position.set(66, bellPostY, 24);
  const bellPillar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 2.5, 10)),
    materials.woodTimber,
  );
  bellPillar.position.set(-0.7, 1.25, 0);
  const bellArm = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.4, 0.14, 0.14)),
    materials.woodTimber,
  );
  bellArm.position.set(0, 2.45, 0);
  const sunbell = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.32, 0.45, 18)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffd24a, metalness: 0.85, roughness: 0.22 })),
  );
  sunbell.position.set(0.3, 2.1, 0);
  bellFrame.add(bellPillar, bellArm, sunbell);
  group.add(bellFrame);

  // Brook Wish Sparkle Ring visual
  brookWishVisual = new THREE.Group();
  const wishRingMesh = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.1, 1.4, 28)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffe478,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      }),
    ),
  );
  wishRingMesh.rotation.x = -Math.PI / 2;
  brookWishVisual.add(wishRingMesh);
  brookWishVisual.position.set(BRIDGE_X, getTerrainHeight(BRIDGE_X - 5.5, BRIDGE_Z) - 0.22, BRIDGE_Z);
  brookWishVisual.visible = false;
  group.add(brookWishVisual);

  // Whispering Woods Fairy Toadstool Magic Ring visual (complete glowing fairy circle with mini toadstools!)
  woodsRingVisual = new THREE.Group();
  const woodsMagicRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(2.1, 2.55, 32)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x6ef79c,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      }),
    ),
  );
  woodsMagicRing.rotation.x = -Math.PI / 2;
  woodsMagicRing.position.y = 0.04;
  woodsRingVisual.add(woodsMagicRing);
  const fairyStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef5df, roughness: 0.8 }));
  const fairyCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4ef08d,
      emissive: 0x16a34a,
      emissiveIntensity: 0.55,
      roughness: 0.45,
    }),
  );
  for (let fi = 0; fi < 10; fi++) {
    const fa = (fi / 10) * Math.PI * 2;
    const fx = Math.cos(fa) * 2.35;
    const fz = Math.sin(fa) * 2.35;
    const fStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 0.24, 7)), fairyStemMat);
    fStem.position.set(fx, 0.14, fz);
    const fCap = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.18, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      fairyCapMat,
    );
    fCap.position.set(fx, 0.24, fz);
    woodsRingVisual.add(fStem, fCap);
  }
  woodsRingVisual.position.set(-36, getTerrainHeight(-36, -50) + 0.08, -50);
  woodsRingVisual.visible = false;
  group.add(woodsRingVisual);

  // ---------------------------------------------------------------------------
  // Sculpted Starlight Ridge Crystal Archway (replaces raw octahedron diamonds!)
  // ---------------------------------------------------------------------------
  const ridgeArchGroup = new THREE.Group();
  const ridgeArchY = getTerrainHeight(RIDGE_CRYSTAL_ARCH_POS.x, RIDGE_CRYSTAL_ARCH_POS.z);
  ridgeArchGroup.position.set(RIDGE_CRYSTAL_ARCH_POS.x, ridgeArchY, RIDGE_CRYSTAL_ARCH_POS.z);
  ridgeArchGroup.rotation.y = 0.6;

  const ridgeStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f94b0,
      map: materials.stone.map,
      roughness: 0.88,
    }),
  );
  const ridgeMossCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x5c8f6e,
      roughness: 0.92,
    }),
  );
  const ridgeCrystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc2a3ff,
      emissive: 0x7a42e6,
      emissiveIntensity: 0.5,
      roughness: 0.18,
      metalness: 0.15,
    }),
  );
  const ridgeGoldHaloMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffdf78,
      emissive: 0xd99b26,
      emissiveIntensity: 0.45,
      roughness: 0.28,
      metalness: 0.65,
    }),
  );

  // Carved stone plinths + sweeping alpine stone arch frame
  const hexPrismGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 1.0, 6));
  const hexTipGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.34, 6));

  const buildCrystalCluster = (scale = 1) => {
    const cg = new THREE.Group();
    const spires: Array<[number, number, number, number, number]> = [
      [0, 0, 0.95, 0, 0],
      [-0.24, 0.14, 0.68, 0.26, 0.22],
      [0.24, -0.1, 0.64, -0.24, -0.18],
      [0.06, 0.22, 0.52, -0.16, 0.28],
    ];
    for (const [sx, sz, h, rz, rx] of spires) {
      const spire = new THREE.Group();
      const shaft = new THREE.Mesh(hexPrismGeo, ridgeCrystalMat);
      shaft.scale.set(scale, h * scale, scale);
      shaft.position.y = h * scale * 0.5;
      shaft.castShadow = true;
      const tip = new THREE.Mesh(hexTipGeo, ridgeCrystalMat);
      tip.scale.set(scale, scale, scale);
      tip.position.y = h * scale + 0.17 * scale;
      spire.add(shaft, tip);
      spire.position.set(sx * scale, 0, sz * scale);
      spire.rotation.set(rx, 0, rz);
      cg.add(spire);
    }
    return cg;
  };

  [-1.95, 1.95].forEach((px) => {
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.82, 1.02, 0.72, 10)), ridgeStoneMat);
    base.position.set(px, 0.36, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.5, 0.62, 2.5, 10)), ridgeStoneMat);
    col.position.set(px, 1.85, 0);
    col.castShadow = true;
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.72, 0.56, 0.35, 10)), ridgeMossCapMat);
    cap.position.set(px, 3.15, 0);
    ridgeArchGroup.add(base, col, cap);

    // Lush quartz crystal cluster blooming from each mossy pillar base
    const sideCluster = buildCrystalCluster(1.25);
    sideCluster.position.set(px * 1.18, 0.45, 0.25);
    ridgeArchGroup.add(sideCluster);
  });

  // Sweeping semicircular stone arch connecting the two pillars
  const archRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.95, 0.36, 10, 24, Math.PI)),
    ridgeStoneMat,
  );
  archRing.position.set(0, 3.15, 0);
  archRing.castShadow = true;
  ridgeArchGroup.add(archRing);

  // Floating luminous Starlight Orb + spinning golden astrolabe ring inside the arch
  const ridgeOrbGroup = new THREE.Group();
  ridgeOrbGroup.position.set(0, 3.35, 0);
  const topOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 20, 16)), ridgeCrystalMat);
  const goldenHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.86, 0.06, 10, 28)), ridgeGoldHaloMat);
  const innerHalo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.66, 0.04, 8, 24)), ridgeGoldHaloMat);
  innerHalo.rotation.x = Math.PI * 0.4;
  ridgeOrbGroup.add(topOrb, goldenHalo, innerHalo);
  ridgeArchGroup.add(ridgeOrbGroup);

  // Cozy trail sign beside the arch so players know it's the Starlight Crystal Arch!
  const archSignPost = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.45, 8)),
    materials.woodTimber,
  );
  archSignPost.position.set(2.85, 0.72, 1.15);
  const archPlaque = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.65, 0.58, 0.1)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: createSignLabelTexture('STARLIGHT ARCH', '#4a3285'),
        roughness: 0.7,
      }),
    ),
  );
  archPlaque.position.set(2.85, 1.38, 1.15);
  archPlaque.rotation.y = -0.25;
  ridgeArchGroup.add(archSignPost, archPlaque);
  group.add(ridgeArchGroup);

  let crystalChimePulse = 0;
  let crystalQuestActive = false;

  // ---------------------------------------------------------------------------
  // Signature Regional Landmarks & Props (differentiate every biome visually!)
  // ---------------------------------------------------------------------------
  // 1. BUTTERCUP MEADOWS: Charming Red Barn & Silo + Golden Hay Bales + Giant Sunflowers
  const barnGroup = new THREE.Group();
  const barnY = getTerrainHeight(MEADOW_BARN_POS.x, MEADOW_BARN_POS.z);
  barnGroup.position.set(MEADOW_BARN_POS.x, barnY, MEADOW_BARN_POS.z);
  barnGroup.rotation.y = -0.55;
  const barnRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc24338, roughness: 0.78 }));
  const barnTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.82 }));
  const barnRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x614434, roughness: 0.85 }));
  const hayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe6be53, roughness: 0.92 }));

  const barnFoundation = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.25, 2.8, 5.85)),
    materials.stone,
  );
  barnFoundation.position.y = -1.2;
  barnFoundation.receiveShadow = true;
  const barnBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 4.4, 5.4)), barnRedMat);
  barnBody.position.y = 2.2;
  barnBody.castShadow = true;
  barnBody.receiveShadow = true;
  const barnRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(5.5, 2.8, 4)), barnRoofMat);
  barnRoof.position.y = 5.6;
  barnRoof.rotation.y = Math.PI * 0.25;
  barnRoof.scale.set(1.1, 1, 0.92);
  barnRoof.castShadow = true;
  // White cross-brace barn doors
  const barnDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 2.7, 0.16)), barnRedMat);
  barnDoor.position.set(0, 1.35, 2.72);
  const doorFrameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.65, 0.22, 0.22)), barnTrimMat);
  doorFrameTop.position.set(0, 2.7, 2.74);
  const doorCrossA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.18, 0.22)), barnTrimMat);
  doorCrossA.position.set(0, 1.35, 2.76);
  doorCrossA.rotation.z = 0.72;
  const doorCrossB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.5, 0.18, 0.22)), barnTrimMat);
  doorCrossB.position.set(0, 1.35, 2.76);
  doorCrossB.rotation.z = -0.72;
  // Cylindrical wooden farm silo beside barn + deep stone base
  const siloFoundation = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.95, 2.15, 2.8, 16)),
    materials.stone,
  );
  siloFoundation.position.set(5.1, -1.2, -1.6);
  const siloBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.85, 7.2, 16)), barnTrimMat);
  siloBody.position.set(5.1, 3.6, -1.6);
  siloBody.castShadow = true;
  const siloDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.8, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    barnRedMat,
  );
  siloDome.position.set(5.1, 7.1, -1.6);
  // Warm Welcome Mat & Glowing Lantern over the openable Red Barn doors
  const barnWelcomeMat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 0.06, 1.15)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.85 })),
  );
  barnWelcomeMat.position.set(0, 0.04, 3.65);
  const barnLantern = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.24, 10, 8)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff0a8,
        emissive: 0xffb336,
        emissiveIntensity: 1.25,
      }),
    ),
  );
  barnLantern.position.set(0, 3.35, 2.95);
  const barnSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.6, 0.62, 0.1)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: trackTex(createSignLabelTexture('BUTTERCUP BARN', 'Step Inside!')),
        roughness: 0.55,
      }),
    ),
  );
  barnSign.position.set(0, 4.05, 2.8);
  barnGroup.add(
    barnFoundation,
    barnBody,
    barnRoof,
    barnDoor,
    doorFrameTop,
    doorCrossA,
    doorCrossB,
    siloFoundation,
    siloBody,
    siloDome,
    barnWelcomeMat,
    barnLantern,
    barnSign,
  );
  group.add(barnGroup);

  // Detailed Rolled Golden Hay Bales with twine bands & textured straw caps across Buttercup Meadows
  const hayTwineMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f5b28, roughness: 0.88 }));
  const hayCoreMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc99c38, roughness: 0.94 }));
  const hayGeo = trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 1.45, 16));
  hayGeo.rotateZ(Math.PI * 0.5);
  const hayBandGeo = trackGeo(new THREE.CylinderGeometry(0.975, 0.975, 0.09, 16));
  hayBandGeo.rotateZ(Math.PI * 0.5);
  const hayCoreGeo = trackGeo(new THREE.CylinderGeometry(0.52, 0.52, 1.48, 12));
  hayCoreGeo.rotateZ(Math.PI * 0.5);
  for (const [hx, hz, rot] of MEADOW_HAY_COORDS) {
    const baleG = new THREE.Group();
    const bale = new THREE.Mesh(hayGeo, hayMat);
    bale.castShadow = true;
    bale.receiveShadow = true;
    const bandL = new THREE.Mesh(hayBandGeo, hayTwineMat);
    bandL.position.x = -0.44;
    const bandR = new THREE.Mesh(hayBandGeo, hayTwineMat);
    bandR.position.x = 0.44;
    const core = new THREE.Mesh(hayCoreGeo, hayCoreMat);
    baleG.add(bale, bandL, bandR, core);
    baleG.position.set(hx, getTerrainHeight(hx, hz) + 0.88, hz);
    baleG.rotation.y = rot;
    group.add(baleG);
  }

  // Sculpted Multi-Petal Sunflowers with Stalk Leaves that sway in wind & bend when touched!
  const sunStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x458e38, roughness: 0.82 }));
  const sunLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x55a844, roughness: 0.8 }));
  const sunPetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffd126, roughness: 0.52 }));
  const sunPetalOuterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7a81b, roughness: 0.58 }));
  const sunCenterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x542f16, roughness: 0.92 }));
  const sunStemGeo = trackGeo(new THREE.CylinderGeometry(0.055, 0.085, 2.05, 7));
  const sunLeafGeo = trackGeo(new THREE.SphereGeometry(0.24, 8, 6));
  sunLeafGeo.scale(1.5, 0.25, 0.72);
  const sunPetalGeo = trackGeo(new THREE.SphereGeometry(0.14, 7, 5));
  sunPetalGeo.scale(0.62, 1.65, 0.28);
  const sunCoreGeo = trackGeo(new THREE.SphereGeometry(0.29, 12, 10));
  sunCoreGeo.scale(1, 1, 0.45);
  const sunflowerSpots: Array<[number, number]> = [
    [42, 16], [44, 18], [50, 22], [58, 14], [62, 28], [68, 18], [75, 24],
    [80, 44], [88, 42], [94, 24], [64, 44], [52, 54], [76, 60], [102, 48],
    [110, 14], [114, 24], [122, 18], [126, 30], [104, 34], [90, 62],
  ];
  const sunflowerActors: Array<{
    group: THREE.Group;
    x: number;
    z: number;
    baseRotY: number;
    phase: number;
    bendX: number;
    bendZ: number;
  }> = [];
  for (let si = 0; si < sunflowerSpots.length; si++) {
    const [sx, sz] = sunflowerSpots[si];
    const sf = new THREE.Group();
    const stem = new THREE.Mesh(sunStemGeo, sunStemMat);
    stem.position.y = 1.02;
    stem.castShadow = true;
    const leafL = new THREE.Mesh(sunLeafGeo, sunLeafMat);
    leafL.position.set(-0.24, 0.85, 0);
    leafL.rotation.z = 0.42;
    const leafR = new THREE.Mesh(sunLeafGeo, sunLeafMat);
    leafR.position.set(0.24, 1.24, 0.05);
    leafR.rotation.z = -0.38;
    const flowerHead = new THREE.Group();
    flowerHead.position.set(0, 2.08, 0.06);
    flowerHead.rotation.x = 0.22;
    const core = new THREE.Mesh(sunCoreGeo, sunCenterMat);
    flowerHead.add(core);
    for (let pi = 0; pi < 12; pi++) {
      const pa = (pi / 12) * Math.PI * 2;
      const petal = new THREE.Mesh(sunPetalGeo, pi % 2 === 0 ? sunPetalMat : sunPetalOuterMat);
      petal.position.set(Math.cos(pa) * 0.36, Math.sin(pa) * 0.36, pi % 2 === 0 ? 0.01 : -0.04);
      petal.rotation.z = pa - Math.PI * 0.5;
      flowerHead.add(petal);
    }
    sf.add(stem, leafL, leafR, flowerHead);
    sf.position.set(sx, getTerrainHeight(sx, sz), sz);
    const baseRotY = Math.sin(sx * 0.5 + sz * 0.3) * 1.6;
    sf.rotation.y = baseRotY;
    const sc = 0.92 + (si % 4) * 0.08;
    sf.scale.setScalar(sc);
    group.add(sf);
    sunflowerActors.push({ group: sf, x: sx, z: sz, baseRotY, phase: si * 0.75, bendX: 0, bendZ: 0 });
  }

  // Adorable Animated Farm Animals in Buttercup Meadows (Cows, Sheep, Chickens, Piglet!)
  const cowWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfbf8f0, roughness: 0.78 }));
  const cowSpotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2c25, roughness: 0.82 }));
  const pinkSnoutMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4a5b5, roughness: 0.65 }));
  const sheepWoolMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.95 }));
  const chickBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.7 }));
  const combRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.55 }));
  const heartMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff5a8a,
      emissive: 0xe11d48,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    }),
  );
  const farmAnimalActors: Array<{
    id: string;
    kind: string;
    group: THREE.Group;
    head: THREE.Object3D;
    heart: THREE.Mesh;
    baseY: number;
    phase: number;
    happyTimer: number;
    ridden?: boolean;
    stridePhase?: number;
    horseLegs?: THREE.Group[];
    horseTail?: THREE.Object3D;
  }> = [];
  // Shared plush storybook eye/hoof/horn/bell materials for realistic adorable farm animals
  const animalEyeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x171412, roughness: 0.14, metalness: 0.12 }));
  const animalGlintMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const animalHoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d2420, roughness: 0.65 }));
  const animalHornMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0deb4, roughness: 0.55 }));
  const animalBellMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c442, roughness: 0.25, metalness: 0.82 }));
  const animalCollarMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd84654, roughness: 0.65 }));
  const animalBeakMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59c24, roughness: 0.55 }));
  const sheepFaceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x45352d, roughness: 0.78 }));
  const pigDarkPinkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe88ca0, roughness: 0.62 }));
  const saddleLeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3018, roughness: 0.68 }));
  const saddleBlanketMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc93b42, roughness: 0.82 }));

  const addPlushEyes = (parent: THREE.Group, xOff: number, y: number, z: number, r = 0.055) => {
    [-xOff, xOff].forEach((ex) => {
      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r, 12, 10)), animalEyeMat);
      eye.position.set(ex, y, z);
      const glint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r * 0.36, 8, 8)), animalGlintMat);
      glint.position.set(ex + (ex < 0 ? r * 0.22 : -r * 0.22), y + r * 0.28, z + r * 0.78);
      parent.add(eye, glint);
    });
  };

  FARM_ANIMALS.forEach((fa, idx) => {
    const ag = new THREE.Group();
    const headPivot = new THREE.Group();
    let horseLegs: THREE.Group[] | undefined;
    let horseTail: THREE.Object3D | undefined;
    if (fa.kind === 'cow') {
      // Plush rounded storybook dairy cow (soft capsule body, organic spots, horns, floppy ears, pink muzzle, cowbell & tufted tail!)
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.46, 0.74, 12, 20)), cowWhiteMat);
      body.rotation.x = Math.PI / 2;
      body.scale.set(1.06, 1.0, 0.96);
      body.position.set(0, 0.94, 0);
      body.castShadow = true;
      ag.add(body);

      // Organic contoured dairy spots hugging the rounded flank
      [
        [-0.39, 1.02, -0.18, 0.24, 0.22, 0.34],
        [0.39, 0.96, 0.14, 0.22, 0.26, 0.32],
        [0.05, 1.24, -0.34, 0.3, 0.16, 0.28],
        [-0.34, 0.94, 0.42, 0.18, 0.18, 0.2],
      ].forEach(([sx, sy, sz, rx, ry, rz]) => {
        const sp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1, 14, 10)), cowSpotMat);
        sp.scale.set(rx, ry, rz);
        sp.position.set(sx, sy, sz);
        ag.add(sp);
      });

      // Soft pink udder tucked underneath
      const udder = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 12, 10)), pinkSnoutMat);
      udder.position.set(0, 0.56, -0.34);
      ag.add(udder);

      // 4 Tapered legs with distinct dark hooves
      [[-0.31, -0.44], [0.31, -0.44], [-0.31, 0.44], [0.31, 0.44]].forEach(([lx, lz], li) => {
        const leg = new THREE.Mesh(
          trackGeo(new THREE.CapsuleGeometry(0.095, 0.44, 8, 12)),
          li % 2 === 0 ? cowWhiteMat : cowSpotMat,
        );
        leg.position.set(lx, 0.34, lz);
        leg.castShadow = true;
        const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.115, 0.12, 12)), animalHoofMat);
        hoof.position.set(lx, 0.06, lz);
        ag.add(leg, hoof);
      });

      // Swishing tail with dark tufted tip
      const tailStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.024, 0.52, 8)), cowWhiteMat);
      tailStem.position.set(0, 0.82, -0.84);
      tailStem.rotation.x = -0.36;
      const tailTuft = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 10, 8)), cowSpotMat);
      tailTuft.scale.set(0.85, 1.35, 0.85);
      tailTuft.position.set(0, 0.55, -0.96);
      ag.add(tailStem, tailTuft);

      // Red leather collar & brass cowbell
      const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 18)), animalCollarMat);
      collar.position.set(0, 1.05, 0.66);
      collar.rotation.x = 0.45;
      const bell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.11, 0.16, 10)), animalBellMat);
      bell.position.set(0, 0.72, 0.82);
      ag.add(collar, bell);

      // Sculpted plush head, rosy muzzle with nostrils, floppy ears, cream horns & glossy eyes!
      headPivot.position.set(0, 1.12, 0.78);
      const neck = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 14, 12)), cowWhiteMat);
      neck.position.set(0, -0.02, -0.04);
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.36, 18, 14)), cowWhiteMat);
      head.scale.set(0.96, 1.02, 1.12);
      head.position.set(0, 0.08, 0.24);
      head.castShadow = true;
      const foreheadSpot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), cowSpotMat);
      foreheadSpot.position.set(-0.14, 0.2, 0.34);
      const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.26, 16, 12)), pinkSnoutMat);
      snout.scale.set(1.18, 0.72, 0.78);
      snout.position.set(0, -0.04, 0.56);
      [-0.1, 0.1].forEach((nx) => {
        const nostril = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), animalHoofMat);
        nostril.position.set(nx, -0.02, 0.74);
        headPivot.add(nostril);
      });
      // Curved cream horns & plush drooping ears
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.24, 10)), animalHornMat);
        horn.position.set(side * 0.22, 0.38, 0.22);
        horn.rotation.set(-0.18, 0, -side * 0.42);
        const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 12, 10)), cowSpotMat);
        ear.scale.set(1.4, 0.62, 0.52);
        ear.position.set(side * 0.39, 0.2, 0.2);
        ear.rotation.z = -side * 0.35;
        headPivot.add(horn, ear);
      });
      addPlushEyes(headPivot, 0.19, 0.16, 0.52, 0.062);
      headPivot.add(neck, head, foreheadSpot, snout);
      ag.add(headPivot);
    } else if (fa.kind === 'sheep') {
      // Fluffy multi-puff storybook cloud sheep (overlapping fleece puffs, velvety brown face, drooping ears, glossy eyes & puff tail!)
      const fleecePuffs: Array<[number, number, number, number]> = [
        [0, 0.78, 0, 0.48],
        [0, 0.84, 0.32, 0.4],
        [0, 0.82, -0.34, 0.42],
        [-0.3, 0.8, 0.12, 0.35],
        [0.3, 0.8, 0.12, 0.35],
        [-0.28, 0.78, -0.18, 0.34],
        [0.28, 0.78, -0.18, 0.34],
        [0, 1.06, -0.04, 0.36],
        [0, 0.64, 0.02, 0.38],
      ];
      fleecePuffs.forEach(([px, py, pz, pr]) => {
        const puff = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(pr, 16, 12)), sheepWoolMat);
        puff.position.set(px, py, pz);
        puff.castShadow = true;
        ag.add(puff);
      });
      const puffTail = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), sheepWoolMat);
      puffTail.position.set(0, 0.74, -0.74);
      ag.add(puffTail);

      [[-0.24, -0.3], [0.24, -0.3], [-0.24, 0.3], [0.24, 0.3]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.072, 0.3, 8, 10)), sheepFaceMat);
        leg.position.set(lx, 0.25, lz);
        leg.castShadow = true;
        const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.085, 0.09, 10)), animalHoofMat);
        hoof.position.set(lx, 0.045, lz);
        ag.add(leg, hoof);
      });

      headPivot.position.set(0, 0.9, 0.64);
      const face = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 18, 14)), sheepFaceMat);
      face.scale.set(0.92, 0.96, 1.18);
      face.position.set(0, -0.02, 0.16);
      face.castShadow = true;
      // Fluffy wool forehead crown tuft!
      const woolTuft = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 14, 10)), sheepWoolMat);
      woolTuft.scale.set(1.12, 0.72, 0.92);
      woolTuft.position.set(0, 0.2, 0.1);
      // Soft pink nose button & velvety floppy ears
      const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), pinkSnoutMat);
      nose.scale.set(1.2, 0.8, 0.7);
      nose.position.set(0, -0.07, 0.46);
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 12, 10)), sheepFaceMat);
        ear.scale.set(1.35, 0.55, 0.48);
        ear.position.set(side * 0.29, 0.05, 0.1);
        ear.rotation.z = -side * 0.48;
        headPivot.add(ear);
      });
      addPlushEyes(headPivot, 0.14, 0.06, 0.39, 0.052);
      headPivot.add(face, woolTuft, nose);
      ag.add(headPivot);
    } else if (fa.kind === 'pig') {
      // Plump rosy storybook piglet (rounded body, 4 trotter legs, flat disc snout with nostrils, perky folded ears, glossy eyes & curly tail!)
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.4, 0.52, 12, 18)), pinkSnoutMat);
      body.rotation.x = Math.PI * 0.5;
      body.scale.set(1.06, 1.0, 0.96);
      body.position.set(0, 0.56, 0);
      body.castShadow = true;
      ag.add(body);

      [[-0.23, -0.28], [0.23, -0.28], [-0.23, 0.28], [0.23, 0.28]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.075, 0.2, 8, 10)), pinkSnoutMat);
        leg.position.set(lx, 0.2, lz);
        const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.076, 0.085, 0.08, 10)), animalHoofMat);
        hoof.position.set(lx, 0.04, lz);
        ag.add(leg, hoof);
      });

      // Cute spiral pig tail
      const tail = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.095, 0.028, 8, 14, Math.PI * 1.65)), pigDarkPinkMat);
      tail.position.set(0, 0.62, -0.66);
      tail.rotation.y = Math.PI / 2;
      ag.add(tail);

      headPivot.position.set(0, 0.66, 0.52);
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 18, 14)), pinkSnoutMat);
      head.position.set(0, 0, 0.08);
      head.castShadow = true;
      const snout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.135, 0.145, 0.14, 16)), pigDarkPinkMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.37);
      [-0.048, 0.048].forEach((nx) => {
        const n = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025, 8, 8)), animalHoofMat);
        n.position.set(nx, -0.05, 0.44);
        headPivot.add(n);
      });
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), pigDarkPinkMat);
        ear.scale.set(0.95, 1.1, 0.4);
        ear.position.set(side * 0.22, 0.24, 0.06);
        ear.rotation.set(0.38, side * 0.25, -side * 0.32);
        headPivot.add(ear);
      });
      addPlushEyes(headPivot, 0.14, 0.08, 0.33, 0.048);
      headPivot.add(head, snout);
      ag.add(headPivot);
    } else if (fa.kind === 'horse') {
      // Rideable Storybook Buttercup Pony / Shire Horse (rich chestnut coat, saddle & blanket, animated galloping legs, flowing mane & tail!)
      const horseCoatMat = trackMat(
        new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x9c5a32 : 0x6b3a1f, roughness: 0.78 }),
      );
      const horseManeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.88 }));
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.46, 0.92, 12, 18)), horseCoatMat);
      body.rotation.x = Math.PI / 2;
      body.scale.set(0.95, 1.0, 1.02);
      body.position.set(0, 1.18, 0);
      body.castShadow = true;
      ag.add(body);

      // Cozy red saddle blanket + sculpted brown leather riding saddle + brass stirrups
      const blanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.38, 0.72)), saddleBlanketMat);
      blanket.position.set(0, 1.44, -0.04);
      const saddleSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.14, 0.56)), saddleLeatherMat);
      saddleSeat.position.set(0, 1.65, -0.04);
      const saddlePommel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), saddleLeatherMat);
      saddlePommel.scale.set(1.4, 0.9, 0.65);
      saddlePommel.position.set(0, 1.72, 0.22);
      const saddleCantle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 10, 8)), saddleLeatherMat);
      saddleCantle.scale.set(1.5, 0.9, 0.65);
      saddleCantle.position.set(0, 1.73, -0.3);
      ag.add(blanket, saddleSeat, saddlePommel, saddleCantle);
      [-0.48, 0.48].forEach((sx) => {
        const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.48, 0.05)), saddleLeatherMat);
        strap.position.set(sx, 1.24, 0.02);
        const stirrup = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.018, 6, 12)), animalBellMat);
        stirrup.position.set(sx, 0.98, 0.02);
        ag.add(strap, stirrup);
      });

      // 4 Articulated hip-pivoted horse legs for smooth trotting/galloping!
      horseLegs = [];
      [[-0.27, 0.52], [0.27, 0.52], [-0.27, -0.52], [0.27, -0.52]].forEach(([lx, lz]) => {
        const legPivot = new THREE.Group();
        legPivot.position.set(lx, 0.92, lz);
        const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.085, 0.68, 8, 10)), horseCoatMat);
        leg.position.set(0, -0.44, 0);
        leg.castShadow = true;
        const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.11, 0.14, 10)), animalHoofMat);
        hoof.position.set(0, -0.85, 0);
        legPivot.add(leg, hoof);
        ag.add(legPivot);
        horseLegs!.push(legPivot);
      });

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 1.22, -0.82);
      const tail = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.11, 0.66, 8, 10)), horseManeMat);
      tail.position.set(0, -0.3, -0.14);
      tail.rotation.x = -0.32;
      tailPivot.add(tail);
      ag.add(tailPivot);
      horseTail = tailPivot;

      headPivot.position.set(0, 1.48, 0.72);
      const neck = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.24, 0.48, 10, 12)), horseCoatMat);
      neck.position.set(0, 0.12, 0.08);
      neck.rotation.x = 0.42;
      const mane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.62, 0.18)), horseManeMat);
      mane.position.set(0, 0.24, -0.06);
      mane.rotation.x = 0.4;
      const head = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.22, 0.42, 10, 14)), horseCoatMat);
      head.rotation.x = Math.PI * 0.42;
      head.position.set(0, 0.42, 0.34);
      head.castShadow = true;
      const blaze = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.08, 0.38)), cowWhiteMat);
      blaze.position.set(0, 0.54, 0.42);
      blaze.rotation.x = 0.26;
      const bridle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.022, 6, 14)), saddleLeatherMat);
      bridle.position.set(0, 0.37, 0.52);
      bridle.rotation.x = Math.PI * 0.42;
      const muzzle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 12, 10)), cowWhiteMat);
      muzzle.scale.set(0.95, 0.85, 1.0);
      muzzle.position.set(0, 0.34, 0.66);
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.065, 0.22, 8)), horseCoatMat);
        ear.position.set(side * 0.14, 0.66, 0.22);
        ear.rotation.z = -side * 0.16;
        headPivot.add(ear);
      });
      addPlushEyes(headPivot, 0.16, 0.48, 0.44, 0.052);
      headPivot.add(neck, mane, head, blaze, bridle, muzzle);
      ag.add(headPivot);
    } else if (fa.kind === 'goat') {
      // Friendly Buttercup Farm Goat (ivory coat, swept horns, goatee beard, brass collar bell & perky tail!)
      const goatMat = trackMat(new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0xf2ead9 : 0xdccbb2, roughness: 0.86 }));
      const body = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.32, 0.52, 10, 14)), goatMat);
      body.rotation.x = Math.PI / 2;
      body.position.set(0, 0.72, 0);
      body.castShadow = true;
      ag.add(body);

      [[-0.2, -0.28], [0.2, -0.28], [-0.2, 0.28], [0.2, 0.28]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.062, 0.34, 6, 8)), goatMat);
        leg.position.set(lx, 0.28, lz);
        const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 0.08, 8)), animalHoofMat);
        hoof.position.set(lx, 0.04, lz);
        ag.add(leg, hoof);
      });
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.22, 8)), goatMat);
      tail.position.set(0, 0.88, -0.58);
      tail.rotation.x = -0.55;
      const bell = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.12, 8)), animalBellMat);
      bell.position.set(0, 0.66, 0.48);
      ag.add(tail, bell);

      headPivot.position.set(0, 0.96, 0.48);
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 14, 12)), goatMat);
      head.scale.set(0.86, 0.92, 1.24);
      head.position.set(0, 0.04, 0.16);
      const beard = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.22, 8)), goatMat);
      beard.rotation.x = Math.PI;
      beard.position.set(0, -0.18, 0.32);
      [-1, 1].forEach((side) => {
        const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.045, 0.28, 8)), animalHornMat);
        horn.position.set(side * 0.12, 0.26, 0.06);
        horn.rotation.set(-0.52, 0, -side * 0.24);
        const ear = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.09, 8, 8)), goatMat);
        ear.scale.set(1.4, 0.48, 0.48);
        ear.position.set(side * 0.24, 0.08, 0.08);
        ear.rotation.z = -side * 0.3;
        headPivot.add(horn, ear);
      });
      addPlushEyes(headPivot, 0.13, 0.09, 0.34, 0.044);
      headPivot.add(head, beard);
      ag.add(headPivot);
    } else if (fa.kind === 'duck') {
      // Plump Sunny Farm Duck (creamy white or golden duckling feathers, flat orange bill, webbed feet & upturned tail!)
      const duckMat = idx % 2 === 0 ? cowWhiteMat : chickBodyMat;
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.27, 14, 12)), duckMat);
      body.scale.set(0.92, 0.78, 1.32);
      body.position.set(0, 0.3, 0);
      body.castShadow = true;
      const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.22, 8)), duckMat);
      tail.position.set(0, 0.42, -0.34);
      tail.rotation.x = -0.82;
      ag.add(body, tail);
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 10, 8)), duckMat);
        wing.scale.set(0.38, 0.72, 1.25);
        wing.position.set(side * 0.24, 0.32, -0.02);
        ag.add(wing);
      });
      [-0.09, 0.09].forEach((lx) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.14, 6)), animalBeakMat);
        leg.position.set(lx, 0.08, 0.02);
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.024, 0.15)), animalBeakMat);
        foot.position.set(lx, 0.014, 0.06);
        ag.add(leg, foot);
      });
      headPivot.position.set(0, 0.54, 0.22);
      const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 10)), duckMat);
      neck.position.set(0, -0.1, -0.02);
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 14, 12)), duckMat);
      head.castShadow = true;
      const bill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.055, 0.18)), animalBeakMat);
      bill.position.set(0, -0.03, 0.2);
      addPlushEyes(headPivot, 0.1, 0.04, 0.11, 0.032);
      headPivot.add(neck, head, bill);
      ag.add(headPivot);
    } else {
      // Plump storybook hen/chick (rounded body, folded wings, tail feathers, sculpted beak, scalloped red comb, wattle & orange feet!)
      const featherMat = idx % 2 === 0 ? cowWhiteMat : chickBodyMat;
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 16, 12)), featherMat);
      body.scale.set(0.94, 0.92, 1.24);
      body.position.set(0, 0.36, 0);
      body.castShadow = true;
      ag.add(body);

      // Folded side wings & fluffy fanned tail feathers
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), featherMat);
        wing.scale.set(0.42, 0.85, 1.25);
        wing.position.set(side * 0.25, 0.36, -0.02);
        ag.add(wing);
      });
      for (let t = -1; t <= 1; t++) {
        const tf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), featherMat);
        tf.scale.set(0.55, 1.35, 0.65);
        tf.position.set(t * 0.08, 0.48, -0.32);
        tf.rotation.x = -0.45;
        ag.add(tf);
      }
      // Little orange legs & feet
      [-0.09, 0.09].forEach((lx) => {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 6)), animalBeakMat);
        leg.position.set(lx, 0.09, 0.02);
        const foot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.028, 0.12)), animalBeakMat);
        foot.position.set(lx, 0.015, 0.05);
        ag.add(leg, foot);
      });

      headPivot.position.set(0, 0.54, 0.24);
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 14, 12)), featherMat);
      head.castShadow = true;
      const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.14, 8)), animalBeakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, -0.02, 0.2);
      const wattle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 8, 8)), combRedMat);
      wattle.position.set(0, -0.09, 0.14);
      // 3-lobe scalloped red comb
      [-0.05, 0, 0.05].forEach((cz, ci) => {
        const lobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055 - ci * 0.006, 8, 8)), combRedMat);
        lobe.position.set(0, 0.17 - ci * 0.012, 0.04 - ci * 0.065);
        headPivot.add(lobe);
      });
      addPlushEyes(headPivot, 0.11, 0.04, 0.11, 0.032);
      headPivot.add(head, beak, wattle);
      ag.add(headPivot);
    }
    const heart = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.22, 0)), heartMat);
    heart.position.set(0, fa.kind === 'cow' || fa.kind === 'horse' ? 2.35 : 1.55, 0);
    heart.visible = false;
    ag.add(heart);

    // Guarantee farm animals never overlap barns, hay bales, village projects, rocks, or water
    let safeX = fa.x;
    let safeZ = fa.z;
    const animalPad = fa.kind === 'cow' || fa.kind === 'horse' ? 1.2 : fa.kind === 'chicken' || fa.kind === 'duck' ? 0.65 : 0.9;
    for (let pass = 0; pass < 2; pass++) {
      for (let ci = 0; ci < WORLD_LAYOUT.colliders.length; ci++) {
        const col = WORLD_LAYOUT.colliders[ci];
        const dx = safeX - col.x;
        const dz = safeZ - col.z;
        const minR = col.radius + animalPad;
        const dSq = dx * dx + dz * dz;
        if (dSq < minR * minR) {
          const d = Math.sqrt(dSq) || 0.001;
          safeX = col.x + (dx / d) * minR;
          safeZ = col.z + (dz / d) * minR;
        }
      }
      for (let pi = 0; pi < VILLAGE_PROJECTS.length; pi++) {
        const vp = VILLAGE_PROJECTS[pi];
        const dx = safeX - vp.x;
        const dz = safeZ - vp.z;
        const minR = 4.2 + animalPad;
        const dSq = dx * dx + dz * dz;
        if (dSq < minR * minR) {
          const d = Math.sqrt(dSq) || 0.001;
          safeX = vp.x + (dx / d) * minR;
          safeZ = vp.z + (dz / d) * minR;
        }
      }
    }

    const ay = getTerrainHeight(safeX, safeZ);
    ag.position.set(safeX, ay, safeZ);
    ag.rotation.y = fa.rotY;
    group.add(ag);
    farmAnimalActors.push({
      id: fa.id,
      kind: fa.kind,
      group: ag,
      head: headPivot,
      heart,
      baseY: ay,
      phase: idx * 1.3,
      happyTimer: 0,
      ridden: false,
      stridePhase: 0,
      horseLegs,
      horseTail,
    });
  });

  // =========================================================================
  // BUTTERCUP FARM BUNNY HUT (Home for rescued bunnies #21–45!), DUCK POND,
  // HORSE CORRAL, AND FARM MINI-GAME CHALLENGE POSTS
  // =========================================================================
  const farmHutPorchBunnies: THREE.Group[] = [];
  let farmHutWaveTimer = 0;
  {
    const hutGroup = new THREE.Group();
    const hutY = getTerrainHeight(FARM_BUNNY_HUT_POS.x, FARM_BUNNY_HUT_POS.z);
    hutGroup.position.set(FARM_BUNNY_HUT_POS.x, hutY, FARM_BUNNY_HUT_POS.z);
    hutGroup.rotation.y = -0.62;

    const hutWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7e7cc, roughness: 0.85 }));
    const hutTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.82 }));
    const carrotRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe86b2a, roughness: 0.68 }));
    const carrotLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3ba84a, roughness: 0.72 }));
    const warmWindowMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffe48f, emissive: 0xffb347, emissiveIntensity: 0.55, roughness: 0.3 }),
    );

    // Stone base plinth & cozy timber porch deck
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.25, 3.55, 0.55, 16)), materials.stone);
    base.position.y = 0.27;
    base.receiveShadow = true;
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.65, 2.85, 3.0, 14)), hutWallMat);
    body.position.y = 1.95;
    body.castShadow = true;
    body.receiveShadow = true;
    const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.78, 2.78, 0.24, 14)), hutTrimMat);
    band.position.y = 3.32;

    // Oversized conical carrot-orange shingled roof + lush leafy carrot-top finial!
    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.65, 3.25, 14)), carrotRoofMat);
    roof.position.y = 5.0;
    roof.castShadow = true;
    hutGroup.add(base, body, band, roof);

    for (let li = 0; li < 6; li++) {
      const la = (li / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.35, 8)), carrotLeafMat);
      frond.position.set(Math.cos(la) * 0.28, 6.85, Math.sin(la) * 0.28);
      frond.rotation.set(Math.sin(la) * 0.42, 0, -Math.cos(la) * 0.42);
      hutGroup.add(frond);
    }

    // Arched front door & round glowing porthole windows
    const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 1.85, 0.22)), hutTrimMat);
    door.position.set(0, 1.45, 2.75);
    const porch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.24, 1.65)), hutTrimMat);
    porch.position.set(0, 0.42, 3.25);
    porch.receiveShadow = true;
    hutGroup.add(door, porch);

    [-1.4, 1.4].forEach((wx) => {
      const winFrame = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.08, 8, 16)), hutTrimMat);
      winFrame.position.set(wx, 2.15, 2.42);
      winFrame.rotation.y = wx < 0 ? -0.48 : 0.48;
      const winGlass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.38, 14)), warmWindowMat);
      winGlass.position.set(wx, 2.15, 2.45);
      winGlass.rotation.y = wx < 0 ? -0.48 : 0.48;
      hutGroup.add(winFrame, winGlass);
    });

    // Hanging "BUNNY HUT" welcome plaque
    const hutSignTex = createSignLabelTexture('BUNNY HUT', 'Farm Sanctuary');
    trackTex(hutSignTex);
    const hutSignMat = trackMat(new THREE.MeshStandardMaterial({ map: hutSignTex, roughness: 0.6 }));
    const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.78, 0.1)), hutSignMat);
    signBoard.position.set(0, 3.05, 2.95);
    hutGroup.add(signBoard);

    // 4 Decorative Cozy Porch Bunny Figures (appear progressively as rescued bunnies #21+ move into the Farm Hut!)
    const porchBunnyColors = [0xf8ede0, 0xd8a882, 0xe8d9f5, 0xf2cb8f];
    const porchSpots: Array<[number, number, number]> = [
      [-1.15, 0.56, 3.55],
      [1.15, 0.56, 3.55],
      [-2.15, 0.56, 2.65],
      [2.15, 0.56, 2.65],
    ];
    porchSpots.forEach(([bx, by, bz], bi) => {
      const pb = new THREE.Group();
      const bMat = trackMat(new THREE.MeshStandardMaterial({ color: porchBunnyColors[bi], roughness: 0.85 }));
      const bBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), bMat);
      bBody.position.y = 0.24;
      const bHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 12, 10)), bMat);
      bHead.position.set(0, 0.52, 0.04);
      [-0.08, 0.08].forEach((ex) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.045, 0.22, 6, 8)), bMat);
        ear.position.set(ex, 0.78, 0.02);
        ear.rotation.z = ex < 0 ? 0.16 : -0.16;
        pb.add(ear);
      });
      pb.add(bBody, bHead);
      pb.position.set(bx, by, bz);
      pb.visible = false;
      hutGroup.add(pb);
      farmHutPorchBunnies.push(pb);
    });

    group.add(hutGroup);
  }

  // Buttercup Farm Duck Pond (mossy stone rim, sky-blue water disc, lily pads & cattails!)
  {
    const dpGroup = new THREE.Group();
    const dpY = getTerrainHeight(FARM_DUCK_POND_POS.x, FARM_DUCK_POND_POS.z);
    dpGroup.position.set(FARM_DUCK_POND_POS.x, dpY, FARM_DUCK_POND_POS.z);
    const dpWaterMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x4cc4e8, roughness: 0.18, metalness: 0.15 }),
    );
    const pondDisc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 4.4, 0.14, 24)), dpWaterMat);
    pondDisc.position.y = 0.08;
    dpGroup.add(pondDisc);
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.45 + (k % 3) * 0.1, 0)), materials.stone);
      rock.scale.set(1.2, 0.55, 0.95);
      rock.position.set(Math.cos(a) * 4.35, 0.2, Math.sin(a) * 4.35);
      dpGroup.add(rock);
    }
    const padMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b9e4b, roughness: 0.72 }));
    const lotusMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff85b8, roughness: 0.5 }));
    [[-1.6, 0.8], [1.4, -1.2], [0.2, 2.0], [-2.1, -1.5], [2.2, 1.3]].forEach(([lx, lz], li) => {
      const pad = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 0.04, 12)), padMat);
      pad.position.set(lx, 0.17, lz);
      dpGroup.add(pad);
      if (li < 3) {
        const flower = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.16, 0)), lotusMat);
        flower.position.set(lx, 0.28, lz);
        dpGroup.add(flower);
      }
    });
    group.add(dpGroup);
  }

  // Buttercup Farm Split-Rail Horse Corral & Hay Manger (wide-open NORTH exit facing the Show-Jumping Arena!)
  {
    const corGroup = new THREE.Group();
    const corY = getTerrainHeight(FARM_HORSE_CORRAL_POS.x, FARM_HORSE_CORRAL_POS.z);
    corGroup.position.set(FARM_HORSE_CORRAL_POS.x, corY, FARM_HORSE_CORRAL_POS.z);
    const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8f6239, roughness: 0.88 }));
    const capWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.55 }));
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.5, 8));
    const railGeo = trackGeo(new THREE.BoxGeometry(3.4, 0.12, 0.1));
    const capGeo = trackGeo(new THREE.SphereGeometry(0.16, 10, 8));
    // Solid SOUTH back rail (z = +5.5) — exact match to worldData.ts colliders!
    [-6.5, -3.25, 0, 3.25, 6.5].forEach((px) => {
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(px, 0.75, 5.5);
      post.castShadow = true;
      corGroup.add(post);
    });
    [-4.875, -1.625, 1.625, 4.875].forEach((rx) => {
      [0.55, 1.15].forEach((ry) => {
        const rail = new THREE.Mesh(railGeo, fenceMat);
        rail.position.set(rx, ry, 5.5);
        corGroup.add(rail);
      });
    });
    // Left (x = -6.5) & Right (x = +6.5) side rails — NORTH side (z < -4.1) completely 100% open (13m wide!)
    [-6.5, 6.5].forEach((sx) => {
      [2.3, -0.9, -4.1].forEach((pz) => {
        const post = new THREE.Mesh(postGeo, fenceMat);
        post.position.set(sx, 0.75, pz);
        post.castShadow = true;
        corGroup.add(post);
      });
      [3.9, 0.7, -2.5].forEach((rz) => {
        [0.55, 1.15].forEach((ry) => {
          const rail = new THREE.Mesh(railGeo, fenceMat);
          rail.rotation.y = Math.PI / 2;
          rail.position.set(sx, ry, rz);
          corGroup.add(rail);
        });
      });
      // White equestrian finial caps marking the wide NORTH exit toward the Show-Jumping Arena!
      const cap = new THREE.Mesh(capGeo, capWhiteMat);
      cap.position.set(sx, 1.58, -4.1);
      corGroup.add(cap);
    });
    // Hay manger box tucked neatly against the SOUTH back rail
    const trough = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.75, 0.95)), fenceMat);
    trough.position.set(0, 0.42, 4.4);
    const hayFill = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.3, 0.32, 0.75)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xe6bf47, roughness: 0.92 })),
    );
    hayFill.position.set(0, 0.82, 4.4);
    corGroup.add(trough, hayFill);
    group.add(corGroup);
  }

  // Farm Mini-Game Station 1: Golden Egg Scramble Post & Basket
  {
    const eggPost = new THREE.Group();
    const ey = getTerrainHeight(FARM_EGG_GAME_POS.x, FARM_EGG_GAME_POS.z);
    eggPost.position.set(FARM_EGG_GAME_POS.x, ey, FARM_EGG_GAME_POS.z);
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 2.2, 8)), materials.woodTimber);
    post.position.y = 1.1;
    const basket = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.65, 0.46, 0.48, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xc28a46, roughness: 0.85 })),
    );
    basket.position.set(0, 0.24, 0.65);
    const bigEgg = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.38, 14, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0xd98a0b, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.6 })),
    );
    bigEgg.scale.set(0.85, 1.25, 0.85);
    bigEgg.position.y = 2.55;
    const signTex = createSignLabelTexture('EGG SCRAMBLE', 'Farm Mini-Game');
    trackTex(signTex);
    const sign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.85, 0.66, 0.08)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })),
    );
    sign.position.set(0, 1.75, 0.16);
    eggPost.add(post, basket, bigEgg, sign);
    group.add(eggPost);
  }

  // Farm Mini-Game Station 2: Sunny Sheep Roundup Shepherd Post
  {
    const sheepPost = new THREE.Group();
    const sy = getTerrainHeight(FARM_SHEEP_GAME_POS.x, FARM_SHEEP_GAME_POS.z);
    sheepPost.position.set(FARM_SHEEP_GAME_POS.x, sy, FARM_SHEEP_GAME_POS.z);
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.18, 2.4, 8)), materials.woodTimber);
    post.position.y = 1.2;
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.14, 0.14)), materials.woodTimber);
    arm.position.set(0.45, 2.25, 0);
    const sBell = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.36, 10)), animalBellMat);
    sBell.position.set(0.85, 1.98, 0);
    const signTex = createSignLabelTexture('SHEEP ROUNDUP', 'Herd the Lambs!');
    trackTex(signTex);
    const sign = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.95, 0.66, 0.08)),
      trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })),
    );
    sign.position.set(0, 1.65, 0.16);
    sheepPost.add(post, arm, sBell, sign);
    group.add(sheepPost);
  }

  const setFarmHutCount = (count: number) => {
    const thresholds = [1, 4, 8, 14];
    farmHutPorchBunnies.forEach((pb, idx) => {
      pb.visible = count >= thresholds[idx];
    });
  };
  const triggerFarmHutWave = () => {
    farmHutWaveTimer = 2.6;
  };

  // 12 Openable Land Treasure Chests scattered across all regions (hinged lid + golden sparkle!)
  const chestGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd34d,
      emissive: 0xc27b0a,
      emissiveIntensity: 0.42,
      metalness: 0.72,
      roughness: 0.25,
    }),
  );
  const chestBeaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe478,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const landChestActors: Array<{
    id: string;
    lidPivot: THREE.Group;
    beacon: THREE.Mesh;
    opened: boolean;
  }> = [];
  LAND_CHESTS.forEach((ch) => {
    const cg = new THREE.Group();
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.58, 0.76)), materials.woodTimber);
    base.position.y = 0.29;
    base.castShadow = true;
    base.receiveShadow = true;
    const clasp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.22, 0.08)), chestGoldMat);
    clasp.position.set(0, 0.52, 0.4);
    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.58, -0.36);
    const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.28, 0.8)), materials.woodPlank);
    lid.position.set(0, 0.14, 0.36);
    lid.castShadow = true;
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.09, 0.82)), chestGoldMat);
    band.position.set(0, 0.2, 0.36);
    lidPivot.add(lid, band);
    const beacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.58, 2.2, 12, 1, true)), chestBeaconMat);
    beacon.position.y = 1.35;
    cg.add(base, clasp, lidPivot, beacon);
    cg.position.set(ch.x, getTerrainHeight(ch.x, ch.z), ch.z);
    cg.rotation.y = ch.rotY;
    group.add(cg);
    landChestActors.push({ id: ch.id, lidPivot, beacon, opened: false });
  });

  // 2. WHISPERING WOODS: Mossy Runestone Monoliths & Glowing Emerald Grove Lanterns
  const runeStoneMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x5c6963, map: materials.stone.map, roughness: 0.9 }),
  );
  const runeGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x72ffaa,
      emissive: 0x26d474,
      emissiveIntensity: 0.85,
      roughness: 0.3,
    }),
  );
  const woodRunes: Array<[number, number, number]> = [
    [-44, -64, 0.3],
    [-64, -46, -0.5],
    [-78, -66, 0.8],
    [-62, -84, 0.15],
    [-88, -42, -0.35],
    [-42, -86, 0.6],
  ];
  for (const [rx, rz, rot] of woodRunes) {
    const stoneG = new THREE.Group();
    const slab = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.68, 2.9, 7)), runeStoneMat);
    slab.position.y = 1.4;
    slab.scale.set(1.15, 1, 0.65);
    slab.castShadow = true;
    const runeOrb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), runeGlowMat);
    runeOrb.position.set(0, 2.05, 0.35);
    stoneG.add(slab, runeOrb);
    stoneG.position.set(rx, getTerrainHeight(rx, rz), rz);
    stoneG.rotation.y = rot;
    group.add(stoneG);
  }

  // 3. BLOSSOM ORCHARD: Sunlit Apple Orchard Grove (spaced rows + shakeable trees!)
  const appleRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe33a44, roughness: 0.32 }));
  const appleLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3fa84a, roughness: 0.72 }));
  const appleLeafDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f873a, roughness: 0.76 }));
  const appleGeo = trackGeo(new THREE.SphereGeometry(0.18, 8, 8));
  const appleTreeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 2.3, 9));
  const appleCanopyMainGeo = trackGeo(new THREE.SphereGeometry(1.65, 12, 10));
  const appleCanopySideGeo = trackGeo(new THREE.SphereGeometry(1.12, 10, 8));
  const appleTreeActors: Array<{ id: string; group: THREE.Group; baseRotY: number; shakeTimer: number }> = [];
  for (let ti = 0; ti < APPLE_ORCHARD_TREES.length; ti++) {
    const at = APPLE_ORCHARD_TREES[ti];
    const tg = new THREE.Group();
    const trunk = new THREE.Mesh(appleTreeTrunkGeo, materials.woodTimber);
    trunk.position.y = 1.15;
    trunk.castShadow = true;
    const crown = new THREE.Mesh(appleCanopyMainGeo, ti % 2 === 0 ? appleLeafMat : appleLeafDarkMat);
    crown.position.set(0, 3.05, 0);
    crown.scale.set(1.1, 0.88, 1.1);
    crown.castShadow = true;
    const crownSide = new THREE.Mesh(appleCanopySideGeo, appleLeafMat);
    crownSide.position.set(0.85, 2.75, 0.45);
    tg.add(trunk, crown, crownSide);
    for (let k = 0; k < 7; k++) {
      const ang = (k / 7) * Math.PI * 2 + ti * 0.5;
      const app = new THREE.Mesh(appleGeo, appleRedMat);
      app.position.set(
        Math.cos(ang) * 1.48,
        2.45 + (k % 3) * 0.42,
        Math.sin(ang) * 1.48,
      );
      tg.add(app);
    }
    tg.position.set(at.x, getTerrainHeight(at.x, at.z), at.z);
    tg.scale.setScalar(at.scale);
    const baseRotY = ti * 0.85;
    tg.rotation.y = baseRotY;
    group.add(tg);
    appleTreeActors.push({ id: at.id, group: tg, baseRotY, shakeTimer: 0 });
  }

  // 4. STARLIGHT RIDGE & ROCKY HIGHLANDS: Natural Flat Stone Slabs + Amethyst Crystal Clusters
  const flatSlabGeo = trackGeo(new THREE.DodecahedronGeometry(1.0, 0));
  flatSlabGeo.scale(1.55, 0.34, 1.25);
  const alpineSlabMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x9b9992, map: materials.stone.map, roughness: 0.92 }),
  );
  const ridgeSlabSpots: Array<[number, number, number]> = [
    [-36, 40, 1.1], [-48, 44, 1.3], [-58, 52, 1.0], [-42, 62, 1.4],
    [-70, 64, 1.25], [-84, 72, 1.35], [-96, 86, 1.5], [-102, 100, 1.2],
    [-118, 92, 1.3], [-126, 56, 1.4], [-112, 32, 1.15], [-66, 94, 1.35],
    [-112, -118, 1.25], [-128, -138, 1.4], [-98, -132, 1.2],
  ];
  for (const [rx, rz, sc] of ridgeSlabSpots) {
    if (isPointInRiverOrLake(rx, rz, 4.2)) continue;
    if (HOUSE_DOORS.some((d) => Math.hypot(rx - d.outsideX, rz - d.outsideZ) < 6.2)) continue;
    const slab = new THREE.Mesh(flatSlabGeo, alpineSlabMat);
    slab.position.set(rx, getTerrainHeight(rx, rz) + 0.08, rz);
    slab.scale.setScalar(sc);
    slab.rotation.y = rx * 0.37;
    slab.receiveShadow = true;
    group.add(slab);
  }

  const ridgeClusterSpots: Array<[number, number, number]> = [
    [-34, 48, 0.95],
    [-46, 52, 1.05],
    [-42, 68, 1.1],
    [-68, 56, 1.0],
    [-78, 72, 1.2],
    [-54, 88, 1.15],
    [-86, 48, 1.05],
    [-36, 94, 1.0],
    [-98, 98, 1.2],
    [-124, 72, 1.15],
  ];
  for (const [cx, cz, sc] of ridgeClusterSpots) {
    // Strictly never place crystals in rivers, lakes, ponds, or cottage doorways!
    if (isPointInRiverOrLake(cx, cz, 4.5) || getStreamDepth(cx, cz) > 0.06) continue;
    if (HOUSE_DOORS.some((d) => Math.hypot(cx - d.outsideX, cz - d.outsideZ) < 7.2)) continue;
    const ped = new THREE.Group();
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.58 * sc, 0.78 * sc, 0.48, 8)),
      ridgeStoneMat,
    );
    plinth.position.y = 0.24;
    const cl = buildCrystalCluster(sc);
    cl.position.y = 0.4;
    ped.add(plinth, cl);
    ped.position.set(cx, getTerrainHeight(cx, cz), cz);
    ped.rotation.y = cx * 0.2;
    group.add(ped);
  }

  // 3 Hop Dash Ring Course Checkered Race Gates + High-Visibility Beacon Rings
  const makeCheckeredFlagTex = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    const cols = 6;
    const rows = 4;
    const cw = c.width / cols;
    const ch = c.height / rows;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        ctx.fillStyle = (r + col) % 2 === 0 ? '#18251c' : '#fffdf7';
        ctx.fillRect(col * cw, r * ch, cw, ch);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return trackTex(tex);
  };

  const makeDashBannerTex = (title: string, subtitle: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 512, 160);
    grad.addColorStop(0, '#ff6a14');
    grad.addColorStop(0.5, '#ff981a');
    grad.addColorStop(1, '#ff6a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 160);

    // Checkered race edge bands
    for (let col = 0; col < 16; col++) {
      ctx.fillStyle = col % 2 === 0 ? '#18251c' : '#fffdf7';
      ctx.fillRect(col * 32, 0, 32, 18);
      ctx.fillStyle = col % 2 === 1 ? '#18251c' : '#fffdf7';
      ctx.fillRect(col * 32, 142, 32, 18);
    }

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#6e2800';
    ctx.lineWidth = 6;
    ctx.textAlign = 'center';
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.strokeText(title, 256, 78);
    ctx.fillText(title, 256, 78);

    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillStyle = '#fff5cc';
    ctx.fillText(subtitle, 256, 122);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return trackTex(tex);
  };

  const checkeredMat = trackMat(
    new THREE.MeshStandardMaterial({ map: makeCheckeredFlagTex(), roughness: 0.55 }),
  );
  const raceOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff7b1c,
      emissive: 0xd94e00,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    }),
  );
  const raceWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.45 }),
  );
  const raceGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe042,
      emissive: 0xffaa00,
      emissiveIntensity: 0.65,
      metalness: 0.55,
      roughness: 0.22,
    }),
  );
  const trialStartRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff9d1a,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    }),
  );
  const trialStartInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x52f29c,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
    }),
  );

  const trialRingGeo = trackGeo(new THREE.TorusGeometry(1.9, 0.18, 12, 28));
  const trialInnerRingGeo = trackGeo(new THREE.TorusGeometry(1.56, 0.06, 8, 24));
  const nextRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x4bffb0,
      emissive: 0x10d97b,
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.35,
    }),
  );
  const activeRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffdf4d,
      emissive: 0xff9d00,
      emissiveIntensity: 0.95,
      roughness: 0.2,
      metalness: 0.45,
    }),
  );
  const ringBeaconGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.68, 20, 12, 1, true));
  const ringBeaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4bffb0,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const ringPointerGeo = trackGeo(new THREE.ConeGeometry(0.45, 0.8, 4));
  ringPointerGeo.rotateX(Math.PI);
  const crumbOrbGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));
  const crumbOrbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7effbf,
      emissive: 0x2de085,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    }),
  );

  interface TrialRingActor {
    group: THREE.Group;
    torus: THREE.Mesh;
    innerTorus: THREE.Mesh;
    beacon: THREE.Mesh;
    pointer: THREE.Mesh;
    crumbsToNext: THREE.Mesh[];
  }

  const trialGateStars: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
  const trialRingGroups = new Map<string, TrialRingActor[]>();

  // Floating 3D directional guidance arrow hovering over the bunny pointing straight at the next Dash Race ring!
  const trialGuideArrow = new THREE.Group();
  const guideArrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe45e,
      emissive: 0x2de085,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    }),
  );
  const guideShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.72)), guideArrowMat);
  guideShaft.position.set(0, 0, 0.05);
  const guideHead = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.36, 0.62, 4)), guideArrowMat);
  guideHead.rotation.x = Math.PI / 2;
  guideHead.rotation.y = Math.PI / 4;
  guideHead.scale.set(1, 1, 0.42);
  guideHead.position.set(0, 0, 0.66);
  trialGuideArrow.add(guideShaft, guideHead);
  trialGuideArrow.visible = false;
  group.add(trialGuideArrow);

  for (const course of TRIAL_COURSES) {
    const gate = new THREE.Group();
    const gy = getTerrainHeight(course.startX, course.startZ);
    gate.position.set(course.startX, gy, course.startZ);

    // Striped Orange & White Race Pillars + Gold Finials + Checkered Flags
    [-1.45, 1.45].forEach((gx) => {
      for (let seg = 0; seg < 6; seg++) {
        const piece = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.52, 12)),
          seg % 2 === 0 ? raceOrangeMat : raceWhiteMat,
        );
        piece.position.set(gx, 0.26 + seg * 0.52, 0);
        piece.castShadow = true;
        gate.add(piece);
      }
      const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 12, 10)), raceGoldMat);
      finial.position.set(gx, 3.3, 0);
      gate.add(finial);

      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 0.95, 8)),
        raceWhiteMat,
      );
      pole.position.set(gx + Math.sign(gx) * 0.28, 3.55, 0);
      pole.rotation.z = -Math.sign(gx) * 0.42;
      const flag = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.86, 0.54, 0.05)),
        checkeredMat,
      );
      flag.position.set(gx + Math.sign(gx) * 0.68, 3.72, 0);
      flag.rotation.z = -Math.sign(gx) * 0.28;
      gate.add(pole, flag);
    });

    // Bright Double-Sided "HOP DASH!" Overhead Sign
    const bannerTex = makeDashBannerTex('HOP DASH!', `${course.rings.length} Rings · ${course.timeLimitSec}s`);
    const banner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.25, 0.92, 0.2)),
      trackMat(new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 })),
    );
    banner.position.set(0, 2.88, 0);
    banner.castShadow = true;
    gate.add(banner);

    // Floating Spinning Gold Race Star above the Archway
    const gateStar = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.42, 0)), raceGoldMat);
    gateStar.position.set(0, 4.05, 0);
    gate.add(gateStar);
    trialGateStars.push({ mesh: gateStar, baseY: 4.05 });

    // Glowing Race Start Pad Ring
    const padOuter = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.55, 2.05, 28)),
      trialStartRingMat,
    );
    padOuter.rotation.x = -Math.PI / 2;
    padOuter.position.y = 0.06;
    const padInner = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(1.05, 1.4, 24)),
      trialStartInnerMat,
    );
    padInner.rotation.x = -Math.PI / 2;
    padInner.position.y = 0.07;
    gate.add(padOuter, padInner);
    group.add(gate);

    const ringActors: TrialRingActor[] = [];
    for (let i = 0; i < course.rings.length; i++) {
      const r = course.rings[i];
      const ry = getTerrainHeight(r.x, r.z) + r.yOffset;
      const rg = new THREE.Group();
      rg.position.set(r.x, ry, r.z);

      const torus = new THREE.Mesh(trialRingGeo, activeRingMat);
      const innerTorus = new THREE.Mesh(trialInnerRingGeo, raceGoldMat);
      const beacon = new THREE.Mesh(ringBeaconGeo, ringBeaconMat);
      beacon.position.y = 10;
      const pointer = new THREE.Mesh(ringPointerGeo, nextRingMat);
      pointer.position.y = 3.0;
      rg.add(torus, innerTorus, beacon, pointer);
      rg.visible = false;
      group.add(rg);

      // Luminous guiding breadcrumb orbs leading from this ring toward the next ring
      const crumbsToNext: THREE.Mesh[] = [];
      if (i < course.rings.length - 1) {
        const nr = course.rings[i + 1];
        const nry = getTerrainHeight(nr.x, nr.z) + nr.yOffset;
        for (let step = 1; step <= 3; step++) {
          const t = step / 4;
          const orb = new THREE.Mesh(crumbOrbGeo, crumbOrbMat);
          const arcLift = Math.sin(t * Math.PI) * 0.75;
          orb.position.set(
            THREE.MathUtils.lerp(r.x, nr.x, t),
            THREE.MathUtils.lerp(ry, nry, t) + arcLift,
            THREE.MathUtils.lerp(r.z, nr.z, t),
          );
          orb.visible = false;
          group.add(orb);
          crumbsToNext.push(orb);
        }
      }

      ringActors.push({
        group: rg,
        torus,
        innerTorus,
        beacon,
        pointer,
        crumbsToNext,
      });
    }
    trialRingGroups.set(course.id, ringActors);
  }

  // ---------------------------------------------------------------------------
  // 6. Lush Multi-Puff Trees (with See-Through Sightline Fade!) & Mossy Rocks
  // ---------------------------------------------------------------------------
  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  const treeTrunkMat = trackMat(materials.woodBark.clone());
  applySightlineFade(treeTrunkMat);

  const oakTrees = WORLD_LAYOUT.trees.filter((t) => t.kind !== 'pine');
  if (oakTrees.length > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.3, 0.5, 2.8, 12));
    trunkGeo.translate(0, 1.4, 0);
    const crownMainGeo = trackGeo(new THREE.IcosahedronGeometry(1.98, 2));
    crownMainGeo.translate(0, 3.65, 0);
    const crownSideGeo = trackGeo(new THREE.IcosahedronGeometry(1.32, 2));
    crownSideGeo.translate(0.95, 3.1, 0.58);
    const crownTopGeo = trackGeo(new THREE.IcosahedronGeometry(1.25, 2));
    crownTopGeo.translate(-0.75, 4.15, -0.45);

    const oakCrownMat = trackMat(
      new THREE.MeshStandardMaterial({ roughness: 0.84, metalness: 0 }),
    );
    applySightlineFade(oakCrownMat);

    const trunks = new THREE.InstancedMesh(trunkGeo, treeTrunkMat, oakTrees.length);
    const crownsMain = new THREE.InstancedMesh(crownMainGeo, oakCrownMat, oakTrees.length);
    const crownsSide = new THREE.InstancedMesh(crownSideGeo, oakCrownMat, oakTrees.length);
    const crownsTop = new THREE.InstancedMesh(crownTopGeo, oakCrownMat, oakTrees.length);
    trunks.castShadow = true;
    crownsMain.castShadow = true;
    crownsMain.receiveShadow = true;
    crownsSide.castShadow = true;
    crownsTop.castShadow = true;

    oakTrees.forEach((t, idx) => {
      const y = getTerrainHeight(t.x, t.z);
      dummy.position.set(t.x, y - 0.1, t.z);
      dummy.rotation.set(0, t.tint * Math.PI * 2, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      crownsMain.setMatrixAt(idx, dummy.matrix);
      crownsSide.setMatrixAt(idx, dummy.matrix);
      crownsTop.setMatrixAt(idx, dummy.matrix);

      if (t.kind === 'blossom') {
        cTmp.setHex(0xf8adbf).offsetHSL(0, 0, (t.tint - 0.5) * 0.08);
      } else {
        cTmp.setHex(0x4ea347).offsetHSL((t.tint - 0.5) * 0.06, 0, (t.tint - 0.5) * 0.08);
      }
      crownsMain.setColorAt(idx, cTmp);
      crownsSide.setColorAt(idx, cTmp.clone().offsetHSL(0, 0, 0.04));
      crownsTop.setColorAt(idx, cTmp.clone().offsetHSL(0.01, 0.03, 0.07));
    });
    trunks.instanceMatrix.needsUpdate = true;
    crownsMain.instanceMatrix.needsUpdate = true;
    crownsSide.instanceMatrix.needsUpdate = true;
    crownsTop.instanceMatrix.needsUpdate = true;
    if (crownsMain.instanceColor) crownsMain.instanceColor.needsUpdate = true;
    if (crownsSide.instanceColor) crownsSide.instanceColor.needsUpdate = true;
    if (crownsTop.instanceColor) crownsTop.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    crownsMain.computeBoundingSphere();
    crownsSide.computeBoundingSphere();
    crownsTop.computeBoundingSphere();
    group.add(trunks, crownsMain, crownsSide, crownsTop);
  }

  const pineTrees = WORLD_LAYOUT.trees.filter((t) => t.kind === 'pine');
  if (pineTrees.length > 0) {
    const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.48, 2.8, 12));
    trunkGeo.translate(0, 1.4, 0);
    const cone1Geo = trackGeo(new THREE.ConeGeometry(2.15, 3.3, 16));
    cone1Geo.translate(0, 3.3, 0);
    const cone2Geo = trackGeo(new THREE.ConeGeometry(1.58, 2.75, 16));
    cone2Geo.translate(0, 4.9, 0);

    const pineCrownMat = trackMat(
      new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0 }),
    );
    applySightlineFade(pineCrownMat);

    const trunks = new THREE.InstancedMesh(trunkGeo, treeTrunkMat, pineTrees.length);
    const cones1 = new THREE.InstancedMesh(cone1Geo, pineCrownMat, pineTrees.length);
    const cones2 = new THREE.InstancedMesh(cone2Geo, pineCrownMat, pineTrees.length);
    trunks.castShadow = true;
    cones1.castShadow = true;
    cones2.castShadow = true;

    pineTrees.forEach((t, idx) => {
      const y = getTerrainHeight(t.x, t.z);
      dummy.position.set(t.x, y - 0.1, t.z);
      dummy.rotation.set(0, t.tint * Math.PI * 2, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(idx, dummy.matrix);
      cones1.setMatrixAt(idx, dummy.matrix);
      cones2.setMatrixAt(idx, dummy.matrix);

      cTmp.setHex(0x317049).offsetHSL(0, 0, (t.tint - 0.5) * 0.08);
      cones1.setColorAt(idx, cTmp);
      cones2.setColorAt(idx, cTmp.clone().offsetHSL(0, 0, 0.06));
    });
    trunks.instanceMatrix.needsUpdate = true;
    cones1.instanceMatrix.needsUpdate = true;
    cones2.instanceMatrix.needsUpdate = true;
    if (cones1.instanceColor) cones1.instanceColor.needsUpdate = true;
    if (cones2.instanceColor) cones2.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    cones1.computeBoundingSphere();
    cones2.computeBoundingSphere();
    group.add(trunks, cones1, cones2);
  }

  let shrubsMeshRef: THREE.InstancedMesh | null = null;
  const shrubShakeTimers = new Float32Array(WORLD_LAYOUT.shrubs.length);
  const shrubCooldowns = new Float32Array(WORLD_LAYOUT.shrubs.length);
  const shrubBaseYs = new Float32Array(WORLD_LAYOUT.shrubs.length);

  if (WORLD_LAYOUT.shrubs.length > 0) {
    const shrubGeo = trackGeo(new THREE.IcosahedronGeometry(0.7, 2));
    shrubGeo.scale(1.22, 0.86, 1.18);
    shrubGeo.translate(0, 0.42, 0);
    const shrubMat = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0 }));
    const shrubsMesh = new THREE.InstancedMesh(shrubGeo, shrubMat, WORLD_LAYOUT.shrubs.length);
    shrubsMesh.castShadow = true;
    shrubsMesh.receiveShadow = true;
    WORLD_LAYOUT.shrubs.forEach((s, idx) => {
      const sy = getTerrainHeight(s.x, s.z) - 0.08;
      shrubBaseYs[idx] = sy;
      dummy.position.set(s.x, sy, s.z);
      dummy.rotation.set(0, s.tint * Math.PI * 2, 0);
      dummy.scale.setScalar(s.scale);
      dummy.updateMatrix();
      shrubsMesh.setMatrixAt(idx, dummy.matrix);
      cTmp.setHex(s.hasBerries ? 0x3f9650 : 0x57ad58).offsetHSL((s.tint - 0.5) * 0.04, 0, 0);
      shrubsMesh.setColorAt(idx, cTmp);
    });
    shrubsMesh.instanceMatrix.needsUpdate = true;
    if (shrubsMesh.instanceColor) shrubsMesh.instanceColor.needsUpdate = true;
    shrubsMesh.computeBoundingSphere();
    group.add(shrubsMesh);
    shrubsMeshRef = shrubsMesh;
  }

  if (WORLD_LAYOUT.rocks.length > 0) {
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.95, 2));
    rockGeo.scale(1.15, 0.72, 1.0);
    const rocksMesh = new THREE.InstancedMesh(
      rockGeo,
      materials.stone,
      WORLD_LAYOUT.rocks.length,
    );
    rocksMesh.castShadow = true;
    rocksMesh.receiveShadow = true;

    WORLD_LAYOUT.rocks.forEach((r, idx) => {
      const y = getTerrainHeight(r.x, r.z);
      dummy.position.set(r.x, y + 0.25 * r.scale, r.z);
      dummy.rotation.set(0.15, r.rotY, 0.08);
      dummy.scale.setScalar(r.scale);
      dummy.updateMatrix();
      rocksMesh.setMatrixAt(idx, dummy.matrix);
    });
    rocksMesh.instanceMatrix.needsUpdate = true;
    rocksMesh.computeBoundingSphere();
    group.add(rocksMesh);
  }

  // Bouncy Giant Toadstools
  const stemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.85 }));
  const capMats = {
    red: trackMat(new THREE.MeshStandardMaterial({ color: 0xdc4c4c, roughness: 0.5 })),
    amber: trackMat(new THREE.MeshStandardMaterial({ color: 0xe89f3c, roughness: 0.52 })),
    cream: trackMat(new THREE.MeshStandardMaterial({ color: 0xe8d8ba, roughness: 0.62 })),
  };
  const spotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.78 }));
  const mStemGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.27, 0.8, 16));
  const mCapGeo = trackGeo(
    new THREE.SphereGeometry(0.68, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
  );
  const mSpotGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 8));
  const bouncyMushrooms: BouncyMushroomActor[] = [];

  for (const m of WORLD_LAYOUT.mushrooms) {
    const mg = new THREE.Group();
    const stem = new THREE.Mesh(mStemGeo, stemMat);
    stem.position.y = 0.4;
    stem.castShadow = true;
    const cap = new THREE.Mesh(mCapGeo, capMats[m.color]);
    cap.position.y = 0.72;
    cap.castShadow = true;
    mg.add(stem, cap);

    if (m.color === 'red') {
      [
        [0.25, 1.15, 0.22],
        [-0.28, 1.08, 0.16],
        [0.05, 1.25, -0.25],
      ].forEach(([sx, sy, sz]) => {
        const spot = new THREE.Mesh(mSpotGeo, spotMat);
        spot.position.set(sx, sy, sz);
        mg.add(spot);
      });
    }

    mg.position.set(m.x, getTerrainHeight(m.x, m.z) - 0.05, m.z);
    mg.scale.setScalar(m.scale);
    group.add(mg);
    bouncyMushrooms.push({ group: mg, baseScale: m.scale, bouncePhase: 0 });
  }

  // ---------------------------------------------------------------------------
  // 7. Wind-Swaying Grass Tufts + Real Multi-Petal Daisies & Buttercups
  //    Strictly excluded from slate/stone ground, cobblestone square, patios, building pads & snow!
  // ---------------------------------------------------------------------------
  const isNoGrassSurface = (x: number, z: number, y: number): boolean => {
    if (getPathFactor(x, z) > 0.16 || getStreamDepth(x, z) > 0.04) return true;
    if (isPointInRiverOrLake(x, z, 2.4)) return true;
    // Never sprout grass on Starlight Ridge slate ground, snowfields, or Village Cobblestone Square!
    if (getRegionAt(x, z).id === 'ridge') return true;
    if (getSnowWeight(x, z, y) > 0.25) return true;
    if (Math.hypot(x, z + 7) < 18.5) return true;
    // Never sprout grass through cottage stone foundations, patios, village projects, or activity pads!
    for (let bi = 0; bi < BUILDING_TERRACES.length; bi++) {
      const p = BUILDING_TERRACES[bi];
      const padR = p.innerR + 1.4;
      if ((x - p.x) * (x - p.x) + (z - p.z) * (z - p.z) < padR * padR) return true;
    }
    for (let pi = 0; pi < VILLAGE_PROJECTS.length; pi++) {
      const vp = VILLAGE_PROJECTS[pi];
      if ((x - vp.x) * (x - vp.x) + (z - vp.z) * (z - vp.z) < 6.8 * 6.8) return true;
    }
    for (let si = 0; si < OUTDOOR_ACTIVITY_SPOTS.length; si++) {
      const sp = OUTDOOR_ACTIVITY_SPOTS[si];
      if ((x - sp.x) * (x - sp.x) + (z - sp.z) * (z - sp.z) < 5.2 * 5.2) return true;
    }
    for (let di = 0; di < HOUSE_DOORS.length; di++) {
      const hd = HOUSE_DOORS[di];
      if ((x - hd.outsideX) * (x - hd.outsideX) + (z - hd.outsideZ) * (z - hd.outsideZ) < 5.6 * 5.6) return true;
    }
    return false;
  };

  const grassBladeGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.44, 5));
  grassBladeGeo.translate(0, 0.22, 0);
  const grassBladeMat = trackMat(
    new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 }),
  );
  applyPlantBend(grassBladeMat, 0.44, 0.12);
  const maxGrass = 2200;
  const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassBladeMat, maxGrass);
  let gPlaced = 0;
  for (let i = 0; i < 5200 && gPlaced < maxGrass; i++) {
    const gx = Math.sin(i * 41.37 + 0.5) * 124;
    const gz = Math.cos(i * 93.19 + 1.1) * 124;
    const gy = getTerrainHeight(gx, gz);
    if (isNoGrassSurface(gx, gz, gy)) continue;
    dummy.position.set(gx, gy - 0.02, gz);
    dummy.rotation.set(0, (i % 11) * 0.57, 0);
    dummy.scale.set(0.9 + (i % 3) * 0.2, 0.78 + (i % 5) * 0.18, 0.9 + (i % 3) * 0.2);
    dummy.updateMatrix();
    grassInst.setMatrixAt(gPlaced, dummy.matrix);
    const reg = getRegionAt(gx, gz).id;
    cTmp.setHex(
      reg === 'woods'
        ? 0x3b6e44
        : reg === 'meadows'
          ? 0x79cb4f
          : reg === 'orchard'
            ? 0x72c863
            : 0x67b654,
    );
    cTmp.offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
    grassInst.setColorAt(gPlaced, cTmp);
    gPlaced++;
  }
  grassInst.count = gPlaced;
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  group.add(grassInst);

  const petalParts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const pet = new THREE.SphereGeometry(0.075, 8, 6);
    pet.scale(1.65, 0.28, 0.72);
    pet.rotateY(a);
    pet.translate(Math.cos(a) * 0.11, 0.34, Math.sin(a) * 0.11);
    petalParts.push(pet);
  }
  const daisyPetalGeo = trackGeo(mergeCleanGeos(petalParts));
  const daisyCenterGeo = trackGeo(new THREE.SphereGeometry(0.07, 10, 8));
  daisyCenterGeo.scale(1, 0.55, 1);
  daisyCenterGeo.translate(0, 0.35, 0);

  const cupParts: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 5; p++) {
    const a = (p / 5) * Math.PI * 2;
    const cup = new THREE.SphereGeometry(0.085, 8, 6);
    cup.scale(1.25, 0.55, 0.95);
    cup.rotateZ(-0.35);
    cup.rotateY(a);
    cup.translate(Math.cos(a) * 0.075, 0.36, Math.sin(a) * 0.075);
    cupParts.push(cup);
  }
  const buttercupGeo = trackGeo(mergeCleanGeos(cupParts));

  const stemGeoParts: THREE.BufferGeometry[] = [];
  const mainStem = new THREE.CylinderGeometry(0.014, 0.02, 0.35, 5);
  mainStem.translate(0, 0.175, 0);
  stemGeoParts.push(mainStem);
  [-1, 1].forEach((side) => {
    const lf = new THREE.SphereGeometry(0.065, 6, 5);
    lf.scale(1.5, 0.25, 0.7);
    lf.rotateZ(side * 0.45);
    lf.translate(side * 0.07, 0.11, 0);
    stemGeoParts.push(lf);
  });
  const flowerStemGeo = trackGeo(mergeCleanGeos(stemGeoParts));

  const daisyCount = 420;
  const buttercupCount = 340;

  const daisyPetalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffaf2, roughness: 0.55 }));
  const daisyCenterMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffca3a, roughness: 0.5 }));
  const buttercupMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffdf42, roughness: 0.48 }));
  const flowerStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca346, roughness: 0.82 }));
  applyPlantBend(daisyPetalMat, 0.38, 0.06);
  applyPlantBend(daisyCenterMat, 0.38, 0.06);
  applyPlantBend(buttercupMat, 0.38, 0.06);
  applyPlantBend(flowerStemMat, 0.38, 0.06);

  const daisyPetalsInst = new THREE.InstancedMesh(daisyPetalGeo, daisyPetalMat, daisyCount);
  const daisyCentersInst = new THREE.InstancedMesh(daisyCenterGeo, daisyCenterMat, daisyCount);
  const daisyStemsInst = new THREE.InstancedMesh(flowerStemGeo, flowerStemMat, daisyCount);

  const buttercupsInst = new THREE.InstancedMesh(buttercupGeo, buttercupMat, buttercupCount);
  const buttercupStemsInst = new THREE.InstancedMesh(flowerStemGeo, flowerStemMat, buttercupCount);

  let dPlaced = 0;
  let bPlaced = 0;
  for (let i = 0; i < 2800 && (dPlaced < daisyCount || bPlaced < buttercupCount); i++) {
    const fx = Math.sin(i * 12.9898) * 116;
    const fz = Math.cos(i * 78.233) * 116;
    const fy = getTerrainHeight(fx, fz);
    if (isNoGrassSurface(fx, fz, fy)) continue;
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(((i % 5) - 2) * 0.05, (i % 7) * 0.9, ((i % 3) - 1) * 0.05);
    dummy.scale.setScalar(0.82 + (i % 5) * 0.14);
    dummy.updateMatrix();

    if (i % 2 === 0 && dPlaced < daisyCount) {
      daisyPetalsInst.setMatrixAt(dPlaced, dummy.matrix);
      daisyCentersInst.setMatrixAt(dPlaced, dummy.matrix);
      daisyStemsInst.setMatrixAt(dPlaced, dummy.matrix);
      dPlaced++;
    } else if (bPlaced < buttercupCount) {
      buttercupsInst.setMatrixAt(bPlaced, dummy.matrix);
      buttercupStemsInst.setMatrixAt(bPlaced, dummy.matrix);
      bPlaced++;
    }
  }
  daisyPetalsInst.count = dPlaced;
  daisyCentersInst.count = dPlaced;
  daisyStemsInst.count = dPlaced;
  buttercupsInst.count = bPlaced;
  buttercupStemsInst.count = bPlaced;

  [
    daisyPetalsInst,
    daisyCentersInst,
    daisyStemsInst,
    buttercupsInst,
    buttercupStemsInst,
  ].forEach((inst) => {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // ---------------------------------------------------------------------------
  // 8. Soft Storybook Distant Hills, Pine Clusters & Periwinkle Mountains (3 Draw Calls!)
  // ---------------------------------------------------------------------------
  // Smooth, rounded silhouettes with pure vertex-color gradients (no rock texture,
  // no jagged peaks, no gray or black, no extra lights):
  //   1. Near rolling green hills (1 draw call)
  //   2. Small clusters of rounded storybook pine trees on near hills (1 InstancedMesh draw call)
  //   3. Far soft periwinkle-blue rounded mountains with pale base haze & creamy snowcaps on tallest peaks (1 draw call)
  {
    const wrapAngleDiff = (a: number, b: number) => {
      let d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return d;
    };

    interface SoftSummit {
      angle: number;
      height: number;
      sigma: number;
      rShift: number;
    }

    const nearSummits: SoftSummit[] = [
      { angle: -2.86, height: 26, sigma: 0.20, rShift: 5 },
      { angle: -2.30, height: 22, sigma: 0.18, rShift: -4 },
      { angle: -1.86, height: 27, sigma: 0.18, rShift: 6 },
      { angle: -1.26, height: 25, sigma: 0.17, rShift: -5 },
      { angle: -0.62, height: 28, sigma: 0.20, rShift: 4 },
      { angle: 0.04, height: 22, sigma: 0.18, rShift: -6 },
      { angle: 0.68, height: 27, sigma: 0.19, rShift: 5 },
      { angle: 1.32, height: 23, sigma: 0.20, rShift: -4 },
      { angle: 1.98, height: 29, sigma: 0.19, rShift: 6 },
      { angle: 2.62, height: 23, sigma: 0.18, rShift: -5 },
    ];

    const farSummits: SoftSummit[] = [
      { angle: -2.32, height: 78, sigma: 0.18, rShift: 10 }, // Tall snowy peak (NW, behind Pinecrest)
      { angle: -1.74, height: 74, sigma: 0.17, rShift: -6 }, // Tall snowy peak (N-NW, frames starting view)
      { angle: -1.28, height: 48, sigma: 0.16, rShift: 8 },  // Soft periwinkle summit (N-NE, frames starting view)
      { angle: -0.74, height: 72, sigma: 0.18, rShift: -8 }, // Tall snowy peak (NE)
      { angle: -0.14, height: 46, sigma: 0.18, rShift: 7 },  // Soft periwinkle dome (East)
      { angle: 0.48, height: 75, sigma: 0.18, rShift: -6 },  // Tall snowy peak (ESE)
      { angle: 1.14, height: 49, sigma: 0.18, rShift: 9 },   // Soft periwinkle dome (SSE)
      { angle: 1.80, height: 77, sigma: 0.18, rShift: -8 },  // Tall snowy peak (SSW)
      { angle: 2.54, height: 50, sigma: 0.18, rShift: 8 },   // Soft periwinkle dome (WSW)
    ];

    const evalSummits = (
      a: number,
      summits: SoftSummit[],
      baseFloor: number,
      waveAmp: number,
    ): { peakH: number; rShift: number } => {
      let peakH = baseFloor + Math.sin(a * 2.0 + 0.5) * waveAmp + Math.cos(a * 3.0 - 0.8) * (waveAmp * 0.55);
      let rShift = Math.sin(a * 3.0 + 0.4) * 5.0;
      for (let i = 0; i < summits.length; i++) {
        const s = summits[i];
        const d = wrapAngleDiff(a, s.angle);
        const w = Math.exp(-0.5 * (d / s.sigma) * (d / s.sigma));
        peakH += s.height * w;
        rShift += s.rShift * w;
      }
      return { peakH, rShift };
    };

    const softDomeCurve = (t: number) => {
      const c = Math.max(0, Math.min(1, t));
      const ss = c * c * (3 - 2 * c);
      return 0.52 * Math.sin(c * Math.PI * 0.5) + 0.48 * ss;
    };

    const buildSoftRangeGeo = (opts: {
      angSegs: number;
      elevSegs: number;
      rInner: number;
      rCrest: number;
      rOuter: number;
      baseY: number;
      summits: SoftSummit[];
      baseFloor: number;
      waveAmp: number;
      isFar: boolean;
    }): THREE.BufferGeometry => {
      const { angSegs, elevSegs, rInner, rCrest, rOuter, baseY, summits, baseFloor, waveAmp, isFar } = opts;
      const cols = angSegs + 1;
      const rows = elevSegs + 1;
      const vertCount = cols * rows;
      const positions = new Float32Array(vertCount * 3);
      const colors = new Float32Array(vertCount * 3);
      const hNormArr = new Float32Array(vertCount);
      const peakHArr = new Float32Array(vertCount);
      const worldYArr = new Float32Array(vertCount);
      const angleArr = new Float32Array(vertCount);

      const crestV = 0.72;
      for (let iv = 0; iv < rows; iv++) {
        const v = iv / elevSegs;
        const isFront = v <= crestV;
        const climbT = isFront ? v / crestV : 1.0 - (v - crestV) / (1.0 - crestV);
        const curve = softDomeCurve(climbT);

        for (let iu = 0; iu < cols; iu++) {
          const uNorm = iu === angSegs ? 0 : iu / angSegs;
          const a = uNorm * Math.PI * 2;
          const { peakH, rShift } = evalSummits(a, summits, baseFloor, waveAmp);

          const localH = baseY + peakH * curve + (iv === 0 ? -4.0 : 0);
          const baseR = isFront
            ? THREE.MathUtils.lerp(rInner, rCrest, climbT)
            : THREE.MathUtils.lerp(rOuter, rCrest, climbT);
          const r = baseR + rShift * climbT;

          const idx = iv * cols + iu;
          positions[idx * 3] = Math.cos(a) * r;
          positions[idx * 3 + 1] = localH;
          positions[idx * 3 + 2] = Math.sin(a) * r;

          hNormArr[idx] = Math.max(0, Math.min(1, (localH - baseY) / Math.max(1, peakH)));
          peakHArr[idx] = peakH;
          worldYArr[idx] = localH;
          angleArr[idx] = a;
        }
      }

      const indices: number[] = [];
      for (let iv = 0; iv < elevSegs; iv++) {
        for (let iu = 0; iu < angSegs; iu++) {
          const a = iv * cols + iu;
          const b = a + 1;
          const c = (iv + 1) * cols + iu;
          const d = c + 1;
          indices.push(a, b, d);
          indices.push(a, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setIndex(indices);
      geo.computeVertexNormals();

      // Seamless normal wrap across iu = 0 and iu = angSegs
      const normAttr = geo.attributes.normal as THREE.BufferAttribute;
      const seamN = new THREE.Vector3();
      for (let iv = 0; iv < rows; iv++) {
        const i0 = iv * cols;
        const i1 = i0 + angSegs;
        seamN
          .set(
            normAttr.getX(i0) + normAttr.getX(i1),
            normAttr.getY(i0) + normAttr.getY(i1),
            normAttr.getZ(i0) + normAttr.getZ(i1),
          )
          .normalize();
        normAttr.setXYZ(i0, seamN.x, seamN.y, seamN.z);
        normAttr.setXYZ(i1, seamN.x, seamN.y, seamN.z);
      }

      const sunDir = new THREE.Vector3(35, 52, 28).normalize();
      const nVec = new THREE.Vector3();
      const col = new THREE.Color();
      const tmp = new THREE.Color();

      // Smooth storybook palettes — zero gray, zero black, zero rock grain!
      const nearShadeGreen = new THREE.Color('#2f8247');
      const nearBaseGreen = new THREE.Color('#42a150');
      const nearMidGreen = new THREE.Color('#5bc055');
      const nearSunTop = new THREE.Color('#80d962');

      const farHazeBase = new THREE.Color('#cce6fc');
      const farPeriwinkleShade = new THREE.Color('#6c8be0');
      const farPeriwinkleMid = new THREE.Color('#83a3ee');
      const farPeriwinkleSun = new THREE.Color('#9db9f8');
      const creamSnowShade = new THREE.Color('#f4efe5');
      const creamSnowSun = new THREE.Color('#fffcf2');

      for (let i = 0; i < vertCount; i++) {
        nVec.set(normAttr.getX(i), normAttr.getY(i), normAttr.getZ(i)).normalize();
        const hNorm = hNormArr[i];
        const peakH = peakHArr[i];
        const worldY = worldYArr[i];
        const a = angleArr[i];
        const sunFace = Math.max(0, nVec.dot(sunDir));

        if (!isFar) {
          // Near rolling green hills: fresh lush storybook greens with warm sunlit crowns
          col.copy(nearShadeGreen).lerp(nearBaseGreen, 0.35 + sunFace * 0.65);
          col.lerp(nearMidGreen, THREE.MathUtils.smoothstep(hNorm, 0.14, 0.64));
          col.lerp(nearSunTop, THREE.MathUtils.smoothstep(hNorm, 0.56, 0.98) * (0.4 + sunFace * 0.6));
        } else {
          // Far mountains: soft periwinkle blue, fading smoothly into pale haze at the base
          col.copy(farPeriwinkleShade).lerp(farPeriwinkleMid, 0.3 + sunFace * 0.5);
          col.lerp(farPeriwinkleSun, Math.max(0, sunFace - 0.35) * 0.8);
          // Smooth atmospheric mist along the lower slopes & valley bases
          const baseHaze = 1.0 - THREE.MathUtils.smoothstep(worldY, 8, 40);
          col.lerp(farHazeBase, baseHaze * 0.84);

          // Smooth creamy snowcaps on the tallest peaks only (no gray or black)
          const tallPeakGate = THREE.MathUtils.smoothstep(peakH, 62, 74);
          const snowWave = Math.sin(a * 5.0 + 0.6) * 2.0 + Math.cos(a * 7.0 - 0.4) * 1.3;
          const snowStartY = 52 + snowWave;
          const snowAmt = THREE.MathUtils.smoothstep(worldY, snowStartY - 3.5, snowStartY + 8.5) * tallPeakGate;
          if (snowAmt > 0.002) {
            tmp.copy(creamSnowShade).lerp(creamSnowSun, 0.38 + sunFace * 0.62);
            col.lerp(tmp, snowAmt);
          }
        }

        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeBoundingSphere();
      return trackGeo(geo);
    };

    // Draw Call 1: Near rolling fresh-green storybook hills
    const nearHillsGeo = buildSoftRangeGeo({
      angSegs: 240,
      elevSegs: 12,
      rInner: 242,
      rCrest: 282,
      rOuter: 332,
      baseY: -6,
      summits: nearSummits,
      baseFloor: 11.5,
      waveAmp: 2.4,
      isFar: false,
    });
    const nearHillsMat = trackMat(
      new THREE.MeshLambertMaterial({
        vertexColors: true,
        fog: true,
      }),
    );
    const nearHillsMesh = new THREE.Mesh(nearHillsGeo, nearHillsMat);
    nearHillsMesh.castShadow = false;
    nearHillsMesh.receiveShadow = false;
    nearHillsMesh.matrixAutoUpdate = false;
    nearHillsMesh.updateMatrix();
    group.add(nearHillsMesh);

    // Draw Call 2: Small clusters of rounded storybook pine trees perched on the near green hills
    const buildRoundedPinePart = (raw: THREE.BufferGeometry, hex: number): THREE.BufferGeometry => {
      const g = raw.index ? raw.toNonIndexed() : raw.clone();
      raw.dispose();
      if (!g.attributes.normal) g.computeVertexNormals();
      for (const k of Object.keys(g.attributes)) {
        if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      }
      const c = new THREE.Color(hex);
      const cnt = g.attributes.position.count;
      const arr = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) {
        arr[i * 3] = c.r;
        arr[i * 3 + 1] = c.g;
        arr[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
      return g;
    };

    const trunkPart = new THREE.CylinderGeometry(0.48, 0.68, 2.4, 6);
    trunkPart.translate(0, 1.2, 0);
    const tierLow = new THREE.SphereGeometry(2.55, 10, 8);
    tierLow.scale(1.0, 1.15, 1.0);
    tierLow.translate(0, 3.5, 0);
    const tierMid = new THREE.SphereGeometry(2.0, 10, 8);
    tierMid.scale(1.0, 1.18, 1.0);
    tierMid.translate(0, 5.55, 0);
    const tierTop = new THREE.SphereGeometry(1.32, 9, 7);
    tierTop.scale(1.0, 1.24, 1.0);
    tierTop.translate(0, 7.2, 0);

    const pineParts = [
      buildRoundedPinePart(trunkPart, 0x7d5336),
      buildRoundedPinePart(tierLow, 0x226b3c),
      buildRoundedPinePart(tierMid, 0x2f854b),
      buildRoundedPinePart(tierTop, 0x45a35d),
    ];
    const hillPineGeo = trackGeo(mergeGeometries(pineParts, false)!);
    pineParts.forEach((p) => p.dispose());

    const hillPineMat = trackMat(
      new THREE.MeshLambertMaterial({
        vertexColors: true,
        fog: true,
      }),
    );

    // Scatter 30 cozy small clusters (3-5 rounded pines each) along the upper sunlit slopes & crowns of the near hills
    const pineMatrices: THREE.Matrix4[] = [];
    const pineDummy = new THREE.Object3D();
    let pSeed = 42917;
    const pRnd = () => {
      pSeed = (pSeed * 1664525 + 1013904223) >>> 0;
      return pSeed / 4294967296;
    };
    const clusterCount = 30;
    for (let cl = 0; cl < clusterCount; cl++) {
      const baseAngle = (cl / clusterCount) * Math.PI * 2 + (pRnd() - 0.5) * 0.11;
      const baseClimb = 0.60 + pRnd() * 0.34;
      const treesInCluster = 3 + Math.floor(pRnd() * 3); // 3-5 trees per cluster
      for (let t = 0; t < treesInCluster; t++) {
        const a = baseAngle + (pRnd() - 0.5) * 0.048;
        const climbT = THREE.MathUtils.clamp(baseClimb + (pRnd() - 0.5) * 0.10, 0.48, 0.96);
        const { peakH, rShift } = evalSummits(a, nearSummits, 11.5, 2.4);
        const r = THREE.MathUtils.lerp(242, 282, climbT) + rShift * climbT;
        const y = -6 + peakH * softDomeCurve(climbT) - 0.5;
        const sc = 1.25 + pRnd() * 0.62;
        pineDummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        pineDummy.rotation.set(0, pRnd() * Math.PI * 2, 0);
        pineDummy.scale.set(sc, sc * (0.94 + pRnd() * 0.22), sc);
        pineDummy.updateMatrix();
        pineMatrices.push(pineDummy.matrix.clone());
      }
    }
    const hillPinesInst = new THREE.InstancedMesh(hillPineGeo, hillPineMat, pineMatrices.length);
    for (let i = 0; i < pineMatrices.length; i++) {
      hillPinesInst.setMatrixAt(i, pineMatrices[i]);
    }
    hillPinesInst.instanceMatrix.needsUpdate = true;
    hillPinesInst.castShadow = false;
    hillPinesInst.receiveShadow = false;
    hillPinesInst.computeBoundingSphere();
    group.add(hillPinesInst);

    // Draw Call 3: Far soft periwinkle-blue rounded mountains with pale base haze & creamy snowcaps
    const farMountainsGeo = buildSoftRangeGeo({
      angSegs: 288,
      elevSegs: 16,
      rInner: 330,
      rCrest: 396,
      rOuter: 470,
      baseY: -10,
      summits: farSummits,
      baseFloor: 10,
      waveAmp: 2.0,
      isFar: true,
    });
    const farMountainsMat = trackMat(
      new THREE.MeshBasicMaterial({
        vertexColors: true,
        fog: true,
      }),
    );
    const farMountainsMesh = new THREE.Mesh(farMountainsGeo, farMountainsMat);
    farMountainsMesh.castShadow = false;
    farMountainsMesh.receiveShadow = false;
    farMountainsMesh.matrixAutoUpdate = false;
    farMountainsMesh.updateMatrix();
    group.add(farMountainsMesh);
  }

  // ---------------------------------------------------------------------------
  // 9. Soft Drifting Sunbeam Motes & Whispering Woods Fireflies
  // ---------------------------------------------------------------------------
  const moteCount = 300;
  const motePos = new Float32Array(moteCount * 3);
  const motePhase = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const isWoods = i < 90;
    const mx = isWoods ? -16 - ((i * 37) % 72) : ((i * 53) % 210) - 105;
    const mz = isWoods ? -18 - ((i * 43) % 72) : ((i * 71) % 210) - 105;
    const my = getTerrainHeight(mx, mz) + 0.8 + (i % 7) * 0.55;
    motePos[i * 3] = mx;
    motePos[i * 3 + 1] = my;
    motePos[i * 3 + 2] = mz;
    motePhase[i] = i * 0.43;
  }
  const moteGeo = trackGeo(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = trackMat(
    new THREE.PointsMaterial({
      map: materials.particleSprite,
      color: 0xfff3b8,
      size: 0.45,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const motesPoints = new THREE.Points(moteGeo, moteMat);
  group.add(motesPoints);

  // ---------------------------------------------------------------------------
  // 10. Animated Countryside Butterflies (Detailed Multi-Wing Patterned Species!)
  // ---------------------------------------------------------------------------
  const butterflies: ButterflyActor[] = [];
  const makeMeadowButterflyTex = (primary: string, border: string, spot: string): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 96, 96);
    ctx.beginPath();
    ctx.moveTo(4, 46);
    ctx.bezierCurveTo(14, 6, 74, 2, 90, 22);
    ctx.bezierCurveTo(94, 38, 76, 52, 52, 52);
    ctx.closePath();
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, 50);
    ctx.bezierCurveTo(32, 48, 70, 56, 72, 74);
    ctx.bezierCurveTo(70, 88, 44, 92, 26, 82);
    ctx.closePath();
    ctx.fillStyle = primary;
    ctx.fill();
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = border;
    ctx.stroke();
    ctx.fillStyle = spot;
    ctx.beginPath();
    ctx.arc(66, 24, 5.5, 0, Math.PI * 2);
    ctx.arc(54, 70, 4.5, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return trackTex(tex);
  };
  const wingGeo = trackGeo(new THREE.PlaneGeometry(0.32, 0.3));
  const bfBodyGeo = trackGeo(new THREE.CapsuleGeometry(0.018, 0.16, 4, 6));
  const bfBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x261d1c, roughness: 0.5 }));
  const bfSpeciesMats = [
    trackMat(new THREE.MeshStandardMaterial({ map: makeMeadowButterflyTex('#ff8c24', '#221814', '#fff5dc'), transparent: true, alphaTest: 0.35, roughness: 0.42, side: THREE.DoubleSide })),
    trackMat(new THREE.MeshStandardMaterial({ map: makeMeadowButterflyTex('#ff7ab3', '#47152e', '#fff0f7'), transparent: true, alphaTest: 0.35, roughness: 0.42, side: THREE.DoubleSide })),
    trackMat(new THREE.MeshStandardMaterial({ map: makeMeadowButterflyTex('#4ac2ff', '#162945', '#e8f9ff'), transparent: true, alphaTest: 0.35, roughness: 0.42, side: THREE.DoubleSide })),
    trackMat(new THREE.MeshStandardMaterial({ map: makeMeadowButterflyTex('#ffd447', '#2b2414', '#ffffff'), transparent: true, alphaTest: 0.35, roughness: 0.42, side: THREE.DoubleSide })),
  ];

  const butterflySpots: Array<[number, number]> = [
    [6, 4],
    [-6, 1],
    [35, 2],
    [47, 10],
    [62, 20],
    [60, -45],
    [-16, -24],
    [-42, 48],
    [12, 20],
    [-26.5, 18.0],
    [-24.5, 16.5],
    [-28.5, 19.5],
  ];

  butterflySpots.forEach(([bx, bz], i) => {
    const bGroup = new THREE.Group();
    const wMat = bfSpeciesMats[i % bfSpeciesMats.length];
    const body = new THREE.Mesh(bfBodyGeo, bfBodyMat);
    body.rotation.x = Math.PI / 2;
    const leftWing = new THREE.Mesh(wingGeo, wMat);
    leftWing.rotation.x = -Math.PI / 2;
    leftWing.scale.x = -1;
    leftWing.position.x = -0.15;
    const rightWing = new THREE.Mesh(wingGeo, wMat);
    rightWing.rotation.x = -Math.PI / 2;
    rightWing.position.x = 0.15;
    bGroup.add(body, leftWing, rightWing);
    const baseY = getTerrainHeight(bx, bz) + 1.45;
    bGroup.position.set(bx, baseY, bz);
    group.add(bGroup);

    butterflies.push({
      group: bGroup,
      leftWing,
      rightWing,
      centerX: bx,
      centerZ: bz,
      baseY,
      radius: 2.2 + (i % 3) * 0.8,
      speed: 0.65 + (i % 4) * 0.16,
      phase: i * 1.4,
      exciteTimer: 0,
      scatterX: 0,
      scatterY: 0,
      scatterZ: 0,
      scatterTimer: 0,
    });
  });

  // ---------------------------------------------------------------------------
  // 11. 3D Active Waypoint Sky Beacon (Shows Where to Go Next!)
  // ---------------------------------------------------------------------------
  const waypointGroup = new THREE.Group();
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe270,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const beamMesh = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.55, 0.95, 28, 16, 1, true)),
    beamMat,
  );
  beamMesh.position.y = 14;
  const waypointRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe270,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const waypointRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(1.5, 1.95, 28)),
    waypointRingMat,
  );
  waypointRing.rotation.x = -Math.PI / 2;
  waypointRing.position.y = 0.12;
  const beaconDiamond = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.65, 0)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffdf66,
        emissive: 0xffb326,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      }),
    ),
  );
  beaconDiamond.position.y = 4.5;
  waypointGroup.add(beamMesh, waypointRing, beaconDiamond);
  waypointGroup.visible = false;
  group.add(waypointGroup);

  let sunbellActive = false;
  let activeTrialId: string | null = null;
  let activeTrialMask = 0;

  // ---------------------------------------------------------------------------
  // Dynamic Update & Interactive Hooks
  // ---------------------------------------------------------------------------
  const triggerMushroomBounce = (index: number) => {
    const actor = bouncyMushrooms[index];
    if (actor) actor.bouncePhase = 1.0;
  };

  const triggerRegrowBellSwing = () => {
    regrowBellSwingTimer = 2.0;
  };

  const triggerSqueakReaction = (playerPos: THREE.Vector3) => {
    for (const b of butterflies) {
      if (Math.hypot(b.group.position.x - playerPos.x, b.group.position.z - playerPos.z) < 9.5) {
        b.exciteTimer = 2.2;
      }
    }
  };

  const setWaypoint = (x: number | null, z: number | null, ready = false) => {
    if (x === null || z === null) {
      waypointGroup.visible = false;
      return;
    }
    waypointGroup.visible = true;
    waypointGroup.position.set(x, getTerrainHeight(x, z), z);
    beamMat.color.setHex(ready ? 0x67e883 : 0xffe270);
    waypointRingMat.color.setHex(ready ? 0x67e883 : 0xffe270);
  };

  let activeTrialNextIndex = 0;

  const setActiveTrial = (courseId: string | null, collectedMask: number) => {
    activeTrialId = courseId;
    activeTrialMask = collectedMask;

    // Determine next uncollected ring index so it gets a bright beacon & guiding orbs
    activeTrialNextIndex = -1;
    if (courseId) {
      const course = TRIAL_COURSES.find((c) => c.id === courseId);
      if (course) {
        for (let i = 0; i < course.rings.length; i++) {
          if ((collectedMask & (1 << i)) === 0) {
            activeTrialNextIndex = i;
            break;
          }
        }
      }
    }

    trialRingGroups.forEach((actors, id) => {
      actors.forEach((actor, idx) => {
        const isCourseActive = id === courseId;
        const isRemaining = isCourseActive && (collectedMask & (1 << idx)) === 0;
        const isNext = isRemaining && idx === activeTrialNextIndex;
        actor.group.visible = isRemaining;
        actor.torus.material = isNext ? nextRingMat : activeRingMat;
        actor.beacon.visible = isNext;
        actor.pointer.visible = isNext;

        // Show airborne breadcrumb orbs leading toward upcoming rings
        const nextRingRemaining = isCourseActive && (collectedMask & (1 << (idx + 1))) === 0;
        actor.crumbsToNext.forEach((orb) => {
          orb.visible = isCourseActive && nextRingRemaining && idx >= activeTrialNextIndex - 1;
        });
      });
    });
  };

  const setCompletedQuests = (completedQuests: string[]) => {
    if (marketBasketVisual) {
      marketBasketVisual.visible = completedQuests.includes('market_restock');
    }
    if (brookWishVisual) {
      brookWishVisual.visible = completedQuests.includes('brook_wish');
    }
    if (woodsRingVisual) {
      woodsRingVisual.visible = completedQuests.includes('woods_ring');
    }
    if (windmillRibbonsGroup) {
      windmillRibbonsGroup.visible = completedQuests.includes('windmill_sails');
    }
    celebrationCakeVisual.visible = completedQuests.includes('hazel_celebration_cake');
    sunbellActive = completedQuests.includes('hilltop_bell');
    crystalQuestActive = completedQuests.includes('ridge_crystals');
    ridgeCrystalMat.emissiveIntensity = crystalQuestActive ? 1.15 : 0.5;
  };

  const triggerCrystalArchChime = () => {
    crystalChimePulse = 2.4;
  };

  // --- 8 BUTTERCUP MEADOWS & MAP OUTSKIRTS INTERACTIVE 3D STRUCTURES WITH VISIBLE ACTION RESULTS! ---
  interface OutdoorSpotRuntime {
    id: string;
    timer: number;
    level: number;
    update: (time: number, dt: number) => void;
    onTrigger: () => void;
  }
  const outdoorSpotRuntimes = new Map<string, OutdoorSpotRuntime>();
  let tractorRootGroup: THREE.Group | null = null;
  let tractorBodyGroup: THREE.Group | null = null;
  let tractorExhaustPuff: THREE.Mesh | null = null;
  let tractorSteeringWheel: THREE.Mesh | null = null;
  const tractorRearWheels: THREE.Group[] = [];
  const tractorFrontWheelPivots: THREE.Group[] = [];
  const tractorFrontWheels: THREE.Group[] = [];
  let tractorWheelSpin = 0;
  let tractorDrivingNow = false;
  let tractorHonkNow = 0;

  const spotWoodMat = materials.woodTimber;
  const spotPlankMat = materials.woodPlank;
  const spotGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf7c948, roughness: 0.3, metalness: 0.35 }),
  );
  const spotCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: 0.8 }));
  const spotRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe34c43, roughness: 0.65 }));
  const spotTealMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3ba89c, roughness: 0.65 }));
  const spotOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf27d28, roughness: 0.62 }));
  const spotLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.72 }));

  for (const spot of OUTDOOR_ACTIVITY_SPOTS) {
    const sg = new THREE.Group();
    const gy = getTerrainHeight(spot.x, spot.z);
    sg.position.set(spot.x, gy, spot.z);
    sg.rotation.y = spot.rotY;
    group.add(sg);

    if (spot.id === 'meadow_apiary') {
      // Honeybee Apiary & Wildflower Press: 3 striped beehives on timber bench + orbiting bees + visible honey jar stack!
      const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.2, 1.35)), spotPlankMat);
      bench.position.set(0, 0.72, 0);
      bench.castShadow = true;
      bench.receiveShadow = true;
      sg.add(bench);
      [-1.6, 1.6].forEach((lx) => {
        [-0.48, 0.48].forEach((lz) => {
          const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 8)), spotWoodMat);
          leg.position.set(lx, 0.36, lz);
          sg.add(leg);
        });
      });

      const hiveColors = [0xf7c948, 0xf2b138, 0xffe073];
      [-1.15, 0, 1.15].forEach((hx, hi) => {
        const hive = new THREE.Group();
        hive.position.set(hx, 0.82, -0.05);
        for (let tier = 0; tier < 3; tier++) {
          const box = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(0.76 - tier * 0.03, 0.28, 0.76 - tier * 0.03)),
            trackMat(new THREE.MeshStandardMaterial({ color: hiveColors[(hi + tier) % 3], roughness: 0.65 })),
          );
          box.position.y = 0.14 + tier * 0.29;
          box.castShadow = true;
          hive.add(box);
        }
        const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.1, 0.88)), spotWoodMat);
        roof.position.y = 0.96;
        roof.rotation.x = 0.1;
        const slot = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.28, 0.08, 0.05)),
          trackMat(new THREE.MeshStandardMaterial({ color: 0x2b1d12, roughness: 0.95 })),
        );
        slot.position.set(0, 0.12, 0.39);
        hive.add(roof, slot);
        sg.add(hive);
      });

      // Visible honey jars on front harvest stool (appear & stack when harvested!)
      const jarTable = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.62, 0.56, 12)), spotWoodMat);
      jarTable.position.set(0, 0.28, 1.38);
      sg.add(jarTable);
      const honeyJars: THREE.Group[] = [];
      const honeyGlassMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xffb81c,
          emissive: 0xd97706,
          emissiveIntensity: 0.38,
          roughness: 0.22,
        }),
      );
      [[-0.22, 0.56, 0.08], [0.22, 0.56, 0.08], [0, 0.56, -0.18], [0, 0.88, -0.04]].forEach(([jx, jy, jz]) => {
        const jg = new THREE.Group();
        jg.position.set(jx, jy, 1.38 + jz);
        const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.28, 10)), honeyGlassMat);
        pot.position.y = 0.14;
        const lid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 10)), spotRedMat);
        lid.position.y = 0.3;
        jg.add(pot, lid);
        jg.visible = false;
        sg.add(jg);
        honeyJars.push(jg);
      });

      // Orbiting 3D honeybees!
      const bees: Array<{ mesh: THREE.Group; phase: number; r: number }> = [];
      const beeYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffd22e, roughness: 0.45 }));
      const beeBlackMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1c1714, roughness: 0.6 }));
      const beeWingMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.72, roughness: 0.2 }));
      for (let b = 0; b < 6; b++) {
        const bg = new THREE.Group();
        const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), beeYellowMat);
        body.scale.set(1.0, 0.85, 1.45);
        const stripe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.086, 0.086, 0.05, 8)), beeBlackMat);
        stripe.rotation.x = Math.PI / 2;
        const wL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 6, 6)), beeWingMat);
        wL.scale.set(1.2, 0.18, 0.7);
        wL.position.set(-0.08, 0.07, 0);
        const wR = wL.clone();
        wR.position.x = 0.08;
        bg.add(body, stripe, wL, wR);
        sg.add(bg);
        bees.push({ mesh: bg, phase: b * 1.1, r: 1.45 + (b % 3) * 0.45 });
      }

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.0;
          rt.level = Math.min(honeyJars.length, rt.level + 1);
          honeyJars.forEach((j, idx) => {
            j.visible = idx < rt.level;
          });
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          const speed = rt.timer > 0 ? 4.4 : 1.7;
          bees.forEach((b) => {
            const a = time * speed + b.phase;
            b.mesh.position.set(
              Math.cos(a) * b.r,
              1.65 + Math.sin(time * 4.2 + b.phase) * 0.35 + (rt.timer > 0 ? 0.45 : 0),
              Math.sin(a * 1.2) * b.r * 0.72,
            );
            b.mesh.rotation.y = -a;
          });
          honeyJars.forEach((j, idx) => {
            if (j.visible && rt.timer > 0) {
              const pulse = 1 + Math.sin(time * 9 + idx) * 0.08 * Math.min(1, rt.timer);
              j.scale.setScalar(pulse);
            } else {
              j.scale.setScalar(1);
            }
          });
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'meadow_ring_toss') {
      // Carrot-Hoop Toss Carnival Booth with striped awning + 3 giant carrot pegs + animated spinning toss hoops!
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 1.0, 1.25)), spotPlankMat);
      counter.position.set(0, 0.5, -0.55);
      counter.castShadow = true;
      sg.add(counter);
      [-1.85, 1.85].forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.11, 2.95, 8)), spotWoodMat);
        post.position.set(px, 1.48, -0.55);
        sg.add(post);
      });
      for (let s = 0; s < 5; s++) {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.82, 0.12, 1.85)),
          s % 2 === 0 ? spotRedMat : spotCreamMat,
        );
        stripe.position.set(-1.64 + s * 0.82, 2.92, -0.32);
        stripe.rotation.x = 0.2;
        stripe.castShadow = true;
        sg.add(stripe);
      }
      // 3 giant wooden carrot pegs standing upright in front!
      const pegXs = [-1.05, 0, 1.05];
      pegXs.forEach((cx) => {
        const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 0.14, 12)), spotWoodMat);
        base.position.set(cx, 0.07, 1.18);
        const carrot = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.22, 1.12, 10)), spotOrangeMat);
        carrot.position.set(cx, 0.68, 1.18);
        carrot.castShadow = true;
        const frond = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.42, 7)), spotLeafMat);
        frond.position.set(cx, 1.32, 1.18);
        frond.rotation.x = Math.PI;
        sg.add(base, carrot, frond);
      });

      // 3 tossed rings that visibly arc & land around the carrot pegs!
      const hoopColors = [0xffcf33, 0x45c4b0, 0xf25c78];
      const hoops: THREE.Mesh[] = hoopColors.map((col, idx) => {
        const hm = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.34, 0.055, 10, 20)),
          trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.15 })),
        );
        hm.rotation.x = Math.PI / 2;
        hm.position.set(pegXs[idx], 0.24, 1.18);
        hm.visible = false;
        sg.add(hm);
        return hm;
      });

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 2.6;
          rt.level += 1;
          hoops.forEach((h) => {
            h.visible = true;
          });
        },
        update: (time, dt) => {
          if (rt.timer > 0) {
            rt.timer = Math.max(0, rt.timer - dt);
            const prog = 1 - rt.timer / 2.6;
            hoops.forEach((h, idx) => {
              const localP = THREE.MathUtils.clamp((prog - idx * 0.16) / 0.52, 0, 1);
              if (localP <= 0) {
                h.position.set(0, 1.15, 2.9);
              } else {
                const arcY = Math.sin(localP * Math.PI) * 1.95;
                h.position.set(
                  THREE.MathUtils.lerp(0, pegXs[idx], localP),
                  THREE.MathUtils.lerp(1.15, 0.22 + idx * 0.05, localP) + arcY,
                  THREE.MathUtils.lerp(2.9, 1.18, localP),
                );
                h.rotation.z = (1 - localP) * Math.PI * 5;
                h.rotation.x = Math.PI / 2 + Math.sin(localP * Math.PI) * 0.45;
              }
            });
          } else if (rt.level > 0) {
            hoops.forEach((h, idx) => {
              h.position.set(pegXs[idx], 0.22 + (idx % 2) * 0.05, 1.18);
              h.rotation.set(Math.PI / 2, 0, Math.sin(time * 2 + idx) * 0.08);
            });
          }
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'meadow_pumpkin_patch') {
      // Smiling Bunny-Eared Scarecrow + Giant Ribbed Prize Pumpkin (squashes & springs when bounced!)
      const makePumpkin = (r: number, h: number, colorHex: number) => {
        const pg = new THREE.Group();
        const pMat = trackMat(new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.62 }));
        for (let k = 0; k < 6; k++) {
          const lobe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(r * 0.68, 12, 10)), pMat);
          const a = (k / 6) * Math.PI * 2;
          lobe.scale.set(0.85, h / r, 0.85);
          lobe.position.set(Math.cos(a) * r * 0.34, h * 0.56, Math.sin(a) * r * 0.34);
          lobe.castShadow = true;
          pg.add(lobe);
        }
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.14, r * 0.55, 8)), spotLeafMat);
        stem.position.y = h * 1.16;
        stem.rotation.z = 0.22;
        pg.add(stem);
        return pg;
      };

      const giantPumpkin = makePumpkin(1.35, 1.15, 0xf2761d);
      giantPumpkin.position.set(0, 0, 0.65);
      sg.add(giantPumpkin);
      [[-1.85, 0.55, 0.58, 0xe8641a], [1.75, 0.72, 0.62, 0xf79428], [-1.3, 1.8, 0.45, 0xffaa33]].forEach(([px, pz, pr, col]) => {
        const sp = makePumpkin(pr, pr * 0.85, col);
        sp.position.set(px, 0, pz);
        sg.add(sp);
      });

      // Cute Bunny-Eared Scarecrow standing behind the prize pumpkin!
      const sc = new THREE.Group();
      sc.position.set(0, 0, -1.25);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.11, 2.9, 8)), spotWoodMat);
      pole.position.y = 1.45;
      const cross = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.07, 2.25, 8)), spotWoodMat);
      cross.rotation.z = Math.PI / 2;
      cross.position.y = 1.95;
      const overallsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6fa8, roughness: 0.78 }));
      const shirtMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe65245, roughness: 0.75 }));
      const strawMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0c954, roughness: 0.82 }));
      const shirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.44, 0.92, 12)), shirtMat);
      shirt.position.y = 1.72;
      const bib = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.55, 0.48)), overallsMat);
      bib.position.y = 1.48;
      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.38, 12, 10)), strawMat);
      head.position.y = 2.48;
      const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 0.08, 16)), strawMat);
      hatBrim.position.y = 2.78;
      const hatCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.4, 0.34, 14)), strawMat);
      hatCrown.position.y = 2.96;
      // Plush floppy straw bunny ears poking through the hat!
      [-0.2, 0.2].forEach((ex) => {
        const ear = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.08, 0.44, 6, 8)), strawMat);
        ear.position.set(ex, 3.3, 0);
        ear.rotation.z = ex * -0.6;
        sc.add(ear);
      });
      sc.add(pole, cross, shirt, bib, head, hatBrim, hatCrown);
      sg.add(sc);

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 1.8;
        },
        update: (time, dt) => {
          if (rt.timer > 0) {
            rt.timer = Math.max(0, rt.timer - dt);
            const sq = Math.sin(rt.timer * 18) * 0.24 * (rt.timer / 1.8);
            giantPumpkin.scale.set(1 + sq, 1 - sq * 1.15, 1 + sq);
          } else {
            giantPumpkin.scale.set(1, 1, 1);
          }
          sc.rotation.z = Math.sin(time * 1.6) * 0.05;
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'outskirt_balloon') {
      // Tethered Starlight Hot Air Balloon on Stone Pad — fires burner & visibly rises skyward!
      const pad = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(3.2, 3.45, 0.24, 24)),
        materials.stone,
      );
      pad.position.y = 0.12;
      pad.receiveShadow = true;
      sg.add(pad);

      const rig = new THREE.Group();
      rig.position.y = 0.24;
      sg.add(rig);

      const wickerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb87b3b, roughness: 0.85 }));
      const basket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.55, 1.12, 1.55)), wickerMat);
      basket.position.y = 0.56;
      basket.castShadow = true;
      rig.add(basket);
      // 4 support struts from basket up to envelope
      [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(([rx, rz]) => {
        const rope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 2.2, 6)), spotWoodMat);
        rope.position.set(rx, 1.95, rz);
        rig.add(rope);
      });

      const flameMat = trackMat(
        new THREE.MeshBasicMaterial({ color: 0xffae24, transparent: true, opacity: 0.92 }),
      );
      const burnerFlame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.92, 10)), flameMat);
      burnerFlame.position.set(0, 2.15, 0);
      burnerFlame.visible = false;
      rig.add(burnerFlame);

      // Colorful 8-gore striped hot air balloon envelope!
      const balloonPalette = [0xe84c5c, 0xffd147, 0x3db5a8, 0x7b63e8];
      for (let gIdx = 0; gIdx < 8; gIdx++) {
        const gore = new THREE.Mesh(
          trackGeo(
            new THREE.SphereGeometry(
              2.55,
              10,
              14,
              (gIdx / 8) * Math.PI * 2,
              (Math.PI * 2) / 8 + 0.02,
              0,
              Math.PI * 0.82,
            ),
          ),
          trackMat(new THREE.MeshStandardMaterial({ color: balloonPalette[gIdx % 4], roughness: 0.55 })),
        );
        gore.scale.set(1, 1.18, 1);
        gore.position.y = 5.15;
        gore.castShadow = true;
        rig.add(gore);
      }
      const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 0.92, 0.65, 16)), spotGoldMat);
      skirt.position.y = 2.82;
      rig.add(skirt);

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 6.5;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          const lift = rt.timer > 0 ? Math.sin((rt.timer / 6.5) * Math.PI) * 4.8 : 0;
          rig.position.y = 0.24 + lift + Math.sin(time * 1.4) * 0.14;
          rig.rotation.y = Math.sin(time * 0.65) * 0.18;
          burnerFlame.visible = rt.timer > 1.2;
          if (burnerFlame.visible) {
            burnerFlame.scale.set(1 + Math.sin(time * 28) * 0.16, 1 + Math.cos(time * 32) * 0.22, 1);
          }
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'outskirt_fairy_ring') {
      // 7 Musical Pastel Toadstools + Crystal Woodland Harp — lights up in a rainbow wave!
      const harpPost = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.1, 10, 20, Math.PI * 1.35)), spotGoldMat);
      harpPost.position.set(0, 1.45, 0);
      harpPost.rotation.z = -0.35;
      sg.add(harpPost);
      const harpBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.72, 0.5, 12)), materials.stone);
      harpBase.position.y = 0.25;
      sg.add(harpBase);
      for (let s = 0; s < 5; s++) {
        const str = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.45 - s * 0.15, 6)), spotCreamMat);
        str.position.set(-0.35 + s * 0.18, 1.35, 0);
        sg.add(str);
      }

      const rainbowHex = [0xff6b9d, 0xffa84c, 0xffe45e, 0x5ee09a, 0x4cc9f0, 0x8d7bff, 0xd47eff];
      const toadMats: THREE.MeshStandardMaterial[] = [];
      const toadMeshes: THREE.Group[] = [];
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const mg = new THREE.Group();
        mg.position.set(Math.cos(a) * 2.85, 0, Math.sin(a) * 2.85);
        const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.24, 0.72, 10)), spotCreamMat);
        stem.position.y = 0.36;
        const capMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: rainbowHex[k],
            emissive: rainbowHex[k],
            emissiveIntensity: 0.22,
            roughness: 0.4,
          }),
        );
        const cap = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.54, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
          capMat,
        );
        cap.position.y = 0.72;
        mg.add(stem, cap);
        sg.add(mg);
        toadMats.push(capMat);
        toadMeshes.push(mg);
      }

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.2;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          toadMats.forEach((m, idx) => {
            if (rt.timer > 0) {
              const wave = Math.max(0, Math.sin(time * 7.5 - idx * 0.85));
              m.emissiveIntensity = 0.3 + wave * 1.4;
              toadMeshes[idx].scale.setScalar(1 + wave * 0.24);
            } else {
              m.emissiveIntensity = 0.22 + Math.sin(time * 2 + idx) * 0.08;
              toadMeshes[idx].scale.setScalar(1);
            }
          });
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'outskirt_cider_stand') {
      // Rustic Orchard Cider Stand + Oak Barrels + Sparkling Apple Cider Mugs that visibly appear on counter!
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.05, 1.3)), spotPlankMat);
      counter.position.set(0, 0.525, 0);
      counter.castShadow = true;
      sg.add(counter);
      [-1.65, 1.65].forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 2.75, 8)), spotWoodMat);
        post.position.set(px, 1.38, -0.42);
        sg.add(post);
      });
      const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.1, 0.14, 1.9)), spotRedMat);
      roof.position.set(0, 2.78, 0.06);
      roof.rotation.x = 0.18;
      roof.castShadow = true;
      sg.add(roof);
      // Giant Oak Cider Barrel beside the stand
      const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.55, 0.55, 1.15, 14)), spotWoodMat);
      barrel.position.set(-2.35, 0.58, 0.12);
      barrel.castShadow = true;
      sg.add(barrel);

      const ciderMugs: THREE.Group[] = [];
      const ciderAmberMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xe68a1e, emissive: 0xb45309, emissiveIntensity: 0.35, roughness: 0.24 }),
      );
      [-0.75, 0, 0.75].forEach((mx) => {
        const mg = new THREE.Group();
        mg.position.set(mx, 1.06, 0.28);
        const mug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.12, 0.28, 10)), ciderAmberMat);
        mug.position.y = 0.14;
        const foam = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), spotCreamMat);
        foam.scale.set(1, 0.45, 1);
        foam.position.y = 0.29;
        mg.add(mug, foam);
        mg.visible = false;
        sg.add(mg);
        ciderMugs.push(mg);
      });

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.0;
          rt.level = Math.min(ciderMugs.length, rt.level + 1);
          ciderMugs.forEach((m, i) => {
            m.visible = i < rt.level;
          });
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          ciderMugs.forEach((m, idx) => {
            if (m.visible && rt.timer > 0) {
              m.position.y = 1.06 + Math.abs(Math.sin(time * 7 + idx)) * 0.12 * Math.min(1, rt.timer);
            } else {
              m.position.y = 1.06;
            }
          });
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'outskirt_campfire_lookout') {
      // Pinecrest Marshmallow Campfire Lookout: stone ring, flickering 3-layer flame, log benches, marshmallow stick!
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        const rock = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.32, 0)), materials.stone);
        rock.scale.set(1.1, 0.65, 0.9);
        rock.position.set(Math.cos(a) * 1.1, 0.18, Math.sin(a) * 1.1);
        sg.add(rock);
      }
      const fOuter = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.54, 1.25, 10)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xff5a1f, transparent: true, opacity: 0.88 })),
      );
      fOuter.position.y = 0.65;
      const fInner = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.32, 0.92, 10)),
        trackMat(new THREE.MeshBasicMaterial({ color: 0xffe04a, transparent: true, opacity: 0.95 })),
      );
      fInner.position.y = 0.54;
      sg.add(fOuter, fInner);

      // Cozy rustic log benches
      [-2.35, 2.35].forEach((bx) => {
        const log = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.34, 2.2, 10)), spotWoodMat);
        log.rotation.x = Math.PI / 2;
        log.position.set(bx, 0.32, 0);
        log.castShadow = true;
        sg.add(log);
      });

      // Marshmallow roasting stick pivot (dips over fire & toasts golden when triggered!)
      const stickPivot = new THREE.Group();
      stickPivot.position.set(0, 0.72, 1.55);
      const stick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.03, 1.55, 6)), spotWoodMat);
      stick.rotation.x = -Math.PI / 2;
      stick.position.z = -0.75;
      const mallowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.55 }));
      const mallow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10)), mallowMat);
      mallow.rotation.x = Math.PI / 2;
      mallow.position.z = -1.48;
      stickPivot.add(stick, mallow);
      sg.add(stickPivot);

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.2;
          mallowMat.color.setHex(0xfffaf0);
        },
        update: (time, dt) => {
          fOuter.scale.set(1 + Math.sin(time * 13) * 0.12, 1 + Math.cos(time * 16) * 0.2, 1 + Math.cos(time * 11) * 0.12);
          fInner.scale.set(1 + Math.cos(time * 17) * 0.14, 1 + Math.sin(time * 20) * 0.22, 1);
          if (rt.timer > 0) {
            rt.timer = Math.max(0, rt.timer - dt);
            const p = 1 - rt.timer / 4.2;
            stickPivot.rotation.x = -0.18 + Math.sin(p * Math.PI) * 0.36;
            mallowMat.color.lerpColors(new THREE.Color(0xfffaf0), new THREE.Color(0xe6a145), Math.min(1, p * 1.25));
          } else {
            stickPivot.rotation.x = 0.22;
          }
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'outskirt_sandcastle_cove') {
      // Sunny Beach Blanket + Striped Umbrella + Buildable 3-Tier 3D Sandcastle!
      const sandMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xedd292, roughness: 0.9 }));
      const towel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.05, 1.8)), spotTealMat);
      towel.position.set(-2.2, 0.04, 0.6);
      towel.rotation.y = 0.24;
      sg.add(towel);
      const uPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8)), spotWoodMat);
      uPole.position.set(-2.6, 1.4, -0.2);
      const uTop = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(1.75, 0.65, 10)),
        spotRedMat,
      );
      uTop.position.set(-2.6, 2.75, -0.2);
      uTop.castShadow = true;
      sg.add(uPole, uTop);

      // 3-Tier Buildable Sandcastle (grows visibly with each interaction!)
      const tier1 = new THREE.Group();
      const baseBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.78, 2.3)), sandMat);
      baseBox.position.y = 0.39;
      baseBox.castShadow = true;
      tier1.add(baseBox);
      [[-1.08, -1.08], [1.08, -1.08], [-1.08, 1.08], [1.08, 1.08]].forEach(([tx, tz]) => {
        const turret = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.36, 1.08, 12)), sandMat);
        turret.position.set(tx, 0.54, tz);
        turret.castShadow = true;
        tier1.add(turret);
      });
      sg.add(tier1);

      const tier2 = new THREE.Group();
      const midKeep = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.88, 1.42)), sandMat);
      midKeep.position.y = 1.18;
      midKeep.castShadow = true;
      tier2.add(midKeep);
      [[-0.68, -0.68], [0.68, -0.68], [-0.68, 0.68], [0.68, 0.68]].forEach(([tx, tz]) => {
        const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.52, 10)), spotTealMat);
        cone.position.set(tx, 1.28, tz);
        tier2.add(cone);
      });
      tier2.visible = false;
      sg.add(tier2);

      const tier3 = new THREE.Group();
      const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.44, 1.05, 12)), sandMat);
      spire.position.y = 2.08;
      const spireRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.46, 0.62, 12)), spotRedMat);
      spireRoof.position.y = 2.86;
      const flagPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6)), spotWoodMat);
      flagPole.position.y = 3.35;
      const pennant = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.22, 0.04)), spotGoldMat);
      pennant.position.set(0.21, 3.52, 0);
      tier3.add(spire, spireRoof, flagPole, pennant);
      tier3.visible = false;
      sg.add(tier3);

      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 1,
        onTrigger: () => {
          rt.timer = 1.6;
          rt.level = rt.level >= 3 ? 3 : rt.level + 1;
          tier2.visible = rt.level >= 2;
          tier3.visible = rt.level >= 3;
        },
        update: (time, dt) => {
          if (rt.timer > 0) {
            rt.timer = Math.max(0, rt.timer - dt);
            const pop = 1 + Math.sin((rt.timer / 1.6) * Math.PI) * 0.12;
            tier1.scale.setScalar(pop);
            tier2.scale.setScalar(pop);
            tier3.scale.setScalar(pop);
          } else {
            tier1.scale.setScalar(1);
            tier2.scale.setScalar(1);
            tier3.scale.setScalar(1);
          }
          if (tier3.visible) {
            pennant.rotation.y = Math.sin(time * 5.2) * 0.28;
          }
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'farm_tractor') {
      // Drivable Cherry-Red Buttercup Farm Tractor with open seat, steering wheel, brass headlights, spinning treaded wheels & puffing smokestack!
      const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.92 }));
      const chromeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9e1e8, roughness: 0.25, metalness: 0.78 }));
      const headlightMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0xfff4c2,
          emissive: 0xffd266,
          emissiveIntensity: 0.85,
          roughness: 0.2,
        }),
      );
      const seatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b2619, roughness: 0.76 }));
      const tractorBody = new THREE.Group();
      tractorRootGroup = sg;
      tractorBodyGroup = tractorBody;

      // Engine hood & radiator nose
      const engineHood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.82, 1.55)), spotRedMat);
      engineHood.position.set(0, 1.24, 0.65);
      engineHood.castShadow = true;
      const hoodCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.56, 0.58, 1.52, 14)), spotRedMat);
      hoodCap.rotation.x = Math.PI / 2;
      hoodCap.scale.set(1.0, 1.0, 0.48);
      hoodCap.position.set(0, 1.62, 0.65);
      const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.66, 0.12)), spotGoldMat);
      grille.position.set(0, 1.24, 1.44);
      const lowerFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.04, 0.34, 2.35)), tireMat);
      lowerFrame.position.set(0, 0.72, 0.08);

      // Pair of round brass headlights
      [-0.56, 0.56].forEach((hx) => {
        const lampHousing = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.12, 0.18, 10)), chromeMat);
        lampHousing.rotation.x = Math.PI / 2;
        lampHousing.position.set(hx, 1.38, 1.36);
        const lampLens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.12, 10)), headlightMat);
        lampLens.position.set(hx, 1.38, 1.46);
        tractorBody.add(lampHousing, lampLens);
      });

      // Open driver platform, cozy cushioned tractor seat, steering column & wheel, rear fenders & golden sun canopy!
      const floorPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.12, 1.15)), tireMat);
      floorPlate.position.set(0, 0.94, -0.58);
      const seatBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.74, 0.14, 0.64)), seatMat);
      seatBase.position.set(0, 1.38, -0.68);
      const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.72, 0.48, 0.14)), seatMat);
      seatBack.position.set(0, 1.62, -0.96);
      const dash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.96, 0.44, 0.28)), spotRedMat);
      dash.position.set(0, 1.36, -0.02);
      const steerCol = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.05, 0.55, 8)), chromeMat);
      steerCol.position.set(0, 1.64, -0.14);
      steerCol.rotation.x = -0.58;
      const steerWheel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.038, 8, 16)), tireMat);
      steerWheel.position.set(0, 1.84, -0.28);
      steerWheel.rotation.x = Math.PI * 0.34;
      tractorSteeringWheel = steerWheel;

      // Four open canopy posts & sunny golden roof so the bunny is clearly visible while driving!
      const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.12, 1.32)), spotGoldMat);
      roof.position.set(0, 2.74, -0.64);
      roof.castShadow = true;
      [
        [-0.68, -0.08],
        [0.68, -0.08],
        [-0.68, -1.2],
        [0.68, -1.2],
      ].forEach(([px, pz]) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.045, 1.76, 6)), chromeMat);
        post.position.set(px, 1.84, pz);
        tractorBody.add(post);
      });

      // Side rear wheel fenders
      [-0.86, 0.86].forEach((fx) => {
        const fender = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.12, 1.15)), spotRedMat);
        fender.position.set(fx, 1.56, -0.56);
        tractorBody.add(fender);
      });

      // Chrome smokestack & puff cloud
      const exhaust = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.095, 1.12, 8)), chromeMat);
      exhaust.position.set(0.46, 2.02, 0.96);
      const puff = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.28, 10, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 })),
      );
      puff.position.set(0.46, 2.74, 0.96);
      puff.visible = false;
      tractorExhaustPuff = puff;
      tractorBody.add(engineHood, hoodCap, grille, lowerFrame, floorPlate, seatBase, seatBack, dash, steerCol, steerWheel, roof, exhaust, puff);

      // Giant spinning rear treaded wheels + steering front wheels
      [-0.92, 0.92].forEach((wx) => {
        const rearPivot = new THREE.Group();
        rearPivot.position.set(wx, 0.78, -0.58);
        const rearTire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.78, 0.78, 0.4, 18)), tireMat);
        rearTire.rotation.z = Math.PI / 2;
        rearTire.castShadow = true;
        const rearHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.36, 0.36, 0.44, 12)), spotGoldMat);
        rearHub.rotation.z = Math.PI / 2;
        const lugBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.14, 0.64)), chromeMat);
        rearPivot.add(rearTire, rearHub, lugBar);
        tractorBody.add(rearPivot);
        tractorRearWheels.push(rearPivot);

        const frontSteerPivot = new THREE.Group();
        frontSteerPivot.position.set(wx * 0.84, 0.48, 1.12);
        const frontSpinGroup = new THREE.Group();
        const frontTire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.48, 0.48, 0.28, 14)), tireMat);
        frontTire.rotation.z = Math.PI / 2;
        frontTire.castShadow = true;
        const frontHub = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.31, 10)), spotGoldMat);
        frontHub.rotation.z = Math.PI / 2;
        const frontSpoke = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.33, 0.1, 0.38)), chromeMat);
        frontSpinGroup.add(frontTire, frontHub, frontSpoke);
        frontSteerPivot.add(frontSpinGroup);
        tractorBody.add(frontSteerPivot);
        tractorFrontWheelPivots.push(frontSteerPivot);
        tractorFrontWheels.push(frontSpinGroup);
      });
      sg.add(tractorBody);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 2.4;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          const chugActive = tractorDrivingNow || rt.timer > 0 || tractorHonkNow > 0;
          if (chugActive) {
            const amp = tractorHonkNow > 0 ? 0.07 : tractorDrivingNow ? 0.012 : 0.07 * Math.min(1, rt.timer);
            const freq = tractorDrivingNow ? 10 : 18;
            tractorBody.position.y = Math.abs(Math.sin(time * freq)) * amp;
            puff.visible = true;
            const cyc = (time * 3.8) % 1;
            puff.position.y = 2.68 + cyc * 1.35;
            puff.scale.setScalar(0.45 + cyc * 1.35);
          } else {
            tractorBody.position.y = 0;
            puff.visible = false;
          }
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_alpine_gazebo') {
      // NW Alpine Summit Spyglass Gazebo
      const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.1, 3.4, 0.5, 6)), materials.stone);
      plinth.position.y = 0.25;
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.6, 2.0, 6)), spotTealMat);
      roof.position.y = 4.25;
      roof.castShadow = true;
      sg.add(plinth, roof);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 3.0, 8)), spotWoodMat);
        post.position.set(Math.cos(a) * 2.55, 1.95, Math.sin(a) * 2.55);
        sg.add(post);
      }
      const spyglass = new THREE.Group();
      spyglass.position.set(0, 1.65, 1.45);
      const stand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.1, 0.16, 1.2, 8)), spotGoldMat);
      stand.position.y = -0.6;
      const tube = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.08, 1.25, 10)), spotGoldMat);
      tube.rotation.x = Math.PI * 0.42;
      spyglass.add(stand, tube);
      sg.add(spyglass);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 3.2;
        },
        update: (time, dt) => {
          if (rt.timer > 0) {
            rt.timer = Math.max(0, rt.timer - dt);
            spyglass.rotation.y = Math.sin(time * 4.5) * 0.75;
          } else {
            spyglass.rotation.y = Math.sin(time * 0.6) * 0.25;
          }
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_crystal_shrine') {
      // N Northern Crystal Chime Shrine
      const crystalMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x0ea5e9, emissiveIntensity: 0.7, roughness: 0.18, metalness: 0.35 }),
      );
      const altar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.0, 0.48, 12)), materials.stone);
      altar.position.y = 0.24;
      [-2.1, 2.1].forEach((px) => {
        const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 3.8, 10)), materials.stone);
        col.position.set(px, 2.1, 0);
        col.castShadow = true;
        sg.add(col);
      });
      const arch = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.1, 0.28, 8, 16, Math.PI)), materials.stone);
      arch.position.y = 3.9;
      sg.add(altar, arch);
      const cluster = new THREE.Group();
      cluster.position.y = 2.4;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const c = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(i === 0 ? 0.65 : 0.36, 0)), crystalMat);
        c.scale.set(0.75, 1.65, 0.75);
        c.position.set(i === 0 ? 0 : Math.cos(a) * 0.95, i === 0 ? 0 : Math.sin(i) * 0.3, i === 0 ? 0 : Math.sin(a) * 0.95);
        cluster.add(c);
      }
      sg.add(cluster);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 3.5;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          const boost = rt.timer > 0 ? 4.2 : 0.85;
          cluster.rotation.y += dt * boost;
          cluster.position.y = 2.4 + Math.sin(time * 2.5) * 0.22;
          crystalMat.emissiveIntensity = rt.timer > 0 ? 1.5 : 0.65 + Math.sin(time * 2.2) * 0.15;
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_koi_pagoda') {
      // NE Blossom Koi Pagoda (3-tier vermilion & gold pavilion with swaying glowing lanterns!)
      const vermilionMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.55 }));
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 0.55, 4.4)), materials.stone);
      base.position.y = 0.27;
      sg.add(base);
      const lanternMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xff922b, emissiveIntensity: 0.75, roughness: 0.35 }),
      );
      const lanterns: THREE.Mesh[] = [];
      [
        { y: 1.8, w: 3.2, roofW: 4.5 },
        { y: 3.9, w: 2.3, roofW: 3.4 },
        { y: 5.7, w: 1.5, roofW: 2.4 },
      ].forEach((tier, ti) => {
        const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tier.w, 1.5, tier.w)), vermilionMat);
        box.position.y = tier.y;
        box.castShadow = true;
        const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(tier.roofW * 0.78, 0.95, 4)), spotGoldMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = tier.y + 1.1;
        sg.add(box, roof);
        if (ti === 0) {
          [[-1.85, -1.85], [1.85, -1.85], [-1.85, 1.85], [1.85, 1.85]].forEach(([lx, lz]) => {
            const lan = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), lanternMat);
            lan.scale.set(0.85, 1.35, 0.85);
            lan.position.set(lx, 2.35, lz);
            sg.add(lan);
            lanterns.push(lan);
          });
        }
      });
      const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.14, 1.2, 8)), spotGoldMat);
      spire.position.y = 7.45;
      sg.add(spire);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.0;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          lanternMat.emissiveIntensity = rt.timer > 0 ? 1.8 : 0.7;
          lanterns.forEach((l, li) => {
            l.position.y = 2.35 + Math.sin(time * (rt.timer > 0 ? 6 : 2.2) + li) * 0.12;
          });
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_kite_cliffs') {
      // E Breezy Kite-Flying Cliffs (wooden spool reel + 3 colorful soaring kites!)
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 2.2, 8)), spotWoodMat);
      post.position.y = 1.1;
      const spool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12)), spotGoldMat);
      spool.rotation.z = Math.PI / 2;
      spool.position.set(0, 1.55, 0.32);
      sg.add(post, spool);
      const kiteColors = [0xff4d6d, 0x38bdf8, 0xfacc15];
      const kites: THREE.Group[] = [];
      kiteColors.forEach((col, ki) => {
        const kg = new THREE.Group();
        const kMat = trackMat(new THREE.MeshStandardMaterial({ color: col, roughness: 0.45, side: THREE.DoubleSide }));
        const diamond = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.75, 0)), kMat);
        diamond.scale.set(0.85, 1.3, 0.12);
        const tail1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.45, 0.08)), spotGoldMat);
        tail1.position.y = -1.25;
        const tail2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.4, 0.08)), spotTealMat);
        tail2.position.y = -1.85;
        kg.add(diamond, tail1, tail2);
        kg.position.set((ki - 1) * 2.1, 5.2 + ki * 0.85, -1.5);
        sg.add(kg);
        kites.push(kg);
      });
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.2;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          const lift = rt.timer > 0 ? Math.sin((rt.timer / 4.2) * Math.PI) * 3.8 : 0;
          kites.forEach((k, ki) => {
            k.position.y = 5.2 + ki * 0.85 + lift + Math.sin(time * 2.8 + ki * 1.5) * 0.45;
            k.rotation.z = Math.sin(time * 3.4 + ki) * 0.25;
          });
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_sunbeam_lighthouse') {
      // SE Sunbeam Rim Lighthouse (red-and-cream striped tower + spinning golden beacon cone!)
      const creamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfff8e7, roughness: 0.72 }));
      for (let s = 0; s < 5; s++) {
        const rBot = 2.35 - s * 0.24;
        const rTop = 2.1 - s * 0.24;
        const seg = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(rTop, rBot, 1.55, 16)),
          s % 2 === 0 ? spotRedMat : creamMat,
        );
        seg.position.y = 0.78 + s * 1.55;
        seg.castShadow = true;
        sg.add(seg);
      }
      const gallery = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.55, 1.45, 0.25, 16)), spotWoodMat);
      gallery.position.y = 7.9;
      const lantern = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 1.35, 12)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xfff3b0, emissive: 0xffcc33, emissiveIntensity: 0.9, roughness: 0.2 })),
      );
      lantern.position.y = 8.65;
      const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.3, 1.25, 14)), spotRedMat);
      cap.position.y = 9.92;
      sg.add(gallery, lantern, cap);
      const beamPivot = new THREE.Group();
      beamPivot.position.y = 8.65;
      const beamMat = trackMat(
        new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
      );
      [-1, 1].forEach((dir) => {
        const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.2, 11.5, 12, 1, true)), beamMat);
        cone.rotation.z = dir * Math.PI * 0.5;
        cone.position.x = dir * 6.2;
        beamPivot.add(cone);
      });
      sg.add(beamPivot);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.5;
        },
        update: (_time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          beamPivot.rotation.y += dt * (rt.timer > 0 ? 4.5 : 0.95);
          beamMat.opacity = rt.timer > 0 ? 0.58 : 0.28;
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_sun_circle') {
      // S Ancient Stone Sun-Circle (8 mossy standing stones + golden sundial halo!)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const st = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 2.8 + (i % 2) * 0.8, 0.58)), materials.stone);
        st.position.set(Math.cos(a) * 5.2, 1.4, Math.sin(a) * 5.2);
        st.rotation.y = -a + Math.PI / 2;
        st.castShadow = true;
        sg.add(st);
      }
      const dial = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.4, 1.6, 0.75, 12)), materials.stone);
      dial.position.y = 0.38;
      const obelisk = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 2.4, 4)), spotGoldMat);
      obelisk.position.y = 1.95;
      const sunHalo = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.15, 0.11, 8, 24)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0xffd43b, emissive: 0xf59f00, emissiveIntensity: 0.75, roughness: 0.2 })),
      );
      sunHalo.position.y = 3.65;
      sg.add(dial, obelisk, sunHalo);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.0;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          sunHalo.rotation.y += dt * (rt.timer > 0 ? 5.2 : 1.1);
          sunHalo.rotation.x = Math.sin(time * 1.4) * 0.35;
          sunHalo.scale.setScalar(rt.timer > 0 ? 1.28 : 1.0);
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_meteor_crater') {
      // SW Starlight Meteor Crater (volcanic rim rocks + floating glowing amethyst meteor!)
      const darkRockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b354a, roughness: 0.92 }));
      const geodeMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0xc084fc, emissive: 0x9333ea, emissiveIntensity: 0.85, roughness: 0.18, metalness: 0.3 }),
      );
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const r = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.85 + (i % 3) * 0.25, 0)), darkRockMat);
        r.scale.set(1.2, 0.7, 1.0);
        r.position.set(Math.cos(a) * 5.0, 0.45, Math.sin(a) * 5.0);
        sg.add(r);
      }
      const core = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.35, 0)), geodeMat);
      core.position.y = 1.65;
      core.castShadow = true;
      const orbitGroup = new THREE.Group();
      orbitGroup.position.y = 2.6;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.42, 0)), geodeMat);
        shard.position.set(Math.cos(a) * 2.3, 0, Math.sin(a) * 2.3);
        orbitGroup.add(shard);
      }
      sg.add(core, orbitGroup);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 4.2;
        },
        update: (time, dt) => {
          if (rt.timer > 0) rt.timer = Math.max(0, rt.timer - dt);
          const spin = rt.timer > 0 ? 4.4 : 1.0;
          core.rotation.y += dt * spin * 0.6;
          core.position.y = 1.65 + Math.sin(time * 2.3) * 0.22;
          orbitGroup.rotation.y -= dt * spin;
          geodeMat.emissiveIntensity = rt.timer > 0 ? 1.85 : 0.85;
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    } else if (spot.id === 'border_redwood_lookout') {
      // W Ancient Redwood Treehouse Lookout (giant trunk, wraparound balcony deck & swinging brass ranger bell!)
      const barkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6e3b23, roughness: 0.92 }));
      const pineLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e6b3a, roughness: 0.78 }));
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.65, 2.35, 11.5, 14)), barkMat);
      trunk.position.y = 5.75;
      trunk.castShadow = true;
      const deck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.45, 3.25, 0.35, 12)), spotWoodMat);
      deck.position.y = 4.65;
      deck.castShadow = true;
      const crown1 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.8, 4.4, 12)), pineLeafMat);
      crown1.position.y = 10.6;
      const crown2 = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.6, 3.8, 12)), pineLeafMat);
      crown2.position.y = 13.4;
      const bellPivot = new THREE.Group();
      bellPivot.position.set(0, 3.55, 2.85);
      const bellMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.42, 0.62, 12)), spotGoldMat);
      bellMesh.position.y = -0.35;
      bellPivot.add(bellMesh);
      sg.add(trunk, deck, crown1, crown2, bellPivot);
      const rt: OutdoorSpotRuntime = {
        id: spot.id,
        timer: 0,
        level: 0,
        onTrigger: () => {
          rt.timer = 3.6;
        },
        update: (time, dt) => {
          if (rt.timer > 0) {
            rt.timer = Math.max(0, rt.timer - dt);
            bellPivot.rotation.z = Math.sin(time * 16) * 0.55 * Math.min(1, rt.timer);
          } else {
            bellPivot.rotation.z = Math.sin(time * 1.4) * 0.06;
          }
        },
      };
      outdoorSpotRuntimes.set(spot.id, rt);
    }
  }

  const triggerOutdoorSpot = (spotId: string) => {
    const rt = outdoorSpotRuntimes.get(spotId);
    if (rt) rt.onTrigger();
  };

  const triggerAppleTreeShake = (treeId: string) => {
    const found = appleTreeActors.find((a) => a.id === treeId);
    if (found) found.shakeTimer = 0.9;
  };

  const triggerWindmillBurst = () => {
    windmillBurstTimer = 3.6;
  };

  const triggerCakeCelebrate = () => {
    cakeCelebrateTimer = 2.8;
  };

  const triggerAnimalHeart = (animalId: string) => {
    const found = farmAnimalActors.find((a) => a.id === animalId);
    if (found) found.happyTimer = 2.4;
  };

  const setTractorState: WorldEnvironment['setTractorState'] = (
    x,
    y,
    z,
    yaw,
    speed,
    steer,
    driving,
    honkTimer,
  ) => {
    tractorDrivingNow = driving;
    tractorHonkNow = honkTimer;
    if (!tractorRootGroup) return;
    tractorRootGroup.position.set(x, y, z);
    tractorRootGroup.rotation.y = yaw;
    tractorWheelSpin = (tractorWheelSpin + speed * 0.042) % (Math.PI * 2);
    for (let i = 0; i < tractorRearWheels.length; i++) {
      tractorRearWheels[i].rotation.x = tractorWheelSpin;
    }
    for (let i = 0; i < tractorFrontWheels.length; i++) {
      tractorFrontWheels[i].rotation.x = tractorWheelSpin * 1.55;
    }
    const steerAngle = THREE.MathUtils.clamp(steer * 0.45, -0.45, 0.45);
    for (let i = 0; i < tractorFrontWheelPivots.length; i++) {
      tractorFrontWheelPivots[i].rotation.y = steerAngle;
    }
    if (tractorSteeringWheel) {
      tractorSteeringWheel.rotation.z = -steer * 0.85;
    }
    if (tractorBodyGroup && driving) {
      tractorBodyGroup.rotation.z = -steer * Math.min(1, Math.abs(speed) / 14) * 0.055;
    } else if (tractorBodyGroup) {
      tractorBodyGroup.rotation.z = 0;
    }
    if (tractorExhaustPuff && !driving && honkTimer <= 0) {
      const rt = outdoorSpotRuntimes.get('farm_tractor');
      if (!rt || rt.timer <= 0) tractorExhaustPuff.visible = false;
    }
  };

  const setHorseState: WorldEnvironment['setHorseState'] = (
    horseId,
    x,
    y,
    z,
    yaw,
    speed,
    ridden,
    airborne,
  ) => {
    const fa = farmAnimalActors.find((a) => a.id === horseId);
    if (!fa) return;
    fa.ridden = ridden;
    fa.baseY = y;
    fa.group.position.set(x, y, z);
    fa.group.rotation.y = yaw;
    const absSpeed = Math.abs(speed);
    let stride = fa.stridePhase ?? 0;
    if (absSpeed > 0.25) {
      stride += 0.14 + absSpeed * 0.024;
      fa.stridePhase = stride;
    }
    if (fa.horseLegs && fa.horseLegs.length === 4) {
      if (airborne) {
        // Graceful equestrian jump tuck!
        fa.horseLegs[0].rotation.x = -0.68;
        fa.horseLegs[1].rotation.x = -0.56;
        fa.horseLegs[2].rotation.x = 0.62;
        fa.horseLegs[3].rotation.x = 0.54;
      } else if (absSpeed > 0.25) {
        const amp = Math.min(0.68, 0.2 + absSpeed * 0.032);
        fa.horseLegs[0].rotation.x = Math.sin(stride) * amp;
        fa.horseLegs[1].rotation.x = Math.sin(stride + 0.55) * amp;
        fa.horseLegs[2].rotation.x = Math.sin(stride + Math.PI) * amp;
        fa.horseLegs[3].rotation.x = Math.sin(stride + Math.PI + 0.55) * amp;
      } else {
        for (let i = 0; i < 4; i++) {
          fa.horseLegs[i].rotation.x *= 0.8;
        }
      }
    }
    if (fa.horseTail) {
      fa.horseTail.rotation.x = absSpeed > 0.4 ? 0.28 + Math.sin(stride * 1.4) * 0.18 : 0;
      fa.horseTail.rotation.z = Math.sin(stride * 0.8 + fa.phase) * 0.14;
    }
    if (ridden) {
      fa.head.rotation.x = airborne ? -0.22 : Math.sin(stride) * Math.min(0.16, absSpeed * 0.01);
      fa.group.rotation.x = airborne ? -0.12 : 0;
    } else {
      fa.group.rotation.x = 0;
    }
  };

  const setOpenedLandChests = (openedIds: string[]) => {
    for (const ch of landChestActors) {
      ch.opened = openedIds.includes(ch.id);
      ch.beacon.visible = !ch.opened;
    }
  };

  const updateShaderUniforms = (camPos: THREE.Vector3, playerPos: THREE.Vector3, time: number) => {
    uCamPos.value.copy(camPos);
    uPlayerPos.value.copy(playerPos);
    uTime.value = time;
  };

  let envAnimFrame = 0;

  const update: WorldEnvironment['update'] = (time, dt, playerSpeed = 0, onBushRustle) => {
    envAnimFrame += 1;
    // Smoothly spring-follow player position for bending grass & flowers
    const bendFollow = 1 - Math.exp(-12 * dt);
    uBendPos.value.x += (uPlayerPos.value.x - uBendPos.value.x) * bendFollow;
    uBendPos.value.y += (uPlayerPos.value.y - uBendPos.value.y) * bendFollow;
    uBendPos.value.z += (uPlayerPos.value.z - uBendPos.value.z) * bendFollow;
    const targetStrength = Math.min(1.25, 0.75 + playerSpeed * 0.08);
    uBendPos.value.w += (targetStrength - uBendPos.value.w) * (1 - Math.exp(-8 * dt));

    const px = uPlayerPos.value.x;
    const pz = uPlayerPos.value.z;

    // Animate waterfall flowing curtain & bubbling mist (distance-culled)
    waterfallCurtainTex.offset.y = (time * 0.95) % 1;
    for (let i = 0; i < waterfallMistPuffs.length; i++) {
      const mp = waterfallMistPuffs[i];
      const dx = px - mp.mesh.position.x;
      const dz = pz - mp.mesh.position.z;
      if (dx * dx + dz * dz > 88 * 88) continue;
      mp.mesh.position.y = mp.baseY + Math.abs(Math.sin(time * 2.8 + mp.phase)) * 0.34;
      const ms = 0.85 + Math.sin(time * 3.4 + mp.phase) * 0.25;
      mp.mesh.scale.set(ms * 1.15, ms * 0.68, ms);
    }

    // Rustle & shake nearby shrubs + hiding bushes when the bunny brushes past them
    if (shrubsMeshRef) {
      let shrubDirty = false;
      for (let i = 0; i < WORLD_LAYOUT.shrubs.length; i++) {
        if (shrubCooldowns[i] > 0) shrubCooldowns[i] = Math.max(0, shrubCooldowns[i] - dt);
        const s = WORLD_LAYOUT.shrubs[i];
        const dx = px - s.x;
        const dz = pz - s.z;
        const hitR = 0.95 * s.scale + 0.55;
        if (playerSpeed > 0.6 && shrubCooldowns[i] <= 0 && dx * dx + dz * dz < hitR * hitR) {
          shrubShakeTimers[i] = 0.72;
          shrubCooldowns[i] = 1.05;
          if (onBushRustle) onBushRustle(s.x, shrubBaseYs[i] + 0.35, s.z);
        }
        if (shrubShakeTimers[i] > 0) {
          shrubDirty = true;
          shrubShakeTimers[i] = Math.max(0, shrubShakeTimers[i] - dt);
          const amp = shrubShakeTimers[i] / 0.72;
          const wiggle = Math.sin(time * 32 + i) * 0.16 * amp;
          dummy.position.set(s.x, shrubBaseYs[i], s.z);
          dummy.rotation.set(wiggle, s.tint * Math.PI * 2, wiggle * 0.8);
          const scPulse = s.scale * (1 + Math.sin(amp * Math.PI) * 0.08);
          dummy.scale.set(scPulse, s.scale * (1 - amp * 0.06), scPulse);
          dummy.updateMatrix();
          shrubsMeshRef.setMatrixAt(i, dummy.matrix);
        }
      }
      if (shrubDirty) {
        shrubsMeshRef.instanceMatrix.needsUpdate = true;
      }
    }

    for (const hb of hidingBushActors) {
      if (hb.cooldown > 0) hb.cooldown = Math.max(0, hb.cooldown - dt);
      const dx = px - hb.x;
      const dz = pz - hb.z;
      if (playerSpeed > 0.6 && hb.cooldown <= 0 && dx * dx + dz * dz < 1.85 * 1.85) {
        hb.shake = 0.75;
        hb.cooldown = 1.1;
        if (onBushRustle) onBushRustle(hb.x, hb.y + 0.45, hb.z);
      }
      if (hb.shake > 0) {
        hb.shake = Math.max(0, hb.shake - dt);
        const amp = hb.shake / 0.75;
        hb.group.rotation.z = Math.sin(time * 30) * 0.12 * amp;
        hb.group.rotation.x = Math.cos(time * 27) * 0.1 * amp;
      } else if (hb.group.rotation.z !== 0 || hb.group.rotation.x !== 0) {
        hb.group.rotation.z = 0;
        hb.group.rotation.x = 0;
      }
    }
    if (windmillBurstTimer > 0) {
      windmillBurstTimer = Math.max(0, windmillBurstTimer - dt);
    }
    if (windmillBlades) {
      windmillBlades.rotation.z -= dt * (0.45 + windmillBurstTimer * 1.15);
    }
    if (cakeCelebrateTimer > 0) {
      cakeCelebrateTimer = Math.max(0, cakeCelebrateTimer - dt);
      const bounce = 1 + Math.sin(time * 16) * 0.06 * Math.min(1, cakeCelebrateTimer);
      celebrationCakeVisual.scale.set(bounce, 1 + (bounce - 1) * 1.3, bounce);
    } else if (celebrationCakeVisual.scale.x !== 1) {
      celebrationCakeVisual.scale.set(1, 1, 1);
    }
    if (millhouseWheel) {
      millhouseWheel.rotation.x -= dt * 0.72;
    }
    if (observatoryTelescope) {
      observatoryTelescope.rotation.y = Math.sin(time * 0.3) * 0.35;
    }

    // Wind sway + bunny touch bend on multi-petal sunflowers (distance-culled)
    for (let i = 0; i < sunflowerActors.length; i++) {
      const sf = sunflowerActors[i];
      const dx = px - sf.x;
      const dz = pz - sf.z;
      const distSq = dx * dx + dz * dz;
      if (distSq > 54 * 54) continue;
      let targetBX = Math.sin(time * 1.7 + sf.phase) * 0.065;
      let targetBZ = Math.cos(time * 1.35 + sf.phase) * 0.055;
      if (distSq < 2.2 * 2.2) {
        const d = Math.max(0.25, Math.sqrt(distSq));
        const push = (1 - d / 2.2) * 0.34;
        targetBX += (-dz / d) * push;
        targetBZ += (dx / d) * push;
      }
      const k = 1 - Math.exp(-8 * dt);
      sf.bendX += (targetBX - sf.bendX) * k;
      sf.bendZ += (targetBZ - sf.bendZ) * k;
      sf.group.rotation.x = sf.bendX;
      sf.group.rotation.z = sf.bendZ;
    }

    // Apple tree canopy wind sway & harvest shake (distance-culled)
    for (let i = 0; i < appleTreeActors.length; i++) {
      const at = appleTreeActors[i];
      if (at.shakeTimer > 0) {
        at.shakeTimer = Math.max(0, at.shakeTimer - dt);
        const amp = at.shakeTimer / 0.9;
        at.group.rotation.z = Math.sin(time * 32 + i) * 0.12 * amp;
        at.group.rotation.x = Math.cos(time * 28 + i) * 0.09 * amp;
      } else {
        const dx = px - at.group.position.x;
        const dz = pz - at.group.position.z;
        if (dx * dx + dz * dz > 70 * 70) continue;
        at.group.rotation.z = Math.sin(time * 1.2 + i * 0.9) * 0.018;
        at.group.rotation.x = Math.cos(time * 1.0 + i * 0.7) * 0.014;
      }
    }

    // Animated farm animals (gentle grazing bob + happy heart hop when petted, distance-culled)
    for (let i = 0; i < farmAnimalActors.length; i++) {
      const fa = farmAnimalActors[i];
      if (fa.ridden) {
        fa.heart.visible = fa.happyTimer > 0;
        if (fa.happyTimer > 0) {
          fa.happyTimer = Math.max(0, fa.happyTimer - dt);
          fa.heart.rotation.y = time * 3.5;
          fa.heart.position.y = 2.2 + Math.sin(time * 6) * 0.14;
        }
        continue;
      }
      if (fa.happyTimer > 0) {
        fa.happyTimer = Math.max(0, fa.happyTimer - dt);
        const hop = Math.abs(Math.sin(time * 11 + fa.phase)) * 0.28;
        fa.group.position.y = fa.baseY + hop;
        fa.heart.visible = true;
        fa.heart.rotation.y = time * 3.5;
        fa.heart.position.y = (fa.id.includes('cow') ? 2.15 : 1.55) + Math.sin(time * 6) * 0.14;
        fa.head.rotation.x = Math.sin(time * 1.6 + fa.phase) * 0.14;
      } else {
        const dx = px - fa.group.position.x;
        const dz = pz - fa.group.position.z;
        if (dx * dx + dz * dz > 66 * 66) continue;
        fa.group.position.y = fa.baseY;
        fa.heart.visible = false;
        fa.head.rotation.x = Math.sin(time * 1.6 + fa.phase) * 0.14;
      }
    }

    // Animate all 8 Buttercup Meadows & Map Outskirts interactive outdoor spots
    outdoorSpotRuntimes.forEach((rt) => rt.update(time, dt));

    // Smooth openable land treasure chest lids & gentle beacon pulse
    for (let i = 0; i < landChestActors.length; i++) {
      const ch = landChestActors[i];
      const targetAngle = ch.opened ? -1.45 : 0;
      ch.lidPivot.rotation.x += (targetAngle - ch.lidPivot.rotation.x) * (1 - Math.exp(-9 * dt));
      if (!ch.opened) {
        ch.beacon.rotation.y = time * 1.2 + i;
      }
    }

    for (let i = 0; i < trialGateStars.length; i++) {
      const gs = trialGateStars[i];
      gs.mesh.rotation.y = time * 1.9 + i;
      gs.mesh.position.y = gs.baseY + Math.sin(time * 3.0 + i) * 0.22;
    }

    // Delivery Market & Dispatch Pavilion live animations (weathervane, clerk bunny, balance scale, parcel flight!)
    if (orderBoardLanternPivot) {
      orderBoardLanternPivot.rotation.z = Math.sin(time * 1.9) * 0.09;
    }
    if (orderWeathervanePivot) {
      orderWeathervanePivot.rotation.y =
        Math.sin(time * 0.55) * 0.85 + (orderClerkCheerTimer > 0 ? time * 3.8 : 0);
    }
    if (orderBoardReadyRibbon && orderBoardReady) {
      orderBoardReadyRibbon.rotation.y = time * 1.85;
      orderBoardReadyRibbon.position.y = 4.48 + Math.sin(time * 3.6) * 0.16;
    }
    if (orderBoardRingMat) {
      orderBoardRingMat.opacity = orderBoardReady
        ? 0.62 + Math.sin(time * 4.2) * 0.22
        : 0.34;
      orderBoardRingMat.color.setHex(orderBoardReady ? 0xffc736 : 0xe59c42);
    }
    if (orderScaleBeam) {
      if (orderScaleTipTimer > 0) {
        orderScaleTipTimer = Math.max(0, orderScaleTipTimer - dt);
        const decay = orderScaleTipTimer / 1.9;
        orderScaleBeam.rotation.z = Math.sin(time * 13.5) * 0.34 * decay;
      } else {
        orderScaleBeam.rotation.z = Math.sin(time * 1.4) * 0.04;
      }
    }
    if (orderClerkGroup) {
      if (orderClerkCheerTimer > 0) {
        orderClerkCheerTimer = Math.max(0, orderClerkCheerTimer - dt);
        const hop = Math.abs(Math.sin(time * 10.5)) * 0.26;
        orderClerkGroup.position.y = 0.16 + hop;
        orderClerkGroup.rotation.y = Math.sin(time * 8.0) * 0.24;
        if (orderClerkLeftArm) {
          orderClerkLeftArm.rotation.z = 1.95 + Math.sin(time * 15) * 0.42;
        }
        if (orderClerkRightArm) {
          orderClerkRightArm.rotation.z = -1.95 - Math.sin(time * 15) * 0.42;
        }
      } else {
        orderClerkGroup.position.y = 0.16 + Math.sin(time * 2.2) * 0.03;
        orderClerkGroup.rotation.y = Math.sin(time * 0.9) * 0.14;
        if (orderClerkLeftArm) {
          orderClerkLeftArm.rotation.z = 0.45 + Math.sin(time * 2.4) * 0.1;
        }
        if (orderClerkRightArm) {
          // Friendly occasional wave when orders are ready!
          orderClerkRightArm.rotation.z = orderBoardReady
            ? -1.65 - Math.sin(time * 6.5) * 0.35
            : -0.45 - Math.sin(time * 2.4) * 0.1;
        }
      }
    }
    if (orderBasketGroup && orderBasketBounce > 0) {
      orderBasketBounce = Math.max(0, orderBasketBounce - dt * 3.2);
      const b = Math.sin(orderBasketBounce * Math.PI * 2.5) * 0.16 * orderBasketBounce;
      orderBasketGroup.scale.set(1 + b, 1 - b * 0.9, 1 + b);
      if (orderBasketBounce === 0) {
        orderBasketGroup.scale.set(1, 1, 1);
      }
    }
    if (orderCartGroup && orderCartBounce > 0) {
      orderCartBounce = Math.max(0, orderCartBounce - dt * 2.8);
      const b = Math.sin(orderCartBounce * Math.PI * 2.2) * 0.08 * orderCartBounce;
      orderCartGroup.scale.set(1 + b, 1 - b * 0.7, 1 + b);
      if (orderCartBounce === 0) {
        orderCartGroup.scale.set(1, 1, 1);
      }
    }

    // Ribbon-wrapped parcel flying from the counter into the parked wooden Handcart!
    if (orderParcelFlight && orderParcelFlight.active) {
      if (orderParcelFlight.delay > 0) {
        orderParcelFlight.delay -= dt;
      } else {
        if (!orderParcelFlight.group.visible) {
          orderParcelFlight.group.visible = true;
        }
        orderParcelFlight.t = Math.min(orderParcelFlight.duration, orderParcelFlight.t + dt);
        const u = orderParcelFlight.t / orderParcelFlight.duration;
        const x = THREE.MathUtils.lerp(orderParcelFlight.startX, orderParcelFlight.endX, u);
        const z = THREE.MathUtils.lerp(orderParcelFlight.startZ, orderParcelFlight.endZ, u);
        const y =
          THREE.MathUtils.lerp(orderParcelFlight.startY, orderParcelFlight.endY, u) +
          Math.sin(u * Math.PI) * 1.45;
        orderParcelFlight.group.position.set(x, y, z);
        orderParcelFlight.group.rotation.y += dt * 6.5;
        orderParcelFlight.group.scale.setScalar(0.75 + Math.sin(u * Math.PI) * 0.45);
        if (orderParcelFlight.t >= orderParcelFlight.duration) {
          orderParcelFlight.active = false;
          orderParcelFlight.group.visible = false;
          orderCartBounce = 1.0;
          const slotMesh = orderCartParcels[orderParcelFlight.targetSlot];
          if (slotMesh) {
            slotMesh.visible = true;
          }
        }
      }
    }

    for (const p of deliveryProps) {
      if (!p.active) continue;
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      if (!p.group.visible) {
        p.group.visible = true;
      }
      if (p.t < p.duration) {
        p.t = Math.min(p.duration, p.t + dt);
        const u = p.t / p.duration;
        const x = THREE.MathUtils.lerp(p.startX, p.endX, u);
        const z = THREE.MathUtils.lerp(p.startZ, p.endZ, u);
        const y = THREE.MathUtils.lerp(p.startY, p.endY, u) + Math.sin(u * Math.PI) * p.arcHeight;
        p.group.position.set(x, y, z);
        p.group.rotation.y += p.spinSpeed * dt;
        p.group.rotation.x += p.spinSpeed * 0.65 * dt;
        if (p.t >= p.duration) {
          orderBasketBounce = 1.0;
          orderScaleTipTimer = Math.max(orderScaleTipTimer, 1.35);
          p.group.rotation.set(0.25, p.group.rotation.y, 0.2);
        }
      } else {
        p.settleTimer -= dt;
        if (p.settleTimer <= 0) {
          p.active = false;
          p.group.visible = false;
        } else if (p.settleTimer < 0.7) {
          p.group.scale.setScalar(Math.max(0.05, (p.settleTimer / 0.7) * 1.15));
        }
      }
    }

    for (const orb of rewardOrbs) {
      if (!orb.active) continue;
      if (orb.delay > 0) {
        orb.delay -= dt;
        continue;
      }
      if (!orb.mesh.visible) {
        orb.mesh.visible = true;
      }
      orb.t += dt;
      if (orb.t >= orb.duration) {
        orb.active = false;
        orb.mesh.visible = false;
        continue;
      }
      const u = orb.t / orb.duration;
      const x = THREE.MathUtils.lerp(orb.startX, orb.endX, u);
      const z = THREE.MathUtils.lerp(orb.startZ, orb.endZ, u);
      const y = THREE.MathUtils.lerp(orb.startY, orb.endY, u) + Math.sin(u * Math.PI) * orb.arcHeight;
      orb.mesh.position.set(x, y, z);
      orb.mesh.rotation.y += dt * 7;
      orb.mesh.scale.setScalar(0.85 + Math.sin(u * Math.PI) * 0.55);
    }

    // Brigade Rally Pavilion & Dual-Location Arcade Booth live animations
    for (let i = 0; i < brigadeEmblemPivots.length; i++) {
      brigadeEmblemPivots[i].rotation.y = time * 1.15;
    }
    for (let i = 0; i < brigadeFlags.length; i++) {
      const bf = brigadeFlags[i];
      bf.mesh.rotation.y = Math.sin(time * 4.4 + bf.phase) * 0.28;
      bf.mesh.rotation.z = Math.sin(time * 3.1 + bf.phase) * 0.08;
    }
    for (let i = 0; i < brigadeTrainingBunnies.length; i++) {
      const tb = brigadeTrainingBunnies[i];
      const hop = Math.abs(Math.sin(time * 3.2 + tb.phase));
      tb.group.position.y = tb.baseY + hop * 0.16;
      tb.group.rotation.z = Math.sin(time * 2.4 + tb.phase) * 0.14;
    }
    for (let i = 0; i < brigadeRingMats.length; i++) {
      brigadeRingMats[i].opacity = 0.42 + Math.sin(time * 3.2 + i) * 0.16;
    }
    for (let i = 0; i < hopRunEmblemPivots.length; i++) {
      hopRunEmblemPivots[i].rotation.y = time * 1.45;
      hopRunEmblemPivots[i].position.y = 4.88 + Math.sin(time * 2.5 + i) * 0.16;
    }
    for (let i = 0; i < hopRunRingMats.length; i++) {
      hopRunRingMats[i].opacity = 0.42 + Math.sin(time * 3.6 + 0.8 + i) * 0.2;
    }
    for (let i = 0; i < hopRunFlags.length; i++) {
      const f = hopRunFlags[i];
      f.mesh.rotation.y = Math.sin(time * 4.2 + f.phase) * 0.28;
      f.mesh.position.y = f.baseY + Math.sin(time * 2.4 + f.phase) * 0.03;
    }
    for (let i = 0; i < hareVesterEmblemPivots.length; i++) {
      hareVesterEmblemPivots[i].rotation.y = time * 1.35;
      hareVesterEmblemPivots[i].position.y = 5.02 + Math.sin(time * 2.3 + i) * 0.16;
    }
    for (let i = 0; i < hareVesterRingMats.length; i++) {
      hareVesterRingMats[i].opacity = 0.42 + Math.sin(time * 3.4 + 1.4 + i) * 0.22;
    }
    for (let i = 0; i < hareVesterFlags.length; i++) {
      const f = hareVesterFlags[i];
      f.mesh.rotation.y = Math.sin(time * 4.0 + f.phase) * 0.28;
      f.mesh.position.y = f.baseY + Math.sin(time * 2.2 + f.phase) * 0.03;
    }
    for (let i = 0; i < rootLootRingMats.length; i++) {
      rootLootRingMats[i].opacity = 0.44 + Math.sin(time * 3.6 + 0.7 + i) * 0.22;
    }
    for (let i = 0; i < rootLootFlags.length; i++) {
      const f = rootLootFlags[i];
      f.mesh.rotation.y = Math.sin(time * 4.3 + f.phase) * 0.28;
      f.mesh.position.y = f.baseY + Math.sin(time * 2.6 + f.phase) * 0.025;
    }
    for (let i = 0; i < rootLootFireflies.length; i++) {
      const ff = rootLootFireflies[i];
      ff.mesh.position.x = Math.cos(time * 1.45 + ff.phase) * ff.radius;
      ff.mesh.position.y = ff.baseY + Math.sin(time * 2.4 + ff.phase * 1.7) * 0.22;
      ff.mesh.position.z = 2.48 + Math.sin(time * 1.2 + ff.phase) * 0.35;
    }

    if (regrowBellMesh) {
      if (regrowBellSwingTimer > 0) {
        regrowBellSwingTimer = Math.max(0, regrowBellSwingTimer - dt);
        regrowBellMesh.rotation.z =
          Math.sin(time * 14) * 0.45 * (regrowBellSwingTimer / 2.0);
      } else {
        regrowBellMesh.rotation.z = THREE.MathUtils.damp(regrowBellMesh.rotation.z, 0, 6, dt);
      }
    }

    if (sunbellActive) {
      sunbell.rotation.z = Math.sin(time * 4.5) * 0.16;
    }

    if (activeTrialId) {
      const actors = trialRingGroups.get(activeTrialId);
      const activeCourse = TRIAL_COURSES.find((c) => c.id === activeTrialId);
      if (actors) {
        actors.forEach((actor, idx) => {
          if ((activeTrialMask & (1 << idx)) === 0) {
            const isNext = idx === activeTrialNextIndex;
            actor.torus.rotation.y = time * (isNext ? 1.8 : 1.1) + idx * 0.5;
            actor.innerTorus.rotation.y = -time * 2.1 + idx * 0.5;
            const pulse = isNext
              ? 1.24 + Math.sin(time * 5.2) * 0.12
              : 0.88 + Math.sin(time * 3.5 + idx) * 0.05;
            actor.torus.scale.setScalar(pulse);
            actor.innerTorus.scale.setScalar(pulse);
            if (isNext) {
              actor.pointer.position.y = 3.15 + Math.sin(time * 5.0) * 0.35;
              actor.pointer.rotation.y = time * 2.4;
            }
          }
          actor.crumbsToNext.forEach((orb, ci) => {
            if (orb.visible) {
              orb.scale.setScalar(0.85 + Math.sin(time * 5.5 - ci * 0.9) * 0.32);
            }
          });
        });
      }
      const nextRing = activeCourse?.rings[activeTrialNextIndex];
      if (nextRing) {
        const dx = nextRing.x - px;
        const dz = nextRing.z - pz;
        trialGuideArrow.visible = true;
        trialGuideArrow.position.set(
          px,
          getTerrainHeight(px, pz) + 2.65 + Math.sin(time * 5.2) * 0.14,
          pz,
        );
        trialGuideArrow.rotation.y = Math.atan2(dx, dz);
        const s = 1.0 + Math.sin(time * 6.0) * 0.09;
        trialGuideArrow.scale.setScalar(s);
      } else {
        trialGuideArrow.visible = false;
      }
    } else {
      trialGuideArrow.visible = false;
    }

    for (const c of cloudGroups) {
      c.group.position.x = c.baseX + Math.sin(time * 0.03 * c.speed) * 14;
      c.group.position.z = c.baseZ + Math.cos(time * 0.025 * c.speed) * 9;
    }

    for (let i = 0; i < smokePuffs.length; i++) {
      const puff = smokePuffs[i];
      const dx = px - puff.baseX;
      const dz = pz - puff.baseZ;
      const near = dx * dx + dz * dz < 88 * 88;
      puff.mesh.visible = near;
      if (!near) continue;
      const cycle = (time * puff.speed + puff.phase) % 1;
      puff.mesh.position.set(
        puff.baseX + Math.sin(cycle * Math.PI * 2 + puff.phase) * 0.25 + cycle * 0.45,
        puff.baseY + cycle * 2.8,
        puff.baseZ + Math.cos(cycle * Math.PI * 2 + puff.phase) * 0.18,
      );
      const scale = 0.55 + cycle * 1.45;
      puff.mesh.scale.setScalar(scale * (1 - cycle * 0.25));
    }

    for (let i = 0; i < lilyPads.length; i++) {
      const lp = lilyPads[i];
      const dx = px - lp.mesh.position.x;
      const dz = pz - lp.mesh.position.z;
      if (dx * dx + dz * dz > 62 * 62) continue;
      lp.mesh.position.y = lp.baseY + Math.sin(time * 2.1 + lp.phase) * 0.03;
    }

    for (const bm of bouncyMushrooms) {
      if (bm.bouncePhase > 0) {
        bm.bouncePhase = Math.max(0, bm.bouncePhase - dt * 2.2);
        const s = bm.baseScale;
        const squash = Math.sin(bm.bouncePhase * Math.PI * 3) * 0.24 * bm.bouncePhase;
        bm.group.scale.set(s * (1 + squash * 0.7), s * (1 - squash), s * (1 + squash * 0.7));
      }
    }

    // Upload ambient pollen buffer every 2nd frame to halve GPU vertex buffer uploads
    if ((envAnimFrame & 1) === 0) {
      const pos = moteGeo.attributes.position as THREE.BufferAttribute;
      const stepDt = dt * 2;
      for (let i = 0; i < moteCount; i++) {
        const ph = motePhase[i];
        pos.setY(i, pos.getY(i) + Math.sin(time * 1.4 + ph) * stepDt * 0.16);
      }
      pos.needsUpdate = true;
    }

    if (waypointGroup.visible) {
      beaconDiamond.rotation.y = time * 1.8;
      beaconDiamond.position.y = 4.4 + Math.sin(time * 2.8) * 0.45;
    }

    // Animate Starlight Crystal Arch floating orb & chime flare
    if (crystalChimePulse > 0) {
      crystalChimePulse = Math.max(0, crystalChimePulse - dt);
    }
    const baseEmissive = crystalQuestActive ? 1.15 : 0.52;
    ridgeCrystalMat.emissiveIntensity =
      baseEmissive + Math.sin(time * 2.4) * 0.14 + crystalChimePulse * 0.65;
    ridgeOrbGroup.position.y = 3.35 + Math.sin(time * 2.2) * 0.16;
    const orbSpin = 0.9 + crystalChimePulse * 3.8;
    goldenHalo.rotation.y += dt * orbSpin;
    goldenHalo.rotation.x = Math.sin(time * 1.1) * 0.35;
    innerHalo.rotation.z -= dt * (orbSpin * 1.35);

    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      const homeDx = b.centerX - px;
      const homeDz = b.centerZ - pz;
      const nearHome = homeDx * homeDx + homeDz * homeDz < 60 * 60;
      b.group.visible = nearHome;
      if (!nearHome) continue;

      if (b.exciteTimer > 0) b.exciteTimer = Math.max(0, b.exciteTimer - dt);
      if (b.scatterTimer > 0) b.scatterTimer = Math.max(0, b.scatterTimer - dt);

      // Scatter away when the bunny approaches closely, then gently drift back
      const curDx = b.group.position.x - px;
      const curDz = b.group.position.z - pz;
      const curDistSq = curDx * curDx + curDz * curDz;
      if (curDistSq < 4.4 * 4.4) {
        const d = Math.max(0.25, Math.sqrt(curDistSq));
        const push = (1 - d / 4.4) * 6.5 * dt;
        b.scatterX = THREE.MathUtils.clamp(b.scatterX + (curDx / d) * push, -6.5, 6.5);
        b.scatterZ = THREE.MathUtils.clamp(b.scatterZ + (curDz / d) * push, -6.5, 6.5);
        b.scatterY = THREE.MathUtils.clamp(b.scatterY + 4.0 * dt, 0, 2.8);
        b.scatterTimer = 2.6;
      } else if (b.scatterTimer <= 0) {
        const ret = 1 - Math.exp(-1.15 * dt);
        b.scatterX += (0 - b.scatterX) * ret;
        b.scatterY += (0 - b.scatterY) * ret;
        b.scatterZ += (0 - b.scatterZ) * ret;
      } else {
        // Hover aloft briefly while scattered
        b.scatterY = THREE.MathUtils.damp(b.scatterY, 1.4, 2.2, dt);
      }

      const startled = b.exciteTimer > 0 || b.scatterTimer > 0.4;
      const speedMult = startled ? 2.3 : 1.0;
      const a = time * b.speed * speedMult + b.phase;
      const nx = b.centerX + Math.cos(a) * b.radius + b.scatterX;
      const nz = b.centerZ + Math.sin(a * 1.3) * b.radius + b.scatterZ;
      const exciteLift = b.exciteTimer > 0 ? Math.sin((b.exciteTimer / 2.2) * Math.PI) * 1.6 : 0;
      b.group.position.set(
        nx,
        b.baseY + Math.sin(time * 3.4 + b.phase) * 0.35 + exciteLift + b.scatterY,
        nz,
      );
      b.group.rotation.y = -a;
      const flap = Math.sin(time * (startled ? 28 : 16) + b.phase) * 0.85;
      b.leftWing.rotation.y = flap;
      b.rightWing.rotation.y = -flap;
    }

    // Gentle porch bunny bob at the Farm Bunny Hut
    if (farmHutWaveTimer > 0) {
      farmHutWaveTimer = Math.max(0, farmHutWaveTimer - dt);
    }
    for (let i = 0; i < farmHutPorchBunnies.length; i++) {
      const pb = farmHutPorchBunnies[i];
      if (!pb.visible) continue;
      const excited = farmHutWaveTimer > 0 ? Math.abs(Math.sin(time * 12 + i)) * 0.24 : 0;
      pb.position.y = 0.56 + Math.sin(time * 2.4 + i * 1.4) * 0.03 + excited;
    }
  };

  return {
    group,
    triggerMushroomBounce,
    triggerRegrowBellSwing,
    triggerCrystalArchChime,
    triggerSqueakReaction,
    triggerAppleTreeShake,
    triggerWindmillBurst,
    triggerCakeCelebrate,
    triggerAnimalHeart,
    triggerOutdoorSpot,
    setTractorState,
    setHorseState,
    setFarmHutCount,
    triggerFarmHutWave,
    setOpenedLandChests,
    setOrderBoardReady,
    playOrderDeliveryExchange,
    setWaypoint,
    setActiveTrial,
    setCompletedQuests,
    attachExteriorLandmark: (landmarkGroup: THREE.Object3D) => {
      group.add(landmarkGroup);
    },
    updateShaderUniforms,
    update,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTexs.forEach((t) => t.dispose());
    },
  };
}
