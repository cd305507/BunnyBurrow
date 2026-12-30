import { SoftBoxGeometry, SoftCylinderGeometry } from './softShapes';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeRng } from './foliage';

/** Shared parts for the storybook rooms: painted textures and merged, coloured batches. */

export const C = (hex: string) => new THREE.Color(hex);
/** Smooth ramp that also works backwards (from > to). */
export const sstep = (x: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

export function canvasTexture(size: number, paint: (ctx: CanvasRenderingContext2D, rnd: () => number, S: number) => void, seed: number) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  paint(c.getContext('2d')!, makeRng(seed), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

export const grainPaint = (ctx: CanvasRenderingContext2D, rnd: () => number, S: number) => {
  ctx.fillStyle = '#e2e0dc';
  ctx.fillRect(0, 0, S, S);
  for (let i = 0; i < 190; i++) {
    const y = rnd() * S;
    const dark = rnd() > 0.42;
    ctx.strokeStyle = dark ? `rgba(92,64,44,${0.08 + rnd() * 0.24})` : `rgba(255,255,250,${0.1 + rnd() * 0.28})`;
    ctx.lineWidth = 0.6 + rnd() * 2.6;
    const amp = 1 + rnd() * 4;
    const ph = rnd() * 6.28;
    for (const oy of [-S, 0, S]) {
      ctx.beginPath();
      for (let x = 0; x <= S; x += 8) {
        const yy = y + oy + Math.sin((x / S) * 6.283 + ph) * amp;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    for (let r = 9; r > 1; r -= 2) {
      ctx.strokeStyle = 'rgba(80,52,34,0.3)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.9, r * 0.8, 0, 0, 6.283);
      ctx.stroke();
    }
  }
};

export class Batch {
  parts: THREE.BufferGeometry[] = [];
  private rnd = makeRng(99);
  constructor(public uvScale: number) {}

  add(geo: THREE.BufferGeometry, color: THREE.Color, m: THREE.Matrix4, vary = 0.1, shade?: (p: THREE.Vector3, n: THREE.Vector3) => number) {
    const src = geo.attributes.position;
    const srcN = geo.attributes.normal;
    const idx = geo.index;
    const n = idx ? idx.count : src.count;
    const local = new Float32Array(n * 3);
    const nl = new Float32Array(n * 3);
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      const j = idx ? idx.getX(i) : i;
      local[i * 3] = src.getX(j);
      local[i * 3 + 1] = src.getY(j);
      local[i * 3 + 2] = src.getZ(j);
      nl[i * 3] = srcN.getX(j);
      nl[i * 3 + 1] = srcN.getY(j);
      nl[i * 3 + 2] = srcN.getZ(j);
      for (let a = 0; a < 3; a++) {
        const v = local[i * 3 + a];
        if (v < lo[a]) lo[a] = v;
        if (v > hi[a]) hi[a] = v;
      }
    }
    // Grain follows the part's longest side
    const [sx, sy, sz] = [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]];
    const axis = sx >= sy && sx >= sz ? 0 : sy >= sz ? 1 : 2;
    const [oa, ob] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1];
    const g = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(local), 3);
    const nor = new THREE.BufferAttribute(new Float32Array(nl), 3);
    g.setAttribute('position', pos);
    g.setAttribute('normal', nor);
    g.applyMatrix4(m);
    const col = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const k = 1 + (this.rnd() - 0.5) * 2 * vary;
    const warm = 1 + (this.rnd() - 0.5) * vary * 0.5;
    const ou = this.rnd();
    const ov = this.rnd();
    const p = new THREE.Vector3();
    const q = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(pos, i);
      q.fromBufferAttribute(nor, i);
      const s = k * (0.86 + q.y * 0.14) * (shade ? shade(p, q) : 1);
      col[i * 3] = color.r * s * warm;
      col[i * 3 + 1] = color.g * s;
      col[i * 3 + 2] = color.b * s / warm;
      const side = Math.abs(nl[i * 3 + oa]) > Math.abs(nl[i * 3 + ob]) ? ob : oa;
      uv[i * 2] = local[i * 3 + axis] * this.uvScale + ou;
      uv[i * 2 + 1] = local[i * 3 + side] * this.uvScale + ov;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    this.parts.push(g);
  }

  merge(): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts, false)!;
    this.parts.forEach((p) => p.dispose());
    g.computeBoundingSphere();
    return g;
  }
}

export const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
let boxMold: THREE.BufferGeometry | null = null;
/** Rounded box, stretched from one shared mold: thousands are made while the world loads. */
export const rbox = (w: number, h: number, d: number, round = 0.04) => {
  boxMold ??= new RoundedBoxGeometry(1, 1, 1, 1, 0.25);
  const r = Math.min(round, w * 0.45, h * 0.45, d * 0.45);
  const nor = boxMold.attributes.normal.array;
  const src = boxMold.attributes.position.array;
  const pos = new Float32Array(src.length);
  const core = [w / 2 - r, h / 2 - r, d / 2 - r];
  for (let i = 0; i < pos.length; i++) pos[i] = Math.sign(src[i] - nor[i] * 0.25) * core[i % 3] + nor[i] * r;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(boxMold.attributes.uv.array), 2));
  return g;
};
