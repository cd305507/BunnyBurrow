import * as THREE from 'three';

/**
 * Drop-in replacements for THREE's box and cylinder with gently rounded edges.
 * A soft box is 44 triangles (a plain one is 12), and its edge normals blend, so it reads as fully rounded.
 */
const phone = typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;
/** Parts smaller than this stay plain: nobody can see their edges. */
const TINY = phone ? 0.16 : 0.09;
/** Walls, floors and roofs stay plain so neighbouring pieces meet without a groove. */
const HUGE = 6.5;

export class SoftBoxGeometry extends THREE.BoxGeometry {
  constructor(w = 1, h = 1, d = 1, ws = 1, hs = 1, ds = 1) {
    super(w, h, d, ws, hs, ds);
    const lo = Math.min(w, h, d);
    const hi = Math.max(w, h, d);
    if (ws * hs * ds > 1 || lo < 0.012 || hi < TINY || hi > HUGE) return;
    const b = Math.min(0.055, lo * 0.24);
    const H = [w / 2, h / 2, d / 2];
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const vid = new Map<string, number>();
    // One vertex per (corner, face): sits on the face, pulled in from the two neighbouring edges
    const vert = (s: number[], axis: number) => {
      const k = s.join() + axis;
      const hit = vid.get(k);
      if (hit !== undefined) return hit;
      const p = [0, 1, 2].map((a) => s[a] * (a === axis ? H[a] : H[a] - b));
      const n = [0, 1, 2].map((a) => (a === axis ? s[a] : s[a] * 0.12));
      const l = Math.hypot(n[0], n[1], n[2]);
      const i = pos.length / 3;
      pos.push(p[0], p[1], p[2]);
      nor.push(n[0] / l, n[1] / l, n[2] / l);
      // Same layout as BoxGeometry
      const u = axis === 0 ? 0.5 - (p[2] / d) * s[0] : axis === 1 ? 0.5 + p[0] / w : 0.5 + (p[0] / w) * s[2];
      const v = axis === 1 ? 0.5 - (p[2] / d) * s[1] : 0.5 + p[1] / h;
      uv.push(u, v);
      vid.set(k, i);
      return i;
    };
    const tri = (a: number, c: number, e: number) => {
      const P = (i: number) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
      const [A, B, C] = [P(a), P(c), P(e)];
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
      const v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const out = n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]);
      if (out >= 0) idx.push(a, c, e);
      else idx.push(a, e, c);
    };
    const S = [-1, 1];
    for (let a = 0; a < 3; a++) {
      const o = [0, 1, 2].filter((x) => x !== a);
      const mk = (x: number, y: number, z: number) => {
        const s = [0, 0, 0];
        s[a] = x;
        s[o[0]] = y;
        s[o[1]] = z;
        return s;
      };
      for (const s of S) {
        const q = [vert(mk(s, -1, -1), a), vert(mk(s, 1, -1), a), vert(mk(s, 1, 1), a), vert(mk(s, -1, 1), a)];
        tri(q[0], q[1], q[2]);
        tri(q[0], q[2], q[3]);
      }
      // Bevel strips running along axis a
      for (const y of S) for (const z of S) {
        const q = [vert(mk(-1, y, z), o[0]), vert(mk(1, y, z), o[0]), vert(mk(1, y, z), o[1]), vert(mk(-1, y, z), o[1])];
        tri(q[0], q[1], q[2]);
        tri(q[0], q[2], q[3]);
      }
    }
    for (const x of S) for (const y of S) for (const z of S) tri(vert([x, y, z], 0), vert([x, y, z], 1), vert([x, y, z], 2));
    this.clearGroups();
    this.setIndex(idx);
    this.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    this.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
}

export class SoftCylinderGeometry extends THREE.CylinderGeometry {
  constructor(rt = 1, rb = 1, h = 1, seg = 32, hs = 1, open = false, t0 = 0, tl = Math.PI * 2) {
    super(rt, rb, h, seg, hs, open, t0, tl);
    const r = Math.max(rt, rb);
    if (open || hs > 1 || tl < 6.28 || r < TINY * 0.6 || h < 0.02 || r > HUGE) return;
    const bt = Math.min(0.05, h * 0.24, rt * 0.3);
    const bb = Math.min(0.05, h * 0.24, rb * 0.3);
    const slope = (rb - rt) / h;
    const sl = Math.hypot(1, slope);
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    // Each ring: radius, height, outward and upward normal, v. Caps keep THREE's flat, circular picture mapping.
    const ringAt = ([rad, y, nr, ny, v]: number[], cap: number, rCap: number) => {
      const start = pos.length / 3;
      const l = Math.hypot(nr, ny) || 1;
      for (let i = 0; i <= seg; i++) {
        const a = t0 + (i / seg) * tl;
        pos.push(Math.sin(a) * rad, y, Math.cos(a) * rad);
        nor.push((Math.sin(a) * nr) / l, ny / l, (Math.cos(a) * nr) / l);
        if (cap) uv.push(0.5 + (Math.cos(a) * rad * 0.5) / rCap, 0.5 + (Math.sin(a) * rad * 0.5 * cap) / rCap);
        else uv.push(i / seg, v);
      }
      return start;
    };
    const join = (a: number, b: number, pointTop: boolean, pointBottom: boolean) => {
      for (let i = 0; i < seg; i++) {
        if (!pointTop) idx.push(a + i, b + i, a + i + 1);
        if (!pointBottom) idx.push(b + i, b + i + 1, a + i + 1);
      }
    };
    const top = rt > 0.005;
    const bot = rb > 0.005;
    if (top) join(ringAt([0, h / 2, 0, 1, 1], 1, rt), ringAt([rt - bt, h / 2, 0.1, 1, 1], 1, rt), true, false);
    if (bot) join(ringAt([rb - bb, -h / 2, 0.1, -1, 0], -1, rb), ringAt([0, -h / 2, 0, -1, 0], -1, rb), false, true);
    const side: number[] = [];
    if (top) side.push(ringAt([rt - bt, h / 2, 0.1, 1, 1], 0, 1), ringAt([rt, h / 2 - bt, 1 / sl, slope / sl + 0.12, 1 - bt / h], 0, 1));
    else side.push(ringAt([0, h / 2, 1 / sl, slope / sl, 1], 0, 1));
    if (bot) side.push(ringAt([rb, -h / 2 + bb, 1 / sl, slope / sl - 0.12, bb / h], 0, 1), ringAt([rb - bb, -h / 2, 0.1, -1, 0], 0, 1));
    else side.push(ringAt([0, -h / 2, 1 / sl, slope / sl, 0], 0, 1));
    for (let j = 0; j < side.length - 1; j++) join(side[j], side[j + 1], !top && j === 0, !bot && j === side.length - 2);
    this.clearGroups();
    this.setIndex(idx);
    this.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    this.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  }
}
