import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BunnyRig, createBunnyRig, createCurvedBunnyEarGeometries } from '../bunnyModel';
import { BunnyAppearance } from '../types';
import { HOP_RUN_JUDGES } from './judges';
import { HOP_RUN_THEMES, HopRunThemeBlend, lerpHexToColor } from './themes';
import {
  HOP_RUN_ROAD_WIDTH,
  HopRunCollectibleKind,
  HopRunObstacleKind,
} from './types';

export interface JudgeStandActor {
  id: 'willow' | 'barnaby' | 'poppy';
  rig: BunnyRig;
  paddlePivot: THREE.Group;
  paddleCanvas: HTMLCanvasElement;
  paddleCtx: CanvasRenderingContext2D;
  paddleTex: THREE.CanvasTexture;
  currentLift: number;
  targetLift: number;
}

export type HopRunParticleKind = 'dust' | 'mud' | 'sparkle';

export interface HopRunSceneAssets {
  scene: THREE.Scene;
  playerRig: BunnyRig;
  roadMat: THREE.MeshStandardMaterial;
  roadTex: THREE.CanvasTexture;
  grassTex: THREE.CanvasTexture;
  contactShadowMat: THREE.MeshBasicMaterial;
  finishArchGroup: THREE.Group;
  judgesStandGroup: THREE.Group;
  judgeActors: JudgeStandActor[];
  spectatorCount: number;
  buntingFlagCount: number;
  createObstacleMesh: (kind: HopRunObstacleKind) => THREE.Group;
  createCollectibleMesh: (kind: HopRunCollectibleKind) => THREE.Group;
  updateJudgePaddleScore: (judgeIdx: number, score: number) => void;
  updateScenery: (stepD: number, globalTime: number, excite: number, speedGlow: number, speedMps: number, dt: number) => void;
  updateTheme: (blend: HopRunThemeBlend, globalTime: number) => number;
  spawnParticles: (
    kind: HopRunParticleKind,
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    speed: number,
    options?: { spreadY?: number; baseScale?: number; flatRing?: boolean },
  ) => void;
  updateParticles: (dt: number, globalTime: number) => void;
  clearParticles: () => void;
  dispose: () => void;
}

/** Normalizes geometries before merging so mergeGeometries never fails on mismatched attributes. */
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

/** Clean sunlit packed-earth 3-lane dirt track with bright fresh grass shoulders (tileable along V) */
function createRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  // Bright, clean warm sunlit dirt track matching Bunny Brigade's cheerful outdoor warmth
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0.0, '#4bb346');
  grad.addColorStop(0.055, '#64c956');
  grad.addColorStop(0.078, '#cc9a60');
  grad.addColorStop(0.24, '#ddb076');
  grad.addColorStop(0.5, '#e6bd85');
  grad.addColorStop(0.76, '#ddb076');
  grad.addColorStop(0.922, '#cc9a60');
  grad.addColorStop(0.945, '#64c956');
  grad.addColorStop(1.0, '#4bb346');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle sunlit compacted track runners in the 3 lanes (clean, never muddy)
  ctx.fillStyle = 'rgba(176, 122, 62, 0.10)';
  ctx.fillRect(88, 0, 52, 512);
  ctx.fillRect(230, 0, 52, 512);
  ctx.fillRect(372, 0, 52, 512);

  // Fine sunlit sand pebbles & soft light speckles for crisp speed sensation
  for (let i = 0; i < 420; i++) {
    const px = 46 + ((i * 97 + (i % 7) * 19) % 420);
    const py = (i * 151) % 512;
    const r = 1.2 + (i % 4) * 0.55;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(165, 112, 56, 0.16)' : 'rgba(255, 240, 206, 0.24)';
    ctx.beginPath();
    ctx.ellipse(px, py, r, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheerful clover tufts along the outer grass verge
  for (let i = 0; i < 38; i++) {
    const side = i % 2 === 0 ? 18 : 494;
    const py = (i / 38) * 512;
    ctx.fillStyle = i % 3 === 0 ? '#45a640' : '#7ad665';
    ctx.beginPath();
    ctx.arc(side + ((i % 5) - 2) * 3.5, py, 6 + (i % 3) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp warm-cream chalk edge rails
  ctx.fillStyle = '#fff8e2';
  ctx.fillRect(42, 0, 8, 512);
  ctx.fillRect(462, 0, 8, 512);

  // Rounded dashed lane dividers between the 3 lanes
  ctx.fillStyle = 'rgba(255, 250, 232, 0.94)';
  const d1 = 186;
  const d2 = 326;
  for (let y = 16; y < 512; y += 96) {
    ctx.beginPath();
    ctx.roundRect(d1 - 5, y, 10, 56, 5);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(d2 - 5, y, 10, 56, 5);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  tex.anisotropy = anisotropy;
  return tex;
}

/** Bright, sunlit Bunny Brigade clover & wildflower meadow texture */
function createMeadowTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#68c856';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 220; i++) {
    const x = (i * 73) % 256;
    const y = (i * 131) % 256;
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(84, 178, 68, 0.42)'
        : i % 3 === 1
          ? 'rgba(156, 232, 114, 0.36)'
          : 'rgba(118, 212, 92, 0.34)';
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + (i % 6), 5 + (i % 4), (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny cheerful sunlit meadow wildflowers
  const flowerColors = ['#ffe55c', '#ff9ec2', '#fff9de', '#8fd8ff'];
  for (let i = 0; i < 24; i++) {
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath();
    ctx.arc((i * 53 + 17) % 256, (i * 89 + 31) % 256, 1.9 + (i % 2) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 18);
  tex.anisotropy = anisotropy;
  return tex;
}

/** Procedural checkered finish line banner texture */
function createFinishBannerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const cell = 32;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#fff9ee' : '#2a221c';
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  ctx.fillStyle = '#e05344';
  ctx.fillRect(108, 22, 296, 84);
  ctx.strokeStyle = '#ffd666';
  ctx.lineWidth = 6;
  ctx.strokeRect(114, 28, 284, 72);
  ctx.fillStyle = '#fffdf7';
  ctx.font = '800 44px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FINISH!', 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawPaddleScore(
  ctx: CanvasRenderingContext2D,
  score: number,
  accentHex: string,
): void {
  const w = ctx.canvas.width;
  const h = ctx.canvas.height;
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = '#fffaf0';
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(14, 14, w - 28, h - 28, 32);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#261c14';
  ctx.font = '900 112px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(score.toFixed(1), w / 2, h / 2 + 4);
}

/**
 * Storybook animated-film sky dome shader:
 * Smoothly interpolates across Sunny Fairground, Blossom Orchard, and Starlight Finale
 * with a warm glowing sun/moon disc and twinkling stars! (1 draw call)
 */
function createHopRunSkyMaterial(): THREE.ShaderMaterial {
  const fg = HOP_RUN_THEMES.fairground;
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uSkyZenith: { value: new THREE.Color(fg.skyZenithHex) },
      uSkyMid: { value: new THREE.Color(fg.skyMidHex) },
      uSkyHorizon: { value: new THREE.Color(fg.skyHorizonHex) },
      uSunColor: { value: new THREE.Color(fg.sunDiscHex) },
      uSunDir: { value: new THREE.Vector3(...fg.sunDir).normalize() },
      uStarOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSkyZenith;
      uniform vec3 uSkyMid;
      uniform vec3 uSkyHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uStarOpacity;
      uniform float uTime;
      varying vec3 vDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.26, h));
        col = mix(col, uSkyZenith, smoothstep(0.20, 0.78, h));

        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sunDot, 12.0) * 0.38;
        col += vec3(1.0, 0.99, 0.92) * smoothstep(0.9935, 0.9978, sunDot) * 0.88;

        // Crisp twinkling stars fading in during Starlight Finale
        if (uStarOpacity > 0.01 && h > 0.06) {
          vec2 starUv = vec2(atan(dir.x, dir.z) * 18.0, asin(clamp(dir.y, -1.0, 1.0)) * 28.0);
          vec2 cell = floor(starUv);
          vec2 f = fract(starUv) - 0.5;
          float rnd = hash21(cell);
          if (rnd > 0.84) {
            vec2 off = vec2(hash21(cell + 11.7) - 0.5, hash21(cell + 29.3) - 0.5) * 0.55;
            float d = length(f - off);
            float twinkle = 0.62 + 0.38 * sin(uTime * (2.2 + rnd * 3.5) + rnd * 40.0);
            float star = smoothstep(0.14, 0.01, d) * twinkle * smoothstep(0.06, 0.24, h);
            col += vec3(1.0, 0.97, 0.84) * star * uStarOpacity * 1.15;
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

// Reusable scratch transforms (zero per-frame heap allocations!)
const _dummy = new THREE.Object3D();
const _matA = new THREE.Matrix4();
const _matB = new THREE.Matrix4();
const _colorTmp = new THREE.Color();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _hideMat = new THREE.Matrix4().makeScale(0, 0, 0);

interface SpectatorInstanceData {
  tileIndex: number;
  localX: number;
  baseY: number;
  localZ: number;
  rotY: number;
  phase: number;
  speed: number;
  flagIndex: number; // -1 if no flag
}

interface TileSlotData {
  tileIndex: number;
  localX: number;
  localY: number;
  localZ: number;
  rotY: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  phase: number;
}

interface CloudInstanceData {
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  driftSpeed: number;
}

interface BalloonInstanceData {
  baseX: number;
  baseY: number;
  baseZ: number;
  scale: number;
  phase: number;
  bobAmp: number;
  driftAmp: number;
}

interface PooledParticle {
  active: boolean;
  kind: HopRunParticleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
  spin: number;
  color: THREE.Color;
}

export function buildHopRunScene(
  appearance: BunnyAppearance,
  options?: { isPhone?: boolean; isSoftwareGl?: boolean; maxAnisotropy?: number },
): HopRunSceneAssets {
  const isPhone = options?.isPhone ?? false;
  const isSoftwareGl = options?.isSoftwareGl ?? false;
  const aniso = Math.min(8, Math.max(1, options?.maxAnisotropy ?? 4));

  const scene = new THREE.Scene();
  const fg = HOP_RUN_THEMES.fairground;
  scene.background = new THREE.Color(fg.bgHex);
  // Crisp distant linear horizon fog: keeps the entire 0-92m active course 100% vibrant & fog-free!
  const fog = new THREE.Fog(fg.fogHex, 92, 245);
  scene.fog = fog;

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

  // --- Bright, Warm Sunny Lighting Rig (matching Bunny Brigade!) ---
  const hemi = new THREE.HemisphereLight(fg.hemiSkyHex, fg.hemiGroundHex, fg.hemiIntensity);
  hemi.position.set(0, 52, 0);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(fg.sunLightHex, fg.sunIntensity);
  sun.position.set(20, 32, 16);
  sun.castShadow = !isSoftwareGl;
  const shadowSize = isPhone ? 512 : 1024;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.near = 3;
  sun.shadow.camera.far = 92;
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 38;
  sun.shadow.camera.bottom = -16;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 3.5;
  scene.add(sun);

  const rim = new THREE.DirectionalLight(fg.rimLightHex, fg.rimIntensity);
  rim.position.set(-16, 15, -24);
  scene.add(rim);

  // --- 1. Storybook Gradient Sky Dome (1 draw call) ---
  const skyMat = trackMat(createHopRunSkyMaterial());
  const sky = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(225, 28, 18)), skyMat);
  scene.add(sky);

  // --- 2. Rounded Volumetric Cumulus Clouds (1 InstancedMesh!) ---
  const cloudGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(2.7, 12, 10).scale(1.18, 0.84, 0.96),
      new THREE.SphereGeometry(3.4, 12, 10).scale(1.12, 0.92, 0.96).translate(2.6, 0.72, 0.2),
      new THREE.SphereGeometry(2.6, 12, 10).scale(1.16, 0.84, 0.96).translate(5.4, -0.05, -0.1),
      new THREE.SphereGeometry(2.4, 12, 10).scale(1.12, 0.82, 0.95).translate(-2.4, -0.15, 0.1),
      new THREE.SphereGeometry(2.1, 10, 8).scale(1.15, 0.8, 0.95).translate(0.9, 1.35, -0.35),
    ]),
  );
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: fg.cloudTintHex,
      emissive: fg.cloudEmissiveHex,
      emissiveIntensity: fg.cloudEmissiveIntensity,
      roughness: 0.94,
      metalness: 0.0,
      fog: false,
    }),
  );
  const cloudData: CloudInstanceData[] = [
    // Forward sky panorama right inside camera sightline!
    { x: -46, y: 26, z: -125, sx: 1.45, sy: 1.2, sz: 1.15, rotY: 0.2, driftSpeed: 0.55 },
    { x: -16, y: 31, z: -148, sx: 1.75, sy: 1.3, sz: 1.25, rotY: -0.15, driftSpeed: 0.42 },
    { x: 22, y: 28, z: -135, sx: 1.6, sy: 1.25, sz: 1.2, rotY: 0.12, driftSpeed: 0.5 },
    { x: 54, y: 25, z: -120, sx: 1.4, sy: 1.15, sz: 1.1, rotY: -0.25, driftSpeed: 0.6 },
    { x: -68, y: 21, z: -90, sx: 1.3, sy: 1.05, sz: 1.1, rotY: 0.3, driftSpeed: 0.48 },
    { x: 66, y: 22, z: -88, sx: 1.35, sy: 1.1, sz: 1.1, rotY: -0.32, driftSpeed: 0.45 },
    { x: -34, y: 20, z: -92, sx: 1.15, sy: 0.95, sz: 1.0, rotY: 0.05, driftSpeed: 0.58 },
    { x: 36, y: 21, z: -98, sx: 1.2, sy: 0.98, sz: 1.0, rotY: -0.1, driftSpeed: 0.52 },
    { x: 0, y: 23, z: -165, sx: 1.9, sy: 1.35, sz: 1.3, rotY: 0.08, driftSpeed: 0.36 },
    { x: -82, y: 27, z: -145, sx: 1.65, sy: 1.25, sz: 1.2, rotY: 0.4, driftSpeed: 0.4 },
    { x: 84, y: 29, z: -148, sx: 1.65, sy: 1.25, sz: 1.2, rotY: -0.38, driftSpeed: 0.44 },
    { x: -56, y: 34, z: -64, sx: 1.2, sy: 1.0, sz: 1.0, rotY: 0.22, driftSpeed: 0.62 },
    { x: 58, y: 33, z: -62, sx: 1.2, sy: 1.0, sz: 1.0, rotY: -0.2, driftSpeed: 0.54 },
    { x: -24, y: 38, z: -74, sx: 1.35, sy: 1.05, sz: 1.05, rotY: 0.14, driftSpeed: 0.47 },
    { x: 26, y: 39, z: -72, sx: 1.3, sy: 1.05, sz: 1.05, rotY: -0.18, driftSpeed: 0.51 },
    { x: -94, y: 24, z: -50, sx: 1.4, sy: 1.1, sz: 1.1, rotY: 0.5, driftSpeed: 0.46 },
    { x: 96, y: 25, z: -48, sx: 1.4, sy: 1.1, sz: 1.1, rotY: -0.45, driftSpeed: 0.49 },
    { x: 4, y: 42, z: -110, sx: 1.5, sy: 1.15, sz: 1.15, rotY: 0.0, driftSpeed: 0.43 },
  ];
  const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudData.length);
  cloudMesh.frustumCulled = false;
  scene.add(cloudMesh);

  // --- 3. Rounded Storybook Hot Air Balloons (3 InstancedMeshes!) ---
  const balloonProfile = [
    new THREE.Vector2(0.01, -0.32),
    new THREE.Vector2(0.45, -0.26),
    new THREE.Vector2(0.76, 0.18),
    new THREE.Vector2(1.22, 0.85),
    new THREE.Vector2(1.56, 1.65),
    new THREE.Vector2(1.62, 2.38),
    new THREE.Vector2(1.42, 3.05),
    new THREE.Vector2(0.95, 3.55),
    new THREE.Vector2(0.38, 3.82),
    new THREE.Vector2(0.01, 3.88),
  ];
  const balloonEnvelopeGeo = trackGeo(new THREE.LatheGeometry(balloonProfile, 20));
  const balloonBandGeo = trackGeo(
    mergeNormalized([
      new THREE.TorusGeometry(1.59, 0.14, 10, 22).rotateX(Math.PI / 2).translate(0, 2.15, 0),
      new THREE.TorusGeometry(1.44, 0.11, 10, 22).rotateX(Math.PI / 2).translate(0, 1.32, 0),
    ]),
  );
  const balloonBasketGeo = trackGeo(
    mergeNormalized([
      // Rounded wicker basket
      new THREE.CylinderGeometry(0.42, 0.34, 0.56, 12).translate(0, -1.25, 0),
      new THREE.TorusGeometry(0.42, 0.055, 8, 16).rotateX(Math.PI / 2).translate(0, -0.98, 0),
      // 4 slim rigging cables connecting basket to envelope skirt
      new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6).translate(0.28, -0.62, 0.28),
      new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6).translate(-0.28, -0.62, 0.28),
      new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6).translate(0.28, -0.62, -0.28),
      new THREE.CylinderGeometry(0.025, 0.025, 0.85, 6).translate(-0.28, -0.62, -0.28),
    ]),
  );

  const balloonEnvelopeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffc66e,
      emissiveIntensity: fg.balloonGlow,
      roughness: 0.58,
      metalness: 0.0,
      fog: false,
    }),
  );
  const balloonBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe49e,
      emissiveIntensity: fg.balloonGlow * 1.15,
      roughness: 0.52,
      metalness: 0.05,
      fog: false,
    }),
  );
  const balloonBasketMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa46d3d,
      emissive: 0x3b2210,
      emissiveIntensity: 0.16,
      roughness: 0.84,
      fog: false,
    }),
  );

  const balloonData: BalloonInstanceData[] = [
    { baseX: -28, baseY: 18, baseZ: -118, scale: 1.55, phase: 0.4, bobAmp: 1.35, driftAmp: 2.2 },
    { baseX: 30, baseY: 20, baseZ: -128, scale: 1.65, phase: 2.1, bobAmp: 1.5, driftAmp: 2.4 },
    { baseX: -12, baseY: 25, baseZ: -158, scale: 1.85, phase: 4.0, bobAmp: 1.25, driftAmp: 2.6 },
    { baseX: 16, baseY: 23, baseZ: -168, scale: 1.75, phase: 1.1, bobAmp: 1.4, driftAmp: 2.0 },
    { baseX: -54, baseY: 16, baseZ: -86, scale: 1.35, phase: 3.3, bobAmp: 1.1, driftAmp: 1.8 },
    { baseX: 52, baseY: 17, baseZ: -92, scale: 1.4, phase: 5.2, bobAmp: 1.2, driftAmp: 1.9 },
    { baseX: 2, baseY: 29, baseZ: -145, scale: 1.45, phase: 2.8, bobAmp: 1.15, driftAmp: 2.3 },
  ];
  const balloonMainColors = [0xff6b6b, 0x39b8e8, 0xffbe3b, 0xff7eb3, 0x56cf7a, 0xa87cff, 0xff8d4d];
  const balloonStripeColors = [0xfff4cc, 0xffdc5c, 0xff6b8b, 0xfff8e6, 0xffe46b, 0xffd1e8, 0xfff4d4];

  const balloonEnvelopeMesh = new THREE.InstancedMesh(
    balloonEnvelopeGeo,
    balloonEnvelopeMat,
    balloonData.length,
  );
  const balloonBandMesh = new THREE.InstancedMesh(
    balloonBandGeo,
    balloonBandMat,
    balloonData.length,
  );
  const balloonBasketMesh = new THREE.InstancedMesh(
    balloonBasketGeo,
    balloonBasketMat,
    balloonData.length,
  );
  balloonEnvelopeMesh.frustumCulled = false;
  balloonBandMesh.frustumCulled = false;
  balloonBasketMesh.frustumCulled = false;

  for (let i = 0; i < balloonData.length; i++) {
    balloonEnvelopeMesh.setColorAt(i, _colorTmp.setHex(balloonMainColors[i % balloonMainColors.length]));
    balloonBandMesh.setColorAt(i, _colorTmp.setHex(balloonStripeColors[i % balloonStripeColors.length]));
  }
  if (balloonEnvelopeMesh.instanceColor) balloonEnvelopeMesh.instanceColor.needsUpdate = true;
  if (balloonBandMesh.instanceColor) balloonBandMesh.instanceColor.needsUpdate = true;
  scene.add(balloonEnvelopeMesh, balloonBandMesh, balloonBasketMesh);

  // --- 4. Lighter Rounded Rolling Distant Hills (1 InstancedMesh!) ---
  const hillGeo = trackGeo(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52));
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: fg.hillTintHex,
      emissive: fg.hillEmissiveHex,
      emissiveIntensity: fg.hillEmissiveIntensity,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );

  // 28 layered sunlit rolling hills framing left, right, AND far ahead horizon
  const hillConfigs: Array<[number, number, number, number, number, number, number]> = [];
  const hillPalette = [0x78d264, 0x67c456, 0x85dc70, 0x5db950];
  // Side rolling hills along the valley
  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const sx = 22 + (i % 4) * 9;
    const sy = 6.5 + (i % 5) * 2.8;
    const sz = 20 + (i % 3) * 7;
    const hx = side * (36 + (i % 4) * 15);
    const hz = -16 - i * 9.2;
    hillConfigs.push([hx, -1.2, hz, sx, sy, sz, hillPalette[i % hillPalette.length]]);
  }
  // Distant panoramic backdrop hills right across the horizon behind the straightaway!
  const farHorizonHills: Array<[number, number, number, number, number, number, number]> = [
    [-92, -2.5, -168, 48, 18, 28, 0x6dc460],
    [-46, -2.5, -176, 46, 15.5, 26, 0x7fd46d],
    [0, -3.0, -184, 52, 14, 24, 0x89db77],
    [48, -2.5, -176, 46, 16, 26, 0x78cf68],
    [94, -2.5, -166, 48, 18.5, 28, 0x68be5a],
    [-70, -2.0, -138, 38, 12.5, 22, 0x76ce64],
    [72, -2.0, -138, 38, 13, 22, 0x70c75e],
    [0, -2.8, -155, 34, 9.5, 18, 0x86d974],
  ];
  hillConfigs.push(...farHorizonHills);

  const hillMesh = new THREE.InstancedMesh(hillGeo, hillMat, hillConfigs.length);
  hillMesh.frustumCulled = false;
  for (let i = 0; i < hillConfigs.length; i++) {
    const [hx, hy, hz, sx, sy, sz, colHex] = hillConfigs[i];
    _dummy.position.set(hx, hy, hz);
    _dummy.rotation.set(0, 0, 0);
    _dummy.scale.set(sx, sy, sz);
    _dummy.updateMatrix();
    hillMesh.setMatrixAt(i, _dummy.matrix);
    hillMesh.setColorAt(i, _colorTmp.setHex(colHex));
  }
  hillMesh.instanceMatrix.needsUpdate = true;
  if (hillMesh.instanceColor) hillMesh.instanceColor.needsUpdate = true;
  scene.add(hillMesh);

  // --- Soft Warm Contact Shadow Disc Material ---
  const shadowC = document.createElement('canvas');
  shadowC.width = 64;
  shadowC.height = 64;
  const sCtx = shadowC.getContext('2d')!;
  const sg = sCtx.createRadialGradient(32, 32, 3, 32, 32, 30);
  sg.addColorStop(0, 'rgba(54, 34, 16, 0.38)');
  sg.addColorStop(0.62, 'rgba(54, 34, 16, 0.16)');
  sg.addColorStop(1, 'rgba(54, 34, 16, 0.0)');
  sCtx.fillStyle = sg;
  sCtx.fillRect(0, 0, 64, 64);
  const shadowTex = trackTex(new THREE.CanvasTexture(shadowC));
  const contactShadowMat = trackMat(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  );
  const shadowDiscGeo = trackGeo(new THREE.PlaneGeometry(1, 1));

  // --- 5. Bright Sunny Meadow Floor & Clean Dirt Straightaway Track ---
  const grassTex = trackTex(createMeadowTexture(aniso));
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: grassTex,
      color: fg.groundTintHex,
      emissive: 0x26541e,
      emissiveIntensity: 0.16,
      roughness: 0.92,
      metalness: 0.0,
      envMapIntensity: 0.2,
    }),
  );
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(260, 280)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, -92);
  ground.receiveShadow = true;
  scene.add(ground);

  const roadTex = trackTex(createRoadTexture(aniso));
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: roadTex,
      color: fg.roadTintHex,
      emissive: 0x3a2510,
      emissiveIntensity: 0.08,
      roughness: 0.9,
      metalness: 0.0,
      envMapIntensity: 0.22,
    }),
  );
  const road = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(HOP_RUN_ROAD_WIDTH, 196)),
    roadMat,
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.0, -80);
  road.receiveShadow = true;
  scene.add(road);

  // --- Shared Vibrant Storybook PBR Prop Materials ---
  const woodLightMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xc98b4e, roughness: 0.8, envMapIntensity: 0.35 }),
  );
  const woodDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x6f4222, roughness: 0.82, envMapIntensity: 0.35 }),
  );
  const whitePaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfff8ec, roughness: 0.62, envMapIntensity: 0.35 }),
  );
  const redPaintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xeb3f34, roughness: 0.4, envMapIntensity: 0.45 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffc836,
      emissive: 0xb86d08,
      emissiveIntensity: 0.24,
      roughness: 0.26,
      metalness: 0.68,
    }),
  );
  const tealMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x169fb2, roughness: 0.4, envMapIntensity: 0.45 }),
  );
  const hayMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xedb838, roughness: 0.88, envMapIntensity: 0.28 }),
  );
  const hayBandMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x995022, roughness: 0.84, envMapIntensity: 0.25 }),
  );
  const hedgeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x39a348, roughness: 0.84, envMapIntensity: 0.25 }),
  );
  const hedgeDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x287f35, roughness: 0.86, envMapIntensity: 0.25 }),
  );
  const carrotMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xff741c, roughness: 0.46, envMapIntensity: 0.35 }),
  );
  const leafMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x38bf54, roughness: 0.74, envMapIntensity: 0.3 }),
  );
  const mudMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x57361e, roughness: 0.24, metalness: 0.1 }),
  );
  const mudRimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x7c5434, roughness: 0.84, envMapIntensity: 0.25 }),
  );
  const ribbonPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf74c8a,
      emissive: 0xa61850,
      emissiveIntensity: 0.26,
      roughness: 0.34,
      metalness: 0.32,
    }),
  );
  const popcornMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff0a8,
      emissive: 0x785d18,
      emissiveIntensity: 0.16,
      roughness: 0.76,
    }),
  );
  const appleRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe62e36,
      emissive: 0x5e0a0e,
      emissiveIntensity: 0.14,
      roughness: 0.28,
    }),
  );
  const blossomPinkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffb8d2,
      emissive: 0x7d3252,
      emissiveIntensity: 0.18,
      roughness: 0.65,
    }),
  );
  const ironDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b3d54,
      emissive: 0x181a2c,
      emissiveIntensity: 0.16,
      roughness: 0.42,
      metalness: 0.55,
    }),
  );
  const obstacleLanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe68a,
      emissive: 0xffb830,
      emissiveIntensity: 0.95,
      roughness: 0.32,
    }),
  );
  const obstacleLanternHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffdc78,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  );

  // --- 6. INSTANCED SCENERY LOOP (10 tiles × 16m = 160m seamless loop!) ---
  const TILE_COUNT = 10;
  const TILE_LEN = 16;
  const LOOP_LEN = TILE_COUNT * TILE_LEN; // 160m
  const tileZ = new Float32Array(TILE_COUNT);
  for (let t = 0; t < TILE_COUNT; t++) {
    tileZ[t] = 8 - t * TILE_LEN;
  }
  const roadEdge = HOP_RUN_ROAD_WIDTH / 2 + 0.5;
  const flagHexPalette = [0xeb3f34, 0xffc836, 0x169fb2, 0xf74c8a];

  // 6A. INSTANCED FENCES (top rails + mid rails + rounded cap posts = 3 InstancedMeshes!)
  const fenceRailGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.12, 16.15));
  const fencePostGeo = trackGeo(
    mergeNormalized([
      new THREE.CylinderGeometry(0.095, 0.11, 1.32, 10).translate(0, 0.66, 0),
      new THREE.SphereGeometry(0.125, 10, 8).translate(0, 1.34, 0),
    ]),
  );
  const fenceTopSlots: TileSlotData[] = [];
  const fenceMidSlots: TileSlotData[] = [];
  const fencePostSlots: TileSlotData[] = [];
  const standBenchSlots: Array<TileSlotData & { colorHex: number }> = [];

  // 6B. INSTANCED BUNTING & POLES (poles + pole flags + overhead ropes + overhead pennants = 4 InstancedMeshes!)
  const poleGeo = trackGeo(
    mergeNormalized([
      new THREE.CylinderGeometry(0.06, 0.085, 4.6, 10).translate(0, 2.3, 0),
      new THREE.SphereGeometry(0.13, 10, 8).translate(0, 4.65, 0),
    ]),
  );
  const poleFlagGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.62, 0.045));
  const poleSlots: TileSlotData[] = [];
  const poleFlagSlots: Array<TileSlotData & { colorHex: number }> = [];

  const span = roadEdge * 2 + 2.0;
  const ropePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    const x = -span / 2 + u * span;
    const sag = Math.sin(u * Math.PI) * 0.65;
    ropePts.push(new THREE.Vector3(x, 5.45 - sag, 0));
  }
  const buntingRopeGeo = trackGeo(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ropePts), 16, 0.032, 6, false),
  );
  const buntingPennantGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.56, 3).rotateX(Math.PI));
  const buntingRopeTiles: number[] = [];
  const buntingPennantSlots: Array<TileSlotData & { colorHex: number }> = [];

  // 6C. INSTANCED TREES (Lathe flared trunks + plump rounded multi-lobe canopies + blossom/fairy accents = 3 InstancedMeshes!)
  const treeTrunkProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.62, 0),
    new THREE.Vector2(0.46, 0.55),
    new THREE.Vector2(0.36, 1.8),
    new THREE.Vector2(0.29, 3.1),
    new THREE.Vector2(0.2, 3.6),
  ];
  const treeTrunkGeo = trackGeo(new THREE.LatheGeometry(treeTrunkProfile, 10));
  const treeCrownGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(1.75, 12, 10).scale(1.06, 0.94, 1.04).translate(0, 4.15, 0),
      new THREE.SphereGeometry(1.38, 10, 8).scale(1.05, 0.9, 1.05).translate(-1.05, 3.85, 0.35),
      new THREE.SphereGeometry(1.32, 10, 8).scale(1.04, 0.92, 1.04).translate(1.02, 3.92, -0.32),
      new THREE.SphereGeometry(1.22, 10, 8).scale(1.02, 0.95, 1.02).translate(0.18, 5.15, 0.12),
    ]),
  );
  const treeBlossomGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.32, 8, 6).translate(-1.35, 4.1, 0.9),
      new THREE.SphereGeometry(0.28, 8, 6).translate(1.28, 4.35, 0.72),
      new THREE.SphereGeometry(0.34, 8, 6).translate(0.15, 5.55, 0.85),
      new THREE.SphereGeometry(0.26, 8, 6).translate(-0.78, 5.15, -0.65),
      new THREE.SphereGeometry(0.3, 8, 6).translate(0.95, 3.55, -0.92),
      new THREE.SphereGeometry(0.28, 8, 6).translate(-0.22, 3.65, 1.48),
    ]),
  );
  const treeSlots: Array<TileSlotData & { colorHex: number }> = [];

  // 6D. INSTANCED GLOWING TRACK LANTERNS (20 lanterns lining both sides = 3 InstancedMeshes!)
  const lanternHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 3.25, 0),
    new THREE.Vector3(-0.35, 3.52, 0),
    new THREE.Vector3(-0.62, 3.32, 0),
  ]);
  const lanternPostGeo = trackGeo(
    mergeNormalized([
      new THREE.CylinderGeometry(0.14, 0.19, 0.42, 8).translate(0, 0.21, 0),
      new THREE.TubeGeometry(lanternHookCurve, 14, 0.052, 7, false),
      new THREE.ConeGeometry(0.32, 0.24, 10).translate(-0.62, 3.16, 0),
      new THREE.CylinderGeometry(0.16, 0.12, 0.1, 10).translate(-0.62, 2.66, 0),
    ]),
  );
  const lanternGlassGeo = trackGeo(
    new THREE.SphereGeometry(0.24, 12, 10).scale(0.92, 1.15, 0.92).translate(-0.62, 2.91, 0),
  );
  const lanternHaloGeo = trackGeo(new THREE.SphereGeometry(0.56, 10, 8).translate(-0.62, 2.91, 0));
  const lanternSlots: TileSlotData[] = [];

  // 6E. INSTANCED CROWD BUNNIES (EXACT SAME 90 BUNNIES + 45 WAVING FLAGS = 4 InstancedMeshes!)
  const leftSpecEar = createCurvedBunnyEarGeometries({
    side: -1,
    length: 0.55,
    maxWidth: 0.16,
    maxDepth: 0.11,
  });
  const rightSpecEar = createCurvedBunnyEarGeometries({
    side: 1,
    length: 0.55,
    maxWidth: 0.16,
    maxDepth: 0.11,
  });
  const crowdFurGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.36, 10, 8).scale(0.95, 1.1, 0.85).translate(0, 0.32, 0),
      new THREE.SphereGeometry(0.28, 10, 8).translate(0, 0.82, 0),
      leftSpecEar.outerGeo.translate(-0.11, 1.02, 0),
      rightSpecEar.outerGeo.translate(0.11, 1.02, 0),
    ]),
  );
  const crowdInnerEarGeo = trackGeo(
    mergeNormalized([
      leftSpecEar.innerGeo.translate(-0.11, 1.02, 0),
      rightSpecEar.innerGeo.translate(0.11, 1.02, 0),
    ]),
  );
  const crowdFlagStickGeo = trackGeo(
    new THREE.CylinderGeometry(0.02, 0.02, 0.72, 6).translate(0, 0.36, 0),
  );
  const crowdFlagPennantGeo = trackGeo(
    new THREE.BoxGeometry(0.38, 0.24, 0.032).translate(0.2, 0.58, 0),
  );

  const specFurColors = [0xfcf7ef, 0xd8b490, 0x9aa3ad, 0xf7d8df, 0xcab096];
  const spectators: SpectatorInstanceData[] = [];
  const spectatorFurHex: number[] = [];
  const crowdFlagHex: number[] = [];

  for (let t = 0; t < TILE_COUNT; t++) {
    ([-1, 1] as const).forEach((side) => {
      const fx = side * roadEdge;
      fenceTopSlots.push({
        tileIndex: t,
        localX: fx,
        localY: 0.98,
        localZ: 0,
        rotY: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        phase: 0,
      });
      fenceMidSlots.push({
        tileIndex: t,
        localX: fx,
        localY: 0.54,
        localZ: 0,
        rotY: 0,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        phase: 0,
      });

      for (const pz of [-6, -2, 2, 6]) {
        fencePostSlots.push({
          tileIndex: t,
          localX: fx,
          localY: 0,
          localZ: pz,
          rotY: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          phase: 0,
        });
      }

      // Hanging trackside lantern on every tile along both sides (glows brightly in Starlight Finale!)
      lanternSlots.push({
        tileIndex: t,
        localX: side * (roadEdge + 0.68),
        localY: 0,
        localZ: side > 0 ? -4.0 : 4.0,
        rotY: side > 0 ? 0 : Math.PI,
        scaleX: 1,
        scaleY: 1,
        scaleZ: 1,
        phase: t * 0.7 + side,
      });

      // Tall fluttering festival pennant flag pole on alternate tiles
      if ((t + (side > 0 ? 1 : 0)) % 2 === 0) {
        const px = side * (roadEdge + 1.15);
        poleSlots.push({
          tileIndex: t,
          localX: px,
          localY: 0,
          localZ: 0,
          rotY: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          phase: 0,
        });
        poleFlagSlots.push({
          tileIndex: t,
          localX: px - side * 0.55,
          localY: 4.18,
          localZ: 0,
          rotY: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          phase: poleFlagSlots.length * 0.85,
          colorHex: flagHexPalette[(t + (side > 0 ? 2 : 0)) % flagHexPalette.length],
        });
      }

      // Cheering Spectator Grandstand Bleachers every other tile (5 tiles × 2 sides × 3 tiers × 3 = 90 bunnies!)
      if (t % 2 === 0) {
        const standX = side * (roadEdge + 3.4);
        for (let tier = 0; tier < 3; tier++) {
          standBenchSlots.push({
            tileIndex: t,
            localX: standX + side * tier * 1.15,
            localY: 0.35 + tier * 0.72,
            localZ: 0,
            rotY: 0,
            scaleX: 1,
            scaleY: 1,
            scaleZ: 1,
            phase: 0,
            colorHex: tier % 2 === 0 ? 0xc98b4e : 0x7a4a26,
          });

          for (let s = 0; s < 3; s++) {
            const bz = -4.2 + s * 4.2 + (tier % 2) * 0.8;
            const bx = standX + side * tier * 1.15 - side * 0.25;
            const by = 0.76 + tier * 0.72;
            const rotY = side > 0 ? -Math.PI / 2 : Math.PI / 2;

            let flagIndex = -1;
            if ((tier + s + t) % 2 === 0) {
              flagIndex = crowdFlagHex.length;
              crowdFlagHex.push(flagHexPalette[(tier + s + t) % flagHexPalette.length]);
            }

            spectatorFurHex.push(
              specFurColors[(t + tier + s + (side > 0 ? 2 : 0)) % specFurColors.length],
            );
            spectators.push({
              tileIndex: t,
              localX: bx,
              baseY: by,
              localZ: bz,
              rotY,
              phase: Math.random() * Math.PI * 2,
              speed: 4.2 + Math.random() * 2.8,
              flagIndex,
            });
          }
        }

        // Background scenic orchard/fairground tree behind each grandstand
        const backScale = 0.95 + ((t + (side > 0 ? 1 : 0)) % 3) * 0.14;
        treeSlots.push({
          tileIndex: t,
          localX: side * (roadEdge + 10.6 + (t % 2) * 1.8),
          localY: 0,
          localZ: (t % 3 - 1) * 2.6,
          rotY: (t * 1.3 + side) % (Math.PI * 2),
          scaleX: backScale,
          scaleY: backScale,
          scaleZ: backScale,
          phase: t,
          colorHex: (t + (side > 0 ? 1 : 0)) % 2 === 0 ? 0xffffff : 0xeffae8,
        });
      } else {
        // Foreground lush rounded shade trees on non-stand tiles
        const tx = side * (roadEdge + 4.8 + (t % 3) * 1.4);
        const s1 = 0.96 + (t % 3) * 0.12;
        treeSlots.push({
          tileIndex: t,
          localX: tx,
          localY: 0,
          localZ: 0,
          rotY: t * 0.9 + side,
          scaleX: s1,
          scaleY: s1,
          scaleZ: s1,
          phase: t,
          colorHex: t % 3 === 0 ? 0xf2fce9 : 0xffffff,
        });
      }
    });

    // Overhead festive bunting string every 3rd tile
    if (t % 3 === 1) {
      buntingRopeTiles.push(t);
      for (let bi = 0; bi < 9; bi++) {
        const u = (bi + 0.5) / 9;
        const bx = -span / 2 + u * span;
        const sag = Math.sin(u * Math.PI) * 0.65;
        buntingPennantSlots.push({
          tileIndex: t,
          localX: bx,
          localY: 5.2 - sag,
          localZ: 0,
          rotY: 0,
          scaleX: 1,
          scaleY: 1,
          scaleZ: 1,
          phase: (buntingPennantSlots.length + 10) * 0.8,
          colorHex: flagHexPalette[(bi + t) % flagHexPalette.length],
        });
      }
    }
  }

  // Create InstancedMeshes for all scenery layers!
  const fenceTopRailMesh = new THREE.InstancedMesh(fenceRailGeo, whitePaintMat, fenceTopSlots.length);
  const fenceMidRailMesh = new THREE.InstancedMesh(fenceRailGeo, woodLightMat, fenceMidSlots.length);
  const fencePostMesh = new THREE.InstancedMesh(fencePostGeo, whitePaintMat, fencePostSlots.length);
  fencePostMesh.castShadow = !isSoftwareGl;

  const standBenchGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.45, 12.8));
  const standBenchMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82, envMapIntensity: 0.3 }),
  );
  const standBenchMesh = new THREE.InstancedMesh(standBenchGeo, standBenchMat, standBenchSlots.length);
  standBenchMesh.receiveShadow = true;
  for (let i = 0; i < standBenchSlots.length; i++) {
    standBenchMesh.setColorAt(i, _colorTmp.setHex(standBenchSlots[i].colorHex));
  }
  if (standBenchMesh.instanceColor) standBenchMesh.instanceColor.needsUpdate = true;

  const flagPoleMesh = new THREE.InstancedMesh(poleGeo, woodDarkMat, poleSlots.length);
  const instancedFlagMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.44, envMapIntensity: 0.4 }),
  );
  const poleFlagMesh = new THREE.InstancedMesh(poleFlagGeo, instancedFlagMat, poleFlagSlots.length);
  for (let i = 0; i < poleFlagSlots.length; i++) {
    poleFlagMesh.setColorAt(i, _colorTmp.setHex(poleFlagSlots[i].colorHex));
  }
  if (poleFlagMesh.instanceColor) poleFlagMesh.instanceColor.needsUpdate = true;

  const buntingRopeMesh = new THREE.InstancedMesh(
    buntingRopeGeo,
    woodDarkMat,
    buntingRopeTiles.length,
  );
  const buntingPennantMesh = new THREE.InstancedMesh(
    buntingPennantGeo,
    instancedFlagMat,
    buntingPennantSlots.length,
  );
  for (let i = 0; i < buntingPennantSlots.length; i++) {
    buntingPennantMesh.setColorAt(i, _colorTmp.setHex(buntingPennantSlots[i].colorHex));
  }
  if (buntingPennantMesh.instanceColor) buntingPennantMesh.instanceColor.needsUpdate = true;

  const treeTrunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7e5332,
      emissive: 0x261509,
      emissiveIntensity: 0.12,
      roughness: 0.86,
    }),
  );
  const treeCrownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: fg.treeTintHex,
      emissive: 0x26541e,
      emissiveIntensity: 0.18,
      roughness: 0.84,
    }),
  );
  const treeBlossomMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: fg.blossomColorHex,
      emissive: fg.blossomEmissiveHex,
      emissiveIntensity: fg.blossomEmissiveIntensity,
      roughness: 0.55,
    }),
  );
  const treeTrunkMesh = new THREE.InstancedMesh(treeTrunkGeo, treeTrunkMat, treeSlots.length);
  const treeCrownMesh = new THREE.InstancedMesh(treeCrownGeo, treeCrownMat, treeSlots.length);
  const treeBlossomMesh = new THREE.InstancedMesh(treeBlossomGeo, treeBlossomMat, treeSlots.length);
  for (let i = 0; i < treeSlots.length; i++) {
    treeCrownMesh.setColorAt(i, _colorTmp.setHex(treeSlots[i].colorHex));
  }
  if (treeCrownMesh.instanceColor) treeCrownMesh.instanceColor.needsUpdate = true;

  const lanternGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: fg.lanternGlassHex,
      emissive: 0xffb830,
      emissiveIntensity: 0.12,
      roughness: 0.35,
    }),
  );
  const lanternHaloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffd773,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  const lanternPostMesh = new THREE.InstancedMesh(lanternPostGeo, ironDarkMat, lanternSlots.length);
  const lanternGlassMesh = new THREE.InstancedMesh(
    lanternGlassGeo,
    lanternGlassMat,
    lanternSlots.length,
  );
  const lanternHaloMesh = new THREE.InstancedMesh(
    lanternHaloGeo,
    lanternHaloMat,
    lanternSlots.length,
  );

  const crowdFurMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }),
  );
  const pinkEarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf6a9b6, roughness: 0.84 }),
  );
  const crowdFurMesh = new THREE.InstancedMesh(crowdFurGeo, crowdFurMat, spectators.length);
  const crowdInnerEarMesh = new THREE.InstancedMesh(crowdInnerEarGeo, pinkEarMat, spectators.length);
  for (let i = 0; i < spectators.length; i++) {
    crowdFurMesh.setColorAt(i, _colorTmp.setHex(spectatorFurHex[i]));
  }
  if (crowdFurMesh.instanceColor) crowdFurMesh.instanceColor.needsUpdate = true;

  const crowdFlagStickMesh = new THREE.InstancedMesh(
    crowdFlagStickGeo,
    woodDarkMat,
    crowdFlagHex.length,
  );
  const crowdFlagPennantMesh = new THREE.InstancedMesh(
    crowdFlagPennantGeo,
    instancedFlagMat,
    crowdFlagHex.length,
  );
  for (let i = 0; i < crowdFlagHex.length; i++) {
    crowdFlagPennantMesh.setColorAt(i, _colorTmp.setHex(crowdFlagHex[i]));
  }
  if (crowdFlagPennantMesh.instanceColor) crowdFlagPennantMesh.instanceColor.needsUpdate = true;

  const allSceneryInstanced = [
    fenceTopRailMesh,
    fenceMidRailMesh,
    fencePostMesh,
    standBenchMesh,
    flagPoleMesh,
    poleFlagMesh,
    buntingRopeMesh,
    buntingPennantMesh,
    treeTrunkMesh,
    treeCrownMesh,
    treeBlossomMesh,
    lanternPostMesh,
    lanternGlassMesh,
    lanternHaloMesh,
    crowdFurMesh,
    crowdInnerEarMesh,
    crowdFlagStickMesh,
    crowdFlagPennantMesh,
  ];
  for (const im of allSceneryInstanced) {
    im.frustumCulled = false;
    scene.add(im);
  }

  let currentBlossomScale = fg.blossomScale;

  // --- 7. Grand Checkered Finish Arch ---
  const finishArchGroup = new THREE.Group();
  const finishBannerTex = trackTex(createFinishBannerTexture());
  const finishPillarsGeo = trackGeo(
    mergeNormalized([
      new THREE.CylinderGeometry(0.32, 0.38, 6.2, 12).translate(-(roadEdge + 0.15), 3.1, 0),
      new THREE.CylinderGeometry(0.32, 0.38, 6.2, 12).translate(roadEdge + 0.15, 3.1, 0),
    ]),
  );
  const finishCapsGeo = trackGeo(
    mergeNormalized([
      new THREE.SphereGeometry(0.45, 12, 10).translate(-(roadEdge + 0.15), 6.4, 0),
      new THREE.SphereGeometry(0.45, 12, 10).translate(roadEdge + 0.15, 6.4, 0),
    ]),
  );
  const finishPillars = new THREE.Mesh(finishPillarsGeo, whitePaintMat);
  finishPillars.castShadow = !isSoftwareGl;
  const finishCaps = new THREE.Mesh(finishCapsGeo, goldMat);
  const archBeam = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(roadEdge * 2 + 1.1, 1.55, 0.42)),
    trackMat(new THREE.MeshStandardMaterial({ map: finishBannerTex, roughness: 0.45 })),
  );
  archBeam.position.set(0, 5.55, 0);
  const finishStrip = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(HOP_RUN_ROAD_WIDTH - 0.5, 2.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: finishBannerTex, roughness: 0.85 })),
  );
  finishStrip.rotation.x = -Math.PI / 2;
  finishStrip.position.set(0, 0.025, 0);
  finishArchGroup.add(finishPillars, finishCaps, archBeam, finishStrip);
  finishArchGroup.visible = false;
  scene.add(finishArchGroup);

  // --- 8. Physical 3D Judges' Stand (post-run ceremony) ---
  const judgesStandGroup = new THREE.Group();
  judgesStandGroup.position.set(0, 0, -14.5);

  const standDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 0.9, 3.6)), woodDarkMat);
  standDeck.position.set(0, 0.45, 0);
  standDeck.receiveShadow = true;
  judgesStandGroup.add(standDeck);

  const desk = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.6, 1.12, 1.1)), woodLightMat);
  desk.position.set(0, 1.46, 1.05);
  desk.castShadow = !isSoftwareGl;
  const deskCloth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.72, 0.24, 1.16)), redPaintMat);
  deskCloth.position.set(0, 1.94, 1.05);
  const deskTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.78, 0.08, 1.2)), goldMat);
  deskTrim.position.set(0, 1.81, 1.05);
  judgesStandGroup.add(desk, deskCloth, deskTrim);

  const canopyPostsGeo = trackGeo(
    mergeNormalized([
      new THREE.CylinderGeometry(0.11, 0.13, 4.6, 10).translate(-4.8, 3.05, -0.95),
      new THREE.CylinderGeometry(0.11, 0.13, 4.6, 10).translate(4.8, 3.05, -0.95),
    ]),
  );
  judgesStandGroup.add(new THREE.Mesh(canopyPostsGeo, whitePaintMat));
  const canopyRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 0.35, 3.8)), tealMat);
  canopyRoof.position.set(0, 5.25, -0.15);
  const canopyTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.9, 0.16, 3.9)), goldMat);
  canopyTrim.position.set(0, 5.05, -0.15);
  judgesStandGroup.add(canopyRoof, canopyTrim);

  const judgeActors: JudgeStandActor[] = [];
  const paddleHandleGeo = trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 1.15, 8));
  const paddleCardGeo = trackGeo(new THREE.BoxGeometry(1.48, 1.06, 0.08));

  HOP_RUN_JUDGES.forEach((judge, idx) => {
    const jx = (idx - 1) * 3.05;
    const jRig = createBunnyRig(judge.appearance, contactShadowMat);
    jRig.root.position.set(jx, 0.9, 0.02);
    jRig.root.scale.setScalar(1.25);
    jRig.root.rotation.y = 0;
    judgesStandGroup.add(jRig.root);

    const paddleCanvas = document.createElement('canvas');
    paddleCanvas.width = 256;
    paddleCanvas.height = 192;
    const paddleCtx = paddleCanvas.getContext('2d')!;
    drawPaddleScore(paddleCtx, 0, judge.accentHex);
    const paddleTex = trackTex(new THREE.CanvasTexture(paddleCanvas));
    paddleTex.colorSpace = THREE.SRGBColorSpace;

    const paddlePivot = new THREE.Group();
    paddlePivot.position.set(jx + 0.78, 1.55, 1.38);
    paddlePivot.rotation.x = Math.PI * 0.48;
    const handle = new THREE.Mesh(paddleHandleGeo, woodDarkMat);
    handle.position.y = 0.52;
    const cardMat = trackMat(new THREE.MeshStandardMaterial({ map: paddleTex, roughness: 0.4 }));
    const cardBackMat = trackMat(
      new THREE.MeshStandardMaterial({ color: judge.accentHex, roughness: 0.55 }),
    );
    const card = new THREE.Mesh(paddleCardGeo, [
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardBackMat,
      cardMat,
      cardBackMat,
    ]);
    card.position.y = 1.48;
    paddlePivot.add(handle, card);
    judgesStandGroup.add(paddlePivot);

    judgeActors.push({
      id: judge.id,
      rig: jRig,
      paddlePivot,
      paddleCanvas,
      paddleCtx,
      paddleTex,
      currentLift: 0,
      targetLift: 0,
    });
  });

  judgesStandGroup.visible = false;
  scene.add(judgesStandGroup);

  // --- 9. Player Customized Bunny Rig ---
  const playerRig = createBunnyRig(appearance, contactShadowMat);
  playerRig.root.rotation.y = Math.PI;
  playerRig.root.scale.setScalar(1.06);
  scene.add(playerRig.root);

  // --- 10. Instanced Speed Lines (1 InstancedMesh!) ---
  const SPEED_LINE_COUNT = 16;
  const speedLineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe066,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    }),
  );
  const speedLineGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.06, 4.2));
  const speedLinesMesh = new THREE.InstancedMesh(speedLineGeo, speedLineMat, SPEED_LINE_COUNT);
  speedLinesMesh.frustumCulled = false;
  speedLinesMesh.visible = false;
  scene.add(speedLinesMesh);
  const speedLinePos = Array.from({ length: SPEED_LINE_COUNT }, (_, i) => ({
    x: (i % 2 === 0 ? -1 : 1) * (4.4 + (i % 4) * 1.15),
    y: 1.1 + (i % 5) * 0.85,
    z: -3 - ((i * 2.4) % 24),
  }));

  // --- 11. Instanced Particle Pools: Soft Dust Puffs + Clean Jump Sparkle Bursts (2 InstancedMeshes!) ---
  const MAX_PUFFS = 80;
  const MAX_SPARKLES = 120;
  const puffGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));
  const puffMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const puffInstanced = new THREE.InstancedMesh(puffGeo, puffMat, MAX_PUFFS);
  puffInstanced.frustumCulled = false;
  puffInstanced.count = 0;
  scene.add(puffInstanced);

  // Crisp 4-point twinkling star sparkle geometry (2 crossed elongated octahedrons)
  const sparkleGeo = trackGeo(
    mergeNormalized([
      new THREE.OctahedronGeometry(0.16, 0).scale(0.55, 1.45, 0.55),
      new THREE.OctahedronGeometry(0.16, 0).scale(1.45, 0.55, 0.55),
    ]),
  );
  const sparkleMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    }),
  );
  const sparkleInstanced = new THREE.InstancedMesh(sparkleGeo, sparkleMat, MAX_SPARKLES);
  sparkleInstanced.frustumCulled = false;
  sparkleInstanced.count = 0;
  scene.add(sparkleInstanced);

  const puffPool: PooledParticle[] = Array.from({ length: MAX_PUFFS }, () => ({
    active: false,
    kind: 'dust',
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.5,
    baseScale: 1,
    spin: 0,
    color: new THREE.Color(0xffffff),
  }));
  const sparklePool: PooledParticle[] = Array.from({ length: MAX_SPARKLES }, () => ({
    active: false,
    kind: 'sparkle',
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    life: 0,
    maxLife: 0.5,
    baseScale: 1,
    spin: 0,
    color: new THREE.Color(0xffffff),
  }));
  let puffCursor = 0;
  let sparkleCursor = 0;

  const spawnParticles: HopRunSceneAssets['spawnParticles'] = (
    kind,
    x,
    y,
    z,
    colorHex,
    count,
    speed,
    opts,
  ) => {
    const isSparkle = kind === 'sparkle';
    const pool = isSparkle ? sparklePool : puffPool;
    const baseScale = opts?.baseScale ?? (isSparkle ? 1.0 : 0.85);
    const flatRing = opts?.flatRing ?? false;

    for (let i = 0; i < count; i++) {
      const idx = isSparkle
        ? (sparkleCursor = (sparkleCursor + 1) % pool.length)
        : (puffCursor = (puffCursor + 1) % pool.length);
      const p = pool[idx];
      p.active = true;
      p.kind = kind;
      const ang = flatRing
        ? (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.35
        : Math.random() * Math.PI * 2;
      const spd = (flatRing ? 0.65 + Math.random() * 0.45 : 0.45 + Math.random() * 0.75) * speed;
      p.x = x + (flatRing ? Math.cos(ang) * 0.22 : (Math.random() - 0.5) * 0.25);
      p.y = y + (Math.random() - 0.3) * 0.14;
      p.z = z + (flatRing ? Math.sin(ang) * 0.18 : (Math.random() - 0.5) * 0.2);
      p.vx = Math.cos(ang) * spd;
      p.vy = flatRing
        ? 0.65 + Math.random() * 0.85
        : (opts?.spreadY ?? (isSparkle ? 2.4 : 1.8)) + Math.random() * speed * 0.7;
      p.vz = Math.sin(ang) * spd * 0.55;
      p.maxLife = isSparkle ? 0.52 + Math.random() * 0.22 : 0.36 + Math.random() * 0.2;
      p.life = p.maxLife;
      p.baseScale = baseScale * (0.78 + Math.random() * 0.44);
      p.spin = (Math.random() - 0.5) * 10;
      p.color.setHex(colorHex);
      if (isSparkle && i % 3 === 0) {
        p.color.lerp(_colorTmp.setHex(0xffffff), 0.55);
      }
    }
  };

  const updateParticles = (dt: number, globalTime: number) => {
    let activePuffs = 0;
    for (let i = 0; i < puffPool.length; i++) {
      const p = puffPool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      const u = 1 - p.life / p.maxLife; // 0 -> 1
      if (p.kind === 'dust') {
        // Gentle expanding & slowing dust puff!
        p.vx *= Math.exp(-3.4 * dt);
        p.vz *= Math.exp(-3.4 * dt);
        p.vy += (0.4 - p.vy * 2.2) * dt;
      } else {
        // Mud droplets arc down under gravity
        p.vy -= 13.5 * dt;
      }
      p.x += p.vx * dt;
      p.y = Math.max(0.06, p.y + p.vy * dt);
      p.z += p.vz * dt;

      // Dust swells then shrinks gently at the end
      const s =
        p.kind === 'dust'
          ? p.baseScale * (0.55 + u * 0.85) * Math.sin(Math.min(1, (1 - u) * 1.45) * (Math.PI * 0.5))
          : p.baseScale * Math.max(0.08, 1 - u);

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(s * 1.12, s * 0.86, s * 1.12);
      _dummy.updateMatrix();
      puffInstanced.setMatrixAt(activePuffs, _dummy.matrix);
      puffInstanced.setColorAt(activePuffs, p.color);
      activePuffs++;
    }
    puffInstanced.count = activePuffs;
    if (activePuffs > 0) {
      puffInstanced.instanceMatrix.needsUpdate = true;
      if (puffInstanced.instanceColor) puffInstanced.instanceColor.needsUpdate = true;
    }

    let activeSparkles = 0;
    for (let i = 0; i < sparklePool.length; i++) {
      const p = sparklePool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      const u = 1 - p.life / p.maxLife;
      p.vx *= Math.exp(-2.2 * dt);
      p.vz *= Math.exp(-2.2 * dt);
      p.vy -= 6.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      const twinkle = 0.72 + 0.28 * Math.sin(globalTime * 22 + i * 2.1);
      const pop = u < 0.18 ? u / 0.18 : 1 - (u - 0.18) / 0.82;
      const s = Math.max(0.02, p.baseScale * pop * twinkle);

      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.spin * u, globalTime * 4.5 + i, p.spin * u * 0.7);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      sparkleInstanced.setMatrixAt(activeSparkles, _dummy.matrix);
      sparkleInstanced.setColorAt(activeSparkles, p.color);
      activeSparkles++;
    }
    sparkleInstanced.count = activeSparkles;
    if (activeSparkles > 0) {
      sparkleInstanced.instanceMatrix.needsUpdate = true;
      if (sparkleInstanced.instanceColor) sparkleInstanced.instanceColor.needsUpdate = true;
    }
  };

  const clearParticles = () => {
    for (const p of puffPool) p.active = false;
    for (const p of sparklePool) p.active = false;
    puffInstanced.count = 0;
    sparkleInstanced.count = 0;
  };

  // --- 12. PRE-MERGED SHARED OBSTACLE & COLLECTIBLE TEMPLATES (Low draw calls, zero leak!) ---
  interface MeshPartSpec {
    geo: THREE.BufferGeometry;
    mat: THREE.Material;
    castShadow?: boolean;
  }

  const obstaclePartCache: Record<HopRunObstacleKind, { shadow?: [number, number]; parts: MeshPartSpec[]; spinnerParts?: MeshPartSpec[] }> = {
    hurdle: {
      shadow: [2.5, 0.9],
      parts: [
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(0.14, 1.12, 0.14).translate(-0.92, 0.56, 0),
              new THREE.BoxGeometry(0.14, 1.12, 0.14).translate(0.92, 0.56, 0),
              new THREE.BoxGeometry(0.4, 0.22, 0.1).translate(-0.4, 0.92, 0),
              new THREE.BoxGeometry(0.4, 0.22, 0.1).translate(0.4, 0.92, 0),
            ]),
          ),
          mat: whitePaintMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(0.4, 0.22, 0.1).translate(-0.8, 0.92, 0),
              new THREE.BoxGeometry(0.4, 0.22, 0.1).translate(0.0, 0.92, 0),
              new THREE.BoxGeometry(0.4, 0.22, 0.1).translate(0.8, 0.92, 0),
            ]),
          ),
          mat: redPaintMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(0.22, 0.12, 0.72).translate(-0.92, 0.06, 0),
              new THREE.BoxGeometry(0.22, 0.12, 0.72).translate(0.92, 0.06, 0),
              new THREE.BoxGeometry(1.88, 0.12, 0.08).translate(0, 0.45, 0),
            ]),
          ),
          mat: woodLightMat,
        },
      ],
    },

    hay_bale: {
      shadow: [2.4, 1.5],
      parts: [
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(1.96, 1.0, 1.18).translate(0, 0.5, 0),
              new THREE.BoxGeometry(1.86, 0.12, 1.06).translate(0, 1.02, 0),
            ]),
          ),
          mat: hayMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(0.11, 1.04, 1.24).translate(-0.55, 0.5, 0),
              new THREE.BoxGeometry(0.11, 1.04, 1.24).translate(0.55, 0.5, 0),
            ]),
          ),
          mat: hayBandMat,
        },
      ],
    },

    garden_fence: {
      shadow: [2.5, 0.85],
      parts: [
        {
          geo: trackGeo(
            mergeNormalized(
              Array.from({ length: 6 }, (_, i) => {
                const px = -0.95 + i * 0.38;
                return [
                  new THREE.BoxGeometry(0.18, 1.06, 0.09).translate(px, 0.53, 0),
                  new THREE.ConeGeometry(0.11, 0.2, 4).rotateY(Math.PI / 4).translate(px, 1.14, 0),
                ];
              }).flat(),
            ),
          ),
          mat: whitePaintMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(2.12, 0.11, 0.08).translate(0, 0.34, -0.05),
              new THREE.BoxGeometry(2.12, 0.11, 0.08).translate(0, 0.78, -0.05),
            ]),
          ),
          mat: woodLightMat,
        },
      ],
    },

    crate_stack: {
      shadow: [2.2, 1.4],
      parts: [
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(0.92, 0.62, 0.88).translate(-0.48, 0.31, 0),
              new THREE.BoxGeometry(0.92, 0.62, 0.88).translate(0.48, 0.31, 0),
              new THREE.BoxGeometry(0.92, 0.62, 0.88).translate(0.0, 0.86, 0.03),
            ]),
          ),
          mat: woodLightMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(0.96, 0.1, 0.92).translate(-0.48, 0.31, 0),
              new THREE.BoxGeometry(0.96, 0.1, 0.92).translate(0.48, 0.31, 0),
              new THREE.BoxGeometry(0.96, 0.1, 0.92).translate(0.0, 0.86, 0.03),
            ]),
          ),
          mat: woodDarkMat,
        },
      ],
    },

    carrot_cart: {
      shadow: [2.6, 3.0],
      parts: [
        {
          geo: trackGeo(new THREE.BoxGeometry(2.05, 1.35, 2.35).translate(0, 1.2, 0)),
          mat: woodLightMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(2.16, 0.18, 2.45).translate(0, 1.88, 0),
              new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12).rotateZ(Math.PI / 2).translate(-1.08, 0.55, -0.78),
              new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12).rotateZ(Math.PI / 2).translate(1.08, 0.55, -0.78),
              new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12).rotateZ(Math.PI / 2).translate(-1.08, 0.55, 0.78),
              new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12).rotateZ(Math.PI / 2).translate(1.08, 0.55, 0.78),
            ]),
          ),
          mat: woodDarkMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized(
              Array.from({ length: 6 }, (_, i) => {
                const cx = -0.55 + (i % 3) * 0.55;
                const cy = 2.25 + (i >= 3 ? 0.25 : 0);
                const cz = -0.4 + Math.floor(i / 3) * 0.8;
                return new THREE.ConeGeometry(0.24, 1.05, 8)
                  .rotateZ((i - 2.5) * 0.22)
                  .translate(cx, cy, cz);
              }),
            ),
          ),
          mat: carrotMat,
        },
        {
          geo: trackGeo(
            mergeNormalized(
              Array.from({ length: 6 }, (_, i) => {
                const cx = -0.55 + (i % 3) * 0.55;
                const cy = 2.25 + (i >= 3 ? 0.25 : 0) + 0.52;
                const cz = -0.4 + Math.floor(i / 3) * 0.8;
                return new THREE.SphereGeometry(0.2, 8, 6).translate(cx, cy, cz);
              }),
            ),
          ),
          mat: leafMat,
        },
      ],
    },

    hedge_wall: {
      shadow: [2.65, 1.75],
      parts: [
        {
          geo: trackGeo(new THREE.BoxGeometry(2.26, 2.75, 1.24).translate(0, 1.38, 0)),
          mat: hedgeMat,
          castShadow: true,
        },
        {
          geo: trackGeo(new THREE.BoxGeometry(2.38, 0.45, 1.36).translate(0, 2.62, 0)),
          mat: hedgeDarkMat,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.18, 8, 6).translate(-0.7, 2.0, 0.64),
              new THREE.SphereGeometry(0.18, 8, 6).translate(0.0, 2.35, 0.64),
            ]),
          ),
          mat: ribbonPinkMat,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.18, 8, 6).translate(0.65, 1.65, 0.64),
              new THREE.SphereGeometry(0.18, 8, 6).translate(-0.4, 1.15, 0.64),
            ]),
          ),
          mat: goldMat,
        },
      ],
    },

    trophy_banner: {
      shadow: [2.6, 1.0],
      parts: [
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.CylinderGeometry(0.1, 0.12, 3.25, 10).translate(-1.05, 1.62, 0),
              new THREE.CylinderGeometry(0.1, 0.12, 3.25, 10).translate(1.05, 1.62, 0),
            ]),
          ),
          mat: woodDarkMat,
          castShadow: true,
        },
        {
          geo: trackGeo(new THREE.BoxGeometry(2.05, 2.4, 0.16).translate(0, 1.78, 0)),
          mat: redPaintMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.18, 10, 8).translate(-1.05, 3.32, 0),
              new THREE.SphereGeometry(0.18, 10, 8).translate(1.05, 3.32, 0),
              new THREE.BoxGeometry(2.14, 0.16, 0.22).translate(0, 2.95, 0),
              new THREE.OctahedronGeometry(0.45, 0).translate(0, 1.85, 0.14),
            ]),
          ),
          mat: goldMat,
        },
      ],
    },

    rolling_wheel: {
      shadow: [1.9, 1.3],
      parts: [],
      spinnerParts: [
        {
          geo: trackGeo(new THREE.CylinderGeometry(0.7, 0.7, 1.28, 16).rotateZ(Math.PI / 2)),
          mat: hayMat,
          castShadow: true,
        },
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.TorusGeometry(0.71, 0.065, 8, 18).rotateY(Math.PI / 2).translate(-0.42, 0, 0),
              new THREE.TorusGeometry(0.71, 0.065, 8, 18).rotateY(Math.PI / 2).translate(0.42, 0, 0),
            ]),
          ),
          mat: redPaintMat,
        },
        {
          geo: trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 1.46, 10).rotateZ(Math.PI / 2)),
          mat: woodDarkMat,
        },
      ],
    },

    mud_patch: {
      parts: [
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.CylinderGeometry(1.16, 1.22, 0.04, 18).scale(1.0, 1, 1.55).translate(0, 0.02, 0),
              new THREE.SphereGeometry(0.14, 7, 5).scale(1.2, 0.55, 1.0).translate(-0.85, 0.05, -0.9),
              new THREE.SphereGeometry(0.14, 7, 5).scale(1.2, 0.55, 1.0).translate(0.82, 0.05, 0.65),
              new THREE.SphereGeometry(0.14, 7, 5).scale(1.2, 0.55, 1.0).translate(-0.78, 0.05, 1.0),
              new THREE.SphereGeometry(0.14, 7, 5).scale(1.2, 0.55, 1.0).translate(0.72, 0.05, -1.1),
            ]),
          ),
          mat: mudRimMat,
        },
        {
          geo: trackGeo(
            new THREE.CylinderGeometry(1.0, 1.04, 0.05, 18).scale(0.95, 1, 1.5).translate(0, 0.032, 0),
          ),
          mat: mudMat,
        },
      ],
    },

    // --- NEW THEME OBSTACLE 1 (Sunny Fairground): Tall Red-and-White Striped Popcorn Stand ---
    popcorn_stand: {
      shadow: [2.5, 1.9],
      parts: [
        // Lower striped counter & canopy red stripes
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(1.96, 1.12, 1.38).translate(0, 0.72, 0),
              // Striped carnival roof ribs (red)
              new THREE.CylinderGeometry(0.24, 0.26, 1.66, 10).rotateX(Math.PI / 2).translate(-0.82, 2.52, 0),
              new THREE.CylinderGeometry(0.24, 0.26, 1.66, 10).rotateX(Math.PI / 2).translate(0.0, 2.66, 0),
              new THREE.CylinderGeometry(0.24, 0.26, 1.66, 10).rotateX(Math.PI / 2).translate(0.82, 2.52, 0),
            ]),
          ),
          mat: redPaintMat,
          castShadow: true,
        },
        // White accent stripes, corner columns, and awning scallops
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(0.32, 1.14, 1.44).translate(-0.52, 0.72, 0),
              new THREE.BoxGeometry(0.32, 1.14, 1.44).translate(0.52, 0.72, 0),
              new THREE.CylinderGeometry(0.08, 0.08, 1.25, 8).translate(-0.88, 1.88, 0.62),
              new THREE.CylinderGeometry(0.08, 0.08, 1.25, 8).translate(0.88, 1.88, 0.62),
              new THREE.CylinderGeometry(0.08, 0.08, 1.25, 8).translate(-0.88, 1.88, -0.62),
              new THREE.CylinderGeometry(0.08, 0.08, 1.25, 8).translate(0.88, 1.88, -0.62),
              new THREE.CylinderGeometry(0.24, 0.26, 1.66, 10).rotateX(Math.PI / 2).translate(-0.41, 2.61, 0),
              new THREE.CylinderGeometry(0.24, 0.26, 1.66, 10).rotateX(Math.PI / 2).translate(0.41, 2.61, 0),
            ]),
          ),
          mat: whitePaintMat,
          castShadow: true,
        },
        // Fluffy buttered popcorn mound heaped inside the display window!
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.36, 10, 8).translate(-0.34, 1.56, 0.1),
              new THREE.SphereGeometry(0.38, 10, 8).translate(0.32, 1.58, -0.06),
              new THREE.SphereGeometry(0.42, 10, 8).translate(0.0, 1.72, 0.08),
              new THREE.SphereGeometry(0.3, 10, 8).translate(-0.46, 1.78, -0.14),
              new THREE.SphereGeometry(0.3, 10, 8).translate(0.44, 1.78, 0.16),
              new THREE.SphereGeometry(0.28, 10, 8).translate(0.05, 1.98, 0.0),
            ]),
          ),
          mat: popcornMat,
        },
        // Gold counter trim, top finial & cart wheels
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.BoxGeometry(2.1, 0.12, 1.52).translate(0, 1.3, 0),
              new THREE.SphereGeometry(0.2, 10, 8).translate(0, 2.98, 0),
              new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12).rotateZ(Math.PI / 2).translate(-1.02, 0.32, 0),
              new THREE.CylinderGeometry(0.32, 0.32, 0.14, 12).rotateZ(Math.PI / 2).translate(1.02, 0.32, 0),
            ]),
          ),
          mat: goldMat,
        },
      ],
    },

    // --- NEW THEME OBSTACLE 2 (Blossom Orchard): Jumpable Rounded Cider Barrel with Apples & Blossoms ---
    orchard_barrel: {
      shadow: [2.4, 1.35],
      parts: [
        // Plump curved horizontal oak barrel (LatheGeometry rotated sideways)
        {
          geo: trackGeo(
            new THREE.LatheGeometry(
              [
                new THREE.Vector2(0.01, -0.96),
                new THREE.Vector2(0.38, -0.96),
                new THREE.Vector2(0.47, -0.58),
                new THREE.Vector2(0.51, 0.0),
                new THREE.Vector2(0.47, 0.58),
                new THREE.Vector2(0.38, 0.96),
                new THREE.Vector2(0.01, 0.96),
              ],
              16,
            )
              .rotateZ(Math.PI / 2)
              .translate(0, 0.55, 0),
          ),
          mat: woodLightMat,
          castShadow: true,
        },
        // Iron barrel hoops + sturdy low wooden cradles
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.TorusGeometry(0.49, 0.045, 8, 18).rotateY(Math.PI / 2).translate(-0.56, 0.55, 0),
              new THREE.TorusGeometry(0.49, 0.045, 8, 18).rotateY(Math.PI / 2).translate(0.56, 0.55, 0),
              new THREE.BoxGeometry(0.22, 0.24, 0.96).translate(-0.62, 0.12, 0),
              new THREE.BoxGeometry(0.22, 0.24, 0.96).translate(0.62, 0.12, 0),
            ]),
          ),
          mat: woodDarkMat,
        },
        // Glossy red apples perched along the top
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.16, 10, 8).translate(-0.32, 1.06, 0.08),
              new THREE.SphereGeometry(0.17, 10, 8).translate(0.04, 1.08, -0.06),
              new THREE.SphereGeometry(0.15, 10, 8).translate(0.36, 1.05, 0.06),
            ]),
          ),
          mat: appleRedMat,
        },
        // Pretty pink orchard blossom puffs tucked beside the apples
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.14, 8, 6).translate(-0.58, 1.0, 0.12),
              new THREE.SphereGeometry(0.13, 8, 6).translate(0.62, 0.98, -0.1),
              new THREE.SphereGeometry(0.12, 8, 6).translate(-0.14, 1.12, 0.16),
              new THREE.SphereGeometry(0.12, 8, 6).translate(0.2, 1.11, -0.14),
            ]),
          ),
          mat: blossomPinkMat,
        },
      ],
    },

    // --- NEW THEME OBSTACLE 3 (Starlight Finale): Jumpable Glowing Golden Lantern Hurdle ---
    lantern_hurdle: {
      shadow: [2.5, 0.95],
      parts: [
        // Twin dark-iron festival posts + arched low crossbar
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.CylinderGeometry(0.075, 0.1, 1.1, 10).translate(-0.96, 0.55, 0),
              new THREE.CylinderGeometry(0.075, 0.1, 1.1, 10).translate(0.96, 0.55, 0),
              new THREE.CylinderGeometry(0.05, 0.05, 2.02, 8).rotateZ(Math.PI / 2).translate(0, 1.02, 0),
              new THREE.BoxGeometry(0.24, 0.12, 0.62).translate(-0.96, 0.06, 0),
              new THREE.BoxGeometry(0.24, 0.12, 0.62).translate(0.96, 0.06, 0),
            ]),
          ),
          mat: ironDarkMat,
          castShadow: true,
        },
        // Brass caps & finial spheres
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.12, 10, 8).translate(-0.96, 1.14, 0),
              new THREE.SphereGeometry(0.12, 10, 8).translate(0.96, 1.14, 0),
              new THREE.ConeGeometry(0.16, 0.12, 10).translate(-0.56, 0.94, 0),
              new THREE.ConeGeometry(0.16, 0.12, 10).translate(0.0, 0.94, 0),
              new THREE.ConeGeometry(0.16, 0.12, 10).translate(0.56, 0.94, 0),
            ]),
          ),
          mat: goldMat,
        },
        // 3 radiant glowing round paper lanterns suspended beneath the crossbar
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.22, 12, 10).scale(1.0, 1.12, 1.0).translate(-0.56, 0.68, 0),
              new THREE.SphereGeometry(0.22, 12, 10).scale(1.0, 1.12, 1.0).translate(0.0, 0.68, 0),
              new THREE.SphereGeometry(0.22, 12, 10).scale(1.0, 1.12, 1.0).translate(0.56, 0.68, 0),
            ]),
          ),
          mat: obstacleLanternGlowMat,
        },
        // Soft warm golden glow halos
        {
          geo: trackGeo(
            mergeNormalized([
              new THREE.SphereGeometry(0.38, 10, 8).translate(-0.56, 0.68, 0),
              new THREE.SphereGeometry(0.38, 10, 8).translate(0.0, 0.68, 0),
              new THREE.SphereGeometry(0.38, 10, 8).translate(0.56, 0.68, 0),
            ]),
          ),
          mat: obstacleLanternHaloMat,
        },
      ],
    },
  };

  // Shared pre-built collectible geometries
  const goldenCarrotConeGeo = trackGeo(new THREE.ConeGeometry(0.28, 0.92, 10).rotateX(Math.PI));
  const goldenCarrotCrownGeo = trackGeo(new THREE.ConeGeometry(0.2, 0.42, 6).translate(0, 0.58, 0));
  const ribbonPinkGeo = trackGeo(
    mergeNormalized([
      new THREE.TorusGeometry(0.38, 0.12, 10, 18),
      new THREE.BoxGeometry(0.16, 0.52, 0.05).rotateZ(0.22).translate(-0.18, -0.45, 0),
      new THREE.BoxGeometry(0.16, 0.52, 0.05).rotateZ(-0.22).translate(0.18, -0.45, 0),
    ]),
  );
  const ribbonGoldGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));

  const createObstacleMesh = (kind: HopRunObstacleKind): THREE.Group => {
    const g = new THREE.Group();
    const spec = obstaclePartCache[kind];
    if (spec.shadow) {
      const sh = new THREE.Mesh(shadowDiscGeo, contactShadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.02;
      sh.scale.set(spec.shadow[0], spec.shadow[1], 1);
      g.add(sh);
    }
    for (const part of spec.parts) {
      const mesh = new THREE.Mesh(part.geo, part.mat);
      if (part.castShadow && !isSoftwareGl) mesh.castShadow = true;
      g.add(mesh);
    }
    if (spec.spinnerParts) {
      const spinGroup = new THREE.Group();
      spinGroup.name = 'spinner';
      spinGroup.position.y = 0.72;
      for (const part of spec.spinnerParts) {
        const mesh = new THREE.Mesh(part.geo, part.mat);
        if (part.castShadow && !isSoftwareGl) mesh.castShadow = true;
        spinGroup.add(mesh);
      }
      g.add(spinGroup);
    }
    return g;
  };

  const createCollectibleMesh = (kind: HopRunCollectibleKind): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'golden_carrot') {
      g.add(new THREE.Mesh(goldenCarrotConeGeo, goldMat), new THREE.Mesh(goldenCarrotCrownGeo, leafMat));
    } else {
      g.add(new THREE.Mesh(ribbonPinkGeo, ribbonPinkMat), new THREE.Mesh(ribbonGoldGeo, goldMat));
    }
    return g;
  };

  // --- 13. Per-Frame Scenery, Crowd, Bunting, Clouds, Balloons & Lantern Updates ---
  const updateScenery: HopRunSceneAssets['updateScenery'] = (
    stepD,
    globalTime,
    excite,
    speedGlow,
    speedMps,
    dt,
  ) => {
    // Advance looping scenery tiles
    if (stepD !== 0) {
      for (let t = 0; t < TILE_COUNT; t++) {
        tileZ[t] += stepD;
        if (tileZ[t] > 20) tileZ[t] -= LOOP_LEN;
      }
    }

    // Update static-within-tile fences, posts, benches, poles, trees, lanterns
    for (let i = 0; i < fenceTopSlots.length; i++) {
      const s = fenceTopSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      fenceTopRailMesh.setMatrixAt(i, _dummy.matrix);
    }
    fenceTopRailMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < fenceMidSlots.length; i++) {
      const s = fenceMidSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      fenceMidRailMesh.setMatrixAt(i, _dummy.matrix);
    }
    fenceMidRailMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < fencePostSlots.length; i++) {
      const s = fencePostSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      fencePostMesh.setMatrixAt(i, _dummy.matrix);
    }
    fencePostMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < standBenchSlots.length; i++) {
      const s = standBenchSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      standBenchMesh.setMatrixAt(i, _dummy.matrix);
    }
    standBenchMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < poleSlots.length; i++) {
      const s = poleSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      flagPoleMesh.setMatrixAt(i, _dummy.matrix);
    }
    flagPoleMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < poleFlagSlots.length; i++) {
      const s = poleFlagSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, Math.sin(globalTime * 4.2 + s.phase) * 0.2, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      poleFlagMesh.setMatrixAt(i, _dummy.matrix);
    }
    poleFlagMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < buntingRopeTiles.length; i++) {
      _dummy.position.set(0, 0, tileZ[buntingRopeTiles[i]]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      buntingRopeMesh.setMatrixAt(i, _dummy.matrix);
    }
    buntingRopeMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < buntingPennantSlots.length; i++) {
      const s = buntingPennantSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, Math.sin(globalTime * 4.2 + s.phase) * 0.18, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      buntingPennantMesh.setMatrixAt(i, _dummy.matrix);
    }
    buntingPennantMesh.instanceMatrix.needsUpdate = true;

    const showBlossoms = currentBlossomScale > 0.025;
    treeBlossomMesh.visible = showBlossoms;
    for (let i = 0; i < treeSlots.length; i++) {
      const s = treeSlots[i];
      const sway = Math.sin(globalTime * 1.4 + s.phase) * 0.025;
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, s.rotY, sway);
      _dummy.scale.set(s.scaleX, s.scaleY, s.scaleZ);
      _dummy.updateMatrix();
      treeTrunkMesh.setMatrixAt(i, _dummy.matrix);
      treeCrownMesh.setMatrixAt(i, _dummy.matrix);
      if (showBlossoms) {
        _dummy.scale.set(
          s.scaleX * currentBlossomScale,
          s.scaleY * currentBlossomScale,
          s.scaleZ * currentBlossomScale,
        );
        _dummy.updateMatrix();
        treeBlossomMesh.setMatrixAt(i, _dummy.matrix);
      }
    }
    treeTrunkMesh.instanceMatrix.needsUpdate = true;
    treeCrownMesh.instanceMatrix.needsUpdate = true;
    if (showBlossoms) treeBlossomMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < lanternSlots.length; i++) {
      const s = lanternSlots[i];
      _dummy.position.set(s.localX, s.localY, tileZ[s.tileIndex] + s.localZ);
      _dummy.rotation.set(0, s.rotY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      lanternPostMesh.setMatrixAt(i, _dummy.matrix);
      lanternGlassMesh.setMatrixAt(i, _dummy.matrix);
      if (lanternHaloMesh.visible) {
        const pulse = 1.0 + Math.sin(globalTime * 3.1 + s.phase) * 0.08;
        _dummy.scale.setScalar(pulse);
        _dummy.updateMatrix();
        lanternHaloMesh.setMatrixAt(i, _dummy.matrix);
      }
    }
    lanternPostMesh.instanceMatrix.needsUpdate = true;
    lanternGlassMesh.instanceMatrix.needsUpdate = true;
    if (lanternHaloMesh.visible) lanternHaloMesh.instanceMatrix.needsUpdate = true;

    // Update all 90 cheering bunny spectators + 45 waving pennant flags!
    for (let i = 0; i < spectators.length; i++) {
      const sp = spectators[i];
      const bounceY =
        sp.baseY + Math.abs(Math.sin(globalTime * sp.speed * excite + sp.phase)) * 0.22 * excite;
      const wz = tileZ[sp.tileIndex] + sp.localZ;

      _dummy.position.set(sp.localX, bounceY, wz);
      _dummy.rotation.set(0, sp.rotY, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      crowdFurMesh.setMatrixAt(i, _dummy.matrix);
      crowdInnerEarMesh.setMatrixAt(i, _dummy.matrix);

      if (sp.flagIndex >= 0) {
        _matA.copy(_dummy.matrix);
        // Flag pivot in bunny local space: (0.32, 0.56, 0.12) rotating around Z!
        const waveZ = Math.sin(globalTime * 5.8 * excite + sp.phase) * 0.42;
        _dummy.position.set(0.32, 0.56, 0.12);
        _dummy.rotation.set(0, 0, waveZ);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        _matB.multiplyMatrices(_matA, _dummy.matrix);
        crowdFlagStickMesh.setMatrixAt(sp.flagIndex, _matB);
        crowdFlagPennantMesh.setMatrixAt(sp.flagIndex, _matB);
      }
    }
    crowdFurMesh.instanceMatrix.needsUpdate = true;
    crowdInnerEarMesh.instanceMatrix.needsUpdate = true;
    crowdFlagStickMesh.instanceMatrix.needsUpdate = true;
    crowdFlagPennantMesh.instanceMatrix.needsUpdate = true;

    // Gently drift rounded clouds across the sunlit sky
    for (let i = 0; i < cloudData.length; i++) {
      const cl = cloudData[i];
      const driftX = ((cl.x + globalTime * cl.driftSpeed + 125) % 250) - 125;
      _dummy.position.set(driftX, cl.y, cl.z);
      _dummy.rotation.set(0, cl.rotY, 0);
      _dummy.scale.set(cl.sx, cl.sy, cl.sz);
      _dummy.updateMatrix();
      cloudMesh.setMatrixAt(i, _dummy.matrix);
    }
    cloudMesh.instanceMatrix.needsUpdate = true;

    // Gently bob & sway hot air balloons in the sky
    for (let i = 0; i < balloonData.length; i++) {
      const b = balloonData[i];
      const bx = b.baseX + Math.sin(globalTime * 0.22 + b.phase) * b.driftAmp;
      const by = b.baseY + Math.sin(globalTime * 0.55 + b.phase) * b.bobAmp;
      const tilt = Math.sin(globalTime * 0.42 + b.phase) * 0.055;
      _dummy.position.set(bx, by, b.baseZ);
      _dummy.rotation.set(0, globalTime * 0.12 + b.phase, tilt);
      _dummy.scale.setScalar(b.scale);
      _dummy.updateMatrix();
      balloonEnvelopeMesh.setMatrixAt(i, _dummy.matrix);
      balloonBandMesh.setMatrixAt(i, _dummy.matrix);
      balloonBasketMesh.setMatrixAt(i, _dummy.matrix);
    }
    balloonEnvelopeMesh.instanceMatrix.needsUpdate = true;
    balloonBandMesh.instanceMatrix.needsUpdate = true;
    balloonBasketMesh.instanceMatrix.needsUpdate = true;

    // Combo speed-lines (1 InstancedMesh, hidden when speedGlow === 0)
    if (speedGlow > 0.01) {
      speedLinesMesh.visible = true;
      speedLineMat.opacity = speedGlow * 0.34;
      for (let i = 0; i < SPEED_LINE_COUNT; i++) {
        const sl = speedLinePos[i];
        sl.z += speedMps * dt * 1.45;
        if (sl.z > 6) sl.z -= 28;
        _dummy.position.set(sl.x, sl.y, sl.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 1);
        _dummy.updateMatrix();
        speedLinesMesh.setMatrixAt(i, _dummy.matrix);
      }
      speedLinesMesh.instanceMatrix.needsUpdate = true;
    } else if (speedLinesMesh.visible) {
      speedLinesMesh.visible = false;
      for (let i = 0; i < SPEED_LINE_COUNT; i++) {
        speedLinesMesh.setMatrixAt(i, _hideMat);
      }
    }
  };

  // --- 14. Smooth Theme Blending (Sunny Fairground -> Blossom Orchard -> Starlight Finale) ---
  const updateTheme: HopRunSceneAssets['updateTheme'] = (blend, globalTime) => {
    const { from, to, t } = blend;

    lerpHexToColor(scene.background as THREE.Color, from.bgHex, to.bgHex, t);
    lerpHexToColor(fog.color, from.fogHex, to.fogHex, t);

    // Sky dome shader uniforms
    lerpHexToColor(skyMat.uniforms.uSkyZenith.value, from.skyZenithHex, to.skyZenithHex, t);
    lerpHexToColor(skyMat.uniforms.uSkyMid.value, from.skyMidHex, to.skyMidHex, t);
    lerpHexToColor(skyMat.uniforms.uSkyHorizon.value, from.skyHorizonHex, to.skyHorizonHex, t);
    lerpHexToColor(skyMat.uniforms.uSunColor.value, from.sunDiscHex, to.sunDiscHex, t);
    _vecA.set(...from.sunDir);
    _vecB.set(...to.sunDir);
    (skyMat.uniforms.uSunDir.value as THREE.Vector3).copy(_vecA).lerp(_vecB, t).normalize();
    skyMat.uniforms.uStarOpacity.value = THREE.MathUtils.lerp(from.starOpacity, to.starOpacity, t);
    skyMat.uniforms.uTime.value = globalTime;

    // Lights
    lerpHexToColor(hemi.color, from.hemiSkyHex, to.hemiSkyHex, t);
    lerpHexToColor(hemi.groundColor, from.hemiGroundHex, to.hemiGroundHex, t);
    hemi.intensity = THREE.MathUtils.lerp(from.hemiIntensity, to.hemiIntensity, t);

    lerpHexToColor(sun.color, from.sunLightHex, to.sunLightHex, t);
    sun.intensity = THREE.MathUtils.lerp(from.sunIntensity, to.sunIntensity, t);

    lerpHexToColor(rim.color, from.rimLightHex, to.rimLightHex, t);
    rim.intensity = THREE.MathUtils.lerp(from.rimIntensity, to.rimIntensity, t);

    // Hills, meadow, road, trees, blossoms & clouds
    lerpHexToColor(hillMat.color, from.hillTintHex, to.hillTintHex, t);
    lerpHexToColor(hillMat.emissive, from.hillEmissiveHex, to.hillEmissiveHex, t);
    hillMat.emissiveIntensity = THREE.MathUtils.lerp(
      from.hillEmissiveIntensity,
      to.hillEmissiveIntensity,
      t,
    );

    lerpHexToColor(groundMat.color, from.groundTintHex, to.groundTintHex, t);
    lerpHexToColor(roadMat.color, from.roadTintHex, to.roadTintHex, t);
    lerpHexToColor(treeCrownMat.color, from.treeTintHex, to.treeTintHex, t);

    currentBlossomScale = THREE.MathUtils.lerp(from.blossomScale, to.blossomScale, t);
    lerpHexToColor(treeBlossomMat.color, from.blossomColorHex, to.blossomColorHex, t);
    lerpHexToColor(treeBlossomMat.emissive, from.blossomEmissiveHex, to.blossomEmissiveHex, t);
    treeBlossomMat.emissiveIntensity = THREE.MathUtils.lerp(
      from.blossomEmissiveIntensity,
      to.blossomEmissiveIntensity,
      t,
    );

    lerpHexToColor(cloudMat.color, from.cloudTintHex, to.cloudTintHex, t);
    lerpHexToColor(cloudMat.emissive, from.cloudEmissiveHex, to.cloudEmissiveHex, t);
    cloudMat.emissiveIntensity = THREE.MathUtils.lerp(
      from.cloudEmissiveIntensity,
      to.cloudEmissiveIntensity,
      t,
    );

    // Trackside glowing lanterns (come alive warmly in Starlight Finale!)
    const lanternGlow = THREE.MathUtils.lerp(from.lanternGlow, to.lanternGlow, t);
    lerpHexToColor(lanternGlassMat.color, from.lanternGlassHex, to.lanternGlassHex, t);
    lanternGlassMat.emissiveIntensity = 0.08 + lanternGlow * 1.15;
    lanternHaloMat.opacity = lanternGlow * 0.36;
    lanternHaloMesh.visible = lanternGlow > 0.03;

    // Hot air balloon warm inner shimmer in Starlight
    const balloonGlow = THREE.MathUtils.lerp(from.balloonGlow, to.balloonGlow, t);
    balloonEnvelopeMat.emissiveIntensity = balloonGlow;
    balloonBandMat.emissiveIntensity = balloonGlow * 1.1;

    return THREE.MathUtils.lerp(from.exposure, to.exposure, t);
  };

  // Initialize all instanced matrices once so frame 1 is immediately populated
  updateScenery(0, 0, 1.0, 0, 0, 0);

  const updateJudgePaddleScore = (judgeIdx: number, score: number) => {
    const actor = judgeActors[judgeIdx];
    const def = HOP_RUN_JUDGES[judgeIdx];
    if (!actor || !def) return;
    drawPaddleScore(actor.paddleCtx, score, def.accentHex);
    actor.paddleTex.needsUpdate = true;
  };

  const dispose = () => {
    playerRig.dispose();
    judgeActors.forEach((j) => j.rig.dispose());
    allSceneryInstanced.forEach((im) => im.dispose());
    cloudMesh.dispose();
    balloonEnvelopeMesh.dispose();
    balloonBandMesh.dispose();
    balloonBasketMesh.dispose();
    hillMesh.dispose();
    speedLinesMesh.dispose();
    puffInstanced.dispose();
    sparkleInstanced.dispose();
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return {
    scene,
    playerRig,
    roadMat,
    roadTex,
    grassTex,
    contactShadowMat,
    finishArchGroup,
    judgesStandGroup,
    judgeActors,
    spectatorCount: spectators.length,
    buntingFlagCount: poleFlagSlots.length + buntingPennantSlots.length,
    createObstacleMesh,
    createCollectibleMesh,
    updateJudgePaddleScore,
    updateScenery,
    updateTheme,
    spawnParticles,
    updateParticles,
    clearParticles,
    dispose,
  };
}
