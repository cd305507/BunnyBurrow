export type HareVesterPhase = 'ready' | 'countdown' | 'running' | 'paused' | 'weigh_in';

export type FieldPatternId =
  | 'meadow_oval'
  | 'clover_patch'
  | 'horseshoe_cove'
  | 'diamond_ridge'
  | 'bunny_ears'
  | 'sunburst_star'
  | 'creek_island'
  | 'county_fair_crown';

export interface CourseSpec {
  id: FieldPatternId;
  level: number;
  name: string;
  shapeLabel: string;
  subtitle: string;
  rivalBenchmarkLb: number;
  rockCount: number;
  mudCount: number;
  sprinklerCount: number;
  soilColors: [string, string, string];
}

export interface PondFeature {
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** True when the pond sits inside the playable field as an island obstacle */
  isInterior: boolean;
}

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

export const HARE_VESTER_COURSES: Record<FieldPatternId, CourseSpec> = {
  meadow_oval: {
    id: 'meadow_oval',
    level: 1,
    name: 'Sunny Oval',
    shapeLabel: 'Oval Field',
    subtitle: 'Rounded track with classic crop circles',
    rivalBenchmarkLb: 1050,
    rockCount: 5,
    mudCount: 2,
    sprinklerCount: 1,
    soilColors: ['#8d6039', '#825732', '#734b2a'],
  },
  clover_patch: {
    id: 'clover_patch',
    level: 2,
    name: 'Clover Meadow',
    shapeLabel: '4-Leaf Clover',
    subtitle: 'Four leafy lobes with checkerboard patches',
    rivalBenchmarkLb: 1180,
    rockCount: 6,
    mudCount: 2,
    sprinklerCount: 1,
    soilColors: ['#8a5f3b', '#7d5431', '#6e4727'],
  },
  horseshoe_cove: {
    id: 'horseshoe_cove',
    level: 3,
    name: 'Duck Pond Bend',
    shapeLabel: 'Horseshoe U',
    subtitle: 'Sweep around the sunny southern duck pond',
    rivalBenchmarkLb: 1280,
    rockCount: 6,
    mudCount: 3,
    sprinklerCount: 2,
    soilColors: ['#865c38', '#795130', '#6a4425'],
  },
  diamond_ridge: {
    id: 'diamond_ridge',
    level: 4,
    name: 'Diamond Ridge',
    shapeLabel: 'Diamond Gem',
    subtitle: 'Angled ridge with wide diagonal corn lanes',
    rivalBenchmarkLb: 1380,
    rockCount: 7,
    mudCount: 3,
    sprinklerCount: 1,
    soilColors: ['#96623a', '#885630', '#774826'],
  },
  bunny_ears: {
    id: 'bunny_ears',
    level: 5,
    name: 'Bunny Ears Ranch',
    shapeLabel: 'Butterfly Wings',
    subtitle: 'Twin harvest wings with dual sprinklers',
    rivalBenchmarkLb: 1480,
    rockCount: 7,
    mudCount: 3,
    sprinklerCount: 2,
    soilColors: ['#8d5d3c', '#7f5232', '#704628'],
  },
  sunburst_star: {
    id: 'sunburst_star',
    level: 6,
    name: 'Harvest Star',
    shapeLabel: '8-Point Star',
    subtitle: 'Scalloped star with golden sunburst spokes',
    rivalBenchmarkLb: 1580,
    rockCount: 8,
    mudCount: 3,
    sprinklerCount: 2,
    soilColors: ['#966738', '#875b2e', '#764d24'],
  },
  creek_island: {
    id: 'creek_island',
    level: 7,
    name: 'Lily Pond Loop',
    shapeLabel: 'Island Circuit',
    subtitle: 'Carve high-speed loops around a central pond',
    rivalBenchmarkLb: 1680,
    rockCount: 7,
    mudCount: 3,
    sprinklerCount: 2,
    soilColors: ['#825b39', '#755031', '#664326'],
  },
  county_fair_crown: {
    id: 'county_fair_crown',
    level: 8,
    name: 'Fairground Crown',
    shapeLabel: 'Grand Octagon',
    subtitle: 'Championship arena packed with prize corn',
    rivalBenchmarkLb: 1800,
    rockCount: 9,
    mudCount: 4,
    sprinklerCount: 2,
    soilColors: ['#915f35', '#82532c', '#724622'],
  },
};

export const FIELD_PATTERN_ORDER: FieldPatternId[] = [
  'meadow_oval',
  'clover_patch',
  'horseshoe_cove',
  'diamond_ridge',
  'bunny_ears',
  'sunburst_star',
  'creek_island',
  'county_fair_crown',
];

export const FIELD_PATTERN_LABELS: Record<FieldPatternId, string> = {
  meadow_oval: HARE_VESTER_COURSES.meadow_oval.name,
  clover_patch: HARE_VESTER_COURSES.clover_patch.name,
  horseshoe_cove: HARE_VESTER_COURSES.horseshoe_cove.name,
  diamond_ridge: HARE_VESTER_COURSES.diamond_ridge.name,
  bunny_ears: HARE_VESTER_COURSES.bunny_ears.name,
  sunburst_star: HARE_VESTER_COURSES.sunburst_star.name,
  creek_island: HARE_VESTER_COURSES.creek_island.name,
  county_fair_crown: HARE_VESTER_COURSES.county_fair_crown.name,
};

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
  courseLevel: number;
  rivalBenchmarkLb: number;
  soilColors: [string, string, string];
  perimeter: Array<{ x: number; y: number }>;
  pond?: PondFeature;
  spawnX: number;
  spawnY: number;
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
  courseBestLb?: Partial<Record<FieldPatternId, number>>;
  lastPattern?: FieldPatternId;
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
  courseLevel: number;
  rivalBenchmarkLb: number;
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
