import * as THREE from 'three';
import { createSign } from './signLettering';
import { ProceduralMaterialSet } from './materials';
import { freezeStaticTree } from './outdoorPerf';
import {
  MEADOW_PICNIC_DOCK,
  PINECREST_LAKE_CENTER,
  PINECREST_LAKE_RADIUS,
  PINECREST_TOWN_POS,
  POND_CHANNEL_END,
  POND_CHANNEL_HALF_WIDTH,
  POND_CHANNEL_START,
  RIVER_BRIDGES,
  RIVER_DOCKS,
  RIVER_ISLAND_POS,
  RIVER_JUMP_RAMPS,
  RIVER_RACE_CHECKPOINTS,
  RIVER_RING_TRAILS,
  RIVER_SPLINE_SAMPLES,
  RIVER_WATER_Y,
  sampleRiverPoint,
  SUNBEAM_CREEK_END,
  SUNBEAM_CREEK_HALF_WIDTH,
  SUNBEAM_CREEK_START,
  SUNBEAM_LAKE_CENTER,
  SUNBEAM_LAKE_RADIUS,
  SUNKEN_CHESTS,
  TOAD_TACKLE_POS,
  TOAD_TACKLE_ROT,
  WATERFALL_START_POS,
} from './riverData';
import { RiverRaceGhostSample } from './types';
import { getTerrainHeight } from './worldData';

export interface FloatingRiverItemEvent {
  kind: 'carrot' | 'berry';
  x: number;
  y: number;
  z: number;
}

export interface RiverWorldSystem {
  group: THREE.Group;
  syncState: (completedTrails: string[], openedChests: string[]) => void;
  setRaceVisuals: (active: boolean, nextCheckpointIdx: number, ghostSample?: RiverRaceGhostSample | null) => void;
  setPieFerryBeacon: (active: boolean) => void;
  openChestVisual: (chestId: string) => void;
  update: (
    time: number,
    dt: number,
    playerPos: THREE.Vector3,
    isBoating: boolean,
    onCollectFloating: (ev: FloatingRiverItemEvent) => void,
    onCollectRing: (trailId: string, ringIdx: number, trailComplete: boolean) => void,
    onFrogSplash?: (x: number, y: number, z: number) => void,
  ) => void;
  dispose: () => void;
}

function makePaintedSignTexture(
  title: string,
  subtitle: string,
  borderHex: string,
  aspect: number,
): THREE.CanvasTexture {
  return createSign({ name: title, subtitle, border: borderHex, aspect });
}

function makeRiverFlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Rich, unmistakable vibrant cerulean-to-turquoise blue water gradient across the river width
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, '#d8f6ff');
  grad.addColorStop(0.06, '#58ccf7');
  grad.addColorStop(0.18, '#209ee6');
  grad.addColorStop(0.5, '#127fd4');
  grad.addColorStop(0.82, '#209ee6');
  grad.addColorStop(0.94, '#58ccf7');
  grad.addColorStop(1.0, '#d8f6ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle deeper-blue current ribbons so water depth & flow direction read instantly
  ctx.fillStyle = 'rgba(7, 82, 162, 0.28)';
  for (let i = 0; i < 26; i++) {
    const x = 68 + ((i * 71) % 360);
    const y = (i * 97) % 512;
    const w = 18 + (i % 4) * 9;
    const h = 76 + (i % 5) * 26;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (y + h > 512) {
      ctx.beginPath();
      ctx.ellipse(x, y - 512, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sculpted turquoise-white scalloped wave crests across the river
  ctx.lineCap = 'round';
  for (let row = 0; row < 16; row++) {
    const y = (row / 16) * 512;
    ctx.strokeStyle = row % 2 === 0 ? 'rgba(182, 240, 255, 0.55)' : 'rgba(235, 252, 255, 0.62)';
    ctx.lineWidth = row % 2 === 0 ? 5.5 : 3.8;
    ctx.beginPath();
    for (let x = 28; x <= 484; x += 24) {
      const wy = y + Math.sin((x / 512) * Math.PI * 6 + row * 1.3) * 10;
      if (x === 28) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  // Flowing white sunlit streaks along V (downstream)
  ctx.fillStyle = 'rgba(235, 252, 255, 0.45)';
  for (let i = 0; i < 44; i++) {
    const x = 44 + ((i * 53) % 424);
    const y = (i * 83) % 512;
    const w = 4 + (i % 3) * 2.5;
    const h = 38 + (i % 5) * 18;
    ctx.fillRect(x, y, w, h);
    if (y + h > 512) ctx.fillRect(x, y - 512, w, h);
  }

  // Crisp frothy shoreline edge foam along both banks
  ctx.fillStyle = 'rgba(244, 253, 255, 0.85)';
  for (let i = 0; i < 34; i++) {
    const y = (i / 34) * 512;
    const rL = 12 + (i % 4) * 5;
    const rR = 12 + ((i + 2) % 4) * 5;
    ctx.beginPath();
    ctx.ellipse(14 + Math.sin(i * 1.4) * 5, y, rL, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(498 - Math.cos(i * 1.3) * 5, y, rR, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 46);
  return tex;
}

function makeLakeWaveTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1486db';
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit aqua caustics
  for (let i = 0; i < 40; i++) {
    const x = (i * 89) % 512;
    const y = (i * 137) % 512;
    const r = 34 + (i % 4) * 18;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(84, 212, 255, 0.38)' : 'rgba(9, 86, 168, 0.28)');
    g.addColorStop(1, 'rgba(20, 134, 219, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rolling white-capped wave arcs
  ctx.lineCap = 'round';
  for (let i = 0; i < 48; i++) {
    const x = (i * 73) % 512;
    const y = (i * 59) % 512;
    const len = 36 + (i % 5) * 14;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(240, 252, 255, 0.65)' : 'rgba(155, 232, 255, 0.45)';
    ctx.lineWidth = i % 3 === 0 ? 4 : 5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.5, y - 9, x + len, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

function makeRapidsFoamTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
  for (let i = 0; i < 48; i++) {
    const x = 12 + ((i * 31) % 104);
    const y = (i * 47) % 256;
    ctx.beginPath();
    ctx.ellipse(x, y, 6 + (i % 4) * 3, 18 + (i % 3) * 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 6);
  return tex;
}

export function createRiverWorldSystem(materials: ProceduralMaterialSet): RiverWorldSystem {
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
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    texs.push(t);
    return t;
  };

  // ---------------------------------------------------------------------------
  // 1. Bramble River Flowing Water Ribbon + Pinecrest Lake + Pond Side Channel
  // ---------------------------------------------------------------------------
  const riverFlowTex = trackTex(makeRiverFlowTexture());
  const lakeWaveTex = trackTex(makeLakeWaveTexture());
  const rapidsFoamTex = trackTex(makeRapidsFoamTexture());
  const waterUniformTime = { value: 0 };

  const attachWaterWaveShader = (mat: THREE.MeshPhysicalMaterial, waveAmp: number, isRiver: boolean) => {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterTime = waterUniformTime;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uWaterTime;
          varying vec3 vRwWorldPos;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec3 wPre = (modelMatrix * vec4(transformed, 1.0)).xyz;
          float waveH = sin(wPre.x * 0.55 + uWaterTime * 2.8 + wPre.z * 0.45) * ${waveAmp.toFixed(3)}
                      + cos(wPre.z * 0.72 - uWaterTime * 3.3 + wPre.x * 0.25) * ${(waveAmp * 0.65).toFixed(3)};
          transformed.y += waveH;
          vRwWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uWaterTime;
          varying vec3 vRwWorldPos;`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float r1 = sin(vRwWorldPos.x * 0.85 + vRwWorldPos.z * 1.15 - uWaterTime * ${isRiver ? '4.1' : '2.8'});
          float r2 = cos(vRwWorldPos.x * 1.35 - vRwWorldPos.z * 0.75 + uWaterTime * ${isRiver ? '3.2' : '2.2'});
          float swell = (r1 + r2) * 0.5;
          float crest = smoothstep(0.56, 0.92, swell);
          float shimmer = smoothstep(0.82, 0.98, sin(vRwWorldPos.x * 2.7 + vRwWorldPos.z * 2.3 - uWaterTime * 5.2));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.97, 1.0), crest * 0.36 + shimmer * 0.26);`,
        );
    };
  };

  const riverWaterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: riverFlowTex,
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.06,
      clearcoat: 0.92,
      clearcoatRoughness: 0.09,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    }),
  );
  attachWaterWaveShader(riverWaterMat, 0.085, true);

  const lakeWaterMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      map: lakeWaveTex,
      color: 0xffffff,
      roughness: 0.13,
      metalness: 0.08,
      clearcoat: 0.94,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    }),
  );
  attachWaterWaveShader(lakeWaterMat, 0.07, false);

  const rapidsFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: rapidsFoamTex,
      color: 0xf6fdff,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );

  // Build closed 5-column Bramble River water ribbon directly from shared RIVER_SPLINE_SAMPLES
  // with upward-facing (+Y) triangle winding so the vibrant blue waves are 100% visible from above!
  {
    const n = RIVER_SPLINE_SAMPLES.length;
    const cols = 5; // 5 vertices across width -> smooth 3D wave swells + crisp shoreline foam!
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= n; i++) {
      const s = RIVER_SPLINE_SAMPLES[i % n];
      const hw = s.halfWidth + 1.25; // Generous bank overlap prevents any dry seams
      const v = i / n;
      for (let col = 0; col < cols; col++) {
        const uAcross = col / (cols - 1); // 0 (left bank) -> 1 (right bank)
        const offset = (uAcross * 2 - 1) * hw;
        positions.push(s.x + s.nx * offset, RIVER_WATER_Y, s.z + s.nz * offset);
        uvs.push(uAcross, v);
      }
      if (i < n) {
        const row0 = i * cols;
        const row1 = (i + 1) * cols;
        for (let col = 0; col < cols - 1; col++) {
          const a = row0 + col;
          const b = row0 + col + 1;
          const c = row1 + col;
          const d = row1 + col + 1;
          // Winding (a, b, c) & (b, d, c) produces upward +Y normals since n = (-tz, tx)!
          indices.push(a, b, c, b, d, c);
        }
      }
    }
    const geo = trackGeo(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, riverWaterMat);
    mesh.receiveShadow = true;
    mesh.renderOrder = -10;
    group.add(mesh);

    // Overlay bright white-water foam strips on rapids sections (upward-facing +Y normals)
    const foamPos: number[] = [];
    const foamUvs: number[] = [];
    const foamIdx: number[] = [];
    let quadCount = 0;
    for (let i = 0; i < n; i++) {
      const a = RIVER_SPLINE_SAMPLES[i];
      const b = RIVER_SPLINE_SAMPLES[(i + 1) % n];
      if (!a.inRapids && !b.inRapids) continue;
      const hwA = a.halfWidth * 0.9;
      const hwB = b.halfWidth * 0.9;
      const base = quadCount * 4;
      foamPos.push(
        a.x - a.nx * hwA,
        RIVER_WATER_Y + 0.09,
        a.z - a.nz * hwA,
        a.x + a.nx * hwA,
        RIVER_WATER_Y + 0.09,
        a.z + a.nz * hwA,
        b.x - b.nx * hwB,
        RIVER_WATER_Y + 0.09,
        b.z - b.nz * hwB,
        b.x + b.nx * hwB,
        RIVER_WATER_Y + 0.09,
        b.z + b.nz * hwB,
      );
      foamUvs.push(0, i * 0.09, 1, i * 0.09, 0, (i + 1) * 0.09, 1, (i + 1) * 0.09);
      foamIdx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      quadCount++;
    }
    if (quadCount > 0) {
      const foamGeo = trackGeo(new THREE.BufferGeometry());
      foamGeo.setAttribute('position', new THREE.Float32BufferAttribute(foamPos, 3));
      foamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(foamUvs, 2));
      foamGeo.setIndex(foamIdx);
      foamGeo.computeVertexNormals();
      const foamMesh = new THREE.Mesh(foamGeo, rapidsFoamMat);
      foamMesh.renderOrder = -9;
      group.add(foamMesh);
    }
  }

  // Pinecrest Lake surface (subdivided polar disc in XZ plane so 3D waves roll smoothly across the lake!)
  {
    const rings = 10;
    const segs = 48;
    const maxR = PINECREST_LAKE_RADIUS + 2.2;
    const lPos: number[] = [];
    const lUv: number[] = [];
    const lIdx: number[] = [];

    for (let r = 0; r <= rings; r++) {
      const frac = r / rings;
      const rad = frac * maxR;
      for (let s = 0; s <= segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const lx = Math.cos(ang) * rad;
        const lz = Math.sin(ang) * rad;
        lPos.push(lx, 0, lz);
        lUv.push(0.5 + (lx / (maxR * 2)), 0.5 + (lz / (maxR * 2)));
      }
    }
    const stride = segs + 1;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const a = r * stride + s;
        const b = a + 1;
        const c = (r + 1) * stride + s;
        const d = c + 1;
        lIdx.push(a, b, c, b, d, c);
      }
    }
    const lakeGeo = trackGeo(new THREE.BufferGeometry());
    lakeGeo.setAttribute('position', new THREE.Float32BufferAttribute(lPos, 3));
    lakeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(lUv, 2));
    lakeGeo.setIndex(lIdx);
    lakeGeo.computeVertexNormals();
    const lakeDisc = new THREE.Mesh(lakeGeo, lakeWaterMat);
    lakeDisc.position.set(PINECREST_LAKE_CENTER.x, RIVER_WATER_Y - 0.01, PINECREST_LAKE_CENTER.z);
    lakeDisc.receiveShadow = true;
    lakeDisc.renderOrder = -10;
    group.add(lakeDisc);
  }

  // Side Channel joining Bramble River to Starlight Pond (subdivided XZ plane for animated waves!)
  {
    const len = Math.hypot(
      POND_CHANNEL_END.x - POND_CHANNEL_START.x,
      POND_CHANNEL_END.z - POND_CHANNEL_START.z,
    );
    const chanGeo = trackGeo(new THREE.PlaneGeometry(POND_CHANNEL_HALF_WIDTH * 2.4, len + 10, 8, 16));
    chanGeo.rotateX(-Math.PI / 2);
    const chanMesh = new THREE.Mesh(chanGeo, lakeWaterMat);
    chanMesh.position.set(
      (POND_CHANNEL_START.x + POND_CHANNEL_END.x) * 0.5,
      RIVER_WATER_Y - 0.01,
      (POND_CHANNEL_START.z + POND_CHANNEL_END.z) * 0.5,
    );
    chanMesh.receiveShadow = true;
    chanMesh.renderOrder = -10;
    group.add(chanMesh);
  }

  // Sunbeam Mirror Lake water disc + Sunbeam Creek connecting channel + cozy shoreline scenery!
  {
    const rings = 10;
    const segs = 48;
    const maxR = SUNBEAM_LAKE_RADIUS + 2.3;
    const sPos: number[] = [];
    const sUv: number[] = [];
    const sIdx: number[] = [];
    for (let r = 0; r <= rings; r++) {
      const rad = (r / rings) * maxR;
      for (let s = 0; s <= segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const lx = Math.cos(ang) * rad;
        const lz = Math.sin(ang) * rad;
        sPos.push(lx, 0, lz);
        sUv.push(0.5 + lx / (maxR * 2), 0.5 + lz / (maxR * 2));
      }
    }
    const stride = segs + 1;
    for (let r = 0; r < rings; r++) {
      for (let s = 0; s < segs; s++) {
        const a = r * stride + s;
        const b = a + 1;
        const c = (r + 1) * stride + s;
        const d = c + 1;
        sIdx.push(a, b, c, b, d, c);
      }
    }
    const sbGeo = trackGeo(new THREE.BufferGeometry());
    sbGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    sbGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sUv, 2));
    sbGeo.setIndex(sIdx);
    sbGeo.computeVertexNormals();
    const sbDisc = new THREE.Mesh(sbGeo, lakeWaterMat);
    sbDisc.position.set(SUNBEAM_LAKE_CENTER.x, RIVER_WATER_Y - 0.01, SUNBEAM_LAKE_CENTER.z);
    sbDisc.receiveShadow = true;
    sbDisc.renderOrder = -10;
    group.add(sbDisc);

    // Sunbeam Creek channel joining Bramble River Meadow Basin to Sunbeam Mirror Lake
    const dx = SUNBEAM_CREEK_END.x - SUNBEAM_CREEK_START.x;
    const dz = SUNBEAM_CREEK_END.z - SUNBEAM_CREEK_START.z;
    const creekLen = Math.hypot(dx, dz);
    const creekGeo = trackGeo(
      new THREE.PlaneGeometry(SUNBEAM_CREEK_HALF_WIDTH * 2.4, creekLen + 10, 8, 18),
    );
    creekGeo.rotateX(-Math.PI / 2);
    const creekMesh = new THREE.Mesh(creekGeo, lakeWaterMat);
    creekMesh.position.set(
      (SUNBEAM_CREEK_START.x + SUNBEAM_CREEK_END.x) * 0.5,
      RIVER_WATER_Y - 0.012,
      (SUNBEAM_CREEK_START.z + SUNBEAM_CREEK_END.z) * 0.5,
    );
    creekMesh.rotation.y = Math.atan2(dx, dz);
    creekMesh.receiveShadow = true;
    creekMesh.renderOrder = -10;
    group.add(creekMesh);

    // Scenic lily pads & lotus blooms in quiet coves of Sunbeam Mirror Lake
    const lilyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3ea856, roughness: 0.72 }));
    const lotusMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffa8c8, roughness: 0.55 }));
    const reedStemMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b8742, roughness: 0.85 }));
    const reedHeadMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4325, roughness: 0.9 }));
    const lilyGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.72, 0.05, 12, 1, false, 0.25, Math.PI * 1.82));
    const lotusGeo = trackGeo(new THREE.DodecahedronGeometry(0.24, 0));
    const reedStemGeo = trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 1.55, 5));
    const reedHeadGeo = trackGeo(new THREE.CapsuleGeometry(0.075, 0.26, 4, 6));

    const lakeDummy = new THREE.Object3D();
    const pushLakeInst = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      matsList: THREE.Matrix4[],
    ) => {
      if (matsList.length === 0) return;
      const inst = new THREE.InstancedMesh(geo, mat, matsList.length);
      for (let idx = 0; idx < matsList.length; idx++) inst.setMatrixAt(idx, matsList[idx]);
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    };

    const lakeLilyMats: THREE.Matrix4[] = [];
    const lakeLotusMats: THREE.Matrix4[] = [];
    const lilyAngles = [0.35, 0.52, 0.72, 1.85, 2.02, 2.25, 3.85, 4.15, 5.25, 5.55];
    for (let i = 0; i < lilyAngles.length; i++) {
      const ang = lilyAngles[i];
      const rad = SUNBEAM_LAKE_RADIUS - 3.6 - (i % 3) * 1.8;
      const lx = SUNBEAM_LAKE_CENTER.x + Math.cos(ang) * rad;
      const lz = SUNBEAM_LAKE_CENTER.z + Math.sin(ang) * rad;
      lakeDummy.position.set(lx, RIVER_WATER_Y + 0.04, lz);
      lakeDummy.rotation.set(0, ang * 2.1, 0);
      lakeDummy.scale.setScalar(0.85 + (i % 3) * 0.22);
      lakeDummy.updateMatrix();
      lakeLilyMats.push(lakeDummy.matrix.clone());
      if (i % 2 === 0) {
        lakeDummy.position.set(lx, RIVER_WATER_Y + 0.16, lz);
        lakeDummy.rotation.set(0, 0, 0);
        lakeDummy.scale.setScalar(1);
        lakeDummy.updateMatrix();
        lakeLotusMats.push(lakeDummy.matrix.clone());
      }
    }
    pushLakeInst(lilyGeo, lilyMat, lakeLilyMats);
    pushLakeInst(lotusGeo, lotusMat, lakeLotusMats);

    // Shoreline cattail clusters around Sunbeam Mirror Lake (instanced)
    const lakeStemMats: THREE.Matrix4[] = [];
    const lakeHeadMats: THREE.Matrix4[] = [];
    const reedAngles = [0.25, 0.95, 1.65, 2.38, 3.45, 4.45, 5.1, 5.85];
    for (let i = 0; i < reedAngles.length; i++) {
      const ang = reedAngles[i];
      const rad = SUNBEAM_LAKE_RADIUS + 0.55;
      const rx = SUNBEAM_LAKE_CENTER.x + Math.cos(ang) * rad;
      const rz = SUNBEAM_LAKE_CENTER.z + Math.sin(ang) * rad;
      const baseY = getTerrainHeight(rx, rz);
      for (let k = 0; k < 3; k++) {
        const ox = Math.cos(ang + k * 2.1) * 0.45;
        const oz = Math.sin(ang + k * 2.1) * 0.45;
        lakeDummy.position.set(rx + ox, baseY + 0.65, rz + oz);
        lakeDummy.rotation.set(0, 0, (k - 1) * 0.1);
        lakeDummy.scale.setScalar(1);
        lakeDummy.updateMatrix();
        lakeStemMats.push(lakeDummy.matrix.clone());

        lakeDummy.position.set(rx + ox + (k - 1) * 0.06, baseY + 1.32, rz + oz);
        lakeDummy.rotation.set(0, 0, 0);
        lakeDummy.updateMatrix();
        lakeHeadMats.push(lakeDummy.matrix.clone());
      }
    }
    pushLakeInst(reedStemGeo, reedStemMat, lakeStemMats);
    pushLakeInst(reedHeadGeo, reedHeadMat, lakeHeadMats);

    // Welcoming wooden signpost at Sunbeam Mirror Lake pier entrance
    const signTex = trackTex(
      makePaintedSignTexture(
        'SUNBEAM MIRROR LAKE',
        'FISH ANY SHORE · TROPHY HOTSPOTS',
        '#d98b2b',
        2.8 / 1.05,
      ),
    );
    const signGroup = new THREE.Group();
    const sx = SUNBEAM_LAKE_CENTER.x - SUNBEAM_LAKE_RADIUS - 3.6;
    const sz = SUNBEAM_LAKE_CENTER.z - 2.6;
    signGroup.position.set(sx, getTerrainHeight(sx, sz), sz);
    signGroup.rotation.y = -0.45;
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 2.6, 8));
    const postMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4728, roughness: 0.9 }));
    const pL = new THREE.Mesh(postGeo, postMat);
    // Posts stand beside the board so they never cover the words
    pL.position.set(-1.51, 1.25, 0);
    const pR = new THREE.Mesh(postGeo, postMat);
    pR.position.set(1.51, 1.25, 0);
    const boardMat = trackMat(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 }));
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.05, 0.14)), [
      postMat,
      postMat,
      postMat,
      postMat,
      boardMat,
      boardMat,
    ]);
    board.position.set(0, 2.0, 0);
    board.castShadow = true;
    signGroup.add(pL, pR, board);
    group.add(signGroup);
  }

  // ---------------------------------------------------------------------------
  // 2. Highland Waterfall Cliff & Animated Water Curtain
  // ---------------------------------------------------------------------------
  const waterfallFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: rapidsFoamTex,
      color: 0xd9f7ff,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    }),
  );
  const cliffRockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x62707a, roughness: 0.92 }));
  const cliffWetMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d59, roughness: 0.65 }));
  const waterfallStreamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x4cc4f0,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    }),
  );
  {
    const wfGroup = new THREE.Group();
    // Clean terraced cliff cascade seated flush against the highland bank — ZERO rocks clipping through the waterfall!
    wfGroup.position.set(WATERFALL_START_POS.x + 13.5, RIVER_WATER_Y, WATERFALL_START_POS.z - 13.5);
    wfGroup.rotation.y = -0.78;

    // Back dark wet cliff wall seated strictly behind z = -2.2 so water cascades cleanly in front
    const backWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.5, 11.4, 4.6)), cliffWetMat);
    backWall.position.set(0, 5.2, -4.6);
    backWall.castShadow = true;
    backWall.receiveShadow = true;

    // Sculpted flanking rock shoulders (well outside the 8.8m-wide cascade channel)
    const shoulderL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.4, 4.8, 11.2, 8)), cliffRockMat);
    shoulderL.position.set(-7.6, 5.0, -3.2);
    shoulderL.castShadow = true;
    const shoulderR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.6, 5.0, 11.6, 8)), cliffRockMat);
    shoulderR.position.set(7.6, 5.2, -3.2);
    shoulderR.castShadow = true;

    // Mossy top lip ledge
    const topLedge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18.5, 1.5, 5.8)), cliffRockMat);
    topLedge.position.set(0, 10.6, -4.4);
    const mossCap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(18.0, 0.45, 5.4)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x4a8f4c, roughness: 0.9 })),
    );
    mossCap.position.set(0, 11.45, -4.4);

    // Blue water body behind bright cascading foam curtain (cleanly in front of backWall!)
    const waterBack = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.6, 10.6)), waterfallStreamMat);
    waterBack.position.set(0, 5.1, -1.65);
    waterBack.rotation.x = -0.14;
    waterBack.renderOrder = -8;

    const curtain = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.4, 10.6)), waterfallFoamMat);
    curtain.position.set(0, 5.1, -1.45);
    curtain.rotation.x = -0.14;
    curtain.renderOrder = -7;

    const splashRing = new THREE.Mesh(
      trackGeo(new THREE.RingGeometry(2.2, 5.6, 24)),
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xe8fbff,
          transparent: true,
          opacity: 0.62,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    splashRing.rotation.x = -Math.PI / 2;
    splashRing.position.set(0, 0.1, 0.6);
    splashRing.renderOrder = -7;

    wfGroup.add(backWall, shoulderL, shoulderR, topLedge, mossCap, waterBack, curtain, splashRing);
    group.add(wfGroup);
  }

  // ---------------------------------------------------------------------------
  // 3. Glowing Mushroom River Tunnel under Mossy Hill
  // ---------------------------------------------------------------------------
  const tunnelRockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x45584b, roughness: 0.94 }));
  const mossRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b7a4b, roughness: 0.9 }));
  const glowMats = [
    trackMat(new THREE.MeshStandardMaterial({ color: 0x44f5d2, emissive: 0x16c7a8, emissiveIntensity: 1.35, roughness: 0.3 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xe66bff, emissive: 0xb62ee0, emissiveIntensity: 1.2, roughness: 0.3 })),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffd25a, emissive: 0xe69514, emissiveIntensity: 1.25, roughness: 0.3 })),
  ];
  const glowCapGeo = trackGeo(new THREE.SphereGeometry(0.68, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const glowStemGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.75, 8));
  const archGeo = trackGeo(new THREE.TorusGeometry(6.6, 1.65, 10, 18, Math.PI));

  {
    const tunnelSamples = RIVER_SPLINE_SAMPLES.filter((s) => s.inTunnel);
    for (let i = 0; i < tunnelSamples.length; i += 2) {
      const s = tunnelSamples[i];
      const rib = new THREE.Group();
      rib.position.set(s.x, RIVER_WATER_Y - 0.1, s.z);
      rib.rotation.y = Math.atan2(s.tx, s.tz);

      const arch = new THREE.Mesh(archGeo, i % 4 === 0 ? mossRoofMat : tunnelRockMat);
      arch.scale.set(1.04, 0.85, 1.55);
      arch.receiveShadow = true;
      rib.add(arch);

      // Bioluminescent mushrooms clinging to tunnel walls
      [-1, 1].forEach((side, si) => {
        const mGroup = new THREE.Group();
        const mMat = glowMats[(i + si) % glowMats.length];
        const stem = new THREE.Mesh(glowStemGeo, materials.stone);
        stem.position.y = 0.35;
        const cap = new THREE.Mesh(glowCapGeo, mMat);
        cap.position.y = 0.72;
        mGroup.add(stem, cap);
        mGroup.position.set(side * 5.05, 1.5 + ((i + si) % 3) * 0.8, 0);
        mGroup.rotation.z = -side * 0.65;
        mGroup.scale.setScalar(0.85 + ((i * 3) % 4) * 0.15);
        rib.add(mGroup);
      });
      group.add(rib);
    }
  }

  // ---------------------------------------------------------------------------
  // 4. All 6 Walkable Bridges (High Clearance for Boating Underneath!)
  // ---------------------------------------------------------------------------
  const stoneBridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb5aba0, roughness: 0.85 }));
  const blossomTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf49ebb, roughness: 0.55 }));
  const logBarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.92 }));
  const warmLanternMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0b8,
      emissive: 0xffb845,
      emissiveIntensity: 1.3,
      roughness: 0.25,
    }),
  );

  for (const br of RIVER_BRIDGES) {
    const bg = new THREE.Group();
    bg.position.set(br.x, 0, br.z);
    bg.rotation.y = br.yaw;

    const cosY = Math.cos(br.yaw);
    const sinY = Math.sin(br.yaw);
    // Compute exact ground height at both ends so the bridge NEVER hangs cut off in mid-air!
    const endSpan = br.span + 2.6;
    const endNegX = br.x - cosY * endSpan;
    const endNegZ = br.z + sinY * endSpan;
    const endPosX = br.x + cosY * endSpan;
    const endPosZ = br.z - sinY * endSpan;
    const bankYNeg = Math.min(RIVER_WATER_Y + 0.65, getTerrainHeight(endNegX, endNegZ) - 0.1);
    const bankYPos = Math.min(RIVER_WATER_Y + 0.65, getTerrainHeight(endPosX, endPosZ) - 0.1);
    const centerY = RIVER_WATER_Y + br.deckHeightAboveWater;

    const bridgeArchY = (lx: number) => {
      const f = (lx + endSpan) / (endSpan * 2); // 0 at -endSpan, 1 at +endSpan
      const clampedF = Math.max(0, Math.min(1, f));
      const baseEndY = bankYNeg + (bankYPos - bankYNeg) * clampedF;
      const normX = Math.min(1, Math.abs(lx) / endSpan);
      const arch = Math.cos(normX * Math.PI * 0.5);
      return baseEndY + (centerY - baseEndY) * Math.pow(arch, 0.72);
    };

    const totalLen = endSpan * 2;
    const segs = 20;

    const deckMat =
      br.style === 'stone'
        ? stoneBridgeMat
        : br.style === 'fallen_log'
          ? logBarkMat
          : materials.woodPlank;
    const plankGeo = trackGeo(new THREE.BoxGeometry(totalLen / segs + 0.24, 0.34, br.halfWidth * 2));

    for (let i = 0; i <= segs; i++) {
      const f = i / segs;
      const lx = (f - 0.5) * totalLen;
      const y = bridgeArchY(lx);
      const nextY = bridgeArchY(lx + 0.35);
      const slope = Math.atan2(nextY - y, 0.35);

      const plank = new THREE.Mesh(plankGeo, deckMat);
      plank.position.set(lx, y - 0.16, 0);
      plank.rotation.z = slope;
      plank.castShadow = true;
      plank.receiveShadow = true;
      bg.add(plank);
    }

    // Bridge railings / stone parapets following the exact curved deck (zero floating flat bars!)
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 1.15, 8));
    const railMat =
      br.style === 'blossom'
        ? blossomTrimMat
        : br.style === 'stone'
          ? stoneBridgeMat
          : materials.woodTimber;
    const postXs: number[] = [];
    for (let pi = -4; pi <= 4; pi++) {
      postXs.push((pi / 4.2) * (br.span + 1.2));
    }
    for (let idx = 0; idx < postXs.length; idx++) {
      const lx = postXs[idx];
      const y = bridgeArchY(lx);
      [-br.halfWidth + 0.18, br.halfWidth - 0.18].forEach((lz) => {
        const post = new THREE.Mesh(
          postGeo,
          br.style === 'stone' ? stoneBridgeMat : materials.woodTimber,
        );
        post.position.set(lx, y + 0.48, lz);
        post.castShadow = true;
        bg.add(post);

        if (idx === 4 && (br.style === 'stone' || br.style === 'blossom')) {
          const lamp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), warmLanternMat);
          lamp.position.set(lx, y + 1.18, lz);
          bg.add(lamp);
        }

        // Connect sloped post-to-post top & mid handrails along the exact arch
        if (idx < postXs.length - 1) {
          const nx = postXs[idx + 1];
          const ny = bridgeArchY(nx);
          const segDx = nx - lx;
          const segDy = ny - y;
          const segLen = Math.hypot(segDx, segDy) + 0.08;
          const segAngle = Math.atan2(segDy, segDx);
          const railSeg = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.075, 0.075, segLen, 7)),
            railMat,
          );
          railSeg.rotation.z = segAngle - Math.PI / 2;
          railSeg.position.set((lx + nx) * 0.5, (y + ny) * 0.5 + 0.94, lz);
          bg.add(railSeg);
        }
      });
    }

    // Deep bank stone/moss foundations anchoring BOTH ends solidly into the hillsides
    const abutGeo = trackGeo(new THREE.BoxGeometry(2.6, 3.6, br.halfWidth * 2.3));
    [-endSpan + 0.5, endSpan - 0.5].forEach((ax) => {
      const ay = bridgeArchY(ax);
      const ab = new THREE.Mesh(abutGeo, br.style === 'fallen_log' ? mossRoofMat : stoneBridgeMat);
      ab.position.set(ax, ay - 1.75, 0);
      ab.castShadow = true;
      ab.receiveShadow = true;
      bg.add(ab);
    });

    group.add(bg);
  }

  // ---------------------------------------------------------------------------
  // 5. 10 Clean, Classic Handcrafted Boat Piers & Natural Sandy Beach Landings
  // ---------------------------------------------------------------------------
  const pierPlankGeo = trackGeo(new THREE.BoxGeometry(4.5, 0.14, 0.39));
  const pierStringerGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.24, 6.2));
  const pierCurbGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.16, 6.1));
  const pierRampPlankGeo = trackGeo(new THREE.BoxGeometry(4.1, 0.14, 0.42));
  const pierPilingGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 3.25, 10));
  const bollardCapGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10));
  const ropeWrapGeo = trackGeo(new THREE.TorusGeometry(0.21, 0.045, 6, 14));
  const lanternPostGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 2.35, 8));
  const lanternArmGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.08, 0.08));
  const lanternHousingGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 8));
  const lanternCapGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.16, 8));

  const sandBeachMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xebd49c, roughness: 0.92 }));
  const pierPlankWarmMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb68452, roughness: 0.84 }));
  const pierPlankDeepMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c6e42, roughness: 0.88 }));
  const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9c28f, roughness: 0.92 }));
  const darkIronMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2f353b, roughness: 0.48, metalness: 0.55 }),
  );

  for (let di = 0; di < RIVER_DOCKS.length; di++) {
    const dk = RIVER_DOCKS[di];
    const dg = new THREE.Group();
    dg.position.set(dk.x, RIVER_WATER_Y, dk.z);
    dg.rotation.y = dk.dockYaw;

    if (dk.isBeach) {
      // Clean, natural golden-sand cove with neat mooring bollards and a single harbor lantern post
      const beachPatch = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(4.2, 5.1, 0.36, 18)),
        sandBeachMat,
      );
      beachPatch.position.set(0, 0.2, -0.4);
      beachPatch.receiveShadow = true;
      dg.add(beachPatch);

      // Two low timber mooring posts with coiled rope
      [
        [-1.8, 0.9],
        [1.8, 0.9],
      ].forEach(([bx, bz]) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.18, 1.5, 10)), materials.woodTimber);
        post.position.set(bx, 0.52, bz);
        post.castShadow = true;
        const cap = new THREE.Mesh(bollardCapGeo, darkIronMat);
        cap.position.set(bx, 1.28, bz);
        const rope = new THREE.Mesh(ropeWrapGeo, ropeMat);
        rope.rotation.x = Math.PI / 2;
        rope.position.set(bx, 0.98, bz);
        dg.add(post, cap, rope);
      });

      // Single tasteful wooden harbor lantern post on the cove edge
      const lPost = new THREE.Mesh(lanternPostGeo, materials.woodTimber);
      lPost.position.set(-2.35, 1.48, -0.55);
      lPost.castShadow = true;
      const lArm = new THREE.Mesh(lanternArmGeo, darkIronMat);
      lArm.position.set(-2.12, 2.52, -0.55);
      const lCap = new THREE.Mesh(lanternCapGeo, darkIronMat);
      lCap.position.set(-1.92, 2.4, -0.55);
      const lGlow = new THREE.Mesh(lanternHousingGeo, warmLanternMat);
      lGlow.position.set(-1.92, 2.18, -0.55);
      dg.add(lPost, lArm, lCap, lGlow);
    } else {
      // Classic, ultra-clean wooden pier: sturdy beams, individual planks, roped corner pilings, and 1 harbor lantern
      // Deck top surface sits cleanly at local y = +0.68 (matches getWalkableHeight = RIVER_WATER_Y + 0.68!)
      [-1.75, 0, 1.75].forEach((sx) => {
        const stringer = new THREE.Mesh(pierStringerGeo, materials.woodTimber);
        stringer.position.set(sx, 0.49, 1.15);
        stringer.castShadow = true;
        dg.add(stringer);
      });

      // 14 individual hand-laid wooden deck planks with subtle tone variation & clean spacing
      const plankCount = 14;
      for (let p = 0; p < plankCount; p++) {
        const pz = -1.7 + p * 0.445;
        const plank = new THREE.Mesh(
          pierPlankGeo,
          p % 3 === 0 ? pierPlankDeepMat : p % 2 === 0 ? pierPlankWarmMat : materials.woodPlank,
        );
        plank.position.set(0, 0.61, pz);
        plank.castShadow = true;
        plank.receiveShadow = true;
        dg.add(plank);
      }

      // Low neat side curb timbers so the pier reads unmistakably as a dock from every angle
      [-2.18, 2.18].forEach((cx) => {
        const curb = new THREE.Mesh(pierCurbGeo, materials.woodTimber);
        curb.position.set(cx, 0.72, 1.15);
        curb.castShadow = true;
        dg.add(curb);
      });

      // Smooth planked bank entry ramp (z = -3.75 to -1.85, blending y = 0.50 -> y = 0.68)
      for (let r = 0; r < 5; r++) {
        const f = r / 4;
        const rz = -3.65 + f * 1.65;
        const ry = 0.44 + f * 0.16;
        const rPlank = new THREE.Mesh(pierRampPlankGeo, r % 2 === 0 ? pierPlankWarmMat : pierPlankDeepMat);
        rPlank.position.set(0, ry, rz);
        rPlank.rotation.x = -0.1;
        rPlank.receiveShadow = true;
        dg.add(rPlank);
      }

      // 6 solid timber pilings anchored deep into the riverbed, rising gently above the deck as mooring bollards
      const pilingCoords: Array<[number, number]> = [
        [-2.25, -1.75],
        [2.25, -1.75],
        [-2.25, 1.15],
        [2.25, 1.15],
        [-2.25, 4.15],
        [2.25, 4.15],
      ];
      pilingCoords.forEach(([px, pz], idx) => {
        const piling = new THREE.Mesh(pierPilingGeo, materials.woodTimber);
        piling.position.set(px, -0.32, pz); // Top at y = +1.305, bottom deep in riverbed at -1.945
        piling.castShadow = true;
        dg.add(piling);

        const cap = new THREE.Mesh(bollardCapGeo, darkIronMat);
        cap.position.set(px, 1.32, pz);
        dg.add(cap);

        // Wrapped hemp mooring rope coils on the water-facing bollards
        if (idx >= 4) {
          for (let rw = 0; rw < 2; rw++) {
            const rope = new THREE.Mesh(ropeWrapGeo, ropeMat);
            rope.rotation.x = Math.PI / 2;
            rope.position.set(px, 0.96 + rw * 0.09, pz);
            dg.add(rope);
          }
        }
      });

      // Single clean harbor lantern post on the front-right corner of the pier (warm glowing beacon, zero visual clutter)
      const lPost = new THREE.Mesh(lanternPostGeo, materials.woodTimber);
      lPost.position.set(2.25, 1.98, 4.15);
      lPost.castShadow = true;
      const lArm = new THREE.Mesh(lanternArmGeo, darkIronMat);
      lArm.position.set(2.0, 3.04, 4.15);
      const lCap = new THREE.Mesh(lanternCapGeo, darkIronMat);
      lCap.position.set(1.8, 2.92, 4.15);
      const lGlow = new THREE.Mesh(lanternHousingGeo, warmLanternMat);
      lGlow.position.set(1.8, 2.7, 4.15);
      dg.add(lPost, lArm, lCap, lGlow);
    }
    group.add(dg);
  }

  // Glowing Ferry Beacon at MEADOW_PICNIC_DOCK (no awkward red table blocking the dock!)
  let pieBeaconRing: THREE.Mesh | null = null;
  {
    const pg = new THREE.Group();
    const px = MEADOW_PICNIC_DOCK.x;
    const pz = MEADOW_PICNIC_DOCK.z;
    pg.position.set(px, getTerrainHeight(px, pz), pz);

    const beaconGeo = trackGeo(new THREE.CylinderGeometry(2.4, 3.0, 8.2, 18, 1, true));
    pieBeaconRing = new THREE.Mesh(
      beaconGeo,
      trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffb347,
          transparent: true,
          opacity: 0.28,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      ),
    );
    pieBeaconRing.position.set(0, 4.2, 0);
    pieBeaconRing.visible = false;
    pg.add(pieBeaconRing);
    group.add(pg);
  }

  // ---------------------------------------------------------------------------
  // 6. Cloverfield Riverside Waterwheel (Open Timber Frame — NO cement block!) + Toad's Tackle Shop
  // ---------------------------------------------------------------------------
  let riverWaterwheel: THREE.Group | null = null;
  {
    const wwGroup = new THREE.Group();
    // Positioned cleanly beside the stream edge away from the dock walkway
    wwGroup.position.set(17.5, RIVER_WATER_Y + 0.85, -24.5);

    // Open timber A-frame trestle posts holding the waterwheel axle (no solid gray concrete block!)
    const postGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 2.8, 8));
    [-0.78, 0.78].forEach((px) => {
      const pFront = new THREE.Mesh(postGeo, materials.woodTimber);
      pFront.position.set(px, -0.35, 0.65);
      pFront.rotation.x = -0.26;
      pFront.castShadow = true;
      const pBack = new THREE.Mesh(postGeo, materials.woodTimber);
      pBack.position.set(px, -0.35, -0.65);
      pBack.rotation.x = 0.26;
      pBack.castShadow = true;
      wwGroup.add(pFront, pBack);
    });
    const axleBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 1.9, 10)), materials.woodTimber);
    axleBeam.rotation.z = Math.PI / 2;
    axleBeam.position.set(0, 0.65, 0);
    wwGroup.add(axleBeam);

    const wheelHub = new THREE.Group();
    wheelHub.position.set(0, 0.65, 0);
    const wheelRimGeo = trackGeo(new THREE.TorusGeometry(1.95, 0.12, 8, 22));
    const rimL = new THREE.Mesh(wheelRimGeo, materials.woodTimber);
    rimL.rotation.y = Math.PI / 2;
    rimL.position.x = -0.34;
    const rimR = new THREE.Mesh(wheelRimGeo, materials.woodTimber);
    rimR.rotation.y = Math.PI / 2;
    rimR.position.x = 0.34;
    wheelHub.add(rimL, rimR);
    const paddleGeo = trackGeo(new THREE.BoxGeometry(0.76, 0.12, 0.5));
    const spokeGeo = trackGeo(new THREE.BoxGeometry(0.12, 3.85, 0.12));
    for (let i = 0; i < 4; i++) {
      const sp = new THREE.Mesh(spokeGeo, materials.woodTimber);
      sp.rotation.x = (i / 4) * Math.PI;
      wheelHub.add(sp);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pd = new THREE.Mesh(paddleGeo, materials.woodPlank);
      pd.position.set(0, Math.cos(a) * 1.95, Math.sin(a) * 1.95);
      pd.rotation.x = a;
      wheelHub.add(pd);
    }
    wwGroup.add(wheelHub);
    riverWaterwheel = wheelHub;
    group.add(wwGroup);
  }

  // Toad's Tackle & Boat Shop (at TOAD_TACKLE_POS, facing Village & Waterfront)
  let toadShopkeeper: THREE.Group | null = null;
  {
    const shop = new THREE.Group();
    const sy = getTerrainHeight(TOAD_TACKLE_POS.x, TOAD_TACKLE_POS.z);
    shop.position.set(TOAD_TACKLE_POS.x, sy, TOAD_TACKLE_POS.z);
    shop.rotation.y = TOAD_TACKLE_ROT;

    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b8f9c, roughness: 0.78 }));
    const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x265866, roughness: 0.82 }));
    const creamTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf7ecd7, roughness: 0.75 }));
    const buoyRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe64949, roughness: 0.45 }));

    const baseDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 0.35, 4.2)), materials.woodPlank);
    baseDeck.position.y = 0.17;
    baseDeck.receiveShadow = true;

    const cabinBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.4, 2.75, 3.2)), wallMat);
    cabinBody.position.set(0, 1.72, -0.35);
    cabinBody.castShadow = true;
    cabinBody.receiveShadow = true;

    const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.85, 1.85, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1.0, 0.86);
    roof.position.set(0, 4.08, -0.38);
    roof.castShadow = true;

    // Open front service counter
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.6, 1.0, 0.85)), materials.woodPlank);
    counter.position.set(0, 0.85, 1.45);
    counter.castShadow = true;

    // Striped coastal awning over counter + nautical porthole windows + corner trim
    const awningStripeCount = 6;
    for (let ai = 0; ai < awningStripeCount; ai++) {
      const stripe = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.68, 0.08, 1.35)),
        ai % 2 === 0 ? buoyRedMat : creamTrimMat,
      );
      stripe.position.set(-1.7 + ai * 0.68, 2.52, 1.62);
      stripe.rotation.x = 0.28;
      stripe.castShadow = true;
      shop.add(stripe);
    }
    [-1.4, 1.4].forEach((wx) => {
      const portRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.06, 8, 16)), creamTrimMat);
      portRing.position.set(wx, 2.0, -1.96);
      const portGlass = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.28, 14)), warmLanternMat);
      portGlass.position.set(wx, 2.0, -1.97);
      portGlass.rotation.y = Math.PI;
      shop.add(portRing, portGlass);
    });

    // Crisp un-obscured front signboard mounted cleanly above the striped awning (z = 2.38)!
    const signTex = trackTex(
      makePaintedSignTexture("Toad's Tackle", 'Boats · Paints · Fishing', '#257080', 3.56 / 0.98),
    );
    const signFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.75, 1.15, 0.14)), materials.woodTimber);
    signFrame.position.set(0, 3.42, 2.36);
    const signFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.56, 0.98)),
      trackMat(new THREE.MeshBasicMaterial({ map: signTex })),
    );
    signFace.position.set(0, 3.42, 2.44);
    [-1.3, 1.3].forEach((bx) => {
      const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 1.15)), materials.woodTimber);
      bracket.position.set(bx, 3.42, 1.82);
      shop.add(bracket);
    });

    // Barrel of fishing rods & red/white life preserver buoy on wall
    const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.38, 0.9, 12)), materials.woodTimber);
    barrel.position.set(-2.05, 0.75, 1.35);
    for (let r = 0; r < 3; r++) {
      const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.04, 2.3, 6)), creamTrimMat);
      rod.position.set(-2.05 + (r - 1) * 0.14, 1.65, 1.35);
      rod.rotation.z = (r - 1) * 0.18;
      shop.add(rod);
    }
    const lifeRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.12, 10, 18)), buoyRedMat);
    lifeRing.position.set(1.95, 1.9, 1.32);

    // Detailed, charming sculpted Captain Toad Shopkeeper (grounded eyes, vest, cheeks, smile, hands & bobber hat!)
    const toad = new THREE.Group();
    const toadGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca353, roughness: 0.52 }));
    const toadDarkGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x357a3c, roughness: 0.58 }));
    const toadBellyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe7f4c9, roughness: 0.72 }));
    const toadVestMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e4a63, roughness: 0.68 }));
    const toadButtonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf6c945, roughness: 0.25, metalness: 0.6 }));
    const toadHatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xedd085, roughness: 0.84 }));
    const toadCheekMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf48ea0, roughness: 0.65 }));
    const toadEyeIrisMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.2 }));
    const toadEyeWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 }));
    const toadPupilMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.1 }));

    // Plump seated torso + cream belly + buttoned captain vest
    const toadTorso = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 18, 14)), toadGreenMat);
    toadTorso.scale.set(1.12, 0.96, 0.96);
    toadTorso.position.set(0, -0.02, 0);
    const toadVestL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 14, 12, 0, Math.PI * 0.72)), toadVestMat);
    toadVestL.scale.set(1.15, 0.92, 0.98);
    toadVestL.rotation.y = Math.PI * 0.65;
    toadVestL.position.set(0, -0.04, 0.01);
    const toadVestR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 14, 12, 0, Math.PI * 0.72)), toadVestMat);
    toadVestR.scale.set(1.15, 0.92, 0.98);
    toadVestR.rotation.y = -Math.PI * 0.37;
    toadVestR.position.set(0, -0.04, 0.01);
    const toadBelly = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.35, 16, 12)), toadBellyMat);
    toadBelly.scale.set(0.95, 0.96, 0.8);
    toadBelly.position.set(0, -0.04, 0.22);

    // Brass vest buttons & jaunty red bow tie
    [-0.14, 0.14].forEach((bx) => {
      const btn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 8)), toadButtonMat);
      btn.position.set(bx, -0.02, 0.43);
      toad.add(btn);
    });
    const bowCenter = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), buoyRedMat);
    bowCenter.position.set(0, 0.19, 0.41);
    const bowL = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.16, 6)), buoyRedMat);
    bowL.rotation.z = -Math.PI / 2;
    bowL.position.set(-0.09, 0.19, 0.4);
    const bowR = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.16, 6)), buoyRedMat);
    bowR.rotation.z = Math.PI / 2;
    bowR.position.set(0.09, 0.19, 0.4);

    // Sculpted amphibious head seamlessly connected to torso
    const toadHead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.39, 18, 14)), toadGreenMat);
    toadHead.scale.set(1.16, 0.84, 1.02);
    toadHead.position.set(0, 0.43, 0.04);
    const toadJaw = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 16, 12)), toadBellyMat);
    toadJaw.scale.set(1.12, 0.56, 0.94);
    toadJaw.position.set(0, 0.34, 0.16);

    // Warm wide smile + rosy cheeks + tiny nostrils
    const smileCurve = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.22, 0.022, 8, 16, Math.PI * 0.72)),
      toadDarkGreenMat,
    );
    smileCurve.rotation.z = Math.PI * 1.14;
    smileCurve.rotation.x = 0.22;
    smileCurve.position.set(0, 0.41, 0.38);
    [-0.27, 0.27].forEach((cx) => {
      const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 10, 8)), toadCheekMat);
      cheek.scale.set(1.1, 0.72, 0.55);
      cheek.position.set(cx, 0.4, 0.34);
      toad.add(cheek);
    });
    [-0.06, 0.06].forEach((nx) => {
      const nos = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.02, 6, 6)), toadDarkGreenMat);
      nos.position.set(nx, 0.48, 0.43);
      toad.add(nos);
    });

    // Properly socketed eye ridges, golden irises, glossy pupils & crisp white catchlights
    [-0.21, 0.21].forEach((ex) => {
      const socket = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 14, 12)), toadGreenMat);
      socket.position.set(ex, 0.64, 0.17);
      const lid = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)), toadDarkGreenMat);
      lid.position.set(ex, 0.66, 0.18);
      lid.rotation.x = -0.25;
      const eyeW = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 12, 10)), toadEyeWhiteMat);
      eyeW.position.set(ex, 0.64, 0.27);
      const iris = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.082, 10, 8)), toadEyeIrisMat);
      iris.position.set(ex, 0.64, 0.325);
      const pupil = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), toadPupilMat);
      pupil.position.set(ex, 0.64, 0.365);
      const glint = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 6, 6)), toadEyeWhiteMat);
      glint.position.set(ex + 0.028, 0.67, 0.4);
      toad.add(socket, lid, eyeW, iris, pupil, glint);
    });

    // Plump green arms & webbed hands resting comfortably on the counter!
    [-0.46, 0.46].forEach((ax) => {
      const arm = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.11, 0.26, 6, 10)), toadGreenMat);
      arm.position.set(ax, 0.02, 0.24);
      arm.rotation.set(0.92, 0, ax > 0 ? -0.25 : 0.25);
      const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.125, 10, 8)), toadGreenMat);
      hand.scale.set(1.15, 0.55, 1.25);
      hand.position.set(ax * 0.92, -0.06, 0.45);
      toad.add(arm, hand);
    });

    // Snug woven straw angler hat with teal band & red-white fishing bobber tucked into brim!
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.74, 0.02);
    hatGroup.rotation.x = -0.08;
    const hatBrim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.49, 0.54, 0.055, 20)), toadHatMat);
    const hatBand = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.3, 0.31, 0.09, 16)), wallMat);
    hatBand.position.y = 0.06;
    const hatTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.23, 16)), toadHatMat);
    hatTop.position.y = 0.16;
    const hatBobberR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), buoyRedMat);
    hatBobberR.position.set(0.32, 0.08, 0.18);
    const hatBobberW = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 8, 8)), creamTrimMat);
    hatBobberW.position.set(0.32, 0.04, 0.18);
    hatGroup.add(hatBrim, hatBand, hatTop, hatBobberR, hatBobberW);

    toad.add(toadTorso, toadVestL, toadVestR, toadBelly, bowCenter, bowL, bowR, toadHead, toadJaw, smileCurve, hatGroup);
    // Seated cleanly right behind the open counter with plenty of clearance under the striped awning
    toad.position.set(0, 1.44, 1.08);
    toadShopkeeper = toad;

    shop.add(baseDeck, cabinBody, roof, counter, signFrame, signFace, barrel, lifeRing, toad);
    group.add(shop);
  }

  // ---------------------------------------------------------------------------
  // 7. Pinecrest Mountain Town (Dynamic Openable Lakeside Cabins + Animated Campfire!)
  // ---------------------------------------------------------------------------
  const campfireFlames: THREE.Mesh[] = [];
  const campfireEmbers: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  const cabinSmokePuffs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  const cabinPorchLanterns: THREE.Object3D[] = [];
  {
    const townGroup = new THREE.Group();
    const cabinLogMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x875838, roughness: 0.88 }));
    const slateRoofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4d5e, roughness: 0.82 }));
    const snowTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0f7fa, roughness: 0.72 }));
    const welcomeMatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 }));
    const smokeMat = trackMat(
      new THREE.MeshBasicMaterial({ color: 0xf4f7fa, transparent: true, opacity: 0.55, depthWrite: false }),
    );
    const smokeGeo = trackGeo(new THREE.SphereGeometry(0.36, 8, 6));

    // Cabin 0 at (-138, -122) is openable (HOUSE_DOORS: pinecrest_cabin)!
    const cabins: Array<[number, number, number, number, boolean]> = [
      [PINECREST_TOWN_POS.x - 4, PINECREST_TOWN_POS.z - 6, 0.9, 1.06, true],
      [PINECREST_TOWN_POS.x + 2, PINECREST_TOWN_POS.z + 9, 1.45, 0.98, false],
      [PINECREST_TOWN_POS.x - 10, PINECREST_TOWN_POS.z + 6, 0.6, 0.94, false],
    ];
    cabins.forEach(([cx, cz, rot, sc, isOpenable], ci) => {
      const c = new THREE.Group();
      const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.2, 3.0, 4.4)), cabinLogMat);
      base.position.y = 1.5;
      base.castShadow = true;
      base.receiveShadow = true;
      // Cozy front timber porch deck + awning posts
      const porch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.4, 0.3, 1.65)), materials.woodPlank);
      porch.position.set(0, 0.16, 2.85);
      porch.receiveShadow = true;
      [-2.35, 2.35].forEach((px) => {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.1, 2.6, 6)), materials.woodTimber);
        post.position.set(px, 1.45, 3.45);
        c.add(post);
      });
      const porchAwning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 0.18, 1.9)), slateRoofMat);
      porchAwning.position.set(0, 2.75, 2.95);
      porchAwning.rotation.x = 0.14;

      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.5, 3.1, 4)), slateRoofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 4.45;
      roof.castShadow = true;
      const snowCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(2.1, 1.3, 4)), snowTrimMat);
      snowCap.rotation.y = Math.PI / 4;
      snowCap.position.y = 5.4;
      const win = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.15, 1.05)), warmLanternMat);
      win.position.set(1.25, 1.68, 2.24);
      const door = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 2.0, 0.16)), materials.woodTimber);
      door.position.set(-0.85, 1.05, 2.2);
      const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 8, 6)), warmLanternMat);
      knob.position.set(-0.46, 1.02, 2.32);
      const chim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 2.3, 0.82)), stoneBridgeMat);
      chim.position.set(1.5, 4.65, -0.8);

      // Swaying glowing porch lantern
      const porchLantern = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), warmLanternMat);
      porchLantern.position.set(0.3, 2.32, 3.35);
      cabinPorchLanterns.push(porchLantern);

      if (isOpenable) {
        const matMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.05, 0.85)), welcomeMatMat);
        matMesh.position.set(-0.85, 0.34, 2.95);
        c.add(matMesh);
      }

      c.add(base, porch, porchAwning, roof, snowCap, win, door, knob, chim, porchLantern);
      const cy = getTerrainHeight(cx, cz);
      c.position.set(cx, cy, cz);
      c.rotation.y = rot;
      c.scale.setScalar(sc);
      townGroup.add(c);

      // Rising chimney smoke puffs for dynamic lakeside life!
      const cosR = Math.cos(rot);
      const sinR = Math.sin(rot);
      const chWx = cx + (1.5 * cosR - 0.8 * sinR) * sc;
      const chWz = cz + (-1.5 * sinR - 0.8 * cosR) * sc;
      const chWy = cy + 5.85 * sc;
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(smokeGeo, smokeMat);
        puff.position.set(chWx, chWy, chWz);
        townGroup.add(puff);
        cabinSmokePuffs.push({ mesh: puff, baseX: chWx, baseY: chWy, baseZ: chWz, phase: ci * 0.35 + p / 3 });
      }
    });

    // Welcome sign for Pinecrest Lake & Mountain Town
    const townSignTex = trackTex(
      makePaintedSignTexture('Pinecrest Lake', 'Mountain Town & Fishing Cove', '#3b6b7a', 3.2 / 1.08),
    );
    const signGroup = new THREE.Group();
    const sx = PINECREST_TOWN_POS.x + 8;
    const sz = PINECREST_TOWN_POS.z - 2;
    signGroup.position.set(sx, getTerrainHeight(sx, sz), sz);
    signGroup.rotation.y = Math.PI * 0.42;
    const sp1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.6, 8)), materials.woodTimber);
    sp1.position.set(-1.55, 1.3, 0);
    const sp2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.6, 8)), materials.woodTimber);
    sp2.position.set(1.55, 1.3, 0);
    const sBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.25, 0.14)), materials.woodTimber);
    sBoard.position.set(0, 2.1, 0);
    const sFace = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.2, 1.08)),
      trackMat(new THREE.MeshBasicMaterial({ map: townSignTex })),
    );
    sFace.position.set(0, 2.1, 0.09);
    signGroup.add(sp1, sp2, sBoard, sFace);
    townGroup.add(signGroup);

    // Animated Lakeside Stone Campfire (crossed logs + 3 flickering flame layers + rising glowing embers!)
    const fx = PINECREST_TOWN_POS.x + 2;
    const fz = PINECREST_TOWN_POS.z + 1;
    const fy = getTerrainHeight(fx, fz);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const st = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 8, 6)), stoneBridgeMat);
      st.scale.set(1.2, 0.72, 1.0);
      st.position.set(fx + Math.cos(a) * 1.0, fy + 0.15, fz + Math.sin(a) * 1.0);
      townGroup.add(st);
    }
    for (let li = 0; li < 3; li++) {
      const log = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 1.45, 7)), cabinLogMat);
      log.position.set(fx, fy + 0.16, fz);
      log.rotation.set(Math.PI * 0.44, (li / 3) * Math.PI, 0.15);
      townGroup.add(log);
    }
    const flameColors = [0xff5e1a, 0xff9b26, 0xffe46b];
    const flameSpecs: Array<[number, number, number]> = [
      [0.48, 1.05, 0.56],
      [0.34, 0.85, 0.52],
      [0.2, 0.62, 0.48],
    ];
    flameSpecs.forEach(([r, h, yOff], fi) => {
      const fl = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(r, h, 7)),
        trackMat(new THREE.MeshBasicMaterial({ color: flameColors[fi] })),
      );
      fl.position.set(fx, fy + yOff, fz);
      campfireFlames.push(fl);
      townGroup.add(fl);
    });
    const emberGeo = trackGeo(new THREE.SphereGeometry(0.065, 6, 6));
    const emberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd15c }));
    for (let ei = 0; ei < 8; ei++) {
      const em = new THREE.Mesh(emberGeo, emberMat);
      em.position.set(fx, fy + 0.7, fz);
      townGroup.add(em);
      campfireEmbers.push({ mesh: em, baseX: fx, baseY: fy + 0.65, baseZ: fz, phase: ei / 8 });
    }

    // River Island cozy signpost & palm-like willow shrub
    const islY = getTerrainHeight(RIVER_ISLAND_POS.x, RIVER_ISLAND_POS.z);
    const islTreeTrunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.34, 2.8, 8)), materials.woodTimber);
    islTreeTrunk.position.set(RIVER_ISLAND_POS.x + 1.8, islY + 1.4, RIVER_ISLAND_POS.z - 1.5);
    const islCanopy = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(1.75, 12, 10)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x52b862, roughness: 0.8 })),
    );
    islCanopy.position.set(RIVER_ISLAND_POS.x + 1.8, islY + 3.2, RIVER_ISLAND_POS.z - 1.5);
    townGroup.add(islTreeTrunk, islCanopy);

    group.add(townGroup);
  }

  // ---------------------------------------------------------------------------
  // 8. Riverbank Cattails, Reeds, Lily Pads, Boulders & Animated Leaping Frogs!
  // ---------------------------------------------------------------------------
  const reedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x459446, roughness: 0.8 }));
  const cattailTopMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b3e24, roughness: 0.9 }));
  const lilyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3ea859, roughness: 0.72 }));
  const lotusMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xffa8c8, roughness: 0.45 }));
  const frogMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x40b848, roughness: 0.45 }));
  const reedGeo = trackGeo(new THREE.CylinderGeometry(0.03, 0.045, 1.35, 5));
  const cattailGeo = trackGeo(new THREE.CapsuleGeometry(0.065, 0.22, 4, 6));
  const lilyGeo = trackGeo(new THREE.CylinderGeometry(0.54, 0.54, 0.04, 14, 1, false, 0.2, Math.PI * 1.85));
  const lotusGeo = trackGeo(new THREE.SphereGeometry(0.15, 8, 6));
  const boulderGeo = trackGeo(new THREE.DodecahedronGeometry(0.85, 0));

  interface RiverFrog {
    mesh: THREE.Group;
    homeX: number;
    homeY: number;
    homeZ: number;
    targetX: number;
    targetZ: number;
    jumpProgress: number; // -1 idle on bank, 0..1 leaping into water, 1..2 hidden underwater cooldown
  }
  const frogs: RiverFrog[] = [];

  const isNearDockOrBridge = (px: number, pz: number, dockPad = 11.0, bridgePad = 8.0) => {
    for (let j = 0; j < RIVER_DOCKS.length; j++) {
      if (Math.hypot(px - RIVER_DOCKS[j].x, pz - RIVER_DOCKS[j].z) < dockPad) return true;
    }
    for (let j = 0; j < RIVER_BRIDGES.length; j++) {
      if (Math.hypot(px - RIVER_BRIDGES[j].x, pz - RIVER_BRIDGES[j].z) < bridgePad) return true;
    }
    return false;
  };

  const bankDummy = new THREE.Object3D();
  const bankReedMats: THREE.Matrix4[] = [];
  const bankCattailMats: THREE.Matrix4[] = [];
  const bankLilyMats: THREE.Matrix4[] = [];
  const bankLotusMats: THREE.Matrix4[] = [];
  const bankBoulderMats: THREE.Matrix4[] = [];

  for (let i = 0; i < RIVER_SPLINE_SAMPLES.length; i += 5) {
    const s = RIVER_SPLINE_SAMPLES[i];
    if (s.inTunnel) continue;
    const side = i % 10 === 0 ? 1 : -1;
    const bx = s.x + s.nx * side * (s.halfWidth + 0.55);
    const bz = s.z + s.nz * side * (s.halfWidth + 0.55);

    // Cattails & reeds cluster (instanced, keeping docks and bridges 100% uncluttered)
    if (!isNearDockOrBridge(bx, bz)) {
      const baseY = RIVER_WATER_Y + 0.12;
      for (let k = 0; k < 4; k++) {
        const ox = ((k % 2) - 0.5) * 0.55;
        const oz = (Math.floor(k / 2) - 0.5) * 0.55;
        bankDummy.position.set(bx + ox, baseY + 0.6, bz + oz);
        bankDummy.rotation.set(0, 0, (k - 1.5) * 0.08);
        bankDummy.scale.setScalar(1);
        bankDummy.updateMatrix();
        bankReedMats.push(bankDummy.matrix.clone());
        if (k < 2) {
          bankDummy.position.set(bx + ox, baseY + 1.12, bz + oz);
          bankDummy.rotation.set(0, 0, 0);
          bankDummy.updateMatrix();
          bankCattailMats.push(bankDummy.matrix.clone());
        }
      }
    }

    // Lily pads in calmer water edges (instanced)
    if (!s.inRapids && i % 10 === 0) {
      const lx = s.x - s.nx * side * (s.halfWidth - 1.5);
      const lz = s.z - s.nz * side * (s.halfWidth - 1.5);
      if (!isNearDockOrBridge(lx, lz, 10.0, 6.5)) {
        bankDummy.position.set(lx, RIVER_WATER_Y + 0.03, lz);
        bankDummy.rotation.set(0, i * 0.9, 0);
        bankDummy.scale.setScalar(1);
        bankDummy.updateMatrix();
        bankLilyMats.push(bankDummy.matrix.clone());
        if (i % 20 === 0) {
          bankDummy.position.set(lx, RIVER_WATER_Y + 0.14, lz);
          bankDummy.rotation.set(0, 0, 0);
          bankDummy.updateMatrix();
          bankLotusMats.push(bankDummy.matrix.clone());
        }
      }
    }

    // Bank boulders (instanced safely up on dry riverbank)
    if (i % 15 === 0) {
      const rx = s.x - s.nx * side * (s.halfWidth + 2.4);
      const rz = s.z - s.nz * side * (s.halfWidth + 2.4);
      if (!isNearDockOrBridge(rx, rz)) {
        bankDummy.position.set(rx, RIVER_WATER_Y + 0.32, rz);
        bankDummy.rotation.set(0, i, 0);
        bankDummy.scale.set(1.0, 0.6, 0.9);
        bankDummy.updateMatrix();
        bankBoulderMats.push(bankDummy.matrix.clone());
      }
    }

    // 16 animated bank frogs that hop into the river as you cruise past!
    if (i % 15 === 5 && frogs.length < 16 && !isNearDockOrBridge(bx, bz)) {
      const fg = new THREE.Group();
      const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 8)), frogMat);
      body.scale.set(1.1, 0.72, 1.2);
      const eyeL = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 8, 6)), warmLanternMat);
      eyeL.position.set(-0.11, 0.16, 0.14);
      const eyeR = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.07, 8, 6)), warmLanternMat);
      eyeR.position.set(0.11, 0.16, 0.14);
      fg.add(body, eyeL, eyeR);
      const homeY = RIVER_WATER_Y + 0.34;
      fg.position.set(bx, homeY, bz);
      const targetX = s.x + s.nx * side * (s.halfWidth - 2.2);
      const targetZ = s.z + s.nz * side * (s.halfWidth - 2.2);
      fg.rotation.y = Math.atan2(targetX - bx, targetZ - bz);
      group.add(fg);
      frogs.push({
        mesh: fg,
        homeX: bx,
        homeY,
        homeZ: bz,
        targetX,
        targetZ,
        jumpProgress: -1,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 9. Sleek Bidirectional Floating Ski-Jump Water Ramps (Flush Painted Arrows!)
  // ---------------------------------------------------------------------------
  const rampArrowTex = trackTex(
    (() => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      // Warm weathered timber deck slats
      ctx.fillStyle = '#a87042';
      ctx.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 32) {
        ctx.fillStyle = y % 64 === 0 ? 'rgba(255,235,205,0.12)' : 'rgba(65,36,14,0.12)';
        ctx.fillRect(0, y, 256, 28);
        ctx.fillStyle = 'rgba(54,28,10,0.45)';
        ctx.fillRect(0, y + 28, 256, 4);
      }
      // Side painted aqua-white guide stripes
      ctx.fillStyle = '#fff5d6';
      ctx.fillRect(14, 0, 12, 256);
      ctx.fillRect(230, 0, 12, 256);
      // Crisp bright golden-orange double jump chevrons pointing UP (+Y -> crest)
      const drawChevron = (cy: number) => {
        ctx.beginPath();
        ctx.moveTo(64, cy + 44);
        ctx.lineTo(128, cy - 18);
        ctx.lineTo(192, cy + 44);
        ctx.lineTo(172, cy + 62);
        ctx.lineTo(128, cy + 18);
        ctx.lineTo(84, cy + 62);
        ctx.closePath();
        ctx.fillStyle = '#ff9d1c';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = '#fff9d6';
        ctx.stroke();
      };
      drawChevron(78);
      drawChevron(164);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    })(),
  );
  const rampArrowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rampArrowTex,
      roughness: 0.72,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const rampBuoyRedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe64949, roughness: 0.45 }));
  const rampBuoyWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfdf8ec, roughness: 0.5 }));
  const rampFloatGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 6.1, 10));
  rampFloatGeo.rotateX(Math.PI / 2);

  for (const rmp of RIVER_JUMP_RAMPS) {
    const rg = new THREE.Group();
    rg.position.set(rmp.x, RIVER_WATER_Y - 0.06, rmp.z);
    rg.rotation.y = rmp.yaw;

    const sideMat = rmp.isWaterfallDrop ? cliffRockMat : materials.woodTimber;

    // Twin timber pontoon floats along the sides so the ramp sits naturally on the water
    [-2.05, 2.05].forEach((fx) => {
      const pontoon = new THREE.Mesh(rampFloatGeo, sideMat);
      pontoon.position.set(fx, 0.08, 0);
      pontoon.castShadow = true;
      rg.add(pontoon);
    });

    // Smooth, gentle double-sided wooden ski-jump slopes (low entry lips dipping right into the water!)
    const slopeAngle = 0.28;
    const slopeLen = 3.15;
    const slopeA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 0.22, slopeLen)), sideMat);
    slopeA.position.set(0, 0.44, -1.5);
    slopeA.rotation.x = -slopeAngle;
    slopeA.castShadow = true;
    slopeA.receiveShadow = true;

    // Flush painted chevron deck surface on Slope A (pointing UP toward crest at z=0)
    const deckA = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.75, slopeLen - 0.08)), rampArrowMat);
    deckA.position.set(0, 0.56, -1.5);
    deckA.rotation.x = -Math.PI / 2 - slopeAngle;
    deckA.rotation.z = Math.PI; // point chevron toward z=0 crest

    const slopeB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 0.22, slopeLen)), sideMat);
    slopeB.position.set(0, 0.44, 1.5);
    slopeB.rotation.x = slopeAngle;
    slopeB.castShadow = true;
    slopeB.receiveShadow = true;

    // Flush painted chevron deck surface on Slope B (pointing UP toward crest at z=0)
    const deckB = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.75, slopeLen - 0.08)), rampArrowMat);
    deckB.position.set(0, 0.56, 1.5);
    deckB.rotation.x = -Math.PI / 2 + slopeAngle;

    // Smooth rounded wooden crest cap seamlessly joining both slopes
    const crestCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 3.96, 10)), materials.woodTimber);
    crestCap.rotation.z = Math.PI / 2;
    crestCap.position.set(0, 0.87, 0);

    // 4 cute striped harbor corner buoys so the jump ramp reads clearly from afar
    [
      [-2.1, -2.95],
      [2.1, -2.95],
      [-2.1, 2.95],
      [2.1, 2.95],
    ].forEach(([bx, bz]) => {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.14, 0.72, 10)), rampBuoyWhiteMat);
      post.position.set(bx, 0.38, bz);
      const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), rampBuoyRedMat);
      cap.position.set(bx, 0.76, bz);
      rg.add(post, cap);
    });

    rg.add(slopeA, deckA, slopeB, deckB, crestCap);
    group.add(rg);
  }

  // ---------------------------------------------------------------------------
  // 10. Floating Bubble Carrots & Berries Drifting Downstream!
  // ---------------------------------------------------------------------------
  interface FloatingItem {
    mesh: THREE.Group;
    kind: 'carrot' | 'berry';
    u: number;
    laneOffset: number; // -0.5..0.5 of halfWidth
    respawnTimer: number;
  }
  const bubbleMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xcff8ff,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.45,
      clearcoat: 1.0,
    }),
  );
  const bubbleGeo = trackGeo(new THREE.SphereGeometry(0.68, 14, 12));
  const miniCarrotMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xff8224, emissive: 0x7a2c00, emissiveIntensity: 0.35, roughness: 0.35 }));
  const miniBerryMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe63272, emissive: 0x6b0b2d, emissiveIntensity: 0.35, roughness: 0.3 }));
  const miniCarrotGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.64, 8));
  miniCarrotGeo.rotateX(Math.PI);
  const miniBerryGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));

  const floatingItems: FloatingItem[] = [];
  for (let i = 0; i < 24; i++) {
    const kind: 'carrot' | 'berry' = i % 3 === 0 ? 'berry' : 'carrot';
    const fg = new THREE.Group();
    const bubble = new THREE.Mesh(bubbleGeo, bubbleMat);
    const core = new THREE.Mesh(kind === 'carrot' ? miniCarrotGeo : miniBerryGeo, kind === 'carrot' ? miniCarrotMat : miniBerryMat);
    fg.add(bubble, core);
    const u = i / 24;
    const laneOffset = ((i % 5) - 2) * 0.22;
    const pt = sampleRiverPoint(u);
    fg.position.set(
      pt.x + pt.nx * laneOffset * pt.halfWidth,
      RIVER_WATER_Y + 0.55,
      pt.z + pt.nz * laneOffset * pt.halfWidth,
    );
    group.add(fg);
    floatingItems.push({ mesh: fg, kind, u, laneOffset, respawnTimer: 0 });
  }

  // ---------------------------------------------------------------------------
  // 11. Golden River Ring Trails (3 Trails)
  // ---------------------------------------------------------------------------
  interface RingTrailRuntime {
    trailId: string;
    completed: boolean;
    collectedFlags: boolean[];
    meshes: THREE.Mesh[];
  }
  const goldenRingGeo = trackGeo(new THREE.TorusGeometry(2.35, 0.22, 10, 26));
  const goldenRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd53d,
      emissive: 0xd48806,
      emissiveIntensity: 0.65,
      roughness: 0.18,
      metalness: 0.85,
    }),
  );

  const ringTrails: RingTrailRuntime[] = RIVER_RING_TRAILS.map((trail) => {
    const meshes = trail.rings.map((r) => {
      const m = new THREE.Mesh(goldenRingGeo, goldenRingMat);
      m.position.set(r.x, RIVER_WATER_Y + r.yOffset, r.z);
      m.rotation.y = r.yaw;
      group.add(m);
      return m;
    });
    return {
      trailId: trail.id,
      completed: false,
      collectedFlags: trail.rings.map(() => false),
      meshes,
    };
  });

  // ---------------------------------------------------------------------------
  // 12. Sunken Treasure Chests (Glinting in Shallows)
  // ---------------------------------------------------------------------------
  interface ChestRuntime {
    id: string;
    group: THREE.Group;
    lid: THREE.Mesh;
    glint: THREE.Mesh;
    opened: boolean;
  }
  const chestWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.72 }));
  const chestGoldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffcf40,
      emissive: 0xb87a00,
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
    }),
  );
  const glintMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff394,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );

  const chests: ChestRuntime[] = SUNKEN_CHESTS.map((c) => {
    const cg = new THREE.Group();
    cg.position.set(c.x, RIVER_WATER_Y - 0.58, c.z);
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.15, 0.62, 0.78)), chestWoodMat);
    const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.2, 0.16, 0.82)), chestGoldMat);
    band.position.y = 0.08;
    const lid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.26, 0.8)), chestWoodMat);
    lid.position.set(0, 0.42, 0);
    const glint = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.85, 2.2, 12, 1, true)), glintMat);
    glint.position.y = 1.45;
    cg.add(box, band, lid, glint);
    group.add(cg);
    return { id: c.id, group: cg, lid, glint, opened: false };
  });

  // ---------------------------------------------------------------------------
  // 13. River Race Checkpoints & Translucent Ghost Boat
  // ---------------------------------------------------------------------------
  const raceGroup = new THREE.Group();
  const raceGateMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.8,
    }),
  );
  const raceNextGateMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.92,
    }),
  );
  const raceGateGeo = trackGeo(new THREE.TorusGeometry(3.8, 0.24, 10, 26, Math.PI));
  const raceGateMeshes: THREE.Mesh[] = RIVER_RACE_CHECKPOINTS.map((cp) => {
    const arch = new THREE.Mesh(raceGateGeo, raceGateMat);
    arch.position.set(cp.x, RIVER_WATER_Y + 0.2, cp.z);
    arch.rotation.y = cp.yaw;
    raceGroup.add(arch);
    return arch;
  });
  raceGroup.visible = false;
  group.add(raceGroup);

  // Translucent cyan ghost boat for River Race best-run replay
  const ghostBoat = new THREE.Group();
  const ghostMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const ghostHull = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.75, 2.0, 6, 12)), ghostMat);
  ghostHull.rotation.x = Math.PI / 2;
  ghostHull.scale.set(1.0, 1.0, 0.55);
  const ghostBunny = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.42, 10, 8)), ghostMat);
  ghostBunny.position.y = 0.65;
  ghostBoat.add(ghostHull, ghostBunny);
  ghostBoat.visible = false;
  group.add(ghostBoat);

  // Permanent River Race Start Arch at Highland Waterfall
  {
    const startCp = RIVER_RACE_CHECKPOINTS[0];
    const startBanner = new THREE.Group();
    startBanner.position.set(startCp.x, RIVER_WATER_Y + 0.1, startCp.z);
    startBanner.rotation.y = startCp.yaw;
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 5.2, 8));
    const poleL = new THREE.Mesh(poleGeo, materials.woodTimber);
    poleL.position.set(-4.8, 2.4, 0);
    const poleR = new THREE.Mesh(poleGeo, materials.woodTimber);
    poleR.position.set(4.8, 2.4, 0);
    const bannerTex = trackTex(
      makePaintedSignTexture('BRAMBLE RIVER RACE', 'Waterfall to Village Dock', '#d97706', 9.6 / 1.5),
    );
    const banner = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(9.6, 1.5, 0.22)),
      trackMat(new THREE.MeshBasicMaterial({ map: bannerTex })),
    );
    banner.position.set(0, 4.4, 0);
    startBanner.add(poleL, poleR, banner);
    group.add(startBanner);
  }

  const syncState = (completedTrails: string[], openedChests: string[]) => {
    const trailSet = new Set(completedTrails);
    for (const tr of ringTrails) {
      tr.completed = trailSet.has(tr.trailId);
      tr.meshes.forEach((m, i) => {
        if (tr.completed) {
          tr.collectedFlags[i] = true;
          m.visible = false;
        }
      });
    }
    const chestSet = new Set(openedChests);
    for (const ch of chests) {
      ch.opened = chestSet.has(ch.id);
      ch.lid.rotation.x = ch.opened ? -1.15 : 0;
      ch.glint.visible = !ch.opened;
    }
  };

  const openChestVisual = (chestId: string) => {
    const ch = chests.find((c) => c.id === chestId);
    if (!ch) return;
    ch.opened = true;
    ch.lid.rotation.x = -1.15;
    ch.glint.visible = false;
  };

  const setRaceVisuals = (
    active: boolean,
    nextCheckpointIdx: number,
    ghostSample?: RiverRaceGhostSample | null,
  ) => {
    raceGroup.visible = active;
    if (active) {
      raceGateMeshes.forEach((m, i) => {
        m.visible = i >= nextCheckpointIdx;
        m.material = i === nextCheckpointIdx ? raceNextGateMat : raceGateMat;
      });
    }
    if (active && ghostSample) {
      ghostBoat.visible = true;
      ghostBoat.position.set(ghostSample.x, RIVER_WATER_Y + 0.35, ghostSample.z);
      ghostBoat.rotation.y = ghostSample.yaw;
    } else {
      ghostBoat.visible = false;
    }
  };

  const setPieFerryBeacon = (active: boolean) => {
    if (pieBeaconRing) pieBeaconRing.visible = active;
  };

  const update: RiverWorldSystem['update'] = (
    time,
    dt,
    playerPos,
    isBoating,
    onCollectFloating,
    onCollectRing,
    onFrogSplash,
  ) => {
    // Animate 3D river/lake water waves + scroll flowing wave & rapids textures downstream
    waterUniformTime.value = time;
    riverFlowTex.offset.y = -(time * 0.24) % 1;
    lakeWaveTex.offset.x = (time * 0.032) % 1;
    lakeWaveTex.offset.y = (time * 0.024) % 1;
    rapidsFoamTex.offset.y = -(time * 1.15) % 1;

    // Spin Cloverfield Riverside Waterwheel
    if (riverWaterwheel) {
      riverWaterwheel.rotation.x = -time * 1.05;
    }

    // Gently bob Toad the Shopkeeper
    if (toadShopkeeper) {
      toadShopkeeper.position.y = 1.52 + Math.sin(time * 2.6) * 0.04;
      toadShopkeeper.rotation.y = Math.sin(time * 1.1) * 0.16;
    }

    if (pieBeaconRing && pieBeaconRing.visible) {
      pieBeaconRing.rotation.y = time * 1.4;
    }

    // Animate Pinecrest Lakeside Campfire flames & rising embers only when near player!
    const nearPinecrest =
      campfireFlames.length > 0 &&
      (playerPos.x - campfireFlames[0].position.x) ** 2 +
        (playerPos.z - campfireFlames[0].position.z) ** 2 <
        92 * 92;
    if (nearPinecrest) {
      for (let fi = 0; fi < campfireFlames.length; fi++) {
        const fl = campfireFlames[fi];
        const fPulse = 0.86 + Math.sin(time * (11.5 + fi * 3.1) + fi * 1.9) * 0.22;
        const fSway = Math.sin(time * (7.2 + fi * 2.4) + fi) * 0.14;
        fl.scale.set(0.92 + Math.cos(time * 9 + fi) * 0.1, fPulse, 0.92 + Math.sin(time * 8 + fi) * 0.1);
        fl.rotation.z = fSway;
        fl.rotation.x = Math.cos(time * 6.5 + fi) * 0.1;
      }
      for (let ei = 0; ei < campfireEmbers.length; ei++) {
        const em = campfireEmbers[ei];
        const t = (time * 0.55 + em.phase) % 1;
        em.mesh.position.set(
          em.baseX + Math.sin(time * 3.2 + ei * 1.7) * 0.36 * t,
          em.baseY + t * 2.6,
          em.baseZ + Math.cos(time * 2.8 + ei * 1.3) * 0.36 * t,
        );
        const sc = Math.sin(t * Math.PI) * 1.1;
        em.mesh.scale.setScalar(Math.max(0.01, sc));
      }
    }
    // Rising Pinecrest cabin chimney smoke & swaying porch lanterns (only when nearby!)
    if (cabinSmokePuffs.length > 0) {
      const s0 = cabinSmokePuffs[0];
      const nearCabins =
        (playerPos.x - s0.baseX) ** 2 + (playerPos.z - s0.baseZ) ** 2 < 105 * 105;
      if (nearCabins) {
        for (let si = 0; si < cabinSmokePuffs.length; si++) {
          const sp = cabinSmokePuffs[si];
          const t = (time * 0.22 + sp.phase) % 1;
          sp.mesh.position.set(
            sp.baseX + Math.sin(time * 1.2 + si) * 0.45 * t,
            sp.baseY + t * 4.2,
            sp.baseZ + Math.cos(time * 0.9 + si) * 0.35 * t,
          );
          sp.mesh.scale.setScalar(0.55 + t * 1.45);
        }
        for (let li = 0; li < cabinPorchLanterns.length; li++) {
          cabinPorchLanterns[li].position.x = 0.3 + Math.sin(time * 2.2 + li) * 0.05;
        }
      }
    }

    // Update leaping riverbank frogs (proximity-culled for phone performance!)
    for (let i = 0; i < frogs.length; i++) {
      const f = frogs[i];
      const dx = playerPos.x - f.homeX;
      const dz = playerPos.z - f.homeZ;
      const dSq = dx * dx + dz * dz;
      if (f.jumpProgress < 0) {
        if (dSq < 130) {
          f.jumpProgress = 0;
        }
      } else {
        f.jumpProgress += dt * 1.35;
        if (f.jumpProgress <= 1) {
          const p = f.jumpProgress;
          f.mesh.position.set(
            f.homeX + (f.targetX - f.homeX) * p,
            f.homeY + Math.sin(p * Math.PI) * 1.45 - p * 0.4,
            f.homeZ + (f.targetZ - f.homeZ) * p,
          );
          if (p > 0.92 && p - dt * 1.35 <= 0.92 && onFrogSplash) {
            onFrogSplash(f.targetX, RIVER_WATER_Y + 0.1, f.targetZ);
          }
        } else if (f.jumpProgress < 7.5) {
          f.mesh.visible = false;
        } else if (dSq > 320) {
          // Reappear peacefully on bank once player has moved away
          f.jumpProgress = -1;
          f.mesh.position.set(f.homeX, f.homeY, f.homeZ);
          f.mesh.visible = true;
        }
      }
    }

    // Drift & collect floating bubble carrots/berries (phone-friendly: only animate near player!)
    for (let i = 0; i < floatingItems.length; i++) {
      const item = floatingItems[i];
      if (item.respawnTimer > 0) {
        item.respawnTimer -= dt;
        if (item.respawnTimer <= 0) {
          item.mesh.visible = true;
        }
        continue;
      }
      // Advance along spline downstream (~0.0045/sec around 780m loop = ~3.5 m/s)
      item.u = (item.u + dt * 0.0042) % 1;
      const pt = sampleRiverPoint(item.u);
      const wx = pt.x + pt.nx * item.laneOffset * pt.halfWidth;
      const wz = pt.z + pt.nz * item.laneOffset * pt.halfWidth;

      const distSq = (playerPos.x - wx) ** 2 + (playerPos.z - wz) ** 2;
      item.mesh.visible = distSq < 92 * 92;
      if (!item.mesh.visible) continue;

      const wy = RIVER_WATER_Y + 0.56 + Math.sin(time * 3.1 + i) * 0.14;
      item.mesh.position.set(wx, wy, wz);
      item.mesh.rotation.y = time * 1.8 + i;

      const pickupR = isBoating ? 2.85 : 1.75;
      if (distSq < pickupR * pickupR && Math.abs(playerPos.y - wy) < 2.8) {
        item.respawnTimer = 42;
        item.mesh.visible = false;
        onCollectFloating({ kind: item.kind, x: wx, y: wy, z: wz });
      }
    }

    // Golden River Ring Trails (animate & detect pass-through!)
    for (let t = 0; t < ringTrails.length; t++) {
      const tr = ringTrails[t];
      if (tr.completed) continue;
      for (let r = 0; r < tr.meshes.length; r++) {
        if (tr.collectedFlags[r]) continue;
        const m = tr.meshes[r];
        const dx = playerPos.x - m.position.x;
        const dz = playerPos.z - m.position.z;
        const dSq = dx * dx + dz * dz;
        m.visible = dSq < 110 * 110;
        if (!m.visible) continue;
        m.rotation.z = time * 1.4 + r * 0.6;
        if (dSq < 3.4 * 3.4 && Math.abs(playerPos.y - m.position.y) < 3.6) {
          tr.collectedFlags[r] = true;
          m.visible = false;
          const allDone = tr.collectedFlags.every(Boolean);
          if (allDone) tr.completed = true;
          onCollectRing(tr.trailId, r, allDone);
        }
      }
    }

    // Pulse Sunken Chest glints near player
    for (let i = 0; i < chests.length; i++) {
      const ch = chests[i];
      if (ch.opened) continue;
      const dSq = (playerPos.x - ch.group.position.x) ** 2 + (playerPos.z - ch.group.position.z) ** 2;
      ch.glint.visible = dSq < 90 * 90;
      if (ch.glint.visible) {
        ch.glint.rotation.y = time * 1.8 + i;
        const pulse = 0.85 + Math.sin(time * 4 + i) * 0.22;
        ch.glint.scale.set(pulse, 1, pulse);
      }
    }
  };

  const pushBankInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matsList: THREE.Matrix4[],
  ) => {
    if (matsList.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, matsList.length);
    for (let idx = 0; idx < matsList.length; idx++) inst.setMatrixAt(idx, matsList[idx]);
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  };
  pushBankInst(reedGeo, reedMat, bankReedMats);
  pushBankInst(cattailGeo, cattailTopMat, bankCattailMats);
  pushBankInst(lilyGeo, lilyMat, bankLilyMats);
  pushBankInst(lotusGeo, lotusMat, bankLotusMats);
  pushBankInst(boulderGeo, cliffRockMat, bankBoulderMats);

  // Freeze all static bridges, docks, piers, waterfalls, Pinecrest town, tackle shop & instanced shoreline props!
  freezeStaticTree(group, [
    riverWaterwheel,
    toadShopkeeper,
    pieBeaconRing,
    raceGroup,
    ghostBoat,
    ...campfireFlames,
    ...campfireEmbers.map((e) => e.mesh),
    ...cabinSmokePuffs.map((s) => s.mesh),
    ...cabinPorchLanterns,
    ...frogs.map((f) => f.mesh),
    ...floatingItems.map((fi) => fi.mesh),
    ...ringTrails.flatMap((tr) => tr.meshes),
    ...chests.map((c) => c.group),
  ]);

  return {
    group,
    syncState,
    setRaceVisuals,
    setPieFerryBeacon,
    openChestVisual,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
