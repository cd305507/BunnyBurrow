import { BrigadeUpgradeKey } from '../types';

export const BRIGADE_UPGRADE_COSTS: Record<BrigadeUpgradeKey, number[]> = {
  volley: [15, 30, 50, 75, 110], // carrots
  power: [20, 40, 65, 95, 135], // carrots
  recruits: [1, 2, 3, 4, 5], // golden carrots
};

/** Road space: u runs left (-0.74) to right (0.74), z runs from the top (0) to the squad line. */
export const PLAYER_Z = 0.86;
export const MAX_SQUAD = 40;

export type BossKind = 'badger' | 'goose' | 'snail' | 'owl';

/** 30 worlds of 10 levels. */
export const LEVEL_COUNT = 300;

/** Bunnies every level gets on top of its own starting number. */
export function getExtraStartingBunnies(recruits: number, sunflowerBonus: boolean): number {
  return Math.max(0, Math.min(5, recruits)) + (sunflowerBonus ? 1 : 0);
}

/** Most steps of help a level gives after repeated losses. */
export const MAX_HELP = 6;

/** Nobody should get stuck: from the second loss in a row on a level, each try gets one more step of help. */
export function getHelpSteps(losses: number): number {
  return Math.min(MAX_HELP, Math.max(0, losses - 1));
}

/** Each step of help is 3 more bunnies and critters that are a little weaker. */
export function getHelp(steps: number): { extraBunnies: number; softer: number } {
  return { extraBunnies: Math.min(12, steps * 3), softer: Math.min(0.75, steps * 0.125) };
}

export interface BrigadeWinSummary {
  firstWin: boolean;
  carrots: number;
  xp: number;
  golden: number;
}

/**
 * What a win pays. Replays pay a quarter and no decor.
 * Pay climbs quickly through the first world, then slowly, so 300 levels don't flood the shops.
 */
export function getLevelReward(level: number, firstWin: boolean) {
  const share = firstWin ? 1 : 0.25;
  const early = Math.min(10, level);
  const world = Math.ceil(level / 10);
  const isWorldEnd = level % 10 === 0;
  const golden = level === 10 ? 3 : level === 6 ? 2 : level > 10 && isWorldEnd ? (level % 100 === 0 ? 5 : 2) : 0;
  return {
    carrots: Math.round((15 + 5 * early + 2 * (world - 1)) * share),
    xp: Math.round((20 + 5 * early + 2 * (world - 1)) * share),
    score: firstWin ? 50 * early : 0,
    golden: firstWin ? golden : 0,
    /** Chance of a decor find on the first win. Finishing a world always gives one. */
    decorChance: level <= 10 ? 0.5 : isWorldEnd ? 1 : 0.2,
  };
}
