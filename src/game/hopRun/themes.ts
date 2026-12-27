import * as THREE from 'three';
import { HopRunMode, HopRunThemeId } from './types';

export interface HopRunThemePalette {
  id: HopRunThemeId;
  label: string;
  calloutTitle: string;
  calloutTone: 'gold' | 'emerald' | 'teal' | 'rose' | 'amber';
  bgHex: number;
  fogHex: number;
  skyZenithHex: number;
  skyMidHex: number;
  skyHorizonHex: number;
  sunDiscHex: number;
  sunDir: [number, number, number];
  starOpacity: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  hemiIntensity: number;
  sunLightHex: number;
  sunIntensity: number;
  rimLightHex: number;
  rimIntensity: number;
  hillTintHex: number;
  hillEmissiveHex: number;
  hillEmissiveIntensity: number;
  groundTintHex: number;
  roadTintHex: number;
  treeTintHex: number;
  blossomScale: number;
  blossomColorHex: number;
  blossomEmissiveHex: number;
  blossomEmissiveIntensity: number;
  cloudTintHex: number;
  cloudEmissiveHex: number;
  cloudEmissiveIntensity: number;
  lanternGlow: number;
  lanternGlassHex: number;
  balloonGlow: number;
  exposure: number;
}

export const HOP_RUN_THEME_ORDER: readonly HopRunThemeId[] = [
  'fairground',
  'orchard',
  'starlight',
] as const;

export const HOP_RUN_SECTION_LEN = 300;
const BLEND_HALF_SPAN = 26;

export const HOP_RUN_THEMES: Record<HopRunThemeId, HopRunThemePalette> = {
  fairground: {
    id: 'fairground',
    label: 'Sunny Fairground',
    calloutTitle: 'SUNNY FAIRGROUND',
    calloutTone: 'gold',
    bgHex: 0x7fd2fb,
    fogHex: 0xcbeffa,
    skyZenithHex: 0x3b9ef2,
    skyMidHex: 0x7ed2fb,
    skyHorizonHex: 0xe6f6dc,
    sunDiscHex: 0xfff5cc,
    sunDir: [0.32, 0.42, -0.85],
    starOpacity: 0.0,
    hemiSkyHex: 0xeef9ff,
    hemiGroundHex: 0x87c464,
    hemiIntensity: 1.28,
    sunLightHex: 0xfff4d6,
    sunIntensity: 1.85,
    rimLightHex: 0xd4f0ff,
    rimIntensity: 0.56,
    hillTintHex: 0xffffff,
    hillEmissiveHex: 0x31662c,
    hillEmissiveIntensity: 0.28,
    groundTintHex: 0xffffff,
    roadTintHex: 0xffffff,
    treeTintHex: 0x80d466,
    blossomScale: 0.01,
    blossomColorHex: 0xffd7e6,
    blossomEmissiveHex: 0x6b2f48,
    blossomEmissiveIntensity: 0.12,
    cloudTintHex: 0xffffff,
    cloudEmissiveHex: 0xdff2ff,
    cloudEmissiveIntensity: 0.42,
    lanternGlow: 0.0,
    lanternGlassHex: 0xfff3d4,
    balloonGlow: 0.08,
    exposure: 1.07,
  },
  orchard: {
    id: 'orchard',
    label: 'Blossom Orchard',
    calloutTitle: 'BLOSSOM ORCHARD!',
    calloutTone: 'rose',
    bgHex: 0x99d6f8,
    fogHex: 0xf7e1df,
    skyZenithHex: 0x4d9ee8,
    skyMidHex: 0x9bd2f8,
    skyHorizonHex: 0xffe4d2,
    sunDiscHex: 0xffe8b8,
    sunDir: [0.46, 0.31, -0.83],
    starOpacity: 0.0,
    hemiSkyHex: 0xfff1eb,
    hemiGroundHex: 0x9bc76c,
    hemiIntensity: 1.24,
    sunLightHex: 0xffe6c0,
    sunIntensity: 1.76,
    rimLightHex: 0xffd7cc,
    rimIntensity: 0.58,
    hillTintHex: 0xeaf4d2,
    hillEmissiveHex: 0x476b2c,
    hillEmissiveIntensity: 0.28,
    groundTintHex: 0xf6f6dc,
    roadTintHex: 0xfff4e6,
    treeTintHex: 0xffc1d6,
    blossomScale: 1.0,
    blossomColorHex: 0xffe3ee,
    blossomEmissiveHex: 0x964566,
    blossomEmissiveIntensity: 0.22,
    cloudTintHex: 0xfff5f0,
    cloudEmissiveHex: 0xffe2d6,
    cloudEmissiveIntensity: 0.46,
    lanternGlow: 0.22,
    lanternGlassHex: 0xffe8a3,
    balloonGlow: 0.16,
    exposure: 1.05,
  },
  starlight: {
    id: 'starlight',
    label: 'Starlight Finale',
    calloutTitle: 'STARLIGHT FINALE!',
    calloutTone: 'amber',
    bgHex: 0x263570,
    fogHex: 0x434d86,
    skyZenithHex: 0x172254,
    skyMidHex: 0x324285,
    skyHorizonHex: 0x7a68a6,
    sunDiscHex: 0xfff5d8,
    sunDir: [-0.28, 0.44, -0.85],
    starOpacity: 1.0,
    hemiSkyHex: 0x98b2fa,
    hemiGroundHex: 0x5c684e,
    hemiIntensity: 1.06,
    sunLightHex: 0xdce7ff,
    sunIntensity: 1.28,
    rimLightHex: 0xffcf78,
    rimIntensity: 0.78,
    hillTintHex: 0x6f82a8,
    hillEmissiveHex: 0x1d2952,
    hillEmissiveIntensity: 0.34,
    groundTintHex: 0x7e94b0,
    roadTintHex: 0xdfd3c2,
    treeTintHex: 0x5682a4,
    blossomScale: 0.72,
    blossomColorHex: 0xffe082,
    blossomEmissiveHex: 0xffb732,
    blossomEmissiveIntensity: 0.92,
    cloudTintHex: 0xb8c4ea,
    cloudEmissiveHex: 0x5a68a0,
    cloudEmissiveIntensity: 0.38,
    lanternGlow: 1.0,
    lanternGlassHex: 0xffe07d,
    balloonGlow: 0.52,
    exposure: 1.02,
  },
};

export interface HopRunThemeBlend {
  from: HopRunThemePalette;
  to: HopRunThemePalette;
  t: number; // 0..1 smoothstep blend from -> to
  activeId: HopRunThemeId;
  activeLabel: string;
}

function smoothstep01(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

/**
 * Resolves the dominant theme ID at a given track distance (used by the obstacle spawner
 * and HUD section indicator).
 * - Championship (920m): 0–300m Sunny Fairground, 300–600m Blossom Orchard, 600–920m Starlight Finale.
 * - Endless: cycles smoothly through all three themes every 300m.
 */
export function getHopRunThemeAtDistance(distanceM: number, mode: HopRunMode): HopRunThemeId {
  const d = Math.max(0, distanceM);
  if (mode === 'championship') {
    if (d < HOP_RUN_SECTION_LEN) return 'fairground';
    if (d < HOP_RUN_SECTION_LEN * 2) return 'orchard';
    return 'starlight';
  }
  const idx = Math.floor(d / HOP_RUN_SECTION_LEN) % HOP_RUN_THEME_ORDER.length;
  return HOP_RUN_THEME_ORDER[idx];
}

/**
 * Computes smooth cross-fade parameters between adjacent sections so sky, fog, lighting,
 * hills, trees, blossoms, and glowing lanterns blend seamlessly across section boundaries.
 */
export function sampleHopRunThemeBlend(distanceM: number, mode: HopRunMode): HopRunThemeBlend {
  const d = Math.max(0, distanceM);
  const rawIdx = Math.floor(d / HOP_RUN_SECTION_LEN);
  const posInSection = d - rawIdx * HOP_RUN_SECTION_LEN;

  const indexFor = (i: number): HopRunThemeId => {
    if (mode === 'championship') {
      const clamped = Math.max(0, Math.min(2, i));
      return HOP_RUN_THEME_ORDER[clamped];
    }
    const wrapped = ((i % 3) + 3) % 3;
    return HOP_RUN_THEME_ORDER[wrapped];
  };

  const currId = indexFor(rawIdx);
  const activeId = getHopRunThemeAtDistance(d, mode);

  // Leading half of a boundary transition (coming OUT of previous section)
  if (rawIdx > 0 && posInSection < BLEND_HALF_SPAN) {
    const prevId = indexFor(rawIdx - 1);
    if (prevId !== currId) {
      const u = (posInSection + BLEND_HALF_SPAN) / (BLEND_HALF_SPAN * 2);
      return {
        from: HOP_RUN_THEMES[prevId],
        to: HOP_RUN_THEMES[currId],
        t: smoothstep01(u),
        activeId,
        activeLabel: HOP_RUN_THEMES[activeId].label,
      };
    }
  }

  // Trailing half of a boundary transition (approaching NEXT section)
  const remaining = HOP_RUN_SECTION_LEN - posInSection;
  if (remaining < BLEND_HALF_SPAN) {
    const nextId = indexFor(rawIdx + 1);
    if (nextId !== currId) {
      const u = (BLEND_HALF_SPAN - remaining) / (BLEND_HALF_SPAN * 2);
      return {
        from: HOP_RUN_THEMES[currId],
        to: HOP_RUN_THEMES[nextId],
        t: smoothstep01(u),
        activeId,
        activeLabel: HOP_RUN_THEMES[activeId].label,
      };
    }
  }

  const pal = HOP_RUN_THEMES[currId];
  return {
    from: pal,
    to: pal,
    t: 0,
    activeId,
    activeLabel: HOP_RUN_THEMES[activeId].label,
  };
}

const _cA = new THREE.Color();
const _cB = new THREE.Color();

export function lerpHexToColor(target: THREE.Color, fromHex: number, toHex: number, t: number): void {
  _cA.setHex(fromHex);
  _cB.setHex(toHex);
  target.copy(_cA).lerp(_cB, t);
}
