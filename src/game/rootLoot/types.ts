// ============================================================================
// Root & Loot — Core TypeScript Types (30-Level Mario-Style Bunny Platformer)
// ============================================================================

export type RootLootPhase = 'ready' | 'running' | 'paused' | 'finishing' | 'cleared';

export type RootLootRoomId = 'surface' | 'cellar';

export type StageThemeId = 'meadow' | 'woods' | 'orchard' | 'canyon' | 'frost' | 'starlight';

export type PlatformKind =
  | 'ground'
  | 'cellar_floor'
  | 'stone_wall'
  | 'trellis'
  | 'toadstool'
  | 'flower_pot'
  | 'crumble_bridge'
  | 'boost_pad'
  | 'updraft';

export type BlockKind = 'wicker_crate' | 'cracked_dirt';

export type BlockRewardKind = 'carrots' | 'radish' | 'zoomie' | 'none';

export type EnemyKind = 'beetle' | 'rolypoly' | 'hopper' | 'bumble' | 'spiky';

export type EnemyState = 'walk' | 'shell_idle' | 'shell_roll' | 'squashed' | 'knocked';

export type PowerUpKind = 'radish' | 'zoomie';

export interface LevelMeta {
  index: number; // 1..30
  worldNum: number; // 1..6
  stageNum: number; // 1..5
  code: string; // e.g. "1-1" .. "6-5"
  name: string;
  theme: StageThemeId;
  subtitle: string;
}

export interface WorldThemeMeta {
  worldNum: number;
  theme: StageThemeId;
  title: string;
  accent: string;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  oneWay?: boolean;
  // Optional Mario-style moving platform motion (gliding bridges & vertical lifts)
  moveAxis?: 'x' | 'y';
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  baseX?: number;
  baseY?: number;
  prevX?: number;
  prevY?: number;
  // Varied course mechanics: slippery ice, turbo boost pads, updraft vents, crumbling bridges
  slippery?: boolean;
  boostDir?: 1 | -1;
  updraftHeight?: number;
  crumbleState?: 'solid' | 'shaking' | 'fallen';
  crumbleTimer?: number;
}

export interface BlockDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BlockKind;
  reward: BlockRewardKind;
  used?: boolean;
  broken?: boolean;
  bumpOffset?: number;
}

export interface CarrotSliceDef {
  id: string;
  x: number;
  y: number;
  collected?: boolean;
  magnetized?: boolean;
  origX?: number;
  origY?: number;
}

export interface GoldenCloverDef {
  id: string;
  x: number;
  y: number;
  slotIndex: 0 | 1 | 2;
  collected?: boolean;
  hiddenUntilBlockId?: string;
}

export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy?: number;
  patrolMinX: number;
  patrolMaxX: number;
  state: EnemyState;
  timer?: number;
  shellCooldown?: number;
  animPhase?: number;
  baseY?: number;
  hopTimer?: number;
  hoverAmp?: number;
}

export interface BurrowHoleDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetRoom: RootLootRoomId;
  targetX: number;
  targetY: number;
  isExit?: boolean;
}

export interface CheckpointDef {
  x: number;
  y: number;
  activated?: boolean;
}

export interface SunflowerGoalDef {
  x: number;
  baseY: number;
  height: number;
}

export interface RoomData {
  id: RootLootRoomId;
  width: number;
  pitKillY: number;
  spawnX: number;
  spawnY: number;
  platforms: PlatformDef[];
  blocks: BlockDef[];
  carrots: CarrotSliceDef[];
  clovers: GoldenCloverDef[];
  enemies: EnemyDef[];
  burrowHoles: BurrowHoleDef[];
  checkpoint?: CheckpointDef;
  goal?: SunflowerGoalDef;
}

export interface StageData {
  levelIndex: number; // 1..30
  worldNum: number; // 1..6
  stageNum: number; // 1..5
  theme: StageThemeId;
  code: string; // e.g. "WORLD 1-1"
  name: string;
  parTimeSec: number;
  surface: RoomData;
  cellar: RoomData;
}

export interface PowerUpEntity {
  id: number;
  kind: PowerUpKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  popTimer: number;
  collected?: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'dust' | 'sparkle' | 'debris' | 'shock' | 'petal' | 'rainbow';
  rot: number;
  vRot: number;
}

export interface FloatingCallout {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  bgColor: string;
  life: number;
  maxLife: number;
}

export interface LevelProgressRecord {
  bestScore: number;
  bestTimeSec: number | null;
  bestClovers: number; // 0..3
  cleared: boolean;
}

export interface RootLootBestRecord {
  bestScore: number;
  bestTimeSec: number | null;
  collectedCloverIds: string[];
  clears: number;
  highestUnlockedLevel: number; // 1..30
  lastPlayedLevel: number; // 1..30
  levelRecords: Record<number, LevelProgressRecord>;
}

export interface RootLootSummary {
  levelIndex: number;
  courseScore: number;
  timeBonus: number;
  heightBonus: number;
  heightLabel: string;
  totalScore: number;
  elapsedSec: number;
  carrotsCollected: number;
  cloversCollected: number;
  bestStompChain: number;
  secretVaultFound: boolean;
  isNewBestScore: boolean;
  isNewBestTime: boolean;
}

export interface RootLootRewardPayload {
  totalScore: number;
  scoreEarned: number;
  xpEarned: number;
  carrotsEarned: number;
  goldenCarrotsEarned: number;
  cloversCollected: number;
  secretVaultFound: boolean;
  isNewBest: boolean;
}

export interface RootLootHudSnapshot {
  phase: RootLootPhase;
  levelIndex: number;
  worldNum: number;
  stageNum: number;
  theme: StageThemeId;
  totalLevels: number;
  hasNextLevel: boolean;
  stageCode: string;
  stageName: string;
  room: RootLootRoomId;
  nearBurrow: boolean;
  hearts: number;
  maxHearts: number;
  hasRadish: boolean;
  zoomieTimeLeft: number;
  carrots: number;
  clovers: [boolean, boolean, boolean];
  score: number;
  comboChain: number;
  elapsedSec: number;
  secretVaultFound: boolean;
  bestRecord: RootLootBestRecord;
  summary: RootLootSummary | null;
  reward: RootLootRewardPayload | null;
  muted: boolean;
}

export const RL_PHYSICS = {
  fixedDt: 1 / 60,
  gravity: 1680,
  maxFallSpeed: 880,
  runSpeed: 280,
  sprintSpeed: 372,
  groundAccel: 1850,
  groundDecel: 1650,
  airAccel: 1180,
  airDecel: 420,
  jumpVel: -705,
  jumpCutMult: 0.48,
  stompBounceVel: -505,
  stompBounceHoldVel: -670,
  toadstoolBounceVel: -885,
  thumperVel: 790,
  coyoteTimeSec: 0.15,
  jumpBufferSec: 0.18,
  headBonkNudgePx: 12,
  maxHearts: 3,
  zoomieDurationSec: 8.5,
} as const;
