import { BrigadeUpgradeKey } from '../types';

export const BRIGADE_UPGRADE_COSTS: Record<BrigadeUpgradeKey, number[]> = {
  volley: [15, 30, 50, 75, 110], // carrots
  power: [20, 40, 65, 95, 135], // carrots
  recruits: [1, 2, 3, 4, 5], // golden carrots
};

/** Road space: u runs left (-0.74) to right (0.74), z runs from the top (0) to the squad line. */
export const PLAYER_Z = 0.86;
export const MAX_SQUAD = 40;

export type BossKind = 'badger' | 'goose';

/** Bunnies every level gets on top of its own starting number. */
export function getExtraStartingBunnies(recruits: number, sunflowerBonus: boolean): number {
  return Math.max(0, Math.min(5, recruits)) + (sunflowerBonus ? 1 : 0);
}

export interface BrigadeWinSummary {
  firstWin: boolean;
  boatSails: boolean;
  carrots: number;
  xp: number;
  golden: number;
}

/** What a win pays. Replays pay a quarter and no decor. */
export function getLevelReward(level: number, firstWin: boolean) {
  const share = firstWin ? 1 : 0.25;
  return {
    carrots: Math.round((15 + 5 * level) * share),
    xp: Math.round((20 + 5 * level) * share),
    score: firstWin ? 50 * level : 0,
    golden: firstWin && level === 10 ? 3 : 0,
  };
}

export const BOAT_GOLDEN_REWARD = 2;
