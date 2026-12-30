import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PIECES, Props, RoomTone, WOOD, propMaterial } from './roomProps';
import { canvasTexture } from './storybookKit';
import { viewPaint } from './storybookRoom';

/**
 * Fills a finished room's bare walls with furniture that suits it.
 * It first maps what already stands against each wall, so nothing covers a door, a sign or something you can use.
 */
export interface RoomPlan {
  shape: 'box' | 'round';
  /** Half width and half depth, or the two radii. */
  hx: number;
  hz: number;
  height: number;
  theme: string;
  /** Doorways and paths to keep open, in room space. */
  keepOpen?: Array<{ x: number; z: number; r: number }>;
  /** Places the player uses: nothing stands on them, and nothing beside them is ever solid. */
  spots?: Array<{ x: number; z: number }>;
  /** Window centres on the walls: nothing is hung or stood in front of them. */
  windows?: Array<{ x: number; z: number }>;
  /** Furniture size, for rooms built larger than a cottage. */
  scale?: number;
  /** 0 to 1: how much of the free wall to furnish. */
  fill?: number;
  /** Skip standing furniture where players decorate for themselves. */
  highOnly?: boolean;
  skip?: string[];
  /** Upper storeys: the floor's height, and whether there is floor at a point. */
  floorY?: number;
  hasFloor?: (x: number, z: number) => boolean;
}
export interface Footprint { x: number; z: number; r: number }

interface Theme { tone: RoomTone; low: string[]; high: string[] }
const tone = (wood: number, accent: number, accent2: number, night = false): RoomTone => ({ wood, accent, accent2, night });
const M = WOOD.mid;
const THEMES: Record<string, Theme> = {
  hall: { tone: tone(M, 0xa83a35, 0x2f6b4a), low: ['bookcase', 'armchair', 'clock', 'trophies', 'sidetable', 'barrels', 'logs', 'plantstand', 'bench'], high: ['banner', 'pictures', 'sconce', 'oars', 'wreath', 'window'] },
  kitchen: { tone: tone(M, 0xc9524a, 0x3f8f80), low: ['hutch', 'pantry', 'crates', 'baskets', 'barrels', 'plantstand'], high: ['pans', 'herbs', 'shelf', 'window', 'sconce'] },
  library: { tone: tone(WOOD.dark, 0x2f6b4a, 0xa83a35), low: ['bookcase', 'bookcase', 'globe', 'armchair', 'sidetable', 'clock', 'plantstand'], high: ['pictures', 'sconce', 'window', 'shelf'] },
  bedroom: { tone: tone(M, 0x6f8fc4, 0xe58a9b), low: ['wardrobe', 'dresser', 'toychest', 'armchair', 'plantstand', 'baskets', 'sidetable'], high: ['window', 'pictures', 'shelf', 'hanging', 'wreath'] },
  living: { tone: tone(M, 0x3f8f80, 0xd99a3a), low: ['bookcase', 'clock', 'armchair', 'sidetable', 'plantstand', 'logs', 'dresser'], high: ['window', 'pictures', 'hanging', 'sconce', 'shelf'] },
  cellar: { tone: tone(WOOD.dark, 0xa83a35, 0xc9893a), low: ['barrels', 'crates', 'pantry', 'baskets', 'logs'], high: ['sconce', 'herbs', 'shelf'] },
  bath: { tone: tone(WOOD.light, 0x4fb3bf, 0xf09aa8), low: ['tub', 'tub', 'plantstand', 'bench', 'baskets', 'dresser'], high: ['shelf', 'hanging', 'pictures', 'window'] },
  stars: { tone: tone(WOOD.dark, 0x3d4a9c, 0x7a5fb5, true), low: ['bookcase', 'globe', 'workbench', 'clock', 'armchair', 'sidetable'], high: ['starmap', 'sconce', 'window', 'shelf'] },
  attic: { tone: tone(M, 0xa0336f, 0xd99a3a), low: ['wardrobe', 'dresser', 'bench', 'wardrobe', 'baskets', 'toychest'], high: ['pictures', 'banner', 'sconce', 'shelf'] },
  toys: { tone: tone(WOOD.warm, 0xd9483f, 0x3f9fc4), low: ['toychest', 'workbench', 'bookcase', 'baskets', 'easel', 'toychest'], high: ['shelf', 'pictures', 'window', 'banner'] },
  garden: { tone: tone(WOOD.warm, 0xe58a9b, 0x5c9a4c), low: ['plantstand', 'workbench', 'crates', 'baskets', 'plantstand', 'barrels'], high: ['shelf', 'wreath', 'hanging', 'window'] },
  craft: { tone: tone(WOOD.warm, 0xe08a3a, 0x3f8f9c), low: ['easel', 'workbench', 'baskets', 'bookcase', 'plantstand'], high: ['pictures', 'shelf', 'window', 'hanging'] },
  trophy: { tone: tone(WOOD.dark, 0x8f2f45, 0xc9983a), low: ['trophies', 'clock', 'trophies', 'armchair', 'globe'], high: ['banner', 'pictures', 'sconce', 'oars'] },
  cabin: { tone: tone(M, 0xb8443f, 0x3f6b8f), low: ['logs', 'bench', 'barrels', 'armchair', 'clock', 'bookcase'], high: ['oars', 'sconce', 'pictures', 'wreath'] },
};

let day: THREE.MeshBasicMaterial | null = null;
let night: THREE.MeshBasicMaterial | null = null;
let glowMat: THREE.MeshBasicMaterial | null = null;
const paneMaterial = (dark?: boolean) => {
  if (dark) return (night ??= new THREE.MeshBasicMaterial({ map: canvasTexture(512, viewPaint(true), 22) }));
  return (day ??= new THREE.MeshBasicMaterial({ map: canvasTexture(512, viewPaint(false), 21) }));
};

const BIN = 0.2;
const REACH = 1.15;

export function dressRoom(room: THREE.Group, plan: RoomPlan): Footprint[] {
  const theme = THEMES[plan.theme] ?? THEMES.living;
  const round = plan.shape === 'round';
  const { hx, hz } = plan;
  const fy = plan.floorY ?? 0;
  const k0 = plan.scale ?? 1;
  // A wall is a strip of length L. Round rooms are one long wall cut into six stretches.
  const count = round ? 6 : 4;
  const ringLen = Math.PI * (hx + hz);
  const lens = round ? Array(6).fill(ringLen / 6) : [hx * 2, hz * 2, hz * 2, hx * 2];
  /** Room point to wall index, distance along it, and distance out from it. */
  const locate = (x: number, z: number): Array<[number, number, number]> => {
    if (round) {
      const a = (Math.atan2(x / hx, -z / hz) + Math.PI * 2) % (Math.PI * 2);
      const s = (a / (Math.PI * 2)) * 6;
      const i = Math.min(5, Math.floor(s));
      return [[i, (s - i) * lens[0], (1 - Math.hypot(x / hx, z / hz)) * Math.min(hx, hz)]];
    }
    return [[0, x + hx, z + hz], [1, hz - z, x + hx], [2, z + hz, hx - x], [3, hx - x, hz - z]];
  };
  const pose = (i: number, s: number): { x: number; z: number; rot: number } => {
    if (round) {
      const a = ((i + s / lens[0]) / 6) * Math.PI * 2;
      const inset = 0.16;
      return { x: Math.sin(a) * (hx - inset), z: -Math.cos(a) * (hz - inset), rot: -a };
    }
    return [
      { x: s - hx, z: -hz, rot: 0 }, { x: -hx, z: hz - s, rot: Math.PI / 2 }, { x: hx, z: s - hz, rot: -Math.PI / 2 }, { x: hx - s, z: hz, rot: Math.PI },
    ][i];
  };

  // Map what is already there: a low band (standing things) and a high band (things on the wall)
  const taken = lens.map((L) => [new Uint8Array(Math.ceil(L / BIN) + 1), new Uint8Array(Math.ceil(L / BIN) + 1)]);
  const mark = (i: number, a: number, b: number, band: number) => {
    const t = taken[i][band];
    for (let k = Math.max(0, Math.floor(a / BIN)); k <= Math.min(t.length - 1, Math.floor(b / BIN)); k++) t[k] = 1;
  };
  room.updateMatrixWorld(true);
  const toRoom = room.matrixWorld.clone().invert();
  const m = new THREE.Matrix4();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  room.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.shell || !mesh.geometry?.attributes.position) return;
    const mat = mesh.material as THREE.Material;
    if (!Array.isArray(mat) && mat.transparent && mat.blending === THREE.AdditiveBlending) return;
    const pos = mesh.geometry.attributes.position;
    const idx = mesh.geometry.index;
    m.multiplyMatrices(toRoom, mesh.matrixWorld);
    const n = idx ? idx.count : pos.count;
    for (let t = 0; t + 2 < n; t += 3) {
      let y0 = 1e3;
      let y1 = -1e3;
      for (let k = 0; k < 3; k++) {
        v[k].fromBufferAttribute(pos, idx ? idx.getX(t + k) : t + k).applyMatrix4(m);
        y0 = Math.min(y0, v[k].y - fy);
        y1 = Math.max(y1, v[k].y - fy);
      }
      if (y1 < 0.16 || y0 > 3.9 * k0) continue;
      const span = Math.max(v[0].distanceTo(v[1]), v[1].distanceTo(v[2]), v[2].distanceTo(v[0]));
      const L = v.map((p) => locate(p.x, p.z));
      for (let w = 0; w < L[0].length; w++) {
        const i = L[0][w][0];
        if (L[1][w][0] !== i || L[2][w][0] !== i) continue;
        const s0 = Math.min(L[0][w][1], L[1][w][1], L[2][w][1]);
        const s1 = Math.max(L[0][w][1], L[1][w][1], L[2][w][1]);
        const near = Math.min(L[0][w][2], L[1][w][2], L[2][w][2]);
        const far = Math.max(L[0][w][2], L[1][w][2], L[2][w][2]);
        if (near > REACH * k0) continue;
        // The wall itself, its panelling, long rails and beams
        if (far < 0.3 && (round || s1 - s0 > 1.7 || y1 - y0 > 3.4 || span < 0.7 && far < 0.13)) continue;
        if (s1 - s0 > lens[i] * 0.4) continue;
        // Skirting that runs right round a circular room
        if (round && y1 < 0.65 && s1 - s0 > 0.5 && near < 0.5) continue;
        if (y0 < 2.0 * k0) mark(i, s0 - 0.12, s1 + 0.12, 0);
        if (y1 > 1.95 * k0) mark(i, s0 - 0.1, s1 + 0.1, 1);
      }
    }
  });
  for (const k of plan.keepOpen ?? []) for (let i = 0; i < count; i++) for (let s = 0; s < lens[i]; s += BIN) {
    const q = pose(i, s);
    if (Math.hypot(q.x - k.x, q.z - k.z) < k.r) {
      mark(i, s, s, 0);
      mark(i, s, s, 1);
    }
  }
  for (const k of plan.spots ?? []) for (let i = 0; i < count; i++) for (let s = 0; s < lens[i]; s += BIN) {
    const q = pose(i, s);
    if (Math.hypot(q.x - k.x, q.z - k.z) < 1.35 * (plan.scale ?? 1)) mark(i, s, s, 0);
  }
  for (const k of plan.windows ?? []) for (let i = 0; i < count; i++) for (let s = 0; s < lens[i]; s += BIN) {
    const q = pose(i, s);
    if (Math.hypot(q.x - k.x, q.z - k.z) < 1.6) mark(i, s, s, 1);
  }
  if (plan.hasFloor) for (let i = 0; i < count; i++) for (let s = 0; s < lens[i]; s += BIN) {
    const q = pose(i, s);
    if (!plan.hasFloor(q.x + Math.sin(q.rot) * 0.9, q.z + Math.cos(q.rot) * 0.9)) {
      mark(i, s, s, 0);
      mark(i, s, s, 1);
    }
  }
  if (!round) lens.forEach((L, i) => {
    for (const band of [0, 1]) {
      mark(i, 0, 0.55, band);
      mark(i, L - 0.55, L, band);
    }
  });

  const feet: Footprint[] = [];
  const seed = plan.theme.length * 53 + Math.round(hx * 10);
  const free = (i: number, a: number, b: number, band: number) => {
    for (let k = Math.floor(a / BIN); k <= Math.floor(b / BIN); k++) if (k < 0 || k >= taken[i][band].length || taken[i][band][k]) return false;
    return true;
  };
  const batches = lens.map((_, i) => new Props(seed + i * 17));
  const place = (names: string[], band: number, gap: number, start: number) => {
    let turn = start;
    for (let i = 0; i < count; i++) {
      const p = batches[i];
      let s = 0.3;
      while (s < lens[i] - 0.3) {
        let done = false;
        for (let k = 0; k < names.length && !done; k++) {
          const name = names[(turn + k) % names.length];
          const q = PIECES[name];
          if (!q || plan.skip?.includes(name)) continue;
          const W = q.w * k0;
          const c = s + W / 2;
          const needLow = q.band !== 'high';
          const needHigh = q.band !== 'low';
          if (needLow && !free(i, s, s + W, 0)) continue;
          if (needHigh && !free(i, s, s + W, 1)) continue;
          if (q.band === 'high' && plan.height < 3.8 * k0) continue;
          const at = pose(i, c);
          // Domed walls lean in as they rise, so hung pieces sit a little further out
          const out = round && !needLow ? 0.22 * k0 : 0;
          p.base = new THREE.Matrix4().makeRotationY(at.rot).scale(new THREE.Vector3(k0, k0, k0)).setPosition(at.x + Math.sin(at.rot) * out, fy, at.z + Math.cos(at.rot) * out);
          q.build(p, theme.tone);
          if (needLow) {
            mark(i, s, s + W, 0);
            const n = Math.max(1, Math.round(q.w / 0.7));
            const D = q.d * k0;
            for (let f = 0; f < n; f++) {
              const lx = ((f + 0.5) / n - 0.5) * W * 0.86;
              feet.push({ x: at.x + Math.cos(at.rot) * lx + Math.sin(at.rot) * D * 0.45, z: at.z - Math.sin(at.rot) * lx + Math.cos(at.rot) * D * 0.45, r: Math.max(0.3, D * 0.5) });
            }
          }
          // Low pieces leave room above them for something on the wall
          if (needHigh) mark(i, s, s + W, 1);
          turn += k + 1;
          s += W + gap * k0 * (0.7 + p.rnd() * 0.7);
          done = true;
        }
        if (!done) s += BIN;
      }
    }
  };
  const fill = plan.fill ?? 0.75;
  // Furniture first with room to breathe, then windows, pictures and plants on the wall that is left
  if (!plan.highOnly) place(theme.low, 0, 0.5 + (1 - fill) * 4, seed);
  place(theme.high, 1, 0.5 + (1 - fill) * 2.4, 1);

  glowMat ??= new THREE.MeshBasicMaterial({ vertexColors: true });
  const cam = new THREE.Vector3();
  batches.forEach((p, i) => {
    const mid = pose(i, lens[i] / 2);
    // Outward direction of this wall: hide its furniture when the camera drifts behind it
    const nx = -Math.sin(mid.rot);
    const nz = -Math.cos(mid.rot);
    const lim = round ? Math.min(hx, hz) - 0.9 : Math.abs(mid.x * nx + mid.z * nz) - 0.75;
    for (const [list, mat, shade] of [[p.solid, propMaterial(), true], [p.glow, glowMat!, false], [p.panes, paneMaterial(theme.tone.night), false]] as Array<[THREE.BufferGeometry[], THREE.Material, boolean]>) {
      if (!list.length) continue;
      const mesh = new THREE.Mesh(mergeGeometries(list, false)!, mat);
      list.forEach((g) => g.dispose());
      mesh.receiveShadow = shade;
      mesh.name = 'room_dressing';
      const total = mesh.geometry.attributes.position.count;
      mesh.onBeforeRender = (_r, _s, camera) => {
        cam.setFromMatrixPosition(camera.matrixWorld);
        mesh.worldToLocal(cam);
        mesh.geometry.setDrawRange(0, cam.x * nx + cam.z * nz > lim ? 0 : total);
      };
      room.add(mesh);
    }
  });
  return feet.filter((f) => !(plan.spots ?? []).some((k) => Math.hypot(k.x - f.x, k.z - f.z) < f.r + 0.6));
}
