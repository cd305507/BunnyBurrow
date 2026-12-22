import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ProceduralMaterialSet } from './materials';

// ============================================================================
// Grand Hare Lodge — World Anchors, Interior Bounds & Collision Types
// ============================================================================
export const GRAND_LODGE_ID = 'grand_hare_lodge';

/** World position overlooking Pinecrest Lake & Pinecrest Mountain Town, clear of river/paths/town. */
export const GRAND_LODGE_POS = { x: -120, z: -182 };
export const GRAND_LODGE_ROTATION = 0.22; // Faces SSE across Pinecrest Lake & valley

/** Interior world anchor off-map around x = 1000. */
export const GRAND_LODGE_INTERIOR_CENTER = { x: 1000, z: 0 };
export const GRAND_LODGE_INTERIOR_HALF_W = 28; // 56m wide
export const GRAND_LODGE_INTERIOR_HALF_D = 20; // 40m deep
export const GRAND_LODGE_INTERIOR_HEIGHT = 22; // 22m cathedral ridge height

const COS_R = Math.cos(GRAND_LODGE_ROTATION);
const SIN_R = Math.sin(GRAND_LODGE_ROTATION);

/** Local position of front double-door threshold mat at the top of the grand front steps. */
export const GRAND_LODGE_DOOR_LOCAL = { x: 0, z: 18.4 };

/** World-space exterior doorway mat coordinates for HOUSE_DOORS. */
export const GRAND_LODGE_OUTSIDE_DOOR = {
  x: GRAND_LODGE_POS.x + GRAND_LODGE_DOOR_LOCAL.x * COS_R + GRAND_LODGE_DOOR_LOCAL.z * SIN_R,
  z: GRAND_LODGE_POS.z - GRAND_LODGE_DOOR_LOCAL.x * SIN_R + GRAND_LODGE_DOOR_LOCAL.z * COS_R,
};

export interface LodgeBoxCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blocksCamera?: boolean;
  cameraOnly?: boolean;
}

export interface GrandLodgeSystem {
  exteriorGroup: THREE.Group;
  interiorGroup: THREE.Group;
  /** Toggle exterior near/far LOD by camera distance, and step lazy interior building when nearby. */
  updateOutdoor: (
    camPos: THREE.Vector3,
    playerPos: THREE.Vector3,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => void;
  /** Animate subtle interior firelight embers / chandelier shimmer while inside. */
  updateInterior: (time: number) => void;
  /** Ensure the interior is 100% built & pre-compiled before stepping inside (e.g. fast travel / save load). */
  ensureInteriorBuilt: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => void;
  setInteriorVisible: (visible: boolean) => void;
  getExteriorWalkableHeight: (worldX: number, worldZ: number, actorY?: number) => number | null;
  resolveExteriorCollisions: (pos: THREE.Vector3, radius: number) => void;
  getInteriorFloorHeight: (worldX: number, worldZ: number, actorY?: number) => number;
  resolveInteriorCollisions: (pos: THREE.Vector3, radius: number) => void;
  clampInteriorCamera: (target: THREE.Vector3, desiredPos: THREE.Vector3) => void;
  dispose: () => void;
}

// ============================================================================
// Geometry Merging & Box-Transform Helpers
// ============================================================================
const _tmpMat4 = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler();
const _tmpPos = new THREE.Vector3();
const _tmpScale = new THREE.Vector3();

function prepGeoForMerge(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) {
    const cnt = g.attributes.position.count;
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
  }
  // Keep only standard attributes so mergeGeometries never fails on mismatched buffers
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  raw.dispose();
  return g;
}

function remapUvQuad(
  g: THREE.BufferGeometry,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
): THREE.BufferGeometry {
  const uv = g.attributes.uv as THREE.BufferAttribute | undefined;
  if (!uv) return g;
  const du = u1 - u0;
  const dv = v1 - v0;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, u0 + uv.getX(i) * du, v0 + uv.getY(i) * dv);
  }
  uv.needsUpdate = true;
  return g;
}

function transformGeo(
  raw: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
  uvQuad?: [number, number, number, number],
): THREE.BufferGeometry {
  const g = prepGeoForMerge(raw);
  if (uvQuad) {
    remapUvQuad(g, uvQuad[0], uvQuad[1], uvQuad[2], uvQuad[3]);
  }
  _tmpEuler.set(rx, ry, rz);
  _tmpQuat.setFromEuler(_tmpEuler);
  _tmpPos.set(x, y, z);
  _tmpScale.set(sx, sy, sz);
  _tmpMat4.compose(_tmpPos, _tmpQuat, _tmpScale);
  g.applyMatrix4(_tmpMat4);
  return g;
}

function makeTriPrismGeo(width: number, height: number, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hw = width * 0.5;
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, height);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth * 0.5);
  // Normalize UVs cleanly into [0,1] for atlas sampling
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  if (uv) {
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + hw) / Math.max(0.1, width), pos.getY(i) / Math.max(0.1, height));
    }
    uv.needsUpdate = true;
  }
  return geo;
}

class MaterialBucketMerger {
  private buckets = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(mat: THREE.Material, geo: THREE.BufferGeometry) {
    let arr = this.buckets.get(mat);
    if (!arr) {
      arr = [];
      this.buckets.set(mat, arr);
    }
    arr.push(geo);
  }

  flush(
    target: THREE.Group,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    opts?: { castShadow?: boolean; receiveShadow?: boolean },
  ) {
    for (const [mat, list] of this.buckets.entries()) {
      if (list.length === 0) continue;
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(trackGeo(merged), mat);
      mesh.castShadow = opts?.castShadow ?? false;
      mesh.receiveShadow = opts?.receiveShadow ?? false;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      target.add(mesh);
    }
    this.buckets.clear();
  }
}

// ============================================================================
// 4 Shared Procedural Texture Sheets (2048px Laptop / 1024px Phone)
// ============================================================================
interface LodgeTextureSheets {
  /** Sheet 1 (2x2): TL timber logs, TR snowy cedar shingles, BL honey floorboards, BR riverstone masonry */
  architecture: THREE.CanvasTexture;
  /** Sheet 2 (2x2): TL 2-storey bookshelf spines, TR woven lodge rug & plaid, BL wing doors & plaques, BR 4 bunny portraits + crest */
  decor: THREE.CanvasTexture;
  /** Sheet 3 (Full): Painterly sunlit mountain & Pinecrest Lake window panorama with mullions */
  windowVista: THREE.CanvasTexture;
  /** Sheet 4 (2x2): TL soft contact shadow, TR warm painted light pool, BL carrot lantern glass, BR hearth embers */
  lightShadow: THREE.CanvasTexture;
}

function makeSeededRand(seedInit: number) {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createLodgeTextureSheets(isMobile: boolean, maxAniso: number): LodgeTextureSheets {
  const S = isMobile ? 1024 : 2048;
  const H = S / 2;

  const finalize = (c: HTMLCanvasElement, repeat = false): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
    tex.anisotropy = Math.min(4, maxAniso);
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  };

  // --- SHEET 1: Architecture Atlas (2x2) ---
  // Note: Canvas y=0 is TOP, which maps to UV v=1.0!
  // So Canvas TOP half (y: 0..H) => UV v in [0.5, 1.0], BOTTOM half (y: H..S) => UV v in [0.0, 0.5].
  const c1 = document.createElement('canvas');
  c1.width = S;
  c1.height = S;
  const g1 = c1.getContext('2d')!;
  const r1 = makeSeededRand(104729);

  // TL (u: 0..0.5, v: 0.5..1.0): Stacked mountain cedar logs with chinking & shadow bevels
  {
    g1.fillStyle = '#7b4c2a';
    g1.fillRect(0, 0, H, H);
    const rows = 8;
    const rh = H / rows;
    for (let i = 0; i < rows; i++) {
      const y0 = i * rh;
      const grad = g1.createLinearGradient(0, y0, 0, y0 + rh);
      grad.addColorStop(0, '#5a3319');
      grad.addColorStop(0.16, '#8b5731');
      grad.addColorStop(0.48, '#a46b3e');
      grad.addColorStop(0.84, '#704120');
      grad.addColorStop(1, '#3d200e');
      g1.fillStyle = grad;
      g1.fillRect(0, y0, H, rh);
      // Warm cream chinking line between logs
      g1.fillStyle = 'rgba(232, 212, 178, 0.28)';
      g1.fillRect(0, y0 + rh - Math.max(2, rh * 0.06), H, Math.max(2, rh * 0.05));
      // Wood grain streaks
      for (let k = 0; k < 24; k++) {
        g1.strokeStyle = k % 2 === 0 ? 'rgba(65,34,14,0.22)' : 'rgba(218,168,112,0.14)';
        g1.lineWidth = Math.max(1, S * 0.0014);
        const gy = y0 + rh * (0.15 + r1() * 0.7);
        g1.beginPath();
        g1.moveTo(0, gy);
        g1.bezierCurveTo(H * 0.3, gy + (r1() - 0.5) * rh * 0.25, H * 0.7, gy + (r1() - 0.5) * rh * 0.25, H, gy);
        g1.stroke();
      }
    }
  }

  // TR (u: 0.5..1.0, v: 0.5..1.0): Deep alpine slate-cedar shingles with snowy frost dust
  {
    g1.save();
    g1.translate(H, 0);
    g1.fillStyle = '#3c4b59';
    g1.fillRect(0, 0, H, H);
    const rows = 12;
    const cols = 10;
    const rh = H / rows;
    const cw = H / cols;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      const offset = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x0 = c * cw + offset;
        const shade = Math.floor((r1() - 0.5) * 24);
        g1.fillStyle = `rgb(${62 + shade}, ${76 + shade}, ${92 + shade})`;
        g1.fillRect(x0 + 1, y0 + 1, cw - 2, rh - 2);
        // Bottom shadow lip under each shingle row
        g1.fillStyle = 'rgba(20, 26, 36, 0.35)';
        g1.fillRect(x0, y0 + rh - Math.max(2, rh * 0.14), cw, Math.max(2, rh * 0.14));
        // Subtle sunlit snow frost along upper shingle edges
        if (r < 5 || r1() > 0.65) {
          g1.fillStyle = `rgba(235, 246, 255, ${r < 3 ? 0.42 : 0.16})`;
          g1.fillRect(x0 + 2, y0 + 2, cw - 4, rh * 0.24);
        }
      }
    }
    g1.restore();
  }

  // BL (u: 0..0.5, v: 0..0.5): Warm honey-oak great hall floorboards with subtle bevels
  {
    g1.save();
    g1.translate(0, H);
    g1.fillStyle = '#b47a47';
    g1.fillRect(0, 0, H, H);
    const planks = 12;
    const ph = H / planks;
    for (let i = 0; i < planks; i++) {
      const y0 = i * ph;
      const warm = (r1() - 0.5) * 26;
      g1.fillStyle = `rgb(${182 + warm}, ${126 + warm * 0.75}, ${74 + warm * 0.5})`;
      g1.fillRect(0, y0, H, ph);
      // Soft plank groove
      g1.fillStyle = 'rgba(64, 35, 14, 0.34)';
      g1.fillRect(0, y0, H, Math.max(1.5, ph * 0.05));
      // Staggered butt joint
      const jx = ((i * 0.37 + 0.18) % 1) * H;
      g1.fillRect(jx, y0, Math.max(1.5, H * 0.004), ph);
      // Warm highlight grain
      g1.fillStyle = 'rgba(255, 224, 172, 0.12)';
      g1.fillRect(0, y0 + ph * 0.18, H, ph * 0.22);
    }
    g1.restore();
  }

  // BR (u: 0.5..1.0, v: 0..0.5): Cyclopean mountain riverstone masonry with warm mortar AO
  {
    g1.save();
    g1.translate(H, H);
    g1.fillStyle = '#5c5a57';
    g1.fillRect(0, 0, H, H);
    const rows = 9;
    const rh = H / rows;
    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      let cx = -(r % 2) * (H * 0.07);
      while (cx < H) {
        const sw = H * (0.12 + r1() * 0.12);
        const pad = Math.max(2.5, H * 0.008);
        const tone = Math.floor(118 + r1() * 44);
        const warmTint = Math.floor((r1() - 0.3) * 18);
        g1.fillStyle = `rgb(${tone + warmTint}, ${tone + Math.floor(warmTint * 0.5)}, ${tone - Math.floor(warmTint * 0.4)})`;
        g1.beginPath();
        g1.roundRect(cx + pad, y0 + pad, sw - pad * 2, rh - pad * 2, Math.max(4, H * 0.015));
        g1.fill();
        // Top sunlit bevel & bottom shadow bevel
        g1.fillStyle = 'rgba(255, 250, 238, 0.22)';
        g1.fillRect(cx + pad + 3, y0 + pad + 2, sw - pad * 2 - 6, rh * 0.16);
        g1.fillStyle = 'rgba(32, 30, 34, 0.26)';
        g1.fillRect(cx + pad + 3, y0 + rh - pad - rh * 0.16, sw - pad * 2 - 6, rh * 0.16);
        cx += sw;
      }
    }
    g1.restore();
  }

  // --- SHEET 2: Decor Atlas (2x2) ---
  const c2 = document.createElement('canvas');
  c2.width = S;
  c2.height = S;
  const g2 = c2.getContext('2d')!;
  const r2 = makeSeededRand(55901);

  // TL (u: 0..0.5, v: 0.5..1.0): Two-storey bookshelf colorful storybook spines & shelf shadows
  {
    g2.fillStyle = '#4a2b16';
    g2.fillRect(0, 0, H, H);
    const shelves = 6;
    const sh = H / shelves;
    const palette = ['#b83b3b', '#2f6d8c', '#3d7d4e', '#d18e2e', '#744c8c', '#c75d38', '#445a78', '#8c3d59'];
    for (let sIdx = 0; sIdx < shelves; sIdx++) {
      const y0 = sIdx * sh;
      // Dark interior alcove shadow
      g2.fillStyle = '#2b170b';
      g2.fillRect(0, y0 + sh * 0.1, H, sh * 0.78);
      let bx = H * 0.03;
      while (bx < H * 0.94) {
        const bw = H * (0.028 + r2() * 0.036);
        const bh = sh * (0.54 + r2() * 0.26);
        if (r2() > 0.1) {
          g2.fillStyle = palette[Math.floor(r2() * palette.length)];
          g2.fillRect(bx, y0 + sh * 0.88 - bh, bw - 2, bh);
          // Gold foil spine bands
          g2.fillStyle = 'rgba(255, 224, 130, 0.65)';
          g2.fillRect(bx + 2, y0 + sh * 0.88 - bh * 0.78, bw - 6, Math.max(2, sh * 0.03));
          g2.fillRect(bx + 2, y0 + sh * 0.88 - bh * 0.22, bw - 6, Math.max(2, sh * 0.03));
        }
        bx += bw;
      }
      // Solid oak shelf plank with top highlight
      g2.fillStyle = '#7c4c26';
      g2.fillRect(0, y0 + sh * 0.88, H, sh * 0.12);
      g2.fillStyle = 'rgba(255, 220, 165, 0.22)';
      g2.fillRect(0, y0 + sh * 0.88, H, sh * 0.03);
    }
  }

  // TR (u: 0.5..1.0, v: 0.5..1.0): Rich woven alpine hearth rug & tartan mountain blanket pattern
  {
    g2.save();
    g2.translate(H, 0);
    g2.fillStyle = '#8b2e33';
    g2.fillRect(0, 0, H, H);
    // Cream outer border & evergreen diamond band
    const pad = H * 0.06;
    g2.strokeStyle = '#f2dfc0';
    g2.lineWidth = H * 0.025;
    g2.strokeRect(pad, pad, H - pad * 2, H - pad * 2);
    g2.strokeStyle = '#2d5c45';
    g2.lineWidth = H * 0.04;
    g2.strokeRect(pad * 2.1, pad * 2.1, H - pad * 4.2, H - pad * 4.2);
    // Warm golden inner field with alpine geometric diamonds & bunny-ear motif
    g2.fillStyle = '#c45b3b';
    g2.fillRect(pad * 2.8, pad * 2.8, H - pad * 5.6, H - pad * 5.6);
    g2.fillStyle = '#f2cf7e';
    const cx = H * 0.5;
    const cy = H * 0.5;
    g2.beginPath();
    g2.moveTo(cx, cy - H * 0.22);
    g2.lineTo(cx + H * 0.24, cy);
    g2.lineTo(cx, cy + H * 0.22);
    g2.lineTo(cx - H * 0.24, cy);
    g2.closePath();
    g2.fill();
    g2.fillStyle = '#2d5c45';
    g2.beginPath();
    g2.moveTo(cx, cy - H * 0.12);
    g2.lineTo(cx + H * 0.13, cy);
    g2.lineTo(cx, cy + H * 0.12);
    g2.lineTo(cx - H * 0.13, cy);
    g2.closePath();
    g2.fill();
    // Subtle woven textile crosshatch
    g2.strokeStyle = 'rgba(255, 245, 224, 0.09)';
    g2.lineWidth = Math.max(1, S * 0.0015);
    for (let i = 0; i < H; i += Math.max(6, H / 48)) {
      g2.beginPath();
      g2.moveTo(0, i);
      g2.lineTo(H, i);
      g2.moveTo(i, 0);
      g2.lineTo(i, H);
      g2.stroke();
    }
    g2.restore();
  }

  // BL (u: 0..0.5, v: 0..0.5): 4 Wing-Door Plaques (top strip) + Carved Oak Wing Door panel (bottom)
  {
    g2.save();
    g2.translate(0, H);
    // Lower 60% (UV v: 0..0.30): Heavy arched oak door planks & forged iron straps
    g2.fillStyle = '#63381b';
    g2.fillRect(0, 0, H, H);
    for (let p = 0; p < 6; p++) {
      g2.fillStyle = p % 2 === 0 ? '#6e3f20' : '#5e3418';
      g2.fillRect((p / 6) * H, H * 0.4, H / 6 - 2, H * 0.6);
    }
    // Iron hinge bands
    g2.fillStyle = '#2d3138';
    g2.fillRect(0, H * 0.52, H, H * 0.055);
    g2.fillRect(0, H * 0.82, H, H * 0.055);
    // Upper 40% (UV v: 0.30..0.50): 2x2 carved wooden signs for Kitchen, Library, Guest Rooms, Cellar!
    const plaques: Array<{ label: string; col: number; row: number; accent: string }> = [
      { label: 'KITCHEN', col: 0, row: 0, accent: '#e08b3e' },
      { label: 'LIBRARY', col: 1, row: 0, accent: '#5a94c4' },
      { label: 'GUEST ROOMS', col: 0, row: 1, accent: '#62b36d' },
      { label: 'CELLAR', col: 1, row: 1, accent: '#b375d1' },
    ];
    const pw = H * 0.5;
    const ph = H * 0.2;
    for (const pl of plaques) {
      const px = pl.col * pw;
      const py = pl.row * ph;
      g2.fillStyle = '#4a2912';
      g2.fillRect(px, py, pw, ph);
      g2.fillStyle = '#faecd0';
      g2.fillRect(px + pw * 0.05, py + ph * 0.12, pw * 0.9, ph * 0.76);
      g2.strokeStyle = pl.accent;
      g2.lineWidth = Math.max(2, H * 0.008);
      g2.strokeRect(px + pw * 0.07, py + ph * 0.16, pw * 0.86, ph * 0.68);
      g2.fillStyle = '#3b210e';
      g2.font = `900 ${Math.floor(ph * 0.36)}px Georgia, serif`;
      g2.textAlign = 'center';
      g2.textBaseline = 'middle';
      g2.fillText(pl.label, px + pw * 0.5, py + ph * 0.52);
    }
    g2.restore();
  }

  // BR (u: 0.5..1.0, v: 0..0.5): 4 Painterly Bunny Portraits (2x2 mini-grid!)
  {
    g2.save();
    g2.translate(H, H);
    const portraits = [
      { bg: '#2e4a3d', fur: '#f4e6d2', vest: '#b83c3c', hat: '#d6a43e', title: 'Founder' },
      { bg: '#2c4166', fur: '#d9b58c', vest: '#3b7c54', hat: '#7d4c26', title: 'Explorer' },
      { bg: '#5c3448', fur: '#ffffff', vest: '#e08238', hat: '#fff7e8', title: 'Baker' },
      { bg: '#254a5c', fur: '#8f6948', vest: '#2d5894', hat: '#f2c94c', title: 'Captain' },
    ];
    const qw = H * 0.5;
    const qh = H * 0.5;
    portraits.forEach((pt, idx) => {
      const px = (idx % 2) * qw;
      const py = Math.floor(idx / 2) * qh;
      // Ornate gold border
      g2.fillStyle = '#c89838';
      g2.fillRect(px, py, qw, qh);
      g2.fillStyle = pt.bg;
      g2.fillRect(px + qw * 0.08, py + qh * 0.08, qw * 0.84, qh * 0.84);
      // Soft halo vignette behind portrait bunny
      const rg = g2.createRadialGradient(px + qw * 0.5, py + qh * 0.46, qw * 0.05, px + qw * 0.5, py + qh * 0.46, qw * 0.38);
      rg.addColorStop(0, 'rgba(255, 240, 195, 0.28)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0.25)');
      g2.fillStyle = rg;
      g2.fillRect(px + qw * 0.08, py + qh * 0.08, qw * 0.84, qh * 0.84);
      // Shoulders / alpine coat
      g2.fillStyle = pt.vest;
      g2.beginPath();
      g2.ellipse(px + qw * 0.5, py + qh * 0.88, qw * 0.3, qh * 0.22, 0, Math.PI, Math.PI * 2);
      g2.fill();
      // Upright bunny ears
      g2.fillStyle = pt.fur;
      g2.beginPath();
      g2.ellipse(px + qw * 0.39, py + qh * 0.27, qw * 0.065, qh * 0.16, -0.14, 0, Math.PI * 2);
      g2.ellipse(px + qw * 0.61, py + qh * 0.27, qw * 0.065, qh * 0.16, 0.14, 0, Math.PI * 2);
      g2.fill();
      g2.fillStyle = '#f2b8c4';
      g2.beginPath();
      g2.ellipse(px + qw * 0.39, py + qh * 0.28, qw * 0.032, qh * 0.10, -0.14, 0, Math.PI * 2);
      g2.ellipse(px + qw * 0.61, py + qh * 0.28, qw * 0.032, qh * 0.10, 0.14, 0, Math.PI * 2);
      g2.fill();
      // Plush head
      g2.fillStyle = pt.fur;
      g2.beginPath();
      g2.arc(px + qw * 0.5, py + qh * 0.52, qw * 0.18, 0, Math.PI * 2);
      g2.fill();
      // Cute eyes & nose
      g2.fillStyle = '#211815';
      g2.beginPath();
      g2.arc(px + qw * 0.43, py + qh * 0.5, qw * 0.024, 0, Math.PI * 2);
      g2.arc(px + qw * 0.57, py + qh * 0.5, qw * 0.024, 0, Math.PI * 2);
      g2.fill();
      g2.fillStyle = '#e88b9c';
      g2.beginPath();
      g2.arc(px + qw * 0.5, py + qh * 0.56, qw * 0.024, 0, Math.PI * 2);
      g2.fill();
      // Accent crown/hat band
      g2.fillStyle = pt.hat;
      g2.fillRect(px + qw * 0.36, py + qh * 0.34, qw * 0.28, qh * 0.06);
    });
    g2.restore();
  }

  // --- SHEET 3: Painterly Sunlit Alpine Mountain & Pinecrest Lake Window Vista ---
  const c3 = document.createElement('canvas');
  c3.width = S;
  c3.height = S;
  const g3 = c3.getContext('2d')!;
  {
    const sky = g3.createLinearGradient(0, 0, 0, S * 0.65);
    sky.addColorStop(0, '#469be8');
    sky.addColorStop(0.55, '#9edcff');
    sky.addColorStop(1, '#fff3d4');
    g3.fillStyle = sky;
    g3.fillRect(0, 0, S, S);

    // Warm alpine sun + soft sunbeams
    const sunGrad = g3.createRadialGradient(S * 0.74, S * 0.22, S * 0.02, S * 0.74, S * 0.22, S * 0.32);
    sunGrad.addColorStop(0, 'rgba(255, 252, 232, 0.98)');
    sunGrad.addColorStop(0.3, 'rgba(255, 236, 178, 0.55)');
    sunGrad.addColorStop(1, 'rgba(255, 236, 178, 0)');
    g3.fillStyle = sunGrad;
    g3.fillRect(0, 0, S, S);

    // Fluffy sunlit clouds
    g3.fillStyle = 'rgba(255, 253, 248, 0.85)';
    [
      [0.24, 0.18, 0.12],
      [0.52, 0.14, 0.09],
      [0.84, 0.28, 0.08],
    ].forEach(([cx, cy, cr]) => {
      g3.beginPath();
      g3.arc(S * cx, S * cy, S * cr * 0.65, 0, Math.PI * 2);
      g3.arc(S * (cx + cr * 0.55), S * (cy + cr * 0.08), S * cr * 0.52, 0, Math.PI * 2);
      g3.arc(S * (cx - cr * 0.52), S * (cy + cr * 0.1), S * cr * 0.48, 0, Math.PI * 2);
      g3.fill();
    });

    // Far snow-dusted majestic mountain range
    const drawRange = (peaks: Array<[number, number]>, bodyCol: string, snowCol: string) => {
      g3.fillStyle = bodyCol;
      g3.beginPath();
      g3.moveTo(0, S);
      peaks.forEach(([px, py]) => g3.lineTo(px * S, py * S));
      g3.lineTo(S, S);
      g3.closePath();
      g3.fill();

      // Sunlit snow ribbons on summit peaks
      g3.fillStyle = snowCol;
      for (let i = 1; i < peaks.length - 1; i++) {
        const [px, py] = peaks[i];
        if (py < peaks[i - 1][1] && py < peaks[i + 1][1]) {
          g3.beginPath();
          g3.moveTo(px * S, py * S);
          g3.lineTo((px - 0.055) * S, (py + 0.09) * S);
          g3.lineTo((px - 0.015) * S, (py + 0.07) * S);
          g3.lineTo((px + 0.025) * S, (py + 0.105) * S);
          g3.lineTo((px + 0.068) * S, (py + 0.095) * S);
          g3.closePath();
          g3.fill();
        }
      }
    };

    drawRange(
      [
        [0, 0.6],
        [0.14, 0.36],
        [0.28, 0.5],
        [0.46, 0.27],
        [0.64, 0.48],
        [0.82, 0.31],
        [1.0, 0.52],
      ],
      '#6883a6',
      '#f2f8ff',
    );
    drawRange(
      [
        [0, 0.68],
        [0.2, 0.48],
        [0.38, 0.62],
        [0.62, 0.44],
        [0.86, 0.6],
        [1.0, 0.54],
      ],
      '#4f7d64',
      '#dcecf7',
    );

    // Sparkling Pinecrest Lake band
    const lakeG = g3.createLinearGradient(0, S * 0.68, 0, S * 0.85);
    lakeG.addColorStop(0, '#4bb3e6');
    lakeG.addColorStop(1, '#2a84ba');
    g3.fillStyle = lakeG;
    g3.fillRect(0, S * 0.68, S, S * 0.17);
    // Sun sparkles on lake
    g3.fillStyle = 'rgba(255, 250, 224, 0.72)';
    for (let i = 0; i < 24; i++) {
      const sy = S * (0.7 + (i / 24) * 0.13);
      const sw = S * (0.04 + (1 - i / 24) * 0.08);
      g3.fillRect(S * 0.72 - sw * 0.5 + Math.sin(i * 2.1) * S * 0.02, sy, sw, Math.max(2, S * 0.004));
    }

    // Snowy foreground pine shore silhouette
    g3.fillStyle = '#e7f2fc';
    g3.fillRect(0, S * 0.84, S, S * 0.16);
    g3.fillStyle = '#2c5e3f';
    for (let t = 0; t < 22; t++) {
      const tx = (t / 21) * S;
      const th = S * (0.1 + (t % 3) * 0.045);
      const tw = S * 0.042;
      g3.beginPath();
      g3.moveTo(tx, S * 0.92 - th);
      g3.lineTo(tx - tw, S * 0.92);
      g3.lineTo(tx + tw, S * 0.92);
      g3.closePath();
      g3.fill();
    }

    // Crisp timber window mullions framing the view
    g3.strokeStyle = '#3f2512';
    g3.lineWidth = Math.max(6, S * 0.018);
    g3.strokeRect(0, 0, S, S);
    g3.lineWidth = Math.max(4, S * 0.011);
    for (let m = 1; m <= 2; m++) {
      g3.beginPath();
      g3.moveTo((m / 3) * S, 0);
      g3.lineTo((m / 3) * S, S);
      g3.moveTo(0, (m / 3) * S);
      g3.lineTo(S, (m / 3) * S);
      g3.stroke();
    }
  }

  // --- SHEET 4: Painted Soft Shadows, Warm Light Pools, Lantern Glass & Hearth Fire (2x2) ---
  const c4 = document.createElement('canvas');
  c4.width = S;
  c4.height = S;
  const g4 = c4.getContext('2d')!;

  // TL (u: 0..0.5, v: 0.5..1.0): Soft contact shadow decal (alpha radial)
  {
    const sg = g4.createRadialGradient(H * 0.5, H * 0.5, H * 0.06, H * 0.5, H * 0.5, H * 0.46);
    sg.addColorStop(0, 'rgba(24, 14, 8, 0.58)');
    sg.addColorStop(0.6, 'rgba(24, 14, 8, 0.24)');
    sg.addColorStop(1, 'rgba(24, 14, 8, 0)');
    g4.fillStyle = sg;
    g4.fillRect(0, 0, H, H);
  }

  // TR (u: 0.5..1.0, v: 0.5..1.0): Warm painted golden hearth/chandelier light pool
  {
    const lg = g4.createRadialGradient(H * 1.5, H * 0.5, H * 0.04, H * 1.5, H * 0.5, H * 0.47);
    lg.addColorStop(0, 'rgba(255, 224, 148, 0.62)');
    lg.addColorStop(0.45, 'rgba(255, 188, 92, 0.28)');
    lg.addColorStop(1, 'rgba(255, 165, 65, 0)');
    g4.fillStyle = lg;
    g4.fillRect(H, 0, H, H);
  }

  // BL (u: 0..0.5, v: 0..0.5): Warm glowing carrot-lantern stained glass facets
  {
    g4.save();
    g4.translate(0, H);
    const cg = g4.createLinearGradient(0, 0, 0, H);
    cg.addColorStop(0, '#ffd875');
    cg.addColorStop(0.45, '#ff9a32');
    cg.addColorStop(1, '#e8661c');
    g4.fillStyle = cg;
    g4.fillRect(0, 0, H, H);
    // Warm glowing glass rib lattice
    g4.strokeStyle = 'rgba(92, 42, 12, 0.55)';
    g4.lineWidth = Math.max(3, H * 0.012);
    for (let i = 1; i < 6; i++) {
      g4.beginPath();
      g4.moveTo((i / 6) * H, 0);
      g4.lineTo((i / 6) * H, H);
      g4.moveTo(0, (i / 6) * H);
      g4.lineTo(H, (i / 6) * H);
      g4.stroke();
    }
    g4.restore();
  }

  // BR (u: 0.5..1.0, v: 0..0.5): Glowing fireplace embers & flames
  {
    g4.save();
    g4.translate(H, H);
    const fg = g4.createRadialGradient(H * 0.5, H * 0.68, H * 0.06, H * 0.5, H * 0.55, H * 0.48);
    fg.addColorStop(0, '#fff9d6');
    fg.addColorStop(0.35, '#ffb732');
    fg.addColorStop(0.72, '#e84e14');
    fg.addColorStop(1, '#4a1408');
    g4.fillStyle = fg;
    g4.fillRect(0, 0, H, H);
    g4.restore();
  }

  return {
    architecture: finalize(c1, false),
    decor: finalize(c2, false),
    windowVista: finalize(c3, false),
    lightShadow: finalize(c4, false),
  };
}

// Atlas UV quads (note: v=0.5..1.0 is canvas TOP, v=0..0.5 is canvas BOTTOM)
const UV_TL: [number, number, number, number] = [0.008, 0.508, 0.492, 0.992];
const UV_TR: [number, number, number, number] = [0.508, 0.508, 0.992, 0.992];
const UV_BL: [number, number, number, number] = [0.008, 0.008, 0.492, 0.492];
const UV_BR: [number, number, number, number] = [0.508, 0.008, 0.992, 0.492];

// Wing-door plaque sub-quads inside Sheet 2 BL (top 40% of BL => v in [0.30, 0.50])
const UV_DOOR_WOOD: [number, number, number, number] = [0.01, 0.01, 0.49, 0.295];
const UV_PLAQUE_KITCHEN: [number, number, number, number] = [0.01, 0.405, 0.245, 0.495];
const UV_PLAQUE_LIBRARY: [number, number, number, number] = [0.255, 0.405, 0.49, 0.495];
const UV_PLAQUE_GUESTS: [number, number, number, number] = [0.01, 0.305, 0.245, 0.395];
const UV_PLAQUE_CELLAR: [number, number, number, number] = [0.255, 0.305, 0.49, 0.395];

// 4 Bunny Portrait sub-quads inside Sheet 2 BR (u: 0.5..1.0, v: 0..0.5)
const UV_PORTRAITS: Array<[number, number, number, number]> = [
  [0.508, 0.258, 0.742, 0.492],
  [0.758, 0.258, 0.992, 0.492],
  [0.508, 0.008, 0.742, 0.242],
  [0.758, 0.008, 0.992, 0.242],
];

// ============================================================================
// Interior Walkable Surfaces & Multi-Level Floor / Collision Solvers
// ============================================================================
interface FlatDeck {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

interface LinearRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  startCoord: number;
  endCoord: number;
  startY: number;
  endY: number;
}

const TOWER_CX = 22.4;
const TOWER_CZ = -14.2;
const TOWER_INNER_R = 1.25;
const TOWER_OUTER_R = 5.05;
const LEVEL1_Y = 5.4;
const LEVEL2_Y = 10.8;

const INTERIOR_DECKS: FlatDeck[] = [
  // Raised walk-in stone hearth pad
  { minX: -4.2, maxX: 4.2, minZ: -18.5, maxZ: -13.6, y: 0.14 },

  // --- LEVEL 1 BALCONIES (y = 5.4) ---
  // West main gallery walkway (leaves x in [-27.6,-24.0], z in [-6.5,+4.6] open for Hidden Stair Flight A)
  { minX: -24.1, maxX: -19.0, minZ: -19.4, maxZ: 19.4, y: LEVEL1_Y },
  { minX: -27.6, maxX: -23.9, minZ: -19.4, maxZ: -6.4, y: LEVEL1_Y },
  { minX: -27.6, maxX: -23.9, minZ: 4.5, maxZ: 19.4, y: LEVEL1_Y },
  // South Mezzanine Portrait Gallery Bridge
  { minX: -19.4, maxX: 19.4, minZ: 12.6, maxZ: 19.4, y: LEVEL1_Y },
  // East Balcony (stops cleanly at z >= -9.8 around East Tower Spiral Ramp mouth)
  { minX: 19.0, maxX: 27.6, minZ: -9.8, maxZ: 19.4, y: LEVEL1_Y },
  // Entry landing pad for SE Grand Upper Stair (Level 1 -> Level 2)
  { minX: 15.4, maxX: 19.4, minZ: -1.4, maxZ: 1.6, y: LEVEL1_Y },
  // North-West & North-East Grand Stair Landings
  { minX: -19.4, maxX: -9.2, minZ: -19.4, maxZ: -12.4, y: LEVEL1_Y },
  { minX: 9.2, maxX: 17.8, minZ: -19.4, maxZ: -12.4, y: LEVEL1_Y },
  // Short East Tower-to-NE-Gallery connector south of tower mouth
  { minX: 16.5, maxX: 25.0, minZ: -10.2, maxZ: -7.8, y: LEVEL1_Y },

  // --- LEVEL 2 SKY BALCONIES (y = 10.8) ---
  // West Upper Gallery (leaves x in [-27.6,-24.1], z in [-17.8,-7.6] open for Hidden Stair Flight B)
  { minX: -24.2, maxX: -20.0, minZ: -19.4, maxZ: 19.4, y: LEVEL2_Y },
  { minX: -27.6, maxX: -24.0, minZ: -7.8, maxZ: 19.4, y: LEVEL2_Y },
  { minX: -27.6, maxX: -24.0, minZ: -19.4, maxZ: -17.6, y: LEVEL2_Y },
  // South Sky Overlook (epic view across carrot chandelier & fireplace!)
  { minX: -20.4, maxX: 20.4, minZ: 13.4, maxZ: 19.4, y: LEVEL2_Y },
  // East Upper Gallery (stops cleanly at z >= -9.8 at East Tower top exit)
  { minX: 20.0, maxX: 27.6, minZ: -9.8, maxZ: 19.4, y: LEVEL2_Y },
  // North-West & North-East Upper Viewing Decks
  { minX: -20.4, maxX: -9.8, minZ: -19.4, maxZ: -13.4, y: LEVEL2_Y },
  { minX: 9.8, maxX: 17.6, minZ: -19.4, maxZ: -13.4, y: LEVEL2_Y },
];

const INTERIOR_RAMPS: LinearRamp[] = [
  // Route 1A: Grand NW Ceremonial Staircase (Ground 0 -> Level 1 5.4)
  {
    minX: -15.2,
    maxX: -10.6,
    minZ: -12.6,
    maxZ: -1.0,
    axis: 'z',
    startCoord: -1.0,
    endCoord: -12.6,
    startY: 0,
    endY: LEVEL1_Y,
  },
  // Route 1B: Grand NE Ceremonial Staircase (Ground 0 -> Level 1 5.4)
  {
    minX: 10.6,
    maxX: 15.2,
    minZ: -12.6,
    maxZ: -1.0,
    axis: 'z',
    startCoord: -1.0,
    endCoord: -12.6,
    startY: 0,
    endY: LEVEL1_Y,
  },
  // Route 1C: Grand SE Upper Staircase (Level 1 5.4 -> Level 2 10.8)
  {
    minX: 15.6,
    maxX: 19.2,
    minZ: 1.2,
    maxZ: 13.6,
    axis: 'z',
    startCoord: 1.2,
    endCoord: 13.6,
    startY: LEVEL1_Y,
    endY: LEVEL2_Y,
  },
  // Route 2A: Hidden Stair Behind West Bookshelf — Flight A (Ground 0 -> Level 1 5.4)
  {
    minX: -27.5,
    maxX: -24.0,
    minZ: -6.6,
    maxZ: 4.5,
    axis: 'z',
    startCoord: 4.5,
    endCoord: -6.6,
    startY: 0,
    endY: LEVEL1_Y,
  },
  // Route 2B: Hidden Stair Behind West Bookshelf — Flight B (Level 1 5.4 -> Level 2 10.8)
  {
    minX: -27.5,
    maxX: -24.1,
    minZ: -17.8,
    maxZ: -7.6,
    axis: 'z',
    startCoord: -7.6,
    endCoord: -17.8,
    startY: LEVEL1_Y,
    endY: LEVEL2_Y,
  },
];

function evaluateInteriorFloorLocal(lx: number, lz: number, actorY?: number): number {
  const maxStep = (actorY ?? 0) + 1.55;
  let bestY = 0;

  for (let i = 0; i < INTERIOR_DECKS.length; i++) {
    const d = INTERIOR_DECKS[i];
    if (lx >= d.minX && lx <= d.maxX && lz >= d.minZ && lz <= d.maxZ) {
      if (d.y <= maxStep && d.y > bestY) {
        bestY = d.y;
      }
    }
  }

  for (let i = 0; i < INTERIOR_RAMPS.length; i++) {
    const r = INTERIOR_RAMPS[i];
    if (lx >= r.minX && lx <= r.maxX && lz >= r.minZ && lz <= r.maxZ) {
      const coord = r.axis === 'z' ? lz : lx;
      const t = THREE.MathUtils.clamp((coord - r.startCoord) / (r.endCoord - r.startCoord), 0, 1);
      const ry = r.startY + (r.endY - r.startY) * t;
      if (ry <= maxStep && ry > bestY) {
        bestY = ry;
      }
    }
  }

  // Route 3: East Hare-Ear Tower Continuous 2-Turn Spiral Ramp (0 -> 5.4 -> 10.8)
  const dx = lx - TOWER_CX;
  const dz = lz - TOWER_CZ;
  const rad = Math.hypot(dx, dz);
  if (rad >= TOWER_INNER_R - 0.15 && rad <= TOWER_OUTER_R + 0.25) {
    // Angle starts at South (+Z, atan2 = +PI/2) and advances clockwise around tower
    const rawAng = Math.atan2(dz, dx) - Math.PI * 0.5;
    const normAng = ((rawAng % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const t = normAng / (Math.PI * 2); // 0..1
    const yTurn0 = t * LEVEL1_Y;
    const yTurn1 = LEVEL1_Y + t * (LEVEL2_Y - LEVEL1_Y);
    if (yTurn0 <= maxStep && yTurn0 > bestY) bestY = yTurn0;
    if (yTurn1 <= maxStep && yTurn1 > bestY) bestY = yTurn1;
  }

  return bestY;
}

function resolveCircleVsBox3D(pos: THREE.Vector3, radius: number, box: LodgeBoxCollider) {
  // Only collide horizontally if player's vertical body [y, y+1.45] overlaps box's vertical span
  if (pos.y + 1.45 <= box.minY + 0.08 || pos.y >= box.maxY - 0.08) return;
  const cx = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
  const cz = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
  const dx = pos.x - cx;
  const dz = pos.z - cz;
  const distSq = dx * dx + dz * dz;
  if (distSq >= radius * radius) return;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    const push = radius - dist;
    pos.x += (dx / dist) * push;
    pos.z += (dz / dist) * push;
  } else {
    // Center is inside AABB — eject along shortest horizontal axis
    const dLeft = Math.abs(pos.x - box.minX);
    const dRight = Math.abs(box.maxX - pos.x);
    const dTop = Math.abs(pos.z - box.minZ);
    const dBot = Math.abs(box.maxZ - pos.z);
    const m = Math.min(dLeft, dRight, dTop, dBot);
    if (m === dLeft) pos.x = box.minX - radius;
    else if (m === dRight) pos.x = box.maxX + radius;
    else if (m === dTop) pos.z = box.minZ - radius;
    else pos.z = box.maxZ + radius;
  }
}

/** Ray segment [start -> end] vs AABB slab test; returns entry t in (0, 1] or null. */
function intersectSegmentAABB(
  sx: number,
  sy: number,
  sz: number,
  ex: number,
  ey: number,
  ez: number,
  box: LodgeBoxCollider,
): number | null {
  let tMin = 0;
  let tMax = 1;
  const dx = ex - sx;
  const dy = ey - sy;
  const dz = ez - sz;

  const checkAxis = (p0: number, d: number, bMin: number, bMax: number): boolean => {
    if (Math.abs(d) < 1e-6) {
      return p0 >= bMin && p0 <= bMax;
    }
    let t1 = (bMin - p0) / d;
    let t2 = (bMax - p0) / d;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    return tMin <= tMax;
  };

  if (!checkAxis(sx, dx, box.minX, box.maxX)) return null;
  if (!checkAxis(sy, dy, box.minY, box.maxY)) return null;
  if (!checkAxis(sz, dz, box.minZ, box.maxZ)) return null;
  return tMin > 0.02 && tMin <= 1 ? tMin : null;
}

// ============================================================================
// Main Builder: createGrandHareLodge
// ============================================================================
export function createGrandHareLodge(
  materials: ProceduralMaterialSet,
  baseGroundY: number,
  isMobile: boolean,
  maxAniso: number,
  isSoftwareGl: boolean,
): GrandLodgeSystem {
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

  // --- Shared Texture Sheets (created once, <= 4 total!) ---
  let sheets: LodgeTextureSheets | null = null;
  const ensureSheets = (): LodgeTextureSheets => {
    if (sheets) return sheets;
    sheets = createLodgeTextureSheets(isMobile, maxAniso);
    trackTex(sheets.architecture);
    trackTex(sheets.decor);
    trackTex(sheets.windowVista);
    trackTex(sheets.lightShadow);
    return sheets;
  };

  // Create sheets immediately for exterior (reused by interior too => still 4 sheets total!)
  const texSheets = ensureSheets();

  // --- Shared Lodge Materials (Lambert for fast shading, shared across Exterior & Interior!) ---
  const matArchAtlas = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.architecture,
      color: 0xe8d9c4,
      emissive: 0x26170c,
      emissiveIntensity: 0.24,
    }),
  );
  const matSnow = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xf4f9ff,
      emissive: 0xdbeeff,
      emissiveIntensity: 0.12,
    }),
  );
  const matWarmGlow = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xffe49c,
      emissive: 0xffa838,
      emissiveIntensity: 0.92,
    }),
  );
  const matCarvedGold = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xe6b84c,
      emissive: 0x704b0e,
      emissiveIntensity: 0.25,
    }),
  );
  const matIron = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0x30363f,
    }),
  );
  const matAccentRed = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xa63737,
    }),
  );
  const matAccentPine = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0x2f6346,
    }),
  );
  const matInnerEarBlush = trackMat(
    new THREE.MeshLambertMaterial({
      color: 0xf5d7cc,
      emissive: 0x5c3e32,
      emissiveIntensity: 0.14,
    }),
  );
  const matDecorAtlas = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.decor,
      color: 0xffffff,
    }),
  );
  const matWindowVista = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.windowVista,
      emissive: 0xfff0d4,
      emissiveMap: texSheets.windowVista,
      emissiveIntensity: 0.72,
    }),
  );
  const matCarrotLantern = trackMat(
    new THREE.MeshLambertMaterial({
      map: texSheets.lightShadow,
      emissive: 0xffa638,
      emissiveMap: texSheets.lightShadow,
      emissiveIntensity: 1.05,
    }),
  );
  const matContactShadowDecal = trackMat(
    new THREE.MeshBasicMaterial({
      map: texSheets.lightShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  const matWarmLightPool = trackMat(
    new THREE.MeshBasicMaterial({
      map: texSheets.lightShadow,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      opacity: 0.16,
    }),
  );

  // ==========================================================================
  // PART 1: EXTERIOR (Near Detailed LOD <= 15 Draw Calls, Far LOD = 4 Draw Calls)
  // ==========================================================================
  const exteriorGroup = new THREE.Group();
  exteriorGroup.name = 'grand_hare_lodge_exterior';
  exteriorGroup.position.set(GRAND_LODGE_POS.x, baseGroundY, GRAND_LODGE_POS.z);
  exteriorGroup.rotation.y = GRAND_LODGE_ROTATION;

  const nearGroup = new THREE.Group();
  const farGroup = new THREE.Group();
  farGroup.visible = false;
  exteriorGroup.add(nearGroup, farGroup);

  // --- Build NEAR Exterior (merged by material => ~11 draw calls total!) ---
  {
    const bm = new MaterialBucketMerger();
    const stoneMat = materials.stone;
    const timberMat = materials.woodTimber;
    const wallMat = materials.cottageWall;

    // 1. Massive Cyclopean Stone Foundation Base (60m wide x 32m deep, rooted 0.7m into terrace)
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(60, 5.2, 31.6), 0, 1.9, 0, 0, 0, 0, 1, 1, 1, UV_BR));
    // Corner stone buttress piers
    for (const sx of [-29.6, -15.5, 15.5, 29.6]) {
      for (const sz of [-15.6, 15.6]) {
        bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(2.6, 5.8, 2.6), sx, 2.1, sz));
      }
    }

    // Grand Front Stone Terrace & Wide Splayed Front Steps (walkable!)
    bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(18.5, 1.85, 5.4), 0, 0.85, 17.6));
    // 6 wide ceremonial stone steps descending from z=19.8 down to z=23.6
    for (let s = 0; s < 6; s++) {
      const stepW = 14.4 + s * 0.55;
      const stepY = 1.5 - s * 0.25;
      const stepZ = 20.1 + s * 0.62;
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(stepW, 0.34, 0.72), 0, stepY, stepZ));
    }
    // Flanking stone step balustrades & glowing iron porch lanterns
    for (const side of [-1, 1]) {
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.4, 2.3, 4.4), side * 8.4, 1.15, 21.6));
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.75, 2.8, 1.75), side * 8.4, 1.4, 23.6));
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.14, 0.18, 2.1, 8), side * 8.4, 3.8, 23.6));
      bm.add(matWarmGlow, transformGeo(new THREE.OctahedronGeometry(0.56, 0), side * 8.4, 4.95, 23.6));
      bm.add(matIron, transformGeo(new THREE.ConeGeometry(0.68, 0.45, 6), side * 8.4, 5.45, 23.6));
    }

    // 2. Monumental 5-Storey Stacked-Log Main Body & Flanking Wings
    // Central Hall Core (32m wide x 29m deep, y: 4.4..16.2)
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(32.0, 12.0, 29.0), 0, 10.4, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    // West & East Flanking Wing Halls (each 15m wide x 25m deep, y: 4.4..13.2)
    for (const side of [-1, 1]) {
      bm.add(
        matArchAtlas,
        transformGeo(new THREE.BoxGeometry(15.2, 9.0, 25.0), side * 22.0, 8.9, 0, 0, 0, 0, 1, 1, 1, UV_TL),
      );
      // Warm cream stucco upper gable triangles on side wings
      bm.add(
        wallMat,
        transformGeo(makeTriPrismGeo(24.6, 10.2, 1.0), side * 29.4, 13.3, 0, 0, side * Math.PI * 0.5),
      );
      // Projecting 2nd-floor wing balconies with heavy log brackets
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(13.2, 0.55, 2.6), side * 22.0, 9.2, 13.6));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(13.2, 0.24, 0.24), side * 22.0, 10.45, 14.75));
      for (let bp = -5; bp <= 5; bp += 2.5) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.24, 1.25, 0.24), side * 22.0 + bp, 9.8, 14.75));
      }
    }

    // Colossal Vertical Corner Log Columns & Horizontal Timber Belt Beams
    for (const cx of [-29.4, -15.8, 15.8, 29.4]) {
      for (const cz of [-14.2, 14.2]) {
        const colH = Math.abs(cx) < 20 ? 12.8 : 9.6;
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.78, 0.86, colH, 10), cx, 4.4 + colH * 0.5, cz));
      }
    }
    // Exposed front & rear timber cross-beams & A-frame gable struts
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(60.6, 0.85, 0.9), 0, 9.1, 14.6));
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(33.4, 0.95, 1.0), 0, 16.0, 14.8));
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(60.6, 0.85, 0.9), 0, 9.1, -14.6));

    // Front & Rear Cathedral Stucco Gables (y: 16.0..29.6)
    for (const gz of [14.3, -14.3]) {
      bm.add(wallMat, transformGeo(makeTriPrismGeo(31.6, 13.6, 0.85), 0, 16.0, gz));
      // Heavy diagonal A-frame bargeboard beams framing the steep cathedral gable
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(22.2, 1.15, 1.4), -8.2, 22.8, gz + (gz > 0 ? 0.65 : -0.65), 0, 0, 0.72));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(22.2, 1.15, 1.4), 8.2, 22.8, gz + (gz > 0 ? 0.65 : -0.65), 0, 0, -0.72));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(19.5, 0.75, 1.1), 0, 21.8, gz + (gz > 0 ? 0.55 : -0.55)));
    }

    // 3. Steep Layered Snowy Alpine Roofs (5 Storeys High!)
    const addRoofSlope = (
      x: number,
      y: number,
      z: number,
      lenAlongSlope: number,
      depth: number,
      tiltZ: number,
      rotY = 0,
      snowThick = 0.68,
    ) => {
      // Shingle roof slab (Sheet 1 TR)
      bm.add(
        matArchAtlas,
        transformGeo(new THREE.BoxGeometry(lenAlongSlope, 0.72, depth), x, y, z, 0, rotY, tiltZ, 1, 1, 1, UV_TR),
      );
      // Thick pillowy snow blanket resting on top of the slope
      const nx = -Math.sin(tiltZ);
      const ny = Math.cos(tiltZ);
      const wx = nx * Math.cos(rotY);
      const wz = -nx * Math.sin(rotY);
      bm.add(
        matSnow,
        transformGeo(
          new THREE.BoxGeometry(lenAlongSlope + 0.5, snowThick, depth + 0.45),
          x + wx * 0.56,
          y + ny * 0.56,
          z + wz * 0.56,
          0,
          rotY,
          tiltZ,
        ),
      );
    };

    // Main Steep Cathedral Roof (pitch ~44°, soaring to y = 30.2!)
    addRoofSlope(-9.6, 22.6, 0, 24.4, 34.8, 0.71, 0, 0.85);
    addRoofSlope(9.6, 22.6, 0, 24.4, 34.8, -0.71, 0, 0.85);
    // Heavy carved ridge log beam crowning main roof
    bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.75, 0.75, 36.2, 10), 0, 30.2, 0, Math.PI * 0.5));
    bm.add(matSnow, transformGeo(new THREE.CylinderGeometry(0.82, 0.9, 35.6, 10), 0, 30.75, 0, Math.PI * 0.5));

    // Left & Right Layered Cross-Gable Wing Roofs (stepping out to x = ±32.4!)
    for (const side of [-1, 1]) {
      const wx = side * 22.4;
      addRoofSlope(wx, 18.2, 7.6, 18.2, 20.6, 0.68, Math.PI * 0.5, 0.75);
      addRoofSlope(wx, 18.2, -7.6, 18.2, 20.6, -0.68, Math.PI * 0.5, 0.75);
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.58, 0.58, 21.4, 8), wx, 23.8, 0, 0, 0, Math.PI * 0.5));
      bm.add(matSnow, transformGeo(new THREE.CylinderGeometry(0.65, 0.72, 21.0, 8), wx, 24.25, 0, 0, 0, Math.PI * 0.5));
    }

    // Grand Front Entry Portico Roof & 4 Massive Timber Porch Columns
    for (const px of [-6.8, -3.2, 3.2, 6.8]) {
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.5, 2.2, 1.5), px, 2.6, 19.3));
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.52, 0.58, 6.4, 10), px, 6.5, 19.3));
    }
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(15.6, 0.9, 1.0), 0, 9.6, 19.3));
    bm.add(wallMat, transformGeo(makeTriPrismGeo(15.2, 5.4, 0.7), 0, 9.7, 19.2));
    addRoofSlope(-4.5, 12.3, 17.6, 10.8, 6.8, 0.62, 0, 0.58);
    addRoofSlope(4.5, 12.3, 17.6, 10.8, 6.8, -0.62, 0, 0.58);

    // 4 Steep Snowy Dormer Gables breaking the main roof slopes
    for (const side of [-1, 1]) {
      for (const dz of [-7.5, 7.5]) {
        const dx = side * 11.2;
        bm.add(wallMat, transformGeo(new THREE.BoxGeometry(3.8, 3.4, 4.0), dx, 20.4, dz));
        bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(0.35, 2.2, 2.1), dx + side * 1.92, 20.5, dz));
        bm.add(matArchAtlas, transformGeo(new THREE.ConeGeometry(3.2, 3.2, 4), dx, 23.6, dz, 0, Math.PI * 0.25, 0, 1, 1, 1, UV_TR));
        bm.add(matSnow, transformGeo(new THREE.ConeGeometry(3.35, 2.2, 4), dx, 24.4, dz, 0, Math.PI * 0.25));
      }
    }

    // 4. TWO ICONIC ROUND TOWERS SHAPED LIKE UPRIGHT HARE EARS (x = ±21.2, z = -3.8, soaring to y = 39m!)
    for (const side of [-1, 1]) {
      const tx = side * 21.2;
      const tz = -3.8;
      // Round stone base & banded timber tower shaft
      bm.add(stoneMat, transformGeo(new THREE.CylinderGeometry(4.45, 4.9, 6.2, 16), tx, 3.1, tz));
      bm.add(matArchAtlas, transformGeo(new THREE.CylinderGeometry(4.15, 4.4, 15.8, 16), tx, 14.0, tz, 0, 0, 0, 1, 1, 1, UV_TL));
      // Decorative timber belt rings around tower
      for (const by of [6.4, 12.0, 17.6, 21.6]) {
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(4.55, 4.55, 0.72, 16), tx, by, tz));
      }
      // Stacked glowing lancet tower windows
      for (const wy of [9.2, 14.8, 19.6]) {
        for (const wa of [-0.55, 0, 0.55, Math.PI]) {
          const wx = tx + Math.sin(wa) * 4.18;
          const wz = tz + Math.cos(wa) * 4.18;
          bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(1.1, 2.6, 0.35), wx, wy, wz, 0, wa));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.45, 0.28, 0.45), wx, wy + 1.38, wz, 0, wa));
        }
      }
      // Sculpted Upright Hare-Ear Spire Crown (y = 21.5..38.8, slight proud outward ear cant!)
      const earCant = -side * 0.085;
      // Outer sculpted ear shell (dark cedar shingle / snow-dusted crest)
      bm.add(
        matArchAtlas,
        transformGeo(
          new THREE.SphereGeometry(4.1, 14, 12),
          tx + side * 0.45,
          28.8,
          tz,
          0,
          0,
          earCant,
          0.95,
          2.35,
          0.62,
          UV_TR,
        ),
      );
      // Thick smooth snow cap hugging the crown of each hare ear cleanly
      bm.add(
        matSnow,
        transformGeo(
          new THREE.SphereGeometry(4.3, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.44),
          tx + side * 0.48,
          29.05,
          tz - 0.04,
          0,
          0,
          earCant,
          0.98,
          2.38,
          0.66,
        ),
      );
      // Warm sunlit cream-blush inner hare-ear alcove on front face (unmistakable bunny-ear read!)
      bm.add(
        matInnerEarBlush,
        transformGeo(
          new THREE.SphereGeometry(2.55, 12, 10),
          tx + side * 0.38,
          28.2,
          tz + 1.48,
          0,
          0,
          earCant,
          0.74,
          2.18,
          0.36,
        ),
      );
      // Glowing vertical ear-lantern strip inside each ear tower
      bm.add(
        matWarmGlow,
        transformGeo(
          new THREE.BoxGeometry(0.95, 7.6, 0.45),
          tx + side * 0.38,
          27.6,
          tz + 2.38,
          0,
          0,
          earCant,
        ),
      );
      // Golden finial tip at the very top of each hare ear!
      bm.add(
        matCarvedGold,
        transformGeo(new THREE.SphereGeometry(0.55, 10, 8), tx + side * 1.25, 38.6, tz),
      );
    }

    // 5. Twin Towering Stone Hearth Chimneys on North Rear Roof (y: 16..34m)
    for (const cx of [-6.4, 6.4]) {
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(3.8, 19.5, 3.8), cx, 23.5, -12.6, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(4.5, 1.0, 4.5), cx, 33.4, -12.6));
      bm.add(matSnow, transformGeo(new THREE.BoxGeometry(4.3, 0.55, 4.3), cx, 34.05, -12.6));
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(3.2, 0.6, 3.2), cx, 34.4, -12.6));
    }

    // 6. Tall Glowing Cathedral Windows, Grand Double Doors & Carved Golden Hare Crest!
    // Front monumental double doors (at z = 14.8, y = 1.7..7.4)
    bm.add(matIron, transformGeo(new THREE.BoxGeometry(5.6, 5.8, 0.45), 0, 4.6, 14.7));
    bm.add(timberMat, transformGeo(new THREE.BoxGeometry(4.9, 5.3, 0.55), 0, 4.45, 14.82));
    bm.add(matCarvedGold, transformGeo(new THREE.BoxGeometry(0.18, 5.1, 0.62), 0, 4.45, 14.88));
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.26, 8, 6), -0.55, 4.1, 15.18));
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.26, 8, 6), 0.55, 4.1, 15.18));

    // Soaring 3-Storey Front & Rear Cathedral Glass Wall (glowing warm hearthlight!)
    for (const gz of [14.78, -14.78]) {
      const sign = gz > 0 ? 1 : -1;
      bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(12.2, 10.6, 0.32), 0, 16.4, gz));
      bm.add(matWarmGlow, transformGeo(makeTriPrismGeo(12.2, 5.4, 0.32), 0, 21.7, gz));
      // Crisp forged-iron & timber mullions across cathedral window
      for (const mx of [-6.1, -3.05, 0, 3.05, 6.1]) {
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(0.28, 15.6, 0.48), mx, 18.4, gz + sign * 0.08));
      }
      for (const my of [11.2, 14.8, 18.4, 21.7]) {
        bm.add(matIron, transformGeo(new THREE.BoxGeometry(12.6, 0.28, 0.48), 0, my, gz + sign * 0.08));
      }
    }

    // Tall Arched Glowing Wing Windows (front & back wings, 2 storeys!)
    for (const side of [-1, 1]) {
      for (const wz of [12.65, -12.65]) {
        for (const ox of [-3.6, 0, 3.6]) {
          const wx = side * 22.0 + ox;
          bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(2.1, 6.2, 0.35), wx, 8.6, wz));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(2.45, 0.32, 0.48), wx, 11.8, wz));
          bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(0.45, 6.2, 0.32), wx - 1.25, 8.6, wz));
          bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(0.45, 6.2, 0.32), wx + 1.25, 8.6, wz));
        }
      }
    }

    // Carved Golden Hare Medallion & Twin Ears Crest crowning the Grand Portico Gable!
    bm.add(matAccentPine, transformGeo(new THREE.CylinderGeometry(2.35, 2.35, 0.38, 18), 0, 12.1, 19.72, Math.PI * 0.5));
    bm.add(matCarvedGold, transformGeo(new THREE.TorusGeometry(2.32, 0.24, 8, 20), 0, 12.1, 19.9));
    // Sculpted Hare Head + Upright Ears + Crossed Carrots in relief
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.95, 10, 8), 0, 11.75, 20.02, 0, 0, 0, 1.0, 0.92, 0.45));
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.42, 8, 6), -0.48, 13.05, 20.02, 0, 0, 0.16, 0.85, 2.1, 0.4));
    bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.42, 8, 6), 0.48, 13.05, 20.02, 0, 0, -0.16, 0.85, 2.1, 0.4));
    bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(3.2, 0.34, 0.24), 0, 10.35, 19.95));

    // Painted soft ground contact shadow apron underneath the lodge
    bm.add(
      matContactShadowDecal,
      transformGeo(new THREE.PlaneGeometry(72, 46), 0, 0.06, 2.0, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL),
    );

    bm.flush(nearGroup, trackGeo, { castShadow: false, receiveShadow: true });
  }

  // --- Build FAR Exterior LOD (Exact Same Iconic Silhouette, ONLY 4 Draw Calls!) ---
  {
    const bm = new MaterialBucketMerger();

    // 1. Stone + Log Body Silhouette (1 draw call: matArchAtlas)
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(60, 4.6, 31.6), 0, 2.2, 0, 0, 0, 0, 1, 1, 1, UV_BR));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(32, 12.0, 29.0), 0, 10.4, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(15.2, 9.0, 25.0), -22, 8.9, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(15.2, 9.0, 25.0), 22, 8.9, 0, 0, 0, 0, 1, 1, 1, UV_TL));
    for (const side of [-1, 1]) {
      bm.add(matArchAtlas, transformGeo(new THREE.CylinderGeometry(4.2, 4.7, 21.6, 10), side * 21.2, 10.8, -3.8, 0, 0, 0, 1, 1, 1, UV_TL));
      bm.add(matArchAtlas, transformGeo(new THREE.SphereGeometry(4.1, 10, 8), side * 21.65, 28.8, -3.8, 0, 0, -side * 0.085, 0.95, 2.35, 0.62, UV_TR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(3.8, 19.0, 3.8), side * 6.4, 23.5, -12.6, 0, 0, 0, 1, 1, 1, UV_BR));
    }

    // 2. Layered Steep Snowy Roofs & Hare-Ear Snow Caps (1 draw call: matSnow)
    bm.add(matSnow, transformGeo(new THREE.BoxGeometry(24.6, 1.4, 35.0), -9.6, 22.9, 0, 0, 0, 0.71));
    bm.add(matSnow, transformGeo(new THREE.BoxGeometry(24.6, 1.4, 35.0), 9.6, 22.9, 0, 0, 0, -0.71));
    for (const side of [-1, 1]) {
      bm.add(matSnow, transformGeo(new THREE.BoxGeometry(18.4, 1.2, 20.8), side * 22.4, 18.5, 7.6, 0, Math.PI * 0.5, 0.68));
      bm.add(matSnow, transformGeo(new THREE.BoxGeometry(18.4, 1.2, 20.8), side * 22.4, 18.5, -7.6, 0, Math.PI * 0.5, -0.68));
      bm.add(matSnow, transformGeo(new THREE.SphereGeometry(4.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.44), side * 21.68, 29.05, -3.84, 0, 0, -side * 0.085, 0.98, 2.38, 0.66));
    }
    bm.add(matSnow, transformGeo(new THREE.BoxGeometry(11.0, 1.0, 6.8), -4.5, 12.6, 17.6, 0, 0, 0.62));
    bm.add(matSnow, transformGeo(new THREE.BoxGeometry(11.0, 1.0, 6.8), 4.5, 12.6, 17.6, 0, 0, -0.62));

    // 3. Stucco Gable Triangles & Inner Hare Ears (1 draw call: materials.cottageWall)
    bm.add(materials.cottageWall, transformGeo(makeTriPrismGeo(31.6, 13.6, 0.8), 0, 16.0, 14.3));
    bm.add(materials.cottageWall, transformGeo(makeTriPrismGeo(31.6, 13.6, 0.8), 0, 16.0, -14.3));
    bm.add(materials.cottageWall, transformGeo(makeTriPrismGeo(15.2, 5.4, 0.7), 0, 9.7, 19.2));
    for (const side of [-1, 1]) {
      bm.add(materials.cottageWall, transformGeo(new THREE.SphereGeometry(2.5, 8, 6), side * 21.58, 28.2, -2.3, 0, 0, -side * 0.085, 0.74, 2.18, 0.36));
    }

    // 4. Warm Glowing Cathedral Windows & Ear Beacons (1 draw call: matWarmGlow)
    bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(12.2, 11.2, 0.4), 0, 16.8, 14.8));
    bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(12.2, 11.2, 0.4), 0, 16.8, -14.8));
    for (const side of [-1, 1]) {
      bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(9.6, 6.0, 0.4), side * 22.0, 8.6, 12.7));
      bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(1.1, 7.6, 0.45), side * 21.58, 27.6, -1.4, 0, 0, -side * 0.085));
    }

    bm.flush(farGroup, trackGeo, { castShadow: false, receiveShadow: false });
  }

  // Exterior box colliders in LOCAL lodge coordinates (leaving wide front steps & porch completely open!)
  const exteriorLocalBoxes: LodgeBoxCollider[] = [
    // Main lodge core (stops at z = +15.0 so front porch z=15..20 is completely walkable!)
    { minX: -30.2, maxX: 30.2, minY: -2, maxY: 36, minZ: -16.2, maxZ: 15.0 },
    // Front step side balustrades (open center staircase x in [-7.6, +7.6])
    { minX: -9.4, maxX: -7.5, minY: -1, maxY: 6, minZ: 15.0, maxZ: 24.6 },
    { minX: 7.5, maxX: 9.4, minY: -1, maxY: 6, minZ: 15.0, maxZ: 24.6 },
    // Front porch outer corner columns
    { minX: -7.6, maxX: -6.0, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
    { minX: 6.0, maxX: 7.6, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
    { minX: -4.0, maxX: -2.5, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
    { minX: 2.5, maxX: 4.0, minY: 0, maxY: 10, minZ: 18.5, maxZ: 20.1 },
  ];

  const getExteriorWalkableHeight = (worldX: number, worldZ: number, actorY?: number): number | null => {
    const dx = worldX - GRAND_LODGE_POS.x;
    const dz = worldZ - GRAND_LODGE_POS.z;
    if (dx * dx + dz * dz > 1600) return null;
    const lx = dx * COS_R - dz * SIN_R;
    const lz = dx * SIN_R + dz * COS_R;
    // Wide front terrace (z: 14.8..20.0) & splayed front steps (z: 20.0..24.2)
    if (Math.abs(lx) <= 8.6 && lz >= 14.8 && lz <= 24.2) {
      let stepH = 1.72;
      if (lz > 19.8) {
        const t = THREE.MathUtils.clamp((24.0 - lz) / 4.2, 0, 1);
        stepH = t * 1.72;
      }
      const targetY = baseGroundY + stepH;
      if (actorY === undefined || targetY <= actorY + 1.55) {
        return targetY;
      }
    }
    return null;
  };

  const resolveExteriorCollisions = (pos: THREE.Vector3, radius: number) => {
    const dx = pos.x - GRAND_LODGE_POS.x;
    const dz = pos.z - GRAND_LODGE_POS.z;
    if (dx * dx + dz * dz > 1800) return;
    // Transform into local lodge space, resolve boxes, transform back
    const localPos = new THREE.Vector3(
      dx * COS_R - dz * SIN_R,
      pos.y - baseGroundY,
      dx * SIN_R + dz * COS_R,
    );
    for (let i = 0; i < exteriorLocalBoxes.length; i++) {
      resolveCircleVsBox3D(localPos, radius, exteriorLocalBoxes[i]);
    }
    pos.x = GRAND_LODGE_POS.x + localPos.x * COS_R + localPos.z * SIN_R;
    pos.z = GRAND_LODGE_POS.z - localPos.x * SIN_R + localPos.z * COS_R;
  };

  // ==========================================================================
  // PART 2: LAZY INCREMENTAL INTERIOR BUILD (56 x 40 x 22 Grand Hall!)
  // ==========================================================================
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'grand_hare_lodge_interior';
  interiorGroup.position.set(GRAND_LODGE_INTERIOR_CENTER.x, 0, GRAND_LODGE_INTERIOR_CENTER.z);
  interiorGroup.visible = false;

  const interiorBoxes: LodgeBoxCollider[] = [];
  const animatedFlames: THREE.Mesh[] = [];
  let chandelierPivot: THREE.Group | null = null;

  const addInteriorBox = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    blocksCamera = true,
    cameraOnly = false,
  ) => {
    interiorBoxes.push({
      minX: GRAND_LODGE_INTERIOR_CENTER.x + minX,
      maxX: GRAND_LODGE_INTERIOR_CENTER.x + maxX,
      minY,
      maxY,
      minZ: GRAND_LODGE_INTERIOR_CENTER.z + minZ,
      maxZ: GRAND_LODGE_INTERIOR_CENTER.z + maxZ,
      blocksCamera,
      cameraOnly,
    });
  };

  // Register ALL interior 3D box colliders immediately (lightweight pure-JS data, zero GPU work)
  // so save-loads inside the lodge have instant collision before the first rendered frame!
  const registerInteriorColliders = () => {
    if (interiorBoxes.length > 0) return;

    // 1. Great Walk-In Stone Fireplace Side Piers & Back Wall (open walk-in arch x in [-3.4, +3.4], y < 4.8!)
    addInteriorBox(-8.6, -3.5, 0, 22, -19.8, -13.6, true); // West chimney pier
    addInteriorBox(3.5, 8.6, 0, 22, -19.8, -13.6, true); // East chimney pier
    addInteriorBox(-3.6, 3.6, 0, 22, -19.8, -18.3, true); // Back hearth stone wall
    addInteriorBox(-8.6, 8.6, 5.0, 22, -19.8, -13.6, true); // Upper chimney breast above arch

    // 2. Horizontal Balcony Floor Slabs (camera-only collision so camera stays cleanly below/above balconies!)
    for (const d of INTERIOR_DECKS) {
      if (d.y >= LEVEL1_Y - 0.1) {
        addInteriorBox(d.minX, d.maxX, d.y - 0.55, d.y + 0.05, d.minZ, d.maxZ, true, true);
      }
    }

    // 3. Level 1 & Level 2 Balcony Railings (player keeps safely on galleries, open at stair/ramp mouths!)
    const railH = 1.25;
    // Level 1 West railing (z: -12.4..12.6)
    addInteriorBox(-19.4, -18.9, LEVEL1_Y, LEVEL1_Y + railH, -12.4, 12.6, false);
    // Level 1 South bridge inner railing
    addInteriorBox(-19.2, 15.6, LEVEL1_Y, LEVEL1_Y + railH, 12.4, 12.9, false);
    // Level 1 East railing (leaves z in [-1.4,+1.6] open for SE Upper Stair & z in [-10.2,-7.6] open for East Tower!)
    addInteriorBox(18.9, 19.4, LEVEL1_Y, LEVEL1_Y + railH, 1.8, 12.6, false);
    addInteriorBox(18.9, 19.4, LEVEL1_Y, LEVEL1_Y + railH, -7.8, -1.5, false);
    // Level 1 North galleries inner railings (leaving grand stair mouths x in [-15.2,-10.6] & [+10.6,+15.2] open!)
    addInteriorBox(-19.2, -15.3, LEVEL1_Y, LEVEL1_Y + railH, -12.8, -12.3, false);
    addInteriorBox(-10.5, -8.8, LEVEL1_Y, LEVEL1_Y + railH, -12.8, -12.3, false);
    addInteriorBox(8.8, 10.5, LEVEL1_Y, LEVEL1_Y + railH, -12.8, -12.3, false);
    addInteriorBox(15.3, 17.6, LEVEL1_Y, LEVEL1_Y + railH, -12.8, -12.3, false);

    // Level 2 railings
    addInteriorBox(-20.4, -19.9, LEVEL2_Y, LEVEL2_Y + railH, -13.4, 13.4, false);
    addInteriorBox(-20.2, 15.5, LEVEL2_Y, LEVEL2_Y + railH, 13.2, 13.7, false);
    addInteriorBox(19.9, 20.4, LEVEL2_Y, LEVEL2_Y + railH, -9.6, 13.4, false);
    addInteriorBox(-20.2, -9.8, LEVEL2_Y, LEVEL2_Y + railH, -13.7, -13.2, false);
    addInteriorBox(9.8, 17.6, LEVEL2_Y, LEVEL2_Y + railH, -13.7, -13.2, false);

    // 4. Two-Storey West Bookshelf Wall (leaves secret entry gap at z > +4.5 and north pass at z < -6.6!)
    addInteriorBox(-24.0, -22.8, 0, 10.4, -6.5, 4.3, true);
    // Second library bookshelf along SW wall
    addInteriorBox(-27.6, -25.6, 0, 10.4, 7.5, 16.5, true);

    // 5. East Hare-Ear Tower Central Carved Column
    addInteriorBox(TOWER_CX - 1.25, TOWER_CX + 1.25, 0, 18.0, TOWER_CZ - 1.25, TOWER_CZ + 1.25, true);

    // 6. Long Furniture & Vignettes (Box-shaped colliders with wide clear walking aisles!)
    // Deep Hearthside Sofas (3 sofas framing the central hearth rug at x=0, z=-5.5)
    addInteriorBox(-7.8, -5.8, 0, 1.6, -8.2, -2.4, false); // West sofa
    addInteriorBox(5.8, 7.8, 0, 1.6, -8.2, -2.4, false); // East sofa
    addInteriorBox(-4.2, 4.2, 0, 1.6, -0.6, 1.2, false); // South facing-hearth sofa
    // Low coffee table in lounge center
    addInteriorBox(-2.2, 2.2, 0, 0.9, -6.4, -4.4, false);
    // Long Feast Dining Table (East Hall, x=+11.0, z=+5.0)
    addInteriorBox(9.2, 12.8, 0, 1.4, -0.4, 10.4, false);
    // Lodge Reception & Trail-Map Counter (SW Entry, x=-12.0, z=+12.5)
    addInteriorBox(-15.5, -8.5, 0, 1.45, 11.4, 13.4, false);
    // Firewood & Kindling Stack beside Hearth (NW Hearth shoulder)
    addInteriorBox(-10.2, -8.2, 0, 1.8, -16.8, -13.4, false);
    // Secret Library Reading Armchair & Side Table (West Alcove)
    addInteriorBox(-19.5, -16.5, 0, 1.5, 1.4, 4.2, false);
    // Upper Mezzanine Portrait Gallery Velvet Bench (Level 1 South)
    addInteriorBox(-2.8, 2.8, LEVEL1_Y, LEVEL1_Y + 1.1, 15.2, 16.6, false);
    // Level 2 Sky-Balcony Spyglass & Trunk Cluster (Left & Right flanks, keeping center view open!)
    addInteriorBox(-7.5, -5.0, LEVEL2_Y, LEVEL2_Y + 1.6, 15.2, 17.5, false);
    addInteriorBox(5.0, 7.5, LEVEL2_Y, LEVEL2_Y + 1.6, 15.2, 17.5, false);
  };
  registerInteriorColliders();

  // --- Incremental Build State Machine (6 small non-blocking steps!) ---
  let buildStep = 0;
  let interiorReady = false;

  const runInteriorBuildStep = (
    step: number,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => {
    const stoneMat = materials.stone;
    const timberMat = materials.woodTimber;
    const wallMat = materials.cottageWall;

    if (step === 0) {
      // STEP 0: Great Hall Floor, 56x40x22 Walls, Exposed Cathedral Roof Trusses & 2 Balcony Levels
      const bm = new MaterialBucketMerger();

      // Honey-oak timber floor (56 x 40)
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(56.8, 0.5, 40.8), 0, -0.25, 0, 0, 0, 0, 1, 1, 1, UV_BL));

      // Lower stone wainscot (0..3.6m) & warm stacked-log walls (3.6..15.5m) around 56x40 perimeter
      // North wall (z = -20.0)
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(56.6, 4.0, 0.8), 0, 2.0, -20.0, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(56.6, 11.8, 0.8), 0, 9.9, -20.0, 0, 0, 0, 1, 1, 1, UV_TL));
      bm.add(wallMat, transformGeo(makeTriPrismGeo(56.6, 7.2, 0.8), 0, 15.6, -20.0));
      // South wall (z = +20.0)
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(56.6, 4.0, 0.8), 0, 2.0, 20.0, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(56.6, 11.8, 0.8), 0, 9.9, 20.0, 0, 0, 0, 1, 1, 1, UV_TL));
      bm.add(wallMat, transformGeo(makeTriPrismGeo(56.6, 7.2, 0.8), 0, 15.6, 20.0));
      // West & East walls (x = ±28.0)
      for (const sx of [-28.0, 28.0]) {
        bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(0.8, 4.0, 40.6), sx, 2.0, 0, 0, 0, 0, 1, 1, 1, UV_BR));
        bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(0.8, 12.2, 40.6), sx, 10.0, 0, 0, 0, 0, 1, 1, 1, UV_TL));
      }

      // Soaring Cathedral Timber Roof Ceiling (peaking at y = 22.4!)
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(30.4, 0.7, 41.2), -14.2, 18.8, 0, 0, 0, 0.24, 1, 1, 1, UV_TL));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(30.4, 0.7, 41.2), 14.2, 18.8, 0, 0, 0, -0.24, 1, 1, 1, UV_TL));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.1, 1.3, 40.6), 0, 22.0, 0));

      // Heavy Exposed Alpine Hammer-Beam Trusses spanning the Great Hall
      for (const tz of [-14, -7, 0, 7, 14]) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(55.4, 0.72, 0.68), 0, 15.6, tz));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.68, 6.4, 0.68), 0, 18.8, tz));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(12.2, 0.52, 0.52), -9.2, 17.6, tz, 0, 0, 0.42));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(12.2, 0.52, 0.52), 9.2, 17.6, tz, 0, 0, -0.42));
      }

      // Walkable Level 1 & Level 2 Timber Balcony Slabs + Warm Honey-Cedar Undersides + Slim Fascia Trim
      for (const d of INTERIOR_DECKS) {
        if (d.y < 1.0) continue;
        const w = d.maxX - d.minX;
        const dep = d.maxZ - d.minZ;
        const cx = (d.minX + d.maxX) * 0.5;
        const cz = (d.minZ + d.maxZ) * 0.5;
        bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(w, 0.54, dep), cx, d.y - 0.27, cz, 0, 0, 0, 1, 1, 1, UV_BL));
        // Slim decorative timber fascia rails along exposed edges only (keeps underside warm honey-cedar!)
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(w + 0.16, 0.32, 0.28), cx, d.y - 0.18, d.minZ));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(w + 0.16, 0.32, 0.28), cx, d.y - 0.18, d.maxZ));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.28, 0.32, dep + 0.16), d.minX, d.y - 0.18, cz));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.28, 0.32, dep + 0.16), d.maxX, d.y - 0.18, cz));
      }

      // Supporting Balcony Log Columns (ground -> Level 2)
      const cols: Array<[number, number]> = [
        [-19.2, -12.6], [-19.2, -4.0], [-19.2, 4.5], [-19.2, 12.8],
        [-9.4, 12.8], [9.4, 12.8],
        [19.2, 12.8], [19.2, 4.5], [19.2, -4.0],
      ];
      for (const [cx, cz] of cols) {
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.42, 0.48, 15.6, 10), cx, 7.8, cz));
        bm.add(stoneMat, transformGeo(new THREE.BoxGeometry(1.15, 0.9, 1.15), cx, 0.45, cz));
      }

      // Balcony Top Railings & Horizontal Lower Rails
      const addRailSpan = (x0: number, z0: number, x1: number, z1: number, baseY: number) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const mx = (x0 + x1) * 0.5;
        const mz = (z0 + z1) * 0.5;
        const ry = Math.atan2(x1 - x0, z1 - z0);
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.24, 0.18, len), mx, baseY + 1.08, mz, 0, ry));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.16, 0.12, len), mx, baseY + 0.22, mz, 0, ry));
      };
      // Level 1 rails
      addRailSpan(-19.1, -12.4, -19.1, 12.6, LEVEL1_Y);
      addRailSpan(-19.1, 12.6, 15.6, 12.6, LEVEL1_Y);
      addRailSpan(19.1, 1.8, 19.1, 12.6, LEVEL1_Y);
      addRailSpan(19.1, -7.8, 19.1, -1.5, LEVEL1_Y);
      addRailSpan(-19.1, -12.6, -15.3, -12.6, LEVEL1_Y);
      addRailSpan(-10.5, -12.6, -8.8, -12.6, LEVEL1_Y);
      addRailSpan(8.8, -12.6, 10.5, -12.6, LEVEL1_Y);
      addRailSpan(15.3, -12.6, 17.6, -12.6, LEVEL1_Y);
      // Level 2 rails
      addRailSpan(-20.1, -13.4, -20.1, 13.4, LEVEL2_Y);
      addRailSpan(-20.1, 13.4, 15.5, 13.4, LEVEL2_Y);
      addRailSpan(20.1, -9.6, 20.1, 13.4, LEVEL2_Y);
      addRailSpan(-20.1, -13.5, -9.8, -13.5, LEVEL2_Y);
      addRailSpan(9.8, -13.5, 17.6, -13.5, LEVEL2_Y);

      bm.flush(interiorGroup, trackGeo);
    } else if (step === 1) {
      // STEP 1: Walk-In Stone Fireplace, 3 Stair/Ramp Routes, Exit Door & 4 Closed Future Wing Doors
      const bm = new MaterialBucketMerger();

      // --- Walk-In Colossal Stone Fireplace (North Center, soaring 22m!) ---
      // Raised hearth stone pad
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(9.6, 0.28, 5.4), 0, 0.14, -16.1, 0, 0, 0, 1, 1, 1, UV_BR));
      // Massive West & East stone piers flanking the 6.8m-wide walk-in hearth opening
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(5.1, 6.2, 6.2), -6.05, 3.1, -16.7, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(5.1, 6.2, 6.2), 6.05, 3.1, -16.7, 0, 0, 0, 1, 1, 1, UV_BR));
      // Back soot-warmed hearth stone wall
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(7.2, 6.2, 1.4), 0, 3.1, -19.1, 0, 0, 0, 1, 1, 1, UV_BR));
      // Stone lintel & towering tapering chimney breast (y: 4.9..22.2)
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(17.2, 1.5, 6.3), 0, 5.65, -16.7, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(13.8, 7.6, 5.4), 0, 10.1, -17.0, 0, 0, 0, 1, 1, 1, UV_BR));
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(10.2, 8.6, 4.6), 0, 18.1, -17.4, 0, 0, 0, 1, 1, 1, UV_BR));
      // Massive Carved Timber Mantel Beam & Golden Hare Trophy Crest above Fireplace!
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(17.8, 0.75, 1.4), 0, 6.45, -13.3));
      bm.add(matAccentPine, transformGeo(new THREE.CylinderGeometry(2.3, 2.3, 0.34, 18), 0, 9.8, -14.2, Math.PI * 0.5));
      bm.add(matCarvedGold, transformGeo(new THREE.TorusGeometry(2.28, 0.22, 8, 20), 0, 9.8, -14.02));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.95, 10, 8), 0, 9.45, -13.92, 0, 0, 0, 1, 0.9, 0.45));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.4, 8, 6), -0.48, 10.75, -13.92, 0, 0, 0.16, 0.85, 2.1, 0.4));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.4, 8, 6), 0.48, 10.75, -13.92, 0, 0, -0.16, 0.85, 2.1, 0.4));
      // Glowing hearth logs & ember bed inside walk-in fireplace (back center, plenty of walk-in room around it!)
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(3.2, 0.25, 1.4), 0, 0.34, -17.3));
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.28, 0.32, 2.8, 8), 0, 0.65, -17.3, 0, 0.18, Math.PI * 0.5));
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.24, 0.28, 2.4, 8), 0, 0.92, -17.35, 0, -0.24, Math.PI * 0.5));
      bm.add(matCarrotLantern, transformGeo(new THREE.SphereGeometry(1.15, 10, 8), 0, 0.72, -17.3, 0, 0, 0, 1.4, 0.55, 0.9, UV_BR));

      // Animated stylized flames inside fireplace (3 small meshes = 1 shared material!)
      for (let f = 0; f < 3; f++) {
        const fGeo = trackGeo(remapUvQuad(prepGeoForMerge(new THREE.ConeGeometry(0.55 - f * 0.1, 1.8 + f * 0.25, 7)), ...UV_BR));
        const fm = new THREE.Mesh(fGeo, matCarrotLantern);
        fm.position.set((f - 1) * 0.62, 1.55, -17.3 + (f === 1 ? 0.12 : -0.06));
        interiorGroup.add(fm);
        animatedFlames.push(fm);
      }

      // --- ROUTE 1: Grand Staircases (NW, NE Ground->L1, and SE Upper L1->L2) ---
      const buildStairVisual = (r: LinearRamp, carpet: boolean) => {
        const w = r.maxX - r.minX;
        const cx = (r.minX + r.maxX) * 0.5;
        const steps = 14;
        const dz = (r.endCoord - r.startCoord) / steps;
        const dy = (r.endY - r.startY) / steps;
        for (let s = 0; s < steps; s++) {
          const sy = r.startY + (s + 0.5) * dy;
          const sz = r.startCoord + (s + 0.5) * dz;
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(w, dy + 0.16, Math.abs(dz) + 0.12), cx, sy, sz));
          if (carpet) {
            bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(w * 0.62, 0.06, Math.abs(dz) + 0.08), cx, sy + dy * 0.5 + 0.05, sz));
          }
        }
        // Sloped stringer beams & handrails on both sides
        const spanZ = r.endCoord - r.startCoord;
        const spanY = r.endY - r.startY;
        const hyp = Math.hypot(spanZ, spanY);
        const pitch = Math.atan2(spanY, Math.abs(spanZ)) * (spanZ < 0 ? 1 : -1);
        const midZ = (r.startCoord + r.endCoord) * 0.5;
        const midY = (r.startY + r.endY) * 0.5;
        for (const side of [-1, 1]) {
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.28, 0.42, hyp), cx + side * (w * 0.48), midY, midZ, pitch));
          bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.2, 0.18, hyp), cx + side * (w * 0.48), midY + 1.05, midZ, pitch));
        }
      };
      buildStairVisual(INTERIOR_RAMPS[0], true); // NW Grand Stair
      buildStairVisual(INTERIOR_RAMPS[1], true); // NE Grand Stair
      buildStairVisual(INTERIOR_RAMPS[2], true); // SE Upper Grand Stair

      // --- ROUTE 2: Hidden Stair Behind West Bookshelf (Flights A & B) ---
      buildStairVisual(INTERIOR_RAMPS[3], false);
      buildStairVisual(INTERIOR_RAMPS[4], false);

      // --- ROUTE 3: East Hare-Ear Tower Cylindrical Shell + Continuous 2-Turn Spiral Ramp ---
      // Central carved oak tower mast & decorative tower rib arches
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(1.15, 1.25, 17.5, 12), TOWER_CX, 8.75, TOWER_CZ));
      bm.add(stoneMat, transformGeo(new THREE.CylinderGeometry(1.45, 1.55, 1.4, 12), TOWER_CX, 0.7, TOWER_CZ));
      // 36 smooth ramp planks spiraling cleanly from Ground (0) -> Level 1 (5.4) -> Level 2 (10.8)
      const totalSegs = 40;
      for (let i = 0; i < totalSegs; i++) {
        const u0 = i / totalSegs; // 0..1 across 2 full turns
        const turnAngle = Math.PI * 0.5 + u0 * Math.PI * 4;
        const ySeg = u0 * LEVEL2_Y;
        const rMid = (TOWER_INNER_R + TOWER_OUTER_R) * 0.5;
        const px = TOWER_CX + Math.cos(turnAngle) * rMid;
        const pz = TOWER_CZ + Math.sin(turnAngle) * rMid;
        bm.add(
          matArchAtlas,
          transformGeo(
            new THREE.BoxGeometry(TOWER_OUTER_R - TOWER_INNER_R + 0.15, 0.34, 1.42),
            px,
            ySeg - 0.14,
            pz,
            0,
            -turnAngle,
            0,
            1,
            1,
            1,
            UV_BL,
          ),
        );
        // Glowing brass lantern post every 5 segments so the tower ramp is cozy & brightly lit!
        if (i % 5 === 2) {
          const lx = TOWER_CX + Math.cos(turnAngle) * (TOWER_OUTER_R - 0.35);
          const lz = TOWER_CZ + Math.sin(turnAngle) * (TOWER_OUTER_R - 0.35);
          bm.add(matWarmGlow, transformGeo(new THREE.SphereGeometry(0.28, 7, 6), lx, ySeg + 1.5, lz));
        }
      }

      // --- Interior South Exit Door & Warm Glowing Welcome Mat ---
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(5.6, 5.4, 0.55), 0, 2.7, 19.45));
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(4.6, 4.9, 0.4), 0, 2.5, 19.35, 0, 0, 0, 1, 1, 1, UV_DOOR_WOOD));
      bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(4.2, 0.08, 1.9), 0, 0.04, 18.2));

      // --- 4 CLOSED DOORS FOR FUTURE WINGS (Kitchen, Library, Guest Rooms, Cellar) ---
      const addWingDoor = (
        x: number,
        y: number,
        z: number,
        rotY: number,
        plaqueUv: [number, number, number, number],
      ) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const push = (lx: number, ly: number, lz: number): [number, number, number] => [
          x + lx * cos + lz * sin,
          y + ly,
          z - lx * sin + lz * cos,
        ];
        // Heavy timber casing + arched iron-strapped closed oak door + brass handles + carved plaque + sconce
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(3.4, 4.3, 0.55), ...push(0, 2.15, 0), 0, rotY));
        bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(2.7, 3.85, 0.42), ...push(0, 1.95, 0.12), 0, rotY, 0, 1, 1, 1, UV_DOOR_WOOD));
        bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.16, 7, 6), ...push(-0.26, 1.85, 0.38)));
        bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.16, 7, 6), ...push(0.26, 1.85, 0.38)));
        // Labeled wooden wing plaque right above lintel
        bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(2.5, 0.78, 0.16), ...push(0, 4.65, 0.25), 0, rotY, 0, 1, 1, 1, plaqueUv));
        // Warm lantern above plaque
        bm.add(matWarmGlow, transformGeo(new THREE.SphereGeometry(0.24, 7, 6), ...push(0, 5.28, 0.42)));
      };

      // 1. Kitchen (Ground Floor East Wall)
      addWingDoor(27.4, 0, 5.0, -Math.PI * 0.5, UV_PLAQUE_KITCHEN);
      // 2. Library (Ground Floor West Wall, north of bookshelf)
      addWingDoor(-27.4, 0, -13.5, Math.PI * 0.5, UV_PLAQUE_LIBRARY);
      // 3. Guest Rooms (Level 1 West Balcony)
      addWingDoor(-27.4, LEVEL1_Y, 8.5, Math.PI * 0.5, UV_PLAQUE_GUESTS);
      // 4. Cellar (Ground Floor North-East Wall beneath tower/gallery)
      addWingDoor(15.2, 0, -19.4, 0, UV_PLAQUE_CELLAR);

      bm.flush(interiorGroup, trackGeo);
    } else if (step === 2) {
      // STEP 2: Giant Carrot-Shaped Lantern Chandelier, Tall Painted Mountain Windows & Two-Storey Bookshelves
      const bm = new MaterialBucketMerger();

      // --- Tall Cathedral Windows with Painted Mountain View (South, North Clerestory, West & East!) ---
      const addPaintedWindow = (x: number, y: number, z: number, w: number, h: number, rotY: number) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(w + 0.75, h + 0.75, 0.42), x, y, z, 0, rotY));
        bm.add(
          matWindowVista,
          transformGeo(new THREE.PlaneGeometry(w, h), x + sin * 0.25, y, z + cos * 0.25, 0, rotY),
        );
      };
      // Towering South windows flanking the entrance (2 storeys tall!)
      addPaintedWindow(-11.5, 9.8, 19.48, 8.2, 11.4, Math.PI);
      addPaintedWindow(11.5, 9.8, 19.48, 8.2, 11.4, Math.PI);
      addPaintedWindow(0, 14.5, 19.48, 8.8, 6.2, Math.PI);
      // North Clerestory mountain windows flanking the giant chimney
      addPaintedWindow(-16.5, 12.6, -19.48, 7.6, 8.4, 0);
      addPaintedWindow(16.5, 12.6, -19.48, 7.6, 8.4, 0);
      // West & East Balcony Alpine Vista Windows (especially framing the Upper Tea Nook!)
      addPaintedWindow(-27.48, 9.2, -3.0, 5.4, 6.4, Math.PI * 0.5);
      addPaintedWindow(27.48, 9.2, 4.5, 5.4, 6.4, -Math.PI * 0.5);
      addPaintedWindow(27.48, 13.8, -3.0, 4.8, 4.6, -Math.PI * 0.5);

      // --- Two-Storey Carved Oak Bookshelves (West Wall + Ajar Secret-Stair Case + SW Library Wall) ---
      const addTwoStoreyBookshelf = (x: number, z: number, lenZ: number, rotY: number) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const px = (lx: number, lz: number): [number, number] => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
        // Heavy oak back & frame (10.2m tall — full two storeys!)
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.15, 10.3, lenZ), x, 5.15, z, 0, rotY));
        // Painted colorful bookshelf spines panel facing into the Great Hall (Sheet 2 TL)
        const [fx, fz] = px(0.61, 0);
        bm.add(matDecorAtlas, transformGeo(new THREE.PlaneGeometry(lenZ - 0.5, 9.6), fx, 5.1, fz, 0, rotY + Math.PI * 0.5, 0, 1, 1, 1, UV_TL));
        // Decorative crown molding & brass library ladder rail
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.45, 0.45, lenZ + 0.35), x, 10.35, z, 0, rotY));
        const [rx, rz] = px(0.88, 0);
        bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.06, 0.06, lenZ - 0.4, 6), rx, 8.4, rz, Math.PI * 0.5, rotY));
        // Rolling wooden library ladder leaning against the two-storey shelves
        const [lx1, lz1] = px(1.05, 1.6);
        const [lx2, lz2] = px(1.05, 2.3);
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.06, 0.06, 8.4, 6), lx1, 4.2, lz1, 0, rotY, -0.08));
        bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.06, 0.06, 8.4, 6), lx2, 4.2, lz2, 0, rotY, -0.08));
      };
      // Main two-storey bookshelf concealing the Secret Stairway (open walk-behind passage at z > +4.5!)
      addTwoStoreyBookshelf(-23.4, -1.1, 10.8, 0);
      // Companion SW two-storey bookshelf
      addTwoStoreyBookshelf(-26.5, 12.0, 8.8, 0);

      bm.flush(interiorGroup, trackGeo);

      // --- GIANT CARROT-SHAPED LANTERN CHANDELIER (Suspended in center of Great Hall, y = 10.2..21.8!) ---
      const chGroup = new THREE.Group();
      chGroup.position.set(0, 15.2, -1.2);
      const cbm = new MaterialBucketMerger();
      // Heavy forged-iron suspension chain up to ridge beam
      cbm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.16, 0.16, 6.8, 8), 0, 3.6, 0));
      cbm.add(matCarvedGold, transformGeo(new THREE.TorusGeometry(0.62, 0.14, 8, 14), 0, 0.35, 0));
      // Giant tapered glowing carrot lantern body (pointing cleanly downward: 3.4m wide x 5.8m tall!)
      cbm.add(
        matCarrotLantern,
        transformGeo(new THREE.ConeGeometry(1.78, 5.6, 12), 0, -2.55, 0, Math.PI, 0, 0, 1, 1, 1, UV_BL),
      );
      cbm.add(
        matCarrotLantern,
        transformGeo(new THREE.SphereGeometry(1.78, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 0.25, 0, 0, 0, 0, 1, 0.52, 1, UV_BL),
      );
      // Forged iron rib rings hugging the giant carrot lantern
      for (const [ry, rr] of [[0.15, 1.84], [-1.3, 1.48], [-2.8, 1.05], [-4.2, 0.62]] as Array<[number, number]>) {
        cbm.add(matIron, transformGeo(new THREE.TorusGeometry(rr, 0.09, 7, 18), 0, ry, 0, Math.PI * 0.5));
      }
      // Sculpted Emerald-Green & Gold Leafy Carrot Top Crown
      for (let lf = 0; lf < 7; lf++) {
        const la = (lf / 7) * Math.PI * 2;
        cbm.add(
          matAccentPine,
          transformGeo(
            new THREE.ConeGeometry(0.45, 2.35, 6),
            Math.cos(la) * 0.65,
            1.75,
            Math.sin(la) * 0.65,
            Math.sin(la) * 0.45,
            la,
            -Math.cos(la) * 0.45,
          ),
        );
      }
      // Two Sweeping Iron Chandelier Halo Rings (holding 16 instanced mini-carrot lanterns!)
      cbm.add(matIron, transformGeo(new THREE.TorusGeometry(4.4, 0.14, 8, 28), 0, -0.8, 0, Math.PI * 0.5));
      cbm.add(matIron, transformGeo(new THREE.TorusGeometry(2.9, 0.11, 7, 22), 0, -3.1, 0, Math.PI * 0.5));
      // Radial iron spokes connecting rings to carrot lantern
      for (let sp = 0; sp < 8; sp++) {
        const sa = (sp / 8) * Math.PI * 2;
        cbm.add(matIron, transformGeo(new THREE.BoxGeometry(0.1, 0.1, 4.4), Math.cos(sa) * 2.2, -0.8, Math.sin(sa) * 2.2, 0, sa + Math.PI * 0.5));
      }
      cbm.flush(chGroup, trackGeo);

      // 16 Glowing Mini-Carrot Lanterns (1 InstancedMesh draw call!)
      const miniLanternGeo = trackGeo(remapUvQuad(prepGeoForMerge(new THREE.ConeGeometry(0.28, 0.85, 7)), ...UV_BL));
      const miniLanternInst = new THREE.InstancedMesh(miniLanternGeo, matCarrotLantern, 16);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        dummy.position.set(Math.cos(a) * 4.4, -1.25, Math.sin(a) * 4.4);
        dummy.rotation.set(Math.PI, a, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        miniLanternInst.setMatrixAt(i, dummy.matrix);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        dummy.position.set(Math.cos(a) * 2.9, -3.45, Math.sin(a) * 2.9);
        dummy.rotation.set(Math.PI, a, 0);
        dummy.scale.setScalar(0.82);
        dummy.updateMatrix();
        miniLanternInst.setMatrixAt(10 + i, dummy.matrix);
      }
      miniLanternInst.instanceMatrix.needsUpdate = true;
      miniLanternInst.computeBoundingSphere();
      chGroup.add(miniLanternInst);

      interiorGroup.add(chGroup);
      chandelierPivot = chGroup;
    } else if (step === 3) {
      // STEP 3: Furniture & All 8 Rich Lived-In Vignettes + Painted Soft Shadows & Light Pools!
      const bm = new MaterialBucketMerger();

      // --- Woven Mountain Rugs (Sheet 2 TR) ---
      // Grand Hearth Rug (15m x 10m)
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(15.2, 0.05, 10.4), 0, 0.025, -6.2, 0, 0, 0, 1, 1, 1, UV_TR));
      // Entrance Runner Rug
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(5.6, 0.05, 12.8), 0, 0.025, 10.2, 0, 0, 0, 1, 1, 1, UV_TR));
      // Banquet Hall Rug under dining table
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(7.2, 0.05, 13.0), 11.0, 0.025, 5.0, 0, 0, 0, 1, 1, 1, UV_TR));
      // Reading Nook Rug
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(6.0, 0.05, 6.2), -17.8, 0.025, 2.8, 0, 0, 0, 1, 1, 1, UV_TR));
      // Level 1 Portrait Gallery Runner
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(14.0, 0.05, 3.8), 0, LEVEL1_Y + 0.025, 15.8, 0, 0, 0, 1, 1, 1, UV_TR));
      // Level 2 Sky Overlook Rug
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(12.0, 0.05, 3.6), 0, LEVEL2_Y + 0.025, 16.4, 0, 0, 0, 1, 1, 1, UV_TR));

      // --- VIGNETTE 1: Hearthside Cocoa Lounge (Deep Sofas, Folded Blankets, Coffee Table) ---
      const addDeepSofa = (x: number, y: number, z: number, len: number, rotY: number, fabricMat: THREE.Material) => {
        const cos = Math.cos(rotY);
        const sin = Math.sin(rotY);
        const p = (lx: number, ly: number, lz: number): [number, number, number] => [
          x + lx * cos + lz * sin,
          y + ly,
          z - lx * sin + lz * cos,
        ];
        // Chunky log base & armrests
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(len, 0.35, 1.85), ...p(0, 0.25, 0), 0, rotY));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.36, 0.95, 1.9), ...p(-len * 0.48, 0.65, 0), 0, rotY));
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.36, 0.95, 1.9), ...p(len * 0.48, 0.65, 0), 0, rotY));
        // Plush deep seat & tufted backrest
        bm.add(fabricMat, transformGeo(new THREE.BoxGeometry(len - 0.55, 0.52, 1.65), ...p(0, 0.66, 0.08), 0, rotY));
        bm.add(fabricMat, transformGeo(new THREE.BoxGeometry(len - 0.5, 1.05, 0.56), ...p(0, 1.18, -0.58), 0, rotY));
        // Cozy folded plaid throw blanket draped over one arm (Sheet 2 TR)
        bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(0.85, 0.62, 1.55), ...p(len * 0.36, 0.95, 0.1), 0, rotY, 0.12, 1, 1, 1, UV_TR));
        // Soft painted shadow underneath sofa
        bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(len + 1.2, 2.8), ...p(0, 0.06, 0), -Math.PI * 0.5, rotY, 0, 1, 1, 1, UV_TL));
      };
      addDeepSofa(-6.8, 0, -5.3, 5.4, Math.PI * 0.5, matAccentRed);
      addDeepSofa(6.8, 0, -5.3, 5.4, -Math.PI * 0.5, matAccentRed);
      addDeepSofa(0, 0, 0.3, 7.6, Math.PI, matAccentPine);
      // Low carved log coffee table with brass tea kettle & tray
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(4.2, 0.22, 1.95), 0, 0.72, -5.4));
      for (const lx of [-1.7, 1.7]) {
        for (const lz of [-0.7, 0.7]) {
          bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.14, 0.16, 0.72, 7), lx, 0.36, -5.4 + lz));
        }
      }
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.32, 9, 7), -0.6, 1.04, -5.3));
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(5.2, 3.0), 0, 0.06, -5.4, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));

      // --- VIGNETTE 2: Firewood & Kindling Stack (beside West Hearth Pier) ---
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(1.9, 1.6, 0.12), -9.2, 0.85, -16.4));
      bm.add(matIron, transformGeo(new THREE.BoxGeometry(1.9, 1.6, 0.12), -9.2, 0.85, -13.6));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.45, 0.35, 0.65, 10), -9.0, 0.35, -12.7)); // kindling basket
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(3.2, 4.4), -9.2, 0.06, -15.0, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));

      // --- VIGNETTE 3: Long Harvest Banquet Dining Table (East Hall, x=+11.0, z=+5.0) ---
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(3.2, 0.26, 10.6), 11.0, 1.18, 5.0));
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(1.25, 0.05, 9.8), 11.0, 1.33, 5.0)); // harvest runner
      for (const tz of [0.8, 5.0, 9.2]) {
        bm.add(timberMat, transformGeo(new THREE.BoxGeometry(2.4, 1.15, 0.36), 11.0, 0.58, tz));
        // Golden candlesticks & glowing candles down the feast centerpiece
        bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.14, 0.2, 0.42, 8), 11.0, 1.54, tz));
        bm.add(matWarmGlow, transformGeo(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 6), 11.0, 1.88, tz));
      }
      // Golden carrot platters & crusty loaves on table
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.65, 0.55, 0.12, 12), 11.0, 1.38, 2.9));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.65, 0.55, 0.12, 12), 11.0, 1.38, 7.1));
      // Long flanking wooden dining benches
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.72, 0.62, 9.6), 8.7, 0.32, 5.0));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(0.72, 0.62, 9.6), 13.3, 0.32, 5.0));
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(5.6, 11.8), 11.0, 0.06, 5.0, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));

      // --- VIGNETTE 4: Secret Library Reading Nook (West Alcove by Ajar Bookshelf) ---
      addDeepSofa(-18.0, 0, 2.8, 2.4, -0.55, matAccentPine);
      bm.add(timberMat, transformGeo(new THREE.CylinderGeometry(0.65, 0.55, 0.85, 10), -16.4, 0.42, 1.2));
      bm.add(matWarmGlow, transformGeo(new THREE.ConeGeometry(0.45, 0.52, 10), -16.4, 1.48, 1.2));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.45, 8), -16.4, 1.05, 1.2));

      // --- VIGNETTE 5: Lodge Reception & Trail-Map Counter (SW Entry) ---
      bm.add(matArchAtlas, transformGeo(new THREE.BoxGeometry(6.8, 1.35, 1.6), -12.0, 0.68, 12.4, 0, 0, 0, 1, 1, 1, UV_TL));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(7.2, 0.18, 1.95), -12.0, 1.42, 12.4));
      bm.add(matCarvedGold, transformGeo(new THREE.SphereGeometry(0.22, 8, 6), -10.2, 1.62, 12.7)); // brass bell
      bm.add(wallMat, transformGeo(new THREE.BoxGeometry(1.8, 0.06, 1.15), -13.0, 1.54, 12.3, 0, 0.12)); // guest trail map
      bm.add(matWarmGlow, transformGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.48, 8), -9.2, 1.74, 12.2));
      bm.add(matContactShadowDecal, transformGeo(new THREE.PlaneGeometry(8.0, 3.0), -12.0, 0.06, 12.4, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TL));

      // --- VIGNETTE 6: Royal Bunny Portrait Gallery (Level 1 South Mezzanine!) ---
      // 4 Ornate Framed Hand-Painted Bunny Portraits hanging along the South Wall & Bridge!
      const portraitXs = [-6.6, -2.2, 2.2, 6.6];
      portraitXs.forEach((px, idx) => {
        // Hanging on upper south wall facing north into the gallery
        bm.add(matCarvedGold, transformGeo(new THREE.BoxGeometry(3.2, 3.4, 0.24), px, LEVEL1_Y + 2.65, 19.35));
        bm.add(
          matDecorAtlas,
          transformGeo(new THREE.PlaneGeometry(2.65, 2.85), px, LEVEL1_Y + 2.65, 19.2, 0, Math.PI, 0, 1, 1, 1, UV_PORTRAITS[idx]),
        );
        // Brass picture sconce glow above each portrait
        bm.add(matWarmGlow, transformGeo(new THREE.BoxGeometry(1.1, 0.18, 0.25), px, LEVEL1_Y + 4.5, 19.15));
      });
      // Velvet gallery bench overlooking the Great Hall
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(5.2, 0.35, 1.3), 0, LEVEL1_Y + 0.24, 15.9));
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(4.9, 0.32, 1.15), 0, LEVEL1_Y + 0.55, 15.9));

      // --- VIGNETTE 7: Upper Tea & Blanket Mezzanine Alcove (Level 1 West Balcony!) ---
      addDeepSofa(-25.8, LEVEL1_Y, -3.0, 4.2, Math.PI * 0.5, matAccentRed);
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.3, 0.72, 2.0), -23.4, LEVEL1_Y + 0.36, -3.0));
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(1.1, 0.45, 1.1), -25.8, LEVEL1_Y + 0.24, 0.4, 0, 0.3, 0, 1, 1, 1, UV_TR)); // stacked quilts

      // --- VIGNETTE 8: Sky-Balcony Stargazer & Trophy Overlook (Level 2 South Top Balcony!) ---
      // Stacked vintage adventure trunks + folded wool blankets + brass spyglass on tripod!
      bm.add(matAccentRed, transformGeo(new THREE.BoxGeometry(2.1, 0.95, 1.35), -6.2, LEVEL2_Y + 0.48, 16.4, 0, 0.2));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(1.6, 0.72, 1.05), -6.1, LEVEL2_Y + 1.3, 16.3, 0, -0.15));
      bm.add(matDecorAtlas, transformGeo(new THREE.BoxGeometry(1.2, 0.35, 0.9), 6.2, LEVEL2_Y + 0.95, 16.2, 0, -0.25, 0, 1, 1, 1, UV_TR));
      bm.add(timberMat, transformGeo(new THREE.BoxGeometry(2.0, 0.8, 1.3), 6.2, LEVEL2_Y + 0.4, 16.2, 0, -0.1));
      // Brass telescope overlooking the Giant Carrot Chandelier & Fireplace!
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), 2.8, LEVEL2_Y + 0.7, 14.3, 0.2, 0, 0.15));
      bm.add(matIron, transformGeo(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6), 3.4, LEVEL2_Y + 0.7, 14.3, 0.2, 0, -0.15));
      bm.add(matCarvedGold, transformGeo(new THREE.CylinderGeometry(0.14, 0.22, 1.85, 10), 3.1, LEVEL2_Y + 1.48, 14.1, 1.38, -0.22));

      // --- Painted Warm Golden Light Pools (No dark corners anywhere! Zero extra PointLights!) ---
      // Hearth floor glow, central chandelier pool, balcony glow pools & dining hall glow
      const lightPools: Array<[number, number, number, number]> = [
        [0, 0.07, -11.5, 14.5], // Warm hearth glow spilling out of walk-in fireplace
        [0, 0.07, -1.2, 18.0], // Giant chandelier warm downward pool
        [11.0, 0.07, 5.0, 12.0], // Banquet hall candlelight pool
        [-16.5, 0.07, 2.5, 10.5], // Library nook warm pool
        [-12.0, 0.07, 12.5, 10.5], // Reception counter pool
        [0, LEVEL1_Y + 0.07, 15.8, 13.0], // Level 1 portrait gallery pool
        [-22.5, LEVEL1_Y + 0.07, -3.0, 10.0], // Level 1 tea nook pool
        [0, LEVEL2_Y + 0.07, 16.2, 13.5], // Level 2 sky overlook pool
      ];
      for (const [lx, ly, lz, ls] of lightPools) {
        bm.add(
          matWarmLightPool,
          transformGeo(new THREE.PlaneGeometry(ls, ls), lx, ly, lz, -Math.PI * 0.5, 0, 0, 1, 1, 1, UV_TR),
        );
      }

      bm.flush(interiorGroup, trackGeo);
    } else if (step === 4) {
      // STEP 4: InstancedMesh Repeated Details (Balusters, Stacked Firewood Logs, Wall Sconces, Ceramic Mugs!)
      // Only 4 extra draw calls total for ~140 rich repeated objects!!
      const dummy = new THREE.Object3D();

      // 1. Instanced Balcony Balusters (72 carved vertical posts across Level 1 & Level 2!)
      const balusterPositions: Array<[number, number, number]> = [];
      const pushSpan = (x0: number, z0: number, x1: number, z1: number, y: number, stepDist = 1.8) => {
        const len = Math.hypot(x1 - x0, z1 - z0);
        const n = Math.max(2, Math.floor(len / stepDist));
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          balusterPositions.push([x0 + (x1 - x0) * t, y + 0.58, z0 + (z1 - z0) * t]);
        }
      };
      pushSpan(-19.1, -12.2, -19.1, 12.4, LEVEL1_Y, 2.2);
      pushSpan(-18.5, 12.6, 15.2, 12.6, LEVEL1_Y, 2.4);
      pushSpan(19.1, 2.0, 19.1, 12.4, LEVEL1_Y, 2.2);
      pushSpan(-20.1, -13.0, -20.1, 13.0, LEVEL2_Y, 2.4);
      pushSpan(-19.5, 13.4, 15.0, 13.4, LEVEL2_Y, 2.4);
      pushSpan(20.1, -9.2, 20.1, 13.0, LEVEL2_Y, 2.4);

      const balusterGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 1.05, 6));
      const balusterInst = new THREE.InstancedMesh(balusterGeo, timberMat, balusterPositions.length);
      balusterPositions.forEach(([bx, by, bz], idx) => {
        dummy.position.set(bx, by, bz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        balusterInst.setMatrixAt(idx, dummy.matrix);
      });
      balusterInst.instanceMatrix.needsUpdate = true;
      balusterInst.computeBoundingSphere();
      interiorGroup.add(balusterInst);

      // 2. Instanced Stacked Split Firewood Logs beside the Great Hearth (18 logs = 1 draw call!)
      const logGeo = trackGeo(new THREE.CylinderGeometry(0.19, 0.21, 2.5, 7));
      const logInst = new THREE.InstancedMesh(logGeo, materials.woodBark, 18);
      let lIdx = 0;
      for (let row = 0; row < 4; row++) {
        const count = 5 - (row % 2);
        for (let c = 0; c < count && lIdx < 18; c++) {
          dummy.position.set(-9.9 + c * 0.36 + (row % 2) * 0.18, 0.24 + row * 0.32, -15.0);
          dummy.rotation.set(Math.PI * 0.5, 0, 0);
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          logInst.setMatrixAt(lIdx++, dummy.matrix);
        }
      }
      logInst.instanceMatrix.needsUpdate = true;
      logInst.computeBoundingSphere();
      interiorGroup.add(logInst);

      // 3. Instanced Warm Glowing Wall Sconces lighting every corner & balcony (20 sconces = 1 draw call!)
      const sconceCoords: Array<[number, number, number]> = [
        [-27.2, 3.6, -8], [-27.2, 3.6, 6], [-27.2, 3.6, 16],
        [27.2, 3.6, -5], [27.2, 3.6, 12],
        [-14, 3.6, 19.2], [14, 3.6, 19.2],
        [-27.2, LEVEL1_Y + 3.1, -12], [-27.2, LEVEL1_Y + 3.1, 2], [-27.2, LEVEL1_Y + 3.1, 14],
        [27.2, LEVEL1_Y + 3.1, 0], [27.2, LEVEL1_Y + 3.1, 14],
        [-11.0, LEVEL1_Y + 2.4, -19.2], [11.0, LEVEL1_Y + 2.4, -19.2],
        [-27.2, LEVEL2_Y + 2.8, -8], [-27.2, LEVEL2_Y + 2.8, 10],
        [27.2, LEVEL2_Y + 2.8, 0], [27.2, LEVEL2_Y + 2.8, 12],
        [-10, LEVEL2_Y + 2.8, 19.2], [10, LEVEL2_Y + 2.8, 19.2],
      ];
      const sconceGeo = trackGeo(new THREE.OctahedronGeometry(0.36, 0));
      const sconceInst = new THREE.InstancedMesh(sconceGeo, matWarmGlow, sconceCoords.length);
      sconceCoords.forEach(([sx, sy, sz], idx) => {
        dummy.position.set(sx, sy, sz);
        dummy.rotation.set(0, idx * 0.4, 0);
        dummy.scale.set(0.85, 1.3, 0.85);
        dummy.updateMatrix();
        sconceInst.setMatrixAt(idx, dummy.matrix);
      });
      sconceInst.instanceMatrix.needsUpdate = true;
      sconceInst.computeBoundingSphere();
      interiorGroup.add(sconceInst);

      // 4. Instanced Cozy Ceramic Cocoa Mugs across the Lounge, Banquet Table, Library & Upper Tea Nook (14 mugs = 1 draw call!)
      const mugCoords: Array<[number, number, number]> = [
        // Hearth coffee table
        [-1.1, 0.96, -5.6], [0.8, 0.96, -5.1], [1.3, 0.96, -5.7],
        // Long dining table
        [10.1, 1.44, 1.8], [11.9, 1.44, 2.2], [10.1, 1.44, 4.2], [11.9, 1.44, 5.6],
        [10.1, 1.44, 6.8], [11.9, 1.44, 8.2],
        // Reading nook side table
        [-16.1, 0.98, 1.3],
        // Reception desk
        [-11.2, 1.64, 12.6],
        // Level 1 Upper Tea Nook
        [-23.2, LEVEL1_Y + 0.84, -3.4], [-23.5, LEVEL1_Y + 0.84, -2.5],
        // Level 2 Sky Overlook trunk
        [-6.3, LEVEL2_Y + 1.8, 16.4],
      ];
      const mugGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.12, 0.26, 8));
      const mugInst = new THREE.InstancedMesh(mugGeo, wallMat, mugCoords.length);
      mugCoords.forEach(([mx, my, mz], idx) => {
        dummy.position.set(mx, my, mz);
        dummy.rotation.set(0, idx * 0.7, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        mugInst.setMatrixAt(idx, dummy.matrix);
      });
      mugInst.instanceMatrix.needsUpdate = true;
      mugInst.computeBoundingSphere();
      interiorGroup.add(mugInst);
    } else if (step === 5) {
      // STEP 5: Pre-compile interior materials once while hidden/unhidden briefly so entering has ZERO hitch!
      if (!isSoftwareGl) {
        const prevVis = interiorGroup.visible;
        interiorGroup.visible = true;
        renderer.compile(scene, camera);
        interiorGroup.visible = prevVis;
      }
      interiorReady = true;
    }
  };

  const ensureInteriorBuilt = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
  ) => {
    while (buildStep <= 5) {
      runInteriorBuildStep(buildStep, renderer, scene, camera);
      buildStep++;
    }
  };

  let isFarLod = false;

  return {
    exteriorGroup,
    interiorGroup,

    updateOutdoor: (camPos, playerPos, renderer, scene, camera) => {
      // Swap Near (<132m) vs Far (>142m) exterior LOD with 10m hysteresis (no popping!)
      const camDist = Math.hypot(camPos.x - GRAND_LODGE_POS.x, camPos.z - GRAND_LODGE_POS.z);
      if (!isFarLod && camDist > 142) {
        isFarLod = true;
        nearGroup.visible = false;
        farGroup.visible = true;
      } else if (isFarLod && camDist < 132) {
        isFarLod = false;
        nearGroup.visible = true;
        farGroup.visible = false;
      }

      // Lazy incremental interior build: when player first approaches within 92m,
      // build 1 small step per frame (6 frames total), pre-compile shaders, then keep cached & hidden!
      if (!interiorReady && buildStep <= 5) {
        const playerDist = Math.hypot(playerPos.x - GRAND_LODGE_POS.x, playerPos.z - GRAND_LODGE_POS.z);
        if (playerDist < 92) {
          runInteriorBuildStep(buildStep, renderer, scene, camera);
          buildStep++;
        }
      }
    },

    updateInterior: (time) => {
      for (let i = 0; i < animatedFlames.length; i++) {
        const fl = animatedFlames[i];
        const s = 0.9 + Math.sin(time * 8.6 + i * 2.1) * 0.16;
        fl.scale.set(1 + Math.cos(time * 6.5 + i) * 0.08, s, 1 + Math.sin(time * 7.4 + i) * 0.08);
        fl.rotation.y = time * 1.3 + i;
      }
      if (chandelierPivot) {
        chandelierPivot.rotation.y = Math.sin(time * 0.32) * 0.05;
      }
    },

    ensureInteriorBuilt,

    setInteriorVisible: (visible) => {
      interiorGroup.visible = visible;
    },

    getExteriorWalkableHeight,
    resolveExteriorCollisions,

    getInteriorFloorHeight: (worldX, worldZ, actorY) => {
      return evaluateInteriorFloorLocal(
        worldX - GRAND_LODGE_INTERIOR_CENTER.x,
        worldZ - GRAND_LODGE_INTERIOR_CENTER.z,
        actorY,
      );
    },

    resolveInteriorCollisions: (pos, radius) => {
      for (let i = 0; i < interiorBoxes.length; i++) {
        const box = interiorBoxes[i];
        if (box.cameraOnly) continue;
        resolveCircleVsBox3D(pos, radius, box);
      }
    },

    clampInteriorCamera: (target, desiredPos) => {
      // 1. Keep camera strictly inside the 56x40x22 Great Hall walls
      desiredPos.x = THREE.MathUtils.clamp(
        desiredPos.x,
        GRAND_LODGE_INTERIOR_CENTER.x - (GRAND_LODGE_INTERIOR_HALF_W - 0.85),
        GRAND_LODGE_INTERIOR_CENTER.x + (GRAND_LODGE_INTERIOR_HALF_W - 0.85),
      );
      desiredPos.z = THREE.MathUtils.clamp(
        desiredPos.z,
        GRAND_LODGE_INTERIOR_CENTER.z - (GRAND_LODGE_INTERIOR_HALF_D - 0.85),
        GRAND_LODGE_INTERIOR_CENTER.z + (GRAND_LODGE_INTERIOR_HALF_D - 0.85),
      );
      desiredPos.y = THREE.MathUtils.clamp(desiredPos.y, 1.15, GRAND_LODGE_INTERIOR_HEIGHT - 1.4);

      // 2. Pull camera forward if its sightline passes through any solid chimney, bookshelf, pillar, or balcony slab
      let closestT = 1.0;
      for (let i = 0; i < interiorBoxes.length; i++) {
        const box = interiorBoxes[i];
        if (!box.blocksCamera) continue;
        const hitT = intersectSegmentAABB(
          target.x,
          target.y,
          target.z,
          desiredPos.x,
          desiredPos.y,
          desiredPos.z,
          box,
        );
        if (hitT !== null && hitT < closestT) {
          closestT = hitT;
        }
      }
      if (closestT < 1.0) {
        const pullT = Math.max(0.24, closestT - 0.08);
        desiredPos.x = THREE.MathUtils.lerp(target.x, desiredPos.x, pullT);
        desiredPos.y = THREE.MathUtils.lerp(target.y, desiredPos.y, pullT);
        desiredPos.z = THREE.MathUtils.lerp(target.z, desiredPos.z, pullT);
      }
    },

    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTexs.forEach((t) => t.dispose());
    },
  };
}
