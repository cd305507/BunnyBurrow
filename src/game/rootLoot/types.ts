export type RootLootPhase = 'ready' | 'running' | 'paused' | 'finishing' | 'cleared';

export type RootLootRoomId = 'surface' | 'cellar';

export const RL_PHYSICS = {
  fixedDt: 1 / 60,
  gravity: 1680,
  maxFallSpeed: 840,
  runSpeed: 285,
  sprintSpeed: 405,
  groundAccel: 2600,
  groundDecel: 2400,
  airAccel: 1750,
  airDecel: 820,
  jumpVel: -640, // ~122px peak height; safe comfortable arcs
  jumpCutMult: 0.48,
  toadstoolBounceVel: -840, // ~210px joyful mushroom launch!
  stompBounceVel: -460,
  stompBounceHoldVel: -610,
  thumperVel: 880,
  coyoteTimeSec: 0.115,
  jumpBufferSec: 0.115,
  headBonkNudgePx: 14,
  zoomieDurationSec: 7.0,
  maxHearts: 3,
} as const;

export type PlatformKind =
  | 'ground'
  | 'stone_wall'
  | 'trellis'
  | 'toadstool'
  | 'flower_pot'
  | 'cellar_floor';

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  oneWay?: boolean;
}

export type BlockKind = 'wicker_crate' | 'cracked_dirt';

export type BlockReward = 'carrots' | 'radish' | 'zoomie' | 'clover_3' | 'none';

export interface BlockDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: BlockKind;
  reward: BlockReward;
  bumpOffset?: number;
  used?: boolean;
  broken?: boolean;
}

export interface CarrotSliceDef {
  id: string;
  x: number;
  y: number;
  collected?: boolean;
}

export interface GoldenCloverDef {
  id: string;
  slotIndex: 0 | 1 | 2;
  x: number;
  y: number;
  hiddenUntilBlockId?: string;
  collected?: boolean;
}

export type EnemyKind = 'beetle' | 'roly_poly';

export interface EnemyDef {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  w: number;
  h: number;
  patrolMinX: number;
  patrolMaxX: number;
  vx: number;
  state: 'walk' | 'squashed' | 'shell_idle' | 'shell_roll' | 'knocked';
  vy?: number;
  timer?: number;
  shellCooldown?: number;
  animPhase?: number;
}

export interface PowerUpEntity {
  id: number;
  kind: 'radish' | 'zoomie';
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  popTimer: number;
  collected?: boolean;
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
  activated: boolean;
  animProgress: number;
}

export interface SunflowerGoalDef {
  x: number;
  baseY: number;
  height: number;
}

export interface RoomData {
  id: RootLootRoomId;
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  pitKillY: number;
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
  id: string;
  code: string;
  name: string;
  parTimeSec: number;
  surface: RoomData;
  cellar: RoomData;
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
  kind: 'dust' | 'sparkle' | 'debris' | 'petal' | 'rainbow' | 'shock';
  rot: number;
  vRot: number;
}

export interface RootLootSummary {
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

export interface RootLootBestRecord {
  bestScore: number;
  bestTimeSec: number | null;
  bestClovers: number;
  collectedCloverIds: string[];
  runsCompleted: number;
}

export interface RootLootRewardPayload {
  scoreEarned: number;
  xpEarned: number;
  carrotsEarned: number;
  goldenCarrotsEarned: number;
  totalScore: number;
  cloversCollected: number;
  secretVaultFound: boolean;
  isNewBest: boolean;
}

export interface RootLootHudSnapshot {
  phase: RootLootPhase;
  stageCode: string;
  stageName: string;
  room: RootLootRoomId;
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
