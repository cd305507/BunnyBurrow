import * as THREE from 'three';
import {
  BunnyActionAnimKind,
  BunnyAppearance,
  EYE_COLORS,
  FUR_PALETTES,
  FishingPhase,
  SCARF_PALETTES,
} from './types';
import { createExtraBunnyCosmetics } from './bunnyExtraCosmetics';

export interface BunnyRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  nose: THREE.Mesh;
  leftEarPivot: THREE.Group;
  rightEarPivot: THREE.Group;
  tail: THREE.Mesh;
  leftFrontArm: THREE.Group;
  rightFrontArm: THREE.Group;
  leftBackLeg: THREE.Group;
  rightBackLeg: THREE.Group;
  scarfGroup: THREE.Group;
  contactShadow: THREE.Mesh;
  applyAppearance: (appearance: BunnyAppearance) => void;
  setWearingLifeVest: (visible: boolean) => void;
  triggerActionAnim: (kind: BunnyActionAnimKind) => void;
  triggerLandSquash: (strength: number) => void;
  updateAnimation: (params: {
    time: number;
    dt: number;
    speed: number;
    isSprinting: boolean;
    isGrounded: boolean;
    verticalVelocity: number;
    squeakTimer: number;
    isSwimming?: boolean;
    isBoating?: boolean;
    boatTilt?: number;
    fishing?: {
      phase: FishingPhase;
      charge: number;
      castWhip: number;
      tension: number;
      isReeling: boolean;
      thrashing: boolean;
    } | null;
  }) => void;
  dispose: () => void;
}

export interface CurvedBunnyEarOptions {
  side: -1 | 1;
  length: number;
  maxWidth: number;
  maxDepth: number;
  heightSegs?: number;
  radialSegs?: number;
  curveStrength?: number;
}

/**
 * Builds a pair of sculpted, organically curved 3D bunny ear BufferGeometries
 * (outer fur shell + nestled inner pink ear) that taper from a snug root,
 * swell softly through the mid-ear, arch gracefully outward with a gently
 * curled rounded tip, and cup slightly in front so they read as true bunny
 * ears instead of straight cylinders.
 */
export function createCurvedBunnyEarGeometries(options: CurvedBunnyEarOptions): {
  outerGeo: THREE.BufferGeometry;
  innerGeo: THREE.BufferGeometry;
} {
  const {
    side,
    length,
    maxWidth,
    maxDepth,
    heightSegs = 14,
    radialSegs = 14,
    curveStrength = 1.0,
  } = options;

  const evalSpine = (t: number) => {
    const cy = t * length;
    // Sweet, subtle bunny-ear arch (never straight hot-dog stiff, never wide dog-ear flare)
    const cx =
      side *
      length *
      curveStrength *
      (0.052 * Math.sin(t * Math.PI * 0.88));
    // Soft cozy back-sweep from the brow with a cute forward-nodding rounded tip
    const cz =
      length *
      curveStrength *
      (-0.05 * Math.sin(t * Math.PI * 0.86) + 0.045 * Math.pow(t, 2.1));
    return { cx, cy, cz };
  };

  const evalOuterProfile = (t: number) => {
    const sinPi = Math.sin(t * Math.PI);
    // Smooth dome exponent: snug at the root (0.38) and marshmallow-round at the tip (0.30)
    const capExp = 0.38 - 0.08 * t;
    const endCap = Math.pow(Math.max(0, sinPi), capExp);
    // Iconic cute plush bunny teardrop: pinched snug base -> plump upper-mid swell -> big soft rounded tip
    const bulb = 0.62 + 0.42 * Math.sin(Math.pow(t, 0.78) * Math.PI * 0.88);
    const rx = Math.max(0.0006, maxWidth * endCap * bulb);
    // Pillowy 3D volume from every angle (front, side, and behind!)
    const rz = Math.max(0.0006, maxDepth * endCap * (0.9 + 0.14 * Math.sin(t * Math.PI * 0.9)));
    return { rx, rz, sinPi };
  };

  const buildLatheShell = (
    rows: number,
    cols: number,
    samplePoint: (i: number, j: number, u: number, theta: number) => [number, number, number],
  ): THREE.BufferGeometry => {
    const vertCount = (rows + 1) * (cols + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];

    let pIdx = 0;
    let uvIdx = 0;
    for (let i = 0; i <= rows; i++) {
      const u = i / rows;
      for (let j = 0; j <= cols; j++) {
        const v = j / cols;
        const theta = v * Math.PI * 2;
        const [px, py, pz] = samplePoint(i, j, u, theta);
        positions[pIdx++] = px;
        positions[pIdx++] = py;
        positions[pIdx++] = pz;
        uvs[uvIdx++] = v;
        uvs[uvIdx++] = u;
      }
    }

    const stride = cols + 1;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = i * stride + j;
        const b = (i + 1) * stride + j;
        const c = (i + 1) * stride + (j + 1);
        const d = i * stride + (j + 1);
        // Outward CCW winding verified against (+Y) x (+Z) = +X at theta = 0
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  };

  const outerGeo = buildLatheShell(heightSegs, radialSegs, (_i, _j, t, theta) => {
    const { cx, cy, cz } = evalSpine(t);
    const { rx, rz, sinPi } = evalOuterProfile(t);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const lx = cosT * rx;
    // Plump pillowy back (-Z) with a softly cupped front (+Z) for the pink inner ear
    const frontCup = sinT > 0 ? 1 - 0.2 * sinT * sinPi : 1;
    const lz = sinT * rz * frontCup;
    return [cx + lx, cy, cz + lz];
  });

  const innerStart = 0.14;
  const innerEnd = 0.86;
  const innerRows = Math.max(8, Math.round(heightSegs * 0.75));
  const innerCols = Math.max(8, Math.round(radialSegs * 0.85));

  const innerGeo = buildLatheShell(innerRows, innerCols, (_i, _j, u, theta) => {
    const t = innerStart + u * (innerEnd - innerStart);
    const { cx, cy, cz } = evalSpine(t);
    const { rx, rz, sinPi } = evalOuterProfile(t);
    const uEnv = Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.44);
    const irx = Math.max(0.0005, rx * 0.62 * uEnv);
    const irz = Math.max(0.0005, rz * 0.24 * uEnv);
    const lx = Math.cos(theta) * irx;
    // Soft rosy inner ear nestled cleanly proud of the concave front hollow
    const lz = rz * (0.76 - 0.08 * sinPi) + Math.sin(theta) * irz;
    return [cx + lx, cy, cz + lz];
  });

  return { outerGeo, innerGeo };
}

function makeScarfPatternTexture(
  kind: 'knit_stripe' | 'polka_dot' | 'candy_cane' | 'tinsel_garland',
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  if (kind === 'knit_stripe') {
    const bands = ['#e8685a', '#f7cf54', '#58c97a', '#56b4e8', '#f5ede0'];
    const bandH = canvas.height / bands.length;
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * bandH, canvas.width, bandH + 1);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let x = 0; x < canvas.width; x += 12) {
        ctx.fillRect(x, i * bandH + 4, 6, 3);
      }
    });
  } else if (kind === 'candy_cane') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#d92638';
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 15, 0);
      ctx.lineTo(i + 143, 128);
      ctx.lineTo(i + 128, 128);
      ctx.closePath();
      ctx.fill();
    }
  } else if (kind === 'tinsel_garland') {
    ctx.fillStyle = '#196e3c';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        ctx.fillStyle = (x + y) % 32 === 0 ? '#ffd740' : '#ff5e78';
        ctx.beginPath();
        ctx.arc(x + 8, y + 8, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x + 6, y + 6, 2, 2);
      }
    }
  } else {
    ctx.fillStyle = '#d4487e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff5f8';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const cx = col * 32 + (row % 2 === 0 ? 10 : 26);
        const cy = row * 32 + 16;
        ctx.beginPath();
        ctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

function makeUglyXmasSweaterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  // Festive crimson knit base
  ctx.fillStyle = '#c81e30';
  ctx.fillRect(0, 0, 256, 128);
  // Pine-green center knit band
  ctx.fillStyle = '#1b6e3a';
  ctx.fillRect(0, 34, 256, 60);
  // Crisp white & gold Fair-Isle zigzags
  ctx.strokeStyle = '#fff8eb';
  ctx.lineWidth = 5;
  [26, 102].forEach((zy) => {
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 16) {
      ctx.lineTo(x, zy + ((x / 16) % 2 === 0 ? -7 : 7));
    }
    ctx.stroke();
  });
  // Mini golden pine trees + snowflakes around the sweater
  for (let x = 18; x < 256; x += 42) {
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath();
    ctx.moveTo(x, 42);
    ctx.lineTo(x + 11, 82);
    ctx.lineTo(x - 11, 82);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.arc(x, 60, 3, 0, Math.PI * 2);
    ctx.arc(x - 4, 73, 2.6, 0, Math.PI * 2);
    ctx.arc(x + 4, 71, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // White snowflakes in between
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x + 19, 58, 6, 2);
    ctx.fillRect(x + 21, 56, 2, 6);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeHanukkahSweaterTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  // Royal sapphire blue knit base
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 128);
  // Crisp snow-white & silver-blue center band
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 32, 256, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 26, 256, 6);
  ctx.fillRect(0, 96, 256, 6);
  // Silver diamond stitching along borders
  ctx.fillStyle = '#cbd5e1';
  for (let x = 8; x < 256; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x + 5, 18);
    ctx.lineTo(x, 24);
    ctx.lineTo(x - 5, 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, 104);
    ctx.lineTo(x + 5, 110);
    ctx.lineTo(x, 116);
    ctx.lineTo(x - 5, 110);
    ctx.closePath();
    ctx.fill();
  }
  // Alternating golden Menorahs & sparkling silver-white Stars of David
  for (let x = 28; x < 256; x += 64) {
    // Golden Menorah
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x, 82);
    ctx.lineTo(x, 46);
    ctx.moveTo(x - 8, 82);
    ctx.lineTo(x + 8, 82);
    ctx.stroke();
    [6, 11, 16].forEach((r) => {
      ctx.beginPath();
      ctx.arc(x, 54, r, 0, Math.PI);
      ctx.stroke();
    });
    // Tiny warm candle flames
    ctx.fillStyle = '#fef08a';
    [-16, -11, -6, 0, 6, 11, 16].forEach((ox) => {
      const fy = ox === 0 ? 43 : 51;
      ctx.beginPath();
      ctx.arc(x + ox, fy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    });
    // Six-pointed star beside each menorah
    const sx = x + 32;
    const sy = 64;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 11);
    ctx.lineTo(sx + 10, sy + 6);
    ctx.lineTo(sx - 10, sy + 6);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx, sy + 11);
    ctx.lineTo(sx + 10, sy - 6);
    ctx.lineTo(sx - 10, sy - 6);
    ctx.closePath();
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeKwanzaaKenteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  // Rich ebony woven base
  ctx.fillStyle = '#1c1917';
  ctx.fillRect(0, 0, 256, 128);
  // Traditional vibrant Kente bands: harvest gold, crimson red, forest green
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 14, 256, 14);
  ctx.fillRect(0, 100, 256, 14);
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 32, 256, 26);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 70, 256, 26);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 60, 256, 8);
  // Geometric Kente woven blocks & stepped chevrons
  for (let x = 0; x < 256; x += 32) {
    // Alternating vertical loom strips
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(x + 12, 14, 8, 100);
    // Stepped golden diamonds inside red & green bands
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x + 3, 38, 6, 14);
    ctx.fillRect(x + 23, 76, 6, 14);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(x + 22, 38, 7, 14);
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(x + 2, 76, 7, 14);
    // Crisp white/gold loom cross-stitches
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(x + 14, 20, 4, 4);
    ctx.fillRect(x + 14, 62, 4, 4);
    ctx.fillRect(x + 14, 104, 4, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function makeFestivalScarfTexture(kind: 'hanukkah' | 'kwanzaa'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  if (kind === 'hanukkah') {
    const stripes = ['#1d4ed8', '#f8fafc', '#3b82f6', '#cbd5e1'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = stripes[i % stripes.length];
      ctx.fillRect(0, i * 16, 128, 16);
    }
    ctx.fillStyle = '#fbbf24';
    for (let x = 16; x < 128; x += 32) {
      ctx.fillRect(x - 3, 21, 6, 6);
      ctx.fillRect(x - 3, 85, 6, 6);
    }
  } else {
    const stripes = ['#b91c1c', '#1c1917', '#15803d', '#eab308'];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = stripes[i % stripes.length];
      ctx.fillRect(0, i * 16, 128, 16);
    }
    ctx.fillStyle = '#1c1917';
    for (let x = 8; x < 128; x += 24) {
      ctx.fillRect(x, 48, 8, 16);
      ctx.fillRect(x + 8, 112, 8, 16);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1.5);
  return tex;
}

function makeWickerTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#cfa062';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 16) {
      const off = (y / 8) % 2 === 0 ? 0 : 8;
      ctx.fillStyle = '#b48042';
      ctx.fillRect((x + off) % 64, y, 10, 6);
      ctx.fillStyle = '#e5bd82';
      ctx.fillRect((x + off + 10) % 64, y + 1, 5, 5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createBunnyRig(
  initialAppearance: BunnyAppearance,
  contactShadowMat: THREE.MeshBasicMaterial,
  furTex?: THREE.Texture,
): BunnyRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Plush animated-film fur materials (soft velvet sheen + micro-fiber grain)
  const furMat = new THREE.MeshPhysicalMaterial({
    color: FUR_PALETTES[initialAppearance.furColor].primary,
    map: furTex ?? null,
    bumpMap: furTex ?? null,
    bumpScale: 0.012,
    roughness: 0.86,
    metalness: 0.0,
    sheen: 1.0,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xfff4e2),
  });

  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: FUR_PALETTES[initialAppearance.furColor].belly,
    map: furTex ?? null,
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.9,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xfffaf0),
  });

  const innerEarMat = new THREE.MeshPhysicalMaterial({
    color: FUR_PALETTES[initialAppearance.furColor].innerEar,
    roughness: 0.68,
    metalness: 0.0,
    sheen: 0.65,
    sheenColor: new THREE.Color(0xffdeda),
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf49ba4,
    roughness: 0.85,
    metalness: 0.0,
    transparent: true,
    opacity: 0.62,
  });

  const noseMat = new THREE.MeshPhysicalMaterial({
    color: 0xf28794,
    roughness: 0.28,
    metalness: 0.04,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
  });

  const irisMat = new THREE.MeshPhysicalMaterial({
    color: EYE_COLORS[initialAppearance.eyeColor ?? 'espresso'].hex,
    roughness: 0.08,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const eyeHighlightMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
  });

  const scarfMat = new THREE.MeshPhysicalMaterial({
    color: 0x3d9956,
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xdaf5dd),
  });

  const scarfStripeMat = new THREE.MeshStandardMaterial({
    color: 0xa6e08b,
    roughness: 0.82,
    metalness: 0.0,
  });

  const packCanvasMat = new THREE.MeshStandardMaterial({
    color: 0x7d8858,
    roughness: 0.88,
    metalness: 0.0,
  });

  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x8f5932,
    roughness: 0.62,
    metalness: 0.04,
  });

  const bedrollMat = new THREE.MeshStandardMaterial({
    color: 0xd9cdb3,
    roughness: 0.9,
    metalness: 0.0,
  });

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe6be56,
    roughness: 0.26,
    metalness: 0.82,
  });

  const strawMat = new THREE.MeshStandardMaterial({
    color: 0xefd081,
    roughness: 0.86,
  });
  const beretMat = new THREE.MeshStandardMaterial({
    color: 0xcf4a64,
    roughness: 0.84,
  });
  const bandanaMat = new THREE.MeshStandardMaterial({
    color: 0x3c89c9,
    roughness: 0.8,
  });
  const flowerCrownPetalMat1 = new THREE.MeshStandardMaterial({
    color: 0xff9ec2,
    roughness: 0.55,
  });
  const flowerCrownPetalMat2 = new THREE.MeshStandardMaterial({
    color: 0xffe266,
    roughness: 0.5,
  });
  const flowerCrownLeafMat = new THREE.MeshStandardMaterial({
    color: 0x4db85c,
    roughness: 0.75,
  });
  const acornCapMat = new THREE.MeshStandardMaterial({
    color: 0x7e4e2a,
    roughness: 0.88,
  });
  const acornBodyMat = new THREE.MeshStandardMaterial({
    color: 0xb98249,
    roughness: 0.78,
  });

  // New Costume Materials & Procedural Textures
  const knitStripeTex = makeScarfPatternTexture('knit_stripe');
  const polkaDotTex = makeScarfPatternTexture('polka_dot');
  const candyCaneTex = makeScarfPatternTexture('candy_cane');
  const tinselGarlandTex = makeScarfPatternTexture('tinsel_garland');
  const hanukkahScarfTex = makeFestivalScarfTexture('hanukkah');
  const kwanzaaScarfTex = makeFestivalScarfTexture('kwanzaa');
  const uglyXmasTex = makeUglyXmasSweaterTexture();
  const hanukkahSweaterTex = makeHanukkahSweaterTexture();
  const kwanzaaKenteTex = makeKwanzaaKenteTexture();
  const wickerTex = makeWickerTexture();

  const holidayRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xd42235,
    roughness: 0.52,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xffb3bd),
  });
  const holidayPineMat = new THREE.MeshStandardMaterial({
    color: 0x1b7a3d,
    roughness: 0.74,
  });
  const holidaySnowMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.88,
    sheen: 0.9,
    sheenColor: new THREE.Color(0xeef8ff),
  });
  const holidayFrostMat = new THREE.MeshPhysicalMaterial({
    color: 0x73c9f5,
    emissive: 0x2a88c9,
    emissiveIntensity: 0.3,
    roughness: 0.18,
    metalness: 0.2,
    clearcoat: 1.0,
  });
  const uglyXmasMat = new THREE.MeshStandardMaterial({
    map: uglyXmasTex,
    roughness: 0.72,
  });
  const hanukkahSweaterMat = new THREE.MeshStandardMaterial({
    map: hanukkahSweaterTex,
    roughness: 0.68,
  });
  const hanukkahBlueMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.48,
    sheen: 0.8,
    sheenColor: new THREE.Color(0x93c5fd),
  });
  const hanukkahSilverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.62,
  });
  const kwanzaaKenteMat = new THREE.MeshStandardMaterial({
    map: kwanzaaKenteTex,
    roughness: 0.68,
  });
  const kwanzaaEbonyMat = new THREE.MeshStandardMaterial({
    color: 0x1c1917,
    roughness: 0.76,
  });
  const cardiganMat = new THREE.MeshStandardMaterial({ color: 0xe6cda6, roughness: 0.85 });
  const denimMat = new THREE.MeshStandardMaterial({ color: 0x3b6ea5, roughness: 0.82 });
  const parkaMat = new THREE.MeshStandardMaterial({ color: 0x5aa6dc, roughness: 0.65 });
  const cloakMat = new THREE.MeshPhysicalMaterial({
    color: 0x392f85,
    roughness: 0.62,
    sheen: 0.9,
    sheenColor: new THREE.Color(0x9d90ff),
  });
  const anglerMat = new THREE.MeshStandardMaterial({ color: 0x8f875e, roughness: 0.86 });
  const sparkleMatGold = new THREE.MeshStandardMaterial({
    color: 0xffe45e,
    emissive: 0xffb703,
    emissiveIntensity: 0.85,
    roughness: 0.15,
    metalness: 0.8,
  });
  const sparkleMatRed = new THREE.MeshStandardMaterial({
    color: 0xff4d6d,
    emissive: 0xd90429,
    emissiveIntensity: 0.75,
    roughness: 0.18,
    metalness: 0.65,
  });
  const sparkleMatMint = new THREE.MeshStandardMaterial({
    color: 0x52f29b,
    emissive: 0x16a34a,
    emissiveIntensity: 0.72,
    roughness: 0.18,
    metalness: 0.65,
  });

  const wizardFabricMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b3582,
    roughness: 0.72,
    sheen: 0.85,
    sheenColor: new THREE.Color(0x9b92f5),
  });
  const wizardGoldMat = new THREE.MeshStandardMaterial({
    color: 0xfad24b,
    emissive: 0xc98a12,
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.65,
  });
  const mushHatRedMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc444c,
    roughness: 0.42,
    clearcoat: 0.35,
  });
  const mushHatGillMat = new THREE.MeshStandardMaterial({
    color: 0xf7ecd7,
    roughness: 0.84,
  });
  const bowRibbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xeb5b85,
    roughness: 0.45,
    sheen: 0.7,
    sheenColor: new THREE.Color(0xffcadb),
  });
  const earmuffFluffMat = new THREE.MeshPhysicalMaterial({
    color: 0xfff7fa,
    roughness: 0.9,
    sheen: 1.0,
    sheenColor: new THREE.Color(0xe6f2ff),
  });
  const earmuffBandMat = new THREE.MeshStandardMaterial({
    color: 0x89a8f0,
    roughness: 0.55,
  });
  const wickerMat = new THREE.MeshStandardMaterial({
    map: wickerTex,
    roughness: 0.82,
  });
  const ginghamMat = new THREE.MeshStandardMaterial({
    color: 0xe6535c,
    roughness: 0.78,
  });
  const leafPackMat = new THREE.MeshPhysicalMaterial({
    color: 0x3da854,
    roughness: 0.55,
    clearcoat: 0.25,
  });
  const leafPackLightMat = new THREE.MeshStandardMaterial({
    color: 0x74d168,
    roughness: 0.6,
  });
  const glassLensClearMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff5ff,
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.42,
    clearcoat: 1.0,
  });
  const starShadeLensMat = new THREE.MeshPhysicalMaterial({
    color: 0x452d80,
    roughness: 0.1,
    metalness: 0.25,
    clearcoat: 1.0,
  });
  const heartLensMat = new THREE.MeshPhysicalMaterial({
    color: 0xff70a6,
    roughness: 0.14,
    metalness: 0.1,
    transparent: true,
    opacity: 0.78,
    clearcoat: 1.0,
  });

  // Ground contact shadow (pinned to root at y=0.02)
  const shadowGeo = new THREE.PlaneGeometry(1.22, 1.22);
  const contactShadow = new THREE.Mesh(shadowGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  // 1. Primary Silhouette: Smooth Plump Torso
  const torsoGeo = new THREE.SphereGeometry(0.365, 28, 22);
  torsoGeo.scale(0.96, 1.18, 1.08);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.set(0, 0.52, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // 2. Plush Belly Fluff Patch
  const bellyGeo = new THREE.SphereGeometry(0.275, 22, 18);
  bellyGeo.scale(0.86, 1.05, 0.66);
  const belly = new THREE.Mesh(bellyGeo, bellyMat);
  belly.position.set(0, 0.5, 0.21);
  bodyPivot.add(belly);

  // 2b. Tiny Boating Life Vest (orange quilted buoyant vest with reflective cream stripes & navy straps)
  const lifeVestOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xff6b1a,
    roughness: 0.42,
    metalness: 0.04,
  });
  const lifeVestNavyMat = new THREE.MeshStandardMaterial({
    color: 0x1e3a5f,
    roughness: 0.65,
  });
  const lifeVestCreamMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    roughness: 0.45,
  });
  const lifeVestGroup = new THREE.Group();
  lifeVestGroup.position.set(0, 0.54, 0.0);
  const vestTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.375, 0.44, 20), lifeVestOrangeMat);
  vestTorso.scale.set(1.02, 1.0, 1.06);
  vestTorso.castShadow = true;
  const vestCollar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.075, 10, 22), lifeVestOrangeMat);
  vestCollar.rotation.x = Math.PI / 2;
  vestCollar.position.set(0, 0.21, -0.04);
  const vestFrontStripL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.08), lifeVestCreamMat);
  vestFrontStripL.position.set(-0.14, 0.0, 0.355);
  const vestFrontStripR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.08), lifeVestCreamMat);
  vestFrontStripR.position.set(0.14, 0.0, 0.355);
  const vestBelt1 = new THREE.Mesh(new THREE.TorusGeometry(0.372, 0.025, 8, 24), lifeVestNavyMat);
  vestBelt1.rotation.x = Math.PI / 2;
  vestBelt1.position.y = -0.09;
  const vestBelt2 = new THREE.Mesh(new THREE.TorusGeometry(0.362, 0.025, 8, 24), lifeVestNavyMat);
  vestBelt2.rotation.x = Math.PI / 2;
  vestBelt2.position.y = 0.06;
  const vestBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.05), brassMat);
  vestBuckle.position.set(0, -0.09, 0.385);
  lifeVestGroup.add(vestTorso, vestCollar, vestFrontStripL, vestFrontStripR, vestBelt1, vestBelt2, vestBuckle);
  lifeVestGroup.visible = false;
  bodyPivot.add(lifeVestGroup);

  // 2c. Personalized & Holiday Torso Outfits (Sweaters, Overalls, Parka, Velvet Cloak)
  const outfitUglyXmasGroup = new THREE.Group();
  outfitUglyXmasGroup.position.set(0, 0.53, 0);
  const xmasBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.382, 24, 18, 0, Math.PI * 2, Math.PI * 0.16, Math.PI * 0.66),
    uglyXmasMat,
  );
  xmasBody.scale.set(0.99, 1.15, 1.09);
  const xmasCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 22), holidayPineMat);
  xmasCollar.rotation.x = Math.PI / 2;
  xmasCollar.position.y = 0.27;
  const xmasHem = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.044, 8, 24), holidayPineMat);
  xmasHem.rotation.x = Math.PI / 2;
  xmasHem.position.y = -0.17;
  outfitUglyXmasGroup.add(xmasBody, xmasCollar, xmasHem);
  // Sparkly twinkling 3D ornament sequins stitched onto the sweater!
  const sweaterSparkles: THREE.Mesh[] = [];
  const seqGeo = new THREE.OctahedronGeometry(0.032, 0);
  const seqMats = [sparkleMatGold, sparkleMatRed, sparkleMatMint];
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    const rowY = s % 2 === 0 ? 0.08 : -0.05;
    const seq = new THREE.Mesh(seqGeo, seqMats[s % 3]);
    seq.position.set(Math.sin(a) * 0.375, rowY, Math.cos(a) * 0.415);
    outfitUglyXmasGroup.add(seq);
    sweaterSparkles.push(seq);
  }
  outfitUglyXmasGroup.visible = false;
  bodyPivot.add(outfitUglyXmasGroup);

  const outfitCardiganGroup = new THREE.Group();
  outfitCardiganGroup.position.set(0, 0.53, 0);
  const cardBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.378, 22, 16, 0, Math.PI * 2, Math.PI * 0.18, Math.PI * 0.64),
    cardiganMat,
  );
  cardBody.scale.set(0.99, 1.15, 1.08);
  const cardTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.42, 0.08), leatherMat);
  cardTrimL.position.set(-0.07, 0.03, 0.38);
  const cardTrimR = cardTrimL.clone();
  cardTrimR.position.x = 0.07;
  outfitCardiganGroup.add(cardBody, cardTrimL, cardTrimR);
  [0.14, 0.02, -0.1].forEach((by) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), leatherMat);
    btn.position.set(0, by, 0.41);
    outfitCardiganGroup.add(btn);
  });
  outfitCardiganGroup.visible = false;
  bodyPivot.add(outfitCardiganGroup);

  const outfitOverallsGroup = new THREE.Group();
  outfitOverallsGroup.position.set(0, 0.47, 0);
  const ovPants = new THREE.Mesh(
    new THREE.CylinderGeometry(0.355, 0.38, 0.34, 20),
    denimMat,
  );
  ovPants.scale.set(1.01, 1.0, 1.08);
  ovPants.position.y = -0.04;
  const ovBib = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.14), denimMat);
  ovBib.position.set(0, 0.16, 0.34);
  [-0.14, 0.14].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.44), denimMat);
    strap.position.set(sx, 0.24, 0.06);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), brassMat);
    btn.position.set(sx, 0.24, 0.415);
    outfitOverallsGroup.add(strap, btn);
  });
  outfitOverallsGroup.add(ovPants, ovBib);
  outfitOverallsGroup.visible = false;
  bodyPivot.add(outfitOverallsGroup);

  const outfitParkaGroup = new THREE.Group();
  outfitParkaGroup.position.set(0, 0.53, 0);
  const parkaBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.388, 22, 16, 0, Math.PI * 2, Math.PI * 0.16, Math.PI * 0.66),
    parkaMat,
  );
  parkaBody.scale.set(1.01, 1.15, 1.1);
  const parkaCollar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.065, 10, 22), holidaySnowMat);
  parkaCollar.rotation.x = Math.PI / 2;
  parkaCollar.position.y = 0.28;
  const parkaHem = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.06, 10, 24), holidaySnowMat);
  parkaHem.rotation.x = Math.PI / 2;
  parkaHem.position.y = -0.18;
  outfitParkaGroup.add(parkaBody, parkaCollar, parkaHem);
  outfitParkaGroup.visible = false;
  bodyPivot.add(outfitParkaGroup);

  const outfitCloakGroup = new THREE.Group();
  outfitCloakGroup.position.set(0, 0.58, -0.06);
  const cloakCape = new THREE.Mesh(
    new THREE.ConeGeometry(0.47, 0.72, 18, 1, true, Math.PI * 0.45, Math.PI * 1.1),
    cloakMat,
  );
  cloakCape.position.set(0, -0.06, -0.06);
  const cloakClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), sparkleMatGold);
  cloakClasp.position.set(0, 0.22, 0.34);
  const cloakCollar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.036, 8, 22), wizardGoldMat);
  cloakCollar.rotation.x = Math.PI / 2;
  cloakCollar.position.set(0, 0.24, 0.06);
  outfitCloakGroup.add(cloakCape, cloakClasp, cloakCollar);
  outfitCloakGroup.visible = false;
  bodyPivot.add(outfitCloakGroup);

  // Hanukkah Festival Sweater (sapphire knit with menorah & Star of David pattern + silver trim)
  const outfitHanukkahGroup = new THREE.Group();
  outfitHanukkahGroup.position.set(0, 0.53, 0);
  const hanBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.382, 24, 18, 0, Math.PI * 2, Math.PI * 0.16, Math.PI * 0.66),
    hanukkahSweaterMat,
  );
  hanBody.scale.set(0.99, 1.15, 1.09);
  const hanCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 22), holidaySnowMat);
  hanCollar.rotation.x = Math.PI / 2;
  hanCollar.position.y = 0.27;
  const hanHem = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.044, 8, 24), holidaySnowMat);
  hanHem.rotation.x = Math.PI / 2;
  hanHem.position.y = -0.17;
  const hanStarBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), sparkleMatGold);
  hanStarBrooch.position.set(0, 0.16, 0.39);
  outfitHanukkahGroup.add(hanBody, hanCollar, hanHem, hanStarBrooch);
  outfitHanukkahGroup.visible = false;
  bodyPivot.add(outfitHanukkahGroup);

  // Kwanzaa Kente Festive Tunic (woven red/black/green/gold Kente cloth with gold embroidered trim)
  const outfitKwanzaaGroup = new THREE.Group();
  outfitKwanzaaGroup.position.set(0, 0.53, 0);
  const kwBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.383, 24, 18, 0, Math.PI * 2, Math.PI * 0.16, Math.PI * 0.68),
    kwanzaaKenteMat,
  );
  kwBody.scale.set(0.99, 1.15, 1.09);
  const kwCollar = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.04, 8, 22), sparkleMatGold);
  kwCollar.rotation.x = Math.PI / 2;
  kwCollar.position.y = 0.27;
  const kwHem = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.042, 8, 24), kwanzaaEbonyMat);
  kwHem.rotation.x = Math.PI / 2;
  kwHem.position.y = -0.18;
  const kwPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.3, 0.06), sparkleMatGold);
  kwPlacket.position.set(0, 0.09, 0.385);
  outfitKwanzaaGroup.add(kwBody, kwCollar, kwHem, kwPlacket);
  outfitKwanzaaGroup.visible = false;
  bodyPivot.add(outfitKwanzaaGroup);

  // Grand Hare Lodge Alpine Coat (unlocked by finding all 8 Lodge Keepsakes!)
  const outfitLodgeAlpineGroup = new THREE.Group();
  outfitLodgeAlpineGroup.position.set(0, 0.53, 0);
  const lodgeCoatMat = new THREE.MeshStandardMaterial({
    color: 0x24563c,
    roughness: 0.72,
    metalness: 0.05,
  });
  const lodgeTrimRedMat = new THREE.MeshStandardMaterial({
    color: 0xa62c34,
    roughness: 0.68,
  });
  const lodgeBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.388, 22, 16, 0, Math.PI * 2, Math.PI * 0.16, Math.PI * 0.68),
    lodgeCoatMat,
  );
  lodgeBody.scale.set(1.01, 1.16, 1.1);
  const lodgeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.064, 10, 22), holidaySnowMat);
  lodgeCollar.rotation.x = Math.PI / 2;
  lodgeCollar.position.y = 0.28;
  const lodgeBelt = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.044, 8, 24), lodgeTrimRedMat);
  lodgeBelt.rotation.x = Math.PI / 2;
  lodgeBelt.position.y = -0.05;
  const lodgeHem = new THREE.Mesh(new THREE.TorusGeometry(0.362, 0.054, 10, 24), holidaySnowMat);
  lodgeHem.rotation.x = Math.PI / 2;
  lodgeHem.position.y = -0.19;
  const lodgeCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.058, 0), sparkleMatGold);
  lodgeCrest.position.set(0, 0.14, 0.4);
  const lodgePlacket = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.05), lodgeTrimRedMat);
  lodgePlacket.position.set(0, 0.04, 0.385);
  outfitLodgeAlpineGroup.add(lodgeBody, lodgeCollar, lodgeBelt, lodgeHem, lodgePlacket, lodgeCrest);
  outfitLodgeAlpineGroup.visible = false;
  bodyPivot.add(outfitLodgeAlpineGroup);

  // 3. Customizable Explorer / Toadstool / Honeybee Backpack + Hip Satchel
  const packGroup = new THREE.Group();
  packGroup.position.set(0, 0.56, -0.29);
  packGroup.rotation.x = 0.12;

  const packBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 18, 14),
    packCanvasMat,
  );
  packBody.scale.set(1.05, 1.12, 0.72);
  packBody.castShadow = true;
  packGroup.add(packBody);

  const packFlap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    leatherMat,
  );
  packFlap.scale.set(1.05, 0.85, 0.76);
  packFlap.position.set(0, 0.07, -0.02);
  packGroup.add(packFlap);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.03), brassMat);
  buckle.position.set(0, 0.01, -0.155);
  packGroup.add(buckle);

  const bedroll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.072, 0.36, 14),
    bedrollMat,
  );
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.22, 0.01);
  bedroll.castShadow = true;
  packGroup.add(bedroll);

  const packSpotGeo = new THREE.SphereGeometry(0.04, 10, 8);
  const packSpotsGroup = new THREE.Group();
  [
    [-0.08, 0.12, -0.13],
    [0.09, 0.09, -0.14],
    [0.0, 0.18, -0.09],
  ].forEach(([sx, sy, sz]) => {
    const sp = new THREE.Mesh(packSpotGeo, eyeHighlightMat);
    sp.position.set(sx, sy, sz);
    packSpotsGroup.add(sp);
  });
  packGroup.add(packSpotsGroup);

  [-0.1, 0.1].forEach((sx) => {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.076, 0.012, 6, 14),
      leatherMat,
    );
    strap.rotation.y = Math.PI / 2;
    strap.position.set(sx, 0.22, 0.01);
    packGroup.add(strap);
  });
  bodyPivot.add(packGroup);

  // Hip leather satchel pouch
  const satchelGroup = new THREE.Group();
  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.1), leatherMat);
  satchel.position.set(-0.29, 0.42, 0.08);
  satchel.rotation.set(0.08, -0.35, 0.18);
  satchel.castShadow = true;
  const satchelClasp = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), brassMat);
  satchelClasp.position.set(-0.34, 0.42, 0.11);
  satchelGroup.add(satchel, satchelClasp);
  bodyPivot.add(satchelGroup);

  // 3b. Woven Picnic Basket Pack
  const picnicBasketGroup = new THREE.Group();
  picnicBasketGroup.position.set(0, 0.54, -0.31);
  picnicBasketGroup.rotation.x = 0.12;
  const basketBase = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.28), wickerMat);
  basketBase.castShadow = true;
  const basketLid = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.31), wickerMat);
  basketLid.position.set(0, 0.16, 0);
  const basketCloth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.295), ginghamMat);
  basketCloth.position.set(0, 0.13, 0);
  const basketHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.022, 8, 18, Math.PI),
    leatherMat,
  );
  basketHandle.position.set(0, 0.17, 0);
  picnicBasketGroup.add(basketBase, basketLid, basketCloth, basketHandle);
  bodyPivot.add(picnicBasketGroup);

  // 3c. Clover Leaf Backpack
  const leafPackGroup = new THREE.Group();
  leafPackGroup.position.set(0, 0.56, -0.29);
  leafPackGroup.rotation.x = 0.1;
  const leafGeo = new THREE.SphereGeometry(0.18, 16, 12);
  leafGeo.scale(1.05, 1.35, 0.38);
  const centerLeaf = new THREE.Mesh(leafGeo, leafPackMat);
  centerLeaf.position.set(0, 0.04, -0.04);
  centerLeaf.castShadow = true;
  const leftLeaf = new THREE.Mesh(leafGeo, leafPackLightMat);
  leftLeaf.scale.setScalar(0.8);
  leftLeaf.position.set(-0.14, -0.03, -0.02);
  leftLeaf.rotation.z = 0.48;
  const rightLeaf = new THREE.Mesh(leafGeo, leafPackLightMat);
  rightLeaf.scale.setScalar(0.8);
  rightLeaf.position.set(0.14, -0.03, -0.02);
  rightLeaf.rotation.z = -0.48;
  const leafStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.22, 8), leafPackMat);
  leafStem.position.set(0, 0.24, -0.03);
  leafStem.rotation.z = 0.2;
  const dewDrop = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), glassLensClearMat);
  dewDrop.position.set(0.06, 0.08, -0.11);
  leafPackGroup.add(centerLeaf, leftLeaf, rightLeaf, leafStem, dewDrop);
  bodyPivot.add(leafPackGroup);

  // 3d. Holiday Gift Box Backpack (wrapped crimson box + golden ribbon bow!)
  const giftBoxPackGroup = new THREE.Group();
  giftBoxPackGroup.position.set(0, 0.56, -0.32);
  giftBoxPackGroup.rotation.x = 0.1;
  const gBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.26), holidayRedMat);
  gBox.castShadow = true;
  const gRib1 = new THREE.Mesh(new THREE.BoxGeometry(0.375, 0.07, 0.275), sparkleMatGold);
  const gRib2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.355, 0.275), sparkleMatGold);
  const gBowL = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), sparkleMatGold);
  gBowL.scale.set(1.2, 0.7, 0.7);
  gBowL.position.set(-0.07, 0.2, 0);
  const gBowR = gBowL.clone();
  gBowR.position.x = 0.07;
  giftBoxPackGroup.add(gBox, gRib1, gRib2, gBowL, gBowR);
  giftBoxPackGroup.visible = false;
  bodyPivot.add(giftBoxPackGroup);

  // 3e. Angler's Fishing Creel Pack
  const creelPackGroup = new THREE.Group();
  creelPackGroup.position.set(0, 0.54, -0.3);
  creelPackGroup.rotation.x = 0.12;
  const creelBody = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.34, 14), wickerMat);
  creelBody.scale.set(1.25, 1, 0.72);
  creelBody.castShadow = true;
  const creelLid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 14), leatherMat);
  creelLid.scale.set(1.26, 1, 0.74);
  creelLid.position.y = 0.17;
  const creelBobber = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), holidayRedMat);
  creelBobber.position.set(0.14, 0.06, -0.14);
  creelPackGroup.add(creelBody, creelLid, creelBobber);
  creelPackGroup.visible = false;
  bodyPivot.add(creelPackGroup);

  // 4. Cozy Knit Scarf Accessory
  const scarfGroup = new THREE.Group();
  scarfGroup.position.set(0, 0.82, 0.02);
  const scarfRing = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.068, 14, 28), scarfMat);
  scarfRing.rotation.x = Math.PI / 2 + 0.1;
  scarfRing.castShadow = true;
  scarfGroup.add(scarfRing);

  const scarfWrap = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.032, 10, 24), scarfStripeMat);
  scarfWrap.rotation.x = Math.PI / 2 + 0.14;
  scarfWrap.position.y = -0.02;
  scarfGroup.add(scarfWrap);

  const scarfTail1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 8, 10), scarfMat);
  scarfTail1.scale.set(1.05, 1.0, 0.55);
  scarfTail1.position.set(0.14, -0.14, 0.19);
  scarfTail1.rotation.set(-0.25, 0, -0.22);
  scarfTail1.castShadow = true;
  scarfGroup.add(scarfTail1);

  const scarfAccent = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.045, 0.06), scarfStripeMat);
  scarfAccent.position.set(0.17, -0.23, 0.21);
  scarfAccent.rotation.set(-0.25, 0, -0.22);
  scarfGroup.add(scarfAccent);
  bodyPivot.add(scarfGroup);

  // 5. Head Group (High-Res Smooth Silhouette + Warm Blush)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.03, 0.07);
  bodyPivot.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.32, 28, 22);
  headGeo.scale(1.07, 0.96, 1.02);
  const headMesh = new THREE.Mesh(headGeo, furMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // Plump cheeks + soft rosy blush
  const cheekGeo = new THREE.SphereGeometry(0.14, 16, 14);
  const blushGeo = new THREE.SphereGeometry(0.082, 14, 12);
  blushGeo.scale(1.15, 0.72, 0.45);
  [-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(cheekGeo, bellyMat);
    cheek.position.set(side * 0.18, -0.07, 0.2);
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(side * 0.215, -0.045, 0.245);
    blush.rotation.y = side * 0.45;
    headGroup.add(cheek, blush);
  });

  // Soft Muzzle & Twitching Pink Nose
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 14), bellyMat);
  snout.scale.set(1.15, 0.84, 0.9);
  snout.position.set(0, -0.055, 0.275);
  headGroup.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.054, 14, 12), noseMat);
  nose.scale.set(1.25, 0.82, 0.85);
  nose.position.set(0, -0.01, 0.348);
  headGroup.add(nose);

  // Large Expressive Animated-Film Eyes + Dual Catchlights
  const eyeGeo = new THREE.SphereGeometry(0.062, 18, 16);
  const mainGlintGeo = new THREE.SphereGeometry(0.02, 10, 10);
  const subGlintGeo = new THREE.SphereGeometry(0.01, 8, 8);
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(eyeGeo, irisMat);
    eye.scale.set(0.95, 1.08, 0.85);
    eye.position.set(side * 0.145, 0.058, 0.262);
    const mainGlint = new THREE.Mesh(mainGlintGeo, eyeHighlightMat);
    mainGlint.position.set(side * 0.145 + 0.018, 0.082, 0.308);
    const subGlint = new THREE.Mesh(subGlintGeo, eyeHighlightMat);
    subGlint.position.set(side * 0.145 - 0.015, 0.036, 0.304);
    headGroup.add(eye, mainGlint, subGlint);
  });

  // 5b. Bunny Hats & Headwear Accessories
  const hatStrawGroup = new THREE.Group();
  const strawBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.04, 24), strawMat);
  strawBrim.position.set(0, 0.27, 0);
  const strawCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.24, 0.16, 20), strawMat);
  strawCrown.position.set(0, 0.36, 0);
  const strawRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.045, 20), beretMat);
  strawRibbon.position.set(0, 0.3, 0);
  hatStrawGroup.add(strawBrim, strawCrown, strawRibbon);
  hatStrawGroup.rotation.x = -0.1;
  headGroup.add(hatStrawGroup);

  const hatBeretGroup = new THREE.Group();
  const beretMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), beretMat);
  beretMesh.scale.set(1.15, 0.46, 1.12);
  beretMesh.position.set(0.05, 0.31, -0.02);
  beretMesh.rotation.z = -0.24;
  const beretStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 8), beretMat);
  beretStem.position.set(0.08, 0.42, -0.02);
  hatBeretGroup.add(beretMesh, beretStem);
  headGroup.add(hatBeretGroup);

  const hatFlowerCrown = new THREE.Group();
  const crownVine = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.028, 8, 24), flowerCrownLeafMat);
  crownVine.rotation.x = Math.PI / 2 + 0.08;
  crownVine.position.set(0, 0.245, 0.02);
  hatFlowerCrown.add(crownVine);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      i % 2 === 0 ? flowerCrownPetalMat1 : flowerCrownPetalMat2,
    );
    fl.scale.set(1.1, 0.72, 1.1);
    fl.position.set(Math.cos(a) * 0.25, 0.26 - Math.sin(a) * 0.01, Math.sin(a) * 0.24 + 0.02);
    hatFlowerCrown.add(fl);
  }
  headGroup.add(hatFlowerCrown);

  const hatBandana = new THREE.Group();
  const bandRing = new THREE.Mesh(new THREE.TorusGeometry(0.295, 0.042, 10, 26), bandanaMat);
  bandRing.rotation.x = Math.PI / 2 + 0.16;
  bandRing.position.set(0, 0.18, 0.01);
  const bandKnot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bandanaMat);
  bandKnot.position.set(-0.23, 0.17, -0.18);
  hatBandana.add(bandRing, bandKnot);
  headGroup.add(hatBandana);

  const hatAcornCap = new THREE.Group();
  const acornDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    acornCapMat,
  );
  acornDome.position.set(0, 0.2, 0);
  const acornRim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.04, 10, 24), acornBodyMat);
  acornRim.rotation.x = Math.PI / 2;
  acornRim.position.set(0, 0.21, 0);
  const acornStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.1, 8), acornCapMat);
  acornStem.position.set(0.01, 0.48, -0.02);
  acornStem.rotation.z = -0.2;
  const acornLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), flowerCrownLeafMat);
  acornLeaf.scale.set(1.35, 0.28, 0.75);
  acornLeaf.position.set(0.09, 0.44, 0.02);
  acornLeaf.rotation.set(0.15, 0.2, -0.35);
  hatAcornCap.add(acornDome, acornRim, acornStem, acornLeaf);
  hatAcornCap.rotation.x = -0.12;
  headGroup.add(hatAcornCap);

  // Starlight Wizard Hat
  const hatWizardGroup = new THREE.Group();
  const wizBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.43, 0.038, 24), wizardFabricMat);
  wizBrim.position.set(0, 0.27, 0);
  const wizCone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 20), wizardFabricMat);
  wizCone.position.set(0, 0.55, -0.03);
  wizCone.rotation.x = -0.16;
  const wizBand = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.028, 10, 24), wizardGoldMat);
  wizBand.rotation.x = Math.PI / 2;
  wizBand.position.set(0, 0.305, 0);
  const wizStarGeo = new THREE.OctahedronGeometry(0.042, 0);
  [
    [0.0, 0.45, 0.17],
    [-0.14, 0.38, 0.12],
    [0.14, 0.52, 0.08],
  ].forEach(([sx, sy, sz]) => {
    const star = new THREE.Mesh(wizStarGeo, wizardGoldMat);
    star.position.set(sx, sy, sz);
    hatWizardGroup.add(star);
  });
  hatWizardGroup.add(wizBrim, wizCone, wizBand);
  hatWizardGroup.rotation.x = -0.08;
  headGroup.add(hatWizardGroup);

  // Spotted Toadstool Hat
  const hatMushroomGroup = new THREE.Group();
  const mushDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.38, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    mushHatRedMat,
  );
  mushDome.scale.set(1.06, 0.78, 1.06);
  mushDome.position.set(0, 0.23, 0);
  const mushUnder = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.06, 20), mushHatGillMat);
  mushUnder.position.set(0, 0.24, 0);
  const mushSpotGeo = new THREE.SphereGeometry(0.055, 10, 8);
  [
    [0.18, 0.43, 0.16],
    [-0.2, 0.4, 0.14],
    [0.02, 0.51, 0.04],
    [-0.12, 0.44, -0.18],
    [0.16, 0.42, -0.15],
  ].forEach(([sx, sy, sz]) => {
    const sp = new THREE.Mesh(mushSpotGeo, eyeHighlightMat);
    sp.scale.set(1, 0.6, 1);
    sp.position.set(sx, sy, sz);
    hatMushroomGroup.add(sp);
  });
  hatMushroomGroup.add(mushDome, mushUnder);
  hatMushroomGroup.rotation.x = -0.08;
  headGroup.add(hatMushroomGroup);

  // River Captain's Sailor Hat (Gold River Race Reward!)
  const hatCaptainGroup = new THREE.Group();
  const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.24, 0.14, 22), lifeVestCreamMat);
  capCrown.position.set(0, 0.35, -0.01);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 12), lifeVestCreamMat);
  capTop.scale.set(1.0, 0.25, 1.0);
  capTop.position.set(0, 0.41, -0.01);
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.248, 0.075, 22), lifeVestNavyMat);
  capBand.position.set(0, 0.275, -0.01);
  const capVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.024, 18, 1, false, -Math.PI * 0.45, Math.PI * 0.9), lifeVestNavyMat);
  capVisor.position.set(0, 0.245, 0.14);
  capVisor.rotation.x = 0.22;
  const capCord = new THREE.Mesh(new THREE.TorusGeometry(0.252, 0.016, 8, 22), wizardGoldMat);
  capCord.rotation.x = Math.PI / 2;
  capCord.position.set(0, 0.268, -0.01);
  const capBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), wizardGoldMat);
  capBadge.scale.set(1.1, 1.25, 0.45);
  capBadge.position.set(0, 0.335, 0.245);
  hatCaptainGroup.add(capCrown, capTop, capBand, capVisor, capCord, capBadge);
  hatCaptainGroup.rotation.x = -0.08;
  headGroup.add(hatCaptainGroup);

  // Festive Santa Hat (tilted plush crimson cone, fluffy white brim & pom-pom!)
  const hatSantaGroup = new THREE.Group();
  const santaBrim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.065, 12, 24), holidaySnowMat);
  santaBrim.rotation.x = Math.PI / 2;
  santaBrim.position.set(0, 0.26, 0);
  const santaCone = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.52, 20), holidayRedMat);
  santaCone.position.set(0.04, 0.48, -0.05);
  santaCone.rotation.set(-0.28, 0, -0.26);
  const santaTip = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 14), holidayRedMat);
  santaTip.position.set(0.19, 0.62, -0.17);
  santaTip.rotation.set(-1.1, 0, -0.85);
  const santaPom = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), holidaySnowMat);
  santaPom.position.set(0.28, 0.58, -0.24);
  hatSantaGroup.add(santaBrim, santaCone, santaTip, santaPom);
  hatSantaGroup.visible = false;
  headGroup.add(hatSantaGroup);

  // Festive Christmas Tree Hat (3 layered pine tiers + colorful ornament baubles + glowing star!)
  const hatXmasTreeGroup = new THREE.Group();
  const treeTier1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.26, 16), holidayPineMat);
  treeTier1.position.y = 0.34;
  const treeTier2 = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.24, 16), holidayPineMat);
  treeTier2.position.y = 0.49;
  const treeTier3 = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.22, 16), holidayPineMat);
  treeTier3.position.y = 0.63;
  const treeStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), sparkleMatGold);
  treeStar.position.y = 0.77;
  hatXmasTreeGroup.add(treeTier1, treeTier2, treeTier3, treeStar);
  const baubleGeo = new THREE.SphereGeometry(0.036, 10, 8);
  const baubleMats = [sparkleMatRed, sparkleMatGold, holidayFrostMat, sparkleMatMint];
  for (let b = 0; b < 8; b++) {
    const a = (b / 8) * Math.PI * 2;
    const tierR = b % 2 === 0 ? 0.25 : 0.18;
    const tierY = b % 2 === 0 ? 0.31 : 0.48;
    const bauble = new THREE.Mesh(baubleGeo, baubleMats[b % baubleMats.length]);
    bauble.position.set(Math.cos(a) * tierR, tierY, Math.sin(a) * tierR);
    hatXmasTreeGroup.add(bauble);
  }
  hatXmasTreeGroup.visible = false;
  headGroup.add(hatXmasTreeGroup);

  // Jingle Reindeer Antlers Headband
  const hatReindeerGroup = new THREE.Group();
  const deerBand = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.028, 10, 24, Math.PI), holidayRedMat);
  deerBand.position.set(0, 0.08, 0);
  hatReindeerGroup.add(deerBand);
  [-1, 1].forEach((side) => {
    const main = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.34, 6, 8), acornCapMat);
    main.position.set(side * 0.22, 0.44, 0.02);
    main.rotation.z = -side * 0.32;
    const tine1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.16, 6, 8), acornCapMat);
    tine1.position.set(side * 0.16, 0.48, 0.04);
    tine1.rotation.z = side * 0.45;
    const tine2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.15, 6, 8), acornCapMat);
    tine2.position.set(side * 0.31, 0.54, 0.02);
    tine2.rotation.z = -side * 0.72;
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), sparkleMatGold);
    bell.position.set(side * 0.17, 0.32, 0.08);
    hatReindeerGroup.add(main, tine1, tine2, bell);
  });
  hatReindeerGroup.visible = false;
  headGroup.add(hatReindeerGroup);

  // Frost Snowflake Crown
  const hatSnowflakeGroup = new THREE.Group();
  const snowBand = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.026, 10, 24), holidayFrostMat);
  snowBand.rotation.x = Math.PI / 2;
  snowBand.position.set(0, 0.25, 0.01);
  hatSnowflakeGroup.add(snowBand);
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(p === 0 ? 0.072 : 0.048, 0), holidayFrostMat);
    gem.scale.set(0.75, 1.45, 0.55);
    gem.position.set(Math.sin(a) * 0.255, 0.31 + (p === 0 ? 0.03 : 0), Math.cos(a) * 0.255 + 0.01);
    hatSnowflakeGroup.add(gem);
  }
  hatSnowflakeGroup.visible = false;
  headGroup.add(hatSnowflakeGroup);

  // Countryside Baker's Chef Toque
  const hatChefGroup = new THREE.Group();
  const chefBand = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.14, 20), holidaySnowMat);
  chefBand.position.set(0, 0.3, 0);
  const chefTop = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), holidaySnowMat);
  chefTop.scale.set(1.12, 0.85, 1.12);
  chefTop.position.set(0, 0.46, 0);
  hatChefGroup.add(chefBand, chefTop);
  hatChefGroup.visible = false;
  headGroup.add(hatChefGroup);

  // Angler Bucket Fishing Hat
  const hatAnglerGroup = new THREE.Group();
  const angBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 0.1, 22), anglerMat);
  angBrim.position.set(0, 0.25, 0);
  const angCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.18, 20), anglerMat);
  angCrown.position.set(0, 0.36, 0);
  const angBand = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.04, 20), holidayRedMat);
  angBand.position.set(0, 0.3, 0);
  const angLure = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), sparkleMatGold);
  angLure.position.set(0.24, 0.31, 0.11);
  hatAnglerGroup.add(angBrim, angCrown, angBand, angLure);
  hatAnglerGroup.visible = false;
  headGroup.add(hatAnglerGroup);

  // Hanukkah Royal Blue & Silver Embroidered Kippah
  const hatHanukkahKippah = new THREE.Group();
  const kipDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44),
    hanukkahBlueMat,
  );
  kipDome.position.set(0, 0.19, -0.02);
  const kipTrim = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.02, 8, 22), hanukkahSilverMat);
  kipTrim.rotation.x = Math.PI / 2;
  kipTrim.position.set(0, 0.255, -0.02);
  const kipStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), sparkleMatGold);
  kipStar.scale.set(1.1, 0.4, 1.1);
  kipStar.position.set(0, 0.392, -0.02);
  hatHanukkahKippah.add(kipDome, kipTrim, kipStar);
  hatHanukkahKippah.visible = false;
  headGroup.add(hatHanukkahKippah);

  // Kwanzaa Kente Woven Kufi Cap
  const hatKwanzaaKufi = new THREE.Group();
  const kufiCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(0.225, 0.242, 0.16, 22),
    kwanzaaKenteMat,
  );
  kufiCrown.position.set(0, 0.32, -0.01);
  const kufiTop = new THREE.Mesh(new THREE.SphereGeometry(0.225, 20, 12), kwanzaaEbonyMat);
  kufiTop.scale.set(1.0, 0.22, 1.0);
  kufiTop.position.set(0, 0.395, -0.01);
  const kufiGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.242, 0.02, 8, 24), sparkleMatGold);
  kufiGoldRim.rotation.x = Math.PI / 2;
  kufiGoldRim.position.set(0, 0.25, -0.01);
  hatKwanzaaKufi.add(kufiCrown, kufiTop, kufiGoldRim);
  hatKwanzaaKufi.visible = false;
  headGroup.add(hatKwanzaaKufi);

  // 5c. Ear Accessories (Ribbon Bows, Meadow Daisy, Cozy Earmuffs)
  const earBowsGroup = new THREE.Group();
  [-1, 1].forEach((side) => {
    const bow = new THREE.Group();
    bow.position.set(side * 0.175, 0.31, 0.03);
    bow.rotation.set(0.05, side * 0.2, -side * 0.25);
    const loopL = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), bowRibbonMat);
    loopL.scale.set(1.25, 0.85, 0.55);
    loopL.position.set(-0.052, 0, 0);
    const loopR = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), bowRibbonMat);
    loopR.scale.set(1.25, 0.85, 0.55);
    loopR.position.set(0.052, 0, 0);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), bowRibbonMat);
    bow.add(loopL, loopR, knot);
    earBowsGroup.add(bow);
  });
  headGroup.add(earBowsGroup);

  const earDaisyGroup = new THREE.Group();
  earDaisyGroup.position.set(0.21, 0.26, 0.08);
  earDaisyGroup.rotation.set(0.15, 0.4, -0.25);
  const dCenter = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), flowerCrownPetalMat2);
  dCenter.scale.set(1, 1, 0.6);
  earDaisyGroup.add(dCenter);
  const dPetalGeo = new THREE.SphereGeometry(0.038, 10, 8);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const pet = new THREE.Mesh(dPetalGeo, eyeHighlightMat);
    pet.scale.set(1.35, 0.65, 0.45);
    pet.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.068, -0.005);
    pet.rotation.z = a;
    earDaisyGroup.add(pet);
  }
  const dLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), flowerCrownLeafMat);
  dLeaf.scale.set(1.5, 0.55, 0.35);
  dLeaf.position.set(-0.05, -0.06, -0.015);
  dLeaf.rotation.z = 0.6;
  earDaisyGroup.add(dLeaf);
  headGroup.add(earDaisyGroup);

  const earmuffsGroup = new THREE.Group();
  const muffBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.335, 0.024, 10, 26, Math.PI),
    earmuffBandMat,
  );
  muffBand.position.set(0, 0.05, -0.01);
  earmuffsGroup.add(muffBand);
  [-1, 1].forEach((side) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), earmuffFluffMat);
    puff.scale.set(0.75, 1.05, 1.05);
    puff.position.set(side * 0.34, 0.06, -0.01);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), earmuffBandMat);
    cap.scale.set(0.55, 0.85, 0.85);
    cap.position.set(side * 0.385, 0.06, -0.01);
    earmuffsGroup.add(puff, cap);
  });
  headGroup.add(earmuffsGroup);

  // 5d. Glasses (Cozy Round Specs, Starlight Sunglasses, Blossom Heart Specs)
  const glassesRoundGroup = new THREE.Group();
  glassesRoundGroup.position.set(0, 0.055, 0.315);
  [-1, 1].forEach((side) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.014, 10, 22), brassMat);
    rim.position.set(side * 0.145, 0, 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.084, 18), glassLensClearMat);
    lens.position.set(side * 0.145, 0, 0.002);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.24), brassMat);
    temple.position.set(side * 0.235, 0.01, -0.11);
    glassesRoundGroup.add(rim, lens, temple);
  });
  const roundBridge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.015), brassMat);
  roundBridge.position.set(0, 0.012, 0.005);
  glassesRoundGroup.add(roundBridge);
  headGroup.add(glassesRoundGroup);

  const glassesStarGroup = new THREE.Group();
  glassesStarGroup.position.set(0, 0.058, 0.32);
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.115 : 0.055;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const starFrameGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.018, bevelEnabled: false });
  const starLensGeo = new THREE.ShapeGeometry(starShape);
  [-1, 1].forEach((side) => {
    const frame = new THREE.Mesh(starFrameGeo, wizardGoldMat);
    frame.position.set(side * 0.145, 0, -0.006);
    const lens = new THREE.Mesh(starLensGeo, starShadeLensMat);
    lens.scale.setScalar(0.8);
    lens.position.set(side * 0.145, 0, 0.014);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.24), wizardGoldMat);
    temple.position.set(side * 0.24, 0.01, -0.11);
    glassesStarGroup.add(frame, lens, temple);
  });
  const starBridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.018), wizardGoldMat);
  starBridge.position.set(0, 0.015, 0.004);
  glassesStarGroup.add(starBridge);
  headGroup.add(glassesStarGroup);

  const glassesHeartGroup = new THREE.Group();
  glassesHeartGroup.position.set(0, 0.055, 0.32);
  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.085);
  heartShape.bezierCurveTo(0.095, -0.02, 0.115, 0.075, 0.05, 0.092);
  heartShape.bezierCurveTo(0.018, 0.1, 0, 0.072, 0, 0.052);
  heartShape.bezierCurveTo(0, 0.072, -0.018, 0.1, -0.05, 0.092);
  heartShape.bezierCurveTo(-0.115, 0.075, -0.095, -0.02, 0, -0.085);
  const heartFrameGeo = new THREE.ExtrudeGeometry(heartShape, { depth: 0.016, bevelEnabled: false });
  const heartLensGeo = new THREE.ShapeGeometry(heartShape);
  [-1, 1].forEach((side) => {
    const frame = new THREE.Mesh(heartFrameGeo, bowRibbonMat);
    frame.position.set(side * 0.145, 0, -0.006);
    const lens = new THREE.Mesh(heartLensGeo, heartLensMat);
    lens.scale.setScalar(0.82);
    lens.position.set(side * 0.145, 0, 0.013);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.015, 0.24), bowRibbonMat);
    temple.position.set(side * 0.24, 0.02, -0.11);
    glassesHeartGroup.add(frame, lens, temple);
  });
  const heartBridge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.016), bowRibbonMat);
  heartBridge.position.set(0, 0.022, 0.004);
  glassesHeartGroup.add(heartBridge);
  headGroup.add(glassesHeartGroup);

  // Sparkly Holiday Star Glasses (crimson & emerald festive star lenses with gold rims!)
  const glassesHolidayGroup = new THREE.Group();
  glassesHolidayGroup.position.set(0, 0.058, 0.32);
  [-1, 1].forEach((side) => {
    const frame = new THREE.Mesh(starFrameGeo, sparkleMatGold);
    frame.position.set(side * 0.145, 0, -0.006);
    const lens = new THREE.Mesh(starLensGeo, side < 0 ? sparkleMatRed : sparkleMatMint);
    lens.scale.setScalar(0.82);
    lens.position.set(side * 0.145, 0, 0.014);
    const temple = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.24), sparkleMatGold);
    temple.position.set(side * 0.24, 0.01, -0.11);
    glassesHolidayGroup.add(frame, lens, temple);
  });
  const holidayBridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.018), sparkleMatGold);
  holidayBridge.position.set(0, 0.015, 0.004);
  glassesHolidayGroup.add(holidayBridge);
  glassesHolidayGroup.visible = false;
  headGroup.add(glassesHolidayGroup);

  // 5e. 24 Creative Extra Outfits, Hats, Ear Accessories, Packs, Glasses & Bowtie
  const extraCosmetics = createExtraBunnyCosmetics(bodyPivot, headGroup);

  // 6. Dual Articulated Sculpted Plush Bunny Ears
  const buildEar = (side: -1 | 1) => {
    const earPivot = new THREE.Group();
    const { outerGeo, innerGeo } = createCurvedBunnyEarGeometries({
      side,
      length: 0.56,
      maxWidth: 0.112,
      maxDepth: 0.074,
      heightSegs: 16,
      radialSegs: 16,
      curveStrength: 0.95,
    });
    const outer = new THREE.Mesh(outerGeo, furMat);
    outer.castShadow = true;

    const inner = new THREE.Mesh(innerGeo, innerEarMat);

    earPivot.add(outer, inner);
    return earPivot;
  };

  const leftEarPivot = buildEar(-1);
  leftEarPivot.position.set(-0.135, 0.225, -0.02);
  const rightEarPivot = buildEar(1);
  rightEarPivot.position.set(0.135, 0.225, -0.02);
  headGroup.add(leftEarPivot, rightEarPivot);

  // 7. Fluffy Cotton Tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), bellyMat);
  tail.position.set(0, 0.36, -0.38);
  tail.castShadow = true;
  bodyPivot.add(tail);

  // 8. Front Arms / Paws
  const buildArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.245, 0.66, 0.17);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.2, 8, 14), furMat);
    limb.position.set(0, -0.11, 0.05);
    limb.rotation.x = -0.35;
    limb.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.078, 14, 12), bellyMat);
    paw.position.set(0, -0.22, 0.1);
    arm.add(limb, paw);
    return arm;
  };
  const leftFrontArm = buildArm(-1);
  const rightFrontArm = buildArm(1);
  bodyPivot.add(leftFrontArm, rightFrontArm);

  // 9. Articulated Hind Legs & Big Hopper Feet
  const buildHindLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.21, 0.26, -0.04);

    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 14), furMat);
    thigh.scale.set(0.86, 1.15, 1.15);
    thigh.position.set(0, 0.03, -0.02);
    thigh.castShadow = true;

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.23, 10, 14), bellyMat);
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(1.06, 1.0, 0.72);
    foot.position.set(0, -0.18, 0.1);
    foot.castShadow = true;

    leg.add(thigh, foot);
    return leg;
  };
  const leftBackLeg = buildHindLeg(-1);
  const rightBackLeg = buildHindLeg(1);
  bodyPivot.add(leftBackLeg, rightBackLeg);

  let currentAppearance = { ...initialAppearance };

  const applyEarPose = (earBounce: number, idleEarWiggle: number) => {
    if (currentAppearance.earStyle === 'upright') {
      leftEarPivot.position.set(-0.135, 0.225, -0.02);
      rightEarPivot.position.set(0.135, 0.225, -0.02);
      leftEarPivot.rotation.set(-0.05 + earBounce + idleEarWiggle, 0.04, 0.13);
      rightEarPivot.rotation.set(-0.05 + earBounce - idleEarWiggle, -0.04, -0.13);
    } else if (currentAppearance.earStyle === 'perky') {
      leftEarPivot.position.set(-0.135, 0.225, -0.02);
      rightEarPivot.position.set(0.135, 0.225, -0.02);
      leftEarPivot.rotation.set(-0.14 + earBounce * 1.15 + idleEarWiggle, 0.06, 0.32);
      rightEarPivot.rotation.set(-0.14 + earBounce * 1.15 - idleEarWiggle, -0.06, -0.32);
    } else if (currentAppearance.earStyle === 'relaxed') {
      leftEarPivot.position.set(-0.135, 0.225, -0.02);
      rightEarPivot.position.set(0.185, 0.19, -0.015);
      leftEarPivot.rotation.set(-0.06 + earBounce + idleEarWiggle, 0.04, 0.14);
      rightEarPivot.rotation.set(0.1 + earBounce * 0.85, -0.06, -2.42 - idleEarWiggle);
    } else {
      leftEarPivot.position.set(-0.185, 0.19, -0.015);
      rightEarPivot.position.set(0.185, 0.19, -0.015);
      leftEarPivot.rotation.set(0.08 + earBounce * 0.78, 0.06, 2.58 + idleEarWiggle);
      rightEarPivot.rotation.set(0.08 + earBounce * 0.78, -0.06, -2.58 - idleEarWiggle);
    }
  };

  const applyAppearance = (appearance: BunnyAppearance) => {
    currentAppearance = { ...appearance };
    const fur = FUR_PALETTES[appearance.furColor] ?? FUR_PALETTES.cream;
    furMat.color.set(fur.primary);
    bellyMat.color.set(fur.belly);
    innerEarMat.color.set(fur.innerEar);

    const eyePal = EYE_COLORS[appearance.eyeColor ?? 'espresso'] ?? EYE_COLORS.espresso;
    irisMat.color.set(eyePal.hex);

    if (appearance.scarfColor === 'none' || appearance.scarfColor === 'carrot_bowtie') {
      scarfGroup.visible = false;
    } else {
      scarfGroup.visible = true;
      const scarf = SCARF_PALETTES[appearance.scarfColor] ?? SCARF_PALETTES.clover;
      if (appearance.scarfColor === 'knit_stripe') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = knitStripeTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set(scarf.stripe);
      } else if (appearance.scarfColor === 'polka_dot') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = polkaDotTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set(scarf.stripe);
      } else if (appearance.scarfColor === 'candy_cane') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = candyCaneTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set('#ffffff');
      } else if (appearance.scarfColor === 'tinsel_garland') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = tinselGarlandTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set('#ffd740');
      } else if (appearance.scarfColor === 'hanukkah_scarf') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = hanukkahScarfTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set('#e2e8f0');
      } else if (appearance.scarfColor === 'kwanzaa_scarf') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = kwanzaaScarfTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set('#eab308');
      } else if (appearance.scarfColor === 'bacon_scarf') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = extraCosmetics.baconTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set('#f7d8b5');
      } else if (appearance.scarfColor === 'rainbow_boa') {
        scarfMat.color.set('#ffffff');
        scarfMat.map = extraCosmetics.rainbowBoaTex;
        scarfMat.needsUpdate = true;
        scarfStripeMat.color.set('#5cd1ff');
      } else {
        if (scarfMat.map !== null) {
          scarfMat.map = null;
          scarfMat.needsUpdate = true;
        }
        scarfMat.color.set(scarf.hex);
        scarfStripeMat.color.set(scarf.stripe);
      }
    }

    const hat = appearance.hatStyle ?? 'none';
    hatStrawGroup.visible = hat === 'straw';
    hatBeretGroup.visible = hat === 'beret';
    hatFlowerCrown.visible = hat === 'flower_crown';
    hatBandana.visible = hat === 'bandana';
    hatAcornCap.visible = hat === 'acorn_cap';
    hatWizardGroup.visible = hat === 'wizard';
    hatMushroomGroup.visible = hat === 'mushroom_cap';
    hatCaptainGroup.visible = hat === 'captain_hat';
    hatSantaGroup.visible = hat === 'santa_hat';
    hatXmasTreeGroup.visible = hat === 'xmas_tree_hat';
    hatReindeerGroup.visible = hat === 'reindeer_antlers';
    hatSnowflakeGroup.visible = hat === 'snowflake_crown';
    hatChefGroup.visible = hat === 'chef_toque';
    hatAnglerGroup.visible = hat === 'angler_hat';
    hatHanukkahKippah.visible = hat === 'hanukkah_kippah';
    hatKwanzaaKufi.visible = hat === 'kwanzaa_kufi';

    const outfit = appearance.outfit ?? 'none';
    outfitUglyXmasGroup.visible = outfit === 'ugly_xmas';
    outfitCardiganGroup.visible = outfit === 'cozy_cardigan';
    outfitOverallsGroup.visible = outfit === 'denim_overalls';
    outfitParkaGroup.visible = outfit === 'frost_parka';
    outfitCloakGroup.visible = outfit === 'starlight_cloak';
    outfitHanukkahGroup.visible = outfit === 'hanukkah_festive';
    outfitKwanzaaGroup.visible = outfit === 'kwanzaa_kente';
    outfitLodgeAlpineGroup.visible = outfit === 'lodge_alpine';

    const earAcc = appearance.earAccessory ?? 'none';
    earBowsGroup.visible = earAcc === 'ribbon_bows';
    earDaisyGroup.visible = earAcc === 'ear_daisy';
    earmuffsGroup.visible = earAcc === 'earmuffs';

    const glasses = appearance.glasses ?? 'none';
    glassesRoundGroup.visible = glasses === 'round_specs';
    glassesStarGroup.visible = glasses === 'star_shades';
    glassesHeartGroup.visible = glasses === 'heart_glasses';
    glassesHolidayGroup.visible = glasses === 'star_holiday';

    const pack = appearance.packStyle ?? 'explorer';
    picnicBasketGroup.visible = pack === 'picnic_basket';
    leafPackGroup.visible = pack === 'leaf_backpack';
    giftBoxPackGroup.visible = pack === 'gift_box';
    creelPackGroup.visible = pack === 'fishing_creel';
    if (
      pack === 'none' ||
      pack === 'picnic_basket' ||
      pack === 'leaf_backpack' ||
      pack === 'gift_box' ||
      pack === 'fishing_creel' ||
      pack === 'strawberry_bag' ||
      pack === 'turtle_shell' ||
      pack === 'rocket_pack'
    ) {
      packGroup.visible = false;
      satchelGroup.visible = false;
    } else {
      packGroup.visible = true;
      satchelGroup.visible = true;
      if (pack === 'mushroom') {
        packCanvasMat.color.set(0xd94b54);
        packFlap.visible = false;
        bedroll.visible = false;
        packSpotsGroup.visible = true;
      } else if (pack === 'honey') {
        packCanvasMat.color.set(0xe8a825);
        packFlap.visible = true;
        bedroll.visible = false;
        packSpotsGroup.visible = false;
      } else {
        packCanvasMat.color.set(0x7d8858);
        packFlap.visible = true;
        bedroll.visible = true;
        packSpotsGroup.visible = false;
      }
    }
    extraCosmetics.apply(appearance);
    applyEarPose(0, 0);
  };

  applyAppearance(initialAppearance);

  let hopPhase = 0;
  let actionTimer = 0;
  const actionDuration = 1.45;
  let activeActionKind: BunnyActionAnimKind = 'bake';
  let landSquash = 0;

  const triggerActionAnim = (kind: BunnyActionAnimKind) => {
    activeActionKind = kind;
    actionTimer = actionDuration;
  };

  const triggerLandSquash = (strength: number) => {
    landSquash = Math.max(landSquash, THREE.MathUtils.clamp(strength, 0.12, 0.42));
  };

  const setWearingLifeVest = (visible: boolean) => {
    lifeVestGroup.visible = visible;
  };

  const updateAnimation: BunnyRig['updateAnimation'] = ({
    time,
    dt,
    speed,
    isSprinting,
    isGrounded,
    verticalVelocity,
    squeakTimer,
    isSwimming = false,
    isBoating = false,
    boatTilt = 0,
    fishing = null,
  }) => {
    const moveFactor = THREE.MathUtils.clamp(speed / 9, 0, 1.3);

    // Twinkle sequins on the Sparkly Ugly Xmas Sweater & Christmas Tree star!
    if (outfitUglyXmasGroup.visible) {
      for (let s = 0; s < sweaterSparkles.length; s++) {
        const pulse = 0.8 + Math.sin(time * 7.5 + s * 1.1) * 0.38;
        sweaterSparkles[s].scale.setScalar(pulse);
        sweaterSparkles[s].rotation.y = time * 2.2 + s;
      }
    }
    if (hatXmasTreeGroup.visible) {
      treeStar.rotation.y = time * 2.6;
      treeStar.scale.setScalar(0.95 + Math.sin(time * 6.0) * 0.16);
    }

    // Nose twitching
    const twitchBurst = Math.max(0, Math.sin(time * 2.1)) * Math.sin(time * 26);
    nose.position.y = -0.01 + twitchBurst * 0.012;
    nose.scale.set(1.25 + Math.abs(twitchBurst) * 0.08, 0.82, 0.85);

    if (speed > 0.3 && isGrounded) {
      hopPhase += dt * (isSprinting ? 14 : 10);
    } else if (isGrounded) {
      hopPhase = THREE.MathUtils.lerp(hopPhase, Math.round(hopPhase / Math.PI) * Math.PI, dt * 8);
    }

    const hopArc = isGrounded ? Math.abs(Math.sin(hopPhase)) * moveFactor * 0.24 : 0;
    const hopTilt = isGrounded ? Math.cos(hopPhase) * moveFactor * 0.16 : -verticalVelocity * 0.04;

    let squeakBounce = 0;
    let squeakSpin = 0;
    if (squeakTimer > 0) {
      const p = 1 - squeakTimer / 0.55;
      squeakBounce = Math.sin(p * Math.PI) * 0.42;
      squeakSpin = p * Math.PI * 2;
    }

    let actionBounce = 0;
    let actionSpin = 0;
    let actionArmLeft = 0;
    let actionArmRight = 0;
    let actionHeadTilt = 0;
    let actionEarWiggle = 0;

    if (actionTimer > 0) {
      actionTimer = Math.max(0, actionTimer - dt);
      const p = 1 - actionTimer / actionDuration;
      const env = Math.sin(p * Math.PI);
      if (activeActionKind === 'bake' || activeActionKind === 'brew' || activeActionKind === 'mill') {
        // Kneading / stirring motion + happy double bounce
        actionBounce = Math.abs(Math.sin(p * Math.PI * 3)) * 0.28 * env;
        actionArmLeft = -1.1 + Math.sin(p * Math.PI * 6) * 0.55;
        actionArmRight = -1.1 - Math.sin(p * Math.PI * 6) * 0.55;
        actionHeadTilt = Math.sin(p * Math.PI * 4) * 0.18;
        actionEarWiggle = Math.sin(p * Math.PI * 6) * 0.25;
      } else if (activeActionKind === 'wish' || activeActionKind === 'ring' || activeActionKind === 'stargaze') {
        // Joyful upward toss / telescope salute + spin
        actionBounce = Math.sin(p * Math.PI * 2) * 0.34 * env;
        actionSpin = Math.sin(p * Math.PI) * Math.PI * 2;
        actionArmLeft = -1.45 * env;
        actionArmRight = -1.55 * env;
        actionHeadTilt = -0.25 * env;
        actionEarWiggle = 0.25 * env;
      } else {
        // Garden / feast / restock cheerful wave & celebratory hop
        actionBounce = Math.abs(Math.sin(p * Math.PI * 2.5)) * 0.32;
        actionArmRight = -1.5 + Math.sin(p * Math.PI * 8) * 0.4;
        actionArmLeft = -0.7 + Math.cos(p * Math.PI * 6) * 0.35;
        actionHeadTilt = Math.sin(p * Math.PI * 3) * 0.14;
        actionEarWiggle = Math.sin(p * Math.PI * 5) * 0.22;
      }
    }

    const idleBreath = Math.sin(time * 2.8) * 0.018;
    bodyPivot.position.y = hopArc + squeakBounce + actionBounce + idleBreath;
    bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, hopTilt, 12, dt);
    bodyPivot.rotation.y = squeakSpin + actionSpin;

    let targetScaleY = 1;
    let targetScaleXZ = 1;
    if (landSquash > 0.005) {
      landSquash = THREE.MathUtils.damp(landSquash, 0, 11, dt);
    } else {
      landSquash = 0;
    }
    if (!isGrounded) {
      targetScaleY = THREE.MathUtils.clamp(1 + verticalVelocity * 0.025, 0.85, 1.2);
      targetScaleXZ = 1 / Math.sqrt(targetScaleY);
    } else if (speed > 0.4) {
      const strideStretch = Math.sin(hopPhase * 2) * 0.06 * Math.min(1, moveFactor);
      targetScaleY = 1 + strideStretch;
      targetScaleXZ = 1 - strideStretch * 0.5;
    }
    targetScaleY = Math.max(0.62, targetScaleY - landSquash);
    targetScaleXZ = targetScaleXZ + landSquash * 0.72;
    bodyPivot.scale.y = THREE.MathUtils.damp(bodyPivot.scale.y, targetScaleY, 16, dt);
    bodyPivot.scale.x = THREE.MathUtils.damp(bodyPivot.scale.x, targetScaleXZ, 16, dt);
    bodyPivot.scale.z = bodyPivot.scale.x;

    headGroup.rotation.x = -hopTilt * 0.55 + Math.sin(time * 2.8 + 0.6) * 0.03 + actionHeadTilt;

    const earBounce = Math.sin(hopPhase - 0.6) * 0.18 * moveFactor + actionEarWiggle;
    const idleEarWiggle = Math.sin(time * 2.2) * 0.04;
    applyEarPose(earBounce, idleEarWiggle);

    if (isBoating) {
      // Cozy seated captain pose: paws forward, gentle lean into turns, ears swept back by breeze
      bodyPivot.position.y = Math.sin(time * 4.2) * 0.025;
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.08, 12, dt);
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, boatTilt * 0.55, 10, dt);
      bodyPivot.rotation.y = 0;
      leftBackLeg.rotation.x = -1.15;
      rightBackLeg.rotation.x = -1.15;
      leftFrontArm.rotation.x = -0.95 + Math.sin(time * 3.5) * 0.06;
      rightFrontArm.rotation.x = -0.95 - Math.sin(time * 3.5) * 0.06;
      const windSweep = THREE.MathUtils.clamp(speed * 0.032, 0.06, 0.55);
      leftEarPivot.rotation.x -= windSweep;
      rightEarPivot.rotation.x -= windSweep;
    } else if (isSwimming) {
      // Unmistakable lively bunny swim: floating horizontal posture, head held high, brisk alternating paddle + kick!
      const isMovingSwim = speed > 0.6;
      const paddleRate = isMovingSwim ? 10.5 + Math.min(7, speed * 0.65) : 5.2;
      const paddle = Math.sin(time * paddleRate);
      const kick = Math.sin(time * paddleRate + 0.7);
      bodyPivot.position.y = 0.14 + Math.sin(time * 4.4) * 0.065;
      bodyPivot.rotation.x = THREE.MathUtils.damp(
        bodyPivot.rotation.x,
        isMovingSwim ? 0.82 : 0.56,
        10,
        dt,
      );
      bodyPivot.rotation.z = THREE.MathUtils.damp(
        bodyPivot.rotation.z,
        Math.sin(time * paddleRate * 0.5) * (isMovingSwim ? 0.15 : 0.06),
        10,
        dt,
      );
      headGroup.rotation.x = (isMovingSwim ? -0.68 : -0.46) + Math.sin(time * 4.4) * 0.05;
      leftFrontArm.rotation.x = -0.95 + paddle * (isMovingSwim ? 0.88 : 0.45);
      rightFrontArm.rotation.x = -0.95 - paddle * (isMovingSwim ? 0.88 : 0.45);
      leftBackLeg.rotation.x = 0.82 - kick * (isMovingSwim ? 0.76 : 0.35);
      rightBackLeg.rotation.x = 0.82 + kick * (isMovingSwim ? 0.76 : 0.35);
      leftEarPivot.rotation.x -= isMovingSwim ? 0.24 : 0.08;
      rightEarPivot.rotation.x -= isMovingSwim ? 0.24 : 0.08;
    } else if (fishing) {
      // Expressive lakeside angler postures: wind-up cast, attentive wait, startled bite, tugging reel, joyful catch!
      const fPhase = fishing.phase;
      leftBackLeg.rotation.x = 0.06;
      rightBackLeg.rotation.x = -0.06;
      if (fPhase === 'charging') {
        const c = fishing.charge;
        bodyPivot.position.y = idleBreath - c * 0.04;
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, -0.24 * c, 14, dt);
        bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, -0.09 * c, 12, dt);
        headGroup.rotation.x = -0.14 * c;
        rightFrontArm.rotation.x = -1.1 - c * 0.72;
        leftFrontArm.rotation.x = -0.82 - c * 0.45;
        leftEarPivot.rotation.x -= 0.16 * c;
        rightEarPivot.rotation.x -= 0.16 * c;
      } else if (fPhase === 'casting') {
        const w = fishing.castWhip;
        bodyPivot.position.y = idleBreath + w * 0.11;
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, 0.28 * w, 18, dt);
        bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, 0.06 * w, 14, dt);
        headGroup.rotation.x = -0.1 * w;
        rightFrontArm.rotation.x = -0.55 - (1 - w) * 0.35;
        leftFrontArm.rotation.x = -0.52;
        leftEarPivot.rotation.x += 0.22 * w;
        rightEarPivot.rotation.x += 0.22 * w;
      } else if (fPhase === 'bite') {
        // Startled excited perk!
        const jolt = Math.abs(Math.sin(time * 16)) * 0.12;
        bodyPivot.position.y = 0.06 + jolt;
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, -0.12, 16, dt);
        bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, Math.sin(time * 24) * 0.07, 16, dt);
        headGroup.rotation.x = -0.12;
        rightFrontArm.rotation.x = -1.32;
        leftFrontArm.rotation.x = -1.08;
        leftEarPivot.rotation.x -= 0.26;
        rightEarPivot.rotation.x -= 0.26;
      } else if (fPhase === 'reeling') {
        // Lean back bracing paws against line tension + lively cranking motion!
        const tug = fishing.tension;
        const braceBack = -0.12 - tug * 0.34 - (fishing.thrashing ? 0.08 : 0);
        const strainShake = fishing.thrashing ? Math.sin(time * 28) * 0.055 : 0;
        const crank = fishing.isReeling ? Math.sin(time * 18) * 0.32 : Math.sin(time * 4) * 0.06;
        bodyPivot.position.y = idleBreath - tug * 0.05 + (fishing.isReeling ? Math.abs(Math.sin(time * 9)) * 0.035 : 0);
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, braceBack, 14, dt);
        bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, strainShake, 14, dt);
        headGroup.rotation.x = -braceBack * 0.65;
        rightFrontArm.rotation.x = -1.25 - tug * 0.35 + crank * 0.25;
        leftFrontArm.rotation.x = -0.95 + crank;
        leftEarPivot.rotation.x -= 0.12 + tug * 0.22;
        rightEarPivot.rotation.x -= 0.12 + tug * 0.22;
      } else if (fPhase === 'caught') {
        // Joyful in-world catch celebration! Proudly holding the fish up with cheerful hops & ear wiggles
        const cheerBounce = Math.abs(Math.sin(time * 6.4)) * 0.22;
        bodyPivot.position.y = cheerBounce;
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, -0.06, 10, dt);
        bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, Math.sin(time * 3.2) * 0.08, 10, dt);
        headGroup.rotation.x = -0.1 + Math.sin(time * 6.4) * 0.06;
        rightFrontArm.rotation.x = -1.48 + Math.sin(time * 6.4) * 0.14;
        leftFrontArm.rotation.x = -1.48 + Math.sin(time * 6.4) * 0.14;
        leftEarPivot.rotation.x += Math.sin(time * 12) * 0.18;
        rightEarPivot.rotation.x -= Math.sin(time * 12) * 0.18;
      } else {
        // Ready / Waiting attentive lakeside stance
        const waitLean = fPhase === 'waiting' ? 0.08 : 0.03;
        bodyPivot.position.y = idleBreath;
        bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, waitLean, 10, dt);
        bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, Math.sin(time * 1.6) * 0.025, 8, dt);
        rightFrontArm.rotation.x = -0.96 + Math.sin(time * 2.1) * 0.04;
        leftFrontArm.rotation.x = -0.68 + Math.sin(time * 2.1 + 0.5) * 0.04;
      }
    } else {
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, 0, 12, dt);
      const legSwing = Math.sin(hopPhase) * 0.62 * Math.min(1.1, moveFactor);
      leftBackLeg.rotation.x = isGrounded ? -legSwing : 0.48;
      rightBackLeg.rotation.x = isGrounded ? -legSwing : 0.48;
      leftFrontArm.rotation.x =
        actionTimer > 0 ? actionArmLeft : isGrounded ? legSwing * 0.75 : -0.4;
      rightFrontArm.rotation.x =
        actionTimer > 0 ? actionArmRight : isGrounded ? legSwing * 0.75 : -0.4;
    }

    tail.rotation.y = Math.sin(time * 7) * (speed > 0.5 || actionTimer > 0 || fishing?.phase === 'caught' ? 0.3 : 0.07);
    tail.position.y = 0.36 + Math.abs(Math.sin(time * 5)) * 0.015;
    extraCosmetics.update(time);
  };

  return {
    root,
    bodyPivot,
    headGroup,
    nose,
    leftEarPivot,
    rightEarPivot,
    tail,
    leftFrontArm,
    rightFrontArm,
    leftBackLeg,
    rightBackLeg,
    scarfGroup,
    contactShadow,
    applyAppearance,
    setWearingLifeVest,
    triggerActionAnim,
    triggerLandSquash,
    updateAnimation,
    dispose: () => {
      root.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj !== contactShadow) {
          obj.geometry.dispose();
        }
      });
      shadowGeo.dispose();
      extraCosmetics.dispose();
      knitStripeTex.dispose();
      polkaDotTex.dispose();
      candyCaneTex.dispose();
      tinselGarlandTex.dispose();
      hanukkahScarfTex.dispose();
      kwanzaaScarfTex.dispose();
      uglyXmasTex.dispose();
      hanukkahSweaterTex.dispose();
      kwanzaaKenteTex.dispose();
      wickerTex.dispose();
      [
        furMat,
        bellyMat,
        innerEarMat,
        blushMat,
        noseMat,
        irisMat,
        eyeHighlightMat,
        scarfMat,
        scarfStripeMat,
        packCanvasMat,
        leatherMat,
        bedrollMat,
        brassMat,
        strawMat,
        beretMat,
        bandanaMat,
        flowerCrownPetalMat1,
        flowerCrownPetalMat2,
        flowerCrownLeafMat,
        acornCapMat,
        acornBodyMat,
        wizardFabricMat,
        wizardGoldMat,
        mushHatRedMat,
        mushHatGillMat,
        bowRibbonMat,
        earmuffFluffMat,
        earmuffBandMat,
        wickerMat,
        ginghamMat,
        leafPackMat,
        leafPackLightMat,
        glassLensClearMat,
        starShadeLensMat,
        heartLensMat,
        lifeVestOrangeMat,
        lifeVestNavyMat,
        lifeVestCreamMat,
        holidayRedMat,
        holidayPineMat,
        holidaySnowMat,
        holidayFrostMat,
        uglyXmasMat,
        hanukkahSweaterMat,
        hanukkahBlueMat,
        hanukkahSilverMat,
        kwanzaaKenteMat,
        kwanzaaEbonyMat,
        cardiganMat,
        denimMat,
        parkaMat,
        cloakMat,
        anglerMat,
        sparkleMatGold,
        sparkleMatRed,
        sparkleMatMint,
      ].forEach((m) => m.dispose());
    },
  };
}
