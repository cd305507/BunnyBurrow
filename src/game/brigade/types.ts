import { BrigadeUpgrades } from '../types';

export interface StageChapter {
  name: string;
  skyTop: string;
  skyMid: string;
  fogHex: string;
  bankTop: string;
  bankBot: string;
  hillHex: string;
  waterHex: string;
  sunHex: string;
  treeFoliageHex: string;
  treeCrownHex: string;
}

export const STAGE_CHAPTERS: ReadonlyArray<StageChapter> = [
  {
    name: 'Clover Brook Bridge',
    skyTop: '#1c6ee0',
    skyMid: '#58b4f8',
    fogHex: '#b9e3df',
    bankTop: '#338f3d',
    bankBot: '#1f5e27',
    hillHex: '#287556',
    waterHex: '#0f73b8',
    sunHex: '#ffebd0',
    treeFoliageHex: '#217332',
    treeCrownHex: '#63c938',
  },
  {
    name: 'Blossom Crossing',
    skyTop: '#3a5ec2',
    skyMid: '#e88bb3',
    fogHex: '#f4c5b8',
    bankTop: '#3c8c49',
    bankBot: '#255c2e',
    hillHex: '#6a5b94',
    waterHex: '#2476b0',
    sunHex: '#ffd8ad',
    treeFoliageHex: '#d45288',
    treeCrownHex: '#ff9ec4',
  },
  {
    name: 'Mushroom Causeway',
    skyTop: '#175473',
    skyMid: '#43aba3',
    fogHex: '#7fc9bd',
    bankTop: '#247044',
    bankBot: '#15472a',
    hillHex: '#1b5561',
    waterHex: '#127191',
    sunHex: '#d9ffd0',
    treeFoliageHex: '#1c5e38',
    treeCrownHex: '#46c779',
  },
  {
    name: 'Starlight Viaduct',
    skyTop: '#15194d',
    skyMid: '#464196',
    fogHex: '#675eb8',
    bankTop: '#2d3b75',
    bankBot: '#1b244d',
    hillHex: '#202459',
    waterHex: '#1c4696',
    sunHex: '#d9d4ff',
    treeFoliageHex: '#293575',
    treeCrownHex: '#697ce0',
  },
];

export const BRIGADE_UPGRADE_COSTS: Record<keyof BrigadeUpgrades, number[]> = {
  volley: [15, 30, 50, 75, 110], // carrots
  power: [20, 40, 65, 95, 135], // carrots
  recruits: [1, 2, 3, 4, 5], // golden carrots
};

export const PLAYER_Z = 0.86;
export const STAGE_LENGTH = 100; // stage distance units until Boss arrives
export const MAX_VISUAL_SQUAD = 44;

export const PAUSED_RUN_STORAGE_KEY = 'bunnyburrow_brigade_paused_v1';
export const LAST_STAGE_STORAGE_KEY = 'bunnyburrow_brigade_last_stage_v1';

export type BrigadePhase = 'ready' | 'playing' | 'paused' | 'ended';

export interface BrigadeBunnyMember {
  fur: string;
  belly: string;
  earInner: string;
  scarf: string;
  isLeader?: boolean;
  isBaby?: boolean;
  offsetU: number;
  offsetZ: number;
  phase: number;
}

export interface GateOption {
  kind: 'add' | 'mul' | 'fire' | 'spread' | 'shield' | 'sub' | 'subPct';
  value: number;
  labelTop: string;
  labelBottom: string;
  positive: boolean;
  special?: boolean;
  // Interactive shoot-to-upgrade gate charging
  shootable?: boolean;
  chargeHits?: number;
  hitsPerStep?: number;
  hitFlash?: number;
}

export interface GatePair {
  id: number;
  z: number; // 0 = horizon, 1 = player line
  leftTriggered: boolean;
  rightTriggered: boolean;
  left: GateOption;
  right: GateOption;
  swayAmp?: number;
  swayPhase?: number;
}

export interface BridgePickup {
  id: number;
  kind: 'carrot' | 'fever';
  u: number;
  z: number;
  value: number;
  phase: number;
  collected?: boolean;
}

export type BossKind = 'badger' | 'goose' | 'snail' | 'owl';
export type EnemyKind = 'gnome' | 'mole' | 'brute' | 'barrel' | BossKind;

export type BossPhase = 'entrance' | 'idle' | 'warning' | 'action' | 'recover';

export interface BossMeta {
  kind: BossKind;
  name: string;
  title: string;
}

const BOSS_ORDER: ReadonlyArray<BossKind> = ['badger', 'goose', 'snail', 'owl'];

const BOSS_META: Record<BossKind, BossMeta> = {
  badger: { kind: 'badger', name: 'Boss Badger', title: 'Boss Badger King' },
  goose: { kind: 'goose', name: 'Grumpy Goose', title: 'Grumpy Goose' },
  snail: { kind: 'snail', name: 'Giant Snail', title: 'Giant Snail' },
  owl: { kind: 'owl', name: 'Sleepy Owl', title: 'Sleepy Owl' },
};

export function isBossKind(kind: EnemyKind): kind is BossKind {
  return kind === 'badger' || kind === 'goose' || kind === 'snail' || kind === 'owl';
}

export function getBossKindForStage(stage: number): BossKind {
  const idx = Math.max(0, Math.floor(stage) - 1) % BOSS_ORDER.length;
  return BOSS_ORDER[idx];
}

export function getBossMeta(kind: BossKind): BossMeta {
  return BOSS_META[kind];
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  u: number; // -0.78 .. 0.78
  z: number; // 0 .. 1.1
  hp: number;
  maxHp: number;
  hitFlash: number;
  phase: number;
  defeated: boolean;
  rewardCarrots: number;
  speed: number;
  // Optional boss AI & animation state (kept optional so pre-update paused runs load cleanly)
  bossPhase?: BossPhase;
  bossTimer?: number;
  bossPhaseDuration?: number;
  bossWarnU?: number;
  bossWarnHalfWidth?: number;
  bossActionDir?: number;
  bossStartU?: number;
  bossTargetU?: number;
  bossHomeZ?: number;
  bossSubMovesLeft?: number;
  bossHitDealt?: boolean;
  bossShelled?: boolean;
  bossOpened?: boolean;
  bossCycle?: number;
  bossAge?: number;
}

export interface BossHazard {
  id: number;
  kind: 'slime' | 'shock';
  u: number;
  z: number;
  vz: number;
  radiusU: number;
  phase: number;
}

export interface BossWarningZone {
  active: boolean;
  kind: BossKind;
  centerU: number;
  halfWidthU: number;
  zStart: number;
  zEnd: number;
  progress: number; // 0..1 telegraph fill
  isStriking: boolean;
  sweepDir: number; // -1, 0, +1
}

export interface BossDefeatAnim {
  kind: BossKind;
  u: number;
  z: number;
  age: number;
  duration: number;
}

export interface CarrotShot {
  u: number;
  z: number;
  vu: number;
  vz: number;
  damage: number;
  golden: boolean;
}

export interface BrigadeBurstEvent {
  u: number;
  z: number;
  yOffset: number;
  color: string;
  count: number;
}

export interface BrigadeFloatText {
  id: number;
  u: number;
  z: number;
  yOffset: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  scale: number;
}

export interface ProjectedFloatCallout {
  id: number;
  screenX: number; // 0..1 viewport fraction
  screenY: number; // 0..1 viewport fraction
  text: string;
  color: string;
  alpha: number;
  scale: number;
}

export interface PausedBrigadeRun {
  stage: number;
  stageDist: number;
  scroll: number;
  squad: number;
  peakSquad: number;
  carrots: number;
  xp: number;
  defeatedCount: number;
  herdU: number;
  fireBoostTimer: number;
  spreadBoostTimer?: number;
  shieldCharges?: number;
  combo?: number;
  feverCharge?: number;
  feverTimer?: number;
  waveTimer: number;
  waveCount: number;
  bossSpawned: boolean;
  bossSummonTimer: number;
  bossGateTimer: number;
  stageClearCooldown: number;
  gates: GatePair[];
  enemies: EnemyEntity[];
  bossHazards?: BossHazard[];
  pickups?: BridgePickup[];
  nextId: number;
}

export interface BrigadeFinalStats {
  score: number;
  xp: number;
  bonusCarrots: number;
  stagesCleared: number;
  peakSquad: number;
  defeatedCount: number;
  bestCombo?: number;
}

export interface BrigadeHudSnapshot {
  phase: BrigadePhase;
  stageNum: number;
  difficultyLabel: string;
  chapterName: string;
  squadCount: number;
  carrotsEarned: number;
  xpEarned: number;
  stageProgress: number;
  bossActive: boolean;
  bossHpRatio: number;
  bossName: string;
  bossKind: BossKind | null;
  bossWarningText: string | null;
  bossShelled: boolean;
  fireBoostActive: boolean;
  spreadActive: boolean;
  shieldCharges: number;
  combo: number;
  comboMult: number;
  feverCharge: number; // 0..100
  feverActive: boolean;
  feverTimeRatio: number; // 0..1
  bannerText: string | null;
  endReason: 'victory' | 'defeat';
  finalStats: BrigadeFinalStats;
  pausedSnapshot: PausedBrigadeRun | null;
  savedLastStage: number;
  muted: boolean;
  floatCallouts: ProjectedFloatCallout[];
}

export function getStageDifficultyLabel(stage: number): string {
  if (stage <= 1) return 'Warm-Up';
  if (stage === 2) return 'Brisk';
  if (stage === 3) return 'Tough';
  if (stage === 4) return 'Fierce';
  return 'Legend';
}

export function getGateSwayOffset(gate: GatePair, timeSec: number): number {
  if (!gate.swayAmp) return 0;
  return Math.sin(timeSec * 2.4 + (gate.swayPhase ?? 0)) * gate.swayAmp;
}
