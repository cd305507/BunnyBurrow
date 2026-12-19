export type HareVesterPhase = 'ready' | 'countdown' | 'running' | 'paused' | 'weigh_in';

export type FieldPatternId = 'crop_circles' | 'checkerboard' | 'spiral' | 'diagonal_rows';

export enum CornCellState {
  Empty = 0,
  Stalk = 1,
  Golden = 2,
  Stubble = 3,
}

export interface HareVesterConfig {
  /** World dimensions inside the fenced farm field */
  fieldWidth: number;
  fieldHeight: number;
  /** Grid resolution for cornstalks (flat Uint8Array) */
  gridCols: number;
  gridRows: number;
  /** Round length in seconds */
  heatDurationSec: number;
  /** Maximum unbanked corn capacity in trailer */
  trailerCapacity: number;
  /** Standard cutter bar half-width in world px */
  bladeHalfWidth: number;
  /** Widened cutter bar half-width during Golden Overdrive */
  turboBladeHalfWidth: number;
  /** Base tractor speed (world px/sec) */
  baseSpeed: number;
  /** Speed during Golden Overdrive */
  turboSpeed: number;
  /** Horn cooldown in seconds */
  hornCooldownSec: number;
  /** Horn soundwave blast radius */
  hornRadius: number;
  /** Duration of Golden Overdrive in seconds */
  turboDurationSec: number;
  /** Continuous corn cut energy needed to fill Turbo gauge */
  turboEnergyNeeded: number;
  /** Rival County Fair benchmark weight (lb) */
  rivalName: string;
  rivalBenchmarkLb: number;
  /** Swappable tractor palette for future Bunnyburrow cosmetic unlocks */
  tractorPalette: {
    bodyPrimary: string;
    bodyDark: string;
    stripeGold: string;
    cabRoof: string;
    rimGold: string;
    headerSilver: string;
    trailerWood: string;
    trailerTrim: string;
  };
}

export const DEFAULT_HARE_VESTER_CONFIG: HareVesterConfig = {
  fieldWidth: 1240,
  fieldHeight: 760,
  gridCols: 44,
  gridRows: 28,
  heatDurationSec: 75,
  trailerCapacity: 100,
  bladeHalfWidth: 44,
  turboBladeHalfWidth: 68,
  baseSpeed: 245,
  turboSpeed: 345,
  hornCooldownSec: 2.2,
  hornRadius: 210,
  turboDurationSec: 5.5,
  turboEnergyNeeded: 26,
  rivalName: 'Farmer Barnaby',
  rivalBenchmarkLb: 1200,
  tractorPalette: {
    bodyPrimary: '#2a964f',
    bodyDark: '#1b6935',
    stripeGold: '#f7c93e',
    cabRoof: '#fff6e0',
    rimGold: '#f5bf29',
    headerSilver: '#d8e0de',
    trailerWood: '#b8763e',
    trailerTrim: '#6f3e19',
  },
};

export const FIELD_PATTERN_LABELS: Record<FieldPatternId, string> = {
  crop_circles: 'Concentric Crop Circles',
  checkerboard: 'Checkerboard Patches',
  spiral: 'Spiral Maze',
  diagonal_rows: 'Wide Diagonal Rows',
};

export const FIELD_PATTERN_ORDER: FieldPatternId[] = [
  'crop_circles',
  'checkerboard',
  'spiral',
  'diagonal_rows',
];

export interface SiloZone {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Anchor where the wooden chute spout meets the trailer */
  chuteX: number;
  chuteY: number;
}

export interface RockHazard {
  id: number;
  x: number;
  y: number;
  radius: number;
  variant: number;
  smashed?: boolean;
  hitFlash: number;
}

export interface MudPit {
  x: number;
  y: number;
  rx: number;
  ry: number;
  angle: number;
}

export interface SprinklerZone {
  x: number;
  y: number;
  radius: number;
  angle: number;
}

export interface GoldenClusterEvent {
  x: number;
  y: number;
  radius: number;
  timeLeft: number;
  duration: number;
  cellIndices: number[];
}

export interface CrowAgent {
  id: number;
  x: number;
  y: number;
  z: number; // height above ground
  vx: number;
  vy: number;
  state: 'incoming' | 'pecking' | 'scattered';
  peckTimer: number;
  flapPhase: number;
  flockId: number;
}

export interface FlyingCob {
  x: number;
  y: number;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  progress: number;
  duration: number;
  golden: boolean;
  dew: boolean;
}

export interface WorldParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'chaff' | 'exhaust' | 'spark' | 'mud' | 'feather' | 'dew' | 'corn_spill' | 'confetti';
  rot: number;
  vRot: number;
}

export interface HornWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  subText?: string;
  color: string;
  bgColor: string;
  life: number;
  maxLife: number;
}

export interface SpectatorBunny {
  x: number;
  y: number;
  fur: string;
  earTint: string;
  shirt: string;
  phase: number;
}

export interface FieldGrid {
  cols: number;
  rows: number;
  cellW: number;
  cellH: number;
  width: number;
  height: number;
  pattern: FieldPatternId;
  cells: Uint8Array;
  windPhase: Float32Array;
  tint: Uint8Array;
  rattle: Float32Array;
  totalInitialStalks: number;
  remainingStalks: number;
  silo: SiloZone;
  rocks: RockHazard[];
  mudPits: MudPit[];
  sprinklers: SprinklerZone[];
  spectators: SpectatorBunny[];
  hayBales: Array<{ x: number; y: number; angle: number }>;
  wildflowers: Array<{ x: number; y: number; color: string; size: number }>;
}

export type RibbonTier = 'none' | 'bronze' | 'silver' | 'gold' | 'blue';

export interface WeighInRibbon {
  id: 'cleanliness' | 'biggest_bank' | 'crow_control' | 'clean_drive';
  title: string;
  valueText: string;
  tier: RibbonTier;
  bonusLb: number;
  unlocked: boolean;
}

export interface HareVesterStats {
  pattern: FieldPatternId;
  bankedWeightLb: number;
  unbankedRawLb: number;
  unbankedHalfCreditLb: number;
  ribbonBonusLb: number;
  finalWeightLb: number;
  stalksCut: number;
  totalInitialStalks: number;
  cleanlinessPct: number;
  biggestSingleBankLb: number;
  siloDeposits: number;
  goldenCobsCollected: number;
  crowsScattered: number;
  rockHits: number;
  turboActivations: number;
  beatRival: boolean;
}

export interface HareVesterBestRecord {
  bestWeightLb: number;
  bestCleanlinessPct: number;
  bestSingleBankLb: number;
  runsCompleted: number;
}

export interface HareVesterRewardPayload {
  scoreEarned: number;
  xpEarned: number;
  carrotsEarned: number;
  goldenCarrotsEarned: number;
  finalWeightLb: number;
  cleanlinessPct: number;
  ribbonCount: number;
  isNewBest: boolean;
  beatRival: boolean;
}

export interface HareVesterHudSnapshot {
  phase: HareVesterPhase;
  pattern: FieldPatternId;
  countdownNum: number;
  timeLeftSec: number;
  heatDurationSec: number;
  bankedWeightLb: number;
  trailerFill: number; // 0..trailerCapacity
  trailerPct: number; // 0..1
  trailerCapacity: number;
  loadMultiplier: number; // 1 | 1.25 | 1.5 | 2
  cleanlinessPct: number;
  turboPct: number; // 0..1
  turboActive: boolean;
  turboTimeLeft: number;
  hornReadyPct: number; // 0..1
  dewBuffTimer: number;
  isDumping: boolean;
  inMud: boolean;
  crowsActive: number;
  activeGoldenTimer: number;
  stats: HareVesterStats;
  ribbons: WeighInRibbon[];
  revealedRibbons: number;
  bestRecord: HareVesterBestRecord;
  isNewBest: boolean;
  reward: HareVesterRewardPayload | null;
  muted: boolean;
}

export function getTrailerMultiplier(fillPct: number): number {
  if (fillPct >= 0.995) return 2.0;
  if (fillPct >= 0.7) return 1.5;
  if (fillPct >= 0.4) return 1.25;
  return 1.0;
}
