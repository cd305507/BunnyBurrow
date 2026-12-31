import * as THREE from 'three';
import { setFittedFont, signFont, signTextFont } from './signLettering';
import { freezeStaticTree } from './outdoorPerf';
import { ARCADE_BOOTH_LOCATIONS, getTerrainHeight } from './worldData';

/**
 * Unified Downtown Cloverfield Arcade Plaza & Walk-Through Entrance Archway.
 *
 * Visually ties all 4 Downtown Arcade Row booths (Hare-Vester, Root & Loot,
 * Bunny Brigade, Hop-Run) onto a single raised, terrain-hugging concrete
 * promenade pad with curb edging, painted arcade stripes, festoon lamp posts,
 * game-color booth medallions, and a bright "ARCADE" marquee entrance arch
 * facing Cloverfield Square.
 *
 * Zero extra scene lights are added; glow is achieved via emissive bulbs and
 * crisp procedural CanvasTextures with full resource disposal.
 */

export interface ArcadePlazaSystem {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

function createConcreteTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm sunlit architectural concrete base
  ctx.fillStyle = '#dddad0';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle aggregate speckle for tactile stone/concrete realism
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 0.7 + rand() * 1.4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(110,106,96,0.14)';
    ctx.fillRect(x, y, r, r);
  }

  // Crisp concrete expansion-joint grid (2x2 slabs per tile)
  ctx.strokeStyle = 'rgba(112, 108, 98, 0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 253);
  ctx.beginPath();
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  // Subtle inner bevel highlight
  ctx.strokeStyle = 'rgba(255, 255, 250, 0.36)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.strokeRect(132, 4, 120, 120);
  ctx.strokeRect(4, 132, 120, 120);
  ctx.strokeRect(132, 132, 120, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 14);
  tex.anisotropy = 4;
  return tex;
}

function createArcadeMarqueeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 224;
  const ctx = canvas.getContext('2d')!;

  // Rich retro cobalt-navy sign panel
  const bg = ctx.createLinearGradient(0, 0, 0, 224);
  bg.addColorStop(0, '#182c61');
  bg.addColorStop(0.52, '#22408a');
  bg.addColorStop(1, '#12214a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 224);

  // Diagonal candy/retro accent stripes in corners
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = '#5eead4';
  for (let i = -2; i < 12; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 88, 0);
    ctx.lineTo(i * 88 + 30, 0);
    ctx.lineTo(i * 88 - 22, 224);
    ctx.lineTo(i * 88 - 52, 224);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer coral + inner warm-gold marquee frames
  ctx.strokeStyle = '#ff6b6b';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 748, 204);
  ctx.strokeStyle = '#ffd54f';
  ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, 724, 180);

  // Pixel star icons flanking the title
  const drawStar = (cx: number, cy: number, r: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const rad = i % 2 === 0 ? r : r * 0.44;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  };
  drawStar(78, 92, 24, '#ffd54f');
  drawStar(690, 92, 24, '#ffd54f');
  drawStar(124, 58, 10, '#6ce0ff');
  drawStar(644, 58, 10, '#ff8ac0');

  // Eyebrow kicker
  ctx.font = signTextFont(28);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#9be9ff';
  ctx.fillText('Cloverfield', 384, 50);

  // Big bold glowing "ARCADE" headline
  ctx.font = signFont(98);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#8d3600';
  ctx.strokeText('Arcade', 384, 114);
  const tg = ctx.createLinearGradient(0, 74, 0, 152);
  tg.addColorStop(0, '#fffbe0');
  tg.addColorStop(0.5, '#ffd74f');
  tg.addColorStop(1, '#ff9824');
  ctx.fillStyle = tg;
  ctx.fillText('Arcade', 384, 114);

  // Game list strip at bottom so it's unmistakable all 5 games live together
  ctx.fillStyle = 'rgba(10, 18, 42, 0.72)';
  ctx.fillRect(46, 160, 676, 36);
  ctx.strokeStyle = 'rgba(255, 213, 79, 0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(46, 160, 676, 36);

  const gameList = 'Hare-Vester · Root & Loot · Bunny Brigade · Hop-Run · Burrow Bedtime';
  setFittedFont(ctx, signTextFont, gameList, 24, 650);
  ctx.fillStyle = '#fff9df';
  ctx.fillText(gameList, 384, 180);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createStripePostTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fff8eb';
  ctx.fillRect(0, 0, 64, 128);
  ctx.fillStyle = '#e84855';
  for (let y = 0; y < 128; y += 32) {
    ctx.fillRect(0, y, 64, 16);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

/**
 * Build a smooth terrain-hugging concrete slab mesh with beveled vertical curb skirts
 * so edges never float on subtle slopes and top surface stays cleanly above grass.
 */
function buildTerrainHuggingPad(
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  segX: number,
  segZ: number,
  topOffset: number,
  skirtDepth: number,
): THREE.BufferGeometry {
  const cols = segX + 1;
  const rows = segZ + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const getPadY = (x: number, z: number) => getTerrainHeight(x, z) + topOffset;

  // Top face grid
  for (let iz = 0; iz <= segZ; iz++) {
    const fz = iz / segZ;
    const z = minZ + (maxZ - minZ) * fz;
    for (let ix = 0; ix <= segX; ix++) {
      const fx = ix / segX;
      const x = minX + (maxX - minX) * fx;
      positions.push(x, getPadY(x, z), z);
      uvs.push(fx, fz);
    }
  }
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * cols + ix;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Helper to extrude a vertical curb skirt edge downward so no edge ever floats
  const addSkirt = (points: Array<[number, number]>) => {
    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const y1 = getPadY(x1, z1);
      const y2 = getPadY(x2, z2);
      const base = positions.length / 3;
      positions.push(
        x1, y1, z1,
        x2, y2, z2,
        x1, y1 - skirtDepth, z1,
        x2, y2 - skirtDepth, z2,
      );
      uvs.push(0, 1, 1, 1, 0, 0, 1, 0);
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  };

  // North, South, East, West perimeter skirts (wound outward)
  const north: Array<[number, number]> = [];
  const south: Array<[number, number]> = [];
  const west: Array<[number, number]> = [];
  const east: Array<[number, number]> = [];
  for (let ix = 0; ix <= segX; ix++) {
    const x = minX + (maxX - minX) * (ix / segX);
    north.push([x, minZ]);
  }
  for (let ix = segX; ix >= 0; ix--) {
    const x = minX + (maxX - minX) * (ix / segX);
    south.push([x, maxZ]);
  }
  for (let iz = 0; iz <= segZ; iz++) {
    const z = minZ + (maxZ - minZ) * (iz / segZ);
    east.push([maxX, z]);
  }
  for (let iz = segZ; iz >= 0; iz--) {
    const z = minZ + (maxZ - minZ) * (iz / segZ);
    west.push([minX, z]);
  }
  addSkirt(north);
  addSkirt(east);
  addSkirt(south);
  addSkirt(west);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const BOOTH_ACCENT_HEX: Record<string, number> = {
  hare_vester: 0xf59e0b,    // Tractor gold
  root_loot: 0x22c55e,      // Burrow emerald
  brigade: 0xef4444,        // Brigade coral-red
  hop_run: 0x0ea5e9,        // Show-jump sky blue
  burrow_bedtime: 0x8b5cf6, // Twilight bedtime lavender
};

export function createArcadePlaza(): ArcadePlazaSystem {
  const group = new THREE.Group();
  group.name = 'CloverfieldArcadePlaza';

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

  const concreteTex = trackTex(createConcreteTileTexture());
  const marqueeTex = trackTex(createArcadeMarqueeTexture());
  const stripeTex = trackTex(createStripePostTexture());

  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b93a1,
      roughness: 0.78,
      metalness: 0.08,
    }),
  );
  const navyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e3570,
      roughness: 0.56,
      metalness: 0.24,
    }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xc98806,
      emissiveIntensity: 0.28,
      roughness: 0.24,
      metalness: 0.78,
    }),
  );
  const coralMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe84855,
      roughness: 0.42,
      metalness: 0.12,
    }),
  );
  const stripePostMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: stripeTex,
      roughness: 0.44,
      metalness: 0.08,
    }),
  );
  const bulbMatA = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff3a8 }));
  const bulbMatB = trackMat(new THREE.MeshBasicMaterial({ color: 0xff82b2 }));
  const bulbMatC = trackMat(new THREE.MeshBasicMaterial({ color: 0x73e6ff }));
  const bulbMats = [bulbMatA, bulbMatB, bulbMatC];

  // ---------------------------------------------------------------------------
  // 1. Unified Raised Concrete Promenade Block Under ALL 5 Downtown Arcade Booths
  // ---------------------------------------------------------------------------
  // Spans x = -41.2..-25.8, z = -28.6..33.4 (comfortably frames all 5 booths & Burrow Bedtime table)
  const mainPadGeo = trackGeo(
    buildTerrainHuggingPad(-41.2, -25.8, -28.6, 33.4, 8, 28, 0.12, 0.75),
  );
  const mainPad = new THREE.Mesh(mainPadGeo, concreteMat);
  mainPad.receiveShadow = true;
  group.add(mainPad);

  // Welcoming east entrance concrete apron connecting straight to Cloverfield Square path
  const entryPadGeo = trackGeo(
    buildTerrainHuggingPad(-26.2, -21.2, -8.8, 1.4, 3, 5, 0.115, 0.75),
  );
  const entryPad = new THREE.Mesh(entryPadGeo, concreteMat);
  entryPad.receiveShadow = true;
  group.add(entryPad);

  // Solid raised curb border rails framing the entire concrete arcade block (batched into 2 InstancedMeshes)
  const instDummy = new THREE.Object3D();
  const curbGeoUnit = trackGeo(new THREE.BoxGeometry(0.38, 0.24, 1));
  const curbMatricesA: THREE.Matrix4[] = [];
  const curbMatricesB: THREE.Matrix4[] = [];
  const addCurbBar = (x1: number, z1: number, x2: number, z2: number) => {
    const segs = 10;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz) / segs;
    const ang = Math.atan2(dx, dz);
    for (let i = 0; i < segs; i++) {
      const t = (i + 0.5) / segs;
      const cx = x1 + dx * t;
      const cz = z1 + dz * t;
      instDummy.position.set(cx, getTerrainHeight(cx, cz) + 0.14, cz);
      instDummy.rotation.set(0, ang, 0);
      instDummy.scale.set(1, 1, len + 0.08);
      instDummy.updateMatrix();
      (i % 2 === 0 ? curbMatricesA : curbMatricesB).push(instDummy.matrix.clone());
    }
  };
  addCurbBar(-41.2, -28.6, -25.8, -28.6); // North edge
  addCurbBar(-41.2, 33.4, -25.8, 33.4);   // South edge
  addCurbBar(-41.2, -28.6, -41.2, 33.4);  // West back edge
  addCurbBar(-25.8, -28.6, -25.8, -8.8);  // East north edge
  addCurbBar(-25.8, 1.4, -25.8, 33.4);    // East south edge

  const buildInst = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[],
    castShadow: boolean,
    receiveShadow: boolean,
  ) => {
    if (matrices.length === 0) return;
    const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
    for (let i = 0; i < matrices.length; i++) inst.setMatrixAt(i, matrices[i]);
    inst.instanceMatrix.needsUpdate = true;
    inst.castShadow = castShadow;
    inst.receiveShadow = receiveShadow;
    inst.computeBoundingSphere();
    group.add(inst);
  };
  buildInst(curbGeoUnit, curbMat, curbMatricesA, true, true);
  buildInst(curbGeoUnit, coralMat, curbMatricesB, true, true);

  // Bright painted connecting lane strip along the front of all 5 arcade stations (batched into 2 InstancedMeshes)
  const laneGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.04, 1));
  const downtownBooths = ARCADE_BOOTH_LOCATIONS.filter((b) => b.placement === 'downtown');
  const lanePoints: Array<[number, number]> = [
    [-29.2, -24.0],
    [-31.2, -10.5],
    [-30.5, 3.5],
    [-28.0, 17.5],
    [-28.8, 28.8],
  ];
  const laneMatricesGold: THREE.Matrix4[] = [];
  const laneMatricesNavy: THREE.Matrix4[] = [];
  for (let i = 0; i < lanePoints.length - 1; i++) {
    const [x1, z1] = lanePoints[i];
    const [x2, z2] = lanePoints[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const dist = Math.hypot(dx, dz);
    const steps = 6;
    const segLen = dist / steps;
    const yaw = Math.atan2(dx, dz);
    for (let s = 0; s < steps; s++) {
      const t = (s + 0.5) / steps;
      const lx = x1 + dx * t;
      const lz = z1 + dz * t;
      instDummy.position.set(lx, getTerrainHeight(lx, lz) + 0.145, lz);
      instDummy.rotation.set(0, yaw, 0);
      instDummy.scale.set(1, 1, segLen * 0.85);
      instDummy.updateMatrix();
      (s % 2 === 0 ? laneMatricesGold : laneMatricesNavy).push(instDummy.matrix.clone());
    }
  }
  buildInst(laneGeo, goldMat, laneMatricesGold, false, true);
  buildInst(laneGeo, navyMat, laneMatricesNavy, false, true);

  // Color-coded concrete medallion pads connecting each of the 4 booths visually
  downtownBooths.forEach((b) => {
    const hex = BOOTH_ACCENT_HEX[b.game] ?? 0xffd54f;
    const discMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.52,
        metalness: 0.14,
      }),
    );
    const padY = getTerrainHeight(b.x, b.z) + 0.135;
    const outer = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.15, 4.3, 0.06, 24)), curbMat);
    outer.position.set(b.x, padY, b.z);
    outer.receiveShadow = true;
    const ring = new THREE.Mesh(trackGeo(new THREE.RingGeometry(3.45, 3.92, 28)), discMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(b.x, padY + 0.035, b.z);
    ring.receiveShadow = true;
    group.add(outer, ring);
  });

  // ---------------------------------------------------------------------------
  // 2. Grand Walk-Through "CLOVERFIELD ARCADE" Entrance Archway
  // ---------------------------------------------------------------------------
  const archX = -24.2;
  const archZ = -3.7;
  const archY = getTerrainHeight(archX, archZ);
  const archGroup = new THREE.Group();
  archGroup.name = 'ArcadeEntranceArch';
  archGroup.position.set(archX, archY, archZ);
  // Rotate so marquee faces directly EAST toward Cloverfield Square (+X) and WEST into Arcade Row (-X)
  archGroup.rotation.y = Math.PI * 0.5;
  group.add(archGroup);

  const halfSpan = 3.9;
  const colH = 5.4;
  const footingGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.65, 1.15));
  const footingCapGeo = trackGeo(new THREE.BoxGeometry(1.28, 0.18, 1.28));
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.34, colH, 14));
  const collarGeo = trackGeo(new THREE.TorusGeometry(0.36, 0.08, 8, 16));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));

  for (const sx of [-halfSpan, halfSpan]) {
    const foot = new THREE.Mesh(footingGeo, navyMat);
    foot.position.set(sx, 0.32, 0);
    foot.castShadow = true;
    foot.receiveShadow = true;
    const cap = new THREE.Mesh(footingCapGeo, goldMat);
    cap.position.set(sx, 0.66, 0);
    const col = new THREE.Mesh(colGeo, stripePostMat);
    col.position.set(sx, 0.66 + colH * 0.5, 0);
    col.castShadow = true;
    const topCollar = new THREE.Mesh(collarGeo, goldMat);
    topCollar.rotation.x = Math.PI / 2;
    topCollar.position.set(sx, 0.66 + colH, 0);
    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 12, 10)), goldMat);
    finial.position.set(sx, 0.66 + colH + 0.38, 0);
    archGroup.add(foot, cap, col, topCollar, finial);
  }

  // Big Curved Steel Arch Overhead Beam
  const archBeam = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(halfSpan, 0.24, 10, 28, Math.PI)),
    navyMat,
  );
  archBeam.position.set(0, 0.66 + colH - 1.35, 0);
  archBeam.scale.set(1, 0.38, 1);
  archGroup.add(archBeam);

  // Double-Sided Illuminated Marquee Signboard ("CLOVERFIELD ARCADE · ALL 4 GAMES")
  const signFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.5, 2.55, 0.62)),
    goldMat,
  );
  signFrame.position.set(0, 6.25, 0);
  signFrame.castShadow = true;
  archGroup.add(signFrame);

  const signFaceMat = trackMat(new THREE.MeshBasicMaterial({ map: marqueeTex }));
  const signFaceGeo = trackGeo(new THREE.PlaneGeometry(8.15, 2.25));
  const sfFront = new THREE.Mesh(signFaceGeo, signFaceMat);
  sfFront.position.set(0, 6.25, 0.33);
  const sfBack = new THREE.Mesh(signFaceGeo, signFaceMat);
  sfBack.position.set(0, 6.25, -0.33);
  sfBack.rotation.y = Math.PI;
  archGroup.add(sfFront, sfBack);

  // Twinkling marquee bulb border + festoon bulbs batched into 3 InstancedMeshes (1 per animated bulbMat)
  const bulbBuckets: THREE.Matrix4[][] = [[], [], []];
  archGroup.updateMatrixWorld(true);
  const archWorldMatrix = archGroup.matrixWorld.clone();
  for (let i = 0; i < 15; i++) {
    const bx = -3.9 + (i / 14) * 7.8;
    for (const by of [4.95, 7.55]) {
      for (const bz of [-0.36, 0.36]) {
        instDummy.position.set(bx, by, bz);
        instDummy.rotation.set(0, 0, 0);
        instDummy.scale.set(1, 1, 1);
        instDummy.updateMatrix();
        const worldMat = new THREE.Matrix4().multiplyMatrices(archWorldMatrix, instDummy.matrix);
        bulbBuckets[(i + (by > 6 ? 1 : 0)) % bulbMats.length].push(worldMat);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Corner Promenade Lamp Bollards & Connecting Overhead String Lights
  // ---------------------------------------------------------------------------
  const postCoords: Array<[number, number]> = [
    [-26.2, -27.8],
    [-26.2, -16.2],
    [-26.2, 8.8],
    [-26.2, 21.4],
    [-26.2, 32.6],
  ];
  const postH = 3.8;
  const bollardFootGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.4, 0.45, 10));
  const bollardPoleGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, postH, 10));
  const lanternGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 8));

  const postTops: THREE.Vector3[] = [];
  postCoords.forEach(([px, pz], pi) => {
    const py = getTerrainHeight(px, pz) + 0.1;
    const foot = new THREE.Mesh(bollardFootGeo, navyMat);
    foot.position.set(px, py + 0.22, pz);
    const pole = new THREE.Mesh(bollardPoleGeo, stripePostMat);
    pole.position.set(px, py + 0.45 + postH * 0.5, pz);
    pole.castShadow = true;
    const topOrb = new THREE.Mesh(lanternGeo, bulbMats[pi % bulbMats.length]);
    topOrb.position.set(px, py + 0.45 + postH + 0.16, pz);
    group.add(foot, pole, topOrb);
    postTops.push(new THREE.Vector3(px, py + 0.45 + postH + 0.12, pz));
  });

  // Festoon cord & glowing bulbs linking Entrance Arch to North & South ends of Arcade Row!
  const cordMat = trackMat(new THREE.LineBasicMaterial({ color: 0x1e3570, transparent: true, opacity: 0.9 }));
  const addFestoon = (a: THREE.Vector3, b: THREE.Vector3, bulbs: number, sag = 0.72) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= bulbs; i++) {
      const t = i / bulbs;
      const x = a.x + (b.x - a.x) * t;
      const z = a.z + (b.z - a.z) * t;
      const y = a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * sag;
      pts.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < bulbs) {
        instDummy.position.set(x, y - 0.12, z);
        instDummy.rotation.set(0, 0, 0);
        instDummy.scale.set(1, 1, 1);
        instDummy.updateMatrix();
        bulbBuckets[i % bulbMats.length].push(instDummy.matrix.clone());
      }
    }
    const lineGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
    group.add(new THREE.Line(lineGeo, cordMat));
  };

  const archNorthTop = new THREE.Vector3(archX, archY + 5.8, archZ - halfSpan);
  const archSouthTop = new THREE.Vector3(archX, archY + 5.8, archZ + halfSpan);
  addFestoon(postTops[0], postTops[1], 10, 0.55);
  addFestoon(postTops[1], archNorthTop, 10, 0.65);
  addFestoon(archSouthTop, postTops[2], 10, 0.65);
  addFestoon(postTops[2], postTops[3], 10, 0.55);
  addFestoon(postTops[3], postTops[4], 10, 0.52);

  bulbBuckets.forEach((matsForBucket, idx) => {
    buildInst(bulbGeo, bulbMats[idx], matsForBucket, false, false);
  });

  // Entire plaza geometry is static (only bulb material colors animate), so freeze transforms!
  freezeStaticTree(group);

  const update = (time: number) => {
    bulbMatA.color.setHSL(0.13, 0.95, 0.72 + 0.18 * Math.sin(time * 4.5));
    bulbMatB.color.setHSL(0.93, 0.9, 0.68 + 0.18 * Math.sin(time * 4.5 + 2.1));
    bulbMatC.color.setHSL(0.54, 0.95, 0.68 + 0.18 * Math.sin(time * 4.5 + 4.2));
  };

  const dispose = () => {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
    for (const t of texs) t.dispose();
  };

  return { group, update, dispose };
}
