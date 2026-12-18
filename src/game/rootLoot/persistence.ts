import {
  RootLootBestRecord,
  RootLootRewardPayload,
  RootLootSummary,
} from './types';

export const ROOT_LOOT_BEST_KEY = 'bunnyburrow_rootloot_best_v1';

const EMPTY_BEST: RootLootBestRecord = {
  bestScore: 0,
  bestTimeSec: null,
  bestClovers: 0,
  collectedCloverIds: [],
  runsCompleted: 0,
};

export function loadRootLootBest(): RootLootBestRecord {
  try {
    const raw = window.localStorage.getItem(ROOT_LOOT_BEST_KEY);
    if (!raw) return { ...EMPTY_BEST, collectedCloverIds: [] };
    const parsed = JSON.parse(raw) as Partial<RootLootBestRecord>;
    return {
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, parsed.bestScore) : 0,
      bestTimeSec:
        typeof parsed.bestTimeSec === 'number' && parsed.bestTimeSec > 0
          ? parsed.bestTimeSec
          : null,
      bestClovers: typeof parsed.bestClovers === 'number' ? Math.max(0, parsed.bestClovers) : 0,
      collectedCloverIds: Array.isArray(parsed.collectedCloverIds)
        ? parsed.collectedCloverIds.filter((s): s is string => typeof s === 'string')
        : [],
      runsCompleted: typeof parsed.runsCompleted === 'number' ? Math.max(0, parsed.runsCompleted) : 0,
    };
  } catch {
    return { ...EMPTY_BEST, collectedCloverIds: [] };
  }
}

export function saveRootLootRun(
  totalScore: number,
  elapsedSec: number,
  collectedIds: string[],
): { record: RootLootBestRecord; isNewBestScore: boolean; isNewBestTime: boolean } {
  const prev = loadRootLootBest();
  const isNewBestScore = totalScore > prev.bestScore;
  const isNewBestTime = prev.bestTimeSec === null || elapsedSec < prev.bestTimeSec;
  const mergedClovers = Array.from(new Set([...prev.collectedCloverIds, ...collectedIds]));

  const next: RootLootBestRecord = {
    bestScore: Math.max(prev.bestScore, totalScore),
    bestTimeSec:
      prev.bestTimeSec === null ? elapsedSec : Math.min(prev.bestTimeSec, elapsedSec),
    bestClovers: Math.max(prev.bestClovers, collectedIds.length),
    collectedCloverIds: mergedClovers,
    runsCompleted: prev.runsCompleted + 1,
  };
  try {
    window.localStorage.setItem(ROOT_LOOT_BEST_KEY, JSON.stringify(next));
  } catch {
    // Ignore quota errors
  }
  return { record: next, isNewBestScore, isNewBestTime };
}

export function buildRootLootReward(summary: RootLootSummary): RootLootRewardPayload {
  const scoreEarned = Math.max(110, Math.round(summary.totalScore * 0.2));
  const xpEarned = Math.max(
    40,
    Math.round(
      55 +
        summary.cloversCollected * 25 +
        (summary.secretVaultFound ? 25 : 0) +
        summary.bestStompChain * 6 +
        Math.round(summary.heightBonus * 0.05),
    ),
  );
  const carrotsEarned = Math.max(
    6,
    Math.round(8 + summary.carrotsCollected * 0.35 + summary.cloversCollected * 4),
  );
  const goldenCarrotsEarned =
    (summary.cloversCollected >= 3 ? 2 : summary.cloversCollected >= 1 ? 1 : 0) +
    (summary.secretVaultFound ? 1 : 0);

  return {
    scoreEarned,
    xpEarned,
    carrotsEarned,
    goldenCarrotsEarned,
    totalScore: summary.totalScore,
    cloversCollected: summary.cloversCollected,
    secretVaultFound: summary.secretVaultFound,
    isNewBest: summary.isNewBestScore,
  };
}
