import { BunnyAppearance } from '../types';

export type HopRunPhase = 'ready' | 'countdown' | 'running' | 'paused' | 'ceremony';

export type HopRunMode = 'championship' | 'endless';

export type HopRunObstacleKind =
  | 'hurdle'
  | 'hay_bale'
  | 'garden_fence'
  | 'crate_stack'
  | 'carrot_cart'
  | 'hedge_wall'
  | 'trophy_banner'
  | 'rolling_wheel'
  | 'mud_patch'
  | 'spring_pad'
  | 'boost_pad';

export type HopRunBiomeId = 'meadow' | 'orchard' | 'sunset' | 'starlight';

export type HopRunThemeId = 'fairground' | 'orchard' | 'starlight';

export const HOP_RUN_BIOME_LABELS: Record<HopRunBiomeId, string> = {
  meadow: 'Cloverfield Meadow',
  orchard: 'Blossom Orchard',
  sunset: 'Golden Harvest',
  starlight: 'Starlight Festival',
};

export const HOP_RUN_BIOME_SEQUENCE: HopRunBiomeId[] = [
  'meadow',
  'orchard',
  'sunset',
  'starlight',
];

export const HOP_RUN_BIOME_SPAN_M = 230;

export function getBiomeForDistance(distanceM: number): HopRunBiomeId {
  const idx = Math.floor(Math.max(0, distanceM) / HOP_RUN_BIOME_SPAN_M) % HOP_RUN_BIOME_SEQUENCE.length;
  return HOP_RUN_BIOME_SEQUENCE[idx];
}

export type HopRunCollectibleKind = 'golden_carrot' | 'ribbon';

export type MedalTier = 'bronze' | 'silver' | 'gold' | 'champion';

export type JudgeMood = 'neutral' | 'happy' | 'cheering' | 'impressed' | 'wince';

export interface HopRunJudgeDef {
  id: 'willow' | 'barnaby' | 'poppy';
  name: string;
  role: string;
  accentHex: string;
  badgeBgHex: string;
  appearance: BunnyAppearance;
}

export interface HopRunJudgeReaction {
  judgeId: HopRunJudgeDef['id'];
  mood: JudgeMood;
  text: string;
  createdAt: number;
}

export interface HopRunJudgeCard {
  judge: HopRunJudgeDef;
  score: number; // 0.0 to 10.0
  quip: string;
  revealed: boolean;
}

export interface HopRunCallout {
  id: number;
  label: string;
  pointsText?: string;
  tone: 'gold' | 'emerald' | 'teal' | 'rose' | 'amber';
  createdAt: number;
}

export interface HopRunObstacleDef {
  id: number;
  kind: HopRunObstacleKind;
  lane: 0 | 1 | 2;
  /** World distance along the track (increases forward from 0) */
  dist: number;
  /** Height of obstacle body for jump-clear checks */
  height: number;
  /** Width in lanes: 1 standard lane */
  halfWidth: number;
  /** Half-depth along the road */
  halfDepth: number;
  /** Whether the player can cleanly jump over it */
  jumpable: boolean;
  /** Whether it slows the runner briefly rather than taking a heart */
  isMud?: boolean;
  /** Whether it launches the bunny high for aerial rewards */
  isSpring?: boolean;
  /** Whether it grants a burst of turbo speed */
  isBoost?: boolean;
  /** For rolling_wheel: side-to-side lateral drift */
  moveAmp?: number;
  moveSpeed?: number;
  movePhase?: number;
  /** Runtime tracking flags */
  cleared?: boolean;
  hit?: boolean;
  nearMissed?: boolean;
  nearMissEligible?: boolean;
}

export interface HopRunCollectibleDef {
  id: number;
  kind: HopRunCollectibleKind;
  lane: 0 | 1 | 2;
  dist: number;
  yOffset: number;
  collected?: boolean;
}

export interface HopRunStats {
  distanceM: number;
  targetDistanceM: number;
  elapsedSec: number;
  score: number;
  basePoints: number;
  cleanJumpCount: number;
  cleanJumpPoints: number;
  closeCallCount: number;
  closeCallPoints: number;
  collectiblesCount: number;
  goldenCarrotsCollected: number;
  ribbonsCollected: number;
  collectiblePoints: number;
  completionBonus: number;
  timeBonus: number;
  stumbles: number;
  mudHits: number;
  maxCombo: number;
  comboUptimeSec: number;
  avgSpeedMps: number;
  finishedCourse: boolean;
}

export interface HopRunBestRecord {
  bestScore: number;
  bestAverageJudge: number;
  bestChampionshipSec: number | null;
  bestEndlessDistanceM: number;
  runsCompleted: number;
  lastMode?: HopRunMode;
  lastStage?: 1 | 2 | 3;
}

export interface HopRunRewardPayload {
  scoreEarned: number;
  xpEarned: number;
  carrotsEarned: number;
  goldenCarrotsEarned: number;
  judgeAverage: number;
  medalTier: MedalTier;
  isNewBest: boolean;
  mode: HopRunMode;
  finishedCourse: boolean;
  rawRunScore: number;
}

export interface HopRunHudSnapshot {
  phase: HopRunPhase;
  mode: HopRunMode;
  countdownNum: number;
  distanceM: number;
  targetDistanceM: number;
  progress: number; // 0..1
  speedMps: number;
  speedPct: number; // 0..1 for speed streak glow
  score: number;
  combo: number;
  multiplier: 1 | 2 | 3 | 5;
  hearts: number;
  maxHearts: number;
  mudTimer: number;
  boostTimer: number;
  biomeId: HopRunBiomeId;
  biomeLabel: string;
  callouts: HopRunCallout[];
  liveReactions: HopRunJudgeReaction[];
  judgeCards: HopRunJudgeCard[];
  revealedJudgeCount: number;
  averageJudgeScore: number;
  medalTier: MedalTier;
  stats: HopRunStats;
  bestRecord: HopRunBestRecord;
  isNewBest: boolean;
  reward: HopRunRewardPayload | null;
  muted: boolean;
}

export const HOP_RUN_LANE_WIDTH = 2.65;
export const HOP_RUN_ROAD_WIDTH = HOP_RUN_LANE_WIDTH * 3 + 0.9;
export const HOP_RUN_CHAMPIONSHIP_DISTANCE = 920; // crisp ~45–55s competition heat
export const HOP_RUN_MAX_HEARTS = 3;

export function laneToX(lane: number): number {
  return (lane - 1) * HOP_RUN_LANE_WIDTH;
}

export function getMultiplierForCombo(combo: number): 1 | 2 | 3 | 5 {
  if (combo >= 14) return 5;
  if (combo >= 8) return 3;
  if (combo >= 3) return 2;
  return 1;
}
