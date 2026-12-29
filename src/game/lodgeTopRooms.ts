import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  BuiltWingRoom,
  GRAND_LODGE_COSTUME_ATTIC_ID,
  GRAND_LODGE_OBSERVATORY_ID,
  GRAND_LODGE_TOY_WORKSHOP_ID,
  LODGE_WING_ROOM_MAP,
  RoomBoxCollider,
} from './grandLodgeRooms';
import { LodgeHuntHudState, LodgeSaveState, NearbyInteractable } from './types';

// ============================================================================
// Grand Hare Lodge — Top Balcony (3rd Floor) Interactive Wing Rooms
// 1. Starlight Observatory · 2. Costume Attic · 3. Toy Workshop
// Each 28m x 22m x 9m · Zero New Three.js Lights · <60 Draw Calls Each!
// ============================================================================

export type TopRoomId =
  | typeof GRAND_LODGE_OBSERVATORY_ID
  | typeof GRAND_LODGE_COSTUME_ATTIC_ID
  | typeof GRAND_LODGE_TOY_WORKSHOP_ID;

export interface TopRoomTreasureDef {
  id: string;
  name: string;
  accentHex: number;
  shape: 'gem' | 'sphere' | 'cylinder' | 'cone' | 'torus' | 'box';
}

export interface TopRoomCallbacks {
  awardCarrots: (amount: number) => void;
  awardXpAndScore: (xp: number, score: number) => void;
  grantDecorItem: (itemId: string, sourceLabel: string) => boolean;
  emitToast: (toast: {
    kind: 'carrot' | 'golden' | 'clover' | 'berry' | 'discovery' | 'info' | 'trial';
    title: string;
    subtitle?: string;
    persistUntilDismiss?: boolean;
  }) => void;
  dismissToast: () => void;
  triggerBunnyAnim: (kind: 'wish' | 'ring' | 'restock' | 'feast') => void;
  playQuestChime: () => void;
  playInteract: () => void;
  playGoldenFanfare: () => void;
  onStateMutated: () => void;
}

export interface TopRoomInteraction {
  info: NearbyInteractable;
  execute: () => void;
}

export const TOP_ROOM_TREASURES: Record<TopRoomId, readonly TopRoomTreasureDef[]> = {
  [GRAND_LODGE_OBSERVATORY_ID]: [
    { id: 'obs_star_prism', name: 'Starlight Crystal Prism', accentHex: 0x8ef2ff, shape: 'gem' },
    { id: 'obs_brass_sextant', name: 'Alpine Brass Sextant', accentHex: 0xf0c248, shape: 'torus' },
    { id: 'obs_moonstone', name: 'Glowing Moonstone Pebble', accentHex: 0xe6e8ff, shape: 'sphere' },
    { id: 'obs_comet_feather', name: 'Silver Comet Quill', accentHex: 0xffd56b, shape: 'cone' },
    { id: 'obs_mini_saturn', name: 'Clockwork Mini Saturn', accentHex: 0xce93d8, shape: 'sphere' },
    { id: 'obs_pocket_astrolabe', name: 'Pocket Astrolabe', accentHex: 0x64b5f6, shape: 'cylinder' },
  ],
  [GRAND_LODGE_COSTUME_ATTIC_ID]: [
    { id: 'attic_mask', name: 'Feather Masquerade Mask', accentHex: 0xf06292, shape: 'torus' },
    { id: 'attic_tophat', name: 'Mini Velvet Top Hat', accentHex: 0x453563, shape: 'cylinder' },
    { id: 'attic_opera_glass', name: 'Golden Opera Glasses', accentHex: 0xf4c430, shape: 'box' },
    { id: 'attic_bowtie', name: 'Silk Polka Bowtie', accentHex: 0xff8a65, shape: 'gem' },
    { id: 'attic_tiara', name: 'Sparkly Star Tiara', accentHex: 0xffe066, shape: 'cone' },
    { id: 'attic_hand_mirror', name: 'Gilded Hand Mirror', accentHex: 0x90e0ef, shape: 'sphere' },
  ],
  [GRAND_LODGE_TOY_WORKSHOP_ID]: [
    { id: 'toy_wood_duck', name: 'Painted Wooden Duck', accentHex: 0xffd54f, shape: 'sphere' },
    { id: 'toy_windup_key', name: 'Giant Brass Wind-Up Key', accentHex: 0xf0b93c, shape: 'torus' },
    { id: 'toy_spin_top', name: 'Striped Spinning Top', accentHex: 0xe85d5d, shape: 'cone' },
    { id: 'toy_mini_caboose', name: 'Miniature Red Caboose', accentHex: 0xd94848, shape: 'box' },
    { id: 'toy_nutcracker', name: 'Carved Nutcracker Bunny', accentHex: 0x4ea8de, shape: 'cylinder' },
    { id: 'toy_marble_jar', name: 'Glowing Glass Marble Jar', accentHex: 0x70c76b, shape: 'gem' },
  ],
};

export const TOP_ROOM_REWARDS: Record<
  TopRoomId,
  {
    twoTreasures: string;
    fourTreasures: string;
    challengeWin: string;
    allSixTreasures: string;
    roomLabel: string;
    grandPrizeName: string;
  }
> = {
  [GRAND_LODGE_OBSERVATORY_ID]: {
    twoTreasures: 'obs_star_globe',
    fourTreasures: 'obs_zodiac_rug',
    challengeWin: 'obs_shooting_star_lamp',
    allSixTreasures: 'obs_royal_orrery',
    roomLabel: 'Starlight Observatory',
    grandPrizeName: 'Grand Brass Solar Orrery',
  },
  [GRAND_LODGE_COSTUME_ATTIC_ID]: {
    twoTreasures: 'attic_hat_stand',
    fourTreasures: 'attic_steamer_trunk',
    challengeWin: 'attic_funhouse_mirror',
    allSixTreasures: 'attic_velvet_vanity',
    roomLabel: 'Costume Attic',
    grandPrizeName: 'Backstage Velvet Vanity',
  },
  [GRAND_LODGE_TOY_WORKSHOP_ID]: {
    twoTreasures: 'toy_rocking_bunny',
    fourTreasures: 'toy_clockwork_shelf',
    challengeWin: 'toy_jack_in_box',
    allSixTreasures: 'toy_train_table',
    roomLabel: 'Toy Workshop',
    grandPrizeName: 'Miniature Running Train Table',
  },
};

export function isTopRoomId(id: string | null | undefined): id is TopRoomId {
  return (
    id === GRAND_LODGE_OBSERVATORY_ID ||
    id === GRAND_LODGE_COSTUME_ATTIC_ID ||
    id === GRAND_LODGE_TOY_WORKSHOP_ID
  );
}

// ============================================================================
// Synthesized Web Audio for All 3 Top-Floor Rooms
// ============================================================================
class TopRoomsSynthAudio {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.65;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        try {
          this.ctx = new AC();
        } catch {
          return null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playArpeggio(freqs: number[], type: OscillatorType = 'sine', spacing = 0.065, dur = 0.24) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    freqs.forEach((f, idx) => {
      const t = now + idx * spacing;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14 * this.volume, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  }

  public playBoing(low = 190, high = 520) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(low, now);
    osc.frequency.exponentialRampToValueAtTime(high, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(low * 1.25, now + 0.34);
    osc.frequency.exponentialRampToValueAtTime(high * 0.78, now + 0.48);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18 * this.volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.55);
  }

  public playTrainWhistle() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (const [offset, dur] of [[0, 0.28], [0.34, 0.42]] as const) {
      for (const freq of [523.25, 659.25, 783.99]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.96, now + offset);
        osc.frequency.linearRampToValueAtTime(freq, now + offset + 0.05);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.075 * this.volume, now + offset + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      }
    }
  }
}

// ============================================================================
// Shared Geometry Batcher & Procedural Room Textures (Zero External Assets!)
// ============================================================================
const _m4 = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

function coloredGeo(
  raw: THREE.BufferGeometry,
  hex: number,
  x = 0,
  y = 0,
  z = 0,
  rx = 0,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = 1,
  sz = 1,
): THREE.BufferGeometry {
  const g = raw.index ? raw.toNonIndexed() : raw.clone();
  raw.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  if (!g.attributes.normal) g.computeVertexNormals();
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  _v.set(x, y, z);
  _s.set(sx, sy, sz);
  _m4.compose(_v, _q, _s);
  g.applyMatrix4(_m4);
  const count = g.attributes.position.count;
  _c.setHex(hex);
  const cols = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    cols[i * 3] = _c.r;
    cols[i * 3 + 1] = _c.g;
    cols[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

class BatchBuilder {
  private buckets: Record<'matte' | 'glossy' | 'emissive', THREE.BufferGeometry[]> = {
    matte: [],
    glossy: [],
    emissive: [],
  };

  add(
    bucket: 'matte' | 'glossy' | 'emissive',
    raw: THREE.BufferGeometry,
    hex: number,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    this.buckets[bucket].push(coloredGeo(raw, hex, x, y, z, rx, ry, rz, sx, sy, sz));
  }

  addInward(
    bucket: 'matte' | 'glossy' | 'emissive',
    raw: THREE.BufferGeometry,
    hex: number,
    inX: number,
    inY: number,
    inZ: number,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const g = coloredGeo(raw, hex, x, y, z, rx, ry, rz);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const col = g.attributes.color;
    const kp: number[] = [];
    const kn: number[] = [];
    const kc: number[] = [];
    for (let i = 0; i < pos.count; i += 3) {
      const nx = (norm.getX(i) + norm.getX(i + 1) + norm.getX(i + 2)) / 3;
      const ny = (norm.getY(i) + norm.getY(i + 1) + norm.getY(i + 2)) / 3;
      const nz = (norm.getZ(i) + norm.getZ(i + 1) + norm.getZ(i + 2)) / 3;
      if (nx * inX + ny * inY + nz * inZ > 0.55) {
        for (let k = 0; k < 3; k++) {
          kp.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
          kn.push(norm.getX(i + k), norm.getY(i + k), norm.getZ(i + k));
          kc.push(col.getX(i + k), col.getY(i + k), col.getZ(i + k));
        }
      }
    }
    g.dispose();
    if (kp.length > 0) {
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(kn, 3));
      out.setAttribute('color', new THREE.Float32BufferAttribute(kc, 3));
      this.buckets[bucket].push(out);
    }
  }

  flush(
    parent: THREE.Object3D,
    mats: { matte: THREE.Material; glossy: THREE.Material; emissive: THREE.Material },
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  ) {
    (['matte', 'glossy', 'emissive'] as const).forEach((k) => {
      const list = this.buckets[k];
      if (list.length === 0) return;
      const merged = mergeGeometries(list, false);
      for (const g of list) g.dispose();
      if (!merged) return;
      trackGeo(merged);
      const mesh = new THREE.Mesh(merged, mats[k]);
      mesh.receiveShadow = k !== 'emissive';
      parent.add(mesh);
    });
  }
}

function makeRoomPlaqueTex(
  label: string,
  aniso: number,
  bgHex: string,
  borderHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = borderHex;
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 112);
  g.strokeStyle = accentHex;
  g.lineWidth = 3;
  g.strokeRect(18, 18, 476, 92);
  g.fillStyle = accentHex;
  for (const [dx, dy, dr] of [[44, 64, 9], [468, 64, 9]] as const) {
    g.beginPath();
    g.arc(dx, dy, dr, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#fff9e6';
  g.font = 'bold 34px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, aniso);
  return tex;
}

export function createTopRoomPlaqueTexture(roomId: TopRoomId, aniso: number): THREE.CanvasTexture {
  if (roomId === GRAND_LODGE_OBSERVATORY_ID) {
    return makeRoomPlaqueTex('OBSERVATORY', aniso, '#1b2654', '#f0c869', '#8ce8ff');
  }
  if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID) {
    return makeRoomPlaqueTex('COSTUME ATTIC', aniso, '#5b2247', '#f0c869', '#ffb8d2');
  }
  return makeRoomPlaqueTex('TOY WORKSHOP', aniso, '#7c3424', '#f0c869', '#8be89c');
}

function makeRoomFloorTex(roomId: TopRoomId, aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  if (roomId === GRAND_LODGE_OBSERVATORY_ID) {
    g.fillStyle = '#182147';
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#334685';
    g.lineWidth = 3;
    for (let i = 0; i < 512; i += 64) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
    }
    g.fillStyle = '#e6c05c';
    for (let r = 32; r < 512; r += 64) {
      for (let k = 32; k < 512; k += 64) {
        g.beginPath(); g.arc(k, r, 3, 0, Math.PI * 2); g.fill();
      }
    }
  } else if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID) {
    g.fillStyle = '#9c6841';
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      g.fillStyle = y % 64 === 0 ? '#a87249' : '#94613b';
      g.fillRect(0, y + 1, 512, 30);
      g.fillStyle = '#6e4527';
      g.fillRect(0, y, 512, 2);
    }
  } else {
    // Toy Workshop warm sunlit maple checkerboard
    const sz = 64;
    for (let r = 0; r < 8; r++) {
      for (let k = 0; k < 8; k++) {
        g.fillStyle = (r + k) % 2 === 0 ? '#f0d8a8' : '#e2c28b';
        g.fillRect(k * sz, r * sz, sz, sz);
        g.strokeStyle = 'rgba(135, 86, 42, 0.25)';
        g.strokeRect(k * sz + 1, r * sz + 1, sz - 2, sz - 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  tex.anisotropy = Math.min(4, aniso);
  return tex;
}

function makeRoomWallTex(roomId: TopRoomId, aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  if (roomId === GRAND_LODGE_OBSERVATORY_ID) {
    const gr = g.createLinearGradient(0, 0, 0, 340);
    gr.addColorStop(0, '#121a3b');
    gr.addColorStop(1, '#223166');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 340);
    g.fillStyle = '#ffe994';
    for (let i = 0; i < 42; i++) {
      const sx = (i * 73 + 29) % 512;
      const sy = (i * 47 + 19) % 310;
      g.beginPath(); g.arc(sx, sy, (i % 3) + 1.4, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = '#d9ac4b';
    g.fillRect(0, 336, 512, 14);
    g.fillStyle = '#472d1c';
    g.fillRect(0, 350, 512, 162);
    g.strokeStyle = '#694329';
    g.lineWidth = 4;
    for (let x = 16; x < 512; x += 64) {
      g.strokeRect(x, 366, 48, 130);
    }
  } else if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID) {
    for (let x = 0; x < 512; x += 32) {
      g.fillStyle = (x / 32) % 2 === 0 ? '#783457' : '#662949';
      g.fillRect(x, 0, 32, 340);
    }
    g.fillStyle = '#e5bc5b';
    g.fillRect(0, 332, 512, 14);
    g.fillStyle = '#734526';
    g.fillRect(0, 346, 512, 166);
    g.strokeStyle = '#573219';
    g.lineWidth = 4;
    for (let x = 12; x < 512; x += 64) g.strokeRect(x, 360, 52, 140);
  } else {
    g.fillStyle = '#fdf3dc';
    g.fillRect(0, 0, 512, 320);
    // Cute colorful workshop bunting triangles along upper wall
    const bCols = ['#e85d5d', '#4ea8de', '#ffd54f', '#6bc76b'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = bCols[i % bCols.length];
      g.beginPath();
      g.moveTo(i * 64 + 4, 24);
      g.lineTo(i * 64 + 60, 24);
      g.lineTo(i * 64 + 32, 86);
      g.closePath();
      g.fill();
    }
    g.fillStyle = '#d98a42';
    g.fillRect(0, 316, 512, 14);
    g.fillStyle = '#8ad1b6';
    g.fillRect(0, 330, 512, 182);
    g.strokeStyle = '#6fb89d';
    g.lineWidth = 3;
    for (let x = 0; x < 512; x += 32) {
      g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 512); g.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = Math.min(4, aniso);
  return tex;
}

function makeStarDomeTex(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const rad = g.createRadialGradient(256, 256, 20, 256, 256, 256);
  rad.addColorStop(0, '#273a7a');
  rad.addColorStop(0.6, '#15204d');
  rad.addColorStop(1, '#0b102b');
  g.fillStyle = rad;
  g.fillRect(0, 0, 512, 512);
  // Constellation rings & brass ribs
  g.strokeStyle = 'rgba(240, 200, 105, 0.55)';
  g.lineWidth = 4;
  for (const r of [90, 175, 242]) {
    g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath();
    g.moveTo(256, 256);
    g.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256);
    g.stroke();
  }
  // Sparkling starfield
  for (let i = 0; i < 95; i++) {
    const a = i * 2.39996;
    const rr = Math.sqrt(i / 95) * 240;
    const sx = 256 + Math.cos(a) * rr;
    const sy = 256 + Math.sin(a) * rr;
    g.fillStyle = i % 5 === 0 ? '#9be8ff' : i % 3 === 0 ? '#ffe787' : '#ffffff';
    g.beginPath();
    g.arc(sx, sy, i % 7 === 0 ? 4 : 2.1, 0, Math.PI * 2);
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, aniso);
  return tex;
}

function buildMiniTreasureGroup(
  def: TopRoomTreasureDef,
  mats: { matte: THREE.Material; glossy: THREE.Material; emissive: THREE.Material },
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const b = new BatchBuilder();
  b.add('glossy', new THREE.CylinderGeometry(0.18, 0.22, 0.06, 10), 0xdfb255, 0, 0.03, 0);
  if (def.shape === 'gem') {
    b.add('emissive', new THREE.OctahedronGeometry(0.19, 0), def.accentHex, 0, 0.26, 0);
  } else if (def.shape === 'sphere') {
    b.add('glossy', new THREE.SphereGeometry(0.19, 10, 8), def.accentHex, 0, 0.25, 0);
    b.add('emissive', new THREE.TorusGeometry(0.24, 0.025, 6, 14), 0xffe47a, 0, 0.25, 0, Math.PI * 0.35, 0, 0);
  } else if (def.shape === 'cylinder') {
    b.add('glossy', new THREE.CylinderGeometry(0.15, 0.16, 0.3, 10), def.accentHex, 0, 0.21, 0);
    b.add('glossy', new THREE.CylinderGeometry(0.22, 0.22, 0.05, 10), 0xdfb255, 0, 0.09, 0);
  } else if (def.shape === 'cone') {
    b.add('glossy', new THREE.ConeGeometry(0.18, 0.34, 10), def.accentHex, 0, 0.23, 0);
    b.add('emissive', new THREE.SphereGeometry(0.06, 8, 6), 0xfff5c2, 0, 0.42, 0);
  } else if (def.shape === 'torus') {
    b.add('glossy', new THREE.TorusGeometry(0.17, 0.055, 8, 16), def.accentHex, 0, 0.25, 0);
  } else {
    b.add('glossy', new THREE.BoxGeometry(0.28, 0.24, 0.22), def.accentHex, 0, 0.19, 0);
    b.add('glossy', new THREE.BoxGeometry(0.3, 0.06, 0.24), 0xf4c430, 0, 0.22, 0);
  }
  b.flush(g, mats, trackGeo);
  return g;
}

// Shared inward-only room shell + arched EXIT TO HALL south door + 6-treasure display shelf
function buildBaseTopRoomShell(
  roomId: TopRoomId,
  aniso: number,
  vcMats: { matte: THREE.Material; glossy: THREE.Material; emissive: THREE.Material },
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  shelfLocal: { x: number; z: number },
  doorColorHex: number,
  plaqueBgHex: string,
  ceilHex: number,
) {
  const cfg = LODGE_WING_ROOM_MAP[roomId];
  const W = cfg.halfW * 2;
  const D = cfg.halfD * 2;
  const H = cfg.height;

  const roomGroup = new THREE.Group();
  roomGroup.name = `lodge_top_room_${roomId}`;
  roomGroup.position.set(cfg.centerX, 0, cfg.centerZ);
  roomGroup.visible = false;

  const colliders: RoomBoxCollider[] = [];
  const addBox = (minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number, blocksCamera = true) => {
    colliders.push({
      minX: cfg.centerX + minX,
      maxX: cfg.centerX + maxX,
      minY,
      maxY,
      minZ: cfg.centerZ + minZ,
      maxZ: cfg.centerZ + maxZ,
      blocksCamera,
    });
  };

  const floorTex = trackTex(makeRoomFloorTex(roomId, aniso));
  const wallTex = trackTex(makeRoomWallTex(roomId, aniso));
  const floorMat = trackMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.05 }));
  const wallMat = trackMat(new THREE.MeshLambertMaterial({ map: wallTex }));
  const ceilMat = trackMat(new THREE.MeshLambertMaterial({ color: ceilHex }));

  const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 0.6, 0.4, D + 0.6)), floorMat);
  floorMesh.position.set(0, -0.2, 0);
  floorMesh.receiveShadow = true;
  roomGroup.add(floorMesh);

  const wallDefs: Array<[number, number, number, number, number, number]> = [
    [W + 0.4, H, 0, H * 0.5, -cfg.halfD, 0],
    [W + 0.4, H, 0, H * 0.5, cfg.halfD, Math.PI],
    [D + 0.4, H, -cfg.halfW, H * 0.5, 0, Math.PI * 0.5],
    [D + 0.4, H, cfg.halfW, H * 0.5, 0, -Math.PI * 0.5],
  ];
  const wallGeos: THREE.BufferGeometry[] = [];
  for (const [pw, ph, px, py, pz, ry] of wallDefs) {
    const g = new THREE.PlaneGeometry(pw, ph);
    const nonIdx = g.index ? g.toNonIndexed() : g.clone();
    g.dispose();
    _e.set(0, ry, 0, 'YXZ');
    _q.setFromEuler(_e);
    _v.set(px, py, pz);
    _s.set(1, 1, 1);
    _m4.compose(_v, _q, _s);
    nonIdx.applyMatrix4(_m4);
    wallGeos.push(nonIdx);
  }
  const mergedWalls = mergeGeometries(wallGeos, false);
  for (const g of wallGeos) g.dispose();
  if (mergedWalls) {
    trackGeo(mergedWalls);
    roomGroup.add(new THREE.Mesh(mergedWalls, wallMat));
  }

  const ceilPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W + 0.4, D + 0.4)), ceilMat);
  ceilPlane.position.set(0, H, 0);
  ceilPlane.rotation.x = Math.PI * 0.5;
  roomGroup.add(ceilPlane);

  const batch = new BatchBuilder();
  // Arched South EXIT TO HALL door directly behind spawn (inward-only for smooth camera!)
  batch.addInward('glossy', new THREE.BoxGeometry(4.4, 4.1, 0.4), 0xdfb255, 0, 0, -1, 0, 2.05, 10.82);
  batch.addInward('matte', new THREE.BoxGeometry(3.65, 3.7, 0.34), doorColorHex, 0, 0, -1, 0, 1.85, 10.72);
  batch.addInward('glossy', new THREE.TorusGeometry(1.85, 0.16, 8, 16, Math.PI), 0xdfb255, 0, 0, -1, 0, 3.9, 10.72);
  batch.add('emissive', new THREE.CircleGeometry(1.75, 16, 0, Math.PI), 0xfff5d6, 0, 3.9, 10.68, 0, Math.PI, 0);
  batch.addInward('glossy', new THREE.TorusGeometry(0.18, 0.05, 7, 12), 0xf4cc62, 0, 0, -1, -0.42, 1.85, 10.52);
  batch.addInward('glossy', new THREE.TorusGeometry(0.18, 0.05, 7, 12), 0xf4cc62, 0, 0, -1, 0.42, 1.85, 10.52);
  // Welcome rug directly in front of exit door
  batch.add('matte', new THREE.BoxGeometry(3.8, 0.04, 1.8), 0xdfb255, 0, 0.025, 8.8);
  batch.add('matte', new THREE.BoxGeometry(3.3, 0.04, 1.4), doorColorHex, 0, 0.055, 8.8);

  // North Wall 6-Treasure Display Shelf Cabinet
  batch.add('matte', new THREE.BoxGeometry(4.4, 2.68, 0.14), 0x3b281c, shelfLocal.x, 1.38, -10.84);
  batch.add('glossy', new THREE.BoxGeometry(0.22, 2.74, 0.9), 0x7d4c27, shelfLocal.x - 2.2, 1.38, -10.44);
  batch.add('glossy', new THREE.BoxGeometry(0.22, 2.74, 0.9), 0x7d4c27, shelfLocal.x + 2.2, 1.38, -10.44);
  batch.add('glossy', new THREE.BoxGeometry(4.68, 0.24, 0.98), 0xdfb255, shelfLocal.x, 2.78, -10.42);
  batch.add('glossy', new THREE.BoxGeometry(4.48, 0.16, 0.9), 0x9c6638, shelfLocal.x, 1.62, -10.42);
  batch.add('glossy', new THREE.BoxGeometry(4.48, 0.16, 0.9), 0x9c6638, shelfLocal.x, 0.72, -10.42);
  batch.add('glossy', new THREE.BoxGeometry(4.56, 0.22, 0.94), 0x6f4322, shelfLocal.x, 0.11, -10.42);
  addBox(shelfLocal.x - 2.38, shelfLocal.x + 2.38, 0, 2.95, -10.96, -9.85, true);

  // EXIT TO HALL plaque
  const exitTex = trackTex(makeRoomPlaqueTex('EXIT TO HALL', aniso, plaqueBgHex, '#f0c869', '#ffe8a3'));
  const exitMat = trackMat(new THREE.MeshBasicMaterial({ map: exitTex }));
  const exitPlaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 0.78)), exitMat);
  exitPlaque.position.set(0, 6.18, 10.65);
  exitPlaque.rotation.y = Math.PI;
  roomGroup.add(exitPlaque);

  // 6-Treasure shelf slots + gold outlines
  const shelfSlots: Array<{ id: string; foundGroup: THREE.Group; outlineMesh: THREE.Mesh }> = [];
  const outlineMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xe6b84c, transparent: true, opacity: 0.86 }));
  const outlineGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.04, 8, 18));
  TOP_ROOM_TREASURES[roomId].forEach((tDef, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const sx = shelfLocal.x + (col - 1) * 1.28;
    const sy = row === 0 ? 1.72 : 0.82;
    const sz = -10.3;
    const foundGroup = buildMiniTreasureGroup(tDef, vcMats, trackGeo);
    foundGroup.position.set(sx, sy, sz);
    foundGroup.scale.setScalar(1.22);
    foundGroup.visible = false;
    roomGroup.add(foundGroup);

    const outlineMesh = new THREE.Mesh(outlineGeo, outlineMat);
    outlineMesh.position.set(sx, sy + 0.34, sz);
    roomGroup.add(outlineMesh);
    shelfSlots.push({ id: tDef.id, foundGroup, outlineMesh });
  });

  return { roomGroup, colliders, addBox, batch, shelfSlots };
}

// ============================================================================
// Top-Floor Rooms Runtime Controller
// ============================================================================
export interface TopRoomsController {
  buildRoom: (
    roomId: TopRoomId,
    aniso: number,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T,
    trackTex: <T extends THREE.Texture>(t: T) => T,
  ) => BuiltWingRoom;
  getFloorHeight: (roomId: TopRoomId, lx: number, lz: number) => number;
  setActiveRoom: (roomId: string | null) => void;
  syncFromSave: (lodgeState: LodgeSaveState) => void;
  update: (time: number, dt: number, roomId: string | null) => void;
  resolveInteraction: (
    roomId: TopRoomId,
    playerPos: THREE.Vector3,
    lodgeState: LodgeSaveState,
    callbacks: TopRoomCallbacks,
    onOpenCard: (roomId: string, x: number, z: number) => void,
  ) => TopRoomInteraction | null;
  onRoomSearchCompleted: (
    roomId: TopRoomId,
    lodgeState: LodgeSaveState,
    callbacks: TopRoomCallbacks,
  ) => boolean;
  getHudState: (roomId: string | null) => LodgeHuntHudState | null;
  setAudioConfig: (enabled: boolean, volume: number) => void;
}

export function createTopRoomsController(
  vcMats: { matte: THREE.Material; glossy: THREE.Material; emissive: THREE.Material },
): TopRoomsController {
  const audio = new TopRoomsSynthAudio();

  // Treasure shelf slots per room
  const shelvesByRoom = new Map<TopRoomId, Array<{ id: string; foundGroup: THREE.Group; outlineMesh: THREE.Mesh }>>();

  // --- OBSERVATORY RUNTIME ---
  const OBS_SHELF = { x: -4.2, z: -10.35 };
  const OBS_TELESCOPE_CTRL = { x: 0, z: 2.35 };
  const OBS_GLOBE_POS = { x: -8.8, z: -1.4 };
  const OBS_MOON_PAD = { x: 8.8, z: -1.4 };
  const OBS_CHALLENGE_DESK = { x: 4.8, z: -9.4 };
  const OBS_PODIUMS: ReadonlyArray<{ id: string; name: string; x: number; z: number; hex: number }> = [
    { id: 'const_carrot', name: 'Great Carrot Star', x: -6.8, z: -6.4, hex: 0xffa63d },
    { id: 'const_rabbit', name: 'Moon Rabbit Star', x: 6.8, z: -6.4, hex: 0x8ef2ff },
    { id: 'const_crown', name: 'Alpine Crown Star', x: 0, z: -7.8, hex: 0xffe46b },
  ];
  let obsTelescopePivot: THREE.Group | null = null;
  let obsOrreryPivot: THREE.Group | null = null;
  let obsGlobePivot: THREE.Group | null = null;
  let obsMoonRocksInst: THREE.InstancedMesh | null = null;
  let obsShootingStarsInst: THREE.InstancedMesh | null = null;
  const obsPodiumOrbs: THREE.Mesh[] = [];
  let obsTelescopeTimer = 0;
  let obsGlobeTimer = 0;
  let obsMoonTimer = 0;
  let obsChallengeActive = false;
  let obsChallengeStep = 0;

  // --- COSTUME ATTIC RUNTIME ---
  const ATTIC_SHELF = { x: -4.4, z: -10.35 };
  const ATTIC_MIRROR_POS = { x: 0, z: -4.6 };
  const ATTIC_TRUNK_POS = { x: -8.6, z: -0.8 };
  const ATTIC_WIG_POS = { x: 8.6, z: -0.8 };
  const ATTIC_PORTRAIT_POS = { x: 5.4, z: -9.2 };
  const ATTIC_RACKS: ReadonlyArray<{ id: string; name: string; piece: string; x: number; z: number; hex: number }> = [
    { id: 'rack_hat', name: 'Royal Plume Hat Rack', piece: 'Plumed Hat', x: -7.6, z: -6.6, hex: 0xffc857 },
    { id: 'rack_cape', name: 'Velvet Cape Rack', piece: 'Velvet Cape', x: 0, z: -8.8, hex: 0xd9487b },
    { id: 'rack_prop', name: 'Golden Scepter Stand', piece: 'Star Scepter', x: 7.6, z: -6.6, hex: 0x76e0d8 },
  ];
  let atticMirrorsGroup: THREE.Group | null = null;
  let atticTrunkLid: THREE.Group | null = null;
  let atticWigCarousel: THREE.Group | null = null;
  let atticConfettiInst: THREE.InstancedMesh | null = null;
  const atticRackGems: THREE.Mesh[] = [];
  let atticMirrorTimer = 0;
  let atticTrunkTimer = 0;
  let atticWigTimer = 0;
  let atticChallengeActive = false;
  let atticCollectedRacks = new Set<string>();

  // --- TOY WORKSHOP RUNTIME ---
  const TOY_SHELF = { x: -4.4, z: -10.35 };
  const TOY_WHISTLE_POS = { x: 0, z: -4.8 };
  const TOY_JACK_POS = { x: -8.6, z: -0.8 };
  const TOY_GEARS_POS = { x: 8.6, z: -0.8 };
  const TOY_STATION_POS = { x: 5.2, z: -9.4 };
  const TOY_LOOSE_GEARS: ReadonlyArray<{ id: string; label: string; x: number; z: number }> = [
    { id: 'gear_nw', label: 'Sprocket Gear #1', x: -6.4, z: -6.5 },
    { id: 'gear_se', label: 'Brass Pinion #2', x: 6.4, z: 4.4 },
    { id: 'gear_sw', label: 'Flywheel Gear #3', x: -5.8, z: 5.2 },
  ];
  const toyTrainCars: THREE.Group[] = [];
  let toyTrainSteamInst: THREE.InstancedMesh | null = null;
  let toyJackHead: THREE.Group | null = null;
  let toyGearWallPivot: THREE.Group | null = null;
  let toyWhistleLever: THREE.Group | null = null;
  const toyGearPickups: Array<{ id: string; label: string; mesh: THREE.Group; x: number; z: number; found: boolean }> = [];
  let toyTrainAngle = 0;
  let toyTrainTurboTimer = 0;
  let toyJackTimer = 0;
  let toyGearSpinTimer = 0;
  let toyChallengeActive = false;
  let toyGearsFound = 0;

  const syncShelf = (roomId: TopRoomId, lodgeState: LodgeSaveState) => {
    const slots = shelvesByRoom.get(roomId);
    if (!slots) return;
    const foundSet = new Set(lodgeState.roomTreasures?.[roomId] ?? []);
    for (const s of slots) {
      const has = foundSet.has(s.id);
      s.foundGroup.visible = has;
      s.outlineMesh.visible = !has;
    }
  };

  const resetChallenges = () => {
    obsChallengeActive = false;
    obsChallengeStep = 0;
    for (const orb of obsPodiumOrbs) orb.visible = false;

    atticChallengeActive = false;
    atticCollectedRacks.clear();
    for (const gem of atticRackGems) gem.visible = false;

    toyChallengeActive = false;
    toyGearsFound = 0;
    for (const gp of toyGearPickups) {
      gp.found = false;
      gp.mesh.visible = false;
    }
  };

  const checkMilestones = (roomId: TopRoomId, lodgeState: LodgeSaveState, callbacks: TopRoomCallbacks) => {
    const rw = TOP_ROOM_REWARDS[roomId];
    const count = (lodgeState.roomTreasures?.[roomId] ?? []).length;
    if (count >= 2) callbacks.grantDecorItem(rw.twoTreasures, `${rw.roomLabel} (2/6 Treasures)`);
    if (count >= 4) callbacks.grantDecorItem(rw.fourTreasures, `${rw.roomLabel} (4/6 Treasures)`);
    if (count >= TOP_ROOM_TREASURES[roomId].length) {
      callbacks.grantDecorItem(rw.allSixTreasures, `${rw.roomLabel} Complete (6/6 Treasures!)`);
    }
  };

  // ==========================================================================
  // 1. STARLIGHT OBSERVATORY BUILDER
  // ==========================================================================
  const buildObservatory = (
    aniso: number,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T,
    trackTex: <T extends THREE.Texture>(t: T) => T,
  ): BuiltWingRoom => {
    const { roomGroup, colliders, addBox, batch, shelfSlots } = buildBaseTopRoomShell(
      GRAND_LODGE_OBSERVATORY_ID,
      aniso,
      vcMats,
      trackGeo,
      trackMat,
      trackTex,
      OBS_SHELF,
      0x2b417d,
      '#1b2654',
      0x131d45,
    );
    shelvesByRoom.set(GRAND_LODGE_OBSERVATORY_ID, shelfSlots);

    // Starry dome disc overhead
    const domeTex = trackTex(makeStarDomeTex(aniso));
    const domeMat = trackMat(new THREE.MeshBasicMaterial({ map: domeTex }));
    const domeDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(9.6, 24)), domeMat);
    domeDisc.position.set(0, 8.95, -0.6);
    domeDisc.rotation.x = Math.PI * 0.5;
    roomGroup.add(domeDisc);

    // Brass corner pillars & glowing star sconces
    for (const [cx, cz] of [[-12.6, -9.6], [12.6, -9.6], [-12.6, 9.6], [12.6, 9.6]] as const) {
      batch.add('matte', new THREE.CylinderGeometry(0.55, 0.65, 8.8, 10), 0x26356b, cx, 4.4, cz);
      batch.add('glossy', new THREE.TorusGeometry(0.66, 0.09, 8, 14), 0xe6b84c, cx, 0.5, cz, Math.PI * 0.5, 0, 0);
      batch.add('glossy', new THREE.TorusGeometry(0.6, 0.09, 8, 14), 0xe6b84c, cx, 8.3, cz, Math.PI * 0.5, 0, 0);
      batch.add('emissive', new THREE.OctahedronGeometry(0.28, 0), 0xffe88c, cx * 0.9, 5.1, cz * 0.88);
      addBox(cx - 0.8, cx + 0.8, 0, 9, cz - 0.8, cz + 0.8, true);
    }

    // Centerpiece: Raised Brass Zodiac Floor Ring & Telescope Base Pedestal (x=0, z=-1.2)
    batch.add('matte', new THREE.CylinderGeometry(4.4, 4.6, 0.08, 24), 0x202d5c, 0, 0.04, -1.2);
    batch.add('glossy', new THREE.TorusGeometry(4.35, 0.09, 8, 28), 0xe6b84c, 0, 0.1, -1.2, Math.PI * 0.5, 0, 0);
    batch.add('matte', new THREE.CylinderGeometry(1.45, 1.85, 1.35, 16), 0x4b2e1b, 0, 0.68, -1.2);
    batch.add('glossy', new THREE.CylinderGeometry(1.1, 1.35, 0.35, 16), 0xe6b84c, 0, 1.48, -1.2);
    batch.add('glossy', new THREE.BoxGeometry(0.35, 1.45, 0.45), 0xdba942, -0.75, 2.2, -1.2);
    batch.add('glossy', new THREE.BoxGeometry(0.35, 1.45, 0.45), 0xdba942, 0.75, 2.2, -1.2);
    // Brass hand-crank control pedestal south of telescope
    batch.add('matte', new THREE.CylinderGeometry(0.35, 0.45, 1.15, 10), 0x4b2e1b, OBS_TELESCOPE_CTRL.x, 0.58, OBS_TELESCOPE_CTRL.z);
    batch.add('glossy', new THREE.TorusGeometry(0.38, 0.06, 8, 16), 0xf4c852, OBS_TELESCOPE_CTRL.x, 1.25, OBS_TELESCOPE_CTRL.z);
    addBox(-1.95, 1.95, 0, 4.5, -3.15, 0.75, false);

    // East Star-Chart Challenge Desk
    batch.add('matte', new THREE.BoxGeometry(2.8, 1.1, 1.35), 0x4b2e1b, OBS_CHALLENGE_DESK.x, 0.55, OBS_CHALLENGE_DESK.z);
    batch.add('emissive', new THREE.BoxGeometry(2.3, 0.08, 0.95), 0x72d8ff, OBS_CHALLENGE_DESK.x, 1.14, OBS_CHALLENGE_DESK.z);
    addBox(OBS_CHALLENGE_DESK.x - 1.5, OBS_CHALLENGE_DESK.x + 1.5, 0, 1.5, OBS_CHALLENGE_DESK.z - 0.8, OBS_CHALLENGE_DESK.z + 0.8, false);

    // 3 Constellation Podiums (for Match 3 Constellations challenge!)
    obsPodiumOrbs.length = 0;
    const podOrbGeo = trackGeo(new THREE.OctahedronGeometry(0.38, 0));
    OBS_PODIUMS.forEach((p) => {
      batch.add('matte', new THREE.CylinderGeometry(0.45, 0.58, 1.1, 10), 0x26356b, p.x, 0.55, p.z);
      batch.add('glossy', new THREE.TorusGeometry(0.5, 0.06, 6, 14), 0xe6b84c, p.x, 1.12, p.z, Math.PI * 0.5, 0, 0);
      addBox(p.x - 0.65, p.x + 0.65, 0, 1.4, p.z - 0.65, p.z + 0.65, false);
      const orbMat = trackMat(new THREE.MeshBasicMaterial({ color: p.hex }));
      const orb = new THREE.Mesh(podOrbGeo, orbMat);
      orb.position.set(p.x, 1.75, p.z);
      orb.visible = false;
      roomGroup.add(orb);
      obsPodiumOrbs.push(orb);
    });

    // West Celestial Globe Stand + East Moon-Gravity Pad
    batch.add('matte', new THREE.CylinderGeometry(0.65, 0.85, 0.85, 12), 0x4b2e1b, OBS_GLOBE_POS.x, 0.42, OBS_GLOBE_POS.z);
    addBox(OBS_GLOBE_POS.x - 0.95, OBS_GLOBE_POS.x + 0.95, 0, 2.2, OBS_GLOBE_POS.z - 0.95, OBS_GLOBE_POS.z + 0.95, false);
    batch.add('glossy', new THREE.CylinderGeometry(1.45, 1.6, 0.22, 18), 0x2f4380, OBS_MOON_PAD.x, 0.11, OBS_MOON_PAD.z);
    batch.add('emissive', new THREE.TorusGeometry(1.38, 0.06, 6, 22), 0x8ef2ff, OBS_MOON_PAD.x, 0.24, OBS_MOON_PAD.z, Math.PI * 0.5, 0, 0);

    batch.flush(roomGroup, vcMats, trackGeo);

    // Animated Giant Brass Telescope Barrel
    obsTelescopePivot = new THREE.Group();
    obsTelescopePivot.position.set(0, 2.65, -1.2);
    const tb = new BatchBuilder();
    tb.add('glossy', new THREE.CylinderGeometry(0.52, 0.72, 5.4, 16), 0xe6b84c, 0, 0.7, -0.5, -0.82, 0, 0);
    tb.add('glossy', new THREE.CylinderGeometry(0.66, 0.66, 0.55, 16), 0xf4cf68, 0, 2.55, -2.55, -0.82, 0, 0);
    tb.add('emissive', new THREE.CircleGeometry(0.58, 16), 0x99f2ff, 0, 2.74, -2.76, -0.82, 0, 0);
    tb.add('matte', new THREE.CylinderGeometry(0.24, 0.34, 1.0, 12), 0x26356b, 0, -1.25, 1.55, -0.82, 0, 0);
    tb.flush(obsTelescopePivot, vcMats, trackGeo);
    roomGroup.add(obsTelescopePivot);

    // Animated Orbiting 5-Planet Solar System Orrery suspended overhead (y = 6.2)
    obsOrreryPivot = new THREE.Group();
    obsOrreryPivot.position.set(0, 6.2, -1.2);
    const ob = new BatchBuilder();
    ob.add('emissive', new THREE.SphereGeometry(0.75, 14, 12), 0xffd54f, 0, 0, 0);
    const planets: Array<[number, number, number, number]> = [
      [1.8, 0.28, 0xff8a65, 0.2],
      [2.8, 0.36, 0x64b5f6, 1.7],
      [3.8, 0.48, 0xce93d8, 3.1],
      [4.9, 0.34, 0x80deea, 4.6],
      [5.9, 0.42, 0xffcc80, 5.7],
    ];
    for (const [rad, pr, col, ang] of planets) {
      ob.add('glossy', new THREE.TorusGeometry(rad, 0.035, 6, 32), 0xdfb255, 0, 0, 0, Math.PI * 0.5, 0, 0);
      ob.add('glossy', new THREE.SphereGeometry(pr, 12, 10), col, Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
      if (col === 0xce93d8) {
        ob.add('glossy', new THREE.TorusGeometry(pr * 1.65, 0.055, 6, 18), 0xffe082, Math.cos(ang) * rad, 0, Math.sin(ang) * rad, Math.PI * 0.35, 0.3, 0);
      }
    }
    ob.flush(obsOrreryPivot, vcMats, trackGeo);
    roomGroup.add(obsOrreryPivot);

    // Animated Spinning Star Globe (Silly Toy 2)
    obsGlobePivot = new THREE.Group();
    obsGlobePivot.position.set(OBS_GLOBE_POS.x, 1.75, OBS_GLOBE_POS.z);
    const gb = new BatchBuilder();
    gb.add('glossy', new THREE.SphereGeometry(0.74, 14, 12), 0x1d3478, 0, 0, 0);
    gb.add('glossy', new THREE.TorusGeometry(0.92, 0.06, 8, 22), 0xf0c85c, 0, 0, 0, 0, 0.3, 0.3);
    gb.add('emissive', new THREE.TorusGeometry(0.76, 0.03, 6, 20), 0xffe885, 0, 0, 0, Math.PI * 0.38, 0.2, 0);
    gb.flush(obsGlobePivot, vcMats, trackGeo);
    roomGroup.add(obsGlobePivot);

    // Instanced Floating Moon Rocks (Silly Toy 3) + Shooting Stars (Silly Toy 1)
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(0.26, 0));
    const rockMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xb9d8f5, emissive: 0x3b6ea5, emissiveIntensity: 0.4 }));
    obsMoonRocksInst = new THREE.InstancedMesh(rockGeo, rockMat, 8);
    obsMoonRocksInst.frustumCulled = false;
    roomGroup.add(obsMoonRocksInst);

    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.22, 0));
    const starMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xfff099 }));
    obsShootingStarsInst = new THREE.InstancedMesh(starGeo, starMat, 18);
    obsShootingStarsInst.frustumCulled = false;
    for (let i = 0; i < 18; i++) {
      _m4.makeScale(0, 0, 0);
      obsShootingStarsInst.setMatrixAt(i, _m4);
    }
    obsShootingStarsInst.instanceMatrix.needsUpdate = true;
    roomGroup.add(obsShootingStarsInst);

    return {
      id: GRAND_LODGE_OBSERVATORY_ID,
      group: roomGroup,
      colliders,
      animatedBubbles: [],
      goldenCarrotGroup: null,
      updateCustom: (time, _dt, lodgeState) => {
        syncShelf(GRAND_LODGE_OBSERVATORY_ID, lodgeState);
        if (obsOrreryPivot) obsOrreryPivot.rotation.y = time * 0.32;
        if (obsGlobePivot && obsGlobeTimer <= 0) obsGlobePivot.rotation.y = time * 0.45;
        if (obsMoonRocksInst) {
          const liftBoost = obsMoonTimer > 0 ? Math.sin((1 - obsMoonTimer / 2.2) * Math.PI) * 2.1 : 0;
          for (let i = 0; i < 8; i++) {
            const a = time * (obsMoonTimer > 0 ? 3.2 : 0.9) + (i / 8) * Math.PI * 2;
            const r = 0.85 + (i % 2) * 0.32;
            const y = 0.85 + Math.sin(time * 2.4 + i) * 0.2 + liftBoost * (0.7 + (i % 3) * 0.25);
            _v.set(OBS_MOON_PAD.x + Math.cos(a) * r, y, OBS_MOON_PAD.z + Math.sin(a) * r);
            _e.set(time + i, time * 1.3 + i, 0);
            _q.setFromEuler(_e);
            _s.setScalar(0.8 + (i % 3) * 0.16);
            _m4.compose(_v, _q, _s);
            obsMoonRocksInst.setMatrixAt(i, _m4);
          }
          obsMoonRocksInst.instanceMatrix.needsUpdate = true;
        }
        for (let i = 0; i < obsPodiumOrbs.length; i++) {
          const orb = obsPodiumOrbs[i];
          if (orb.visible) {
            orb.rotation.y = time * 2.4 + i;
            orb.position.y = 1.75 + Math.sin(time * 3.8 + i) * 0.14;
          }
        }
        for (let i = 0; i < shelfSlots.length; i++) {
          if (shelfSlots[i].foundGroup.visible) shelfSlots[i].foundGroup.rotation.y = time * 0.9 + i;
        }
      },
    };
  };

  // ==========================================================================
  // 2. COSTUME ATTIC BUILDER
  // ==========================================================================
  const buildCostumeAttic = (
    aniso: number,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T,
    trackTex: <T extends THREE.Texture>(t: T) => T,
  ): BuiltWingRoom => {
    const { roomGroup, colliders, addBox, batch, shelfSlots } = buildBaseTopRoomShell(
      GRAND_LODGE_COSTUME_ATTIC_ID,
      aniso,
      vcMats,
      trackGeo,
      trackMat,
      trackTex,
      ATTIC_SHELF,
      0x8c305e,
      '#5b2247',
      0x5e3b28,
    );
    shelvesByRoom.set(GRAND_LODGE_COSTUME_ATTIC_ID, shelfSlots);

    // Attic exposed ceiling rafters & glowing backstage fairy bulbs
    for (const rz of [-6.5, -1.5, 3.5]) {
      batch.add('matte', new THREE.BoxGeometry(27.2, 0.42, 0.4), 0x4f2e1b, 0, 8.72, rz);
      for (let bx = -10; bx <= 10; bx += 4) {
        batch.add('emissive', new THREE.SphereGeometry(0.18, 8, 6), 0xfff0a8, bx, 8.32, rz);
      }
    }

    // Centerpiece: Walkable Circular Plum Velvet Runway Stage (r=4.4, y=0.52) + South Cedar Steps!
    batch.add('glossy', new THREE.CylinderGeometry(4.45, 4.75, 0.52, 24), 0x7b2d56, 0, 0.26, -1.2);
    batch.add('glossy', new THREE.TorusGeometry(4.48, 0.08, 8, 28), 0xf0c248, 0, 0.52, -1.2, Math.PI * 0.5, 0, 0);
    batch.add('emissive', new THREE.CylinderGeometry(1.15, 1.15, 0.04, 16), 0xffe485, 0, 0.53, -1.2);
    // Two wide theater steps up onto the stage (z = 2.9..4.2)
    batch.add('matte', new THREE.BoxGeometry(3.4, 0.26, 0.85), 0x9c3b6c, 0, 0.13, 3.8);
    batch.add('matte', new THREE.BoxGeometry(3.4, 0.44, 0.7), 0x872f5c, 0, 0.22, 3.1);

    // Dramatic Velvet Stage Curtains flanking the Funhouse Mirrors behind the stage
    for (const side of [-1, 1]) {
      batch.add('matte', new THREE.CylinderGeometry(0.68, 0.85, 6.2, 10), 0x99264a, side * 4.4, 3.1, -5.2);
      batch.add('glossy', new THREE.TorusGeometry(0.74, 0.1, 8, 14), 0xf0c248, side * 4.4, 2.2, -5.2, Math.PI * 0.5, 0, 0);
      addBox(side * 4.4 - 0.9, side * 4.4 + 0.9, 0, 6.2, -6.0, -4.4, false);
    }

    // West Pop-Up Hat Trunk Base (Silly Toy 2)
    batch.add('matte', new THREE.BoxGeometry(2.4, 1.05, 1.45), 0x7a3d33, ATTIC_TRUNK_POS.x, 0.52, ATTIC_TRUNK_POS.z);
    batch.add('glossy', new THREE.BoxGeometry(0.18, 1.08, 1.5), 0xe6b84c, ATTIC_TRUNK_POS.x - 0.85, 0.54, ATTIC_TRUNK_POS.z);
    batch.add('glossy', new THREE.BoxGeometry(0.18, 1.08, 1.5), 0xe6b84c, ATTIC_TRUNK_POS.x + 0.85, 0.54, ATTIC_TRUNK_POS.z);
    addBox(ATTIC_TRUNK_POS.x - 1.35, ATTIC_TRUNK_POS.x + 1.35, 0, 1.5, ATTIC_TRUNK_POS.z - 0.85, ATTIC_TRUNK_POS.z + 0.85, false);

    // East Wig Carousel Stand Base (Silly Toy 3)
    batch.add('matte', new THREE.CylinderGeometry(0.75, 0.95, 0.42, 12), 0x6b3d22, ATTIC_WIG_POS.x, 0.21, ATTIC_WIG_POS.z);
    addBox(ATTIC_WIG_POS.x - 1.0, ATTIC_WIG_POS.x + 1.0, 0, 2.8, ATTIC_WIG_POS.z - 1.0, ATTIC_WIG_POS.z + 1.0, false);

    // Royal Portrait Challenge Easel (NE)
    batch.add('matte', new THREE.BoxGeometry(2.1, 2.5, 0.24), 0x734224, ATTIC_PORTRAIT_POS.x, 1.65, ATTIC_PORTRAIT_POS.z);
    batch.add('glossy', new THREE.BoxGeometry(1.85, 2.25, 0.28), 0xf0c248, ATTIC_PORTRAIT_POS.x, 1.65, ATTIC_PORTRAIT_POS.z);
    batch.add('matte', new THREE.BoxGeometry(1.55, 1.92, 0.3), 0x45265c, ATTIC_PORTRAIT_POS.x, 1.65, ATTIC_PORTRAIT_POS.z);
    batch.add('matte', new THREE.SphereGeometry(0.36, 10, 8), 0xfff0dc, ATTIC_PORTRAIT_POS.x, 1.68, ATTIC_PORTRAIT_POS.z + 0.16);
    batch.add('glossy', new THREE.ConeGeometry(0.28, 0.45, 8), 0xf0c248, ATTIC_PORTRAIT_POS.x, 2.15, ATTIC_PORTRAIT_POS.z + 0.16);
    addBox(ATTIC_PORTRAIT_POS.x - 1.2, ATTIC_PORTRAIT_POS.x + 1.2, 0, 3.0, ATTIC_PORTRAIT_POS.z - 0.5, ATTIC_PORTRAIT_POS.z + 0.5, false);

    // 3 Costume Racks for "Match the Royal Portrait" Challenge
    atticRackGems.length = 0;
    const gemGeo = trackGeo(new THREE.OctahedronGeometry(0.32, 0));
    ATTIC_RACKS.forEach((rk) => {
      batch.add('matte', new THREE.CylinderGeometry(0.45, 0.55, 0.14, 10), 0x6b3d22, rk.x, 0.07, rk.z);
      batch.add('glossy', new THREE.CylinderGeometry(0.08, 0.09, 1.9, 8), 0xe6b84c, rk.x, 1.0, rk.z);
      batch.add('matte', new THREE.SphereGeometry(0.32, 10, 8), rk.hex, rk.x, 2.02, rk.z);
      addBox(rk.x - 0.6, rk.x + 0.6, 0, 2.3, rk.z - 0.6, rk.z + 0.6, false);
      const gm = new THREE.Mesh(gemGeo, trackMat(new THREE.MeshBasicMaterial({ color: rk.hex })));
      gm.position.set(rk.x, 2.65, rk.z);
      gm.visible = false;
      roomGroup.add(gm);
      atticRackGems.push(gm);
    });

    batch.flush(roomGroup, vcMats, trackGeo);

    // Animated Trio of Wobbly Gilded Funhouse Mirrors (Silly Toy 1)
    atticMirrorsGroup = new THREE.Group();
    atticMirrorsGroup.position.set(ATTIC_MIRROR_POS.x, 0.52, ATTIC_MIRROR_POS.z);
    const mb = new BatchBuilder();
    for (const [mx, sx, sy, col] of [[-2.1, 0.78, 1.24, 0xd8f6ff], [0, 1.18, 1.05, 0xe8faff], [2.1, 1.32, 0.86, 0xffebf6]] as const) {
      mb.add('glossy', new THREE.BoxGeometry(1.55 * sx, 3.0 * sy, 0.22), 0xe8bc52, mx, 1.55 * sy, 0);
      mb.add('emissive', new THREE.BoxGeometry(1.25 * sx, 2.65 * sy, 0.25), col, mx, 1.55 * sy, 0.04);
      mb.add('glossy', new THREE.TorusGeometry(0.45 * sx, 0.07, 8, 16, Math.PI), 0xf4cf68, mx, 3.05 * sy, 0);
    }
    mb.flush(atticMirrorsGroup, vcMats, trackGeo);
    roomGroup.add(atticMirrorsGroup);
    addBox(-3.5, 3.5, 0, 4.2, ATTIC_MIRROR_POS.z - 0.45, ATTIC_MIRROR_POS.z + 0.45, false);

    // Animated Pop-Up Hat Trunk Lid (Silly Toy 2)
    atticTrunkLid = new THREE.Group();
    atticTrunkLid.position.set(ATTIC_TRUNK_POS.x, 1.05, ATTIC_TRUNK_POS.z - 0.72);
    const lb = new BatchBuilder();
    lb.add('matte', new THREE.BoxGeometry(2.46, 0.34, 1.48), 0x8f483b, 0, 0.17, 0.72);
    lb.add('glossy', new THREE.BoxGeometry(0.24, 0.24, 0.14), 0xf4c852, 0, 0.08, 1.48);
    lb.flush(atticTrunkLid, vcMats, trackGeo);
    roomGroup.add(atticTrunkLid);

    // Animated Spinning Wig Carousel (Silly Toy 3)
    atticWigCarousel = new THREE.Group();
    atticWigCarousel.position.set(ATTIC_WIG_POS.x, 0.4, ATTIC_WIG_POS.z);
    const wb = new BatchBuilder();
    wb.add('glossy', new THREE.CylinderGeometry(0.1, 0.12, 2.6, 10), 0xe6b84c, 0, 1.3, 0);
    const wigCols = [0xff8ab8, 0x7de2d8, 0xffe066, 0xc39bf5, 0xff9a62, 0x8ad98a];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const wx = Math.cos(a) * 0.82;
      const wz = Math.sin(a) * 0.82;
      wb.add('glossy', new THREE.BoxGeometry(0.85, 0.06, 0.06), 0xe6b84c, wx * 0.5, 1.95, wz * 0.5, 0, -a, 0);
      wb.add('matte', new THREE.SphereGeometry(0.28, 10, 8), wigCols[i], wx, 2.08, wz);
      wb.add('matte', new THREE.SphereGeometry(0.18, 8, 6), wigCols[i], wx * 1.16, 1.84, wz * 1.16);
    }
    wb.flush(atticWigCarousel, vcMats, trackGeo);
    roomGroup.add(atticWigCarousel);

    // Instanced Flying Hat/Ribbon Confetti Burst
    const confGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.12, 0.28));
    const confMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffd56b }));
    atticConfettiInst = new THREE.InstancedMesh(confGeo, confMat, 20);
    atticConfettiInst.frustumCulled = false;
    for (let i = 0; i < 20; i++) {
      _m4.makeScale(0, 0, 0);
      atticConfettiInst.setMatrixAt(i, _m4);
    }
    atticConfettiInst.instanceMatrix.needsUpdate = true;
    roomGroup.add(atticConfettiInst);

    return {
      id: GRAND_LODGE_COSTUME_ATTIC_ID,
      group: roomGroup,
      colliders,
      animatedBubbles: [],
      goldenCarrotGroup: null,
      updateCustom: (time, _dt, lodgeState) => {
        syncShelf(GRAND_LODGE_COSTUME_ATTIC_ID, lodgeState);
        if (atticWigCarousel && atticWigTimer <= 0) {
          atticWigCarousel.rotation.y = time * 0.45;
        }
        for (let i = 0; i < atticRackGems.length; i++) {
          const gm = atticRackGems[i];
          if (gm.visible) {
            gm.rotation.y = time * 2.5 + i;
            gm.position.y = 2.65 + Math.sin(time * 4 + i) * 0.14;
          }
        }
        for (let i = 0; i < shelfSlots.length; i++) {
          if (shelfSlots[i].foundGroup.visible) shelfSlots[i].foundGroup.rotation.y = time * 0.9 + i;
        }
      },
    };
  };

  // ==========================================================================
  // 3. TOY WORKSHOP BUILDER (With Real Running Toy Train Circling the Room!)
  // ==========================================================================
  const buildToyWorkshop = (
    aniso: number,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T,
    trackTex: <T extends THREE.Texture>(t: T) => T,
  ): BuiltWingRoom => {
    const { roomGroup, colliders, addBox, batch, shelfSlots } = buildBaseTopRoomShell(
      GRAND_LODGE_TOY_WORKSHOP_ID,
      aniso,
      vcMats,
      trackGeo,
      trackMat,
      trackTex,
      TOY_SHELF,
      0xc9423a,
      '#7c3424',
      0xf5e5c8,
    );
    shelvesByRoom.set(GRAND_LODGE_TOY_WORKSHOP_ID, shelfSlots);

    // Overhead Raised Wooden Toy Train Track looping cleanly around the whole room (y = 3.45 so bunny walks freely under it!)
    const trackRx = 9.4;
    const trackRz = 6.8;
    const trackY = 3.45;
    const segs = 36;
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const mx = Math.cos((a0 + a1) * 0.5) * trackRx;
      const mz = Math.sin((a0 + a1) * 0.5) * trackRz;
      const tx = -Math.sin((a0 + a1) * 0.5) * trackRx;
      const tz = Math.cos((a0 + a1) * 0.5) * trackRz;
      const yaw = Math.atan2(tx, tz);
      const len = Math.hypot(
        (Math.cos(a1) - Math.cos(a0)) * trackRx,
        (Math.sin(a1) - Math.sin(a0)) * trackRz,
      );
      batch.add('matte', new THREE.BoxGeometry(1.35, 0.16, len + 0.08), 0xa66b3a, mx, trackY, mz, 0, yaw, 0);
      batch.add('glossy', new THREE.BoxGeometry(0.12, 0.08, len + 0.06), 0xcfd8dc, mx - Math.cos(yaw) * 0.42, trackY + 0.12, mz + Math.sin(yaw) * 0.42, 0, yaw, 0);
      batch.add('glossy', new THREE.BoxGeometry(0.12, 0.08, len + 0.06), 0xcfd8dc, mx + Math.cos(yaw) * 0.42, trackY + 0.12, mz - Math.sin(yaw) * 0.42, 0, yaw, 0);
      // Trestle support pillars at the 4 wide corners (clear of walkways!)
      if (i % 9 === 4) {
        batch.add('matte', new THREE.BoxGeometry(0.45, trackY, 0.45), 0x8b5630, mx, trackY * 0.5, mz);
        addBox(mx - 0.35, mx + 0.35, 0, trackY, mz - 0.35, mz + 0.35, false);
      }
    }

    // Centerpiece: Grand Toymaker Clockwork Workbench (x=0, z=-1.0)
    batch.add('matte', new THREE.BoxGeometry(5.0, 0.24, 2.4), 0xc28146, 0, 1.12, -1.0);
    for (const lx of [-2.15, 2.15]) {
      for (const lz of [-1.95, -0.05]) {
        batch.add('matte', new THREE.BoxGeometry(0.26, 1.1, 0.26), 0x8b5630, lx, 0.55, lz);
      }
    }
    // Colorful half-built wooden toys on the workbench!
    batch.add('glossy', new THREE.BoxGeometry(0.65, 0.65, 0.65), 0xe85d5d, -1.35, 1.56, -1.05);
    batch.add('glossy', new THREE.BoxGeometry(0.55, 0.55, 0.55), 0x4ea8de, -1.35, 2.14, -1.05, 0, 0.4, 0);
    batch.add('glossy', new THREE.ConeGeometry(0.42, 0.72, 10), 0xffd54f, 0.05, 1.6, -1.0);
    batch.add('glossy', new THREE.SphereGeometry(0.38, 10, 8), 0x70c76b, 1.25, 1.62, -0.95);
    addBox(-2.6, 2.6, 0, 1.8, -2.3, 0.3, false);

    // Silly Toy 1 Base: Brass Train Whistle Station Pedestal (x=0, z=-4.8)
    batch.add('matte', new THREE.BoxGeometry(1.5, 1.15, 0.9), 0xd94848, TOY_WHISTLE_POS.x, 0.58, TOY_WHISTLE_POS.z);
    batch.add('glossy', new THREE.CylinderGeometry(0.16, 0.2, 0.75, 10), 0xf0c248, TOY_WHISTLE_POS.x + 0.35, 1.5, TOY_WHISTLE_POS.z);
    addBox(TOY_WHISTLE_POS.x - 0.85, TOY_WHISTLE_POS.x + 0.85, 0, 1.8, TOY_WHISTLE_POS.z - 0.55, TOY_WHISTLE_POS.z + 0.55, false);

    // Silly Toy 2 Base: Giant Red & Gold Jack-in-the-Box Crate (West)
    batch.add('glossy', new THREE.BoxGeometry(2.1, 1.8, 2.1), 0xd94848, TOY_JACK_POS.x, 0.9, TOY_JACK_POS.z);
    batch.add('glossy', new THREE.BoxGeometry(2.18, 0.28, 2.18), 0xffd54f, TOY_JACK_POS.x, 0.9, TOY_JACK_POS.z);
    addBox(TOY_JACK_POS.x - 1.2, TOY_JACK_POS.x + 1.2, 0, 2.1, TOY_JACK_POS.z - 1.2, TOY_JACK_POS.z + 1.2, false);

    // Silly Toy 3 Base: Wobbly Gear Contraption Frame (East)
    batch.add('matte', new THREE.BoxGeometry(1.3, 3.2, 2.8), 0x7a4b29, TOY_GEARS_POS.x + 0.5, 1.6, TOY_GEARS_POS.z);
    addBox(TOY_GEARS_POS.x - 0.3, TOY_GEARS_POS.x + 1.3, 0, 3.3, TOY_GEARS_POS.z - 1.5, TOY_GEARS_POS.z + 1.5, false);

    // Stationmaster Challenge Bell Pedestal (NE)
    batch.add('matte', new THREE.CylinderGeometry(0.55, 0.68, 1.15, 10), 0x4ea8de, TOY_STATION_POS.x, 0.58, TOY_STATION_POS.z);
    batch.add('glossy', new THREE.ConeGeometry(0.42, 0.52, 12), 0xf4c852, TOY_STATION_POS.x, 1.44, TOY_STATION_POS.z);
    addBox(TOY_STATION_POS.x - 0.75, TOY_STATION_POS.x + 0.75, 0, 1.8, TOY_STATION_POS.z - 0.75, TOY_STATION_POS.z + 0.75, false);

    batch.flush(roomGroup, vcMats, trackGeo);

    // Animated Whistle Lever
    toyWhistleLever = new THREE.Group();
    toyWhistleLever.position.set(TOY_WHISTLE_POS.x - 0.25, 1.18, TOY_WHISTLE_POS.z);
    const wlb = new BatchBuilder();
    wlb.add('glossy', new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), 0xcfd8dc, 0, 0.42, 0);
    wlb.add('glossy', new THREE.SphereGeometry(0.18, 10, 8), 0xffd54f, 0, 0.88, 0);
    wlb.flush(toyWhistleLever, vcMats, trackGeo);
    roomGroup.add(toyWhistleLever);

    // Animated Giant Bunny Jack-in-the-Box Pop-Up Head
    toyJackHead = new THREE.Group();
    toyJackHead.position.set(TOY_JACK_POS.x, 1.75, TOY_JACK_POS.z);
    const jb = new BatchBuilder();
    jb.add('glossy', new THREE.CylinderGeometry(0.12, 0.12, 1.1, 8), 0xcfd8dc, 0, 0.55, 0);
    jb.add('matte', new THREE.SphereGeometry(0.56, 12, 10), 0xfff0dc, 0, 1.32, 0);
    jb.add('matte', new THREE.CylinderGeometry(0.12, 0.15, 0.75, 8), 0xfff0dc, -0.22, 1.98, 0, 0, 0, 0.22);
    jb.add('matte', new THREE.CylinderGeometry(0.12, 0.15, 0.75, 8), 0xfff0dc, 0.22, 1.98, 0, 0, 0, -0.22);
    jb.add('glossy', new THREE.ConeGeometry(0.36, 0.65, 10), 0x4ea8de, 0, 2.02, 0);
    jb.add('emissive', new THREE.SphereGeometry(0.14, 8, 6), 0xffd54f, 0, 2.38, 0);
    jb.flush(toyJackHead, vcMats, trackGeo);
    toyJackHead.scale.set(1, 0.22, 1);
    roomGroup.add(toyJackHead);

    // Animated Spinning Clockwork Gear Contraption
    toyGearWallPivot = new THREE.Group();
    toyGearWallPivot.position.set(TOY_GEARS_POS.x - 0.18, 1.85, TOY_GEARS_POS.z);
    const gb = new BatchBuilder();
    for (const [gy, gz, gr, hex] of [[0.55, -0.65, 0.58, 0xf0c248], [-0.45, 0.0, 0.52, 0x4ea8de], [0.48, 0.68, 0.46, 0xe85d5d]] as const) {
      gb.add('glossy', new THREE.TorusGeometry(gr, 0.12, 8, 16), hex, 0, gy, gz, 0, Math.PI * 0.5, 0);
      gb.add('glossy', new THREE.CylinderGeometry(0.16, 0.16, 0.24, 10), 0xffe082, 0, gy, gz, 0, 0, Math.PI * 0.5);
    }
    gb.flush(toyGearWallPivot, vcMats, trackGeo);
    roomGroup.add(toyGearWallPivot);

    // Animated 4-Car Running Toy Train (Locomotive + 3 Colorful Cars!)
    toyTrainCars.length = 0;
    const carColors = [0xd94848, 0x4ea8de, 0xffd54f, 0x6bc76b];
    for (let c = 0; c < 4; c++) {
      const car = new THREE.Group();
      const cb = new BatchBuilder();
      if (c === 0) {
        // Steam Locomotive Engine
        cb.add('glossy', new THREE.CylinderGeometry(0.42, 0.42, 1.45, 12), carColors[0], 0, 0.65, 0.18, Math.PI * 0.5, 0, 0);
        cb.add('glossy', new THREE.BoxGeometry(0.95, 1.15, 0.85), 0xb83030, 0, 0.82, -0.68);
        cb.add('glossy', new THREE.BoxGeometry(1.06, 0.12, 0.98), 0xffd54f, 0, 1.42, -0.68);
        cb.add('glossy', new THREE.CylinderGeometry(0.15, 0.2, 0.65, 10), 0x2d3436, 0, 1.25, 0.55);
        cb.add('emissive', new THREE.SphereGeometry(0.18, 8, 6), 0xfff5b8, 0, 0.68, 0.94);
      } else {
        cb.add('glossy', new THREE.BoxGeometry(0.92, 0.82, 1.45), carColors[c], 0, 0.66, 0);
        cb.add('glossy', new THREE.BoxGeometry(1.02, 0.12, 1.54), 0xf8f3e6, 0, 1.1, 0);
        cb.add('emissive', new THREE.BoxGeometry(0.96, 0.3, 0.95), 0xfff2b2, 0, 0.72, 0);
      }
      // 4 Golden Wheels
      for (const wx of [-0.5, 0.5]) {
        for (const wz of [-0.45, 0.45]) {
          cb.add('glossy', new THREE.CylinderGeometry(0.22, 0.22, 0.12, 10), 0xf0c248, wx, 0.24, wz, 0, 0, Math.PI * 0.5);
        }
      }
      cb.flush(car, vcMats, trackGeo);
      roomGroup.add(car);
      toyTrainCars.push(car);
    }

    // Puffing Cotton Steam Puffs trailing behind Locomotive
    const steamGeo = trackGeo(new THREE.SphereGeometry(0.26, 8, 6));
    const steamMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, depthWrite: false }));
    toyTrainSteamInst = new THREE.InstancedMesh(steamGeo, steamMat, 12);
    toyTrainSteamInst.frustumCulled = false;
    roomGroup.add(toyTrainSteamInst);

    // 3 Loose Golden Gears for "Fix the Toy Train" Challenge
    toyGearPickups.length = 0;
    for (const gp of TOY_LOOSE_GEARS) {
      const gg = new THREE.Group();
      const gb2 = new BatchBuilder();
      gb2.add('emissive', new THREE.TorusGeometry(0.36, 0.1, 8, 16), 0xffdc55, 0, 0.55, 0);
      gb2.add('glossy', new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10), 0xf0a828, 0, 0.55, 0, Math.PI * 0.5, 0, 0);
      gb2.flush(gg, vcMats, trackGeo);
      gg.position.set(gp.x, 0.15, gp.z);
      gg.visible = false;
      roomGroup.add(gg);
      toyGearPickups.push({ id: gp.id, label: gp.label, mesh: gg, x: gp.x, z: gp.z, found: false });
    }

    return {
      id: GRAND_LODGE_TOY_WORKSHOP_ID,
      group: roomGroup,
      colliders,
      animatedBubbles: [],
      goldenCarrotGroup: null,
      updateCustom: (time, dt, lodgeState) => {
        syncShelf(GRAND_LODGE_TOY_WORKSHOP_ID, lodgeState);
        const trainSpeed = toyTrainTurboTimer > 0 ? 1.45 : 0.52;
        toyTrainAngle += dt * trainSpeed;
        for (let c = 0; c < toyTrainCars.length; c++) {
          const ang = toyTrainAngle - c * 0.24;
          const cx = Math.cos(ang) * trackRx;
          const cz = Math.sin(ang) * trackRz;
          const tx = -Math.sin(ang) * trackRx;
          const tz = Math.cos(ang) * trackRz;
          toyTrainCars[c].position.set(cx, trackY + 0.14, cz);
          toyTrainCars[c].rotation.y = Math.atan2(tx, tz);
        }
        if (toyTrainSteamInst) {
          for (let i = 0; i < 12; i++) {
            const u = (time * (toyTrainTurboTimer > 0 ? 1.9 : 0.95) + i / 12) % 1;
            const ang = toyTrainAngle - u * 0.42;
            const sx = Math.cos(ang) * trackRx;
            const sz = Math.sin(ang) * trackRz;
            const sy = trackY + 1.65 + u * 1.9;
            const sc = (0.45 + u * 0.9) * Math.sin(u * Math.PI);
            _v.set(sx, sy, sz);
            _q.identity();
            _s.setScalar(Math.max(0.01, sc));
            _m4.compose(_v, _q, _s);
            toyTrainSteamInst.setMatrixAt(i, _m4);
          }
          toyTrainSteamInst.instanceMatrix.needsUpdate = true;
        }
        for (let i = 0; i < toyGearPickups.length; i++) {
          const gp = toyGearPickups[i];
          if (gp.mesh.visible && !gp.found) {
            gp.mesh.rotation.y = time * 2.6 + i;
            gp.mesh.position.y = 0.25 + Math.sin(time * 3.8 + i) * 0.14;
          }
        }
        for (let i = 0; i < shelfSlots.length; i++) {
          if (shelfSlots[i].foundGroup.visible) shelfSlots[i].foundGroup.rotation.y = time * 0.9 + i;
        }
      },
    };
  };

  return {
    buildRoom: (roomId, aniso, trackGeo, trackMat, trackTex) => {
      if (roomId === GRAND_LODGE_OBSERVATORY_ID) return buildObservatory(aniso, trackGeo, trackMat, trackTex);
      if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID) return buildCostumeAttic(aniso, trackGeo, trackMat, trackTex);
      return buildToyWorkshop(aniso, trackGeo, trackMat, trackTex);
    },

    getFloorHeight: (roomId, lx, lz) => {
      if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID) {
        const distStage = Math.hypot(lx, lz + 1.2);
        if (distStage <= 4.42) return 0.52;
        if (Math.abs(lx) <= 1.78 && lz >= 2.75 && lz <= 4.35) {
          const t = THREE.MathUtils.clamp((4.35 - lz) / (4.35 - 2.75), 0, 1);
          return t * 0.52;
        }
      }
      return 0;
    },

    setActiveRoom: (roomId) => {
      if (!isTopRoomId(roomId)) resetChallenges();
    },

    syncFromSave: (lodgeState) => {
      syncShelf(GRAND_LODGE_OBSERVATORY_ID, lodgeState);
      syncShelf(GRAND_LODGE_COSTUME_ATTIC_ID, lodgeState);
      syncShelf(GRAND_LODGE_TOY_WORKSHOP_ID, lodgeState);
    },

    update: (time, dt, roomId) => {
      if (roomId === GRAND_LODGE_OBSERVATORY_ID) {
        if (obsTelescopeTimer > 0) {
          obsTelescopeTimer = Math.max(0, obsTelescopeTimer - dt);
          const p = 1 - obsTelescopeTimer / 2.4;
          if (obsTelescopePivot) obsTelescopePivot.rotation.y = Math.sin(p * Math.PI * 2) * 0.72;
          if (obsShootingStarsInst) {
            for (let i = 0; i < 18; i++) {
              const u = (p * 1.4 + i * 0.13) % 1;
              const sx = -9 + u * 18;
              const sz = -7 + ((i * 2.7) % 12);
              const sy = 7.4 + Math.sin(u * Math.PI) * 1.2;
              const sc = Math.sin(u * Math.PI) * 1.15;
              _v.set(sx, sy, sz);
              _q.identity();
              _s.set(sc * 1.9, sc * 0.7, sc * 0.7);
              _m4.compose(_v, _q, _s);
              obsShootingStarsInst.setMatrixAt(i, _m4);
            }
            obsShootingStarsInst.instanceMatrix.needsUpdate = true;
          }
        } else if (obsShootingStarsInst && obsTelescopePivot && Math.abs(obsTelescopePivot.rotation.y) > 0.001) {
          obsTelescopePivot.rotation.y = 0;
          for (let i = 0; i < 18; i++) {
            _m4.makeScale(0, 0, 0);
            obsShootingStarsInst.setMatrixAt(i, _m4);
          }
          obsShootingStarsInst.instanceMatrix.needsUpdate = true;
        }
        if (obsGlobeTimer > 0 && obsGlobePivot) {
          obsGlobeTimer = Math.max(0, obsGlobeTimer - dt);
          obsGlobePivot.rotation.y += dt * 11;
        }
        if (obsMoonTimer > 0) obsMoonTimer = Math.max(0, obsMoonTimer - dt);
      } else if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID) {
        if (atticMirrorTimer > 0 && atticMirrorsGroup) {
          atticMirrorTimer = Math.max(0, atticMirrorTimer - dt);
          const p = 1 - atticMirrorTimer / 1.6;
          const wob = Math.sin(p * Math.PI * 6) * (1 - p);
          atticMirrorsGroup.scale.set(1 + wob * 0.16, 1 - wob * 0.14, 1);
        } else if (atticMirrorsGroup) {
          atticMirrorsGroup.scale.set(1, 1, 1);
        }
        if (atticTrunkTimer > 0) {
          atticTrunkTimer = Math.max(0, atticTrunkTimer - dt);
          const p = 1 - atticTrunkTimer / 2.2;
          if (atticTrunkLid) atticTrunkLid.rotation.x = -Math.sin(Math.min(1, p * 1.6) * Math.PI) * 1.35;
          if (atticConfettiInst) {
            for (let i = 0; i < 20; i++) {
              const ang = i * 1.7 + p * 4.5;
              const spread = p * (1.2 + (i % 4) * 0.55);
              const cy = 1.2 + Math.sin(p * Math.PI) * (2.6 + (i % 3) * 0.7);
              const sc = Math.sin(p * Math.PI) * 1.1;
              _v.set(ATTIC_TRUNK_POS.x + Math.cos(ang) * spread, cy, ATTIC_TRUNK_POS.z + Math.sin(ang) * spread);
              _e.set(time * 5 + i, time * 4, i);
              _q.setFromEuler(_e);
              _s.setScalar(Math.max(0.001, sc));
              _m4.compose(_v, _q, _s);
              atticConfettiInst.setMatrixAt(i, _m4);
            }
            atticConfettiInst.instanceMatrix.needsUpdate = true;
          }
        } else if (atticTrunkLid && Math.abs(atticTrunkLid.rotation.x) > 0.001) {
          atticTrunkLid.rotation.x = 0;
          if (atticConfettiInst) {
            for (let i = 0; i < 20; i++) {
              _m4.makeScale(0, 0, 0);
              atticConfettiInst.setMatrixAt(i, _m4);
            }
            atticConfettiInst.instanceMatrix.needsUpdate = true;
          }
        }
        if (atticWigTimer > 0 && atticWigCarousel) {
          atticWigTimer = Math.max(0, atticWigTimer - dt);
          atticWigCarousel.rotation.y += dt * 12;
        }
      } else if (roomId === GRAND_LODGE_TOY_WORKSHOP_ID) {
        if (toyTrainTurboTimer > 0) {
          toyTrainTurboTimer = Math.max(0, toyTrainTurboTimer - dt);
          if (toyWhistleLever) toyWhistleLever.rotation.x = Math.sin(Math.min(1, 1 - toyTrainTurboTimer / 4.2) * Math.PI) * 0.65;
        } else if (toyWhistleLever) {
          toyWhistleLever.rotation.x = 0;
        }
        if (toyJackTimer > 0 && toyJackHead) {
          toyJackTimer = Math.max(0, toyJackTimer - dt);
          const p = 1 - toyJackTimer / 2.2;
          const spring = p < 0.75 ? 1 + Math.sin(p * Math.PI * 6) * 0.25 * (1 - p) : 1 - (p - 0.75) / 0.25;
          toyJackHead.scale.set(1, Math.max(0.22, spring * 1.15), 1);
          toyJackHead.rotation.z = Math.sin(p * Math.PI * 5) * 0.16 * (1 - p);
        } else if (toyJackHead) {
          toyJackHead.scale.set(1, 0.22, 1);
          toyJackHead.rotation.z = 0;
        }
        if (toyGearSpinTimer > 0 && toyGearWallPivot) {
          toyGearSpinTimer = Math.max(0, toyGearSpinTimer - dt);
          toyGearWallPivot.rotation.x += dt * 9;
        }
      }
    },

    resolveInteraction: (roomId, playerPos, lodgeState, callbacks, onOpenCard) => {
      const cfg = LODGE_WING_ROOM_MAP[roomId];
      const lx = playerPos.x - cfg.centerX;
      const lz = playerPos.z - cfg.centerZ;
      const rw = TOP_ROOM_REWARDS[roomId];

      // Shared 6-Treasure Shelf inspection
      const shelfPos =
        roomId === GRAND_LODGE_OBSERVATORY_ID ? OBS_SHELF : roomId === GRAND_LODGE_COSTUME_ATTIC_ID ? ATTIC_SHELF : TOY_SHELF;
      if (Math.hypot(lx - shelfPos.x, lz - (shelfPos.z + 1.1)) <= 2.8) {
        const foundList = lodgeState.roomTreasures?.[roomId] ?? [];
        const foundSet = new Set(foundList);
        return {
          info: {
            id: `${roomId}_treasure_shelf`,
            kind: 'lodge_keepsake_shelf',
            label: `${rw.roomLabel} Shelf (${foundList.length}/6)`,
            actionShort: 'Inspect',
            description: `Display of all 6 ${rw.roomLabel} treasures. Search the 4 sparkling spots here!`,
            canAct: true,
          },
          execute: () => {
            callbacks.playInteract();
            onOpenCard(roomId, playerPos.x, playerPos.z);
            const missing = TOP_ROOM_TREASURES[roomId].filter((t) => !foundSet.has(t.id)).map((t) => t.name);
            callbacks.emitToast({
              kind: 'info',
              title: `${rw.roomLabel} Treasures (${foundList.length}/6)`,
              subtitle:
                missing.length === 0
                  ? `All 6 collected! ${rw.grandPrizeName} unlocked for your mansion!`
                  : `Search the 4 sparkling spots here to find: ${missing.join(', ')}`,
              persistUntilDismiss: true,
            });
          },
        };
      }

      // === OBSERVATORY INTERACTIONS ===
      if (roomId === GRAND_LODGE_OBSERVATORY_ID) {
        if (obsChallengeActive && obsChallengeStep < OBS_PODIUMS.length) {
          const target = OBS_PODIUMS[obsChallengeStep];
          if (Math.hypot(lx - target.x, lz - target.z) <= 2.75) {
            return {
              info: {
                id: `obs_pod_${target.id}`,
                kind: 'lodge_search',
                label: `Align ${target.name}`,
                actionShort: 'Align!',
                description: `Constellation ${obsChallengeStep + 1}/3`,
                canAct: true,
              },
              execute: () => {
                obsPodiumOrbs[obsChallengeStep].visible = false;
                obsChallengeStep += 1;
                audio.playArpeggio([523, 659, 784, 1046], 'sine', 0.06, 0.25);
                callbacks.triggerBunnyAnim('wish');
                if (obsChallengeStep >= OBS_PODIUMS.length) {
                  obsChallengeActive = false;
                  obsTelescopeTimer = 2.4;
                  const firstWin = !(lodgeState.completedRoomChallenges ?? []).includes(roomId);
                  if (firstWin) {
                    lodgeState.completedRoomChallenges = [...(lodgeState.completedRoomChallenges ?? []), roomId];
                  }
                  callbacks.awardCarrots(firstWin ? 40 : 12);
                  callbacks.awardXpAndScore(firstWin ? 60 : 20, firstWin ? 240 : 80);
                  callbacks.playGoldenFanfare();
                  const granted = callbacks.grantDecorItem(rw.challengeWin, 'Observatory Constellation Challenge');
                  if (!granted) {
                    callbacks.emitToast({
                      kind: 'discovery',
                      title: 'All 3 Constellations Aligned!',
                      subtitle: firstWin ? '+40 Carrots · +60 XP · Shooting Star Floor Lamp unlocked!' : 'Starry work! +12 Carrots · +20 XP',
                    });
                  }
                } else {
                  obsPodiumOrbs[obsChallengeStep].visible = true;
                  callbacks.emitToast({
                    kind: 'carrot',
                    title: `Star Aligned! (${obsChallengeStep}/3)`,
                    subtitle: `Next: tap ${OBS_PODIUMS[obsChallengeStep].name}!`,
                  });
                }
                callbacks.onStateMutated();
              },
            };
          }
        }
        if (Math.hypot(lx - OBS_CHALLENGE_DESK.x, lz - OBS_CHALLENGE_DESK.z) <= 2.8) {
          return {
            info: {
              id: 'obs_constellation_challenge',
              kind: 'lodge_search',
              label: obsChallengeActive ? `Constellations (${obsChallengeStep}/3)` : 'Match 3 Constellations',
              actionShort: obsChallengeActive ? 'Restart' : 'Play',
              description: 'Light up 3 glowing star podiums around the Observatory! Retry anytime.',
              canAct: true,
            },
            execute: () => {
              obsChallengeActive = true;
              obsChallengeStep = 0;
              obsPodiumOrbs.forEach((o, i) => (o.visible = i === 0));
              audio.playArpeggio([392, 523, 659], 'sine');
              callbacks.triggerBunnyAnim('ring');
              callbacks.emitToast({
                kind: 'trial',
                title: 'Match 3 Constellations!',
                subtitle: `Tap the glowing ${OBS_PODIUMS[0].name} podium first!`,
              });
            },
          };
        }
        if (Math.hypot(lx - OBS_TELESCOPE_CTRL.x, lz - OBS_TELESCOPE_CTRL.z) <= 2.6) {
          return {
            info: {
              id: 'obs_silly_telescope',
              kind: 'lodge_search',
              label: 'Turn Giant Telescope Crank',
              actionShort: 'Aim!',
              description: 'Swing the brass telescope and trigger a shooting-star shower!',
              canAct: true,
            },
            execute: () => {
              obsTelescopeTimer = 2.4;
              audio.playArpeggio([523, 659, 784, 988, 1175], 'sine', 0.055, 0.28);
              callbacks.triggerBunnyAnim('ring');
              callbacks.emitToast({ kind: 'info', title: 'Make a Wish! Shooting Stars!', subtitle: 'Golden meteors streak across the Observatory dome!' });
            },
          };
        }
        if (Math.hypot(lx - OBS_GLOBE_POS.x, lz - OBS_GLOBE_POS.z) <= 2.7) {
          return {
            info: {
              id: 'obs_silly_globe',
              kind: 'lodge_search',
              label: 'Spin Starlight Globe',
              actionShort: 'Spin!',
              description: 'Give the celestial globe a cosmic twirl!',
              canAct: true,
            },
            execute: () => {
              obsGlobeTimer = 2.1;
              audio.playArpeggio([440, 554, 659, 880], 'triangle', 0.05, 0.24);
              callbacks.triggerBunnyAnim('wish');
              callbacks.emitToast({ kind: 'info', title: 'Whirrr-Chime!', subtitle: 'Constellations sparkle across the brass globe!' });
            },
          };
        }
        if (Math.hypot(lx - OBS_MOON_PAD.x, lz - OBS_MOON_PAD.z) <= 2.8) {
          return {
            info: {
              id: 'obs_silly_moonpad',
              kind: 'lodge_search',
              label: 'Step on Moon-Gravity Pad',
              actionShort: 'Float!',
              description: 'Lift the moon rocks into zero-gravity orbit!',
              canAct: true,
            },
            execute: () => {
              obsMoonTimer = 2.2;
              audio.playBoing(240, 680);
              callbacks.triggerBunnyAnim('wish');
              callbacks.emitToast({ kind: 'info', title: 'Zero-G Bunny Float!', subtitle: 'Glowing moon pebbles swirl up around your ears!' });
            },
          };
        }
        return null;
      }

      // === COSTUME ATTIC INTERACTIONS ===
      if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID) {
        if (atticChallengeActive) {
          for (let i = 0; i < ATTIC_RACKS.length; i++) {
            const rk = ATTIC_RACKS[i];
            if (atticCollectedRacks.has(rk.id)) continue;
            if (Math.hypot(lx - rk.x, lz - rk.z) <= 2.75) {
              return {
                info: {
                  id: `attic_${rk.id}`,
                  kind: 'lodge_search',
                  label: `Grab ${rk.piece}!`,
                  actionShort: 'Dress Up!',
                  description: `Outfit pieces: ${atticCollectedRacks.size}/3`,
                  canAct: true,
                },
                execute: () => {
                  atticCollectedRacks.add(rk.id);
                  atticRackGems[i].visible = false;
                  audio.playArpeggio([494, 622, 740], 'triangle', 0.05, 0.2);
                  callbacks.triggerBunnyAnim('wish');
                  if (atticCollectedRacks.size >= ATTIC_RACKS.length) {
                    atticChallengeActive = false;
                    atticTrunkTimer = 2.2;
                    const firstWin = !(lodgeState.completedRoomChallenges ?? []).includes(roomId);
                    if (firstWin) {
                      lodgeState.completedRoomChallenges = [...(lodgeState.completedRoomChallenges ?? []), roomId];
                    }
                    callbacks.awardCarrots(firstWin ? 40 : 12);
                    callbacks.awardXpAndScore(firstWin ? 60 : 20, firstWin ? 240 : 80);
                    callbacks.playGoldenFanfare();
                    const granted = callbacks.grantDecorItem(rw.challengeWin, 'Costume Attic Portrait Challenge');
                    if (!granted) {
                      callbacks.emitToast({
                        kind: 'discovery',
                        title: 'Bravo! Portrait Matched!',
                        subtitle: firstWin ? '+40 Carrots · +60 XP · Wobbly Funhouse Mirror unlocked!' : 'Fabulous pose! +12 Carrots · +20 XP',
                      });
                    }
                  } else {
                    callbacks.emitToast({
                      kind: 'carrot',
                      title: `Picked ${rk.piece}! (${atticCollectedRacks.size}/3)`,
                      subtitle: 'Grab the remaining glowing costume pieces!',
                    });
                  }
                  callbacks.onStateMutated();
                },
              };
            }
          }
        }
        if (Math.hypot(lx - ATTIC_PORTRAIT_POS.x, lz - ATTIC_PORTRAIT_POS.z) <= 2.8) {
          return {
            info: {
              id: 'attic_portrait_challenge',
              kind: 'lodge_search',
              label: atticChallengeActive ? `Dress-Up (${atticCollectedRacks.size}/3)` : 'Match the Royal Portrait',
              actionShort: atticChallengeActive ? 'Restart' : 'Play',
              description: 'Collect 3 royal costume pieces from the glowing racks! Free to retry anytime.',
              canAct: true,
            },
            execute: () => {
              atticChallengeActive = true;
              atticCollectedRacks.clear();
              atticRackGems.forEach((g) => (g.visible = true));
              audio.playArpeggio([523, 659, 784], 'triangle');
              callbacks.triggerBunnyAnim('ring');
              callbacks.emitToast({
                kind: 'trial',
                title: 'Match the Royal Portrait!',
                subtitle: 'Grab the Plumed Hat, Velvet Cape, and Star Scepter from the 3 glowing racks!',
              });
            },
          };
        }
        if (Math.hypot(lx - ATTIC_MIRROR_POS.x, lz - (ATTIC_MIRROR_POS.z + 1.5)) <= 3.1) {
          return {
            info: {
              id: 'attic_silly_mirrors',
              kind: 'lodge_search',
              label: 'Pull Silly Face at Funhouse Mirrors',
              actionShort: 'Wobble!',
              description: 'Make the gilded funhouse mirrors ripple and squish!',
              canAct: true,
            },
            execute: () => {
              atticMirrorTimer = 1.6;
              audio.playBoing(170, 490);
              callbacks.triggerBunnyAnim('wish');
              callbacks.emitToast({ kind: 'info', title: 'BOING-WOBBLE!!', subtitle: 'Your bunny ears stretch 10 feet tall in the wavy mirror!' });
            },
          };
        }
        if (Math.hypot(lx - ATTIC_TRUNK_POS.x, lz - ATTIC_TRUNK_POS.z) <= 2.8) {
          return {
            info: {
              id: 'attic_silly_trunk',
              kind: 'lodge_search',
              label: 'Pop Open Hat & Ribbon Trunk',
              actionShort: 'Pop!',
              description: 'Burst a fountain of party hats and golden confetti!',
              canAct: true,
            },
            execute: () => {
              atticTrunkTimer = 2.2;
              audio.playArpeggio([392, 523, 659, 784, 1046], 'triangle', 0.045, 0.22);
              callbacks.triggerBunnyAnim('restock');
              callbacks.emitToast({ kind: 'info', title: 'TA-DA!! Confetti Explosion!', subtitle: 'Ribbons and party hats pop out of the steamer trunk!' });
            },
          };
        }
        if (Math.hypot(lx - ATTIC_WIG_POS.x, lz - ATTIC_WIG_POS.z) <= 2.8) {
          return {
            info: {
              id: 'attic_silly_wigs',
              kind: 'lodge_search',
              label: 'Spin the Wig Carousel',
              actionShort: 'Whirl!',
              description: 'Send 6 fluffy rainbow wigs spinning like a merry-go-round!',
              canAct: true,
            },
            execute: () => {
              atticWigTimer = 2.0;
              audio.playArpeggio([587, 659, 784, 880, 1046, 1175], 'sine', 0.05, 0.18);
              callbacks.triggerBunnyAnim('ring');
              callbacks.emitToast({ kind: 'info', title: 'Wig-a-Go-Round!', subtitle: 'Six bouncy theatrical wigs whirl in pastel stripes!' });
            },
          };
        }
        return null;
      }

      // === TOY WORKSHOP INTERACTIONS ===
      if (toyChallengeActive) {
        for (const gp of toyGearPickups) {
          if (gp.found || !gp.mesh.visible) continue;
          if (Math.hypot(lx - gp.x, lz - gp.z) <= 2.75) {
            return {
              info: {
                id: `toy_${gp.id}`,
                kind: 'lodge_search',
                label: `Collect ${gp.label}!`,
                actionShort: 'Grab',
                description: `Train gears found: ${toyGearsFound}/3`,
                canAct: true,
              },
              execute: () => {
                gp.found = true;
                gp.mesh.visible = false;
                toyGearsFound += 1;
                audio.playArpeggio([523, 784], 'triangle', 0.06, 0.2);
                callbacks.triggerBunnyAnim('wish');
                if (toyGearsFound >= toyGearPickups.length) {
                  toyChallengeActive = false;
                  toyTrainTurboTimer = 5.5;
                  audio.playTrainWhistle();
                  const firstWin = !(lodgeState.completedRoomChallenges ?? []).includes(roomId);
                  if (firstWin) {
                    lodgeState.completedRoomChallenges = [...(lodgeState.completedRoomChallenges ?? []), roomId];
                  }
                  callbacks.awardCarrots(firstWin ? 40 : 12);
                  callbacks.awardXpAndScore(firstWin ? 60 : 20, firstWin ? 240 : 80);
                  callbacks.playGoldenFanfare();
                  const granted = callbacks.grantDecorItem(rw.challengeWin, 'Toy Workshop Train Repair');
                  if (!granted) {
                    callbacks.emitToast({
                      kind: 'discovery',
                      title: 'CHOO-CHOO!! Express Fixed!',
                      subtitle: firstWin ? '+40 Carrots · +60 XP · Bunny Jack-in-the-Box unlocked!' : 'Full steam ahead! +12 Carrots · +20 XP',
                    });
                  }
                } else {
                  callbacks.emitToast({
                    kind: 'carrot',
                    title: `Found ${gp.label}! (${toyGearsFound}/3)`,
                    subtitle: `${3 - toyGearsFound} more loose golden gear(s) around the Workshop!`,
                  });
                }
                callbacks.onStateMutated();
              },
            };
          }
        }
      }
      if (Math.hypot(lx - TOY_STATION_POS.x, lz - TOY_STATION_POS.z) <= 2.8) {
        return {
          info: {
            id: 'toy_train_challenge',
            kind: 'lodge_search',
            label: toyChallengeActive ? `Fix Train (${toyGearsFound}/3 Gears)` : 'Fix the Toy Train',
            actionShort: toyChallengeActive ? 'Restart' : 'Play',
            description: 'Find 3 loose golden clockwork gears to launch Turbo Express mode! Retry anytime.',
            canAct: true,
          },
          execute: () => {
            toyChallengeActive = true;
            toyGearsFound = 0;
            for (const gp of toyGearPickups) {
              gp.found = false;
              gp.mesh.visible = true;
            }
            audio.playTrainWhistle();
            callbacks.triggerBunnyAnim('ring');
            callbacks.emitToast({
              kind: 'trial',
              title: 'Fix the Toy Train!',
              subtitle: '3 golden gears bounced onto the workshop floor — scoop them all up!',
            });
          },
        };
      }
      if (Math.hypot(lx - TOY_WHISTLE_POS.x, lz - TOY_WHISTLE_POS.z) <= 2.7) {
        return {
          info: {
            id: 'toy_silly_whistle',
            kind: 'lodge_search',
            label: 'Pull Train Whistle Lever',
            actionShort: 'Choo-Choo!',
            description: 'Blast the brass steam whistle and turbo-boost the toy train!',
            canAct: true,
          },
          execute: () => {
            toyTrainTurboTimer = 4.2;
            audio.playTrainWhistle();
            callbacks.triggerBunnyAnim('ring');
            callbacks.emitToast({ kind: 'info', title: 'CHOO-CHOO!! Express Speed!', subtitle: 'The wooden toy train zooms around the whole room!' });
          },
        };
      }
      if (Math.hypot(lx - TOY_JACK_POS.x, lz - TOY_JACK_POS.z) <= 2.9) {
        return {
          info: {
            id: 'toy_silly_jack',
            kind: 'lodge_search',
            label: 'Crank Giant Jack-in-the-Box',
            actionShort: 'POP!',
            description: 'Spring the giant bouncy jester bunny out of the box!',
            canAct: true,
          },
          execute: () => {
            toyJackTimer = 2.2;
            audio.playBoing(220, 620);
            callbacks.triggerBunnyAnim('wish');
            callbacks.emitToast({ kind: 'info', title: 'POP GOES THE BUNNY!!', subtitle: 'A goofy jester bunny springs sky-high on a coil!' });
          },
        };
      }
      if (Math.hypot(lx - TOY_GEARS_POS.x, lz - TOY_GEARS_POS.z) <= 2.9) {
        return {
          info: {
            id: 'toy_silly_gears',
            kind: 'lodge_search',
            label: 'Crank Clockwork Contraption',
            actionShort: 'Whirl!',
            description: 'Spin the colorful wooden gears into a musical frenzy!',
            canAct: true,
          },
          execute: () => {
            toyGearSpinTimer = 2.2;
            audio.playArpeggio([440, 523, 659, 784, 659, 880], 'triangle', 0.055, 0.16);
            callbacks.triggerBunnyAnim('restock');
            callbacks.emitToast({ kind: 'info', title: 'CLICK-CLACK-DING!!', subtitle: 'The whole clockwork wall whirls and chimes!' });
          },
        };
      }
      return null;
    },

    onRoomSearchCompleted: (roomId, lodgeState, callbacks) => {
      const defs = TOP_ROOM_TREASURES[roomId];
      const rw = TOP_ROOM_REWARDS[roomId];
      const current = lodgeState.roomTreasures?.[roomId] ?? [];
      const missing = defs.filter((t) => !current.includes(t.id));
      if (missing.length === 0) return false;

      const picked = missing[0];
      const next = [...current, picked.id];
      lodgeState.roomTreasures = {
        ...(lodgeState.roomTreasures ?? {}),
        [roomId]: next,
      };
      if (!(lodgeState.discoveredRooms ?? []).includes(roomId)) {
        lodgeState.discoveredRooms = [...(lodgeState.discoveredRooms ?? []), roomId];
      }
      syncShelf(roomId, lodgeState);
      callbacks.awardXpAndScore(35, 140);
      callbacks.playQuestChime();
      callbacks.emitToast({
        kind: 'discovery',
        title: `${rw.roomLabel} Treasure: ${picked.name}!`,
        subtitle: `${next.length}/${defs.length} on the shelf · +35 XP`,
      });
      checkMilestones(roomId, lodgeState, callbacks);
      return true;
    },

    getHudState: (roomId) => {
      if (roomId === GRAND_LODGE_OBSERVATORY_ID && obsChallengeActive) {
        return {
          mode: 'room_challenge',
          title: 'Constellations',
          progressText: `${obsChallengeStep}/3`,
          detail: `Tap ${OBS_PODIUMS[Math.min(obsChallengeStep, 2)].name}`,
        };
      }
      if (roomId === GRAND_LODGE_COSTUME_ATTIC_ID && atticChallengeActive) {
        return {
          mode: 'room_challenge',
          title: 'Royal Dress-Up',
          progressText: `${atticCollectedRacks.size}/3`,
          detail: 'Grab 3 glowing costume pieces',
        };
      }
      if (roomId === GRAND_LODGE_TOY_WORKSHOP_ID && toyChallengeActive) {
        return {
          mode: 'room_challenge',
          title: 'Fix Toy Train',
          progressText: `${toyGearsFound}/3`,
          detail: 'Collect 3 loose golden gears',
        };
      }
      return null;
    },

    setAudioConfig: (enabled, volume) => {
      audio.enabled = enabled;
      audio.volume = volume;
    },
  };
}
