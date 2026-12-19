// ============================================================================
// Root & Loot — Local Persistence (30-Level Progression, Scores & Clovers)
// ============================================================================

import {
  LevelProgressRecord,
  RootLootBestRecord,
  RootLootRewardPayload,
  RootLootSummary,
} from './types';

export const ROOT_LOOT_BEST_KEY = 'bunnyburrow_root_loot_best_v1';
export const TOTAL_LEVELS_CAP = 30;

const DEFAULT_BEST: RootLootBestRecord = {
  bestScore: 0,
  bestTimeSec: null,
  collectedCloverIds: [],
  clears: 0,
  highestUnlockedLevel: 1,
  lastPlayedLevel: 1,
  levelRecords: {},
};

export function loadRootLootBest(): RootLootBestRecord {
  try {
    const raw = window.localStorage.getItem(ROOT_LOOT_BEST_KEY);
    if (!raw) return { ...DEFAULT_BEST, collectedCloverIds: [], levelRecords: {} };
    const parsed = JSON.parse(raw) as Partial<RootLootBestRecord>;
    const legacyClears = Math.max(0, Math.floor(Number(parsed.clears) || 0));
    const collectedCloverIds = Array.isArray(parsed.collectedCloverIds)
      ? parsed.collectedCloverIds.filter((x): x is string => typeof x === 'string')
      : [];

    const levelRecords: Record<number, LevelProgressRecord> = {};
    if (parsed.levelRecords && typeof parsed.levelRecords === 'object') {
      for (const [k, v] of Object.entries(parsed.levelRecords)) {
        const idx = Math.floor(Number(k));
        if (idx >= 1 && idx <= TOTAL_LEVELS_CAP && v && typeof v === 'object') {
          levelRecords[idx] = {
            bestScore: Math.max(0, Math.floor(Number(v.bestScore) || 0)),
            bestTimeSec:
              typeof v.bestTimeSec === 'number' && Number.isFinite(v.bestTimeSec) && v.bestTimeSec > 0
                ? v.bestTimeSec
                : null,
            bestClovers: Math.min(3, Math.max(0, Math.floor(Number(v.bestClovers) || 0))),
            cleared: Boolean(v.cleared),
          };
        }
      }
    } else if (legacyClears > 0) {
      levelRecords[1] = {
        bestScore: Math.max(0, Math.floor(Number(parsed.bestScore) || 0)),
        bestTimeSec:
          typeof parsed.bestTimeSec === 'number' && parsed.bestTimeSec > 0
            ? parsed.bestTimeSec
            : null,
        bestClovers: Math.min(3, collectedCloverIds.length),
        cleared: true,
      };
    }

    const fallbackUnlocked = legacyClears > 0 ? 2 : 1;
    const highestUnlockedLevel = Math.min(
      TOTAL_LEVELS_CAP,
      Math.max(fallbackUnlocked, Math.floor(Number(parsed.highestUnlockedLevel) || fallbackUnlocked)),
    );
    const lastPlayedLevel = Math.min(
      highestUnlockedLevel,
      Math.max(1, Math.floor(Number(parsed.lastPlayedLevel) || 1)),
    );

    return {
      bestScore: Math.max(0, Math.floor(Number(parsed.bestScore) || 0)),
      bestTimeSec:
        typeof parsed.bestTimeSec === 'number' && Number.isFinite(parsed.bestTimeSec) && parsed.bestTimeSec > 0
          ? parsed.bestTimeSec
          : null,
      collectedCloverIds,
      clears: legacyClears,
      highestUnlockedLevel,
      lastPlayedLevel,
      levelRecords,
    };
  } catch {
    return { ...DEFAULT_BEST, collectedCloverIds: [], levelRecords: {} };
  }
}

export function saveRootLootBest(record: RootLootBestRecord): void {
  try {
    window.localStorage.setItem(ROOT_LOOT_BEST_KEY, JSON.stringify(record));
  } catch {
    // Ignore storage quota errors
  }
}

export function saveRootLootRun(
  totalScore: number,
  elapsedSec: number,
  cloverIds: string[],
  levelIndex = 1,
): {
  record: RootLootBestRecord;
  isNewBestScore: boolean;
  isNewBestTime: boolean;
} {
  const prev = loadRootLootBest();
  const lvl = Math.min(TOTAL_LEVELS_CAP, Math.max(1, Math.floor(levelIndex)));
  const prevLvl = prev.levelRecords[lvl] ?? {
    bestScore: 0,
    bestTimeSec: null,
    bestClovers: 0,
    cleared: false,
  };

  const isNewBestScore = totalScore > prevLvl.bestScore;
  const isNewBestTime = prevLvl.bestTimeSec === null || elapsedSec < prevLvl.bestTimeSec;

  const mergedClovers = Array.from(new Set([...prev.collectedCloverIds, ...cloverIds]));
  const nextLevelRecords: Record<number, LevelProgressRecord> = {
    ...prev.levelRecords,
    [lvl]: {
      bestScore: Math.max(prevLvl.bestScore, totalScore),
      bestTimeSec: isNewBestTime ? elapsedSec : prevLvl.bestTimeSec,
      bestClovers: Math.max(prevLvl.bestClovers, Math.min(3, cloverIds.length)),
      cleared: true,
    },
  };

  const next: RootLootBestRecord = {
    bestScore: Math.max(prev.bestScore, totalScore),
    bestTimeSec:
      prev.bestTimeSec === null ? elapsedSec : Math.min(prev.bestTimeSec, elapsedSec),
    collectedCloverIds: mergedClovers,
    clears: prev.clears + 1,
    highestUnlockedLevel: Math.min(
      TOTAL_LEVELS_CAP,
      Math.max(prev.highestUnlockedLevel, lvl + 1),
    ),
    lastPlayedLevel: lvl,
    levelRecords: nextLevelRecords,
  };
  saveRootLootBest(next);
  return { record: next, isNewBestScore, isNewBestTime };
}

export function buildRootLootReward(summary: RootLootSummary): RootLootRewardPayload {
  const worldScale = 1 + Math.floor((summary.levelIndex - 1) / 5) * 0.14;
  const scoreEarned = Math.round(Math.max(220, summary.totalScore * 0.18 * worldScale));
  const xpEarned = Math.round(
    (65 +
      summary.cloversCollected * 24 +
      (summary.secretVaultFound ? 30 : 0) +
      Math.min(45, Math.floor(summary.carrotsCollected * 0.8))) *
      worldScale,
  );
  const carrotsEarned = Math.max(4, Math.min(28, Math.round(summary.carrotsCollected * 0.35) + 4));
  const goldenCarrotsEarned =
    (summary.cloversCollected >= 3 ? 2 : summary.cloversCollected >= 1 ? 1 : 0) +
    (summary.levelIndex % 5 === 0 ? 1 : 0);

  return {
    totalScore: summary.totalScore,
    scoreEarned,
    xpEarned,
    carrotsEarned,
    goldenCarrotsEarned,
    cloversCollected: summary.cloversCollected,
    secretVaultFound: summary.secretVaultFound,
    isNewBest: summary.isNewBestScore,
  };
}
