import { BEDTIME_LEVEL_COUNT, BEDTIME_LEVELS } from './levels';

/** Saved as one digit per level: 1 finished + 2 no extra pod + 4 few moves. "0" is not finished. */
export interface BedtimeSaveState {
  stars: string;
}

export const STAR_FINISHED = 1;
export const STAR_NO_EXTRA_POD = 2;
export const STAR_FEW_MOVES = 4;

/** Room for the chapters still to come */
const MAX_SAVED_LEVELS = 120;

export const createDefaultBedtimeState = (): BedtimeSaveState => ({ stars: '' });

export function normalizeBedtimeState(raw: Partial<BedtimeSaveState> | null | undefined): BedtimeSaveState {
  const stars = typeof raw?.stars === 'string' ? raw.stars : '';
  return { stars: stars.replace(/[^0-7]/g, '0').slice(0, MAX_SAVED_LEVELS) };
}

export const getStars = (state: BedtimeSaveState | undefined, level: number) =>
  Number(state?.stars[level - 1] ?? 0) || 0;

export const countStars = (mask: number) => (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);

/** Keeps every star either save has earned */
export function mergeBedtimeStates(
  a: BedtimeSaveState | undefined,
  b: BedtimeSaveState | undefined,
): BedtimeSaveState {
  const length = Math.max(a?.stars.length ?? 0, b?.stars.length ?? 0);
  let stars = '';
  for (let level = 1; level <= length; level++) stars += getStars(a, level) | getStars(b, level);
  return { stars };
}

/** The first level not finished yet (the last one once everything is done) */
export function getNextLevel(state: BedtimeSaveState | undefined): number {
  for (let level = 1; level <= BEDTIME_LEVEL_COUNT; level++) {
    if (!(getStars(state, level) & STAR_FINISHED)) return level;
  }
  return BEDTIME_LEVEL_COUNT;
}

export const countFinished = (state: BedtimeSaveState | undefined) =>
  BEDTIME_LEVELS.filter((_, i) => getStars(state, i + 1) & STAR_FINISHED).length;

/** Moves allowed for the third star */
export const getMoveGoal = (level: number) => Math.ceil(BEDTIME_LEVELS[level - 1].best * 1.25);

export interface BedtimeResult {
  level: number;
  moves: number;
  usedExtraPod: boolean;
}

export interface BedtimeReward {
  /** All stars this level has now */
  stars: number;
  firstFinish: boolean;
  carrots: number;
  xp: number;
  golden: number;
  furniture: boolean;
}

/** Works out the new save and the reward together, so nothing can be paid twice */
export function scoreResult(
  state: BedtimeSaveState,
  { level, moves, usedExtraPod }: BedtimeResult,
): { state: BedtimeSaveState; reward: BedtimeReward } {
  const before = getStars(state, level);
  const earned =
    STAR_FINISHED | (usedExtraPod ? 0 : STAR_NO_EXTRA_POD) | (moves <= getMoveGoal(level) ? STAR_FEW_MOVES : 0);
  const stars = before | earned;
  const firstFinish = !(before & STAR_FINISHED);
  const bonusStars = countStars(stars & ~before & ~STAR_FINISHED);
  const digits = state.stars.padEnd(level, '0').split('');
  digits[level - 1] = String(stars);
  return {
    state: { stars: digits.join('') },
    reward: {
      stars,
      firstFinish,
      carrots: (firstFinish ? 15 : bonusStars ? 0 : 3) + bonusStars * 5,
      xp: firstFinish ? 25 : 5,
      golden: firstFinish && level % 20 === 0 ? 1 : 0,
      furniture: firstFinish && level % 10 === 0,
    },
  };
}
