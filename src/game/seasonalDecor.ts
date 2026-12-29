import * as THREE from 'three';
import { PINECREST_TOWN_POS, RIVER_BRIDGES, RIVER_WATER_Y, TOAD_TACKLE_POS, TOAD_TACKLE_ROT } from './riverData';
import {
  BUILDINGS,
  MEADOW_BARN_POS,
  MEADOW_BARN_ROT,
  WORLD_LAYOUT,
  getTerrainHeight,
} from './worldData';
import { createNewYearsDecorSystem, type NewYearsDecorSystem } from './newYearsDecor';

/**
 * Modular, Recurring Seasonal & Holiday World Decoration System.
 *
 * To add future recurring holidays/seasons (e.g. 'spring', 'halloween', 'autumn'):
 * 1. Add the theme id to `SeasonalThemeId`
 * 2. Add its active date window to `getScheduledSeasonTheme()`
 * 3. Add a builder in `createSeasonalDecorSystem()`
 *
 * To remove/take down decorations immediately at any time:
 * - Set `FORCE_SEASON_OVERRIDE = 'none'`, OR
 * - Toggle "Holiday Decorations" Off in the in-game Menu (PauseModal).
 */
export type SeasonalThemeId = 'none' | 'christmas' | 'new_years';
export type SeasonalDecorPreference = 'auto' | SeasonalThemeId;

/** Set to `'none'` to force-remove all holiday decor globally, or `'christmas'` / `'new_years'` to force-enable year-round. */
export const FORCE_SEASON_OVERRIDE: SeasonalThemeId | null = null;

const PREF_STORAGE_KEY = 'bunnyburrow_seasonal_decor';

export function getScheduledSeasonTheme(now = new Date()): SeasonalThemeId {
  if (FORCE_SEASON_OVERRIDE !== null) return FORCE_SEASON_OVERRIDE;
  const month = now.getMonth() + 1; // 1-12
  const day = now.getDate(); // 1-31
  // Christmas season: Dec 1 through Dec 26
  if (month === 12 && day >= 1 && day <= 26) {
    return 'christmas';
  }
  // Festive + New Year's Eve celebration: Dec 27 through Jan 6
  if ((month === 12 && day >= 27) || (month === 1 && day <= 6)) {
    return 'new_years';
  }
  return 'none';
}

export function loadSeasonalDecorPreference(): SeasonalDecorPreference {
  try {
    const raw = window.localStorage.getItem(PREF_STORAGE_KEY);
    if (raw === 'auto' || raw === 'christmas' || raw === 'new_years' || raw === 'none') {
      return raw;
    }
  } catch {
    // Ignore storage errors
  }
  return 'auto';
}

export function saveSeasonalDecorPreference(pref: SeasonalDecorPreference): void {
  try {
    window.localStorage.setItem(PREF_STORAGE_KEY, pref);
  } catch {
    // Ignore storage errors
  }
}

export function resolveEffectiveSeasonTheme(
  pref: SeasonalDecorPreference = loadSeasonalDecorPreference(),
): SeasonalThemeId {
  if (pref === 'none') return 'none';
  if (pref === 'christmas') return 'christmas';
  if (pref === 'new_years') return 'new_years';
  return getScheduledSeasonTheme();
}

export function getSeasonThemeLabel(theme: SeasonalThemeId): string {
  if (theme === 'new_years') return "Festive & New Year's Eve";
  if (theme === 'christmas') return 'Christmas Lights & Trees';
  return 'Standard Countryside';
}

export interface SeasonalDecorSystem {
  group: THREE.Group;
  getPreference: () => SeasonalDecorPreference;
  getActiveTheme: () => SeasonalThemeId;
  setPreference: (pref: SeasonalDecorPreference) => SeasonalThemeId;
  update: (time: number) => void;
  dispose: () => void;
}

interface BulbInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  colorIdx: number; // 0..4 festive color index
  channel: 0 | 1; // Alternating twinkle channels
}

interface OrnamentInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  colorHex: number;
}

const FESTIVE_BULB_PALETTE: Array<{
  color: number;
  emissive: number;
  halo: string;
}> = [
  { color: 0xff2b3e, emissive: 0xff1a2e, halo: 'rgba(255, 52, 74, 0.88)' }, // Ruby Red
  { color: 0xffc41f, emissive: 0xff9f0a, halo: 'rgba(255, 206, 56, 0.88)' }, // Warm Gold
  { color: 0x22e064, emissive: 0x10b84a, halo: 'rgba(46, 224, 108, 0.85)' }, // Festive Emerald
  { color: 0x33b5ff, emissive: 0x1284ff, halo: 'rgba(62, 182, 255, 0.85)' }, // Frosty Ice Blue
  { color: 0xfff0b8, emissive: 0xffcc55, halo: 'rgba(255, 238, 178, 0.88)' }, // Warm Candlelight
];

const ORNAMENT_COLORS = [0xd92638, 0xf5c542, 0x2563eb, 0xe2e8f0, 0x16a34a];

/** Verified clear plaza & landmark coordinates for featured Holiday Trees */
export const HOLIDAY_TREE_SPOTS: Array<{ x: number; z: number; scale: number; label: string }> = [
  { x: -13.5, z: -13.5, scale: 1.25, label: 'Cloverfield Square Grand Tree' },
  { x: 75.5, z: 24.0, scale: 0.96, label: 'Buttercup Meadow Barn Tree' },
  { x: -136.0, z: -116.0, scale: 1.0, label: 'Pinecrest Alpine Tree' },
];

function createCandyCaneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fffdf8';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#d42235';
  for (let i = -64; i < 128; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 12, 0);
    ctx.lineTo(i + 76, 64);
    ctx.lineTo(i + 64, 64);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tex;
}

function createLightHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.28, 'rgba(255,255,255,0.58)');
  grad.addColorStop(0.65, 'rgba(255,255,255,0.16)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sculpted C9 vintage Christmas light bulb geometry (pointing slightly downward from socket!) */
function createC9BulbGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -1.55), // Glass tip pointing down
    new THREE.Vector2(0.42, -1.12),
    new THREE.Vector2(0.76, -0.42),
    new THREE.Vector2(0.84, 0.16),
    new THREE.Vector2(0.66, 0.66),
    new THREE.Vector2(0.46, 0.92),
    new THREE.Vector2(0.0, 0.96),
  ];
  return new THREE.LatheGeometry(pts, 10);
}

export function createSeasonalDecorSystem(): SeasonalDecorSystem {
  const root = new THREE.Group();
  root.name = 'SeasonalDecorRoot';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  let preference: SeasonalDecorPreference = loadSeasonalDecorPreference();
  let activeTheme: SeasonalThemeId = resolveEffectiveSeasonTheme(preference);

  let christmasGroup: THREE.Group | null = null;
  let newYearsSystem: NewYearsDecorSystem | null = null;
  const bulbMatsChannelA: THREE.MeshLambertMaterial[] = [];
  const bulbMatsChannelB: THREE.MeshLambertMaterial[] = [];
  let haloMatA: THREE.PointsMaterial | null = null;
  let haloMatB: THREE.PointsMaterial | null = null;
  const starToppers: THREE.Object3D[] = [];

  const buildChristmasDecor = (): THREE.Group => {
    const group = new THREE.Group();
    group.name = 'ChristmasDecorGroup';

    bulbMatsChannelA.length = 0;
    bulbMatsChannelB.length = 0;
    const bulbs: BulbInstance[] = [];
    const ornaments: OrnamentInstance[] = [];
    const wireSegments: number[] = [];

    const pushBulb = (x: number, y: number, z: number, idx: number, scale = 0.125) => {
      bulbs.push({
        x,
        y,
        z,
        scale,
        colorIdx: Math.abs(idx) % FESTIVE_BULB_PALETTE.length,
        channel: (Math.abs(idx) % 2) as 0 | 1,
      });
    };

    const addLightStrand = (
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      count: number,
      sag = 0.18,
      offsetIdx = 0,
      scale = 0.125,
    ) => {
      let prevX = x1;
      let prevY = y1;
      let prevZ = z1;
      for (let i = 0; i <= count; i++) {
        const t = count > 0 ? i / count : 0.5;
        const x = x1 + (x2 - x1) * t;
        const z = z1 + (z2 - z1) * t;
        const sagY = Math.sin(t * Math.PI) * sag;
        const y = y1 + (y2 - y1) * t - sagY;
        if (i > 0) {
          wireSegments.push(prevX, prevY + scale * 1.05, prevZ, x, y + scale * 1.05, z);
        }
        prevX = x;
        prevY = y;
        prevZ = z;
        pushBulb(x, y, z, i + offsetIdx, scale);
      }
    };

    // Shared holiday materials
    const pineMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x165e32, roughness: 0.78 }),
    );
    const pineLightMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1f7a41, roughness: 0.75 }),
    );
    const snowMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.88 }),
    );
    const trunkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.9 }),
    );
    const redVelvetMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xd42235, roughness: 0.45 }),
    );
    const goldMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0xd98a0b,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.72,
      }),
    );
    const giftBlueMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.48 }),
    );
    const giftGreenMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.48 }),
    );
    const giftPurpleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.48 }),
    );
    const socketMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x11361f, roughness: 0.72, metalness: 0.15 }),
    );
    const wireMat = trackMat(
      new THREE.LineBasicMaterial({ color: 0x153d22, transparent: true, opacity: 0.9 }),
    );
    const candyTex = createCandyCaneTexture();
    textures.push(candyTex);
    const candyMat = trackMat(
      new THREE.MeshStandardMaterial({ map: candyTex, roughness: 0.35 }),
    );

    // Reusable wreath geometries
    const wreathRingGeo = trackGeo(new THREE.TorusGeometry(0.42, 0.11, 8, 18));
    const wreathBowGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 8));
    const wreathRibbonGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.28, 0.04));

    const addWreath = (
      x: number,
      y: number,
      z: number,
      rotY: number,
      scale = 1.0,
    ) => {
      const wg = new THREE.Group();
      const ring = new THREE.Mesh(wreathRingGeo, pineLightMat);
      const bowL = new THREE.Mesh(wreathBowGeo, redVelvetMat);
      bowL.scale.set(1.25, 0.85, 0.6);
      bowL.position.set(-0.11, 0.36, 0.08);
      const bowR = new THREE.Mesh(wreathBowGeo, redVelvetMat);
      bowR.scale.set(1.25, 0.85, 0.6);
      bowR.position.set(0.11, 0.36, 0.08);
      const bowCenter = new THREE.Mesh(wreathBowGeo, goldMat);
      bowCenter.scale.set(0.75, 0.75, 0.75);
      bowCenter.position.set(0, 0.36, 0.1);
      const tailL = new THREE.Mesh(wreathRibbonGeo, redVelvetMat);
      tailL.position.set(-0.08, 0.18, 0.08);
      tailL.rotation.z = 0.25;
      const tailR = new THREE.Mesh(wreathRibbonGeo, redVelvetMat);
      tailR.position.set(0.08, 0.18, 0.08);
      tailR.rotation.z = -0.25;
      wg.add(ring, bowL, bowR, bowCenter, tailL, tailR);
      wg.position.set(x, y, z);
      wg.rotation.y = rotY;
      wg.scale.setScalar(scale);
      group.add(wg);
    };

    const localToWorld = (
      bx: number,
      by: number,
      bz: number,
      rotY: number,
      scale: number,
      lx: number,
      ly: number,
      lz: number,
    ): [number, number, number] => {
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);
      return [
        bx + (lx * cosR + lz * sinR) * scale,
        by + ly * scale,
        bz + (-lx * sinR + lz * cosR) * scale,
      ];
    };

    // -------------------------------------------------------------------------
    // 1. Decorate EVERY Building in BUILDINGS (Cottages, Burrow, Well, Stalls, Windmill)
    // -------------------------------------------------------------------------
    let strandSeed = 0;
    for (const b of BUILDINGS) {
      const s = b.scale ?? 1;
      const baseY = getTerrainHeight(b.x, b.z);
      const pt = (lx: number, ly: number, lz: number) =>
        localToWorld(b.x, baseY, b.z, b.rotation, s, lx, ly, lz);

      if (b.kind === 'cottage') {
        const eaveY = 3.12;
        const hw = 2.66;
        const hd = 2.22;
        const cFL = pt(-hw, eaveY, hd);
        const cFR = pt(hw, eaveY, hd);
        const cBR = pt(hw, eaveY, -hd);
        const cBL = pt(-hw, eaveY, -hd);
        addLightStrand(cFL[0], cFL[1], cFL[2], cFR[0], cFR[1], cFR[2], 10, 0.18, strandSeed++, 0.125);
        addLightStrand(cFR[0], cFR[1], cFR[2], cBR[0], cBR[1], cBR[2], 8, 0.18, strandSeed++, 0.125);
        addLightStrand(cBR[0], cBR[1], cBR[2], cBL[0], cBL[1], cBL[2], 10, 0.18, strandSeed++, 0.125);
        addLightStrand(cBL[0], cBL[1], cBL[2], cFL[0], cFL[1], cFL[2], 8, 0.18, strandSeed++, 0.125);

        const peakF = pt(0, 5.15, hd + 0.12);
        addLightStrand(cFL[0], cFL[1], cFL[2], peakF[0], peakF[1], peakF[2], 6, 0.06, strandSeed++, 0.12);
        addLightStrand(peakF[0], peakF[1], peakF[2], cFR[0], cFR[1], cFR[2], 6, 0.06, strandSeed++, 0.12);

        const wPos = pt(0, 2.65, hd - 0.16);
        addWreath(wPos[0], wPos[1], wPos[2], b.rotation, 1.05 * s);
      } else if (b.kind === 'burrow') {
        let prevArch: [number, number, number] | null = null;
        for (let i = 0; i <= 12; i++) {
          const a = (i / 12) * Math.PI;
          const lx = Math.cos(a) * 1.68;
          const ly = 0.85 + Math.sin(a) * 1.78;
          const cur = pt(lx, ly, 3.08);
          if (prevArch) wireSegments.push(prevArch[0], prevArch[1] + 0.12, prevArch[2], cur[0], cur[1] + 0.12, cur[2]);
          prevArch = cur;
          pushBulb(cur[0], cur[1], cur[2], i + strandSeed, 0.13);
        }
        let prevHalo: [number, number, number] | null = null;
        let firstHalo: [number, number, number] | null = null;
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const cur = pt(Math.cos(a) * 3.85, 2.38 + Math.sin(a * 2) * 0.22, Math.sin(a) * 3.15);
          if (prevHalo) wireSegments.push(prevHalo[0], prevHalo[1] + 0.12, prevHalo[2], cur[0], cur[1] + 0.12, cur[2]);
          else firstHalo = cur;
          prevHalo = cur;
          pushBulb(cur[0], cur[1], cur[2], i + 3, 0.125);
        }
        if (prevHalo && firstHalo) {
          wireSegments.push(prevHalo[0], prevHalo[1] + 0.12, prevHalo[2], firstHalo[0], firstHalo[1] + 0.12, firstHalo[2]);
        }
        const [rx, ry, rz] = pt(0, 2.62, 3.15);
        addWreath(rx, ry, rz, b.rotation, 1.15 * s);
      } else if (b.kind === 'well') {
        const eY = 2.85;
        const c1 = pt(-1.25, eY, 1.25);
        const c2 = pt(1.25, eY, 1.25);
        const c3 = pt(1.25, eY, -1.25);
        const c4 = pt(-1.25, eY, -1.25);
        addLightStrand(c1[0], c1[1], c1[2], c2[0], c2[1], c2[2], 5, 0.12, strandSeed++, 0.115);
        addLightStrand(c2[0], c2[1], c2[2], c3[0], c3[1], c3[2], 5, 0.12, strandSeed++, 0.115);
        addLightStrand(c3[0], c3[1], c3[2], c4[0], c4[1], c4[2], 5, 0.12, strandSeed++, 0.115);
        addLightStrand(c4[0], c4[1], c4[2], c1[0], c1[1], c1[2], 5, 0.12, strandSeed++, 0.115);
      } else if (b.kind === 'brigade_post') {
        // Place festive lights along the top beam above the checkered trim and small flanking wreaths
        // so the "BUNNY BRIGADE" sign stays completely unobstructed!
        const topY = 3.98;
        const hw = 1.92;
        const fL = pt(-hw, topY, 0.55);
        const fR = pt(hw, topY, 0.55);
        addLightStrand(fL[0], fL[1], fL[2], fR[0], fR[1], fR[2], 9, 0.08, strandSeed++, 0.115);
        const wL = pt(-1.82, 3.62, 0.78);
        const wR = pt(1.82, 3.62, 0.78);
        addWreath(wL[0], wL[1], wL[2], b.rotation, 0.48);
        addWreath(wR[0], wR[1], wR[2], b.rotation, 0.48);
      } else if (b.kind === 'stall' || b.kind === 'order_board') {
        const eY = 2.95;
        const hw = 2.18;
        const hd = 1.38;
        const fL = pt(-hw, eY, hd);
        const fR = pt(hw, eY, hd);
        const bR = pt(hw, eY, -hd);
        const bL = pt(-hw, eY, -hd);
        addLightStrand(fL[0], fL[1], fL[2], fR[0], fR[1], fR[2], 8, 0.14, strandSeed++, 0.12);
        addLightStrand(bL[0], bL[1], bL[2], bR[0], bR[1], bR[2], 8, 0.14, strandSeed++, 0.12);
        const wPos = pt(0, eY - 0.1, hd + 0.08);
        addWreath(wPos[0], wPos[1], wPos[2], b.rotation, 0.85);
      } else if (b.kind === 'windmill') {
        let prevW: [number, number, number] | null = null;
        for (let i = 0; i < 28; i++) {
          const t = i / 27;
          const a = t * Math.PI * 4.5;
          const r = (2.38 - t * 0.72) * s;
          const wx = b.x + Math.cos(a) * r;
          const wy = baseY + (1.2 + t * 5.6) * s;
          const wz = b.z + Math.sin(a) * r;
          if (prevW) wireSegments.push(prevW[0], prevW[1] + 0.12, prevW[2], wx, wy + 0.12, wz);
          prevW = [wx, wy, wz];
          pushBulb(wx, wy, wz, i, 0.135);
        }
      }
    }

    // -------------------------------------------------------------------------
    // 2. Buttercup Red Barn & Silo + Toad's Tackle Shop + Pinecrest Cabins
    // -------------------------------------------------------------------------
    {
      const bx = MEADOW_BARN_POS.x;
      const bz = MEADOW_BARN_POS.z;
      const by = getTerrainHeight(bx, bz);
      // The barn is turned, so place its lights in its own space, below the sign
      const cos = Math.cos(MEADOW_BARN_ROT);
      const sin = Math.sin(MEADOW_BARN_ROT);
      const barnPoint = (lx: number, lz: number): [number, number] => [
        bx + lx * cos + lz * sin,
        bz - lx * sin + lz * cos,
      ];
      const strand = (
        lx1: number, y1: number, lz1: number,
        lx2: number, y2: number, lz2: number,
        count: number, sag: number, offsetIdx: number,
      ) => {
        const [x1, z1] = barnPoint(lx1, lz1);
        const [x2, z2] = barnPoint(lx2, lz2);
        addLightStrand(x1, by + y1, z1, x2, by + y2, z2, count, sag, offsetIdx, 0.145);
      };
      strand(-3.9, 3.7, 3.95, 3.9, 3.7, 3.95, 15, 0.2, 1);
      strand(-3.9, 3.7, -3.95, 3.9, 3.7, -3.95, 15, 0.2, 2);
      strand(-3.95, 3.7, -3.9, -3.95, 3.7, 3.9, 13, 0.2, 3);
      strand(3.95, 3.7, -3.9, 3.95, 3.7, 3.9, 13, 0.2, 4);
      // Up the two front edges of the roof
      strand(-3.95, 4.3, 3.95, 0, 7.05, 0, 8, 0, 5);
      strand(0, 7.05, 0, 3.95, 4.3, 3.95, 8, 0, 6);
      const [wreathX, wreathZ] = barnPoint(0, 3.2);
      addWreath(wreathX, by + 5.6, wreathZ, MEADOW_BARN_ROT, 1.65);

      const [sx, sz] = barnPoint(5.1, -1.6);
      const sy = getTerrainHeight(sx, sz);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        pushBulb(sx + Math.cos(a) * 2.08, sy + 6.8, sz + Math.sin(a) * 2.08, i, 0.135);
      }
    }

    // Toad's Tackle & Boat Shop festive lights
    {
      const tx = TOAD_TACKLE_POS.x;
      const tz = TOAD_TACKLE_POS.z;
      const ty = getTerrainHeight(tx, tz);
      // The shop is turned, so place the strands in its own space. The front ones hang below the sign.
      const cos = Math.cos(TOAD_TACKLE_ROT);
      const sin = Math.sin(TOAD_TACKLE_ROT);
      const strand = (lx1: number, lz1: number, lx2: number, lz2: number, count: number, offsetIdx: number, y: number) =>
        addLightStrand(
          tx + lx1 * cos + lz1 * sin, ty + y, tz - lx1 * sin + lz1 * cos,
          tx + lx2 * cos + lz2 * sin, ty + y, tz - lx2 * sin + lz2 * cos,
          count, 0.14, offsetIdx, 0.125,
        );
      strand(-2.6, 2.42, 2.6, 2.42, 9, 2, 2.66);
      strand(-2.6, -2.2, 2.6, -2.2, 9, 4, 3.1);
      strand(-2.6, -2.2, -2.6, 2.42, 7, 1, 2.66);
      strand(2.6, -2.2, 2.6, 2.42, 7, 3, 2.66);
      addWreath(tx, ty + 2.75, tz + 2.25, 0, 1.0);
    }

    // Pinecrest Mountain Town alpine cabins
    const pinecrestCabins: Array<[number, number]> = [
      [PINECREST_TOWN_POS.x - 4, PINECREST_TOWN_POS.z - 6],
      [PINECREST_TOWN_POS.x + 2, PINECREST_TOWN_POS.z + 9],
      [PINECREST_TOWN_POS.x - 10, PINECREST_TOWN_POS.z + 6],
    ];
    pinecrestCabins.forEach(([cx, cz], ci) => {
      const cy = getTerrainHeight(cx, cz);
      const r = 2.65;
      addLightStrand(cx - r, cy + 3.0, cz + r, cx + r, cy + 3.0, cz + r, 8, 0.14, ci, 0.125);
      addLightStrand(cx - r, cy + 3.0, cz - r, cx + r, cy + 3.0, cz - r, 8, 0.14, ci + 2, 0.125);
      addLightStrand(cx - r, cy + 3.0, cz - r, cx - r, cy + 3.0, cz + r, 8, 0.14, ci + 1, 0.125);
      addLightStrand(cx + r, cy + 3.0, cz - r, cx + r, cy + 3.0, cz + r, 8, 0.14, ci + 3, 0.125);
      addWreath(cx, cy + 2.5, cz + r + 0.05, 0, 1.05);
    });

    // -------------------------------------------------------------------------
    // 3. Festive Lights Following Exact Arched Handrails of All 6 River Bridges
    // -------------------------------------------------------------------------
    RIVER_BRIDGES.forEach((br, bi) => {
      const cosY = Math.cos(br.yaw);
      const sinY = Math.sin(br.yaw);
      const endSpan = br.span + 2.6;
      const endNegX = br.x - cosY * endSpan;
      const endNegZ = br.z + sinY * endSpan;
      const endPosX = br.x + cosY * endSpan;
      const endPosZ = br.z - sinY * endSpan;
      const bankYNeg = Math.min(RIVER_WATER_Y + 0.65, getTerrainHeight(endNegX, endNegZ) - 0.1);
      const bankYPos = Math.min(RIVER_WATER_Y + 0.65, getTerrainHeight(endPosX, endPosZ) - 0.1);
      const centerY = RIVER_WATER_Y + br.deckHeightAboveWater;

      const bridgeArchY = (lx: number) => {
        const f = Math.max(0, Math.min(1, (lx + endSpan) / (endSpan * 2)));
        const baseEndY = bankYNeg + (bankYPos - bankYNeg) * f;
        const normX = Math.min(1, Math.abs(lx) / endSpan);
        const arch = Math.cos(normX * Math.PI * 0.5);
        return baseEndY + (centerY - baseEndY) * Math.pow(arch, 0.72);
      };

      // Exact post-to-post handrail span matching riverWorld.ts (±(br.span + 1.2) / 4.2 * 4)
      const postSpanX = (4 / 4.2) * (br.span + 1.2);
      const samples = 14;
      const sideOffset = br.halfWidth - 0.18;

      // Exact Three.js Y-rotation local->world transform: (lx*cos + lz*sin, y, -lx*sin + lz*cos)
      for (const lz of [-sideOffset, sideOffset]) {
        let prevX = 0;
        let prevY = 0;
        let prevZ = 0;
        for (let i = 0; i <= samples; i++) {
          const t = i / samples;
          const lx = -postSpanX + t * postSpanX * 2;
          // Follow top handrail (y + 0.94) closely with tiny cozy drape between posts
          const drape = Math.abs(Math.sin(t * 8 * Math.PI)) * 0.04;
          const ly = bridgeArchY(lx) + 0.94 - drape;
          const wx = br.x + lx * cosY + lz * sinY;
          const wz = br.z - lx * sinY + lz * cosY;
          const bulbScale = 0.11;
          if (i > 0) {
            wireSegments.push(
              prevX,
              prevY + bulbScale * 0.65,
              prevZ,
              wx,
              ly + bulbScale * 0.65,
              wz,
            );
          }
          prevX = wx;
          prevY = ly;
          prevZ = wz;
          pushBulb(wx, ly - bulbScale * 0.45, wz, bi * 3 + i + (lz > 0 ? 1 : 0), bulbScale);
        }
      }
    });

    // -------------------------------------------------------------------------
    // 4. Grand Decorated Christmas Trees with Star Toppers & Wrapped Presents
    // -------------------------------------------------------------------------
    const giftMats = [redVelvetMat, giftBlueMat, giftGreenMat, giftPurpleMat];
    const giftBoxGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.62, 0.75));
    const giftRibGeo1 = trackGeo(new THREE.BoxGeometry(0.78, 0.65, 0.14));
    const giftRibGeo2 = trackGeo(new THREE.BoxGeometry(0.14, 0.65, 0.78));
    const starGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));

    HOLIDAY_TREE_SPOTS.forEach((spot, tIdx) => {
      const tg = new THREE.Group();
      const baseY = getTerrainHeight(spot.x, spot.z);
      const s = spot.scale;

      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.44, 1.35, 10)), trunkMat);
      trunk.position.y = 0.68;
      trunk.castShadow = true;
      const skirt = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.75, 1.95, 0.12, 18)), redVelvetMat);
      skirt.position.y = 0.06;
      const skirtTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.86, 0.09, 8, 22)), snowMat);
      skirtTrim.rotation.x = Math.PI / 2;
      skirtTrim.position.y = 0.1;
      tg.add(trunk, skirt, skirtTrim);

      const tiers: Array<[number, number, number]> = [
        [2.35, 1.95, 1.9],
        [1.92, 1.75, 3.05],
        [1.48, 1.55, 4.15],
        [1.04, 1.32, 5.1],
        [0.62, 1.05, 5.95],
      ];
      tiers.forEach(([r, h, y], idx) => {
        const cone = new THREE.Mesh(
          trackGeo(new THREE.ConeGeometry(r, h, 14)),
          idx % 2 === 0 ? pineMat : pineLightMat,
        );
        cone.position.y = y;
        cone.castShadow = true;
        cone.receiveShadow = true;
        tg.add(cone);

        const snowCap = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(r * 0.88, 0.08, 6, 16)),
          snowMat,
        );
        snowCap.rotation.x = Math.PI / 2;
        snowCap.position.y = y - h * 0.43;
        tg.add(snowCap);
      });

      const star = new THREE.Mesh(starGeo, goldMat);
      star.scale.set(1.0, 1.25, 0.45);
      star.position.y = 6.72;
      tg.add(star);
      starToppers.push(star);

      for (let g = 0; g < 6; g++) {
        const a = (g / 6) * Math.PI * 2 + tIdx * 0.6;
        const dist = 1.25 + (g % 2) * 0.42;
        const giftG = new THREE.Group();
        const box = new THREE.Mesh(giftBoxGeo, giftMats[g % giftMats.length]);
        box.castShadow = true;
        const rib1 = new THREE.Mesh(giftRibGeo1, goldMat);
        const rib2 = new THREE.Mesh(giftRibGeo2, goldMat);
        giftG.add(box, rib1, rib2);
        const gs = 0.72 + (g % 3) * 0.22;
        giftG.scale.setScalar(gs);
        giftG.position.set(Math.cos(a) * dist, 0.31 * gs + 0.06, Math.sin(a) * dist);
        giftG.rotation.y = a + 0.4;
        tg.add(giftG);
      }

      tg.position.set(spot.x, baseY, spot.z);
      tg.scale.setScalar(s);
      group.add(tg);

      // Spiraled festive C9 garland lights with wire & shiny ornaments on this holiday tree
      let prevTreePt: [number, number, number] | null = null;
      for (let i = 0; i < 52; i++) {
        const t = i / 51;
        const angle = t * Math.PI * 10.0 + tIdx;
        const r = (2.18 * (1 - t * 0.8) + 0.16) * s;
        const bx = spot.x + Math.cos(angle) * r;
        const by = baseY + (1.2 + t * 5.08) * s;
        const bz = spot.z + Math.sin(angle) * r;
        if (prevTreePt) {
          wireSegments.push(prevTreePt[0], prevTreePt[1] + 0.11 * s, prevTreePt[2], bx, by + 0.11 * s, bz);
        }
        prevTreePt = [bx, by, bz];
        pushBulb(bx, by, bz, i, 0.135 * s);
      }
      for (let o = 0; o < 26; o++) {
        const t = (o + 0.5) / 26;
        const angle = o * 2.39996 + tIdx;
        const r = (2.12 * (1 - t * 0.78) + 0.1) * s;
        const y = baseY + (1.35 + t * 4.75) * s;
        ornaments.push({
          x: spot.x + Math.cos(angle) * r,
          y,
          z: spot.z + Math.sin(angle) * r,
          scale: 0.165 * s,
          colorHex: ORNAMENT_COLORS[o % ORNAMENT_COLORS.length],
        });
      }
    });

    // -------------------------------------------------------------------------
    // 5. Candy-Cane Festive Lamp Posts Framing Cloverfield Square
    // -------------------------------------------------------------------------
    const caneStemGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 2.8, 12));
    const caneHookGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.11, 10, 16, Math.PI));
    const caneSpots: Array<[number, number, number]> = [
      [-6.5, 2.5, 0.4],
      [6.5, 2.5, -0.4],
      [-6.5, -16.5, 0.6],
      [6.5, -16.5, -0.6],
      [-14.5, -5.0, Math.PI * 0.5],
      [11.0, -14.0, -Math.PI * 0.45],
    ];
    caneSpots.forEach(([cx, cz, rotY], ci) => {
      const cy = getTerrainHeight(cx, cz);
      const cg = new THREE.Group();
      const stem = new THREE.Mesh(caneStemGeo, candyMat);
      stem.position.y = 1.4;
      stem.castShadow = true;
      const hook = new THREE.Mesh(caneHookGeo, candyMat);
      hook.position.set(0.32, 2.8, 0);
      const bow = new THREE.Mesh(wreathBowGeo, redVelvetMat);
      bow.scale.set(1.5, 1.1, 0.8);
      bow.position.set(0, 2.25, 0.13);
      cg.add(stem, hook, bow);
      cg.position.set(cx, cy, cz);
      cg.rotation.y = rotY;
      group.add(cg);

      const tipX = cx + Math.cos(rotY) * 0.64;
      const tipZ = cz - Math.sin(rotY) * 0.64;
      pushBulb(tipX, cy + 2.66, tipZ, ci, 0.19);
    });

    // -------------------------------------------------------------------------
    // 6. Twinkling Christmas Lights & Ornaments on Valley Trees
    // -------------------------------------------------------------------------
    const sortedTrees = [...WORLD_LAYOUT.trees]
      .filter((t) => {
        const dVillage = Math.hypot(t.x, t.z + 5);
        const dBarn = Math.hypot(t.x - MEADOW_BARN_POS.x, t.z - MEADOW_BARN_POS.z);
        const dPine = Math.hypot(t.x - PINECREST_TOWN_POS.x, t.z - PINECREST_TOWN_POS.z);
        return dVillage < 78 || dBarn < 38 || dPine < 38;
      })
      .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))
      .slice(0, 68);

    sortedTrees.forEach((tr, ti) => {
      const baseY = getTerrainHeight(tr.x, tr.z);
      const s = tr.scale;
      const isPine = tr.kind === 'pine';
      const baseR = (isPine ? 1.84 : 2.08) * s;
      const minY = (isPine ? 1.9 : 2.8) * s;
      const heightSpan = (isPine ? 4.2 : 2.3) * s;

      let prevTr: [number, number, number] | null = null;
      for (let i = 0; i < 8; i++) {
        const frac = i / 7;
        const ang = frac * Math.PI * 3.4 + ti * 1.1;
        const r = isPine ? baseR * (1 - frac * 0.72) : baseR * Math.sin(0.35 + frac * 2.2);
        const bx = tr.x + Math.cos(ang) * r;
        const by = baseY + minY + frac * heightSpan;
        const bz = tr.z + Math.sin(ang) * r;
        if (prevTr) wireSegments.push(prevTr[0], prevTr[1] + 0.12, prevTr[2], bx, by + 0.12, bz);
        prevTr = [bx, by, bz];
        pushBulb(bx, by, bz, ti + i, 0.14);
      }
      for (let o = 0; o < 4; o++) {
        const frac = (o + 0.5) / 4;
        const ang = o * 1.9 + ti * 0.7;
        const r = isPine ? baseR * (1 - frac * 0.65) : baseR * 0.96;
        const y = baseY + minY + frac * heightSpan * 0.85;
        ornaments.push({
          x: tr.x + Math.cos(ang) * r,
          y,
          z: tr.z + Math.sin(ang) * r,
          scale: 0.155,
          colorHex: ORNAMENT_COLORS[(ti + o) % ORNAMENT_COLORS.length],
        });
      }
    });

    // -------------------------------------------------------------------------
    // 7. Render Dark-Green Wire Strands, Screw Sockets, Colored C9 Teardrop Bulbs & Glowing Halos!
    // -------------------------------------------------------------------------
    if (wireSegments.length > 0) {
      const wireGeo = trackGeo(new THREE.BufferGeometry());
      wireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wireSegments, 3));
      const wireLines = new THREE.LineSegments(wireGeo, wireMat);
      wireLines.frustumCulled = false;
      group.add(wireLines);
    }

    const c9BulbGeo = trackGeo(createC9BulbGeometry());
    const socketGeo = trackGeo(new THREE.CylinderGeometry(0.42, 0.52, 0.62, 7));
    const ornamentGeo = trackGeo(new THREE.SphereGeometry(1, 10, 8));
    const dummy = new THREE.Object3D();
    const tmpColor = new THREE.Color();

    // Instanced dark-green bulb sockets right above every bulb
    if (bulbs.length > 0) {
      const socketMesh = new THREE.InstancedMesh(socketGeo, socketMat, bulbs.length);
      for (let i = 0; i < bulbs.length; i++) {
        const b = bulbs[i];
        dummy.position.set(b.x, b.y + b.scale * 0.92, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(b.scale * 0.95);
        dummy.updateMatrix();
        socketMesh.setMatrixAt(i, dummy.matrix);
      }
      socketMesh.instanceMatrix.needsUpdate = true;
      socketMesh.computeBoundingSphere();
      group.add(socketMesh);
    }

    // 5 True Colored Emissive Materials × 2 Twinkle Channels (lightweight Lambert preserves emissive glow cleanly!)
    FESTIVE_BULB_PALETTE.forEach((pal, colorIdx) => {
      const matA = trackMat(
        new THREE.MeshLambertMaterial({
          color: pal.color,
          emissive: pal.emissive,
          emissiveIntensity: 1.65,
        }),
      );
      const matB = trackMat(
        new THREE.MeshLambertMaterial({
          color: pal.color,
          emissive: pal.emissive,
          emissiveIntensity: 1.15,
        }),
      );
      bulbMatsChannelA.push(matA);
      bulbMatsChannelB.push(matB);

      const listA = bulbs.filter((b) => b.colorIdx === colorIdx && b.channel === 0);
      if (listA.length > 0) {
        const meshA = new THREE.InstancedMesh(c9BulbGeo, matA, listA.length);
        listA.forEach((b, i) => {
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(b.scale);
          dummy.updateMatrix();
          meshA.setMatrixAt(i, dummy.matrix);
        });
        meshA.instanceMatrix.needsUpdate = true;
        meshA.computeBoundingSphere();
        group.add(meshA);
      }

      const listB = bulbs.filter((b) => b.colorIdx === colorIdx && b.channel === 1);
      if (listB.length > 0) {
        const meshB = new THREE.InstancedMesh(c9BulbGeo, matB, listB.length);
        listB.forEach((b, i) => {
          dummy.position.set(b.x, b.y, b.z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.setScalar(b.scale);
          dummy.updateMatrix();
          meshB.setMatrixAt(i, dummy.matrix);
        });
        meshB.instanceMatrix.needsUpdate = true;
        meshB.computeBoundingSphere();
        group.add(meshB);
      }
    });

    // Soft Festive Colored Glow Halos (Points with AdditiveBlending so lights genuinely sparkle!)
    const haloTex = createLightHaloTexture();
    textures.push(haloTex);

    const buildHaloPoints = (channel: 0 | 1) => {
      const list = bulbs.filter((b) => b.channel === channel);
      if (list.length === 0) return null;
      const positions = new Float32Array(list.length * 3);
      const colors = new Float32Array(list.length * 3);
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        positions[i * 3] = b.x;
        positions[i * 3 + 1] = b.y - b.scale * 0.28;
        positions[i * 3 + 2] = b.z;
        tmpColor.setHex(FESTIVE_BULB_PALETTE[b.colorIdx].color);
        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
      }
      const geo = trackGeo(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const mat = trackMat(
        new THREE.PointsMaterial({
          map: haloTex,
          size: 0.78,
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      );
      geo.computeBoundingSphere();
      const pts = new THREE.Points(geo, mat);
      group.add(pts);
      return mat;
    };
    haloMatA = buildHaloPoints(0);
    haloMatB = buildHaloPoints(1);

    const ornamentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.16,
        metalness: 0.68,
      }),
    );

    if (ornaments.length > 0) {
      const ornMesh = new THREE.InstancedMesh(ornamentGeo, ornamentMat, ornaments.length);
      ornaments.forEach((o, i) => {
        dummy.position.set(o.x, o.y, o.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(o.scale);
        dummy.updateMatrix();
        ornMesh.setMatrixAt(i, dummy.matrix);
        ornMesh.setColorAt(i, tmpColor.setHex(o.colorHex));
      });
      ornMesh.instanceMatrix.needsUpdate = true;
      if (ornMesh.instanceColor) ornMesh.instanceColor.needsUpdate = true;
      ornMesh.computeBoundingSphere();
      group.add(ornMesh);
    }

    return group;
  };

  const syncThemeVisibility = () => {
    const showChristmas = activeTheme === 'christmas' || activeTheme === 'new_years';
    const showNewYears = activeTheme === 'new_years';

    if (showChristmas) {
      if (!christmasGroup) {
        christmasGroup = buildChristmasDecor();
        root.add(christmasGroup);
      }
      christmasGroup.visible = true;
    } else if (christmasGroup) {
      christmasGroup.visible = false;
    }

    if (showNewYears) {
      if (!newYearsSystem) {
        newYearsSystem = createNewYearsDecorSystem();
        root.add(newYearsSystem.group);
      }
      newYearsSystem.group.visible = true;
    } else if (newYearsSystem) {
      newYearsSystem.group.visible = false;
    }
  };

  syncThemeVisibility();

  const setPreference = (nextPref: SeasonalDecorPreference): SeasonalThemeId => {
    preference = nextPref;
    saveSeasonalDecorPreference(nextPref);
    activeTheme = resolveEffectiveSeasonTheme(nextPref);
    syncThemeVisibility();
    return activeTheme;
  };

  const update = (time: number) => {
    const showChristmas = activeTheme === 'christmas' || activeTheme === 'new_years';
    if (showChristmas && christmasGroup && christmasGroup.visible) {
      // Lively alternating festive Christmas twinkle across all 5 rich colored channels (zero allocations)
      const waveA = 0.5 + 0.5 * Math.sin(time * 3.1);
      const waveB = 0.5 + 0.5 * Math.sin(time * 3.1 + Math.PI);
      for (let i = 0; i < bulbMatsChannelA.length; i++) {
        const phaseShift = 0.5 + 0.5 * Math.sin(time * 2.4 + i * 1.15);
        bulbMatsChannelA[i].emissiveIntensity = 1.05 + waveA * 0.95 + phaseShift * 0.25;
      }
      for (let i = 0; i < bulbMatsChannelB.length; i++) {
        const phaseShift = 0.5 + 0.5 * Math.sin(time * 2.4 + i * 1.15 + 1.4);
        bulbMatsChannelB[i].emissiveIntensity = 1.05 + waveB * 0.95 + phaseShift * 0.25;
      }
      if (haloMatA) haloMatA.opacity = 0.38 + waveA * 0.42;
      if (haloMatB) haloMatB.opacity = 0.38 + waveB * 0.42;
      for (let i = 0; i < starToppers.length; i++) {
        starToppers[i].rotation.y = time * 0.75 + i;
      }
    }
    if (activeTheme === 'new_years' && newYearsSystem && newYearsSystem.group.visible) {
      newYearsSystem.update(time);
    }
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
    for (const t of textures) t.dispose();
    if (christmasGroup) {
      root.remove(christmasGroup);
      christmasGroup = null;
    }
    if (newYearsSystem) {
      root.remove(newYearsSystem.group);
      newYearsSystem.dispose();
      newYearsSystem = null;
    }
  };

  return {
    group: root,
    getPreference: () => preference,
    getActiveTheme: () => activeTheme,
    setPreference,
    update,
    dispose,
  };
}
