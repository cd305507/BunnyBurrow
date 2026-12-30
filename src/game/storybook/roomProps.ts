import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SoftBoxGeometry, SoftCylinderGeometry } from './softShapes';

import { GeoWriter, makeRng, writeFoliage } from './foliage';

/**
 * Hand-built furniture and set pieces, made of many small parts but merged into single meshes.
 * Colours carry the material: brown reads as wood, grey as stone and the rest as cloth or paint (see storybookFinish).
 */
export const WOOD = { dark: 0x6e3b1e, mid: 0x8f5229, warm: 0xb0703a, light: 0xc98f58 };
const CREAM = 0xf3e6cd;
const GOLD = 0xe2ab3c;
const IRON = 0x34363d;
const LEAF = [0x2f7d33, 0x3f9438, 0x5aa83c];
const SPINES = [0xb8443f, 0x2f7fae, 0x3f8f58, 0xd99a24, 0x7b5bb4, 0xcf7338, 0xe9dcbb, 0x1f5f6b];
const CLOTH = [0xc9524a, 0x2f8792, 0xe0a63a, 0x5c8f55, 0x8a5fa8, 0xe58a9b];

const T = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const plants = new Map<string, THREE.BufferGeometry>();
function plantShape(kind: 'bush' | 'trail' | 'fern' | 'tall'): THREE.BufferGeometry {
  const hit = plants.get(kind);
  if (hit) return hit;
  const w = new GeoWriter();
  const blobs: Array<[number, number, number, number, number, number]> =
    kind === 'trail' ? [[0, 0.1, 0, 0.2, 0.13, 0.18], [0.13, -0.14, 0.1, 0.1, 0.24, 0.09], [-0.12, -0.24, 0.11, 0.09, 0.34, 0.09]]
      : kind === 'tall' ? [[0, 0.35, 0, 0.26, 0.3, 0.26], [0.12, 0.8, 0.04, 0.24, 0.26, 0.24], [-0.1, 1.2, -0.03, 0.2, 0.24, 0.2]]
        : [[0, 0.2, 0, 0.25, 0.2, 0.25], [0.1, 0.33, 0, 0.15, 0.14, 0.15]];
  writeFoliage(w, blobs, { leaves: kind === 'tall' ? 170 : 90, leafSize: kind === 'fern' ? 0.17 : 0.125, seed: kind.length * 7, coreDetail: 0, droop: kind === 'bush' ? 0.3 : 0.8, coreShade: 0.5, coreFit: 0.82, simple: true });
  const g = w.build();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k);
  // Leaves show from both sides, with the same outward shading
  const back = g.clone();
  for (const k of ['position', 'normal', 'color']) {
    const a = back.attributes[k].array as Float32Array;
    for (let i = 0; i < a.length; i += 9) for (let q = 0; q < 3; q++) [a[i + 3 + q], a[i + 6 + q]] = [a[i + 6 + q], a[i + 3 + q]];
  }
  const both = mergeGeometries([g, back], false)!;
  plants.set(kind, both);
  return both;
}

/** Collects coloured parts. Everything is placed relative to `base`. */
export class Props {
  solid: THREE.BufferGeometry[] = [];
  glow: THREE.BufferGeometry[] = [];
  panes: THREE.BufferGeometry[] = [];
  base = new THREE.Matrix4();
  /** Height of the floor in local space, for grounding shade. */
  floor = 0;
  rnd: () => number;
  private c = new THREE.Color();
  constructor(seed = 1) {
    this.rnd = makeRng(seed);
  }

  pick<A>(list: A[]): A {
    return list[Math.floor(this.rnd() * list.length)];
  }

  add(raw: THREE.BufferGeometry, hex: number, m: THREE.Matrix4, list = this.solid, vary = 0.09) {
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(m);
    // Soft shadow where things meet the floor
    const py = g.attributes.position as THREE.BufferAttribute;
    const lift = Float32Array.from({ length: py.count }, (_, i) => 0.6 + 0.4 * Math.min(1, Math.max(0, (py.getY(i) - this.floor) / 0.5)));
    g.applyMatrix4(this.base);
    this.c.setHex(hex).multiplyScalar(1 + (this.rnd() - 0.5) * 2 * vary);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const flat = list !== this.solid;
    for (let i = 0; i < n; i++) {
      const k = flat ? 1 : lift[i];
      col.set([this.c.r * k, this.c.g * k, this.c.b * k], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    list.push(g);
    raw.dispose();
  }

  box(w: number, h: number, d: number, hex: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    this.add(new SoftBoxGeometry(w, h, d), hex, T(x, y, z, rx, ry, rz));
  }
  cyl(rt: number, rb: number, h: number, hex: number, x: number, y: number, z: number, seg = 12, rx = 0, ry = 0, rz = 0) {
    this.add(new SoftCylinderGeometry(rt, rb, h, seg), hex, T(x, y, z, rx, ry, rz));
  }
  ball(r: number, hex: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 12) {
    this.add(new THREE.SphereGeometry(r, seg, Math.max(6, Math.round(seg * 0.7))), hex, T(x, y, z, 0, 0, 0, sx, sy, sz));
  }
  ring(r: number, t: number, hex: number, x: number, y: number, z: number, rx = 0, ry = 0, seg = 22, arc = Math.PI * 2) {
    this.add(new THREE.TorusGeometry(r, t, 7, seg, arc), hex, T(x, y, z, rx, ry));
  }
  light(raw: THREE.BufferGeometry, hex: number, m: THREE.Matrix4) {
    this.add(raw, hex, m, this.glow, 0);
  }
  plant(kind: 'bush' | 'trail' | 'fern' | 'tall', x: number, y: number, z: number, s = 1) {
    const g = plantShape(kind).clone();
    const m = T(x, y, z, 0, kind === 'trail' ? (this.rnd() - 0.5) * 0.7 : this.rnd() * 6.3, 0, s);
    g.applyMatrix4(m).applyMatrix4(this.base);
    this.c.setHex(this.pick(LEAF));
    const col = g.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * this.c.r * 1.2, col.getY(i) * this.c.g * 1.2, col.getZ(i) * this.c.b * 1.2);
    this.solid.push(g);
  }
  pot(x: number, y: number, z: number, s = 1, kind: 'bush' | 'trail' | 'fern' = 'bush') {
    const hex = this.pick([0xc4694a, 0xe9e0cf, 0x4f86a6, 0xd9a13a]);
    this.cyl(0.15 * s, 0.105 * s, 0.22 * s, hex, x, y + 0.11 * s, z, 14);
    this.cyl(0.17 * s, 0.165 * s, 0.05 * s, hex, x, y + 0.22 * s, z, 14);
    this.plant(kind, x, y + 0.24 * s, z, s);
  }
  flowers(x: number, y: number, z: number, s = 1) {
    const hex = this.pick([0x8fc3d6, 0xf0e4cf, 0xe49aa6]);
    this.cyl(0.06 * s, 0.1 * s, 0.2 * s, hex, x, y + 0.1 * s, z, 12);
    this.ball(0.105 * s, hex, x, y + 0.09 * s, z, 1, 0.8, 1);
    const tone = this.pick([0xf26d8f, 0xffcf4a, 0xffffff, 0xb59bf0]);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05;
      const r = i ? 0.11 * s : 0;
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      const py = y + (0.36 + (i % 3) * 0.045) * s;
      this.add(new THREE.CylinderGeometry(0.008 * s, 0.008 * s, 0.22 * s, 4), 0x3f8a36, T(px * 0.5 + x * 0.5, py - 0.11 * s, pz * 0.5 + z * 0.5));
      this.add(new THREE.IcosahedronGeometry(0.052 * s, 0), tone, T(px, py, pz, i, i, 0, 1, 0.7, 1));
      this.add(new THREE.IcosahedronGeometry(0.022 * s, 0), 0xf0b030, T(px, py + 0.032 * s, pz));
    }
  }
  books(x0: number, x1: number, y: number, z: number, hMax: number, d = 0.22) {
    let x = x0;
    while (x < x1 - 0.05) {
      const t = 0.045 + this.rnd() * 0.045;
      const h = hMax * (0.68 + this.rnd() * 0.3);
      const hex = this.pick(SPINES);
      const tilt = this.rnd() > 0.9 ? -0.16 : 0;
      this.add(new THREE.BoxGeometry(t, h, d), hex, T(x + t / 2, y + h / 2, z, 0, 0, tilt));
      if (t > 0.06) this.add(new THREE.BoxGeometry(t * 1.03, 0.014, d * 1.02), GOLD, T(x + t / 2, y + h * 0.78, z, 0, 0, tilt));
      x += t + 0.006 + (tilt ? 0.05 : 0);
    }
  }
  jar(x: number, y: number, z: number, s = 1) {
    const hex = this.pick([0xc9453f, 0xe3a02c, 0x5f8f45, 0x8d5bb0, 0xe8d9b4, 0xcf7a3a]);
    this.cyl(0.075 * s, 0.08 * s, 0.17 * s, hex, x, y + 0.085 * s, z, 12);
    this.cyl(0.082 * s, 0.082 * s, 0.04 * s, this.pick([0xe9e0cf, GOLD, 0xb0703a]), x, y + 0.19 * s, z, 12);
    this.box(0.07 * s, 0.065 * s, 0.01, CREAM, x, y + 0.09 * s, z + 0.079 * s);
  }
  cup(x: number, y: number, z: number) {
    const hex = this.pick([0xf3ead8, 0x7fb3c4, 0xe59a86, 0xe7c15a]);
    this.cyl(0.062, 0.045, 0.085, hex, x, y + 0.043, z, 12);
    this.ring(0.03, 0.009, hex, x + 0.07, y + 0.045, z, 0, 0, 10);
  }
  lantern(x: number, y: number, z: number, s = 1) {
    this.cyl(0.1 * s, 0.12 * s, 0.045 * s, IRON, x, y + 0.02 * s, z, 6);
    this.light(new THREE.CylinderGeometry(0.075 * s, 0.075 * s, 0.2 * s, 8), 0xffdf96, T(x, y + 0.14 * s, z));
    for (let i = 0; i < 6; i++) this.add(new THREE.BoxGeometry(0.012 * s, 0.22 * s, 0.012 * s), IRON, T(x + Math.cos(i * 1.047) * 0.088 * s, y + 0.14 * s, z + Math.sin(i * 1.047) * 0.088 * s));
    this.add(new THREE.ConeGeometry(0.135 * s, 0.1 * s, 6), IRON, T(x, y + 0.3 * s, z));
    this.ring(0.04 * s, 0.009 * s, IRON, x, y + 0.38 * s, z, 0, 0, 10);
  }
  lamp(x: number, y: number, z: number, s = 1) {
    this.cyl(0.075 * s, 0.1 * s, 0.04 * s, GOLD, x, y + 0.02 * s, z, 14);
    this.ball(0.085 * s, this.pick([0x3f8f92, 0xd0685a, 0xf0e4cf]), x, y + 0.13 * s, z, 1, 1.15, 1);
    this.cyl(0.014 * s, 0.014 * s, 0.14 * s, GOLD, x, y + 0.27 * s, z, 8);
    this.light(new THREE.CylinderGeometry(0.1 * s, 0.17 * s, 0.19 * s, 16), 0xffe3a6, T(x, y + 0.42 * s, z));
    this.ring(0.172 * s, 0.011 * s, GOLD, x, y + 0.326 * s, z, Math.PI / 2);
    this.ring(0.102 * s, 0.009 * s, GOLD, x, y + 0.514 * s, z, Math.PI / 2);
  }
  /** Something small and charming for a shelf or tabletop. */
  trinket(x: number, y: number, z: number, room = 0.3) {
    const r = this.rnd();
    if (r < 0.2) this.pot(x, y, z, 0.72, 'bush');
    else if (r < 0.34) this.jar(x, y, z);
    else if (r < 0.46) this.flowers(x, y, z, 0.75);
    else if (r < 0.56) {
      // Snow globe
      this.cyl(0.075, 0.09, 0.05, WOOD.dark, x, y + 0.025, z, 14);
      this.ball(0.085, 0xcfe8f2, x, y + 0.12, z);
      this.add(new THREE.ConeGeometry(0.035, 0.08, 6), 0x3b8f4a, T(x, y + 0.13, z + 0.06));
    } else if (r < 0.66) {
      // Little bunny figurine
      const h = this.pick([0xf3ead8, 0xc98a4c, 0xb9b3ad]);
      this.ball(0.06, h, x, y + 0.055, z);
      this.ball(0.045, h, x, y + 0.135, z + 0.012);
      for (const s of [-1, 1]) this.ball(0.014, h, x + s * 0.018, y + 0.2, z, 1, 3, 0.8, 8);
    } else if (r < 0.76) {
      // Framed picture
      this.box(0.18, 0.22, 0.025, this.pick([GOLD, WOOD.mid]), x, y + 0.12, z, -0.16);
      this.box(0.135, 0.17, 0.028, this.pick([0x9fd0e0, 0xf2d9a8, 0xe9a9a0]), x, y + 0.12, z + 0.002, -0.16);
    } else if (r < 0.88) {
      this.cyl(0.05, 0.055, 0.02, GOLD, x, y + 0.01, z, 12);
      this.cyl(0.024, 0.026, 0.14, CREAM, x, y + 0.09, z, 10);
      this.light(new THREE.SphereGeometry(0.018, 8, 6), 0xffd27a, T(x, y + 0.185, z, 0, 0, 0, 1, 1.7, 1));
    } else if (room > 0.24) this.books(x - 0.12, x + 0.12, y, z, 0.24, 0.17);
    else this.cup(x, y, z);
  }
  knob(x: number, y: number, z: number) {
    this.add(new THREE.SphereGeometry(0.026, 8, 6), GOLD, T(x, y, z));
  }
  /** Framed panel front, with a knob. */
  panel(w: number, h: number, hex: number, x: number, y: number, z: number, knobX = 0) {
    this.box(w, h, 0.045, hex, x, y, z);
    this.box(w * 0.74, h * 0.66, 0.03, this.shade(hex, 0.84), x, y, z + 0.018);
    this.knob(x + knobX, y, z + 0.05);
  }
  shade(hex: number, k: number) {
    return new THREE.Color().setHex(hex).multiplyScalar(k).getHex();
  }
}

// ------------------------------------------------------------------- Wall pieces
// Local space: x runs along the wall, y is up, z comes out from the wall (0 is the wall itself).
export interface Piece { w: number; d: number; band: 'low' | 'high' | 'full'; build: (p: Props, tone: RoomTone) => void }
export interface RoomTone { wood: number; accent: number; accent2: number; night?: boolean }

const piece = (w: number, d: number, band: Piece['band'], build: Piece['build']): Piece => ({ w, d, band, build });

function legs(p: Props, w: number, d: number, h: number, hex: number, z: number) {
  for (const x of [-1, 1]) for (const q of [-1, 1]) p.cyl(0.045, 0.028, h, hex, x * (w / 2 - 0.07), h / 2, z + q * (d / 2 - 0.07), 8);
}
function frame(p: Props, w: number, h: number, hex: number, x: number, y: number, z: number, t = 0.07) {
  for (const s of [-1, 1]) {
    p.box(t, h + t, 0.06, hex, x + (s * w) / 2, y, z);
    p.box(w + t, t, 0.06, hex, x, y + (s * h) / 2, z);
  }
}
/** A small painted landscape, portrait or pattern. */
function picture(p: Props, w: number, h: number, x: number, y: number, z: number) {
  const k = Math.floor(p.rnd() * 4);
  const sky = p.pick([0x9fd3ea, 0xf4d6a0, 0xe7b5b0]);
  p.box(w, h, 0.03, sky, x, y, z);
  if (k < 2) {
    p.add(new THREE.CircleGeometry(h * 0.1, 14), 0xfff2c0, T(x + w * 0.24, y + h * 0.22, z + 0.018));
    p.add(new THREE.CircleGeometry(w * 0.42, 20, 0, Math.PI), 0x7fae6a, T(x - w * 0.08, y - h * 0.48, z + 0.018, 0, 0, 0, 1, 0.75, 1));
    p.add(new THREE.CircleGeometry(w * 0.3, 20, 0, Math.PI), 0x4f8f4a, T(x + w * 0.19, y - h * 0.48, z + 0.02, 0, 0, 0, 1, 0.75, 1));
  } else if (k === 2) {
    p.ball(h * 0.2, 0xd99a5a, x, y - h * 0.1, z + 0.01, 1, 1, 0.16);
    for (const s of [-1, 1]) p.ball(h * 0.06, 0xd99a5a, x + s * h * 0.08, y + h * 0.2, z + 0.01, 1, 2.6, 0.3, 8);
  } else for (let i = 0; i < 5; i++) p.add(new THREE.CircleGeometry(h * 0.085, 7), p.pick(CLOTH), T(x + (i - 2) * w * 0.16, y + Math.sin(i * 2) * h * 0.18, z + 0.018));
}
const tabletop = (p: Props, w: number, y: number, z: number, n: number) => {
  for (let i = 0; i < n; i++) p.trinket(-w / 2 + ((i + 0.5) / n) * w + (p.rnd() - 0.5) * 0.06, y, z + (p.rnd() - 0.5) * 0.08, w / n);
};

export const PIECES: Record<string, Piece> = {
  bookcase: piece(1.9, 0.48, 'full', (p, t) => {
    const H = 2.7;
    p.box(1.9, 0.14, 0.48, t.wood, 0, 0.07, 0.25);
    p.box(1.8, H - 0.2, 0.05, p.shade(t.wood, 0.55), 0, H / 2, 0.06);
    for (const s of [-1, 1]) {
      p.box(0.09, H - 0.14, 0.42, t.wood, s * 0.87, H / 2, 0.24);
      p.cyl(0.05, 0.05, H - 0.5, WOOD.light, s * 0.87, H / 2, 0.45, 10);
    }
    p.box(2.0, 0.1, 0.52, t.wood, 0, H - 0.06, 0.26);
    p.box(2.08, 0.07, 0.56, WOOD.light, 0, H + 0.02, 0.28);
    for (let r = 0; r < 5; r++) {
      const y = 0.18 + r * 0.49;
      p.box(1.7, 0.05, 0.38, WOOD.warm, 0, y, 0.24);
      const gap = -0.55 + p.rnd() * 1.1;
      p.books(-0.8, gap - 0.14, y + 0.03, 0.25, 0.37);
      p.trinket(gap, y + 0.03, 0.27, 0.26);
      p.books(gap + 0.14, 0.8, y + 0.03, 0.25, 0.37);
    }
    p.pot(-0.55, H + 0.06, 0.28, 0.95, 'trail');
    p.books(0.1, 0.5, H + 0.06, 0.28, 0.3);
  }),
  dresser: piece(1.7, 0.52, 'full', (p, t) => {
    p.box(1.6, 0.8, 0.46, t.wood, 0, 0.52, 0.26);
    p.box(1.74, 0.07, 0.54, WOOD.light, 0, 0.96, 0.28);
    legs(p, 1.6, 0.44, 0.14, WOOD.dark, 0.26);
    for (const y of [0.78, 0.52, 0.26]) for (const s of [-1, 1]) p.panel(0.72, 0.21, p.shade(t.wood, 1.18), s * 0.39, y, 0.49);
    p.box(0.95, 0.012, 0.44, t.accent, 0, 1.0, 0.29);
    p.lamp(-0.56, 1.0, 0.27);
    tabletop(p, 0.9, 1.0, 0.28, 3);
    p.flowers(0.62, 1.0, 0.27);
    frame(p, 0.8, 0.95, GOLD, 0.05, 1.98, 0.04, 0.08);
    p.box(0.76, 0.91, 0.02, 0xcfe2e6, 0.05, 1.98, 0.03);
  }),
  hutch: piece(1.9, 0.54, 'full', (p, t) => {
    p.box(1.8, 0.84, 0.48, t.wood, 0, 0.5, 0.27);
    p.box(1.94, 0.07, 0.56, WOOD.light, 0, 0.96, 0.29);
    for (const s of [-1, 0, 1]) p.panel(0.54, 0.62, t.accent2, s * 0.59, 0.46, 0.51, s === 0 ? 0 : -s * 0.18);
    p.box(1.8, 1.5, 0.05, p.shade(t.wood, 0.62), 0, 1.75, 0.05);
    for (const s of [-1, 1]) p.box(0.07, 1.5, 0.3, t.wood, s * 0.88, 1.75, 0.17);
    for (const y of [1.42, 1.9]) p.box(1.72, 0.045, 0.28, WOOD.warm, 0, y, 0.17);
    p.box(2.0, 0.1, 0.38, WOOD.light, 0, 2.54, 0.2);
    for (let i = 0; i < 5; i++) {
      const c = p.pick([0xf3ead8, 0x8fc0cf, 0xe8a08e, 0xf0cf6a]);
      p.cyl(0.17, 0.12, 0.03, c, -0.68 + i * 0.34, 2.13, 0.12, 18, Math.PI / 2 - 0.12);
      p.ring(0.1, 0.008, t.accent, -0.68 + i * 0.34, 2.13, 0.14, -0.12, 0, 16);
      p.cup(-0.68 + i * 0.34, 1.45, 0.2);
    }
    tabletop(p, 1.6, 1.0, 0.3, 5);
  }),
  clock: piece(0.8, 0.42, 'full', (p, t) => {
    p.box(0.66, 0.34, 0.38, t.wood, 0, 0.17, 0.21);
    p.box(0.48, 1.3, 0.3, t.wood, 0, 0.95, 0.18);
    p.box(0.32, 1.02, 0.02, 0x2b1c14, 0, 0.95, 0.335);
    p.cyl(0.012, 0.012, 0.66, GOLD, 0, 1.05, 0.35, 6);
    p.cyl(0.1, 0.1, 0.03, GOLD, 0, 0.7, 0.355, 18, Math.PI / 2);
    p.box(0.68, 0.72, 0.38, t.wood, 0, 1.95, 0.21);
    p.cyl(0.26, 0.26, 0.03, 0xfbf3df, 0, 1.95, 0.405, 26, Math.PI / 2);
    p.ring(0.27, 0.025, GOLD, 0, 1.95, 0.41);
    for (let i = 0; i < 12; i++) p.add(new THREE.BoxGeometry(0.014, 0.045, 0.01), 0x3a2a22, T(Math.sin(i * 0.5236) * 0.2, 1.95 + Math.cos(i * 0.5236) * 0.2, 0.425, 0, 0, -i * 0.5236));
    p.add(new THREE.BoxGeometry(0.018, 0.13, 0.01), 0x2b1c14, T(0.035, 1.99, 0.43, 0, 0, -0.7));
    p.add(new THREE.BoxGeometry(0.013, 0.18, 0.01), 0x2b1c14, T(-0.05, 2.02, 0.43, 0, 0, 0.6));
    p.box(0.8, 0.08, 0.44, WOOD.light, 0, 2.34, 0.22);
    for (const s of [-1, 1]) p.box(0.42, 0.07, 0.3, t.wood, s * 0.17, 2.49, 0.2, 0, 0, s * -0.6);
    p.ball(0.06, GOLD, 0, 2.66, 0.22);
  }),
  plantstand: piece(0.95, 0.8, 'low', (p) => {
    p.cyl(0.33, 0.24, 0.46, p.pick([0xc4694a, 0x4f86a6, 0xe9e0cf]), 0, 0.23, 0.44, 20);
    p.ring(0.33, 0.035, 0xe9e0cf, 0, 0.44, 0.44, Math.PI / 2);
    p.cyl(0.29, 0.29, 0.02, 0x4a2e1c, 0, 0.45, 0.44, 16);
    p.plant('tall', 0, 0.36, 0.44, 1.35);
  }),
  armchair: piece(1.35, 1.15, 'low', (p, t) => {
    const c = t.accent;
    legs(p, 1.05, 0.85, 0.2, WOOD.dark, 0.6);
    p.box(1.16, 0.26, 0.92, p.shade(c, 0.86), 0, 0.3, 0.6);
    p.box(0.8, 0.2, 0.78, c, 0, 0.5, 0.66);
    p.box(1.04, 0.86, 0.24, c, 0, 0.86, 0.22, -0.12);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) p.add(new THREE.SphereGeometry(0.022, 8, 6), GOLD, T(-0.28 + i * 0.28, 0.8 + j * 0.24, 0.37 - j * 0.03));
    for (const s of [-1, 1]) {
      p.box(0.2, 0.44, 0.86, c, s * 0.53, 0.54, 0.6);
      p.cyl(0.13, 0.13, 0.88, c, s * 0.55, 0.77, 0.6, 14, Math.PI / 2);
      p.ring(0.08, 0.012, GOLD, s * 0.55, 0.77, 1.04, 0, 0, 14);
    }
    p.box(0.4, 0.38, 0.14, t.accent2, 0.1, 0.78, 0.44, -0.25, 0, 0.12);
    p.box(0.5, 0.03, 0.6, p.pick([0xf0dfb8, 0xe6b04a]), -0.38, 0.93, 0.6, 0, 0, 0.1);
  }),
  sidetable: piece(0.8, 0.7, 'low', (p) => {
    p.cyl(0.33, 0.33, 0.05, WOOD.warm, 0, 0.64, 0.38, 22);
    p.cyl(0.045, 0.06, 0.6, WOOD.dark, 0, 0.33, 0.38, 10);
    for (let i = 0; i < 3; i++) p.box(0.3, 0.05, 0.06, WOOD.dark, Math.cos(i * 2.09) * 0.13, 0.05, 0.38 + Math.sin(i * 2.09) * 0.13, 0, -i * 2.09, 0);
    p.lamp(-0.08, 0.665, 0.34, 1.1);
    p.cup(0.17, 0.665, 0.46);
    p.books(0.02, 0.18, 0.665, 0.25, 0.14, 0.14);
  }),
  barrels: piece(1.6, 0.85, 'low', (p) => {
    for (const [x, y, z] of [[-0.42, 0.42, 0.44], [0.42, 0.42, 0.44]]) {
      p.cyl(0.27, 0.27, 0.8, WOOD.mid, x, y, z, 16);
      p.ball(0.34, WOOD.mid, x, y, z, 1, 1.0, 1, 18);
      for (const dy of [-0.26, 0, 0.26]) p.ring(dy ? 0.305 : 0.345, 0.018, IRON, x, y + dy, z, Math.PI / 2, 0, 20);
      p.cyl(0.25, 0.25, 0.03, WOOD.light, x, y + 0.4, z, 16);
    }
    p.pot(-0.42, 0.83, 0.44, 0.9, 'fern');
    p.lantern(0.42, 0.83, 0.44, 0.95);
  }),
  crates: piece(1.7, 0.85, 'low', (p) => {
    const crate = (x: number, y: number, z: number, s: number, hex: number[]) => {
      for (const q of [-1, 1]) for (let r = 0; r < 3; r++) {
        p.box(s, s * 0.17, 0.04, WOOD.warm, x, y + s * (0.12 + r * 0.22), z + q * s * 0.36);
        p.box(0.04, s * 0.17, s * 0.7, WOOD.warm, x + q * s * 0.48, y + s * (0.12 + r * 0.22), z);
      }
      for (const a of [-1, 1]) for (const b of [-1, 1]) p.box(0.06, s * 0.66, 0.06, WOOD.dark, x + a * s * 0.46, y + s * 0.33, z + b * s * 0.34);
      p.box(s * 0.92, 0.03, s * 0.68, 0x5a3a22, x, y + s * 0.42, z);
      for (let i = 0; i < 13; i++) p.ball(s * 0.115, p.pick(hex), x + (p.rnd() - 0.5) * s * 0.7, y + s * (0.5 + p.rnd() * 0.1), z + (p.rnd() - 0.5) * s * 0.46, 1, 0.95, 1, 9);
    };
    crate(-0.4, 0, 0.42, 0.78, [0xc93a34, 0xd95a3a, 0x9fbf4a]);
    crate(0.45, 0, 0.42, 0.72, [0xe88a2a, 0xe0782a]);
    crate(-0.02, 0.62, 0.4, 0.62, [0x7a4fa0, 0x5b3a88]);
  }),
  baskets: piece(1.2, 0.75, 'low', (p) => {
    for (const [x, r, h] of [[-0.26, 0.3, 0.4], [0.36, 0.22, 0.28]]) {
      for (let k = 0; k < 6; k++) p.ring(r * (0.86 + k * 0.03), 0.036, k % 2 ? 0xb98a4c : 0xa3743a, x, 0.04 + (k / 5) * h, 0.4, Math.PI / 2, 0, 18);
      p.cyl(r * 0.92, r * 0.8, h, 0x94672f, x, h / 2, 0.4, 16);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        const c = p.pick(CLOTH);
        const bx = x + Math.cos(a) * r * 0.5;
        const bz = 0.4 + Math.sin(a) * r * 0.5;
        p.ball(r * 0.36, c, bx, h + 0.06, bz, 1, 1, 1, 12);
        p.ring(r * 0.345, 0.012, p.shade(c, 1.25), bx, h + 0.06, bz, a, a * 0.7, 14);
      }
    }
    for (const s of [-0.1, 0.1]) p.cyl(0.012, 0.012, 0.6, WOOD.light, -0.26 + s, 0.62, 0.42, 6, 0.3, 0, s * 3);
  }),
  bench: piece(1.7, 0.6, 'full', (p, t) => {
    p.box(1.6, 0.08, 0.46, WOOD.light, 0, 0.48, 0.3);
    legs(p, 1.55, 0.42, 0.46, WOOD.dark, 0.3);
    p.box(1.45, 0.1, 0.42, t.accent, 0, 0.565, 0.3);
    p.box(1.5, 0.045, 0.4, WOOD.warm, 0, 0.14, 0.3);
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) p.ball(0.075, CLOTH[(i * 2) % 6], -0.5 + i * 0.5 + s * 0.075, 0.21, 0.32, 0.75, 0.65, 1.6, 10);
    p.box(1.6, 0.14, 0.05, t.wood, 0, 1.78, 0.04);
    for (let i = 0; i < 5; i++) {
      const x = -0.64 + i * 0.32;
      p.cyl(0.02, 0.026, 0.13, GOLD, x, 1.78, 0.12, 8, Math.PI / 2);
      if (i % 2 === 0) {
        const c = CLOTH[(i + 1) % 6];
        p.box(0.27, 0.62, 0.1, c, x, 1.42, 0.12);
        p.box(0.07, 0.5, 0.09, p.shade(c, 0.85), x - 0.16, 1.4, 0.12, 0, 0, -0.12);
        p.box(0.07, 0.5, 0.09, p.shade(c, 0.85), x + 0.16, 1.4, 0.12, 0, 0, 0.12);
      } else {
        p.cyl(0.2, 0.2, 0.02, 0xe6c26a, x, 1.7, 0.18, 18, Math.PI / 2 - 0.2);
        p.ball(0.11, 0xe6c26a, x, 1.7, 0.2, 1, 1, 0.8);
        p.ring(0.112, 0.016, t.accent, x, 1.7, 0.21, -0.2);
      }
    }
  }),
  wardrobe: piece(1.6, 0.68, 'full', (p, t) => {
    p.box(1.5, 2.35, 0.6, t.wood, 0, 1.25, 0.33);
    p.box(1.64, 0.1, 0.7, WOOD.light, 0, 2.46, 0.36);
    p.box(1.6, 0.12, 0.66, WOOD.dark, 0, 0.09, 0.34);
    for (const s of [-1, 1]) {
      p.box(0.68, 1.58, 0.05, p.shade(t.wood, 1.2), s * 0.36, 1.56, 0.64);
      for (const y of [1.92, 1.2]) p.box(0.48, 0.58, 0.03, t.accent2, s * 0.36, y, 0.665);
      p.add(new THREE.TorusGeometry(0.1, 0.014, 6, 16), CREAM, T(s * 0.36, 1.92, 0.685));
      p.knob(s * 0.07, 1.56, 0.69);
      p.panel(0.68, 0.36, p.shade(t.wood, 1.2), s * 0.36, 0.48, 0.64);
    }
    p.box(0.7, 0.24, 0.44, 0xa8763c, -0.3, 2.63, 0.34);
    p.box(0.05, 0.25, 0.45, 0x5f3a1e, -0.3, 2.63, 0.34);
    p.cyl(0.24, 0.24, 0.24, t.accent, 0.42, 2.63, 0.34, 18);
    p.cyl(0.25, 0.25, 0.06, CREAM, 0.42, 2.76, 0.34, 18);
  }),
  workbench: piece(2.2, 0.72, 'full', (p) => {
    p.box(2.1, 0.12, 0.64, WOOD.light, 0, 0.88, 0.36);
    legs(p, 2.05, 0.58, 0.84, WOOD.mid, 0.36);
    p.box(1.9, 0.05, 0.5, WOOD.warm, 0, 0.26, 0.36);
    for (const x of [-0.6, 0.1]) p.box(0.46, 0.3, 0.38, p.pick([0xb98a4c, 0x4f86a6, 0xc4694a]), x, 0.44, 0.36);
    p.box(2.0, 1.0, 0.05, 0xb98a55, 0, 1.75, 0.04);
    frame(p, 2.0, 1.0, WOOD.dark, 0, 1.75, 0.05);
    for (let i = 0; i < 6; i++) {
      const x = -0.82 + i * 0.33;
      p.cyl(0.02, 0.026, 0.34, p.pick([WOOD.mid, 0xc9453f, 0x2f7fae]), x, 1.6, 0.11, 8);
      if (i % 3 === 0) p.box(0.17, 0.08, 0.07, 0x8b9098, x, 1.82, 0.11);
      else if (i % 3 === 1) p.box(0.045, 0.24, 0.02, 0x9aa0a8, x, 1.88, 0.11);
      else p.ring(0.055, 0.02, 0x9aa0a8, x, 1.83, 0.11, 0, 0, 12, 4.6);
    }
    for (let i = 0; i < 6; i++) p.jar(-0.85 + i * 0.16, 0.94, 0.2, 0.85);
    p.box(0.3, 0.18, 0.2, 0xc9453f, 0.75, 1.03, 0.36);
    for (let i = 0; i < 8; i++) p.add(new THREE.TorusGeometry(0.03, 0.007, 5, 10, 4.5), WOOD.light, T(0.1 + p.rnd() * 0.5, 0.955, 0.36 + p.rnd() * 0.2, Math.PI / 2, 0, p.rnd() * 6));
    p.lamp(0.42, 0.94, 0.2, 0.9);
  }),
  easel: piece(1.3, 0.95, 'low', (p) => {
    for (const s of [-1, 1]) p.box(0.055, 1.75, 0.05, WOOD.warm, s * 0.3, 0.86, 0.46, -0.16, 0, s * -0.13);
    p.box(0.055, 1.6, 0.05, WOOD.warm, 0, 0.8, 0.14, 0.24);
    p.box(0.82, 0.05, 0.13, WOOD.mid, 0, 0.74, 0.54);
    p.box(0.86, 0.68, 0.04, CREAM, 0, 1.12, 0.47, -0.16);
    for (let i = 0; i < 9; i++) p.add(new THREE.CircleGeometry(0.05 + p.rnd() * 0.07, 9), p.pick([...CLOTH, 0x8fd0ea, 0x6fb35b]), T(-0.3 + p.rnd() * 0.6, 0.92 + p.rnd() * 0.42, 0.52 - p.rnd() * 0.001 - (0.1 * p.rnd()) * 0, -0.16));
    for (let i = 0; i < 4; i++) p.cyl(0.075, 0.075, 0.13, p.pick(CLOTH), 0.52 - (i % 2) * 0.18, 0.065, 0.3 + Math.floor(i / 2) * 0.2, 12);
  }),
  trophies: piece(1.8, 0.5, 'full', (p, t) => {
    p.box(1.7, 0.62, 0.44, t.wood, 0, 0.33, 0.24);
    for (const s of [-1, 1]) p.panel(0.74, 0.44, p.shade(t.wood, 1.2), s * 0.41, 0.33, 0.47, -s * 0.28);
    p.box(1.7, 1.7, 0.04, t.accent, 0, 1.5, 0.04);
    for (const s of [-1, 1]) p.box(0.08, 1.75, 0.4, t.wood, s * 0.83, 1.5, 0.22);
    p.box(1.86, 0.1, 0.48, WOOD.light, 0, 2.4, 0.24);
    for (const y of [0.67, 1.22, 1.78]) {
      p.box(1.6, 0.045, 0.36, WOOD.warm, 0, y, 0.22);
      for (let i = 0; i < 4; i++) {
        const x = -0.6 + i * 0.4;
        const c = p.pick([GOLD, GOLD, 0xb9bdc4, 0xc27a45]);
        p.box(0.16, 0.08, 0.16, WOOD.dark, x, y + 0.06, 0.24);
        p.cyl(0.018, 0.05, 0.09, c, x, y + 0.145, 0.24, 10);
        p.cyl(0.095, 0.04, 0.15, c, x, y + 0.265, 0.24, 14);
        for (const s of [-1, 1]) p.ring(0.042, 0.011, c, x + s * 0.105, y + 0.28, 0.24, 0, 0, 12);
      }
    }
  }),
  globe: piece(1.0, 0.85, 'low', (p) => {
    p.cyl(0.05, 0.07, 0.5, WOOD.dark, 0, 0.3, 0.44, 10);
    for (let i = 0; i < 3; i++) p.box(0.4, 0.06, 0.07, WOOD.dark, Math.cos(i * 2.09) * 0.17, 0.04, 0.44 + Math.sin(i * 2.09) * 0.17, 0, -i * 2.09, 0);
    p.ball(0.34, 0x2f8fc0, 0, 0.95, 0.44, 1, 1, 1, 20);
    for (let i = 0; i < 7; i++) p.ball(0.12, p.pick([0x5fa84c, 0xd9b45a]), Math.cos(i * 2.4) * 0.27, 0.95 + Math.sin(i * 1.7) * 0.2, 0.44 + Math.sin(i * 2.4) * 0.27, 1, 0.8, 1, 9);
    p.ring(0.4, 0.025, GOLD, 0, 0.95, 0.44, 0, 0.4, 28);
    p.ring(0.43, 0.035, WOOD.mid, 0, 0.93, 0.44, Math.PI / 2, 0, 28);
  }),
  logs: piece(1.5, 0.62, 'low', (p) => {
    for (const s of [-1, 1]) p.box(0.06, 0.95, 0.5, IRON, s * 0.7, 0.48, 0.32);
    p.box(1.42, 0.05, 0.5, IRON, 0, 0.05, 0.32);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r % 2); i++) {
      const x = -0.54 + i * 0.215 + (r % 2) * 0.11;
      p.cyl(0.1, 0.1, 0.5, WOOD.dark, x, 0.18 + r * 0.185, 0.32, 9, Math.PI / 2);
      p.cyl(0.075, 0.075, 0.51, 0xd9b07a, x, 0.18 + r * 0.185, 0.322, 9, Math.PI / 2);
    }
  }),
  pantry: piece(1.9, 0.46, 'full', (p, t) => {
    p.box(1.8, 2.3, 0.05, p.shade(t.wood, 0.6), 0, 1.2, 0.04);
    for (const s of [-1, 1]) p.box(0.08, 2.4, 0.4, t.wood, s * 0.88, 1.2, 0.22);
    p.box(1.96, 0.1, 0.46, WOOD.light, 0, 2.42, 0.24);
    for (let r = 0; r < 4; r++) {
      const y = 0.12 + r * 0.56;
      p.box(1.7, 0.05, 0.38, WOOD.warm, 0, y, 0.22);
      if (r === 0) for (const x of [-0.5, 0.05, 0.55]) {
        p.ball(0.22, 0xd9c39a, x, y + 0.2, 0.24, 1, 1.05, 0.8);
        p.ring(0.075, 0.026, 0xb98a4c, x, y + 0.42, 0.24, Math.PI / 2, 0, 12);
      } else for (let i = 0; i < 9; i++) (i + r) % 5 === 0 ? p.trinket(-0.72 + i * 0.18, y + 0.03, 0.24, 0.18) : p.jar(-0.72 + i * 0.18, y + 0.03, 0.24, 0.92 + p.rnd() * 0.3);
    }
  }),
  tub: piece(1.3, 0.7, 'full', (p, t) => {
    p.box(1.1, 0.78, 0.5, t.accent2, 0, 0.42, 0.28);
    for (const s of [-1, 1]) p.panel(0.46, 0.54, CREAM, s * 0.26, 0.4, 0.53, -s * 0.15);
    p.box(1.22, 0.07, 0.6, 0xf0ece4, 0, 0.84, 0.31);
    p.cyl(0.26, 0.18, 0.14, 0xf7f3ec, 0, 0.93, 0.31, 20);
    p.cyl(0.22, 0.22, 0.02, 0x9fdbe8, 0, 1.0, 0.31, 18);
    p.cyl(0.025, 0.03, 0.24, GOLD, 0, 1.0, 0.09, 10);
    p.cyl(0.02, 0.02, 0.16, GOLD, 0, 1.12, 0.16, 10, Math.PI / 2);
    p.ring(0.36, 0.04, GOLD, 0, 1.78, 0.05, 0, 0, 30);
    p.cyl(0.35, 0.35, 0.02, 0xd4e6ea, 0, 1.78, 0.04, 28, Math.PI / 2);
    p.jar(-0.46, 0.88, 0.24);
    for (let i = 0; i < 3; i++) p.cyl(0.075, 0.075, 0.34, CLOTH[i * 2 % 6], 0.44, 0.955 + i * 0.12, 0.3, 12, Math.PI / 2);
  }),
  toychest: piece(1.5, 0.75, 'low', (p, t) => {
    p.box(1.1, 0.5, 0.56, t.accent, 0, 0.27, 0.36);
    for (const y of [0.08, 0.46]) p.box(1.14, 0.07, 0.6, WOOD.light, 0, y, 0.36);
    p.box(1.14, 0.08, 0.56, t.accent, 0, 0.78, 0.12, -1.15);
    p.ball(0.15, 0xe9b83c, -0.33, 0.56, 0.36);
    p.ring(0.15, 0.02, 0xc9453f, -0.33, 0.56, 0.36, 0.5);
    p.ball(0.13, 0xb98a5a, 0.05, 0.62, 0.34);
    p.ball(0.095, 0xb98a5a, 0.05, 0.8, 0.36);
    for (const s of [-1, 1]) p.ball(0.036, 0xb98a5a, 0.05 + s * 0.07, 0.88, 0.35);
    for (let i = 0; i < 4; i++) p.box(0.13, 0.13, 0.13, CLOTH[i], 0.36 + (i % 2) * 0.14, 0.5 + Math.floor(i / 2) * 0.13, 0.36, 0, i * 0.4);
  }),

  // -------------------------------------------------------------- Hung on the wall
  window: piece(2.1, 0.3, 'high', (p, t) => {
    const y = 2.95;
    const pane = new THREE.PlaneGeometry(1.5, 1.5);
    pane.applyMatrix4(T(0, y, 0.035)).applyMatrix4(p.base);
    p.panes.push(pane.toNonIndexed());
    frame(p, 1.55, 1.55, t.wood, 0, y, 0.07, 0.13);
    p.box(0.06, 1.5, 0.05, t.wood, 0, y, 0.07);
    p.box(1.5, 0.06, 0.05, t.wood, 0, y + 0.1, 0.07);
    p.box(1.9, 0.09, 0.3, WOOD.light, 0, y - 0.87, 0.16);
    p.cyl(0.026, 0.026, 2.1, GOLD, 0, y + 0.98, 0.15, 8, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) {
      p.ball(0.05, GOLD, s * 1.06, y + 0.98, 0.15);
      for (let k = 0; k < 5; k++) p.cyl(0.055, 0.07, 0.98, k % 2 ? p.shade(t.accent, 0.88) : t.accent, s * (0.98 - k * 0.075), y + 0.44, 0.15, 8, 0, 0, s * (k * 0.05));
      for (let k = 0; k < 5; k++) p.cyl(0.05, 0.075, 0.72, k % 2 ? p.shade(t.accent, 0.88) : t.accent, s * (0.98 - k * 0.055), y - 0.42, 0.15, 8);
      p.ring(0.1, 0.022, GOLD, s * 0.9, y - 0.04, 0.16, Math.PI / 2, 0, 12);
    }
    p.pot(-0.45, y - 0.83, 0.18, 0.85, 'bush');
    p.pot(0.42, y - 0.83, 0.18, 0.8, 'trail');
  }),
  pictures: piece(1.8, 0.1, 'high', (p, t) => {
    for (const [x, y, w, h] of [[-0.42, 2.75, 0.78, 0.6], [0.4, 2.98, 0.5, 0.62], [0.42, 2.36, 0.56, 0.4], [-0.46, 3.28, 0.44, 0.34]]) {
      picture(p, w, h, x, y, 0.04);
      frame(p, w, h, p.pick([GOLD, t.wood, WOOD.light]), x, y, 0.05, 0.06);
    }
  }),
  shelf: piece(1.8, 0.34, 'high', (p, t) => {
    for (const y of [2.35, 2.92]) {
      p.box(1.7, 0.06, 0.3, WOOD.light, 0, y, 0.17);
      for (const s of [-1, 1]) {
        p.box(0.05, 0.22, 0.05, t.wood, s * 0.65, y - 0.13, 0.05);
        p.box(0.05, 0.05, 0.24, t.wood, s * 0.65, y - 0.12, 0.13, -0.7);
      }
    }
    p.books(-0.78, -0.25, 2.38, 0.17, 0.32);
    p.trinket(-0.08, 2.38, 0.18);
    p.trinket(0.2, 2.38, 0.18);
    p.books(0.4, 0.76, 2.38, 0.17, 0.3);
    p.pot(-0.6, 2.95, 0.18, 0.85, 'trail');
    p.trinket(-0.2, 2.95, 0.18);
    p.trinket(0.12, 2.95, 0.18);
    p.pot(0.58, 2.95, 0.18, 0.8, 'trail');
  }),
  sconce: piece(0.6, 0.35, 'high', (p) => {
    p.cyl(0.12, 0.12, 0.05, WOOD.dark, 0, 2.5, 0.04, 14, Math.PI / 2);
    p.box(0.05, 0.05, 0.28, IRON, 0, 2.56, 0.16);
    p.lantern(0, 2.12, 0.28, 1.05);
  }),
  hanging: piece(0.8, 0.5, 'high', (p) => {
    p.box(0.05, 0.05, 0.42, WOOD.dark, 0, 3.5, 0.22);
    for (let i = 0; i < 3; i++) p.cyl(0.007, 0.007, 0.62, 0xd9c39a, Math.cos(i * 2.09) * 0.07, 3.2, 0.38 + Math.sin(i * 2.09) * 0.07, 4, Math.sin(i * 2.09) * -0.12, 0, Math.cos(i * 2.09) * 0.12);
    p.pot(0, 2.72, 0.38, 1.15, 'trail');
  }),
  banner: piece(0.95, 0.1, 'high', (p, t) => {
    p.cyl(0.03, 0.03, 0.95, GOLD, 0, 3.45, 0.08, 8, 0, 0, Math.PI / 2);
    p.box(0.74, 1.25, 0.03, t.accent, 0, 2.8, 0.06);
    for (const s of [-1, 1]) p.box(0.07, 1.25, 0.035, GOLD, s * 0.31, 2.8, 0.062);
    for (let i = 0; i < 9; i++) p.cyl(0.012, 0.018, 0.13, GOLD, -0.34 + i * 0.085, 2.12, 0.06, 5);
    p.ball(0.15, CREAM, 0, 2.78, 0.07, 1, 1, 0.16);
    for (const s of [-1, 1]) p.ball(0.05, CREAM, s * 0.07, 3.0, 0.07, 1, 2.8, 0.3, 8);
  }),
  wreath: piece(1.0, 0.2, 'high', (p, t) => {
    for (let i = 0; i < 9; i++) p.plant('bush', Math.cos(i * 0.698) * 0.3, 2.72 + Math.sin(i * 0.698) * 0.3, 0.07, 0.4);
    for (let i = 0; i < 7; i++) p.ball(0.045, p.pick([0xd9423f, GOLD, 0xf3ead8]), Math.cos(i * 0.9) * 0.33, 2.76 + Math.sin(i * 0.9) * 0.33, 0.18, 1, 1, 1, 8);
    for (const s of [-1, 1]) p.ball(0.1, t.accent, s * 0.1, 2.46, 0.18, 1.2, 0.7, 0.5);
    p.ball(0.05, t.accent, 0, 2.46, 0.2);
  }),
  herbs: piece(1.8, 0.25, 'high', (p) => {
    p.cyl(0.03, 0.03, 1.8, WOOD.dark, 0, 3.05, 0.18, 8, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) p.box(0.06, 0.06, 0.2, WOOD.dark, s * 0.8, 3.05, 0.09);
    for (let i = 0; i < 7; i++) {
      const x = -0.72 + i * 0.24;
      p.cyl(0.01, 0.01, 0.16, 0xd9c39a, x, 2.95, 0.18, 4);
      if (i % 3 === 0) for (let k = 0; k < 5; k++) p.ball(0.045, 0xf3ead8, x + (k % 2 ? 0.035 : -0.035), 2.84 - k * 0.07, 0.19, 1, 1, 1, 8);
      else if (i % 3 === 1) p.plant('bush', x, 2.72, 0.18, 0.42);
      else for (let k = 0; k < 6; k++) p.add(new THREE.ConeGeometry(0.022, 0.15, 6), p.pick([0xd13a2c, 0xe0632c]), T(x + Math.cos(k) * 0.035, 2.82 - k * 0.03, 0.18 + Math.sin(k) * 0.035, Math.PI, 0, (k - 2.5) * 0.12));
    }
  }),
  pans: piece(1.7, 0.25, 'high', (p) => {
    p.box(1.6, 0.1, 0.05, WOOD.dark, 0, 3.0, 0.05);
    for (let i = 0; i < 5; i++) {
      const x = -0.62 + i * 0.31;
      const c = p.pick([0xc9743e, 0xc9743e, 0x4a4e57, 0x9aa0a8]);
      const r = 0.1 + (i % 3) * 0.025;
      p.cyl(0.012, 0.012, 0.08, GOLD, x, 3.0, 0.1, 6, Math.PI / 2);
      p.box(0.034, 0.3, 0.018, c, x, 2.82, 0.12);
      p.cyl(r, r * 0.85, 0.07, c, x, 2.62 - r * 0.4, 0.13, 18, Math.PI / 2);
      p.cyl(r * 0.8, r * 0.8, 0.012, p.shade(c, 0.6), x, 2.62 - r * 0.4, 0.17, 18, Math.PI / 2);
    }
  }),
  oars: piece(1.3, 0.12, 'high', (p, t) => {
    for (const s of [-1, 1]) {
      p.cyl(0.03, 0.03, 1.5, WOOD.light, 0, 2.8, 0.06 + s * 0.02, 8, 0, 0, s * 0.75);
      p.box(0.18, 0.46, 0.04, t.accent, s * -0.54, 2.22, 0.06 + s * 0.02, 0, 0, s * 0.75 * -1 + (s * 1.5));
    }
    p.ring(0.28, 0.06, 0xf3ead8, 0, 2.8, 0.13, 0, 0, 22);
    for (let i = 0; i < 4; i++) p.box(0.1, 0.15, 0.14, t.accent, Math.cos(i * 1.57 + 0.78) * 0.28, 2.8 + Math.sin(i * 1.57 + 0.78) * 0.28, 0.13, 0, 0, i * 1.57 + 0.78);
  }),
  starmap: piece(1.6, 0.1, 'high', (p) => {
    p.box(1.4, 1.05, 0.03, 0x1f2a63, 0, 2.85, 0.04);
    frame(p, 1.4, 1.05, GOLD, 0, 2.85, 0.05, 0.07);
    for (let i = 0; i < 16; i++) p.light(new THREE.CircleGeometry(0.014 + p.rnd() * 0.018, 6), 0xfff2c4, T(-0.6 + p.rnd() * 1.2, 2.42 + p.rnd() * 0.86, 0.06));
    for (const r of [0.18, 0.3, 0.42]) p.ring(r, 0.006, 0xb9c3f0, 0.05, 2.85, 0.06, 0, 0, 30);
  }),
};

// ------------------------------------------------------------------- Free-standing furniture
/** Detailed furniture with the same size and centre as the plain box it replaces. */
export type FurnitureStyle = 'counter' | 'desk' | 'bookcase' | 'crate' | 'chest' | 'chair-seat' | 'chair-back' | 'bed' | 'headboard' | 'quilt' | 'hearth' | 'piano' | 'hay' | 'pillow';

export function furnitureGeometry(style: FurnitureStyle, w: number, h: number, d: number, accent = 0xc9524a): THREE.BufferGeometry {
  const p = new Props(Math.round(w * 100 + h * 10 + d));
  const y0 = -h / 2;
  p.floor = y0;
  const f = d / 2;
  if (style === 'counter' || style === 'desk') {
    const top = 0.1;
    const open = style === 'desk';
    p.box(w + 0.1, top, d + 0.08, WOOD.light, 0, h / 2 - top / 2, 0);
    p.box(w * 0.96, 0.08, d * 0.9, WOOD.dark, 0, y0 + 0.04, 0);
    const body = h - top - 0.08;
    const cy = y0 + 0.08 + body / 2;
    if (open) {
      for (const s of [-1, 1]) p.box(w * 0.3, body, d * 0.92, WOOD.mid, s * w * 0.33, cy, 0);
      p.box(w * 0.4, body * 0.24, d * 0.8, WOOD.mid, 0, h / 2 - top - body * 0.12, 0);
      p.box(w * 0.4, body * 0.8, 0.05, WOOD.dark, 0, cy, -d * 0.36);
    } else p.box(w * 0.94, body, d * 0.92, WOOD.mid, 0, cy, 0);
    const cols = open ? [-0.33, 0.33] : [-0.33, -0.11, 0.11, 0.33];
    const cw = open ? w * 0.25 : w * 0.2;
    for (const side of [1, -1]) for (const c of cols) {
      const m = p.base;
      p.base = side < 0 ? T(0, 0, 0, 0, Math.PI, 0) : m;
      p.panel(cw, body * 0.24, WOOD.warm, c * w, h / 2 - top - body * 0.17, f * 0.93);
      p.panel(cw, body * 0.54, WOOD.warm, c * w, y0 + 0.1 + body * 0.32, f * 0.93, cw * 0.32);
      p.base = m;
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) p.cyl(0.05, 0.05, body, WOOD.light, x * w * 0.475, cy, z * f * 0.93, 10);
  } else if (style === 'bookcase') {
    p.box(w, h, 0.06, WOOD.dark, 0, 0, -f + 0.05);
    for (const s of [-1, 1]) p.box(0.1, h, d * 0.94, WOOD.mid, s * (w / 2 - 0.05), 0, 0);
    p.box(w + 0.12, 0.12, d + 0.06, WOOD.light, 0, h / 2 - 0.06, 0);
    p.box(w + 0.04, 0.14, d, WOOD.dark, 0, y0 + 0.07, 0);
    const rows = Math.max(2, Math.round((h - 0.3) / 0.55));
    for (let r = 0; r < rows; r++) {
      const y = y0 + 0.16 + (r / rows) * (h - 0.3);
      p.box(w - 0.16, 0.05, d * 0.86, WOOD.warm, 0, y, 0);
      const g = (-0.3 + p.rnd() * 0.6) * w;
      const z = f * 0.35;
      p.books(-w / 2 + 0.13, g - 0.16, y + 0.03, z, 0.38, d * 0.4);
      p.trinket(g, y + 0.03, z, 0.28);
      p.books(g + 0.16, w / 2 - 0.13, y + 0.03, z, 0.38, d * 0.4);
    }
  } else if (style === 'crate') {
    p.box(w * 0.94, h * 0.94, d * 0.94, WOOD.dark, 0, 0, 0);
    const rows = 4;
    for (const [rot, span] of [[0, d], [Math.PI, d], [Math.PI / 2, w], [-Math.PI / 2, w]]) {
      p.base = T(0, 0, 0, 0, rot, 0);
      const L = rot % Math.PI ? d : w;
      for (let r = 0; r < rows; r++) p.box(L * 0.97, (h / rows) * 0.88, 0.05, WOOD.warm, 0, y0 + ((r + 0.5) / rows) * h, span / 2 - 0.02);
      for (const s of [-1, 1]) p.box(0.13, h, 0.05, WOOD.light, s * (L / 2 - 0.07), 0, span / 2 + 0.015);
      p.box(Math.hypot(L, h) * 0.8, 0.11, 0.04, WOOD.light, 0, 0, span / 2 + 0.012, 0, 0, Math.atan2(h, L) * 0.86);
    }
    p.base = new THREE.Matrix4();
    for (let r = 0; r < 4; r++) p.box(w, 0.05, (d / 4) * 0.9, WOOD.warm, 0, h / 2, -f + ((r + 0.5) / 4) * d);
  } else if (style === 'chest') {
    p.box(w, h * 0.6, d, WOOD.mid, 0, -h * 0.2, 0);
    p.add(new SoftCylinderGeometry(d / 2, d / 2, w, 20), WOOD.warm, T(0, h * 0.1, 0, 0, 0, Math.PI / 2));
    for (const x of [-0.42, 0, 0.42]) {
      p.box(0.09, h * 0.62, d + 0.05, GOLD, x * w, -h * 0.2, 0);
      p.ring(d / 2 + 0.012, 0.03, GOLD, x * w, h * 0.1, 0, 0, Math.PI / 2, 22, Math.PI);
    }
    p.box(0.22, 0.24, 0.07, GOLD, 0, h * 0.06, f + 0.02);
    p.box(0.05, 0.09, 0.08, 0x3a2414, 0, h * 0.04, f + 0.03);
  } else if (style === 'chair-seat') {
    legs(p, w, d, 0.16, WOOD.dark, 0);
    p.solid.forEach((g) => g.translate(0, y0, 0));
    p.box(w, h * 0.55, d, p.shade(accent, 0.84), 0, -h * 0.1, 0);
    p.box(w * 0.7, h * 0.4, d * 0.86, accent, 0, h * 0.32, 0);
    for (const s of [-1, 1]) {
      p.box(w * 0.17, h * 1.1, d * 0.96, accent, s * w * 0.46, h * 0.3, 0);
      p.cyl(w * 0.11, w * 0.11, d * 0.98, accent, s * w * 0.47, h * 0.86, 0, 14, Math.PI / 2);
    }
  } else if (style === 'chair-back') {
    p.box(w, h, d * 0.7, accent, 0, 0, 0);
    p.cyl(d * 0.42, d * 0.42, w * 1.02, accent, 0, h * 0.46, 0, 14, 0, 0, Math.PI / 2);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) for (const s of [-1, 1]) p.add(new THREE.SphereGeometry(0.028, 8, 6), GOLD, T((i - 1) * w * 0.28, (j - 0.4) * h * 0.4, s * d * 0.36));
  } else if (style === 'bed') {
    p.box(w, h * 0.5, d, WOOD.mid, 0, -h * 0.05, 0);
    p.box(w * 0.94, h * 0.5, d * 0.95, 0xf5ecdc, 0, h * 0.36, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      p.cyl(0.09, 0.075, h * 1.5, WOOD.dark, x * w * 0.48, h * 0.1, z * d * 0.485, 12);
      p.ball(0.11, WOOD.light, x * w * 0.48, h * 0.95, z * d * 0.485);
    }
    p.box(w, h * 0.9, 0.12, WOOD.warm, 0, h * 0.18, d / 2);
  } else if (style === 'headboard') {
    p.box(w, h * 0.8, d * 0.7, WOOD.mid, 0, -h * 0.1, 0);
    p.cyl(w * 0.36, w * 0.36, d * 0.7, WOOD.mid, 0, h * 0.1, 0, 28, Math.PI / 2);
    p.box(w * 0.8, h * 0.5, d * 0.8, WOOD.warm, 0, -h * 0.12, 0.03);
    p.ball(0.12, GOLD, 0, h * 0.42, f, 1, 1, 0.4);
    for (const s of [-1, 1]) p.cyl(0.1, 0.1, h * 1.15, WOOD.dark, s * w * 0.5, 0, 0, 12);
  } else if (style === 'quilt') {
    p.box(w, h * 0.8, d, accent, 0, 0, 0);
    const n = 5;
    const m = Math.max(3, Math.round((d / w) * n));
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) p.box((w / n) * 0.93, 0.07, (d / m) * 0.93, [...CLOTH, 0xf0dfb8][(i * 3 + j * 2) % 7], -w / 2 + ((i + 0.5) / n) * w, h * 0.4, -d / 2 + ((j + 0.5) / m) * d);
  } else if (style === 'pillow') {
    p.ball(0.5, 0xfaf3e6, 0, 0, 0, w, h * 1.5, d, 18);
    p.ring(0.5, 0.012, accent, 0, 0, 0, Math.PI / 2, 0, 24);
    p.solid[p.solid.length - 1].scale(w, 1, d);
  } else if (style === 'hearth') {
    p.box(w * 0.92, h * 0.98, d * 0.9, 0x6b625c, 0, 0, -0.04);
    for (let r = 0; r < Math.round(h / 0.27); r++) for (const [rot, L, z] of [[0, w, f], [Math.PI / 2, d, w / 2], [-Math.PI / 2, d, w / 2]]) {
      p.base = T(0, 0, 0, 0, rot, 0);
      let x = -L / 2 - (r % 2) * 0.14;
      while (x < L / 2 - 0.05) {
        const bw = 0.3 + p.rnd() * 0.22;
        const a = Math.max(-L / 2, x);
        const b = Math.min(L / 2, x + bw);
        x += bw;
        if (b - a < 0.08) continue;
        p.box(b - a - 0.02, 0.245, 0.16, p.pick([0x8f8983, 0x9d968e, 0x7d7873, 0xa89f94]), (a + b) / 2, y0 + 0.13 + r * 0.27, z - 0.05);
      }
    }
    p.base = new THREE.Matrix4();
  } else if (style === 'piano') {
    p.box(w, h * 0.96, d * 0.62, 0x5c2a1a, 0, 0, -d * 0.16);
    p.box(w * 1.04, 0.08, d * 0.76, WOOD.warm, 0, h / 2, -d * 0.14);
    p.box(w, 0.14, d * 0.9, 0x5c2a1a, 0, -h * 0.06, 0.02);
    for (const s of [-1, 1]) {
      p.cyl(0.05, 0.07, h * 0.42, WOOD.warm, s * w * 0.46, -h * 0.28, f * 0.8, 10);
      p.panel(w * 0.4, h * 0.3, WOOD.mid, s * w * 0.23, h * 0.24, d * 0.15);
    }
    p.box(w * 0.5, 0.24, 0.03, CREAM, 0, h * 0.3, d * 0.22, -0.2);
  } else {
    p.box(w * 0.96, h * 0.94, d * 0.94, 0xd9ae4e, 0, 0, 0);
    for (let i = 0; i < 90; i++) p.add(new THREE.BoxGeometry(0.012, 0.012, 0.16 + p.rnd() * 0.18), p.pick([0xe8c468, 0xc9993c, 0xf0d58a]), T((p.rnd() - 0.5) * w, (p.rnd() - 0.5) * h, (p.rnd() > 0.5 ? 1 : -1) * f * 0.97, (p.rnd() - 0.5) * 1.4, Math.PI / 2 + (p.rnd() - 0.5), 0));
    for (const s of [-1, 1]) p.box(0.05, h + 0.02, d + 0.02, 0xb0703a, s * w * 0.28, 0, 0);
  }
  const g = mergeGeometries(p.solid, false)!;
  p.solid.forEach((x) => x.dispose());
  return g;
}

/** One shared paint for every merged prop. */
let shared: THREE.MeshLambertMaterial | null = null;
export const propMaterial = () => (shared ??= new THREE.MeshLambertMaterial({ vertexColors: true }));

const finish = (p: Props) => {
  const g = mergeGeometries(p.solid, false)!;
  p.solid.forEach((x) => x.dispose());
  return g;
};
/** Moves a finished prop into place. */
export const setAt = (g: THREE.BufferGeometry, x: number, y: number, z: number, rotY = 0) => g.applyMatrix4(T(x, y, z, 0, rotY));
