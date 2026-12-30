import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { dressRoom } from './roomDressing';
import { Props, WOOD, furnitureGeometry, propMaterial, setAt } from './roomProps';
import { M, canvasTexture } from './storybookKit';
import { createRoomKit, paintBraidedRug } from './storybookRoom';
import { applyRoomFinish } from './surfaceFinish';

/**
 * Poppy's Garden Cottage in the storybook look: wallpaper, panelling, sunny windows, potting bench, plant stand and tea corner.
 *
 * Only what the room looks like lives here. Quests, activities, saves and doors stay in interiors.ts.
 * Fixed scenery is merged into a few meshes, and no lights are added.
 */
export interface GardenCottage {
  /** Things to bump into, in room space. */
  colliders: Array<{ x: number; z: number; r: number }>;
  /** Shown once Poppy's bouquet quest is done. */
  bouquet: THREE.Group;
  /** Shown after watering the clover sprouts. */
  sprouts: THREE.Group;
  /** Shown while smelling the blossoms. */
  petals: THREE.Group;
  dispose: () => void;
}

const TERRACOTTA = 0xc4694a;
const COPPER = 0xc07a45;
const CREAM = 0xf5ead6;
const LEAF = 0x4a9a3f;
const PINK = 0xf27f9f;
const GOLD = 0xffcb4a;
const LILAC = 0xb79bee;
const WHITE = 0xfffaf0;
const BLOOMS = [PINK, GOLD, LILAC, WHITE, 0xf79a5e];

/** A five-petal flower facing up and slightly toward the room. */
function bloom(p: Props, x: number, y: number, z: number, r: number, hex: number, lean = 0.5) {
  const face = M(x, y, z, lean, p.rnd() * 0.8, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    p.add(new THREE.SphereGeometry(r * 0.52, 6, 4), hex, face.clone().multiply(M(Math.cos(a) * r * 0.62, 0, Math.sin(a) * r * 0.62, 0, -a, 0, 1.15, 0.36, 0.85)), p.solid, 0.06);
  }
  p.add(new THREE.SphereGeometry(r * 0.34, 7, 4), hex === GOLD ? 0xb8672c : 0xf2b52e, face.clone().multiply(M(0, r * 0.12, 0, 0, 0, 0, 1, 0.6, 1)));
}

function stem(p: Props, x: number, y0: number, z: number, x1: number, y1: number, z1: number, t = 0.012) {
  const a = new THREE.Vector3(x, y0, z);
  const d = new THREE.Vector3(x1, y1, z1).sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  p.add(new THREE.CylinderGeometry(t, t, d.length(), 5), LEAF, new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1)));
}

function pot(p: Props, x: number, y: number, z: number, r: number, h: number, hex: number) {
  p.cyl(r, r * 0.7, h, hex, x, y + h / 2, z, 16);
  p.cyl(r * 1.12, r * 1.1, h * 0.2, hex, x, y + h * 0.94, z, 16);
  p.cyl(r * 0.98, r * 0.98, 0.02, 0x4a2e1c, x, y + h * 1.045, z, 16);
}

/** A pot full of leaves with real flowers standing above them. */
function flowerPot(p: Props, x: number, y: number, z: number, s: number, potHex: number, hex: number, n: number) {
  pot(p, x, y, z, 0.24 * s, 0.34 * s, potHex);
  p.plant('bush', x, y + 0.34 * s, z, 1.15 * s);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const r = (i % 2 ? 0.3 : 0.16) * s;
    const h = y + (0.92 + (i % 3) * 0.1) * s;
    stem(p, x, y + 0.45 * s, z, x + Math.cos(a) * r, h, z + Math.sin(a) * r, 0.012 * s);
    bloom(p, x + Math.cos(a) * r, h, z + Math.sin(a) * r, 0.15 * s, i % 4 === 3 ? WHITE : hex);
  }
}

/** Big leafy floor plant dotted with blossoms. */
function floorPlant(p: Props, x: number, z: number, hex: number, potHex: number) {
  p.cyl(0.42, 0.3, 0.52, potHex, x, 0.26, z, 20);
  p.ring(0.42, 0.045, potHex, x, 0.52, z, Math.PI / 2);
  p.cyl(0.39, 0.39, 0.02, 0x4a2e1c, x, 0.53, z, 18);
  p.plant('tall', x, 0.42, z, 1.25);
  p.plant('bush', x, 0.5, z, 1.7);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const h = 0.95 + (i / 9) * 1.05;
    const r = 0.54 - (i / 9) * 0.14;
    bloom(p, x + Math.cos(a) * r, h, z + Math.sin(a) * r, 0.155, i % 4 === 0 ? WHITE : hex, 0.7);
  }
}

function wateringCan(p: Props, x: number, y: number, z: number, s = 1) {
  p.cyl(0.19 * s, 0.22 * s, 0.32 * s, COPPER, x, y + 0.16 * s, z, 18);
  p.ring(0.19 * s, 0.018 * s, 0xe2ab3c, x, y + 0.32 * s, z, Math.PI / 2);
  p.cyl(0.028 * s, 0.045 * s, 0.42 * s, COPPER, x + 0.33 * s, y + 0.27 * s, z, 10, 0, 0, -0.85);
  p.cyl(0.075 * s, 0.03 * s, 0.07 * s, 0xe2ab3c, x + 0.5 * s, y + 0.42 * s, z, 12, 0, 0, -0.85);
  p.ring(0.16 * s, 0.02 * s, COPPER, x - 0.17 * s, y + 0.2 * s, z, 0, 0, 18);
}

function pottingBench(p: Props, z: number) {
  const top = 1.045;
  p.solid.push(plain(setAt(furnitureGeometry('counter', 3.8, 1.05, 1.3), 0, 0.52, z)));
  wateringCan(p, -1.5, top, z + 0.12, 1.15);
  // Open soil sack with a trowel stuck in it
  p.cyl(0.3, 0.33, 0.36, 0xc9a26a, 1.42, top + 0.18, z - 0.05, 16);
  p.ring(0.3, 0.05, 0xd9b680, 1.42, top + 0.36, z - 0.05, Math.PI / 2);
  p.cyl(0.28, 0.28, 0.03, 0x4a2e1c, 1.42, top + 0.36, z - 0.05, 16);
  p.box(0.09, 0.2, 0.025, 0x8b939c, 1.5, top + 0.46, z, 0, 0.3, -0.3);
  p.cyl(0.028, 0.028, 0.2, 0xb8443f, 1.565, top + 0.65, z, 8, 0, 0, -0.3);
  // Stacked empty pots and seed packets
  for (let i = 0; i < 3; i++) p.cyl(0.15, 0.105, 0.19, TERRACOTTA, 1.02, top + 0.095 + i * 0.075, z - 0.32, 14);
  [PINK, GOLD, LILAC].forEach((hex, i) => {
    const x = 0.98 + i * 0.17;
    p.box(0.14, 0.2, 0.02, CREAM, x, top + 0.1, z + 0.36 - i * 0.03, -0.3, 0.12 * (i - 1));
    bloom(p, x, top + 0.115, z + 0.38 - i * 0.03, 0.035, hex, 1.3);
  });
}

function plantStand(p: Props, x: number, z: number) {
  const w = 2.2;
  for (const s of [-1, 1]) for (const d of [-0.34, 0.34]) p.box(0.09, 2.28, 0.09, WOOD.mid, x + s * (w / 2 - 0.05), 1.14, z + d);
  const shelves = [0.42, 1.12, 1.82];
  shelves.forEach((y, row) => {
    p.box(w, 0.07, 0.8, WOOD.warm, x, y, z);
    p.box(w, 0.1, 0.04, WOOD.light, x, y + 0.05, z + 0.4);
    for (let i = 0; i < 3; i++) {
      const px = x - 0.7 + i * 0.7;
      const k = row * 3 + i;
      const potHex = [TERRACOTTA, CREAM, 0x5b93ab, 0xe0a83a][k % 4];
      if (k === 4) wateringCan(p, px - 0.04, y + 0.035, z, 0.85);
      else flowerPot(p, px, y + 0.035, z, 0.56, potHex, BLOOMS[k % BLOOMS.length], 4);
    }
  });
  p.box(w + 0.12, 0.08, 0.86, WOOD.light, x, 2.3, z);
  [PINK, GOLD, LILAC].forEach((hex, i) => flowerPot(p, x - 0.7 + i * 0.7, 2.34, z, 0.72, [TERRACOTTA, CREAM, 0x5b93ab][i], hex, 6));
}

function teaCorner(p: Props, x: number, z: number) {
  p.cyl(0.78, 0.76, 0.08, WOOD.light, x, 0.74, z, 28);
  p.cyl(0.86, 0.9, 0.025, CREAM, x, 0.79, z, 28);
  p.cyl(0.1, 0.13, 0.66, WOOD.mid, x, 0.37, z, 14);
  p.cyl(0.3, 0.4, 0.08, WOOD.mid, x, 0.05, z, 18);
  // Teapot
  const y = 0.8;
  p.ball(0.18, 0x7fb3c4, x - 0.2, y + 0.16, z - 0.05, 1, 0.86, 1, 18);
  p.ball(0.045, 0xe2ab3c, x - 0.2, y + 0.335, z - 0.05);
  p.cyl(0.022, 0.045, 0.2, 0x7fb3c4, x + 0.01, y + 0.2, z - 0.05, 10, 0, 0, -0.8);
  p.ring(0.09, 0.018, 0x7fb3c4, x - 0.4, y + 0.17, z - 0.05);
  for (const [cx, cz] of [[0.28, 0.32], [-0.22, 0.42]]) {
    p.cyl(0.12, 0.09, 0.02, WHITE, x + cx, y + 0.012, z + cz, 16);
    p.cup(x + cx, y + 0.02, z + cz);
  }
  // Carrot cake under the flowers
  p.cyl(0.2, 0.2, 0.02, WHITE, x + 0.32, y + 0.012, z - 0.28, 18);
  p.cyl(0.155, 0.155, 0.12, 0xc98548, x + 0.32, y + 0.08, z - 0.28, 18);
  p.cyl(0.16, 0.16, 0.04, 0xfff3dc, x + 0.32, y + 0.16, z - 0.28, 18);
  for (let i = 0; i < 5; i++) p.add(new THREE.ConeGeometry(0.018, 0.06, 6), 0xf08a2c, M(x + 0.32 + Math.cos(i * 1.257) * 0.1, y + 0.2, z - 0.28 + Math.sin(i * 1.257) * 0.1));
  p.flowers(x - 0.12, y, z - 0.42, 1.2);
}

/** Round cushioned stool. */
function stool(p: Props, x: number, z: number, hex: number) {
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.785;
    p.cyl(0.035, 0.045, 0.46, WOOD.mid, x + Math.cos(a) * 0.22, 0.23, z + Math.sin(a) * 0.22, 8);
  }
  p.cyl(0.33, 0.33, 0.07, WOOD.warm, x, 0.47, z, 20);
  p.ball(0.33, hex, x, 0.54, z, 1, 0.34, 1, 18);
  p.ball(0.035, GOLD, x, 0.65, z);
}

/** Hanging baskets and a leafy garland, where dried herbs used to hang. */
function rafters(p: Props, half: number, height: number) {
  for (const z of [-4.2, 0, 4.2]) p.box(half * 2, 0.24, 0.28, WOOD.dark, 0, height - 0.14, z);
  for (const z of [-4.2, 4.2]) for (const x of [-5.2, -2.6, 2.6, 5.2]) {
    const y = height - 1.12;
    for (let i = 0; i < 3; i++) stem2(p, x, height - 0.26, z, x + Math.cos(i * 2.094) * 0.2, y + 0.1, z + Math.sin(i * 2.094) * 0.2);
    p.ball(0.24, 0xb98a52, x, y + 0.02, z, 1, 0.62, 1, 14);
    p.plant('trail', x, y + 0.02, z, 1.15);
    const hex = BLOOMS[Math.abs(Math.round(x * 3 + z)) % BLOOMS.length];
    for (let i = 0; i < 6; i++) bloom(p, x + Math.cos(i * 1.047) * 0.27, y + 0.24 + (i % 2) * 0.1, z + Math.sin(i * 1.047) * 0.27, 0.135, i % 3 === 2 ? WHITE : hex, 0.8);
  }
}
function stem2(p: Props, x: number, y: number, z: number, x1: number, y1: number, z1: number) {
  const a = new THREE.Vector3(x, y, z);
  const d = new THREE.Vector3(x1, y1, z1).sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  p.add(new THREE.CylinderGeometry(0.01, 0.01, d.length(), 4), 0xd8c09a, new THREE.Matrix4().compose(a.addScaledVector(d, 0.5), q, new THREE.Vector3(1, 1, 1)));
}

/** Wooden ring with candle lamps, high above the rug. */
function chandelier(p: Props, height: number) {
  const y = height - 0.92;
  for (let i = 0; i < 4; i++) stem2(p, 0, height - 0.26, 0, Math.cos(i * 1.571) * 0.72, y, Math.sin(i * 1.571) * 0.72);
  p.ring(0.76, 0.06, WOOD.warm, 0, y, 0, Math.PI / 2, 0, 32);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.cos(a) * 0.76;
    const z = Math.sin(a) * 0.76;
    p.cyl(0.075, 0.05, 0.05, 0xe2ab3c, x, y + 0.08, z, 10);
    p.cyl(0.03, 0.03, 0.12, WHITE, x, y + 0.16, z, 8);
    p.light(new THREE.SphereGeometry(0.05, 10, 8), 0xffe09a, M(x, y + 0.27, z, 0, 0, 0, 1, 1.5, 1));
  }
}

/** Furniture geometry keeps only what the merged mesh uses. */
function plain(g: THREE.BufferGeometry) {
  const out = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(out.attributes)) if (!['position', 'normal', 'color'].includes(k)) out.deleteAttribute(k);
  return out;
}

export function buildGardenCottage(
  room: THREE.Group,
  o: {
    half: number;
    height: number;
    wall: number;
    wainscot: number;
    rug: [number, number];
    art: [THREE.Texture, THREE.Texture];
    /** Where the player stands to use something: furniture keeps clear of these. */
    spots: Array<{ x: number; z: number }>;
  },
): GardenCottage {
  const { half, height } = o;
  const trash: Array<{ dispose: () => void }> = [];
  const keep = <T extends { dispose: () => void }>(x: T): T => {
    trash.push(x);
    return x;
  };
  const colliders: GardenCottage['colliders'] = [];
  const kit = keep(createRoomKit());
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = room, shell = false) => {
    const x = new THREE.Mesh(keep(g), m);
    x.receiveShadow = true;
    // `shell` marks walls, floor and rafters, so furniture placement does not treat them as obstacles
    x.userData.shell = shell;
    parent.add(x);
    return x;
  };
  const glow = keep(new THREE.MeshBasicMaterial({ vertexColors: true }));
  const pour = (p: Props, parent: THREE.Object3D = room, shell = false) => {
    if (p.solid.length) mesh(mergeGeometries(p.solid, false)!, propMaterial(), parent, shell);
    if (p.glow.length) mesh(mergeGeometries(p.glow, false)!, glow, parent, shell);
    [...p.solid, ...p.glow].forEach((g) => g.dispose());
  };

  // ---- Floor, rug, walls
  const floor = mesh(new THREE.BoxGeometry(half * 2 + 0.6, 0.3, half * 2 + 0.6), keep(new THREE.MeshLambertMaterial({ color: 0xdc9e63, map: kit.floorMap })), room, true);
  floor.position.y = -0.15;
  const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
  const rugMap = keep(canvasTexture(512, (ctx) => {
    ctx.scale(2, 2);
    paintBraidedRug(ctx, hex(o.rug[0]), hex(o.rug[1]));
  }, 3));
  const rug = mesh(new THREE.CylinderGeometry(4.1, 4.15, 0.045, 48), keep(new THREE.MeshLambertMaterial({ map: rugMap })), room, true);
  rug.position.y = 0.022;

  const wallMat = keep(new THREE.MeshLambertMaterial({ color: o.wall, map: kit.wallpaper('garden') }));
  const wallGeo = new THREE.PlaneGeometry(half * 2, height);
  for (const [x, z, rot] of [[0, -half, 0], [-half, 0, Math.PI / 2], [half, 0, -Math.PI / 2], [0, half, Math.PI]]) {
    const w = mesh(wallGeo, wallMat, room, true);
    w.position.set(x, height / 2, z);
    w.rotation.y = rot;
  }
  const walls = kit.dress(room, 'garden', o.rug[0], o.wainscot, half, height);

  // ---- Way out: a painted garden door with a heart window and a sunny mat
  const door = new Props(5);
  for (let i = 0; i < 5; i++) door.box(0.42, 2.58, 0.1, i % 2 ? 0x5fa58f : 0x569a85, -0.86 + i * 0.43, 1.32, half - 0.1);
  for (const y of [0.55, 2.2]) door.box(2.05, 0.16, 0.06, 0x3f7f6d, 0, y, half - 0.18);
  for (const s of [-1, 1]) door.box(0.26, 2.8, 0.26, WOOD.mid, s * 1.2, 1.4, half - 0.12);
  door.box(2.8, 0.28, 0.3, WOOD.mid, 0, 2.86, half - 0.13);
  door.ball(0.075, 0xe2ab3c, 0.72, 1.25, half - 0.23);
  door.light(new THREE.CircleGeometry(0.32, 28), 0xffedb0, M(0, 1.72, half - 0.17, 0, Math.PI, 0));
  door.ring(0.33, 0.045, WOOD.light, 0, 1.72, half - 0.18, 0, 0, 28);
  door.box(0.045, 0.62, 0.04, WOOD.light, 0, 1.72, half - 0.18);
  door.box(0.62, 0.045, 0.04, WOOD.light, 0, 1.72, half - 0.18);
  for (let i = 0; i < 9; i++) bloom(door, -1.2 + i * 0.3, 3.04 + Math.sin(i * 0.39) * 0.16, half - 0.3, 0.095, BLOOMS[i % BLOOMS.length], -0.9);
  door.plant('bush', -0.85, 2.92, half - 0.24, 0.8);
  door.plant('bush', 0.85, 2.92, half - 0.24, 0.8);
  door.plant('bush', 0, 3.02, half - 0.24, 0.8);
  const front = new THREE.Group();
  pour(door, front, true);
  room.add(front);
  walls.push(front);
  const mat = new Props(8);
  mat.box(2.4, 0.06, 1.2, 0xf0c04a, 0, 0.03, half - 0.6);
  mat.box(2.1, 0.02, 0.9, 0xf9dd86, 0, 0.062, half - 0.6);
  pour(mat, room, true);

  // A wall never blocks the view when the camera drifts behind it
  const lim = half - 0.45;
  const seen = [(c: THREE.Vector3) => c.z > -lim, (c: THREE.Vector3) => c.x > -lim, (c: THREE.Vector3) => c.x < lim, (c: THREE.Vector3) => c.z < lim, (c: THREE.Vector3) => c.z < lim];
  const eye = new THREE.Vector3();
  walls.forEach((g, i) => g.traverse((child) => {
    const m = child as THREE.Mesh;
    if (!m.isMesh) return;
    m.userData.shell ||= i === 4;
    m.onBeforeRender = (_r, _s, camera) => {
      room.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld));
      m.geometry.setDrawRange(0, seen[i](eye) ? Infinity : 0);
    };
  }));

  // ---- Ceiling
  const boards = new Props(4);
  const planks = 14;
  for (let i = 0; i < planks; i++) boards.light(new THREE.BoxGeometry((half * 2) / planks - 0.035, 0.06, half * 2), i % 3 ? 0xcfa878 : 0xc49c6b, M(-half + ((i + 0.5) / planks) * half * 2, height + 0.03, 0));
  boards.light(new THREE.BoxGeometry(half * 2, 0.02, half * 2), 0x6e4a2c, M(0, height + 0.07, 0));
  pour(boards, room, true);

  const above = new Props(12);
  rafters(above, half, height);
  chandelier(above, height);
  pour(above, room, true);

  // ---- Furniture
  const benchZ = -half + 0.85;
  // One mesh per corner, so whatever is off screen is skipped
  const bench = new Props(23);
  pottingBench(bench, benchZ);
  colliders.push({ x: 0, z: benchZ, r: 1.65 });
  const stand = new Props(24);
  plantStand(stand, -5.8, -6.2);
  colliders.push({ x: -5.8, z: -6.2, r: 1.2 });
  const shrubs = [new Props(25), new Props(26)];
  for (const [x, z, col, potHex] of [[-6.4, 2.0, PINK, 0x5b93ab], [6.2, -5.5, LILAC, TERRACOTTA], [6.4, -3.6, GOLD, CREAM]]) {
    floorPlant(shrubs[x > 0 ? 1 : 0], x, z, col, potHex);
    colliders.push({ x, z, r: 0.45 });
  }
  const tea = new Props(27);
  teaCorner(tea, 5.2, 2.2);
  colliders.push({ x: 5.2, z: 2.2, r: 0.85 });
  for (const [x, z, col] of [[6.45, 2.75, PINK], [4.75, 0.98, 0x7fb8a4]]) {
    stool(tea, x, z, col);
    colliders.push({ x, z, r: 0.34 });
  }
  // Two framed pictures beside the round window
  for (const s of [-1, 1]) {
    bench.box(1.62, 1.24, 0.09, WOOD.warm, s * 4.3, 3.1, -half + 0.13);
    bench.box(1.42, 1.04, 0.1, 0xe2ab3c, s * 4.3, 3.1, -half + 0.14);
  }
  for (const p of [bench, stand, ...shrubs, tea]) pour(p);
  o.art.forEach((map, i) => {
    const pic = mesh(new THREE.PlaneGeometry(1.32, 0.94), keep(new THREE.MeshLambertMaterial({ map })));
    pic.position.set(i ? 4.3 : -4.3, 3.1, -half + 0.2);
  });

  colliders.push(...dressRoom(room, {
    shape: 'box', hx: half, hz: half, height, theme: 'garden', fill: 0.85,
    skip: ['window', 'banner', 'sconce'],
    keepOpen: [{ x: 0, z: half, r: 2.4 }],
    spots: o.spots,
    // The round window and the curtained ones stay uncovered
    windows: [{ x: 0, z: -half }, ...[-1, 1].flatMap((s) => [3.3, -1].map((z) => ({ x: s * half, z })))],
  }));
  applyRoomFinish(room);

  // ---- Rewards that appear as you play
  const reveal = (x: number, y: number, z: number, build: (p: Props) => void) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const p = new Props(31);
    p.floor = -1;
    build(p);
    pour(p, g);
    g.visible = false;
    room.add(g);
    return g;
  };
  const bouquet = reveal(0, 1.045, benchZ - 0.3, (p) => {
    [-0.8, 0, 0.8].forEach((x, i) => {
      const vase = [0x7fb3c4, CREAM, 0xe59aa6][i];
      p.cyl(0.1, 0.16, 0.36, vase, x, 0.18, 0, 16);
      p.ball(0.17, vase, x, 0.15, 0, 1, 0.8, 1, 16);
      p.plant('bush', x, 0.3, 0, 0.72);
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4;
        const r = 0.05 + k * 0.024;
        bloom(p, x + Math.cos(a) * r, 0.84 - k * 0.032, Math.sin(a) * r, 0.125, BLOOMS[(k + i) % BLOOMS.length], 0.6);
      }
    });
  });
  const sprouts = reveal(-0.2, 1.045, benchZ + 0.34, (p) => {
    [-0.55, 0, 0.55].forEach((x) => {
      pot(p, x, 0, 0, 0.16, 0.2, TERRACOTTA);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094 + 0.5;
        const cx = x + Math.cos(a) * 0.07;
        const cz = Math.sin(a) * 0.07;
        const h = 0.36 + k * 0.05;
        stem(p, x, 0.2, 0, cx, h, cz, 0.009);
        // Four heart-ish leaves make a lucky clover
        for (let q = 0; q < 4; q++) p.add(new THREE.SphereGeometry(0.045, 7, 5), 0x4fc25a, M(cx + Math.cos(q * 1.571) * 0.045, h, cz + Math.sin(q * 1.571) * 0.045, 0.25, -q * 1.571, 0, 1.1, 0.35, 0.95));
      }
    });
  });
  const petals = reveal(-5.8, 3.45, -6.2, (p) => {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      bloom(p, Math.cos(a) * 0.75, (i % 3) * 0.18, Math.sin(a) * 0.55, 0.11, BLOOMS[i % BLOOMS.length], 0.9);
    }
  });

  return { colliders, bouquet, sprouts, petals, dispose: () => trash.forEach((t) => t.dispose()) };
}
