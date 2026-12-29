import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  GRAND_LODGE_BATHHOUSE_ID,
  LODGE_DIRECTORY_ROOMS,
  LODGE_WING_ROOM_MAP,
  BuiltWingRoom,
  LodgeWingRoomId,
  RoomBoxCollider,
} from './grandLodgeRooms';
import {
  createTopRoomPlaqueTexture,
  createTopRoomsController,
  isTopRoomId,
} from './lodgeTopRooms';
import { LodgeHuntHudState, LodgeSaveState, NearbyInteractable } from './types';

// ============================================================================
// Grand Hare Lodge — New Wing Rooms & Interactive Activities
// Bubble Bathhouse + 3rd Floor (Observatory, Costume Attic, Toy Workshop) + Hall Map
// Zero new Three.js lights · Instanced foam/bubbles/steam · <150 draw calls!
// ============================================================================

export const GRAND_LODGE_HALL_ID = 'grand_hare_lodge';
export const GRAND_LODGE_HALL_CENTER = { x: 1000, z: 0 };

/** Framed 10-room Lodge Directory Map easel in Grand Hall Ground foyer (clear of Reception Desk & walkways). */
export const HALL_LODGE_MAP_LOCAL = { x: -6.8, y: 0, z: 12.6, rotY: 0.34 };

export interface RoomTreasureDef {
  id: string;
  name: string;
  accentHex: number;
  kind: 'shell' | 'duck' | 'jar' | 'crown' | 'bell' | 'towel';
}

export const BATHHOUSE_TREASURES: readonly RoomTreasureDef[] = [
  { id: 'bath_pearl_shell', name: 'Iridescent Pearl Shell', accentHex: 0xffd1e6, kind: 'shell' },
  { id: 'bath_golden_ducky', name: 'Mini Admiral Ducky', accentHex: 0xffd740, kind: 'duck' },
  { id: 'bath_lavender_jar', name: 'Lavender Bubble Salts', accentHex: 0xc5a3f5, kind: 'jar' },
  { id: 'bath_sponge_crown', name: 'Fluffy Loofah Crown', accentHex: 0xffe49c, kind: 'crown' },
  { id: 'bath_brass_bell', name: 'Spa Chime Bell', accentHex: 0xe6b84c, kind: 'bell' },
  { id: 'bath_towel_bunny', name: 'Plush Towel Bunny', accentHex: 0x7ad8cf, kind: 'towel' },
];

export const BATHHOUSE_REWARD_ITEMS = {
  twoTreasures: 'bath_duck_lamp',
  fourTreasures: 'bath_towel_warmer',
  challengeWin: 'bath_bubble_fountain',
  allSixTreasures: 'bath_royal_clawfoot_tub',
} as const;

export interface LodgeRoomExtraCallbacks {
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

export interface LodgeRoomExtraInteraction {
  info: NearbyInteractable;
  execute: () => void;
}

export interface LodgeRoomsExtraSystem {
  /** Group mounted in scene holding the Grand Hall Lodge Map easel + interactive overlays. */
  group: THREE.Group;
  /** Build any themed extra room (Bathhouse, Observatory, Costume Attic, Toy Workshop) lazily on first entry. */
  buildExtraRoom: (
    roomId: LodgeWingRoomId,
    maxAniso: number,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T,
    trackTex: <T extends THREE.Texture>(t: T) => T,
  ) => BuiltWingRoom;
  /** Build procedural door plaque textures for Bathhouse and 3rd-floor wing rooms. */
  createRoomPlaqueTexture: (roomId: LodgeWingRoomId, maxAniso: number) => THREE.CanvasTexture;
  /** Custom floor elevation inside themed wing rooms (e.g. wading inside Bubble Bath tub or Attic runway stage). */
  getRoomFloorHeight: (roomId: LodgeWingRoomId, localX: number, localZ: number) => number;
  /** Toggle active room visibility & cancel temporary room challenge when leaving. */
  setActiveRoom: (roomId: string | null) => void;
  /** Sync treasure shelves & Hall map badges from SaveData.lodge. */
  syncFromSave: (lodgeState: LodgeSaveState) => void;
  /** Per-frame update (zero allocations): animates silly toys, hiding ducks, geysers, steam & map auto-dismiss. */
  update: (
    time: number,
    dt: number,
    activeRoomId: string | null,
    playerPos: THREE.Vector3,
    lodgeState: LodgeSaveState,
    callbacks: LodgeRoomExtraCallbacks,
  ) => void;
  /** Check nearby interactables: Hall Lodge Map, Bathhouse Treasure Shelf, 3 Silly Toys, Duck Challenge & 5 Hiding Ducks. */
  resolveInteraction: (
    activeRoomId: string | null,
    playerPos: THREE.Vector3,
    lodgeState: LodgeSaveState,
    callbacks: LodgeRoomExtraCallbacks,
  ) => LodgeRoomExtraInteraction | null;
  /** Called when searching a Bathhouse search spot to award a missing Bathhouse treasure & milestone furniture. */
  onRoomSearchCompleted: (
    roomId: string,
    lodgeState: LodgeSaveState,
    callbacks: LodgeRoomExtraCallbacks,
  ) => boolean;
  /** Temporary HUD pill ONLY while an optional room challenge (e.g. Find 5 Ducks) is running. */
  getHudState: (activeRoomId: string | null) => LodgeHuntHudState | null;
  /** Sync sound toggle & volume for synthesized Bathhouse silly sounds. */
  setAudioConfig: (enabled: boolean, volume: number) => void;
  dispose: () => void;
}

// ============================================================================
// Synthesized Web Audio for Bubble Bathhouse Silly Taps & Duck Challenge
// ============================================================================
class BathhouseSynthAudio {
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

  public playDuckSqueak(big = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pulses = big ? [0, 0.14, 0.28] : [0, 0.11];
    pulses.forEach((off, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = big ? (idx === 1 ? 740 : 620) : 880 + idx * 140;
      osc.frequency.setValueAtTime(base, now + off);
      osc.frequency.exponentialRampToValueAtTime(base * 1.48, now + off + 0.05);
      osc.frequency.exponentialRampToValueAtTime(base * 0.85, now + off + 0.12);
      gain.gain.setValueAtTime(0.001, now + off);
      gain.gain.linearRampToValueAtTime(0.18 * this.volume, now + off + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.14);
    });
  }

  public playBubbleGeyser() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = [340, 420, 520, 610, 760, 920, 1120];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.78, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.38, t + 0.075);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14 * this.volume, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  }

  public playSaunaSteam() {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Soft filtered noise steam hiss
    const dur = 0.65;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(1.2, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * this.volume, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    // Warm wooden spa chime gong
    const gong = ctx.createOscillator();
    const gGain = ctx.createGain();
    gong.type = 'sine';
    gong.frequency.setValueAtTime(440, now + 0.04);
    gong.frequency.exponentialRampToValueAtTime(392, now + 0.55);
    gGain.gain.setValueAtTime(0.001, now + 0.04);
    gGain.gain.linearRampToValueAtTime(0.12 * this.volume, now + 0.08);
    gGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    gong.connect(gGain);
    gGain.connect(ctx.destination);
    gong.start(now + 0.04);
    gong.stop(now + 0.6);
  }

  public playWaterSplash(big = false) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = big ? 0.48 : 0.22;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.pow(1 - i / data.length, 1.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(big ? 1350 : 1750, now);
    filter.frequency.exponentialRampToValueAtTime(big ? 620 : 980, now + dur);
    filter.Q.setValueAtTime(1.1, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime((big ? 0.2 : 0.11) * this.volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);

    // Cute bubbly water plops
    const plops = big ? [420, 580, 760, 960] : [520, 740];
    plops.forEach((f, idx) => {
      const t = now + idx * (big ? 0.065 : 0.05);
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * 0.72, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, t + 0.065);
      pGain.gain.setValueAtTime(0.001, t);
      pGain.gain.linearRampToValueAtTime((big ? 0.13 : 0.08) * this.volume, t + 0.015);
      pGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(pGain);
      pGain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }
}

// ============================================================================
// Geometry & Procedural Texture Helpers (Zero External Assets, Ultra-Low Draw Calls)
// ============================================================================
const _m4 = new THREE.Matrix4();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

function makeColoredGeo(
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

class ColorBucketBatch {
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
    this.buckets[bucket].push(makeColoredGeo(raw, hex, x, y, z, rx, ry, rz, sx, sy, sz));
  }

  /** Add geometry with outward-facing triangles stripped so exterior cameras see cleanly into the room. */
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
    sx = 1,
    sy = 1,
    sz = 1,
  ) {
    const g = makeColoredGeo(raw, hex, x, y, z, rx, ry, rz, sx, sy, sz);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const col = g.attributes.color;
    const keptPos: number[] = [];
    const keptNorm: number[] = [];
    const keptCol: number[] = [];
    for (let i = 0; i < pos.count; i += 3) {
      const nx = (norm.getX(i) + norm.getX(i + 1) + norm.getX(i + 2)) / 3;
      const ny = (norm.getY(i) + norm.getY(i + 1) + norm.getY(i + 2)) / 3;
      const nz = (norm.getZ(i) + norm.getZ(i + 1) + norm.getZ(i + 2)) / 3;
      if (nx * inX + ny * inY + nz * inZ > 0.55) {
        for (let k = 0; k < 3; k++) {
          keptPos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
          keptNorm.push(norm.getX(i + k), norm.getY(i + k), norm.getZ(i + k));
          keptCol.push(col.getX(i + k), col.getY(i + k), col.getZ(i + k));
        }
      }
    }
    g.dispose();
    if (keptPos.length > 0) {
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(keptPos, 3));
      out.setAttribute('normal', new THREE.Float32BufferAttribute(keptNorm, 3));
      out.setAttribute('color', new THREE.Float32BufferAttribute(keptCol, 3));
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

function makeBathFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e8f1ef';
  g.fillRect(0, 0, 512, 512);
  const cols = 8;
  const sz = 512 / cols;
  const palette = ['#f5faf9', '#e2f5f2', '#d2f0eb', '#f7f3ea', '#ccebe6'];
  for (let r = 0; r < cols; r++) {
    for (let k = 0; k < cols; k++) {
      g.fillStyle = palette[(r * 3 + k * 5) % palette.length];
      g.fillRect(k * sz + 3, r * sz + 3, sz - 6, sz - 6);
      if ((r + k) % 4 === 0) {
        g.fillStyle = '#a8e3dc';
        g.beginPath();
        g.moveTo(k * sz + sz * 0.5, r * sz + 11);
        g.lineTo(k * sz + sz - 11, r * sz + sz * 0.5);
        g.lineTo(k * sz + sz * 0.5, r * sz + sz - 11);
        g.lineTo(k * sz + 11, r * sz + sz * 0.5);
        g.closePath();
        g.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(7, 5.5);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeBathWallTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 290);
  grad.addColorStop(0, '#eefaf8');
  grad.addColorStop(1, '#dcf4f0');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 300);
  // Subtle scalloped wallpaper waves
  g.strokeStyle = 'rgba(130, 210, 204, 0.28)';
  g.lineWidth = 3;
  for (let y = 36; y < 275; y += 44) {
    for (let x = -16; x < 540; x += 64) {
      g.beginPath();
      g.arc(x + ((y / 44) % 2 ? 32 : 0), y, 28, 0, Math.PI);
      g.stroke();
    }
  }
  // Golden mosaic trim band
  g.fillStyle = '#e5bc5b';
  g.fillRect(0, 292, 512, 16);
  g.fillStyle = '#7ad8cf';
  g.fillRect(0, 308, 512, 10);
  // Lower glossy aqua subway tiles
  g.fillStyle = '#cdece8';
  g.fillRect(0, 318, 512, 194);
  const rows = 6;
  const rh = 194 / rows;
  const tw = 64;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (tw * 0.5);
    for (let x = -tw; x < 512 + tw; x += tw) {
      g.fillStyle = (r + Math.floor(x / tw)) % 3 === 0 ? '#a8e3dd' : '#bfece7';
      g.fillRect(x + off + 2, 318 + r * rh + 2, tw - 4, rh - 4);
      g.fillStyle = 'rgba(255,255,255,0.34)';
      g.fillRect(x + off + 5, 318 + r * rh + 4, tw - 12, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeBathSkylightTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d')!;
  const rad = g.createRadialGradient(256, 256, 20, 256, 256, 250);
  rad.addColorStop(0, '#fffdf5');
  rad.addColorStop(0.55, '#d7f7ff');
  rad.addColorStop(1, '#9be5f2');
  g.fillStyle = rad;
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#dfb255';
  g.lineWidth = 10;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    g.beginPath();
    g.moveTo(256, 256);
    g.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256);
    g.stroke();
  }
  g.beginPath();
  g.arc(256, 256, 130, 0, Math.PI * 2);
  g.stroke();
  g.beginPath();
  g.arc(256, 256, 240, 0, Math.PI * 2);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeDoorPlaqueTexture(label: string, maxAniso: number, bgHex = '#2a5c62'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = bgHex;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#f0c869';
  g.lineWidth = 8;
  g.strokeRect(8, 8, 496, 112);
  g.strokeStyle = '#8be2d8';
  g.lineWidth = 3;
  g.strokeRect(18, 18, 476, 92);
  // Cute tiny soap-bubble dots flanking the title
  g.fillStyle = '#bff6ff';
  for (const [bx, by, br] of [
    [42, 64, 11],
    [58, 46, 6],
    [470, 64, 11],
    [454, 46, 6],
  ]) {
    g.beginPath();
    g.arc(bx, by, br, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = '#fff9e6';
  g.font = 'bold 34px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, 256, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

function makeHallLodgeMapTexture(maxAniso: number, lodgeState?: LodgeSaveState): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const g = c.getContext('2d')!;
  // Warm parchment background
  g.fillStyle = '#f7ecd3';
  g.fillRect(0, 0, 512, 384);
  g.strokeStyle = '#9c6631';
  g.lineWidth = 10;
  g.strokeRect(8, 8, 496, 368);
  g.strokeStyle = '#d9a441';
  g.lineWidth = 3;
  g.strokeRect(18, 18, 476, 348);

  g.fillStyle = '#4e2a12';
  g.font = 'bold 26px "Trebuchet MS", sans-serif';
  g.textAlign = 'center';
  g.fillText('GRAND HARE LODGE — 10 ROOMS', 256, 48);

  const discovered = new Set(lodgeState?.discoveredRooms ?? []);
  const floors: Array<{ label: string; y: number; col: string; rooms: Array<{ id: string; short: string; secret?: boolean }> }> = [
    {
      label: 'GROUND FLOOR',
      y: 78,
      col: '#e9d2aa',
      rooms: [
        { id: 'grand_lodge_kitchen', short: 'Kitchen' },
        { id: 'grand_lodge_library', short: 'Library' },
        { id: 'grand_lodge_cellar', short: 'Cellar' },
        { id: 'grand_lodge_secret_den', short: 'Secret Den', secret: true },
      ],
    },
    {
      label: 'FIRST BALCONY',
      y: 176,
      col: '#cfece7',
      rooms: [
        { id: 'grand_lodge_guests', short: 'Guest Rooms' },
        { id: 'grand_lodge_bathhouse', short: 'Bathhouse' },
        { id: 'grand_lodge_game_room', short: 'Game Room' },
      ],
    },
    {
      label: 'TOP BALCONY',
      y: 274,
      col: '#e2dbf5',
      rooms: [
        { id: 'grand_lodge_observatory', short: 'Observatory' },
        { id: 'grand_lodge_costume_attic', short: 'Costume Attic' },
        { id: 'grand_lodge_toy_workshop', short: 'Toy Workshop' },
      ],
    },
  ];

  for (const fl of floors) {
    g.fillStyle = '#734521';
    g.font = 'bold 14px sans-serif';
    g.textAlign = 'left';
    g.fillText(fl.label, 36, fl.y + 12);
    const count = fl.rooms.length;
    const gap = 10;
    const boxW = (440 - gap * (count - 1)) / count;
    fl.rooms.forEach((rm, idx) => {
      const rx = 36 + idx * (boxW + gap);
      const ry = fl.y + 20;
      const hidden = rm.secret && !discovered.has(rm.id);
      const foundCount = lodgeState?.roomTreasures?.[rm.id]?.length ?? 0;
      g.fillStyle = hidden ? '#dfd3bc' : fl.col;
      g.fillRect(rx, ry, boxW, 52);
      g.strokeStyle = foundCount >= 6 ? '#d99a26' : '#8b5a2b';
      g.lineWidth = foundCount >= 6 ? 3.5 : 2;
      g.strokeRect(rx, ry, boxW, 52);
      g.fillStyle = '#3f220e';
      g.font = 'bold 13px sans-serif';
      g.textAlign = 'center';
      g.fillText(hidden ? '???' : rm.short, rx + boxW * 0.5, ry + 22);
      g.fillStyle = foundCount >= 6 ? '#b86e00' : '#6c4d32';
      g.font = 'bold 12px sans-serif';
      g.fillText(hidden ? 'Hidden' : `${foundCount}/6`, rx + boxW * 0.5, ry + 41);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, maxAniso);
  return tex;
}

/** Build a cute rounded multi-part rubber duck Group (pivot at belly water-line). */
function buildRubberDuckGroup(
  scale: number,
  withCrown: boolean,
  mats: { matte: THREE.Material; glossy: THREE.Material; emissive: THREE.Material },
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const b = new ColorBucketBatch();
  b.add('glossy', new THREE.SphereGeometry(0.36, 12, 10), 0xffd740, 0, 0.14, 0, 0, 0, 0, 1.0, 0.82, 1.24);
  b.add('glossy', new THREE.ConeGeometry(0.14, 0.28, 8), 0xffd740, 0, 0.24, -0.38, -0.78, 0, 0);
  b.add('glossy', new THREE.SphereGeometry(0.16, 10, 8), 0xffcb2b, -0.32, 0.18, -0.02, 0, 0, 0.25, 0.5, 0.72, 1.25);
  b.add('glossy', new THREE.SphereGeometry(0.16, 10, 8), 0xffcb2b, 0.32, 0.18, -0.02, 0, 0, -0.25, 0.5, 0.72, 1.25);
  b.add('glossy', new THREE.SphereGeometry(0.24, 12, 10), 0xffe055, 0, 0.48, 0.22);
  b.add('glossy', new THREE.ConeGeometry(0.105, 0.22, 8), 0xff8524, 0, 0.45, 0.48, Math.PI * 0.5, 0, 0, 1.15, 0.72, 1.0);
  b.add('glossy', new THREE.SphereGeometry(0.034, 8, 6), 0x1e1e1e, -0.095, 0.54, 0.39);
  b.add('glossy', new THREE.SphereGeometry(0.034, 8, 6), 0x1e1e1e, 0.095, 0.54, 0.39);
  b.add('matte', new THREE.SphereGeometry(0.045, 8, 6), 0xff9ea8, -0.15, 0.44, 0.36, 0, 0, 0, 1.0, 0.7, 0.6);
  b.add('matte', new THREE.SphereGeometry(0.045, 8, 6), 0xff9ea8, 0.15, 0.44, 0.36, 0, 0, 0, 1.0, 0.7, 0.6);
  if (withCrown) {
    b.add('glossy', new THREE.CylinderGeometry(0.13, 0.095, 0.14, 7), 0xf4c430, 0, 0.74, 0.22);
    b.add('emissive', new THREE.SphereGeometry(0.045, 8, 6), 0x72f2eb, 0, 0.82, 0.22);
  }
  b.flush(g, mats, trackGeo);
  g.scale.setScalar(scale);
  return g;
}

/** Build a small sculpted treasure mesh for one of the 6 Bathhouse shelf niches. */
function buildTreasureMiniMesh(
  def: RoomTreasureDef,
  mats: { matte: THREE.Material; glossy: THREE.Material; emissive: THREE.Material },
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const b = new ColorBucketBatch();
  if (def.kind === 'shell') {
    b.add('glossy', new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), def.accentHex, 0, 0.04, 0, 0.35, 0, 0, 1.15, 0.65, 1.0);
    b.add('emissive', new THREE.SphereGeometry(0.11, 10, 8), 0xfff8ff, 0, 0.18, 0.03);
  } else if (def.kind === 'duck') {
    b.add('glossy', new THREE.SphereGeometry(0.18, 10, 8), def.accentHex, 0, 0.14, 0, 0, 0, 0, 1.0, 0.82, 1.2);
    b.add('glossy', new THREE.SphereGeometry(0.12, 10, 8), 0xffe466, 0, 0.3, 0.1);
    b.add('glossy', new THREE.ConeGeometry(0.055, 0.11, 8), 0xff8524, 0, 0.29, 0.23, Math.PI * 0.5, 0, 0);
  } else if (def.kind === 'jar') {
    b.add('glossy', new THREE.CylinderGeometry(0.14, 0.15, 0.32, 10), def.accentHex, 0, 0.17, 0);
    b.add('matte', new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), 0xd8a86a, 0, 0.36, 0);
    b.add('emissive', new THREE.TorusGeometry(0.15, 0.025, 6, 12), 0xf6e6ff, 0, 0.24, 0, Math.PI * 0.5, 0, 0);
  } else if (def.kind === 'crown') {
    b.add('matte', new THREE.SphereGeometry(0.2, 10, 8), def.accentHex, 0, 0.18, 0, 0, 0, 0, 1.15, 0.85, 1.15);
    b.add('glossy', new THREE.CylinderGeometry(0.12, 0.09, 0.11, 6), 0xf0c243, 0, 0.36, 0);
  } else if (def.kind === 'bell') {
    b.add('glossy', new THREE.ConeGeometry(0.19, 0.28, 12), def.accentHex, 0, 0.16, 0);
    b.add('emissive', new THREE.SphereGeometry(0.07, 8, 6), 0xfff7cf, 0, 0.32, 0);
  } else {
    b.add('matte', new THREE.CylinderGeometry(0.14, 0.16, 0.24, 10), def.accentHex, 0, 0.13, 0);
    b.add('matte', new THREE.SphereGeometry(0.12, 10, 8), 0xa4eae2, 0, 0.3, 0);
    b.add('matte', new THREE.CylinderGeometry(0.032, 0.036, 0.18, 6), 0x7ad8cf, -0.055, 0.44, 0, 0, 0, 0.18);
    b.add('matte', new THREE.CylinderGeometry(0.032, 0.036, 0.18, 6), 0x7ad8cf, 0.055, 0.44, 0, 0, 0, -0.18);
  }
  b.flush(g, mats, trackGeo);
  return g;
}

// ============================================================================
// Bathhouse Local Anchors
// ============================================================================
const BATH_SHELF_LOCAL = { x: -4.2, z: -10.35 };
const BATH_FAUCET_WHEEL_LOCAL = { x: 0, z: -5.15 };
const BATH_BIG_DUCK_LOCAL = { x: -7.5, z: -6.8 };
const BATH_SAUNA_BUCKET_LOCAL = { x: -11.4, z: -1.75 };
const BATH_LIFEGUARD_LOCAL = { x: 11.4, z: -1.2 };

const HIDING_DUCK_SPOTS: ReadonlyArray<{ id: string; label: string; x: number; y: number; z: number; yaw: number }> = [
  { id: 'hduck_rim_nw', label: 'Bubble-Rim Ducky', x: -3.9, y: 1.24, z: -3.2, yaw: 0.9 },
  { id: 'hduck_rim_se', label: 'Froth-Corner Ducky', x: 3.95, y: 1.24, z: 1.65, yaw: -2.2 },
  { id: 'hduck_sauna', label: 'Steamy Sauna Ducky', x: -10.3, y: 0.36, z: 1.85, yaw: 1.2 },
  { id: 'hduck_bench', label: 'Towel-Stack Ducky', x: 5.8, y: 0.92, z: -9.35, yaw: 0.15 },
  { id: 'hduck_fern', label: 'Fern-Pot Ducky', x: 4.5, y: 0.36, z: 8.2, yaw: -2.6 },
];

// ============================================================================
// Main Factory: createLodgeRoomsExtraSystem
// ============================================================================
export function createLodgeRoomsExtraSystem(maxAniso: number): LodgeRoomsExtraSystem {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'lodge_rooms_extra_root';

  const ownedGeos: THREE.BufferGeometry[] = [];
  const ownedMats: THREE.Material[] = [];
  const ownedTexs: THREE.Texture[] = [];
  const trackOwnGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeos.push(g);
    return g;
  };
  const trackOwnMat = <T extends THREE.Material>(m: T): T => {
    ownedMats.push(m);
    return m;
  };
  const trackOwnTex = <T extends THREE.Texture>(t: T): T => {
    ownedTexs.push(t);
    return t;
  };

  const audio = new BathhouseSynthAudio();
  const vcMats = {
    matte: trackOwnMat(new THREE.MeshLambertMaterial({ vertexColors: true })),
    glossy: trackOwnMat(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.12 })),
    emissive: trackOwnMat(new THREE.MeshBasicMaterial({ vertexColors: true })),
  };
  const topRooms = createTopRoomsController(vcMats);

  // --- 1. Framed 10-Room Grand Hall Lodge Directory Map Easel ---
  const hallOverlay = new THREE.Group();
  hallOverlay.position.set(GRAND_LODGE_HALL_CENTER.x, 0, GRAND_LODGE_HALL_CENTER.z);
  hallOverlay.visible = false;
  rootGroup.add(hallOverlay);

  const mapEasel = new THREE.Group();
  mapEasel.position.set(HALL_LODGE_MAP_LOCAL.x, HALL_LODGE_MAP_LOCAL.y, HALL_LODGE_MAP_LOCAL.z);
  mapEasel.rotation.y = HALL_LODGE_MAP_LOCAL.rotY;
  const easelBatch = new ColorBucketBatch();
  // Carved warm oak tripod easel legs (recessed cleanly behind frame) + golden frame + finial
  easelBatch.add('matte', new THREE.BoxGeometry(0.13, 2.2, 0.11), 0x6f4322, -0.78, 1.1, -0.06, -0.12, 0, 0.08);
  easelBatch.add('matte', new THREE.BoxGeometry(0.13, 2.2, 0.11), 0x6f4322, 0.78, 1.1, -0.06, -0.12, 0, -0.08);
  easelBatch.add('matte', new THREE.BoxGeometry(0.13, 2.15, 0.11), 0x5c361a, 0, 1.05, -0.56, -0.34, 0, 0);
  easelBatch.add('matte', new THREE.BoxGeometry(2.18, 1.66, 0.14), 0x7b4b26, 0, 1.62, 0.06, -0.12, 0, 0);
  easelBatch.add('glossy', new THREE.BoxGeometry(2.04, 1.52, 0.16), 0xdfb255, 0, 1.62, 0.07, -0.12, 0, 0);
  easelBatch.add('glossy', new THREE.SphereGeometry(0.14, 10, 8), 0xefc458, 0, 2.52, -0.08);
  easelBatch.flush(mapEasel, vcMats, trackOwnGeo);

  let hallMapTex = trackOwnTex(makeHallLodgeMapTexture(maxAniso));
  const hallMapMat = trackOwnMat(new THREE.MeshBasicMaterial({ map: hallMapTex }));
  const hallMapFace = new THREE.Mesh(trackOwnGeo(new THREE.PlaneGeometry(1.9, 1.38)), hallMapMat);
  hallMapFace.position.set(0, 1.62, 0.165);
  hallMapFace.rotation.x = -0.12;
  mapEasel.add(hallMapFace);
  hallOverlay.add(mapEasel);

  // --- 2. Bubble Bathhouse Dynamic State (populated lazily when room builds) ---
  const bathTreasureMeshes: Array<{ id: string; foundGroup: THREE.Group; outlineMesh: THREE.Mesh }> = [];
  let faucetWheelPivot: THREE.Group | null = null;
  let bigDuckPivot: THREE.Group | null = null;
  let saunaBucketPivot: THREE.Group | null = null;
  let geyserBubblesInst: THREE.InstancedMesh | null = null;
  let saunaBurstSteamInst: THREE.InstancedMesh | null = null;
  let tubSplashInst: THREE.InstancedMesh | null = null;
  const hidingDuckRigs: Array<{
    id: string;
    label: string;
    group: THREE.Group;
    baseY: number;
    x: number;
    z: number;
    found: boolean;
  }> = [];

  // Animation timers for the 3 silly taps + interactive tub splashing!
  let faucetSpinTimer = 0;
  let bigDuckBounceTimer = 0;
  let saunaBucketTipTimer = 0;
  let tubSplashBurstTimer = 0;
  let splashOriginX = 0;
  let splashOriginZ = -1.0;
  let prevBathX = 0;
  let prevBathZ = 7.5;
  let bathSplashCooldown = 0;
  let wadeSplashIntensity = 0;

  // Optional "Find 5 Ducks in the Bubbles" Challenge runtime
  let duckChallengeActive = false;
  let duckChallengeFound = 0;

  // Persistent map/shelf toast card auto-dismiss when player walks away
  let openCardOrigin: { roomId: string; x: number; z: number } | null = null;

  let activeRoomId: string | null = null;
  let lastMapSignature = '';

  const refreshHallMapTexture = (lodgeState: LodgeSaveState) => {
    const sig = JSON.stringify({
      t: lodgeState.roomTreasures ?? {},
      d: lodgeState.discoveredRooms ?? [],
    });
    if (sig === lastMapSignature) return;
    lastMapSignature = sig;
    const nextTex = makeHallLodgeMapTexture(maxAniso, lodgeState);
    const prevTex = hallMapTex;
    hallMapTex = nextTex;
    hallMapMat.map = nextTex;
    hallMapMat.needsUpdate = true;
    const idx = ownedTexs.indexOf(prevTex);
    if (idx >= 0) ownedTexs.splice(idx, 1);
    prevTex.dispose();
    ownedTexs.push(nextTex);
  };

  const syncBathhouseShelf = (lodgeState: LodgeSaveState) => {
    const foundSet = new Set(lodgeState.roomTreasures?.[GRAND_LODGE_BATHHOUSE_ID] ?? []);
    for (const slot of bathTreasureMeshes) {
      const has = foundSet.has(slot.id);
      slot.foundGroup.visible = has;
      slot.outlineMesh.visible = !has;
    }
  };

  const resetDuckChallenge = () => {
    duckChallengeActive = false;
    duckChallengeFound = 0;
    for (const d of hidingDuckRigs) {
      d.found = false;
      d.group.visible = false;
    }
  };

  const startDuckChallenge = (callbacks: LodgeRoomExtraCallbacks) => {
    duckChallengeActive = true;
    duckChallengeFound = 0;
    for (const d of hidingDuckRigs) {
      d.found = false;
      d.group.visible = true;
      d.group.scale.setScalar(1);
    }
    audio.playDuckSqueak(true);
    callbacks.triggerBunnyAnim('ring');
    callbacks.emitToast({
      kind: 'trial',
      title: 'Find 5 Ducks in the Bubbles!',
      subtitle: '5 cheeky duckies hid around the Bathhouse! Tap each one to scoop it up.',
    });
    callbacks.onStateMutated();
  };

  const checkBathhouseMilestoneRewards = (
    lodgeState: LodgeSaveState,
    callbacks: LodgeRoomExtraCallbacks,
  ) => {
    const count = (lodgeState.roomTreasures?.[GRAND_LODGE_BATHHOUSE_ID] ?? []).length;
    if (count >= 2) {
      callbacks.grantDecorItem(BATHHOUSE_REWARD_ITEMS.twoTreasures, 'Bubble Bathhouse (2/6 Treasures)');
    }
    if (count >= 4) {
      callbacks.grantDecorItem(BATHHOUSE_REWARD_ITEMS.fourTreasures, 'Bubble Bathhouse (4/6 Treasures)');
    }
    if (count >= BATHHOUSE_TREASURES.length) {
      callbacks.grantDecorItem(BATHHOUSE_REWARD_ITEMS.allSixTreasures, 'Bubble Bathhouse Complete (6/6 Treasures!)');
    }
  };

  // ==========================================================================
  // Lazy Builder: Bubble Bathhouse (28m x 22m x 9m, 0 Lights, <150 Draw Calls!)
  // ==========================================================================
  const buildBubbleBathhouse = (
    aniso: number,
    trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
    trackMat: <T extends THREE.Material>(m: T) => T,
    trackTex: <T extends THREE.Texture>(t: T) => T,
  ): BuiltWingRoom => {
    const cfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_BATHHOUSE_ID];
    const roomGroup = new THREE.Group();
    roomGroup.name = 'grand_lodge_bathhouse_room';
    roomGroup.position.set(cfg.centerX, 0, cfg.centerZ);
    roomGroup.visible = false;

    const colliders: RoomBoxCollider[] = [];
    const addBox = (
      minX: number,
      maxX: number,
      minY: number,
      maxY: number,
      minZ: number,
      maxZ: number,
      blocksCamera = true,
    ) => {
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

    const W = cfg.halfW * 2; // 28
    const D = cfg.halfD * 2; // 22
    const H = cfg.height; // 9

    // --- Procedural Tile Textures ---
    const floorTex = trackTex(makeBathFloorTexture(aniso));
    const wallTex = trackTex(makeBathWallTexture(aniso));
    const skyTex = trackTex(makeBathSkylightTexture(aniso));

    const floorMat = trackMat(new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.34, metalness: 0.06 }));
    const wallMat = trackMat(new THREE.MeshLambertMaterial({ map: wallTex }));
    const ceilMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xf6fbfa }));
    const skyMat = trackMat(new THREE.MeshBasicMaterial({ map: skyTex }));
    const waterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x58dce6,
        emissive: 0x2a8e99,
        emissiveIntensity: 0.36,
        roughness: 0.14,
        metalness: 0.12,
        transparent: true,
        opacity: 0.78,
      }),
    );

    // Floor slab
    const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(W + 0.6, 0.4, D + 0.6)), floorMat);
    floorMesh.position.set(0, -0.2, 0);
    floorMesh.receiveShadow = true;
    roomGroup.add(floorMesh);

    // 4 single-sided inward-facing outer walls (FrontSide facing into room)
    const wallDefs: Array<[number, number, number, number, number, number]> = [
      [W + 0.4, H, 0, H * 0.5, -cfg.halfD, 0], // North
      [W + 0.4, H, 0, H * 0.5, cfg.halfD, Math.PI], // South
      [D + 0.4, H, -cfg.halfW, H * 0.5, 0, Math.PI * 0.5], // West
      [D + 0.4, H, cfg.halfW, H * 0.5, 0, -Math.PI * 0.5], // East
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

    // Ceiling at y = 9 with sunlit frosted cupola skylight!
    const ceilPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(W + 0.4, D + 0.4)), ceilMat);
    ceilPlane.position.set(0, H, 0);
    ceilPlane.rotation.x = Math.PI * 0.5;
    roomGroup.add(ceilPlane);

    const skylightDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(6.8, 16)), skyMat);
    skylightDisc.position.set(0, H - 0.04, -0.8);
    skylightDisc.rotation.x = Math.PI * 0.5;
    roomGroup.add(skylightDisc);

    // ------------------------------------------------------------------------
    // Static Architecture, Giant Tub Centerpiece & Edge Vignettes (3 Draw Calls!)
    // ------------------------------------------------------------------------
    const batch = new ColorBucketBatch();

    // A. Octagonal Spa Corner Pilasters & Skylight Brass Frame
    const corners: Array<[number, number, number]> = [
      [-12.6, -9.6, Math.PI * 0.25],
      [12.6, -9.6, -Math.PI * 0.25],
      [-12.6, 9.6, Math.PI * 0.75],
      [12.6, 9.6, -Math.PI * 0.75],
    ];
    for (const [cx, cz, rotY] of corners) {
      batch.add('glossy', new THREE.CylinderGeometry(0.62, 0.76, H - 0.4, 10), 0xf6f4ee, cx, (H - 0.4) * 0.5, cz);
      batch.add('glossy', new THREE.TorusGeometry(0.74, 0.1, 8, 14), 0xdfb255, cx, 0.4, cz, Math.PI * 0.5, 0, 0);
      batch.add('glossy', new THREE.TorusGeometry(0.66, 0.1, 8, 14), 0xdfb255, cx, H - 0.55, cz, Math.PI * 0.5, 0, 0);
      batch.add('glossy', new THREE.TorusGeometry(0.68, 0.06, 8, 14), 0x76d6cc, cx, 3.8, cz, Math.PI * 0.5, 0, 0);
      const sx = cx + Math.sin(rotY) * 0.9;
      const sz = cz + Math.cos(rotY) * 0.9;
      batch.add('glossy', new THREE.CylinderGeometry(0.06, 0.06, 0.42, 6), 0xdfb255, sx, 4.9, sz);
      batch.add('emissive', new THREE.SphereGeometry(0.28, 10, 8), 0xfff5d6, sx, 5.2, sz);
      addBox(cx - 0.85, cx + 0.85, 0, H, cz - 0.85, cz + 0.85, true);
    }
    batch.add('glossy', new THREE.TorusGeometry(6.85, 0.22, 8, 24), 0xdfb255, 0, H - 0.14, -0.8, Math.PI * 0.5, 0, 0);
    batch.add('matte', new THREE.TorusGeometry(7.35, 0.34, 8, 24), 0x92dfd6, 0, H - 0.2, -0.8, Math.PI * 0.5, 0, 0);

    // B. HUGE CENTERPIECE: Sculpted 10m x 7.4m Royal Bubble Bath Pool (x=0, z=-1.0) — NOW WADEABLE!
    const tubZ = -1.0;
    // Outer porcelain tub shell (hollow visual basin: plinth + open cylinder rim + inner mosaic bottom at y=0.44)
    batch.add('glossy', new THREE.CylinderGeometry(5.15, 5.4, 0.28, 24), 0x7ad8cf, 0, 0.14, tubZ, 0, 0, 0, 1.0, 1.0, 0.76);
    batch.add('glossy', new THREE.CylinderGeometry(4.78, 4.35, 0.96, 24, 1, true), 0xf9fcfb, 0, 0.68, tubZ, 0, 0, 0, 1.0, 1.0, 0.74);
    batch.add('glossy', new THREE.CylinderGeometry(4.46, 4.46, 0.44, 24), 0xb8ece8, 0, 0.22, tubZ, 0, 0, 0, 1.0, 1.0, 0.73);
    batch.add('glossy', new THREE.TorusGeometry(4.74, 0.26, 10, 28), 0xffffff, 0, 1.15, tubZ, Math.PI * 0.5, 0, 0, 1.0, 0.74, 1.0);
    batch.add('glossy', new THREE.TorusGeometry(4.55, 0.08, 8, 28), 0xe6b84c, 0, 1.32, tubZ, Math.PI * 0.5, 0, 0, 1.0, 0.74, 1.0);
    // Cute south cedar spa entry steps so the bunny can walk right up and splash in!
    batch.add('matte', new THREE.BoxGeometry(3.3, 0.42, 0.78), 0xc98b52, 0, 0.21, 3.56);
    batch.add('matte', new THREE.BoxGeometry(3.3, 0.84, 0.86), 0xb87941, 0, 0.42, 2.76);
    batch.add('glossy', new THREE.BoxGeometry(3.34, 0.06, 0.08), 0xe6b84c, 0, 0.43, 3.94);
    batch.add('glossy', new THREE.BoxGeometry(3.34, 0.06, 0.08), 0xe6b84c, 0, 0.85, 3.18);
    batch.add('matte', new THREE.BoxGeometry(2.6, 0.05, 0.52), 0x7ad8cf, 0, 0.44, 3.55);
    batch.add('matte', new THREE.BoxGeometry(2.6, 0.05, 0.56), 0xf7a992, 0, 0.86, 2.78);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.35;
      batch.add('glossy', new THREE.SphereGeometry(0.42, 10, 8), 0xe2b34c, Math.cos(a) * 4.55, 0.32, tubZ + Math.sin(a) * 3.35, 0, 0, 0, 1.1, 0.75, 1.1);
    }
    // Towering Golden Brass Swan-Neck Faucet at North Rim
    batch.add('glossy', new THREE.CylinderGeometry(0.38, 0.52, 0.55, 12), 0xe2b34c, 0, 1.35, -4.65);
    batch.add('glossy', new THREE.CylinderGeometry(0.22, 0.28, 2.25, 12), 0xe8bc56, 0, 2.55, -4.65);
    batch.add('glossy', new THREE.TorusGeometry(0.75, 0.2, 10, 16, Math.PI), 0xe8bc56, 0, 3.62, -3.9, 0, Math.PI * 0.5, 0);
    batch.add('glossy', new THREE.ConeGeometry(0.28, 0.42, 10), 0xf0c966, 0, 3.45, -3.15, Math.PI, 0, 0);
    // Sparkling pouring waterfall ribbon
    batch.add('emissive', new THREE.CylinderGeometry(0.16, 0.28, 2.35, 10), 0x8ef2fa, 0, 2.22, -3.15);
    batch.add('emissive', new THREE.TorusGeometry(0.55, 0.14, 8, 16), 0xe8fdff, 0, 1.12, -3.15, Math.PI * 0.5, 0, 0);
    batch.add('glossy', new THREE.CylinderGeometry(0.16, 0.18, 0.34, 10), 0xf48678, -0.78, 1.44, -4.52);
    batch.add('glossy', new THREE.CylinderGeometry(0.16, 0.18, 0.34, 10), 0x62ced9, 0.78, 1.44, -4.52);
    // Compact faucet column collider only — the entire tub interior is open to wade and splash in!
    addBox(-0.95, 0.95, 0, 3.8, -5.05, -4.15, false);

    // Shimmering translucent turquoise bathwater plane inside the tub
    const waterDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(4.56, 24)), waterMat);
    waterDisc.position.set(0, 1.06, tubZ);
    waterDisc.rotation.x = -Math.PI * 0.5;
    waterDisc.scale.set(1.0, 0.74, 1.0);
    roomGroup.add(waterDisc);

    // C. NORTH WALL: Open-Front Bathhouse 6-Treasure Display Cabinet + Plush Towel Bench
    batch.add('matte', new THREE.BoxGeometry(4.4, 2.68, 0.14), 0xd8f1ed, BATH_SHELF_LOCAL.x, 1.38, -10.84);
    batch.add('glossy', new THREE.BoxGeometry(0.22, 2.74, 0.9), 0xf6f2e8, BATH_SHELF_LOCAL.x - 2.2, 1.38, -10.44);
    batch.add('glossy', new THREE.BoxGeometry(0.22, 2.74, 0.9), 0xf6f2e8, BATH_SHELF_LOCAL.x + 2.2, 1.38, -10.44);
    batch.add('glossy', new THREE.BoxGeometry(4.68, 0.24, 0.98), 0xdfb255, BATH_SHELF_LOCAL.x, 2.78, -10.42);
    batch.add('glossy', new THREE.BoxGeometry(4.48, 0.16, 0.9), 0x76d6cc, BATH_SHELF_LOCAL.x, 1.62, -10.42);
    batch.add('glossy', new THREE.BoxGeometry(4.48, 0.16, 0.9), 0x76d6cc, BATH_SHELF_LOCAL.x, 0.72, -10.42);
    batch.add('glossy', new THREE.BoxGeometry(4.56, 0.22, 0.94), 0xf6f2e8, BATH_SHELF_LOCAL.x, 0.11, -10.42);
    addBox(BATH_SHELF_LOCAL.x - 2.38, BATH_SHELF_LOCAL.x + 2.38, 0, 2.95, -10.96, -9.85, true);

    batch.add('matte', new THREE.BoxGeometry(4.8, 0.65, 1.25), 0xdfb888, 5.8, 0.34, -10.1);
    batch.add('matte', new THREE.BoxGeometry(4.6, 0.22, 1.15), 0xf7a992, 5.8, 0.74, -10.1);
    for (let i = 0; i < 4; i++) {
      const col = [0x7ad8cf, 0xfff0c2, 0xf7a992, 0xc8a9f2][i];
      batch.add('matte', new THREE.CylinderGeometry(0.18, 0.18, 0.86, 10), col, 4.15 + i * 0.42, 1.02, -10.1, Math.PI * 0.5, 0, 0);
    }
    batch.add('glossy', new THREE.CylinderGeometry(0.24, 0.26, 0.58, 10), 0xc8a9f2, 6.75, 1.12, -10.1);
    batch.add('glossy', new THREE.CylinderGeometry(0.22, 0.24, 0.48, 10), 0x82e2d8, 7.35, 1.07, -10.1);
    addBox(3.3, 8.3, 0, 1.6, -10.9, -9.35, false);

    // D. WEST WALL: Cedar Steam Sauna Alcove + Pearl Vanity Mirror
    batch.add('matte', new THREE.BoxGeometry(1.85, 0.52, 5.4), 0xc98b52, -12.9, 0.26, -1.7);
    batch.add('matte', new THREE.BoxGeometry(1.15, 0.58, 5.4), 0xb87941, -13.3, 0.8, -1.7);
    batch.add('matte', new THREE.CylinderGeometry(0.74, 0.84, 0.92, 12), 0x8d867e, -11.9, 0.46, -1.75);
    batch.add('emissive', new THREE.SphereGeometry(0.32, 9, 7), 0xffb36b, -11.9, 0.95, -1.75, 0, 0, 0, 1.6, 0.55, 1.6);
    batch.add('matte', new THREE.BoxGeometry(0.26, 4.2, 5.8), 0x9e6334, -13.82, 2.1, -1.7);
    addBox(-13.95, -11.1, 0, 4.2, -4.6, 1.2, true);

    batch.add('glossy', new THREE.BoxGeometry(1.1, 2.35, 2.4), 0xf4faf9, -13.3, 1.18, 5.2);
    batch.add('glossy', new THREE.TorusGeometry(0.88, 0.09, 8, 18), 0xdfb255, -13.78, 3.2, 5.2, 0, Math.PI * 0.5, 0);
    batch.add('emissive', new THREE.CircleGeometry(0.84, 16), 0xdcf7fb, -13.74, 3.2, 5.2, 0, Math.PI * 0.5, 0);
    addBox(-13.95, -12.65, 0, 3.8, 3.8, 6.6, true);

    // E. EAST WALL: Duck Lifeguard Chair + Heated Marble Loungers
    for (const dx of [-0.55, 0.55]) {
      for (const dz of [-0.55, 0.55]) {
        batch.add('matte', new THREE.CylinderGeometry(0.08, 0.1, 1.95, 8), 0xf6f3ea, 12.45 + dx, 0.98, -1.2 + dz);
      }
    }
    batch.add('matte', new THREE.BoxGeometry(1.38, 0.18, 1.38), 0x76d6cc, 12.45, 1.95, -1.2);
    batch.add('matte', new THREE.BoxGeometry(0.2, 1.15, 1.38), 0xf7a992, 13.05, 2.55, -1.2);
    batch.add('glossy', new THREE.TorusGeometry(0.46, 0.12, 8, 16), 0xf47a6c, 11.72, 1.35, -1.2, 0, Math.PI * 0.5, 0);
    batch.add('glossy', new THREE.TorusGeometry(0.46, 0.125, 8, 8, Math.PI * 0.45), 0xffffff, 11.71, 1.35, -1.2, 0, Math.PI * 0.5, 0);
    batch.add('glossy', new THREE.CylinderGeometry(0.07, 0.07, 1.9, 8), 0xdfb255, 12.45, 3.55, -1.2);
    batch.add('matte', new THREE.ConeGeometry(1.55, 0.72, 10), 0xffe066, 12.45, 4.58, -1.2);
    batch.add('matte', new THREE.TorusGeometry(1.52, 0.07, 6, 16), 0xf7a992, 12.45, 4.24, -1.2, Math.PI * 0.5, 0, 0);
    addBox(11.65, 13.45, 0, 4.8, -2.15, -0.25, true);

    for (const lz of [2.6, 8.2]) {
      batch.add('glossy', new THREE.BoxGeometry(2.1, 0.46, 1.15), 0xf6f3ec, 12.55, 0.23, lz);
      batch.add('matte', new THREE.BoxGeometry(1.9, 0.18, 1.02), 0xf7a992, 12.55, 0.54, lz);
      batch.add('matte', new THREE.CylinderGeometry(0.18, 0.18, 0.92, 10), 0x7ad8cf, 13.25, 0.72, lz, Math.PI * 0.5, 0, 0);
      addBox(11.4, 13.7, 0, 1.1, lz - 0.65, lz + 0.65, false);
    }

    // F. SOUTH WALL: Ornate Arched EXIT TO HALL Doorway Directly Behind Spawn (inward-only so camera glides right through!)
    batch.addInward('glossy', new THREE.BoxGeometry(4.4, 4.1, 0.4), 0xdfb255, 0, 0, -1, 0, 2.05, 10.82);
    batch.addInward('matte', new THREE.BoxGeometry(3.65, 3.7, 0.34), 0x67b8b2, 0, 0, -1, 0, 1.85, 10.72);
    batch.addInward('glossy', new THREE.TorusGeometry(1.85, 0.16, 8, 16, Math.PI), 0xdfb255, 0, 0, -1, 0, 3.9, 10.72);
    batch.add('emissive', new THREE.CircleGeometry(1.75, 16, 0, Math.PI), 0xfff5d6, 0, 3.9, 10.68, 0, Math.PI, 0);
    batch.addInward('glossy', new THREE.TorusGeometry(0.18, 0.05, 7, 12), 0xf4cc62, 0, 0, -1, -0.42, 1.85, 10.52);
    batch.addInward('glossy', new THREE.TorusGeometry(0.18, 0.05, 7, 12), 0xf4cc62, 0, 0, -1, 0.42, 1.85, 10.52);
    for (const sx of [-3.3, 3.3]) {
      batch.add('glossy', new THREE.CylinderGeometry(0.55, 0.42, 0.85, 10), 0xf7a992, sx, 0.42, 9.8);
      for (let lf = 0; lf < 6; lf++) {
        const a = (lf / 6) * Math.PI * 2;
        batch.add('matte', new THREE.ConeGeometry(0.32, 1.2, 6), 0x4ba877, sx + Math.cos(a) * 0.32, 1.25, 9.8 + Math.sin(a) * 0.32, Math.sin(a) * 0.5, a, -Math.cos(a) * 0.5);
      }
      addBox(sx - 0.65, sx + 0.65, 0, 2.0, 9.15, 10.45, false);
    }
    // Plush pastel bathmats
    batch.add('matte', new THREE.CylinderGeometry(2.4, 2.4, 0.05, 20), 0xf7a992, 0, 0.03, 7.6, 0, 0, 0, 1.2, 1.0, 0.65);
    batch.add('matte', new THREE.CylinderGeometry(1.9, 1.9, 0.05, 20), 0xfff2cf, 0, 0.055, 7.6, 0, 0, 0, 1.15, 1.0, 0.6);
    batch.add('matte', new THREE.CylinderGeometry(1.8, 1.8, 0.05, 18), 0x8be2d8, -7.8, 0.03, -1.6, 0, 0, 0, 0.72, 1.0, 1.35);
    batch.add('matte', new THREE.CylinderGeometry(1.8, 1.8, 0.05, 18), 0x8be2d8, 7.8, 0.03, -1.2, 0, 0, 0, 0.72, 1.0, 1.35);

    batch.flush(roomGroup, vcMats, trackGeo);

    // Crisp "EXIT TO HALL" plaque right above South Exit Arch (single-sided facing -Z!)
    const exitPlaqueTex = trackTex(makeDoorPlaqueTexture('EXIT TO HALL', aniso, '#2f6d6c'));
    const exitPlaqueMat = trackMat(new THREE.MeshBasicMaterial({ map: exitPlaqueTex }));
    const exitPlaque = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.2, 0.78)), exitPlaqueMat);
    exitPlaque.position.set(0, 6.22, 10.65);
    exitPlaque.rotation.y = Math.PI;
    roomGroup.add(exitPlaque);

    // ------------------------------------------------------------------------
    // 6-Treasure Shelf Niches (glowing sculpted treasures + gold outlines!)
    // ------------------------------------------------------------------------
    bathTreasureMeshes.length = 0;
    const outlineMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xd9a12b,
        transparent: true,
        opacity: 0.85,
      }),
    );
    const outlineRingGeo = trackGeo(new THREE.TorusGeometry(0.28, 0.04, 8, 18));
    BATHHOUSE_TREASURES.forEach((tDef, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const sx = BATH_SHELF_LOCAL.x + (col - 1) * 1.28;
      const sy = row === 0 ? 1.72 : 0.82;
      const sz = -10.3;
      const foundGroup = buildTreasureMiniMesh(tDef, vcMats, trackGeo);
      foundGroup.position.set(sx, sy, sz);
      foundGroup.scale.setScalar(1.22);
      foundGroup.visible = false;
      roomGroup.add(foundGroup);

      const outlineMesh = new THREE.Mesh(outlineRingGeo, outlineMat);
      outlineMesh.position.set(sx, sy + 0.34, sz);
      roomGroup.add(outlineMesh);
      bathTreasureMeshes.push({ id: tDef.id, foundGroup, outlineMesh });
    });

    // ------------------------------------------------------------------------
    // 3 SILLY TAP TOYS (Each animated + synthesized sound!)
    // ------------------------------------------------------------------------
    // Silly Toy 1: Giant Golden Faucet Wheel on North side of Tub
    faucetWheelPivot = new THREE.Group();
    faucetWheelPivot.position.set(BATH_FAUCET_WHEEL_LOCAL.x, 1.85, BATH_FAUCET_WHEEL_LOCAL.z);
    const fwBatch = new ColorBucketBatch();
    fwBatch.add('glossy', new THREE.TorusGeometry(0.55, 0.085, 8, 18), 0xf4c430, 0, 0, 0);
    fwBatch.add('glossy', new THREE.CylinderGeometry(0.14, 0.14, 0.22, 10), 0xdfb255, 0, 0, 0.05, Math.PI * 0.5, 0, 0);
    for (let sp = 0; sp < 4; sp++) {
      const a = (sp / 4) * Math.PI;
      fwBatch.add('glossy', new THREE.CylinderGeometry(0.045, 0.045, 1.05, 6), 0xf4c430, 0, 0, 0, 0, 0, a);
    }
    fwBatch.flush(faucetWheelPivot, vcMats, trackGeo);
    roomGroup.add(faucetWheelPivot);

    // Silly Toy 2: Giant Squeaky Admiral Duck (NW lounge corner)
    bigDuckPivot = new THREE.Group();
    bigDuckPivot.position.set(BATH_BIG_DUCK_LOCAL.x, 0.22, BATH_BIG_DUCK_LOCAL.z);
    bigDuckPivot.rotation.y = 0.65;
    const bigDuckMesh = buildRubberDuckGroup(2.15, true, vcMats, trackGeo);
    bigDuckPivot.add(bigDuckMesh);
    roomGroup.add(bigDuckPivot);
    addBox(BATH_BIG_DUCK_LOCAL.x - 1.05, BATH_BIG_DUCK_LOCAL.x + 1.05, 0, 2.2, BATH_BIG_DUCK_LOCAL.z - 1.05, BATH_BIG_DUCK_LOCAL.z + 1.05, false);

    // Silly Toy 3: Tipping Cedar Sauna Steam Bucket over Glowing Stones
    saunaBucketPivot = new THREE.Group();
    saunaBucketPivot.position.set(BATH_SAUNA_BUCKET_LOCAL.x, 2.2, BATH_SAUNA_BUCKET_LOCAL.z);
    const sbBatch = new ColorBucketBatch();
    sbBatch.add('matte', new THREE.CylinderGeometry(0.46, 0.36, 0.66, 12), 0xc58347, 0, 0, 0);
    sbBatch.add('glossy', new THREE.TorusGeometry(0.43, 0.04, 6, 14), 0xdfb255, 0, 0.18, 0, Math.PI * 0.5, 0, 0);
    sbBatch.add('glossy', new THREE.TorusGeometry(0.39, 0.04, 6, 14), 0xdfb255, 0, -0.18, 0, Math.PI * 0.5, 0, 0);
    sbBatch.flush(saunaBucketPivot, vcMats, trackGeo);
    roomGroup.add(saunaBucketPivot);

    // ------------------------------------------------------------------------
    // Instanced Foam (88), Floating Bubbles (34), Steam Puffs (20) + Burst Pools
    // ------------------------------------------------------------------------
    const sphereLo = trackGeo(new THREE.SphereGeometry(1, 9, 7));
    const foamMat = trackMat(new THREE.MeshLambertMaterial({ color: 0xf6feff, emissive: 0xdff8ff, emissiveIntensity: 0.28 }));
    const foamCount = 88;
    const foamInst = new THREE.InstancedMesh(sphereLo, foamMat, foamCount);
    const foamMeta: Array<{ x: number; y: number; z: number; r: number; ph: number }> = [];
    for (let i = 0; i < foamCount; i++) {
      const a = (i / foamCount) * Math.PI * 2 * 3.7;
      const rad = i < 42 ? 3.5 + (i % 5) * 0.22 : 0.6 + ((i * 1.37) % 3.1);
      const fx = Math.cos(a) * rad;
      const fz = tubZ + Math.sin(a) * rad * 0.72;
      const fr = 0.26 + ((i * 7) % 10) * 0.032;
      const fy = 1.12 + ((i * 3) % 5) * 0.04;
      foamMeta.push({ x: fx, y: fy, z: fz, r: fr, ph: i * 0.43 });
      _v.set(fx, fy, fz);
      _q.identity();
      _s.set(fr, fr * 0.76, fr);
      _m4.compose(_v, _q, _s);
      foamInst.setMatrixAt(i, _m4);
    }
    foamInst.instanceMatrix.needsUpdate = true;
    roomGroup.add(foamInst);

    const bubbleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xdafaff,
        emissive: 0x99ecff,
        emissiveIntensity: 0.45,
        roughness: 0.08,
        metalness: 0.15,
        transparent: true,
        opacity: 0.72,
      }),
    );
    const bubbleCount = 34;
    const bubblesInst = new THREE.InstancedMesh(sphereLo, bubbleMat, bubbleCount);
    const bubbleSeeds = Array.from({ length: bubbleCount }, (_, i) => ({
      a: i * 1.9,
      rad: 0.8 + (i % 7) * 0.56,
      speed: 0.45 + (i % 5) * 0.14,
      r: 0.14 + (i % 4) * 0.06,
      off: (i * 0.31) % 1,
    }));
    roomGroup.add(bubblesInst);

    // Geyser burst bubbles (22 instances, hidden at scale 0 unless faucet wheel tapped!)
    geyserBubblesInst = new THREE.InstancedMesh(sphereLo, bubbleMat, 22);
    for (let i = 0; i < 22; i++) {
      _m4.makeScale(0, 0, 0);
      geyserBubblesInst.setMatrixAt(i, _m4);
    }
    geyserBubblesInst.instanceMatrix.needsUpdate = true;
    roomGroup.add(geyserBubblesInst);

    const steamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf4fdff,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
    );
    const steamCount = 20;
    const steamInst = new THREE.InstancedMesh(sphereLo, steamMat, steamCount);
    roomGroup.add(steamInst);

    saunaBurstSteamInst = new THREE.InstancedMesh(sphereLo, steamMat, 16);
    for (let i = 0; i < 16; i++) {
      _m4.makeScale(0, 0, 0);
      saunaBurstSteamInst.setMatrixAt(i, _m4);
    }
    saunaBurstSteamInst.instanceMatrix.needsUpdate = true;
    roomGroup.add(saunaBurstSteamInst);

    // Interactive tub splashing droplets & bubbly ripples around the bunny!
    tubSplashInst = new THREE.InstancedMesh(sphereLo, bubbleMat, 24);
    tubSplashInst.frustumCulled = false;
    for (let i = 0; i < 24; i++) {
      _m4.makeScale(0, 0, 0);
      tubSplashInst.setMatrixAt(i, _m4);
    }
    tubSplashInst.instanceMatrix.needsUpdate = true;
    roomGroup.add(tubSplashInst);

    // ------------------------------------------------------------------------
    // Gliding 5-Duck Rubber Duck Fleet inside the Giant Bubble Tub
    // ------------------------------------------------------------------------
    const fleetDucks: Array<{ group: THREE.Group; radius: number; speed: number; phase: number }> = [];
    const fleetSpecs: Array<[number, boolean, number, number, number]> = [
      [1.15, true, 1.95, 0.34, 0.0],
      [0.82, false, 2.75, 0.42, 1.35],
      [0.74, false, 3.2, -0.36, 2.5],
      [0.86, false, 2.35, 0.38, 3.9],
      [0.7, false, 1.35, -0.45, 5.1],
    ];
    for (const [sc, crown, rad, spd, ph] of fleetSpecs) {
      const d = buildRubberDuckGroup(sc, crown, vcMats, trackGeo);
      roomGroup.add(d);
      fleetDucks.push({ group: d, radius: rad, speed: spd, phase: ph });
    }

    // ------------------------------------------------------------------------
    // 5 Hiding Ducks for "Find 5 Ducks in the Bubbles" Optional Challenge
    // ------------------------------------------------------------------------
    hidingDuckRigs.length = 0;
    for (const spot of HIDING_DUCK_SPOTS) {
      const g = buildRubberDuckGroup(0.95, false, vcMats, trackGeo);
      g.position.set(spot.x, spot.y, spot.z);
      g.rotation.y = spot.yaw;
      g.visible = false;
      roomGroup.add(g);
      hidingDuckRigs.push({
        id: spot.id,
        label: spot.label,
        group: g,
        baseY: spot.y,
        x: spot.x,
        z: spot.z,
        found: false,
      });
    }

    const updateCustom = (time: number, _dt: number, lodgeState: LodgeSaveState) => {
      syncBathhouseShelf(lodgeState);

      // Gentle foam bobbing
      for (let i = 0; i < foamCount; i++) {
        const fm = foamMeta[i];
        const pulse = 1 + Math.sin(time * 2.1 + fm.ph) * 0.07;
        _v.set(fm.x, fm.y + Math.sin(time * 1.8 + fm.ph) * 0.035, fm.z);
        _q.identity();
        _s.set(fm.r * pulse, fm.r * 0.74 * pulse, fm.r * pulse);
        _m4.compose(_v, _q, _s);
        foamInst.setMatrixAt(i, _m4);
      }
      foamInst.instanceMatrix.needsUpdate = true;

      // Floating rising soap bubbles
      for (let i = 0; i < bubbleCount; i++) {
        const bs = bubbleSeeds[i];
        const u = (time * bs.speed * 0.22 + bs.off) % 1;
        const bx = Math.cos(bs.a + time * 0.35) * bs.rad;
        const bz = tubZ + Math.sin(bs.a + time * 0.35) * bs.rad * 0.72;
        const by = 1.25 + u * 6.4;
        const sc = bs.r * Math.sin(u * Math.PI);
        _v.set(bx, by, bz);
        _q.identity();
        _s.setScalar(Math.max(0.01, sc));
        _m4.compose(_v, _q, _s);
        bubblesInst.setMatrixAt(i, _m4);
      }
      bubblesInst.instanceMatrix.needsUpdate = true;

      // Gentle rising steam wisps over tub + sauna stones
      for (let i = 0; i < steamCount; i++) {
        const u = (time * 0.19 + i / steamCount) % 1;
        const isSauna = i < 8;
        const sx = isSauna ? -11.9 + Math.sin(time + i * 1.4) * 0.55 : Math.cos(i * 2.1 + time * 0.2) * 2.6;
        const sz = isSauna ? -1.75 + Math.cos(time + i * 1.1) * 0.6 : tubZ + Math.sin(i * 2.1 + time * 0.2) * 1.8;
        const sy = (isSauna ? 1.1 : 1.3) + u * 5.2;
        const sc = (0.35 + u * 0.75) * Math.sin(u * Math.PI);
        _v.set(sx, sy, sz);
        _q.identity();
        _s.set(sc, sc * 0.72, sc);
        _m4.compose(_v, _q, _s);
        steamInst.setMatrixAt(i, _m4);
      }
      steamInst.instanceMatrix.needsUpdate = true;

      // Gliding rubber duck fleet
      for (let i = 0; i < fleetDucks.length; i++) {
        const fd = fleetDucks[i];
        const ang = time * fd.speed + fd.phase;
        const dx = Math.cos(ang) * fd.radius;
        const dz = tubZ + Math.sin(ang) * fd.radius * 0.72;
        fd.group.position.set(dx, 1.07 + Math.sin(time * 2.8 + i) * 0.05, dz);
        const tx = -Math.sin(ang) * fd.speed;
        const tz = Math.cos(ang) * fd.speed * 0.72;
        fd.group.rotation.y = Math.atan2(tx, tz);
        fd.group.rotation.z = Math.sin(time * 3.1 + i * 1.3) * 0.08;
      }

      // Bobbing found treasures on the shelf
      for (let i = 0; i < bathTreasureMeshes.length; i++) {
        const slot = bathTreasureMeshes[i];
        if (slot.foundGroup.visible) {
          slot.foundGroup.rotation.y = time * 0.9 + i;
        }
      }
    };

    return {
      id: GRAND_LODGE_BATHHOUSE_ID,
      group: roomGroup,
      colliders,
      animatedBubbles: [],
      goldenCarrotGroup: null,
      updateCustom,
    };
  };

  return {
    group: rootGroup,

    buildExtraRoom: (roomId, aniso, trackGeo, trackMat, trackTex) => {
      if (isTopRoomId(roomId)) {
        return topRooms.buildRoom(roomId, aniso, trackGeo, trackMat, trackTex);
      }
      return buildBubbleBathhouse(aniso, trackGeo, trackMat, trackTex);
    },

    createRoomPlaqueTexture: (roomId, aniso) => {
      if (isTopRoomId(roomId)) {
        return createTopRoomPlaqueTexture(roomId, aniso);
      }
      return makeDoorPlaqueTexture('BUBBLE BATHHOUSE', aniso, '#28666e');
    },

    getRoomFloorHeight: (roomId, lx, lz) => {
      if (roomId === GRAND_LODGE_BATHHOUSE_ID) {
        const d2 = (lx / 4.42) ** 2 + ((lz + 1.0) / 3.22) ** 2;
        if (d2 <= 1.0) return 0.48; // Waist-deep in y=1.06 warm bubbly bathwater!
        if (Math.abs(lx) <= 1.75 && lz >= 2.2 && lz <= 3.95) {
          const t = Math.max(0, Math.min(1, (3.95 - lz) / (3.95 - 2.32)));
          return t * 1.04; // Smooth walk-up cedar spa steps
        }
        if (d2 <= 1.24) return 1.04; // Porcelain tub rim
        return 0;
      }
      if (isTopRoomId(roomId)) {
        return topRooms.getFloorHeight(roomId, lx, lz);
      }
      return 0;
    },

    setActiveRoom: (roomId) => {
      if (activeRoomId !== roomId && duckChallengeActive) {
        resetDuckChallenge();
      }
      activeRoomId = roomId;
      hallOverlay.visible = roomId === GRAND_LODGE_HALL_ID;
      topRooms.setActiveRoom(roomId);
      if (openCardOrigin && openCardOrigin.roomId !== roomId) {
        openCardOrigin = null;
      }
    },

    syncFromSave: (lodgeState) => {
      refreshHallMapTexture(lodgeState);
      syncBathhouseShelf(lodgeState);
      topRooms.syncFromSave(lodgeState);
    },

    update: (time, dt, roomId, playerPos, _lodgeState, callbacks) => {
      if (openCardOrigin) {
        if (openCardOrigin.roomId !== roomId) {
          openCardOrigin = null;
        } else {
          const dist = Math.hypot(playerPos.x - openCardOrigin.x, playerPos.z - openCardOrigin.z);
          if (dist > 4.2) {
            openCardOrigin = null;
            callbacks.dismissToast();
          }
        }
      }

      if (isTopRoomId(roomId)) {
        topRooms.update(time, dt, roomId);
        return;
      }

      if (roomId !== GRAND_LODGE_BATHHOUSE_ID) return;

      // Silly Toy 1: Faucet Wheel spin + Bubble Geyser burst
      if (faucetSpinTimer > 0) {
        faucetSpinTimer = Math.max(0, faucetSpinTimer - dt);
        const prog = 1 - faucetSpinTimer / 2.4;
        if (faucetWheelPivot) {
          faucetWheelPivot.rotation.z += dt * 11 * (1 - prog * 0.7);
        }
        if (geyserBubblesInst) {
          for (let i = 0; i < 22; i++) {
            const ang = i * 1.45 + prog * 3.5;
            const spread = prog * (1.2 + (i % 4) * 0.48);
            const h = Math.sin(prog * Math.PI) * (3.2 + (i % 5) * 0.65);
            const sc = (0.18 + (i % 3) * 0.09) * Math.sin(prog * Math.PI);
            _v.set(Math.cos(ang) * spread, 1.35 + h, -3.15 + Math.sin(ang) * spread);
            _q.identity();
            _s.setScalar(Math.max(0.001, sc));
            _m4.compose(_v, _q, _s);
            geyserBubblesInst.setMatrixAt(i, _m4);
          }
          geyserBubblesInst.instanceMatrix.needsUpdate = true;
        }
      } else if (geyserBubblesInst) {
        // Ensure zero scale once finished
        if (faucetWheelPivot && Math.abs(faucetWheelPivot.rotation.z) > 0.001) {
          faucetWheelPivot.rotation.z = 0;
          for (let i = 0; i < 22; i++) {
            _m4.makeScale(0, 0, 0);
            geyserBubblesInst.setMatrixAt(i, _m4);
          }
          geyserBubblesInst.instanceMatrix.needsUpdate = true;
        }
      }

      // Silly Toy 2: Giant Squeaky Admiral Duck squish-bounce
      if (bigDuckBounceTimer > 0 && bigDuckPivot) {
        bigDuckBounceTimer = Math.max(0, bigDuckBounceTimer - dt);
        const p = 1 - bigDuckBounceTimer / 0.95;
        const bounce = Math.sin(p * Math.PI * 3) * (1 - p);
        bigDuckPivot.scale.set(1 + bounce * 0.24, 1 - bounce * 0.22, 1 + bounce * 0.24);
        bigDuckPivot.position.y = 0.22 + Math.max(0, Math.sin(p * Math.PI * 2)) * 0.45 * (1 - p);
      } else if (bigDuckPivot) {
        bigDuckPivot.scale.set(1, 1, 1);
        bigDuckPivot.position.y = 0.22 + Math.sin(time * 2.2) * 0.03;
      }

      // Silly Toy 3: Tipping Cedar Sauna Bucket + Steam Burst Cloud
      if (saunaBucketTipTimer > 0) {
        saunaBucketTipTimer = Math.max(0, saunaBucketTipTimer - dt);
        const p = 1 - saunaBucketTipTimer / 2.2;
        if (saunaBucketPivot) {
          saunaBucketPivot.rotation.z = -Math.sin(Math.min(1, p * 2.1) * Math.PI) * 1.45;
        }
        if (saunaBurstSteamInst) {
          for (let i = 0; i < 16; i++) {
            const a = i * 1.7;
            const spread = p * (0.9 + (i % 4) * 0.45);
            const sy = 1.05 + p * (2.6 + (i % 3) * 0.7);
            const sc = (0.42 + p * 0.78) * Math.sin(p * Math.PI);
            _v.set(-11.9 + Math.cos(a) * spread, sy, -1.75 + Math.sin(a) * spread);
            _q.identity();
            _s.set(sc, sc * 0.75, sc);
            _m4.compose(_v, _q, _s);
            saunaBurstSteamInst.setMatrixAt(i, _m4);
          }
          saunaBurstSteamInst.instanceMatrix.needsUpdate = true;
        }
      } else if (saunaBucketPivot && Math.abs(saunaBucketPivot.rotation.z) > 0.001) {
        saunaBucketPivot.rotation.z = 0;
        if (saunaBurstSteamInst) {
          for (let i = 0; i < 16; i++) {
            _m4.makeScale(0, 0, 0);
            saunaBurstSteamInst.setMatrixAt(i, _m4);
          }
          saunaBurstSteamInst.instanceMatrix.needsUpdate = true;
        }
      }

      // Animate hiding ducks peeking in the bubbles during the challenge
      if (duckChallengeActive) {
        for (let i = 0; i < hidingDuckRigs.length; i++) {
          const d = hidingDuckRigs[i];
          if (d.found || !d.group.visible) continue;
          d.group.position.y = d.baseY + Math.sin(time * 4.5 + i * 1.3) * 0.1;
          d.group.rotation.z = Math.sin(time * 3.8 + i) * 0.14;
        }
      }

      // Interactive Tub Wading & Splash Party droplets around the bunny!
      const bathCfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_BATHHOUSE_ID];
      const blx = playerPos.x - bathCfg.centerX;
      const blz = playerPos.z - bathCfg.centerZ;
      const inTubD2 = (blx / 4.42) ** 2 + ((blz + 1.0) / 3.22) ** 2;
      const isInTub = inTubD2 <= 0.98 && playerPos.y <= 1.25;
      const movedDist = Math.hypot(blx - prevBathX, blz - prevBathZ);
      prevBathX = blx;
      prevBathZ = blz;
      bathSplashCooldown = Math.max(0, bathSplashCooldown - dt);

      if (isInTub) {
        if (movedDist > 0.014) {
          wadeSplashIntensity = Math.min(1, wadeSplashIntensity + dt * 4.2);
          if (bathSplashCooldown <= 0) {
            audio.playWaterSplash(false);
            bathSplashCooldown = 0.42;
          }
        } else {
          wadeSplashIntensity = Math.max(0.28, wadeSplashIntensity - dt * 1.6);
        }
      } else {
        wadeSplashIntensity = Math.max(0, wadeSplashIntensity - dt * 2.5);
      }

      if (tubSplashBurstTimer > 0) {
        tubSplashBurstTimer = Math.max(0, tubSplashBurstTimer - dt);
      }

      if (tubSplashInst) {
        if (tubSplashBurstTimer > 0) {
          const prog = 1 - tubSplashBurstTimer / 1.45;
          for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * Math.PI * 2 + prog * 1.4;
            const ring = 0.35 + prog * (1.55 + (i % 4) * 0.42);
            const arc = Math.sin(prog * Math.PI) * (1.35 + (i % 5) * 0.28);
            const sc = (0.14 + (i % 3) * 0.065) * Math.sin(prog * Math.PI);
            _v.set(splashOriginX + Math.cos(ang) * ring, 1.08 + arc, splashOriginZ + Math.sin(ang) * ring);
            _q.identity();
            _s.setScalar(Math.max(0.001, sc));
            _m4.compose(_v, _q, _s);
            tubSplashInst.setMatrixAt(i, _m4);
          }
          tubSplashInst.instanceMatrix.needsUpdate = true;
        } else if (isInTub || wadeSplashIntensity > 0.02) {
          for (let i = 0; i < 24; i++) {
            const u = (time * (1.3 + (i % 3) * 0.35) + i * 0.19) % 1;
            const ang = (i / 24) * Math.PI * 2 + time * 1.4;
            const rad = 0.42 + u * (0.55 + wadeSplashIntensity * 0.65);
            const yOff = Math.sin(u * Math.PI) * (0.18 + wadeSplashIntensity * 0.42);
            const sc = (0.08 + (i % 3) * 0.038) * Math.sin(u * Math.PI) * (0.55 + wadeSplashIntensity * 0.65);
            _v.set(blx + Math.cos(ang) * rad, 1.06 + yOff, blz + Math.sin(ang) * rad);
            _q.identity();
            _s.setScalar(Math.max(0.001, sc));
            _m4.compose(_v, _q, _s);
            tubSplashInst.setMatrixAt(i, _m4);
          }
          tubSplashInst.instanceMatrix.needsUpdate = true;
        } else {
          for (let i = 0; i < 24; i++) {
            _m4.makeScale(0, 0, 0);
            tubSplashInst.setMatrixAt(i, _m4);
          }
          tubSplashInst.instanceMatrix.needsUpdate = true;
        }
      }
    },

    resolveInteraction: (roomId, playerPos, lodgeState, callbacks) => {
      // 1. Grand Hall Framed 10-Room Lodge Directory Map
      if (roomId === GRAND_LODGE_HALL_ID && playerPos.y <= 2.2) {
        const mx = GRAND_LODGE_HALL_CENTER.x + HALL_LODGE_MAP_LOCAL.x;
        const mz = GRAND_LODGE_HALL_CENTER.z + HALL_LODGE_MAP_LOCAL.z;
        if (Math.hypot(playerPos.x - mx, playerPos.z - mz) <= 2.75) {
          return {
            info: {
              id: 'hall_lodge_directory_map',
              kind: 'lodge_keepsake_shelf',
              label: 'Lodge 10-Room Map',
              actionShort: 'Read Map',
              description: 'See all 10 Grand Hare Lodge rooms and your treasure progress.',
              canAct: true,
            },
            execute: () => {
              const discovered = new Set(lodgeState.discoveredRooms ?? []);
              const parts = LODGE_DIRECTORY_ROOMS.map((rm) => {
                if (rm.isSecret && !discovered.has(rm.id)) return '??? (Hidden)';
                const found = lodgeState.roomTreasures?.[rm.id]?.length ?? 0;
                return `${rm.name} ${found}/${rm.totalTreasures}`;
              });
              callbacks.playInteract();
              openCardOrigin = { roomId: GRAND_LODGE_HALL_ID, x: playerPos.x, z: playerPos.z };
              callbacks.emitToast({
                kind: 'info',
                title: 'Grand Hare Lodge Map (10 Rooms)',
                subtitle: parts.join(' · '),
                persistUntilDismiss: true,
              });
            },
          };
        }
        return null;
      }

      if (isTopRoomId(roomId)) {
        return topRooms.resolveInteraction(
          roomId,
          playerPos,
          lodgeState,
          callbacks,
          (rid, x, z) => {
            openCardOrigin = { roomId: rid, x, z };
          },
        );
      }

      if (roomId !== GRAND_LODGE_BATHHOUSE_ID) return null;
      const cfg = LODGE_WING_ROOM_MAP[GRAND_LODGE_BATHHOUSE_ID];
      const lx = playerPos.x - cfg.centerX;
      const lz = playerPos.z - cfg.centerZ;

      // 2. Active "Find 5 Ducks in the Bubbles" hiding duckies (highest priority when active!)
      if (duckChallengeActive) {
        for (const d of hidingDuckRigs) {
          if (d.found || !d.group.visible) continue;
          if (Math.hypot(lx - d.x, lz - d.z) <= 2.75) {
            return {
              info: {
                id: `bath_hduck_${d.id}`,
                kind: 'lodge_search',
                label: `Scoop ${d.label}!`,
                actionShort: 'Scoop',
                description: `Ducks found: ${duckChallengeFound}/5`,
                canAct: true,
              },
              execute: () => {
                d.found = true;
                d.group.visible = false;
                duckChallengeFound += 1;
                audio.playDuckSqueak(false);
                callbacks.triggerBunnyAnim('wish');
                if (duckChallengeFound >= hidingDuckRigs.length) {
                  duckChallengeActive = false;
                  const firstWin = !(lodgeState.completedRoomChallenges ?? []).includes(GRAND_LODGE_BATHHOUSE_ID);
                  if (firstWin) {
                    lodgeState.completedRoomChallenges = [
                      ...(lodgeState.completedRoomChallenges ?? []),
                      GRAND_LODGE_BATHHOUSE_ID,
                    ];
                  }
                  callbacks.awardCarrots(firstWin ? 40 : 12);
                  callbacks.awardXpAndScore(firstWin ? 60 : 20, firstWin ? 240 : 80);
                  callbacks.playGoldenFanfare();
                  const granted = callbacks.grantDecorItem(
                    BATHHOUSE_REWARD_ITEMS.challengeWin,
                    'Bubble Bathhouse Duck Challenge',
                  );
                  if (!granted) {
                    callbacks.emitToast({
                      kind: 'discovery',
                      title: 'All 5 Bubble Ducks Found!',
                      subtitle: firstWin
                        ? '+40 Carrots · +60 XP · Squeaky Duck Bubble Fountain unlocked!'
                        : 'Quack-tastic! +12 Carrots · +20 XP (replay anytime!)',
                    });
                  }
                } else {
                  callbacks.emitToast({
                    kind: 'carrot',
                    title: `Found ${d.label}! (${duckChallengeFound}/5)`,
                    subtitle: `${5 - duckChallengeFound} more hiding around the Bathhouse!`,
                  });
                }
                callbacks.onStateMutated();
              },
            };
          }
        }
      }

      // 3. Bathhouse 6-Treasure Shelf
      if (Math.hypot(lx - BATH_SHELF_LOCAL.x, lz - (BATH_SHELF_LOCAL.z + 1.1)) <= 2.8) {
        const foundList = lodgeState.roomTreasures?.[GRAND_LODGE_BATHHOUSE_ID] ?? [];
        const foundSet = new Set(foundList);
        return {
          info: {
            id: 'bathhouse_treasure_shelf',
            kind: 'lodge_keepsake_shelf',
            label: `Bathhouse Shelf (${foundList.length}/6)`,
            actionShort: 'Inspect',
            description: 'Display of the 6 Bathhouse treasures. Search cupboards, drawers, barrels & trunks here!',
            canAct: true,
          },
          execute: () => {
            callbacks.playInteract();
            openCardOrigin = { roomId: GRAND_LODGE_BATHHOUSE_ID, x: playerPos.x, z: playerPos.z };
            const missing = BATHHOUSE_TREASURES.filter((t) => !foundSet.has(t.id)).map((t) => t.name);
            callbacks.emitToast({
              kind: 'info',
              title: `Bubble Bathhouse Treasures (${foundList.length}/6)`,
              subtitle:
                missing.length === 0
                  ? 'All 6 collected! Royal Bubble Clawfoot Tub unlocked for your mansion!'
                  : `Search the 4 sparkling spa spots to find: ${missing.join(', ')}`,
              persistUntilDismiss: true,
            });
          },
        };
      }

      // 4. Duck Lifeguard Chair — Start/Retry "Find 5 Ducks in the Bubbles"
      if (Math.hypot(lx - BATH_LIFEGUARD_LOCAL.x, lz - BATH_LIFEGUARD_LOCAL.z) <= 2.8) {
        return {
          info: {
            id: 'bathhouse_duck_lifeguard',
            kind: 'lodge_search',
            label: duckChallengeActive ? `Duck Hunt (${duckChallengeFound}/5)` : 'Find 5 Ducks in the Bubbles',
            actionShort: duckChallengeActive ? 'Restart' : 'Play',
            description: 'Optional Bathhouse mini-game: spot 5 hiding rubber ducks! Free to retry anytime.',
            canAct: true,
          },
          execute: () => startDuckChallenge(callbacks),
        };
      }

      // 5. Silly Toy 1: Giant Golden Faucet Wheel
      if (Math.hypot(lx - BATH_FAUCET_WHEEL_LOCAL.x, lz - BATH_FAUCET_WHEEL_LOCAL.z) <= 2.5) {
        return {
          info: {
            id: 'bath_silly_faucet_wheel',
            kind: 'lodge_search',
            label: 'Spin Golden Faucet Wheel',
            actionShort: 'Spin!',
            description: 'Unleash a giant sparkling soap-bubble geyser!',
            canAct: true,
          },
          execute: () => {
            faucetSpinTimer = 2.4;
            audio.playBubbleGeyser();
            callbacks.triggerBunnyAnim('ring');
            callbacks.emitToast({
              kind: 'info',
              title: 'WHOOSH! Bubble Geyser!',
              subtitle: 'Millions of lavender soap bubbles shoot toward the skylight!',
            });
          },
        };
      }

      // 6. Silly Toy 2: Giant Squeaky Admiral Duck
      if (Math.hypot(lx - BATH_BIG_DUCK_LOCAL.x, lz - BATH_BIG_DUCK_LOCAL.z) <= 2.7) {
        return {
          info: {
            id: 'bath_silly_big_duck',
            kind: 'lodge_search',
            label: 'Squeeze Admiral Duck',
            actionShort: 'Squeak!',
            description: 'Give the giant royal rubber duck a squishy boop!',
            canAct: true,
          },
          execute: () => {
            bigDuckBounceTimer = 0.95;
            audio.playDuckSqueak(true);
            callbacks.triggerBunnyAnim('wish');
            callbacks.emitToast({
              kind: 'info',
              title: 'SQUEEEAK-QUACK!!',
              subtitle: 'Admiral Duck salutes with a mighty rubbery wobble!',
            });
          },
        };
      }

      // 7. Silly Toy 3: Tipping Cedar Sauna Steam Bucket
      if (Math.hypot(lx - BATH_SAUNA_BUCKET_LOCAL.x, lz - BATH_SAUNA_BUCKET_LOCAL.z) <= 2.75) {
        return {
          info: {
            id: 'bath_silly_sauna_bucket',
            kind: 'lodge_search',
            label: 'Tip Sauna Steam Bucket',
            actionShort: 'Splash!',
            description: 'Pour cool mountain spring water on the hot cedar sauna stones!',
            canAct: true,
          },
          execute: () => {
            saunaBucketTipTimer = 2.2;
            audio.playSaunaSteam();
            callbacks.triggerBunnyAnim('restock');
            callbacks.emitToast({
              kind: 'info',
              title: 'PSSSSHHH! Cozy Pine Steam!',
              subtitle: 'A fluffy cloud of eucalyptus steam warms your bunny ears!',
            });
          },
        };
      }

      // 8. Cute Interactive Splash Around when wading INSIDE the Giant Bubble Tub!
      const inTubD2 = (lx / 4.42) ** 2 + ((lz + 1.0) / 3.22) ** 2;
      if (inTubD2 <= 0.96) {
        return {
          info: {
            id: 'bath_tub_splash',
            kind: 'lodge_search',
            label: 'Splash in the Bubble Bath!',
            actionShort: 'Splash!',
            description: 'Kick your bunny paws and send sparkling bubbles flying!',
            canAct: true,
          },
          execute: () => {
            tubSplashBurstTimer = 1.45;
            splashOriginX = lx;
            splashOriginZ = lz;
            audio.playWaterSplash(true);
            audio.playDuckSqueak(false);
            callbacks.triggerBunnyAnim('wish');
            callbacks.emitToast({
              kind: 'info',
              title: 'SPLISH-SPLASH!!',
              subtitle: 'Bubble party in the royal tub — your rubber duck fleet cheers!',
            });
          },
        };
      }

      return null;
    },

    onRoomSearchCompleted: (roomId, lodgeState, callbacks) => {
      if (isTopRoomId(roomId)) {
        const handled = topRooms.onRoomSearchCompleted(roomId, lodgeState, callbacks);
        if (handled) refreshHallMapTexture(lodgeState);
        return handled;
      }
      if (roomId !== GRAND_LODGE_BATHHOUSE_ID) return false;
      const current = lodgeState.roomTreasures?.[GRAND_LODGE_BATHHOUSE_ID] ?? [];
      const missing = BATHHOUSE_TREASURES.filter((t) => !current.includes(t.id));
      if (missing.length === 0) return false;

      const picked = missing[0];
      const next = [...current, picked.id];
      lodgeState.roomTreasures = {
        ...(lodgeState.roomTreasures ?? {}),
        [GRAND_LODGE_BATHHOUSE_ID]: next,
      };
      if (!(lodgeState.discoveredRooms ?? []).includes(GRAND_LODGE_BATHHOUSE_ID)) {
        lodgeState.discoveredRooms = [...(lodgeState.discoveredRooms ?? []), GRAND_LODGE_BATHHOUSE_ID];
      }
      syncBathhouseShelf(lodgeState);
      refreshHallMapTexture(lodgeState);
      callbacks.awardXpAndScore(35, 140);
      callbacks.playQuestChime();
      callbacks.emitToast({
        kind: 'discovery',
        title: `Bathhouse Treasure: ${picked.name}!`,
        subtitle: `${next.length}/${BATHHOUSE_TREASURES.length} on the Bathhouse Shelf · +35 XP`,
      });
      checkBathhouseMilestoneRewards(lodgeState, callbacks);
      return true;
    },

    getHudState: (roomId) => {
      if (roomId === GRAND_LODGE_BATHHOUSE_ID && duckChallengeActive) {
        return {
          mode: 'room_challenge',
          title: 'Bubble Ducks',
          progressText: `${duckChallengeFound}/5`,
          detail: 'Tap 5 hiding ducks around the Bathhouse',
        };
      }
      if (isTopRoomId(roomId)) {
        return topRooms.getHudState(roomId);
      }
      return null;
    },

    setAudioConfig: (enabled, volume) => {
      audio.enabled = enabled;
      audio.volume = volume;
      topRooms.setAudioConfig(enabled, volume);
    },

    dispose: () => {
      for (const g of ownedGeos) g.dispose();
      for (const m of ownedMats) m.dispose();
      for (const t of ownedTexs) t.dispose();
      ownedGeos.length = 0;
      ownedMats.length = 0;
      ownedTexs.length = 0;
    },
  };
}
