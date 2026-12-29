import * as THREE from 'three';
import { setFittedFont, signFont, toTitleCase } from './signLettering';
import { HOLIDAY_TREE_SPOTS } from './seasonalDecor';
import { getTerrainHeight } from './worldData';

/**
 * Giant New Year's Eve Celebration & Ball Drop System.
 *
 * Designed to layer seamlessly OVER the festive Christmas decorations so the
 * whole valley sparkles with trees, lights, balloons, confetti, sweeping
 * searchlights, fireworks, and a walk-through "2027" Ball Drop tower right in
 * the center of Cloverfield Square.
 *
 * Zero extra scene lights are added; glow is achieved with emissive PBR
 * surfaces, additive halo sprites, and instanced spark bursts for 60 FPS
 * performance on both phones and laptops.
 */

export const NYE_YEAR = '2027';
export const NYE_TOWER_POS = { x: 0, z: -15.5 };

export interface NewYearsDecorSystem {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

const NYE_PALETTE = [
  0xffd85a, // Champagne Gold
  0xf5f8ff, // Diamond Silver
  0xff6fa5, // Party Rose Gold
  0x4cd6ff, // Electric Ice Aqua
  0xb282ff, // Midnight Lavender
  0x57f09a, // Celebration Mint
];

const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();

function createHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.26, 'rgba(255,244,200,0.68)');
  g.addColorStop(0.62, 'rgba(255,220,140,0.18)');
  g.addColorStop(1.0, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarqueeYearTexture(year: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  // Rich midnight-navy Art-Deco background
  const bg = ctx.createLinearGradient(0, 0, 0, 192);
  bg.addColorStop(0, '#10183a');
  bg.addColorStop(0.5, '#192659');
  bg.addColorStop(1, '#0c122e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 192);

  // Diagonal champagne shimmer rays
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#ffe28a';
  for (let i = -2; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 90, 0);
    ctx.lineTo(i * 90 + 36, 0);
    ctx.lineTo(i * 90 - 20, 192);
    ctx.lineTo(i * 90 - 56, 192);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Double gold Art-Deco border
  ctx.strokeStyle = '#ffd452';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);
  ctx.strokeStyle = '#fff3b8';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(22, 22, 468, 148);

  // Glowing bulb dots around border
  const dotColors = ['#fff6cc', '#ffd452', '#ff87b8', '#6ce0ff'];
  for (let i = 0; i < 20; i++) {
    const x = 36 + (i / 19) * 440;
    ctx.fillStyle = dotColors[i % dotColors.length];
    ctx.beginPath();
    ctx.arc(x, 16, 4.2, 0, Math.PI * 2);
    ctx.arc(x, 176, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sparkling stars flanking year
  const drawStar = (cx: number, cy: number, r: number) => {
    ctx.fillStyle = '#fff2a6';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.32;
      const px = cx + Math.cos(ang) * rad;
      const py = cy + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawStar(64, 96, 22);
  drawStar(448, 96, 22);
  drawStar(86, 52, 9);
  drawStar(426, 140, 9);

  // Glowing "2027" typography
  ctx.font = signFont(124);
  ctx.lineJoin = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ffb703';
  ctx.shadowBlur = 18;
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#995e00';
  ctx.strokeText(year, 256, 102);

  const fg = ctx.createLinearGradient(0, 44, 0, 152);
  fg.addColorStop(0, '#fffce0');
  fg.addColorStop(0.5, '#ffd750');
  fg.addColorStop(1, '#f49d1a');
  ctx.fillStyle = fg;
  ctx.fillText(year, 256, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSubBannerTexture(canvas: HTMLCanvasElement, text: string, accent: string) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#131d47');
  bg.addColorStop(1, '#0b112c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, w - 10, h - 10);

  const label = toTitleCase(text);
  setFittedFont(ctx, signFont, label, 40, w - 44);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff9d6';
  ctx.fillText(label, w / 2, h / 2 + 1);
}

function createClockFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, '#fffef4');
  grad.addColorStop(0.84, '#faedc0');
  grad.addColorStop(1, '#e0c06c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(128, 128, 124, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#182452';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#182452';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    const tx = 128 + Math.cos(a) * 90;
    const ty = 128 + Math.sin(a) * 90;
    ctx.beginPath();
    ctx.arc(tx, ty, i % 3 === 0 ? 7.5 : 4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = signFont(32);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#182452';
  ctx.fillText('12', 128, 64);
  ctx.fillText('2027', 128, 184);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCrystalBallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff5cf';
  ctx.fillRect(0, 0, 256, 128);

  const colors = ['#fffdf0', '#ffd85a', '#6ce0ff', '#ff8ac0', '#d8e8ff', '#a8ffda'];
  const rows = 8;
  const cols = 16;
  const cw = 256 / cols;
  const ch = 128 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = colors[(r * 3 + c * 5) % colors.length];
      ctx.fillRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1;
      ctx.strokeRect(c * cw + 1, r * ch + 1, cw - 2, ch - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

interface FireworkBurst {
  originX: number;
  originY: number;
  originZ: number;
  phaseOffset: number;
  cycleSec: number;
  colorA: number;
  colorB: number;
  radius: number;
  startIdx: number;
  count: number;
  dirs: Float32Array;
}

interface ConfettiPiece {
  x: number;
  z: number;
  speed: number;
  phase: number;
  spinX: number;
  spinY: number;
  sway: number;
  scale: number;
  yOffset: number;
}

interface BalloonFloat {
  obj: THREE.Object3D;
  baseY: number;
  phase: number;
  amp: number;
}

export function createNewYearsDecorSystem(): NewYearsDecorSystem {
  const group = new THREE.Group();
  group.name = 'NewYearsDecorGroup';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  // ---------------------------------------------------------------------------
  // Shared PBR & Emissive Materials (Rich Gold, Midnight Navy, Crystal & Foil)
  // ---------------------------------------------------------------------------
  const goldMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xb87806,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.85,
    }),
  );
  const champagneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe8a6,
      emissive: 0x8f6b18,
      emissiveIntensity: 0.25,
      roughness: 0.26,
      metalness: 0.78,
    }),
  );
  const silverMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6eefc,
      roughness: 0.16,
      metalness: 0.9,
    }),
  );
  const navyVelvetMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x162254,
      roughness: 0.72,
      metalness: 0.12,
    }),
  );
  const roseFoilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff7fb3,
      emissive: 0x991e52,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.8,
    }),
  );
  const aquaFoilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x56d8ff,
      emissive: 0x12668f,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.8,
    }),
  );
  const violetFoilMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb484ff,
      emissive: 0x4b2294,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.8,
    }),
  );
  const linenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );
  const ciderGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xd99014,
      emissiveIntensity: 0.35,
      roughness: 0.14,
      metalness: 0.1,
      transparent: true,
      opacity: 0.78,
    }),
  );

  const haloTex = trackTex(createHaloTexture());
  const marqueeYearTex = trackTex(createMarqueeYearTexture(NYE_YEAR));
  const crystalTex = trackTex(createCrystalBallTexture());
  const clockTex = trackTex(createClockFaceTexture());

  // Dynamic countdown sub-banner canvas texture
  const subBannerCanvas = document.createElement('canvas');
  subBannerCanvas.width = 512;
  subBannerCanvas.height = 72;
  createSubBannerTexture(subBannerCanvas, 'HAPPY NEW YEAR!', '#ffd452');
  const subBannerTex = trackTex(new THREE.CanvasTexture(subBannerCanvas));
  subBannerTex.colorSpace = THREE.SRGBColorSpace;
  subBannerTex.anisotropy = 4;

  // Dynamic NYE Ball core material (pulses & shifts color on drop!)
  const ballShellMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: crystalTex,
      color: 0xffffff,
      emissive: 0xffd56a,
      emissiveIntensity: 1.05,
      roughness: 0.12,
      metalness: 0.62,
    }),
  );
  const ballInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff5c0,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const ballGlowSpriteMat = trackMat(
    new THREE.SpriteMaterial({
      map: haloTex,
      color: 0xffe896,
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const bulbGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff3b5,
    }),
  );
  const bulbGlowRoseMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff94c8,
    }),
  );
  const bulbGlowAquaMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x8ce8ff,
    }),
  );
  const bulbMaterials = [bulbGlowMat, bulbGlowRoseMat, bulbGlowAquaMat];

  // Shared decorative geometries
  const starGeo = trackGeo(
    new THREE.ExtrudeGeometry(createStarShape(0.46, 0.21, 5), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    }),
  );
  starGeo.center();

  const balloonRoundGeo = trackGeo(new THREE.SphereGeometry(0.36, 14, 12));
  balloonRoundGeo.scale(1, 1.16, 1);
  const balloonKnotGeo = trackGeo(new THREE.ConeGeometry(0.08, 0.12, 8));
  const stringGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 1, 6));
  const bulbSphereGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));

  const floatingBalloons: BalloonFloat[] = [];
  const spinningStars: THREE.Object3D[] = [];

  const createBalloonBundle = (
    x: number,
    z: number,
    scale = 1,
    hasStar = true,
  ) => {
    const bundle = new THREE.Group();
    const y0 = getTerrainHeight(x, z);
    bundle.position.set(x, y0, z);

    // Weighted gold foil anchor base resting flush on ground
    const weight = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.28, 12)),
      goldMetalMat,
    );
    weight.position.y = 0.14;
    weight.castShadow = true;
    bundle.add(weight);

    const col = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.22, 0.06, 8, 14)),
      navyVelvetMat,
    );
    col.rotation.x = Math.PI / 2;
    col.position.y = 0.28;
    bundle.add(col);

    const foilMats = [goldMetalMat, roseFoilMat, aquaFoilMat, violetFoilMat, silverMetalMat];
    const offsets: Array<[number, number, number, number]> = [
      [-0.28, 2.35, 0.16, 0],
      [0.32, 2.55, -0.14, 1],
      [-0.12, 2.95, -0.22, 2],
      [0.18, 2.15, 0.26, 3],
      [0.0, 2.68, 0.06, 4],
    ];
    offsets.forEach(([ox, oy, oz, mi], i) => {
      const b = new THREE.Group();
      const sLen = oy - 0.25;
      const str = new THREE.Mesh(stringGeo, silverMetalMat);
      str.scale.y = sLen;
      str.position.set(ox * 0.5, 0.25 + sLen * 0.5, oz * 0.5);
      str.rotation.z = -Math.atan2(ox, sLen) * 0.55;
      str.rotation.x = Math.atan2(oz, sLen) * 0.55;
      bundle.add(str);

      const balloon = new THREE.Mesh(
        i === 4 && hasStar ? starGeo : balloonRoundGeo,
        foilMats[mi % foilMats.length],
      );
      if (i === 4 && hasStar) {
        balloon.scale.setScalar(1.05);
        spinningStars.push(balloon);
      } else {
        const knot = new THREE.Mesh(balloonKnotGeo, foilMats[mi % foilMats.length]);
        knot.position.y = -0.42;
        balloon.add(knot);
      }
      b.add(balloon);
      b.position.set(ox, oy, oz);
      bundle.add(b);
      floatingBalloons.push({
        obj: b,
        baseY: oy,
        phase: x * 0.4 + z * 0.3 + i * 1.15,
        amp: 0.09 + (i % 2) * 0.04,
      });
    });

    bundle.scale.setScalar(scale);
    group.add(bundle);
  };

  // ---------------------------------------------------------------------------
  // 1. GIANT WALK-THROUGH "2027" NYE BALL DROP TOWER (Center of Cloverfield Square)
  // ---------------------------------------------------------------------------
  const tx = NYE_TOWER_POS.x;
  const tz = NYE_TOWER_POS.z;
  const ty = getTerrainHeight(tx, tz);

  const tower = new THREE.Group();
  tower.name = 'NYEBallDropTower';
  tower.position.set(tx, ty, tz);
  group.add(tower);

  // 4 Open Walk-Through Plinth Legs (wide clear gap along north-south path!)
  const legX = 3.2;
  const legZ = 1.65;
  const legPositions: Array<[number, number]> = [
    [-legX, -legZ],
    [legX, -legZ],
    [-legX, legZ],
    [legX, legZ],
  ];

  const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.72, 0.9, 8));
  const plinthTrimGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.09, 8, 16));
  const trussPostGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.2, 5.1, 8));
  const braceGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 1, 6));

  const addBrace = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    mat: THREE.Material,
    radius = 0.06,
  ) => {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const m = new THREE.Mesh(braceGeo, mat);
    m.position.addVectors(p1, p2).multiplyScalar(0.5);
    m.scale.set(radius / 0.06, len, radius / 0.06);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    tower.add(m);
  };

  legPositions.forEach(([lx, lz]) => {
    // Grounded octagonal navy plinth + gold collars
    const plinth = new THREE.Mesh(plinthGeo, navyVelvetMat);
    plinth.position.set(lx, 0.45, lz);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    tower.add(plinth);

    const trimBot = new THREE.Mesh(plinthTrimGeo, goldMetalMat);
    trimBot.rotation.x = Math.PI / 2;
    trimBot.position.set(lx, 0.1, lz);
    tower.add(trimBot);

    const trimTop = new THREE.Mesh(plinthTrimGeo, goldMetalMat);
    trimTop.rotation.x = Math.PI / 2;
    trimTop.scale.setScalar(0.92);
    trimTop.position.set(lx, 0.88, lz);
    tower.add(trimTop);

    // Lower golden column up to marquee deck (y = 5.55)
    const post = new THREE.Mesh(trussPostGeo, goldMetalMat);
    post.position.set(lx * 0.94, 3.35, lz * 0.92);
    post.castShadow = true;
    tower.add(post);

    // Tapered upper spire legs curving inward toward mast base (y = 8.1)
    const pBot = new THREE.Vector3(lx * 0.94, 5.75, lz * 0.92);
    const pTop = new THREE.Vector3(lx * 0.34, 8.2, lz * 0.42);
    addBrace(pBot, pTop, champagneMat, 0.11);

    // Sparkling fairy bulbs climbing each main leg
    for (let b = 0; b < 5; b++) {
      const f = (b + 0.5) / 5;
      const bulb = new THREE.Mesh(bulbSphereGeo, bulbMaterials[b % bulbMaterials.length]);
      bulb.position.set(
        lx * 0.94 + Math.sign(lx) * 0.22,
        1.15 + f * 4.2,
        lz * 0.92 + Math.sign(lz) * 0.18,
      );
      tower.add(bulb);
    }
  });

  // Side cross-braces (east/west walls of the arch only — front/back stay wide open to walk through!)
  for (const sx of [-1, 1]) {
    const xBase = sx * legX * 0.94;
    addBrace(
      new THREE.Vector3(xBase, 1.2, -legZ * 0.92),
      new THREE.Vector3(xBase, 3.4, legZ * 0.92),
      champagneMat,
      0.065,
    );
    addBrace(
      new THREE.Vector3(xBase, 1.2, legZ * 0.92),
      new THREE.Vector3(xBase, 3.4, -legZ * 0.92),
      champagneMat,
      0.065,
    );
    addBrace(
      new THREE.Vector3(xBase, 3.4, -legZ * 0.92),
      new THREE.Vector3(xBase, 5.4, legZ * 0.92),
      champagneMat,
      0.065,
    );
    addBrace(
      new THREE.Vector3(xBase, 3.4, legZ * 0.92),
      new THREE.Vector3(xBase, 5.4, -legZ * 0.92),
      champagneMat,
      0.065,
    );
  }

  // Grand curved golden overhead arch rim at walk-through crown
  const crownArch = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.95, 0.16, 10, 28, Math.PI)),
    goldMetalMat,
  );
  crownArch.position.set(0, 2.6, 1.48);
  tower.add(crownArch);
  const crownArchBack = crownArch.clone();
  crownArchBack.position.z = -1.48;
  tower.add(crownArchBack);

  // Horizontal marquee stage deck at y = 5.6
  const deckGeo = trackGeo(new THREE.BoxGeometry(7.2, 0.4, 3.8));
  const deck = new THREE.Mesh(deckGeo, navyVelvetMat);
  deck.position.set(0, 5.55, 0);
  deck.castShadow = true;
  tower.add(deck);

  const deckRim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(7.45, 0.15, 4.05)),
    goldMetalMat,
  );
  deckRim.position.set(0, 5.74, 0);
  tower.add(deckRim);

  // Marquee deck perimeter light bulbs
  for (let i = 0; i < 13; i++) {
    const bx = -3.3 + (i / 12) * 6.6;
    for (const bz of [-2.02, 2.02]) {
      const bulb = new THREE.Mesh(bulbSphereGeo, bulbMaterials[i % bulbMaterials.length]);
      bulb.scale.setScalar(1.05);
      bulb.position.set(bx, 5.55, bz);
      tower.add(bulb);
    }
  }

  // Giant Double-Sided "2027" Marquee Billboard perched at y = 6.82
  const marqueeBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(5.6, 1.98, 0.5)),
    goldMetalMat,
  );
  marqueeBox.position.set(0, 6.82, 1.4);
  marqueeBox.castShadow = true;
  tower.add(marqueeBox);

  const marqueeFaceMat = trackMat(
    new THREE.MeshBasicMaterial({ map: marqueeYearTex }),
  );
  const marqueeFaceGeo = trackGeo(new THREE.PlaneGeometry(5.25, 1.75));
  const mfFront = new THREE.Mesh(marqueeFaceGeo, marqueeFaceMat);
  mfFront.position.set(0, 6.82, 1.67);
  tower.add(mfFront);
  const mfBack = new THREE.Mesh(marqueeFaceGeo, marqueeFaceMat);
  mfBack.position.set(0, 6.82, -1.67);
  mfBack.rotation.y = Math.PI;
  tower.add(mfBack);

  const marqueeBoxBack = marqueeBox.clone();
  marqueeBoxBack.position.z = -1.4;
  tower.add(marqueeBoxBack);

  // Side connector frames so marquee reads solidly from 360°
  const sideFrameGeo = trackGeo(new THREE.BoxGeometry(0.28, 1.85, 2.8));
  const sfL = new THREE.Mesh(sideFrameGeo, navyVelvetMat);
  sfL.position.set(-2.6, 6.82, 0);
  const sfR = sfL.clone();
  sfR.position.x = 2.6;
  tower.add(sfL, sfR);

  // Lower Countdown Sub-Banner right beneath the 2027 board (both sides!)
  const subBannerMat = trackMat(
    new THREE.MeshBasicMaterial({ map: subBannerTex }),
  );
  const subBannerGeo = trackGeo(new THREE.PlaneGeometry(4.6, 0.62));
  const sbFront = new THREE.Mesh(subBannerGeo, subBannerMat);
  sbFront.position.set(0, 5.15, 1.72);
  tower.add(sbFront);
  const sbBack = new THREE.Mesh(subBannerGeo, subBannerMat);
  sbBack.position.set(0, 5.15, -1.72);
  sbBack.rotation.y = Math.PI;
  tower.add(sbBack);

  // Upper landing collar (where the NYE Ball drops to!)
  const landingRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.62, 0.14, 10, 28)),
    goldMetalMat,
  );
  landingRing.rotation.x = Math.PI / 2;
  landingRing.position.set(0, 7.95, 0);
  tower.add(landingRing);

  // Vertical Chrome Drop Mast (y = 5.7 -> y = 14.9)
  const mast = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 9.2, 16)),
    silverMetalMat,
  );
  mast.position.set(0, 10.3, 0);
  tower.add(mast);

  // Glowing golden mast rings
  for (let r = 0; r < 4; r++) {
    const mr = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 18)),
      goldMetalMat,
    );
    mr.rotation.x = Math.PI / 2;
    mr.position.set(0, 8.95 + r * 1.45, 0);
    tower.add(mr);
  }

  // Spinning Starburst Finial at apex (y = 15.35)
  const apexGroup = new THREE.Group();
  apexGroup.position.set(0, 15.35, 0);
  const apexStar = new THREE.Mesh(starGeo, goldMetalMat);
  apexStar.scale.setScalar(1.75);
  apexGroup.add(apexStar);
  const apexHalo = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xffe484,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  );
  apexHalo.scale.setScalar(3.2);
  apexGroup.add(apexHalo);
  tower.add(apexGroup);
  spinningStars.push(apexStar);

  // Twin Sweeping Sky Searchlights from the upper deck (narrow apex at origin, flares skyward!)
  const beamGeo = trackGeo(new THREE.ConeGeometry(2.8, 18, 16, 1, true));
  beamGeo.translate(0, -9, 0);
  beamGeo.rotateX(Math.PI);
  const searchBeamMatA = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfff0aa,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const searchBeamMatB = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x8be2ff,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const beamPivotL = new THREE.Group();
  beamPivotL.position.set(-2.6, 7.95, 0);
  const beamL = new THREE.Mesh(beamGeo, searchBeamMatA);
  beamPivotL.add(beamL);
  tower.add(beamPivotL);

  const beamPivotR = new THREE.Group();
  beamPivotR.position.set(2.6, 7.95, 0);
  const beamR = new THREE.Mesh(beamGeo, searchBeamMatB);
  beamPivotR.add(beamR);
  tower.add(beamPivotR);

  // Re-usable upper anchor post cap decorative orbs
  const upperOrbGeo = trackGeo(new THREE.SphereGeometry(0.28, 12, 10));
  for (const sx of [-3.4, 3.4]) {
    for (const sz of [-1.75, 1.75]) {
      const orb = new THREE.Mesh(upperOrbGeo, roseFoilMat);
      orb.position.set(sx, 6.08, sz);
      tower.add(orb);
    }
  }

  // ---------------------------------------------------------------------------
  // 2. THE GIANT SPARKLING NYE CRYSTAL BALL (Slides smoothly down the mast!)
  // ---------------------------------------------------------------------------
  const ballGroup = new THREE.Group();
  ballGroup.name = 'NYECrystalBall';
  const BALL_TOP_Y = 12.65;
  const BALL_BOT_Y = 9.55;
  ballGroup.position.set(0, BALL_TOP_Y, 0);
  tower.add(ballGroup);

  const crystalSphere = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(1.66, 2)),
    ballShellMat,
  );
  ballGroup.add(crystalSphere);

  // Faceted glittering outer wireframe lattice
  const wireBall = new THREE.Mesh(
    trackGeo(new THREE.IcosahedronGeometry(1.7, 2)),
    trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        wireframe: true,
        transparent: true,
        opacity: 0.45,
      }),
    ),
  );
  ballGroup.add(wireBall);

  // Inner warm pulsing core
  const innerCore = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(1.08, 12, 10)),
    ballInnerMat,
  );
  ballGroup.add(innerCore);

  // Golden gyro halo rings encircling the giant ball
  const ballRing1 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.92, 0.075, 8, 32)),
    goldMetalMat,
  );
  const ballRing2 = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(2.12, 0.055, 8, 32)),
    silverMetalMat,
  );
  ballRing2.rotation.x = Math.PI * 0.42;
  ballGroup.add(ballRing1, ballRing2);

  // Soft sparkling glow sprite enveloping the ball
  const ballGlow = new THREE.Sprite(ballGlowSpriteMat);
  ballGlow.scale.setScalar(6.2);
  ballGroup.add(ballGlow);

  // Ring of 16 bright mini star-bulbs orbiting the ball equator
  const ballBulbRing = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bulb = new THREE.Mesh(bulbSphereGeo, bulbMaterials[i % bulbMaterials.length]);
    bulb.scale.setScalar(1.3);
    bulb.position.set(Math.cos(a) * 1.92, 0, Math.sin(a) * 1.92);
    ballBulbRing.add(bulb);
  }
  ballGroup.add(ballBulbRing);

  // ---------------------------------------------------------------------------
  // 3. Balloon Columns, Overhead Party Bunting & Village Party Props
  // ---------------------------------------------------------------------------
  // Framing Cloverfield Square entrances
  createBalloonBundle(-4.8, 4.2, 1.05, true);
  createBalloonBundle(4.8, 4.2, 1.05, true);
  createBalloonBundle(-9.8, -7.2, 1.0, true);
  createBalloonBundle(9.8, -7.2, 1.0, true);

  // Framing Home Burrow porch!
  createBalloonBundle(-5.4, 17.5, 0.92, true);
  createBalloonBundle(5.4, 17.5, 0.92, true);

  // Near the Cloverfield Square Grand Tree & Order Board
  createBalloonBundle(-10.4, -12.0, 0.9, true);
  createBalloonBundle(13.2, -11.5, 0.9, true);

  // Mini New Year's balloon clusters next to the other 2 grand holiday trees!
  HOLIDAY_TREE_SPOTS.slice(1).forEach((spot) => {
    createBalloonBundle(spot.x + 2.6, spot.z + 1.8, 0.85, true);
    createBalloonBundle(spot.x - 2.4, spot.z + 2.2, 0.78, false);
  });

  // Sweeping festive pennant bunting stretching between square columns & the NYE tower!
  const pennantGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.56, 3));
  pennantGeo.rotateX(Math.PI);
  const pennantMats = [goldMetalMat, silverMetalMat, roseFoilMat, aquaFoilMat, violetFoilMat];
  const cordMat = trackMat(new THREE.LineBasicMaterial({ color: 0xffd56a, transparent: true, opacity: 0.9 }));

  const addBuntingSpan = (
    p1: [number, number, number],
    p2: [number, number, number],
    count: number,
    sag: number,
    seed: number,
  ) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const x = p1[0] + (p2[0] - p1[0]) * t;
      const z = p1[2] + (p2[2] - p1[2]) * t;
      const y = p1[1] + (p2[1] - p1[1]) * t - Math.sin(t * Math.PI) * sag;
      pts.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < count) {
        const flag = new THREE.Mesh(pennantGeo, pennantMats[(i + seed) % pennantMats.length]);
        flag.position.set(x, y - 0.25, z);
        flag.rotation.y = Math.atan2(p2[0] - p1[0], p2[2] - p1[2]) + Math.PI * 0.5;
        group.add(flag);
      }
    }
    const lineGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
    group.add(new THREE.Line(lineGeo, cordMat));
  };

  addBuntingSpan([-3.2, ty + 5.75, -13.9], [-9.8, getTerrainHeight(-9.8, -7.2) + 3.0, -7.2], 12, 0.72, 0);
  addBuntingSpan([3.2, ty + 5.75, -13.9], [12.4, getTerrainHeight(12.4, -11.5) + 3.2, -11.5], 12, 0.55, 2);
  addBuntingSpan([-9.8, getTerrainHeight(-9.8, -7.2) + 3.0, -7.2], [-4.8, getTerrainHeight(-4.8, 4.2) + 3.0, 4.2], 11, 0.75, 1);
  addBuntingSpan([9.8, getTerrainHeight(9.8, -7.2) + 3.0, -7.2], [4.8, getTerrainHeight(4.8, 4.2) + 3.0, 4.2], 11, 0.75, 3);

  // ---------------------------------------------------------------------------
  // 4. Giant Golden Top-Hat Countdown Clock Stand (East side of square)
  // ---------------------------------------------------------------------------
  const clockStand = new THREE.Group();
  const csx = 8.4;
  const csz = -11.4;
  clockStand.position.set(csx, getTerrainHeight(csx, csz), csz);
  clockStand.rotation.y = -0.58;
  group.add(clockStand);

  const standBase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.95, 1.12, 0.35, 16)),
    navyVelvetMat,
  );
  standBase.position.y = 0.18;
  standBase.castShadow = true;
  const standPillar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 2.25, 14)),
    goldMetalMat,
  );
  standPillar.position.y = 1.4;
  standPillar.castShadow = true;
  clockStand.add(standBase, standPillar);

  const clockRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.12, 1.12, 0.28, 24)),
    goldMetalMat,
  );
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.y = 2.95;
  clockStand.add(clockRim);

  const clockFace = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.98, 24)),
    trackMat(new THREE.MeshBasicMaterial({ map: clockTex })),
  );
  clockFace.position.set(0, 2.95, 0.16);
  const clockFaceBack = clockFace.clone();
  clockFaceBack.position.z = -0.16;
  clockFaceBack.rotation.y = Math.PI;
  clockStand.add(clockFace, clockFaceBack);

  // Spinning golden clock hands (front face)
  const minuteHand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.68, 0.04)),
    navyVelvetMat,
  );
  minuteHand.geometry.translate(0, 0.26, 0);
  minuteHand.position.set(0, 2.95, 0.19);
  const hourHand = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.1, 0.46, 0.04)),
    roseFoilMat,
  );
  hourHand.geometry.translate(0, 0.16, 0);
  hourHand.position.set(0, 2.95, 0.21);
  clockStand.add(minuteHand, hourHand);

  // Jaunty giant party Top Hat perched atop the countdown clock!
  const topHat = new THREE.Group();
  const hatBrim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.92, 0.96, 0.12, 18)),
    navyVelvetMat,
  );
  const hatCrown = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.62, 0.56, 0.95, 18)),
    navyVelvetMat,
  );
  hatCrown.position.y = 0.5;
  const hatBand = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.585, 0.575, 0.22, 18)),
    goldMetalMat,
  );
  hatBand.position.y = 0.2;
  topHat.add(hatBrim, hatCrown, hatBand);
  topHat.position.set(0.28, 4.02, 0);
  topHat.rotation.z = -0.22;
  clockStand.add(topHat);

  // ---------------------------------------------------------------------------
  // 5. Sparkling Apple Cider Fizz Table (West side of square)
  // ---------------------------------------------------------------------------
  const ciderTable = new THREE.Group();
  const ctbx = -8.4;
  const ctbz = -2.8;
  ciderTable.position.set(ctbx, getTerrainHeight(ctbx, ctbz), ctbz);
  group.add(ciderTable);

  const tableCloth = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.18, 1.38, 1.05, 18)),
    linenMat,
  );
  tableCloth.position.y = 0.52;
  tableCloth.castShadow = true;
  const tableTrim = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(1.21, 0.06, 8, 22)),
    goldMetalMat,
  );
  tableTrim.rotation.x = Math.PI / 2;
  tableTrim.position.y = 1.04;
  const tableRunner = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.2, 1.2, 0.04, 18)),
    navyVelvetMat,
  );
  tableRunner.position.y = 1.06;
  ciderTable.add(tableCloth, tableTrim, tableRunner);

  // Tiered Golden Cider Glass Pyramid (3-2-1 cozy glow!)
  const glassGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.06, 0.28, 10));
  const pyramidLevels: Array<[number, number, number]> = [
    [0, 1.22, 0.3],
    [0.24, 1.22, -0.14],
    [-0.24, 1.22, -0.14],
    [0, 1.22, 0],
    [-0.13, 1.5, 0.08],
    [0.13, 1.5, 0.08],
    [0, 1.5, -0.14],
    [0, 1.78, 0],
  ];
  pyramidLevels.forEach(([gx, gy, gz]) => {
    const gMesh = new THREE.Mesh(glassGeo, ciderGlassMat);
    gMesh.position.set(gx, gy, gz);
    ciderTable.add(gMesh);
  });

  // Party horns & shiny foil star centerpiece
  const hornGeo = trackGeo(new THREE.ConeGeometry(0.1, 0.52, 8));
  const horn1 = new THREE.Mesh(hornGeo, roseFoilMat);
  horn1.position.set(-0.68, 1.15, 0.38);
  horn1.rotation.set(0.18, 0.4, 1.32);
  const horn2 = new THREE.Mesh(hornGeo, aquaFoilMat);
  horn2.position.set(0.72, 1.15, -0.25);
  horn2.rotation.set(-0.22, -0.6, -1.28);
  const centerpiece = new THREE.Mesh(starGeo, goldMetalMat);
  centerpiece.scale.setScalar(0.55);
  centerpiece.position.set(0, 2.22, 0);
  ciderTable.add(horn1, horn2, centerpiece);
  spinningStars.push(centerpiece);

  // ---------------------------------------------------------------------------
  // 6. Choreographed Aerial Fireworks Show (InstancedMesh, zero per-frame alloc!)
  // ---------------------------------------------------------------------------
  const SPARKS_PER_BURST = 56;
  const BURST_DEFS: Array<{ x: number; y: number; z: number; phase: number; cycle: number; c1: number; c2: number; r: number }> = [
    { x: -11.5, y: 12.6, z: -18.5, phase: 0.0, cycle: 4.8, c1: 0xffb703, c2: 0xff3f8e, r: 5.2 },
    { x: 11.8, y: 13.4, z: -19.5, phase: 1.5, cycle: 5.2, c1: 0x00b4d8, c2: 0xfff3b0, r: 5.5 },
    { x: 0.0, y: 15.8, z: -19.0, phase: 3.1, cycle: 4.4, c1: 0xffd000, c2: 0x8a2be2, r: 5.8 },
    { x: -5.2, y: 14.0, z: -24.5, phase: 2.3, cycle: 5.6, c1: 0x22c55e, c2: 0xff5fa2, r: 4.8 },
  ];
  const totalSparks = BURST_DEFS.length * SPARKS_PER_BURST;
  const sparkGeo = trackGeo(new THREE.OctahedronGeometry(0.24, 0));
  const sparkMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.98,
    }),
  );
  const fireworksMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, totalSparks);
  fireworksMesh.frustumCulled = false;
  group.add(fireworksMesh);

  const bursts: FireworkBurst[] = BURST_DEFS.map((d, bi) => {
    const dirs = new Float32Array(SPARKS_PER_BURST * 3);
    for (let i = 0; i < SPARKS_PER_BURST; i++) {
      // Fibonacci sphere distribution for gorgeous even peony firework bursts!
      const u = (i + 0.5) / SPARKS_PER_BURST;
      const phi = Math.acos(1 - 2 * u);
      const theta = i * 2.39996323 + bi * 1.1;
      const jitter = 0.78 + ((i * 37) % 10) * 0.045;
      dirs[i * 3] = Math.sin(phi) * Math.cos(theta) * jitter;
      dirs[i * 3 + 1] = Math.cos(phi) * jitter;
      dirs[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * jitter;
    }
    return {
      originX: d.x,
      originY: d.y,
      originZ: d.z,
      phaseOffset: d.phase,
      cycleSec: d.cycle,
      colorA: d.c1,
      colorB: d.c2,
      radius: d.r,
      startIdx: bi * SPARKS_PER_BURST,
      count: SPARKS_PER_BURST,
      dirs,
    };
  });

  // ---------------------------------------------------------------------------
  // 7. Gentle Falling Gold/Silver/Rose Confetti around Cloverfield Square
  // ---------------------------------------------------------------------------
  const CONFETTI_COUNT = 140;
  const confettiGeo = trackGeo(new THREE.PlaneGeometry(0.18, 0.1));
  const confettiMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      side: THREE.DoubleSide,
    }),
  );
  const confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, CONFETTI_COUNT);
  confettiMesh.frustumCulled = false;
  const confettiPieces: ConfettiPiece[] = [];
  for (let i = 0; i < CONFETTI_COUNT; i++) {
    const r = 1.5 + (((i * 73) % 100) / 100) * 14.5;
    const a = ((i * 137.5) % 360) * (Math.PI / 180);
    confettiPieces.push({
      x: tx + Math.cos(a) * r,
      z: tz + 5.5 + Math.sin(a) * r,
      speed: 0.9 + ((i * 19) % 11) * 0.12,
      phase: i * 0.43,
      spinX: 1.6 + (i % 5) * 0.5,
      spinY: 2.1 + (i % 4) * 0.45,
      sway: 0.5 + (i % 3) * 0.25,
      scale: 0.8 + (i % 4) * 0.2,
      yOffset: ((i * 31) % 100) / 100,
    });
    confettiMesh.setColorAt(i, _tmpColor.setHex(NYE_PALETTE[i % NYE_PALETTE.length]));
  }
  if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
  group.add(confettiMesh);

  // Track sub-banner text updates so we only repaint canvas when text changes!
  let lastSubBannerText = 'HAPPY NEW YEAR!';

  // ---------------------------------------------------------------------------
  // Animation Loop (Zero allocations!)
  // ---------------------------------------------------------------------------
  const update = (time: number) => {
    // 1. Dramatic looping NYE Ball Drop cycle (22 seconds total!)
    //    0..10s : Countdown 10 -> 1, ball glides smoothly down the mast
    //   10..15s : MIDNIGHT! Ball flashes gold/rainbow at bottom, rapid glow & celebratory spin
    //   15..22s : Ball rises gracefully back to top for next drop
    const cycle = time % 22;
    let ballT = 0; // 0 = top, 1 = bottom
    let celebrating = false;
    let bannerText = 'HAPPY NEW YEAR!';
    let bannerAccent = '#ffd452';

    if (cycle < 10) {
      ballT = cycle / 10;
      const secsLeft = Math.max(1, Math.ceil(10 - cycle));
      bannerText = `COUNTDOWN: ${secsLeft}...`;
      bannerAccent = secsLeft <= 3 ? '#ff7fb3' : '#ffd452';
    } else if (cycle < 15.2) {
      ballT = 1;
      celebrating = true;
      bannerText = `HAPPY ${NYE_YEAR}!!`;
      bannerAccent = Math.floor(time * 4) % 2 === 0 ? '#ffd452' : '#56d8ff';
    } else {
      const upFrac = (cycle - 15.2) / 6.8;
      // Smooth ease-in-out return to top
      ballT = 1 - (0.5 - 0.5 * Math.cos(upFrac * Math.PI));
      bannerText = `CHEERS TO ${NYE_YEAR}!`;
      bannerAccent = '#ffd452';
    }

    if (bannerText !== lastSubBannerText) {
      lastSubBannerText = bannerText;
      createSubBannerTexture(subBannerCanvas, bannerText, bannerAccent);
      subBannerTex.needsUpdate = true;
    }

    ballGroup.position.y = BALL_TOP_Y + (BALL_BOT_Y - BALL_TOP_Y) * ballT;
    const ballSpin = celebrating ? 2.4 : 0.65;
    crystalSphere.rotation.y = time * ballSpin;
    wireBall.rotation.y = -time * (ballSpin * 0.7);
    ballRing1.rotation.y = time * (ballSpin * 1.1);
    ballRing1.rotation.x = Math.sin(time * 0.9) * 0.35;
    ballRing2.rotation.z = -time * (ballSpin * 0.95);
    ballBulbRing.rotation.y = time * 1.4;

    const pulse = celebrating
      ? 1.15 + 0.35 * Math.sin(time * 12)
      : 0.92 + 0.14 * Math.sin(time * 3.8);
    ballShellMat.emissiveIntensity = celebrating ? 1.55 + Math.sin(time * 10) * 0.35 : 0.95 + Math.sin(time * 3.2) * 0.2;
    ballGlow.scale.setScalar(celebrating ? 7.6 * pulse : 5.8 * pulse);
    if (celebrating) {
      const hue = (time * 0.9) % 1;
      _tmpColor.setHSL(hue, 0.75, 0.72);
      ballShellMat.emissive.copy(_tmpColor);
      ballGlowSpriteMat.color.copy(_tmpColor);
    } else {
      ballShellMat.emissive.setHex(0xffd56a);
      ballGlowSpriteMat.color.setHex(0xffe896);
    }

    // 2. Sweeping Sky Searchlights
    beamPivotL.rotation.z = Math.sin(time * 0.65) * 0.42 + 0.24;
    beamPivotL.rotation.x = Math.cos(time * 0.45) * 0.22;
    beamPivotR.rotation.z = -Math.sin(time * 0.65 + 0.9) * 0.42 - 0.24;
    beamPivotR.rotation.x = Math.sin(time * 0.48) * 0.22;
    searchBeamMatA.opacity = celebrating ? 0.22 : 0.12;
    searchBeamMatB.opacity = celebrating ? 0.2 : 0.11;

    // 3. Countdown Clock Hands (tick toward midnight during countdown!)
    minuteHand.rotation.z = celebrating
      ? 0
      : -((10 - Math.min(10, cycle)) * 0.08 + Math.sin(time * 0.3) * 0.02);
    hourHand.rotation.z = celebrating ? 0 : -0.05;

    // 4. Twinkling bulb channel modulation
    bulbGlowMat.color.setHSL(0.13, 0.95, 0.72 + 0.16 * Math.sin(time * 5.0));
    bulbGlowRoseMat.color.setHSL(0.91, 0.9, 0.68 + 0.16 * Math.sin(time * 5.0 + 2.1));
    bulbGlowAquaMat.color.setHSL(0.54, 0.95, 0.68 + 0.16 * Math.sin(time * 5.0 + 4.2));

    // 5. Bobbing helium balloons & spinning foil stars
    for (let i = 0; i < floatingBalloons.length; i++) {
      const fb = floatingBalloons[i];
      fb.obj.position.y = fb.baseY + Math.sin(time * 1.9 + fb.phase) * fb.amp;
      fb.obj.rotation.z = Math.sin(time * 1.2 + fb.phase) * 0.06;
    }
    for (let i = 0; i < spinningStars.length; i++) {
      spinningStars[i].rotation.y = time * 1.15 + i * 0.8;
    }

    // 6. Choreographed Aerial Fireworks Bursts
    const burstSpeedBoost = celebrating ? 1.38 : 1.0;
    for (let bi = 0; bi < bursts.length; bi++) {
      const b = bursts[bi];
      const localT = ((time * burstSpeedBoost + b.phaseOffset) % b.cycleSec) / b.cycleSec;
      // Active explosion lasts 0..0.62 of cycle; rest is brief pause
      const active = localT < 0.62;
      const frac = active ? localT / 0.62 : 1;
      const easeOut = 1 - Math.pow(1 - frac, 2.35);
      const fade = active ? Math.max(0, 1 - Math.pow(frac, 1.85)) : 0;
      const gravityDrop = active ? frac * frac * 3.1 : 0;
      const dist = easeOut * b.radius;
      const s = active ? (0.35 + (1 - frac) * 0.95) * (celebrating ? 1.25 : 1.0) : 0.0001;

      for (let i = 0; i < b.count; i++) {
        const idx = b.startIdx + i;
        const dx = b.dirs[i * 3];
        const dy = b.dirs[i * 3 + 1];
        const dz = b.dirs[i * 3 + 2];
        _dummy.position.set(
          b.originX + dx * dist,
          b.originY + dy * dist - gravityDrop,
          b.originZ + dz * dist,
        );
        _dummy.rotation.set(time * 2 + i, time * 1.6, 0);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        fireworksMesh.setMatrixAt(idx, _dummy.matrix);

        _tmpColor.setHex(i % 2 === 0 ? b.colorA : b.colorB).multiplyScalar(0.55 + fade * 0.9);
        fireworksMesh.setColorAt(idx, _tmpColor);
      }
    }
    fireworksMesh.instanceMatrix.needsUpdate = true;
    if (fireworksMesh.instanceColor) fireworksMesh.instanceColor.needsUpdate = true;

    // 7. Gentle Swirling Falling Confetti
    const heightSpan = 16;
    const extraFall = celebrating ? 1.6 : 1.0;
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const c = confettiPieces[i];
      const normY = (c.yOffset + (time * c.speed * extraFall) / heightSpan) % 1;
      const y = ty + heightSpan * (1 - normY) + 0.5;
      _dummy.position.set(
        c.x + Math.sin(time * 1.4 + c.phase) * c.sway,
        y,
        c.z + Math.cos(time * 1.1 + c.phase) * c.sway * 0.8,
      );
      _dummy.rotation.set(time * c.spinX + c.phase, time * c.spinY, c.phase);
      _dummy.scale.setScalar(c.scale);
      _dummy.updateMatrix();
      confettiMesh.setMatrixAt(i, _dummy.matrix);
    }
    confettiMesh.instanceMatrix.needsUpdate = true;
  };

  // Run one initial tick so fireworks & ball pose start cleanly even before first frame!
  update(3.2);

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
  };

  return { group, update, dispose };
}
