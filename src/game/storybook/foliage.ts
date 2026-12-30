import * as THREE from 'three';

/** Real leaves for indoor plants. */
export function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// -----------------------------------------------------------------------------
// Small geometry writer (position, normal, color, and a "leaf" mask for tinting)
// -----------------------------------------------------------------------------
export class GeoWriter {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  l: number[] = [];
  uv: number[] = [];

  vert(
    x: number, y: number, z: number,
    nx: number, ny: number, nz: number,
    r: number, g: number, b: number,
    leaf: number, u = 0, v = 0,
  ) {
    this.p.push(x, y, z);
    this.n.push(nx, ny, nz);
    this.c.push(r, g, b);
    this.l.push(leaf);
    this.uv.push(u, v);
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aLeaf', new THREE.Float32BufferAttribute(this.l, 1));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.computeBoundingSphere();
    return g;
  }
}

export type Blob = [x: number, y: number, z: number, rx: number, ry: number, rz: number];

interface FoliageOptions {
  leaves: number;
  leafSize: number;
  seed: number;
  coreDetail: number;
  /** 0 = leaves stand out from the crown, 1 = leaves hang flat like shingles */
  droop: number;
  coreShade?: number;
  coreFit?: number;
  /** Two-triangle leaves for trees seen from a distance */
  simple?: boolean;
}

const _n = new THREE.Vector3();
const _t = new THREE.Vector3();
const _b = new THREE.Vector3();
const _q = new THREE.Vector3();

/** Rounded crown covered in overlapping, drooping leaves around a dark inner core. */
export function writeFoliage(w: GeoWriter, blobs: Blob[], o: FoliageOptions) {
  const rnd = makeRng(o.seed);
  let loY = Infinity;
  let hiY = -Infinity;
  let area = 0;
  const areas = blobs.map((b) => {
    loY = Math.min(loY, b[1] - b[4]);
    hiY = Math.max(hiY, b[1] + b[4]);
    const a = b[3] * b[5] + b[3] * b[4] + b[4] * b[5];
    area += a;
    return a;
  });

  // Dark core, so gaps between leaves read as deep shade instead of sky
  const shade = o.coreShade ?? 0.4;
  const coreFit = o.coreFit ?? 0.87;
  for (const b of blobs) {
    const core = new THREE.IcosahedronGeometry(1, o.coreDetail);
    const cp = core.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i);
      const y = cp.getY(i);
      const z = cp.getZ(i);
      const hy = (b[1] + y * b[4] - loY) / (hiY - loY);
      const s = shade * (0.62 + hy * 0.62);
      w.vert(
        b[0] + x * b[3] * coreFit, b[1] + y * b[4] * coreFit, b[2] + z * b[5] * coreFit,
        x, y, z, s * 0.92, s, s * 0.86, 1,
      );
    }
    core.dispose();
  }

  let placed = 0;
  let guard = 0;
  while (placed < o.leaves && guard++ < o.leaves * 6) {
    let pick = rnd() * area;
    let bi = 0;
    while (bi < blobs.length - 1 && pick > areas[bi]) {
      pick -= areas[bi];
      bi++;
    }
    const b = blobs[bi];
    const uy = rnd() * 1.72 - 0.72; // fewer leaves on the hidden underside
    const a = rnd() * Math.PI * 2;
    const ring = Math.sqrt(Math.max(0, 1 - uy * uy));
    _n.set(Math.cos(a) * ring, uy, Math.sin(a) * ring);
    const px = b[0] + _n.x * b[3];
    const py = b[1] + _n.y * b[4];
    const pz = b[2] + _n.z * b[5];
    let buried = false;
    for (let k = 0; k < blobs.length; k++) {
      if (k === bi) continue;
      const q = blobs[k];
      const dx = (px - q[0]) / q[3];
      const dy = (py - q[1]) / q[4];
      const dz = (pz - q[2]) / q[5];
      if (dx * dx + dy * dy + dz * dz < 0.8) {
        buried = true;
        break;
      }
    }
    if (buried) continue;
    placed++;

    _n.set(_n.x / b[3], _n.y / b[4], _n.z / b[5]).normalize();
    // Tip hangs downhill along the crown surface
    _t.set(-_n.x * _n.y, 1 - _n.y * _n.y, -_n.z * _n.y).multiplyScalar(-1);
    if (_t.lengthSq() < 0.02) _t.set(Math.cos(a), 0, Math.sin(a));
    _t.normalize();
    _b.crossVectors(_n, _t);
    const twist = (rnd() - 0.5) * 1.5;
    _t.multiplyScalar(Math.cos(twist)).addScaledVector(_b, Math.sin(twist)).normalize();
    _t.addScaledVector(_n, (1 - o.droop) * 0.55 + (rnd() - 0.35) * 0.4).normalize();
    _b.crossVectors(_n, _t).normalize();

    const s = o.leafSize * (0.74 + rnd() * 0.58);
    const hw = s * 0.36;
    const hy = (py - loY) / (hiY - loY);
    const blobTop = _n.y * 0.5 + 0.5;
    let lum = 0.5 + hy * 0.24 + blobTop * 0.36;
    lum *= 0.84 + rnd() * 0.32;
    const warm = (rnd() - 0.4) * 0.14;
    const r = lum * (1 + warm);
    const g = lum;
    const bl = lum * (0.9 - warm * 0.6);

    // Shade from the crown's roundness, so thousands of leaves still read as one soft volume
    _q.copy(_n).multiplyScalar(0.8);
    _q.y += 0.28;
    _q.addScaledVector(_b, (rnd() - 0.5) * 0.35).normalize();
    const lift = 0.04 + rnd() * 0.12;
    const bx = px + _n.x * lift;
    const by = py + _n.y * lift;
    const bz = pz + _n.z * lift;
    const v = (along: number, side: number, up: number, k: number) =>
      w.vert(
        bx + _t.x * s * along + _b.x * hw * side + _n.x * up * s,
        by + _t.y * s * along + _b.y * hw * side + _n.y * up * s,
        bz + _t.z * s * along + _b.z * hw * side + _n.z * up * s,
        _q.x, _q.y, _q.z, r * k, g * k, bl * k, 1,
      );
    // Winding faces outward: base -> right -> tip, base -> tip -> left
    if (o.simple) {
      v(-0.5, 0, 0.02, 0.86); v(0.02, -1, 0.05, 0.98); v(0.62, 0, -0.05, 1.1);
      v(-0.5, 0, 0.02, 0.86); v(0.62, 0, -0.05, 1.1); v(0.02, 1, 0.05, 1.02);
      continue;
    }
    // Real leaf outline: narrow stem end, full middle, tapered tip, raised center fold
    const side = (d: 1 | -1, k: number) => {
      const p: Array<[number, number, number, number]> = [
        [-0.5, 0, 0.0, 0.8 * k], [-0.24, 0.72 * d, 0.05, 0.92 * k], [0.14, 0.94 * d, 0.03, 1.0 * k],
        [0.42, 0.56 * d, -0.03, 1.07 * k], [0.7, 0, -0.1, 1.14 * k],
      ];
      for (let q = 1; q < 4; q++) {
        const [a0, b0] = d === 1 ? [p[q + 1], p[q]] : [p[q], p[q + 1]];
        v(...p[0]); v(...a0); v(...b0);
      }
    };
    side(-1, 0.96);
    side(1, 1.04);
  }
}
