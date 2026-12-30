import { LEVEL_COUNT as BRIGADE_LEVEL_COUNT } from './brigade/types';
import { mergeBedtimeStates, normalizeBedtimeState } from './burrowBedtime/progress';
import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BurrowRoomId,
  CloudSaveSlotMeta,
  FishSpeciesRecord,
  FreeDecorPlacement,
  FurColorId,
  LeaderboardEntry,
  SaveData,
  getLevelInfo,
  getMinXpForLevel,
} from './types';
import { createDefaultSave, normalizeCarUpgrades, normalizeSaveData } from './storage';

export const MAX_CLOUD_SLOTS = 5;
export const LEADERBOARD_LIMIT = 25;
export const LEADERBOARD_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

const ALLOWED_USER_DOC_KEYS = new Set([
  'uid',
  'email',
  'displayName',
  'photoURL',
  'activeSlotId',
  'lastUpdated',
  'saveData',
  'slots',
  'createdAt',
  'updatedAt',
]);

export interface UserCloudDocMeta {
  loaded: boolean;
  docExists: boolean;
  hasCreatedAt: boolean;
  createdAtValue: Timestamp | null;
  hasUid: boolean;
  legacyFieldNames: string[];
  existingKeys: string[];
  createdAtType: string;
}

export const INITIAL_USER_DOC_META: UserCloudDocMeta = {
  loaded: false,
  docExists: false,
  hasCreatedAt: false,
  createdAtValue: null,
  hasUid: false,
  legacyFieldNames: [],
  existingKeys: [],
  createdAtType: 'none',
};

function isFirestoreTimestamp(val: unknown): val is Timestamp {
  if (val instanceof Timestamp) return true;
  return (
    Boolean(val) &&
    typeof val === 'object' &&
    typeof (val as { seconds?: unknown }).seconds === 'number' &&
    typeof (val as { nanoseconds?: unknown }).nanoseconds === 'number' &&
    typeof (val as { toDate?: unknown }).toDate === 'function'
  );
}

export interface LoadedUserCloudState {
  meta: UserCloudDocMeta;
  activeSlotId: string;
  lastUpdated: number;
  activeSave: SaveData | null;
  slots: CloudSaveSlotMeta[];
  migratedFromLegacy: boolean;
}

// ---------------------------------------------------------------------------
// In-Memory Session Caches (eliminate redundant reads on tab/modal switches)
// ---------------------------------------------------------------------------
let leaderboardCache: { entries: LeaderboardEntry[]; fetchedAt: number } | null = null;
const leaderboardUserMetaCache = new Map<
  string,
  { exists: boolean; hasCreatedAt: boolean; bestScore: number; bestLevel: number }
>();

export function clearCloudSyncSessionCache(): void {
  leaderboardCache = null;
  leaderboardUserMetaCache.clear();
}

export function getCachedLeaderboard(): { entries: LeaderboardEntry[]; fetchedAt: number } | null {
  return leaderboardCache;
}

export function describeSyncError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  let innerError = raw;
  let branchTag = '';

  if (raw.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as {
        error?: string;
        operationType?: string;
        details?: { writeBranch?: string };
      };
      if (typeof parsed.error === 'string' && parsed.error.length > 0) {
        innerError = parsed.error;
      }
      const branch = parsed.details?.writeBranch || parsed.operationType || '';
      if (branch) branchTag = ` · ${branch}`;
    } catch {
      // Non-JSON error string
    }
  }

  const lower = innerError.toLowerCase();
  if (lower.includes('quota') || lower.includes('resource-exhausted') || lower.includes('resource_exhausted')) {
    return `Daily cloud quota reached — your progress is safely saved on this device until midnight PT. (resource-exhausted${branchTag})`;
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return `Cloud permission check failed — tap Sync Now to refresh and retry. (permission-denied${branchTag})`;
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network') || lower.includes('failed to fetch')) {
    return `Offline right now — progress is saved locally and will sync when back online. (offline${branchTag})`;
  }
  if (lower.includes('unauthenticated') || lower.includes('auth')) {
    return `Google session expired — sign out and sign back in to resume cloud sync. (auth${branchTag})`;
  }
  if (lower.includes('invalid-argument') || lower.includes('exceeds the maximum allowed size')) {
    return `Save payload rejected by cloud — tap Sync Now to retry. (invalid-argument${branchTag})`;
  }
  const shortReason = innerError.replace(/\s+/g, ' ').trim().slice(0, 64);
  return `Could not reach cloud save — progress is safe locally. (${shortReason || 'unknown'}${branchTag})`;
}

function unionStringLists(a: string[] | undefined, b: string[] | undefined, maxLen: number): string[] {
  const set = new Set<string>();
  if (Array.isArray(a)) {
    for (const item of a) {
      if (typeof item === 'string' && set.size < maxLen) set.add(item);
    }
  }
  if (Array.isArray(b)) {
    for (const item of b) {
      if (typeof item === 'string' && set.size < maxLen) set.add(item);
    }
  }
  return Array.from(set);
}

function computeProgressRank(save: SaveData): {
  level: number;
  xp: number;
  score: number;
  unlockWeight: number;
  lastSavedAt: number;
} {
  const babies = save.rescuedBabies?.length ?? 0;
  const level = getLevelInfo(save.xp || 0, babies).level;
  const projectSum = Object.values(save.projectLevels ?? {}).reduce((acc, v) => acc + (v || 0), 0);
  const carUpgradeSum = Object.values(save.carUpgrades ?? {}).reduce((acc, v) => acc + Math.max(0, (v || 1) - 1), 0);
  const fishSpeciesCount = Object.keys(save.fishing?.records ?? {}).length;
  const unlockWeight =
    babies * 10 +
    (save.completedQuests?.length ?? 0) * 5 +
    (save.discoveredLandmarks?.length ?? 0) * 3 +
    (save.builtProjects?.length ?? 0) * 6 +
    projectSum * 4 +
    carUpgradeSum * 4 +
    fishSpeciesCount * 5 +
    (save.openedLandChests?.length ?? 0) * 3 +
    (save.unlockedCostumes?.length ?? 0) * 2;
  return {
    level,
    xp: Math.max(0, Math.round(save.xp || 0)),
    score: Math.max(0, Math.round(save.score || 0)),
    unlockWeight,
    lastSavedAt: save.lastSavedAt || 0,
  };
}

function compareProgressRank(
  a: ReturnType<typeof computeProgressRank>,
  b: ReturnType<typeof computeProgressRank>,
): number {
  if (a.level !== b.level) return a.level - b.level;
  if (a.xp !== b.xp) return a.xp - b.xp;
  if (a.score !== b.score) return a.score - b.score;
  if (a.unlockWeight !== b.unlockWeight) return a.unlockWeight - b.unlockWeight;
  return a.lastSavedAt - b.lastSavedAt;
}

export interface ReconciledSaveResult {
  merged: SaveData;
  shouldApplyLocally: boolean;
  shouldPushToCloud: boolean;
  cloudWasAhead: boolean;
  localWasAhead: boolean;
}

/**
 * Progress-preserving cross-device reconciliation for the same save slot.
 * NEVER lets a lower-level / lower-XP device overwrite a higher-level device,
 * and unions all permanent unlocks, fish records, rescued bunnies, quests, and upgrades.
 */
export function reconcileSameSlotSaves(localRaw: SaveData, cloudRaw: SaveData): ReconciledSaveResult {
  const local = normalizeSaveData(localRaw);
  const cloud = normalizeSaveData(cloudRaw);

  const localRank = computeProgressRank(local);
  const cloudRank = computeProgressRank(cloud);
  const cmp = compareProgressRank(localRank, cloudRank);

  // Higher-progression save wins mutable fields (position, active order, wallet, garden patches)
  const localWinsBase = cmp > 0 || (cmp === 0 && (local.lastSavedAt || 0) >= (cloud.lastSavedAt || 0));
  const primary = localWinsBase ? local : cloud;
  const secondary = localWinsBase ? cloud : local;

  const mergedRescuedBabies = unionStringLists(primary.rescuedBabies, secondary.rescuedBabies, 60);
  const highestSavedLevel = Math.max(local.level || 1, cloud.level || 1);
  const mergedXp = Math.max(local.xp || 0, cloud.xp || 0, getMinXpForLevel(highestSavedLevel));
  const mergedScore = Math.max(local.score || 0, cloud.score || 0);
  const mergedLevel = getLevelInfo(mergedXp, mergedRescuedBabies.length).level;

  const mergedBuiltProjects = unionStringLists(
    primary.builtProjects,
    secondary.builtProjects,
    20,
  ) as SaveData['builtProjects'];

  const mergedProjectLevels: Record<string, number> = {};
  for (const key of new Set([
    ...Object.keys(primary.projectLevels ?? {}),
    ...Object.keys(secondary.projectLevels ?? {}),
    ...mergedBuiltProjects,
  ])) {
    const a = primary.projectLevels?.[key] ?? (primary.builtProjects.includes(key as SaveData['builtProjects'][number]) ? 1 : 0);
    const b = secondary.projectLevels?.[key] ?? (secondary.builtProjects.includes(key as SaveData['builtProjects'][number]) ? 1 : 0);
    const best = Math.max(a, b);
    if (best > 0) mergedProjectLevels[key] = Math.min(20, best);
  }

  const carA = normalizeCarUpgrades(local.carUpgrades);
  const carB = normalizeCarUpgrades(cloud.carUpgrades);
  const mergedCarUpgrades = normalizeCarUpgrades({
    carrot_roadster: Math.max(carA.carrot_roadster, carB.carrot_roadster),
    acorn_buggy: Math.max(carA.acorn_buggy, carB.acorn_buggy),
    strawberry_coupe: Math.max(carA.strawberry_coupe, carB.strawberry_coupe),
    toadstool_van: Math.max(carA.toadstool_van, carB.toadstool_van),
    clover_kart: Math.max(carA.clover_kart, carB.clover_kart),
    pumpkin_cruiser: Math.max(carA.pumpkin_cruiser, carB.pumpkin_cruiser),
  });

  const mergedBestTrialTimes: Record<string, number> = { ...(primary.bestTrialTimes ?? {}) };
  for (const [k, v] of Object.entries(secondary.bestTrialTimes ?? {})) {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      const existing = mergedBestTrialTimes[k];
      if (existing === undefined || v < existing) {
        mergedBestTrialTimes[k] = v;
      }
    }
  }

  const mergedFishRecords: Record<string, FishSpeciesRecord> = {};
  for (const speciesId of new Set([
    ...Object.keys(primary.fishing?.records ?? {}),
    ...Object.keys(secondary.fishing?.records ?? {}),
  ])) {
    const a = primary.fishing?.records?.[speciesId];
    const b = secondary.fishing?.records?.[speciesId];
    if (a && b) {
      const firstA = a.firstCaughtAt > 0 ? a.firstCaughtAt : Number.MAX_SAFE_INTEGER;
      const firstB = b.firstCaughtAt > 0 ? b.firstCaughtAt : Number.MAX_SAFE_INTEGER;
      const bestFirst = Math.min(firstA, firstB);
      mergedFishRecords[speciesId] = {
        count: Math.max(a.count || 0, b.count || 0),
        bestSizeCm: Math.max(a.bestSizeCm || 0, b.bestSizeCm || 0),
        firstCaughtAt: bestFirst === Number.MAX_SAFE_INTEGER ? 0 : bestFirst,
      };
    } else if (a || b) {
      mergedFishRecords[speciesId] = { ...(a ?? b)! };
    }
  }

  const raceTimeA = primary.boating?.bestRiverRaceTime;
  const raceTimeB = secondary.boating?.bestRiverRaceTime;
  const secondaryRaceBetter =
    typeof raceTimeB === 'number' &&
    Number.isFinite(raceTimeB) &&
    (raceTimeA === null || raceTimeA === undefined || raceTimeB < raceTimeA);

  // Room layouts & mutable decor preferences come from the save with the newest lastSavedAt.
  // Item upgrade tiers keep the highest level unlocked across either save.
  const newestDecorSave = (local.lastSavedAt || 0) >= (cloud.lastSavedAt || 0) ? local : cloud;
  const olderDecorSave = newestDecorSave === local ? cloud : local;

  const mergedFreePlacements: Partial<Record<BurrowRoomId, FreeDecorPlacement[]>> = {};
  for (const [roomKey, list] of Object.entries(newestDecorSave.decor?.freePlacements ?? {})) {
    if (Array.isArray(list)) {
      mergedFreePlacements[roomKey as BurrowRoomId] = list.map((p) => ({ ...p }));
    }
  }

  const mergedDecorUpgrades: Record<string, number> = {};
  for (const key of new Set([
    ...Object.keys(local.decor?.upgrades ?? {}),
    ...Object.keys(cloud.decor?.upgrades ?? {}),
  ])) {
    const best = Math.max(
      local.decor?.upgrades?.[key] ?? 0,
      cloud.decor?.upgrades?.[key] ?? 0,
    );
    if (best > 0) mergedDecorUpgrades[key] = Math.min(2, Math.round(best));
  }

  const mergedChestRefillAt: Record<string, number> = {};
  for (const key of new Set([
    ...Object.keys(local.decor?.chestRefillAt ?? {}),
    ...Object.keys(cloud.decor?.chestRefillAt ?? {}),
  ])) {
    const best = Math.max(
      local.decor?.chestRefillAt?.[key] ?? 0,
      cloud.decor?.chestRefillAt?.[key] ?? 0,
    );
    if (best > 0) mergedChestRefillAt[key] = Math.round(best);
  }

  const mergedStoredCounts: Record<string, number> = {};
  for (const [k, v] of Object.entries(newestDecorSave.decor?.storedCounts ?? {})) {
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      mergedStoredCounts[k] = Math.min(999, Math.round(v));
    }
  }
  const newestOwnedSet = new Set(newestDecorSave.decor?.ownedItemIds ?? []);
  for (const [k, v] of Object.entries(olderDecorSave.decor?.storedCounts ?? {})) {
    if (!newestOwnedSet.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      mergedStoredCounts[k] = Math.min(999, Math.round(v));
    }
  }

  const mergedSave: SaveData = normalizeSaveData({
    ...primary,
    slotId: cloud.slotId || local.slotId || 'slot_main',
    slotName:
      primary.slotName && primary.slotName !== 'Main Adventure'
        ? primary.slotName
        : secondary.slotName || primary.slotName,
    xp: mergedXp,
    level: mergedLevel,
    score: mergedScore,
    ordersCompleted: Math.max(local.ordersCompleted || 0, cloud.ordersCompleted || 0),
    trialsCompleted: Math.max(local.trialsCompleted || 0, cloud.trialsCompleted || 0),
    brigadeBestScore: Math.max(local.brigadeBestScore || 0, cloud.brigadeBestScore || 0),
    hideAndSeekWins: Math.max(local.hideAndSeekWins || 0, cloud.hideAndSeekWins || 0),
    eventsCompleted: Math.max(local.eventsCompleted || 0, cloud.eventsCompleted || 0),
    discoveredLandmarks: unionStringLists(primary.discoveredLandmarks, secondary.discoveredLandmarks, 80),
    completedQuests: unionStringLists(primary.completedQuests, secondary.completedQuests, 100),
    befriendedNpcs: unionStringLists(primary.befriendedNpcs, secondary.befriendedNpcs, 30),
    rescuedBabies: mergedRescuedBabies,
    unlockedCostumes: unionStringLists(primary.unlockedCostumes, secondary.unlockedCostumes, 80),
    builtProjects: mergedBuiltProjects,
    projectLevels: mergedProjectLevels,
    openedLandChests: unionStringLists(primary.openedLandChests, secondary.openedLandChests, 50),
    bouncedMushrooms: unionStringLists(primary.bouncedMushrooms, secondary.bouncedMushrooms, 100),
    exploredCells: unionStringLists(primary.exploredCells, secondary.exploredCells, 1500),
    bestTrialTimes: mergedBestTrialTimes,
    carUpgrades: mergedCarUpgrades,
    brigadeUpgrades: {
      volley: Math.max(local.brigadeUpgrades?.volley ?? 0, cloud.brigadeUpgrades?.volley ?? 0),
      power: Math.max(local.brigadeUpgrades?.power ?? 0, cloud.brigadeUpgrades?.power ?? 0),
      recruits: Math.max(local.brigadeUpgrades?.recruits ?? 0, cloud.brigadeUpgrades?.recruits ?? 0),
      roadCleared: Math.max(local.brigadeUpgrades?.roadCleared ?? 0, cloud.brigadeUpgrades?.roadCleared ?? 0),
    },
    garden: {
      ...primary.garden,
      unlockedPatches: Math.max(local.garden?.unlockedPatches ?? 6, cloud.garden?.unlockedPatches ?? 6),
      totalHarvests: Math.max(local.garden?.totalHarvests ?? 0, cloud.garden?.totalHarvests ?? 0),
      giantHarvests: Math.max(local.garden?.giantHarvests ?? 0, cloud.garden?.giantHarvests ?? 0),
      plantedFirstCarrot: Boolean(local.garden?.plantedFirstCarrot || cloud.garden?.plantedFirstCarrot),
    },
    boating: {
      ...primary.boating,
      unlockedBoats: unionStringLists(
        primary.boating?.unlockedBoats,
        secondary.boating?.unlockedBoats,
        8,
      ) as SaveData['boating']['unlockedBoats'],
      unlockedPaints: unionStringLists(
        primary.boating?.unlockedPaints,
        secondary.boating?.unlockedPaints,
        12,
      ) as SaveData['boating']['unlockedPaints'],
      unlockedFlags: unionStringLists(
        primary.boating?.unlockedFlags,
        secondary.boating?.unlockedFlags,
        12,
      ) as SaveData['boating']['unlockedFlags'],
      unlockedDecors: unionStringLists(
        primary.boating?.unlockedDecors,
        secondary.boating?.unlockedDecors,
        10,
      ) as SaveData['boating']['unlockedDecors'],
      completedRingTrails: unionStringLists(
        primary.boating?.completedRingTrails,
        secondary.boating?.completedRingTrails,
        16,
      ),
      openedChests: unionStringLists(primary.boating?.openedChests, secondary.boating?.openedChests, 16),
      completedRiverQuests: unionStringLists(
        primary.boating?.completedRiverQuests,
        secondary.boating?.completedRiverQuests,
        16,
      ),
      bestRiverRaceTime: secondaryRaceBetter ? raceTimeB : (raceTimeA ?? null),
      bestRiverRaceGhost: secondaryRaceBetter
        ? (secondary.boating?.bestRiverRaceGhost ?? [])
        : (primary.boating?.bestRiverRaceGhost ?? []),
      islandBabyRescued: Boolean(local.boating?.islandBabyRescued || cloud.boating?.islandBabyRescued),
    },
    fishing: {
      ...primary.fishing,
      hasRod: Boolean(local.fishing?.hasRod || cloud.fishing?.hasRod),
      unlockedRods: unionStringLists(
        primary.fishing?.unlockedRods,
        secondary.fishing?.unlockedRods,
        8,
      ) as SaveData['fishing']['unlockedRods'],
      records: mergedFishRecords,
      totalCaught: Math.max(local.fishing?.totalCaught ?? 0, cloud.fishing?.totalCaught ?? 0),
      totalReleased: Math.max(local.fishing?.totalReleased ?? 0, cloud.fishing?.totalReleased ?? 0),
      hotspotCatches: Math.max(local.fishing?.hotspotCatches ?? 0, cloud.fishing?.hotspotCatches ?? 0),
      completedGoals: unionStringLists(primary.fishing?.completedGoals, secondary.fishing?.completedGoals, 24),
      tutorialSeen: Boolean(local.fishing?.tutorialSeen || cloud.fishing?.tutorialSeen),
    },
    bedtime: mergeBedtimeStates(local.bedtime, cloud.bedtime),
    lodge: (() => {
      const mergedHuntCarrots = unionStringLists(
        primary.lodge?.huntCarrots,
        secondary.lodge?.huntCarrots,
        12,
      ) as SaveData['lodge']['huntCarrots'];
      const mergedCellar = Boolean(
        local.lodge?.cellarGoldenCarrotFound ||
          cloud.lodge?.cellarGoldenCarrotFound ||
          mergedHuntCarrots.includes('cellar'),
      );
      if (mergedCellar && !mergedHuntCarrots.includes('cellar')) {
        mergedHuntCarrots.push('cellar');
      }
      return {
        foundKeepsakes: unionStringLists(
          primary.lodge?.foundKeepsakes,
          secondary.lodge?.foundKeepsakes,
          12,
        ) as SaveData['lodge']['foundKeepsakes'],
        spotCooldowns: {
          ...(secondary.lodge?.spotCooldowns ?? {}),
          ...(primary.lodge?.spotCooldowns ?? {}),
        },
        cellarGoldenCarrotFound: mergedCellar,
        huntCarrots: mergedHuntCarrots,
        litLanterns: unionStringLists(
          primary.lodge?.litLanterns,
          secondary.lodge?.litLanterns,
          8,
        ),
        foundSlippers: unionStringLists(
          primary.lodge?.foundSlippers,
          secondary.lodge?.foundSlippers,
          8,
        ),
        roomTreasures: (() => {
          const mergedTreasures: Record<string, string[]> = {};
          const keys = new Set<string>([
            ...Object.keys(primary.lodge?.roomTreasures ?? {}),
            ...Object.keys(secondary.lodge?.roomTreasures ?? {}),
          ]);
          for (const roomId of keys) {
            const list = unionStringLists(
              primary.lodge?.roomTreasures?.[roomId],
              secondary.lodge?.roomTreasures?.[roomId],
              12,
            );
            if (list.length > 0) mergedTreasures[roomId] = list;
          }
          return mergedTreasures;
        })(),
        completedRoomChallenges: unionStringLists(
          primary.lodge?.completedRoomChallenges,
          secondary.lodge?.completedRoomChallenges,
          16,
        ),
        discoveredRooms: unionStringLists(
          primary.lodge?.discoveredRooms,
          secondary.lodge?.discoveredRooms,
          16,
        ),
      };
    })(),
    burrow: {
      dugRooms: unionStringLists(
        primary.burrow?.dugRooms,
        secondary.burrow?.dugRooms,
        12,
      ) as SaveData['burrow']['dugRooms'],
    },
    decor: {
      ownedItemIds: unionStringLists(
        primary.decor?.ownedItemIds,
        secondary.decor?.ownedItemIds,
        240,
      ),
      placements: {
        ...(newestDecorSave.decor?.placements ?? {}),
      },
      freePlacements: mergedFreePlacements,
      storedCounts: mergedStoredCounts,
      upgrades: mergedDecorUpgrades,
      findsWithoutSilly: newestDecorSave.decor?.findsWithoutSilly ?? 0,
      chestRefillAt: mergedChestRefillAt,
      snapEnabled: newestDecorSave.decor?.snapEnabled ?? true,
      roomWallpapers: {
        ...(newestDecorSave.decor?.roomWallpapers ?? {}),
      },
      roomFloorings: {
        ...(newestDecorSave.decor?.roomFloorings ?? {}),
      },
      lodgeKeepsakes: unionStringLists(
        primary.decor?.lodgeKeepsakes,
        secondary.decor?.lodgeKeepsakes,
        24,
      ),
      claimedSetBonuses: unionStringLists(
        primary.decor?.claimedSetBonuses,
        secondary.decor?.claimedSetBonuses,
        8,
      ) as SaveData['decor']['claimedSetBonuses'],
    },
    lastSavedAt: Math.max(local.lastSavedAt || 0, cloud.lastSavedAt || 0, Date.now()),
  });

  const mergedRank = computeProgressRank(mergedSave);

  const cloudWasAhead = compareProgressRank(cloudRank, localRank) > 0;
  const localWasAhead = compareProgressRank(localRank, cloudRank) > 0;

  const mergedDecorJson = JSON.stringify(mergedSave.decor);
  const decorDiffersFromLocal = mergedDecorJson !== JSON.stringify(local.decor);
  const decorDiffersFromCloud = mergedDecorJson !== JSON.stringify(cloud.decor);

  const mergedLodgeJson = JSON.stringify(mergedSave.lodge);
  const lodgeDiffersFromLocal = mergedLodgeJson !== JSON.stringify(local.lodge);
  const lodgeDiffersFromCloud = mergedLodgeJson !== JSON.stringify(cloud.lodge);

  const mergedImprovedOverLocal =
    cloudWasAhead ||
    mergedRank.level > localRank.level ||
    mergedRank.xp > localRank.xp ||
    mergedRank.score > localRank.score ||
    mergedRank.unlockWeight > localRank.unlockWeight ||
    mergedSave.slotId !== local.slotId ||
    decorDiffersFromLocal ||
    lodgeDiffersFromLocal ||
    mergedSave.bedtime.stars !== (local.bedtime?.stars ?? '') ||
    (!localWinsBase && (cloud.lastSavedAt || 0) > (local.lastSavedAt || 0) + 1500);

  const mergedImprovedOverCloud =
    localWasAhead ||
    mergedRank.level > cloudRank.level ||
    mergedRank.xp > cloudRank.xp ||
    mergedRank.score > cloudRank.score ||
    mergedRank.unlockWeight > cloudRank.unlockWeight ||
    decorDiffersFromCloud ||
    lodgeDiffersFromCloud ||
    mergedSave.bedtime.stars !== (cloud.bedtime?.stars ?? '') ||
    (localWinsBase && (local.lastSavedAt || 0) > (cloud.lastSavedAt || 0) + 1500);

  return {
    merged: mergedSave,
    shouldApplyLocally: mergedImprovedOverLocal,
    shouldPushToCloud: mergedImprovedOverCloud,
    cloudWasAhead,
    localWasAhead,
  };
}

function sanitizeId(raw: string, fallback = 'slot_main'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned.length > 0 ? cleaned : fallback;
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  const s = typeof val === 'string' ? val.trim() : '';
  const result = s.length > 0 ? s : fallback;
  return result.slice(0, maxLen);
}

function maskEmailHandle(email: string | null | undefined): string {
  if (!email) return '@bunny';
  const [local] = email.split('@');
  const clean = (local || 'bunny').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24);
  return `@${clean || 'bunny'}`;
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    const secs = Number((val as { seconds?: unknown }).seconds);
    if (Number.isFinite(secs)) return secs * 1000;
  }
  return 0;
}

function sanitizeActiveOrder(order: SaveData['activeOrder']): Record<string, unknown> {
  if (!order || typeof order !== 'object') return {};
  const cleanCost: Record<string, number> = {};
  if (order.cost && typeof order.cost === 'object') {
    for (const [k, v] of Object.entries(order.cost)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        cleanCost[k] = Math.round(v);
      }
    }
  }
  return {
    id: clampString(order.id, 'order_0', 48),
    seedIndex: Math.max(0, Math.round(order.seedIndex || 0)),
    title: clampString(order.title, 'Village Order', 64),
    requester: clampString(order.requester, 'Villager', 48),
    cost: cleanCost,
    xpReward: Math.max(0, Math.round(order.xpReward || 0)),
    scoreReward: Math.max(0, Math.round(order.scoreReward || 0)),
  };
}

function sanitizeBestTrialTimes(times: SaveData['bestTrialTimes']): Record<string, number> {
  const out: Record<string, number> = {};
  if (!times || typeof times !== 'object') return out;
  let count = 0;
  for (const [k, v] of Object.entries(times)) {
    if (count >= 20) break;
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
      out[k.slice(0, 48)] = Number(v.toFixed(2));
      count++;
    }
  }
  return out;
}

function sanitizeProjectLevels(levels: SaveData['projectLevels']): Record<string, number> {
  const out: Record<string, number> = {};
  if (!levels || typeof levels !== 'object') return out;
  let count = 0;
  for (const [k, v] of Object.entries(levels)) {
    if (count >= 20) break;
    if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
      out[k.slice(0, 48)] = Math.min(20, Math.round(v));
      count++;
    }
  }
  return out;
}

function sanitizeFishing(fishing: SaveData['fishing']): Record<string, unknown> {
  const records: Record<string, { count: number; bestSizeCm: number; firstCaughtAt: number }> = {};
  if (fishing?.records && typeof fishing.records === 'object') {
    let count = 0;
    for (const [speciesId, rec] of Object.entries(fishing.records)) {
      if (count >= 40) break;
      if (rec && typeof rec === 'object') {
        records[speciesId.slice(0, 40)] = {
          count: Math.max(0, Math.round(rec.count || 0)),
          bestSizeCm: Math.max(0, Math.round(rec.bestSizeCm || 0)),
          firstCaughtAt: Math.max(0, Math.round(rec.firstCaughtAt || 0)),
        };
        count++;
      }
    }
  }
  return {
    hasRod: Boolean(fishing?.hasRod),
    unlockedRods: (fishing?.unlockedRods ?? []).slice(0, 8),
    equippedRod: clampString(fishing?.equippedRod, 'twig_rod', 24),
    baitCounts: {
      clover_crumb: Math.max(0, Math.round(fishing?.baitCounts?.clover_crumb ?? 0)),
      berry_lure: Math.max(0, Math.round(fishing?.baitCounts?.berry_lure ?? 0)),
      starlight_spinner: Math.max(0, Math.round(fishing?.baitCounts?.starlight_spinner ?? 0)),
    },
    selectedBait: clampString(fishing?.selectedBait, 'none', 24),
    records,
    totalCaught: Math.max(0, Math.round(fishing?.totalCaught ?? 0)),
    totalReleased: Math.max(0, Math.round(fishing?.totalReleased ?? 0)),
    hotspotCatches: Math.max(0, Math.round(fishing?.hotspotCatches ?? 0)),
    completedGoals: (fishing?.completedGoals ?? []).slice(0, 24),
    tutorialSeen: Boolean(fishing?.tutorialSeen),
  };
}

function safeInt(val: unknown, min: number, max: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

function safeFloat(val: unknown, fallback: number, digits: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Number(val.toFixed(digits));
}

function safeStringList(val: unknown, maxLen: number): string[] {
  if (!Array.isArray(val)) return [];
  const out: string[] = [];
  for (let i = 0; i < val.length && out.length < maxLen; i++) {
    if (typeof val[i] === 'string') {
      out.push(val[i]);
    }
  }
  return out;
}

function buildEmbeddedSavePayload(
  save: SaveData,
  regionName: string,
): Record<string, unknown> {
  const safeSlotId = sanitizeId(save.slotId || 'slot_main');
  const levelInfo = getLevelInfo(save.xp, save.rescuedBabies.length);
  const lastSavedAt =
    typeof save.lastSavedAt === 'number' && Number.isFinite(save.lastSavedAt) && save.lastSavedAt > 0
      ? Math.round(save.lastSavedAt)
      : Date.now();

  return {
    slotId: safeSlotId,
    slotName: clampString(save.slotName, 'Main Adventure', 40),
    score: safeInt(save.score, 0, 100000000),
    level: safeInt(levelInfo.level, 1, 100),
    xp: safeInt(save.xp, 0, 100000000),
    regionName: clampString(regionName, 'Cloverfield Village', 48),
    carrots: safeInt(save.carrots, 0, 1000000),
    goldenCarrots: safeInt(save.goldenCarrots, 0, 1000000),
    clovers: safeInt(save.clovers, 0, 1000000),
    berries: safeInt(save.berries, 0, 1000000),
    mushrooms: safeInt(save.mushrooms, 0, 1000000),
    apples: safeInt(save.apples, 0, 1000000),
    ordersCompleted: safeInt(save.ordersCompleted, 0, 1000000),
    trialsCompleted: safeInt(save.trialsCompleted, 0, 1000000),
    playerPos: {
      x: safeFloat(save.playerPos?.x, 0, 2),
      y: safeFloat(save.playerPos?.y, 0, 2),
      z: safeFloat(save.playerPos?.z, 6, 2),
    },
    playerYaw: safeFloat(save.playerYaw, 0, 3),
    cameraYaw: safeFloat(save.cameraYaw, 0, 3),
    appearance: {
      furColor: save.appearance?.furColor ?? 'cream',
      earStyle: save.appearance?.earStyle ?? 'upright',
      scarfColor: save.appearance?.scarfColor ?? 'clover',
      hatStyle: save.appearance?.hatStyle ?? 'none',
      earAccessory: save.appearance?.earAccessory ?? 'none',
      packStyle: save.appearance?.packStyle ?? 'explorer',
      glasses: save.appearance?.glasses ?? 'none',
      outfit: save.appearance?.outfit ?? 'none',
      eyeColor: save.appearance?.eyeColor ?? 'espresso',
    },
    settings: {
      soundEnabled: Boolean(save.settings?.soundEnabled ?? true),
      ambienceEnabled: Boolean(save.settings?.ambienceEnabled ?? true),
      volume: safeFloat(save.settings?.volume, 0.65, 2),
      mouseSensitivity: safeFloat(save.settings?.mouseSensitivity, 1, 2),
      invertY: Boolean(save.settings?.invertY),
      controlScheme: save.settings?.controlScheme ?? 'auto',
    },
    collectedIds: safeStringList(save.collectedIds, 800),
    discoveredLandmarks: safeStringList(save.discoveredLandmarks, 80),
    completedQuests: safeStringList(save.completedQuests, 100),
    befriendedNpcs: safeStringList(save.befriendedNpcs, 30),
    rescuedBabies: safeStringList(save.rescuedBabies, 60),
    unlockedCostumes: safeStringList(save.unlockedCostumes, 80),
    brigadeBestScore: safeInt(save.brigadeBestScore, 0, 1000000),
    builtProjects: safeStringList(save.builtProjects, 20),
    projectLevels: sanitizeProjectLevels(save.projectLevels),
    openedLandChests: safeStringList(save.openedLandChests, 50),
    brigadeUpgrades: {
      volley: safeInt(save.brigadeUpgrades?.volley, 0, 5),
      power: safeInt(save.brigadeUpgrades?.power, 0, 5),
      recruits: safeInt(save.brigadeUpgrades?.recruits, 0, 5),
      roadCleared: safeInt(save.brigadeUpgrades?.roadCleared, 0, BRIGADE_LEVEL_COUNT),
    },
    hideAndSeekWins: safeInt(save.hideAndSeekWins, 0, 100000),
    eventsCompleted: safeInt(save.eventsCompleted, 0, 100000),
    garden: {
      unlockedPatches: safeInt(save.garden?.unlockedPatches ?? 6, 4, 12),
      patches: (save.garden?.patches ?? []).slice(0, 12).map((p, idx) => ({
        id: idx,
        seed: p.seed ?? null,
        plantedAt: safeInt(p.plantedAt, 0, Number.MAX_SAFE_INTEGER),
        watered: Boolean(p.watered),
      })),
      seeds: {
        clover: safeInt(save.garden?.seeds?.clover, 0, 9999),
        carrot: safeInt(save.garden?.seeds?.carrot, 0, 9999),
        berry: safeInt(save.garden?.seeds?.berry, 0, 9999),
        sunflower: safeInt(save.garden?.seeds?.sunflower, 0, 9999),
        golden_carrot: safeInt(save.garden?.seeds?.golden_carrot, 0, 9999),
      },
      totalHarvests: safeInt(save.garden?.totalHarvests, 0, 1000000),
      giantHarvests: safeInt(save.garden?.giantHarvests, 0, 1000000),
      bestCropLabel: clampString(save.garden?.bestCropLabel, 'None yet', 40),
      plantedFirstCarrot: Boolean(save.garden?.plantedFirstCarrot),
    },
    boating: {
      unlockedBoats: (save.boating?.unlockedBoats ?? ['leaf']).slice(0, 8),
      favoriteBoat: save.boating?.favoriteBoat ?? 'leaf',
      paintColor: save.boating?.paintColor ?? 'natural',
      flagStyle: save.boating?.flagStyle ?? 'none',
      decorStyle: save.boating?.decorStyle ?? 'none',
      unlockedPaints: (save.boating?.unlockedPaints ?? ['natural']).slice(0, 12),
      unlockedFlags: (save.boating?.unlockedFlags ?? ['none']).slice(0, 12),
      unlockedDecors: (save.boating?.unlockedDecors ?? ['none']).slice(0, 10),
      completedRingTrails: safeStringList(save.boating?.completedRingTrails, 16),
      openedChests: safeStringList(save.boating?.openedChests, 16),
      bestRiverRaceTime:
        typeof save.boating?.bestRiverRaceTime === 'number' &&
        Number.isFinite(save.boating.bestRiverRaceTime)
          ? Number(save.boating.bestRiverRaceTime.toFixed(2))
          : null,
      bestRiverRaceGhost: (save.boating?.bestRiverRaceGhost ?? []).slice(0, 30).map((g) => ({
        t: safeFloat(g.t, 0, 2),
        x: safeFloat(g.x, 0, 1),
        z: safeFloat(g.z, 0, 1),
        yaw: safeFloat(g.yaw, 0, 2),
      })),
      completedRiverQuests: safeStringList(save.boating?.completedRiverQuests, 16),
      islandBabyRescued: Boolean(save.boating?.islandBabyRescued),
    },
    fishing: sanitizeFishing(save.fishing),
    bedtime: normalizeBedtimeState(save.bedtime),
    lodge: {
      foundKeepsakes: safeStringList(save.lodge?.foundKeepsakes, 12),
      spotCooldowns: save.lodge?.spotCooldowns ?? {},
      cellarGoldenCarrotFound: Boolean(
        save.lodge?.cellarGoldenCarrotFound || save.lodge?.huntCarrots?.includes('cellar'),
      ),
      huntCarrots: safeStringList(save.lodge?.huntCarrots, 12),
      litLanterns: safeStringList(save.lodge?.litLanterns, 8),
      foundSlippers: safeStringList(save.lodge?.foundSlippers, 8),
      roomTreasures: Object.fromEntries(
        Object.entries(save.lodge?.roomTreasures ?? {})
          .slice(0, 16)
          .map(([roomId, list]) => [clampString(roomId, '', 48), safeStringList(list, 12)])
          .filter(([roomId, list]) => (roomId as string).length > 0 && (list as string[]).length > 0),
      ),
      completedRoomChallenges: safeStringList(save.lodge?.completedRoomChallenges, 16),
      discoveredRooms: safeStringList(save.lodge?.discoveredRooms, 16),
    },
    burrow: {
      dugRooms: safeStringList(save.burrow?.dugRooms, 12),
    },
    decor: {
      ownedItemIds: safeStringList(save.decor?.ownedItemIds, 240),
      placements: save.decor?.placements ?? {},
      freePlacements: Object.fromEntries(
        Object.entries(save.decor?.freePlacements ?? {}).map(([roomId, list]) => [
          roomId,
          (Array.isArray(list) ? list : []).slice(0, 60).map((entry) => ({
            u: clampString(entry.u, '', 32),
            i: clampString(entry.i, '', 64),
            x: safeFloat(entry.x, 0, 2),
            y: safeFloat(entry.y, 0, 2),
            z: safeFloat(entry.z, 0, 2),
            r: safeFloat(entry.r, 0, 1),
            s: safeFloat(entry.s, 1, 2),
            c: safeInt(entry.c, 0, 16),
            v: safeInt(entry.v, 0, 2),
            m: entry.m,
            ...(typeof entry.p === 'string' && entry.p.length > 0 ? { p: clampString(entry.p, '', 32) } : {}),
          })),
        ]),
      ),
      storedCounts: save.decor?.storedCounts ?? {},
      upgrades: save.decor?.upgrades ?? {},
      findsWithoutSilly: safeInt(save.decor?.findsWithoutSilly, 0, 20),
      chestRefillAt: save.decor?.chestRefillAt ?? {},
      snapEnabled: save.decor?.snapEnabled ?? true,
      roomWallpapers: save.decor?.roomWallpapers ?? {},
      roomFloorings: save.decor?.roomFloorings ?? {},
      lodgeKeepsakes: safeStringList(save.decor?.lodgeKeepsakes, 24),
      claimedSetBonuses: safeStringList(save.decor?.claimedSetBonuses, 8),
    },
    bouncedMushrooms: safeStringList(save.bouncedMushrooms, 100),
    exploredCells: safeStringList(save.exploredCells, 1500),
    trailPoints: (save.trailPoints ?? []).slice(-85).map((pt) => ({
      x: safeFloat(pt.x, 0, 1),
      z: safeFloat(pt.z, 0, 1),
    })),
    activeOrder: sanitizeActiveOrder(save.activeOrder),
    bestTrialTimes: sanitizeBestTrialTimes(save.bestTrialTimes),
    carUpgrades: normalizeCarUpgrades(save.carUpgrades),
    trackedGoalId: clampString(save.trackedGoalId ?? '', '', 64),
    lastSavedAt,
  };
}

function parseEmbeddedSaveToSlotMeta(
  slotId: string,
  raw: Record<string, unknown>,
  fallbackUpdatedMs: number,
): CloudSaveSlotMeta {
  const safeId = sanitizeId(slotId);
  const rawOrder = raw.activeOrder as Record<string, unknown> | undefined;
  const parsedOrder =
    rawOrder && typeof rawOrder.id === 'string'
      ? (rawOrder as unknown as SaveData['activeOrder'])
      : null;
  const updatedAtMs =
    timestampToMs(raw.lastSavedAt) || timestampToMs(raw.updatedAt) || fallbackUpdatedMs;

  const normalized = normalizeSaveData({
    ...createDefaultSave(safeId, clampString(raw.slotName, 'Main Adventure', 40)),
    ...(raw as Partial<SaveData>),
    slotId: safeId,
    slotName: clampString(raw.slotName, 'Main Adventure', 40),
    activeOrder: parsedOrder,
    trackedGoalId:
      typeof raw.trackedGoalId === 'string' && raw.trackedGoalId.length > 0
        ? raw.trackedGoalId
        : null,
    lastSavedAt: updatedAtMs,
  });

  const levelInfo = getLevelInfo(normalized.xp, normalized.rescuedBabies.length);
  return {
    slotId: safeId,
    slotName: normalized.slotName,
    score: normalized.score,
    level: levelInfo.level,
    xp: normalized.xp,
    regionName: clampString(raw.regionName, 'Cloverfield Village', 48),
    carrots: normalized.carrots,
    clovers: normalized.clovers,
    completedQuestsCount: normalized.completedQuests.length,
    furColor: normalized.appearance.furColor,
    updatedAtMs,
    saveData: normalized,
  };
}

/**
 * Loads the player's entire cloud state in ONE single Firestore read (`users/{userId}`).
 * Only touches legacy `users/{uid}/saves` ONCE if an older account has not migrated yet.
 */
export async function loadUserCloudState(
  user: User,
  preferServer = true,
): Promise<LoadedUserCloudState> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    let snap;
    if (preferServer) {
      try {
        snap = await getDocFromServer(ref);
      } catch (serverErr) {
        const msg = serverErr instanceof Error ? serverErr.message.toLowerCase() : String(serverErr).toLowerCase();
        const isOfflineErr =
          msg.includes('offline') ||
          msg.includes('unavailable') ||
          msg.includes('network') ||
          msg.includes('failed-precondition') ||
          msg.includes('failed to fetch');
        if (!isOfflineErr) {
          throw serverErr;
        }
        // Fallback to cached getDoc ONLY when temporarily offline
        snap = await getDoc(ref);
      }
    } else {
      snap = await getDoc(ref);
    }
    if (!snap.exists()) {
      return {
        meta: {
          loaded: true,
          docExists: false,
          hasCreatedAt: false,
          createdAtValue: null,
          hasUid: false,
          legacyFieldNames: [],
          existingKeys: [],
          createdAtType: 'missing_doc',
        },
        activeSlotId: 'slot_main',
        lastUpdated: 0,
        activeSave: null,
        slots: [],
        migratedFromLegacy: false,
      };
    }

    const data = snap.data() as Record<string, unknown>;
    const existingKeys = Object.keys(data);
    const hasCreatedAt = isFirestoreTimestamp(data.createdAt);
    const createdAtType =
      data.createdAt === undefined
        ? 'undefined'
        : data.createdAt === null
          ? 'null'
          : hasCreatedAt
            ? 'timestamp'
            : typeof data.createdAt;
    const hasUid = typeof data.uid === 'string' && data.uid === user.uid;
    const legacyFieldNames = existingKeys.filter((k) => !ALLOWED_USER_DOC_KEYS.has(k));
    const activeSlotId = sanitizeId(
      typeof data.activeSlotId === 'string' ? data.activeSlotId : 'slot_main',
    );
    const docUpdatedFallback =
      timestampToMs(data.lastUpdated) || timestampToMs(data.updatedAt) || 0;

    const slotMap = new Map<string, CloudSaveSlotMeta>();

    // Parse embedded multi-slot map (max 5 slots)
    if (data.slots && typeof data.slots === 'object' && !Array.isArray(data.slots)) {
      for (const [k, v] of Object.entries(data.slots as Record<string, unknown>)) {
        if (v && typeof v === 'object') {
          const parsed = parseEmbeddedSaveToSlotMeta(
            k,
            v as Record<string, unknown>,
            docUpdatedFallback,
          );
          slotMap.set(parsed.slotId, parsed);
        }
      }
    }

    // Parse active embedded saveData
    let activeSave: SaveData | null = null;
    if (data.saveData && typeof data.saveData === 'object') {
      const parsedActive = parseEmbeddedSaveToSlotMeta(
        typeof (data.saveData as Record<string, unknown>).slotId === 'string'
          ? String((data.saveData as Record<string, unknown>).slotId)
          : activeSlotId,
        data.saveData as Record<string, unknown>,
        docUpdatedFallback,
      );
      activeSave = parsedActive.saveData;
      const existingSlot = slotMap.get(parsedActive.slotId);
      if (existingSlot) {
        // NEVER let a stale lower-level saveData overwrite a higher-level copy in slots[]!
        const reconciledSlot = reconcileSameSlotSaves(parsedActive.saveData, existingSlot.saveData);
        const recLevel = getLevelInfo(
          reconciledSlot.merged.xp,
          reconciledSlot.merged.rescuedBabies.length,
        ).level;
        activeSave = reconciledSlot.merged;
        slotMap.set(parsedActive.slotId, {
          ...parsedActive,
          score: reconciledSlot.merged.score,
          level: recLevel,
          xp: reconciledSlot.merged.xp,
          updatedAtMs: Math.max(parsedActive.updatedAtMs, existingSlot.updatedAtMs),
          saveData: reconciledSlot.merged,
        });
      } else {
        slotMap.set(parsedActive.slotId, parsedActive);
      }
    }

    // One-time legacy migration ONLY if this pre-refactor user doc has no embedded save yet
    let migratedFromLegacy = false;
    if (!activeSave && slotMap.size === 0) {
      try {
        const legacyRef = collection(db, 'users', user.uid, 'saves');
        const legacyQ = query(
          legacyRef,
          where('ownerId', '==', user.uid),
          limit(MAX_CLOUD_SLOTS),
        );
        const legacySnap = await getDocs(legacyQ);
        legacySnap.forEach((docSnap) => {
          const legacyData = docSnap.data() as Record<string, unknown>;
          const parsed = parseEmbeddedSaveToSlotMeta(
            docSnap.id,
            legacyData,
            docUpdatedFallback,
          );
          slotMap.set(parsed.slotId, parsed);
        });
        if (slotMap.size > 0) {
          migratedFromLegacy = true;
        }
      } catch {
        // Legacy subcollection may not exist or be unreadable; safely continue
      }
    }

    const slots = Array.from(slotMap.values())
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs)
      .slice(0, MAX_CLOUD_SLOTS);

    if (!activeSave && slots.length > 0) {
      const matched = slots.find((s) => s.slotId === activeSlotId) ?? slots[0];
      activeSave = matched.saveData;
    }

    const lastUpdated = Math.max(
      docUpdatedFallback,
      activeSave?.lastSavedAt ?? 0,
      slots[0]?.updatedAtMs ?? 0,
    );

    return {
      meta: {
        loaded: true,
        docExists: true,
        hasCreatedAt,
        createdAtValue: hasCreatedAt ? (data.createdAt as Timestamp) : null,
        hasUid,
        legacyFieldNames,
        existingKeys,
        createdAtType,
      },
      activeSlotId: activeSave?.slotId ?? activeSlotId,
      lastUpdated,
      activeSave,
      slots,
      migratedFromLegacy,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

/**
 * Saves ALL player progress (active save + up to 4 inactive adventure slots + `lastUpdated`)
 * in a SINGLE Firestore write (`users/{userId}`) — cutting document size ~50% for single-slot players.
 * Self-heals stale doc metadata once on permission/not-found errors while reconciling to never downlevel.
 */
export async function saveUserCloudState(
  user: User,
  activeSave: SaveData,
  existingSlots: CloudSaveSlotMeta[],
  regionName: string,
  meta: UserCloudDocMeta,
  options?: { forceOverwrite?: boolean; isRetry?: boolean },
): Promise<{
  meta: UserCloudDocMeta;
  slots: CloudSaveSlotMeta[];
  lastUpdated: number;
  reconciledSave: SaveData;
}> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeActiveId = sanitizeId(activeSave.slotId || 'slot_main');
  const lastUpdated = Math.max(
    typeof activeSave.lastSavedAt === 'number' &&
      Number.isFinite(activeSave.lastSavedAt) &&
      activeSave.lastSavedAt > 0
      ? Math.round(activeSave.lastSavedAt)
      : 0,
    Date.now(),
  );

  const normalizedActive: SaveData = {
    ...activeSave,
    slotId: safeActiveId,
    lastSavedAt: lastUpdated,
  };

  // Merge active slot with existing in-memory slots (capped at MAX_CLOUD_SLOTS = 5)
  const levelInfo = getLevelInfo(normalizedActive.xp, normalizedActive.rescuedBabies.length);
  const activeMeta: CloudSaveSlotMeta = {
    slotId: safeActiveId,
    slotName: clampString(normalizedActive.slotName, 'Main Adventure', 40),
    score: Math.max(0, Math.round(normalizedActive.score || 0)),
    level: Math.max(1, Math.min(100, Math.round(levelInfo.level))),
    xp: Math.max(0, Math.round(normalizedActive.xp || 0)),
    regionName: clampString(regionName, 'Cloverfield Village', 48),
    carrots: Math.max(0, Math.round(normalizedActive.carrots || 0)),
    clovers: Math.max(0, Math.round(normalizedActive.clovers || 0)),
    completedQuestsCount: normalizedActive.completedQuests.length,
    furColor: normalizedActive.appearance.furColor,
    updatedAtMs: lastUpdated,
    saveData: normalizedActive,
  };

  const mergedMap = new Map<string, CloudSaveSlotMeta>();
  for (const s of existingSlots) {
    mergedMap.set(sanitizeId(s.slotId), s);
  }
  mergedMap.set(safeActiveId, activeMeta);

  const boundedSlots = Array.from(mergedMap.values())
    .sort((a, b) => {
      if (a.slotId === safeActiveId) return -1;
      if (b.slotId === safeActiveId) return 1;
      return b.updatedAtMs - a.updatedAtMs;
    })
    .slice(0, MAX_CLOUD_SLOTS);

  // Store ONLY inactive slots in `slots` map so the active save isn't duplicated twice in the doc (~50% write savings!)
  const activeEmbedded = buildEmbeddedSavePayload(normalizedActive, activeMeta.regionName);
  const slotsPayload: Record<string, Record<string, unknown>> = {};
  for (const s of boundedSlots) {
    if (s.slotId !== safeActiveId) {
      slotsPayload[s.slotId] = buildEmbeddedSavePayload(s.saveData, s.regionName);
    }
  }

  const baseFields: Record<string, unknown> = {
    email: clampString(user.email, 'player@bunnyburrow.app', 254),
    displayName: clampString(user.displayName, 'Bunny Explorer', 60),
    photoURL: clampString(user.photoURL, '', 1000),
    activeSlotId: safeActiveId,
    lastUpdated,
    saveData: activeEmbedded,
    slots: slotsPayload,
    updatedAt: serverTimestamp(),
  };

  let writeBranch = 'update';
  try {
    if (!meta.docExists) {
      // Brand-new user doc: create with full required schema
      writeBranch = 'create';
      await setDoc(ref, {
        ...baseFields,
        uid: user.uid,
        createdAt: serverTimestamp(),
      });
    } else if (!meta.hasCreatedAt) {
      // Legacy doc missing or corrupt createdAt: overwrite cleanly and repair createdAt once
      writeBranch = 'repair_createdAt';
      await setDoc(ref, {
        ...baseFields,
        uid: user.uid,
        createdAt: serverTimestamp(),
      });
    } else if ((meta.legacyFieldNames.length > 0 || !meta.hasUid) && meta.createdAtValue) {
      // Legacy doc with stray keys (even keys containing dots) or missing uid:
      // Full setDoc preserves exact createdAt Timestamp while atomically stripping every legacy key!
      writeBranch = 'set_preserve_createdAt';
      await setDoc(ref, {
        ...baseFields,
        uid: user.uid,
        createdAt: meta.createdAtValue,
      });
    } else {
      // Existing clean user doc: updateDoc NEVER touches createdAt
      writeBranch = meta.legacyFieldNames.length > 0 ? 'update_strip_legacy' : 'update';
      const updatePayload: Record<string, unknown> = { ...baseFields };
      if (!meta.hasUid) {
        updatePayload.uid = user.uid;
      }
      for (const legacyKey of meta.legacyFieldNames) {
        updatePayload[legacyKey] = deleteField();
      }
      await updateDoc(ref, updatePayload);
    }
    return {
      meta: {
        loaded: true,
        docExists: true,
        hasCreatedAt: true,
        createdAtValue: meta.createdAtValue,
        hasUid: true,
        legacyFieldNames: [],
        existingKeys: Array.from(ALLOWED_USER_DOC_KEYS),
        createdAtType: 'timestamp',
      },
      slots: boundedSlots,
      lastUpdated,
      reconciledSave: normalizedActive,
    };
  } catch (err) {
    // Self-heal once if stale metadata (e.g., another device created/repaired the doc) caused permission/not-found error
    const errMsg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
    const isRecoverableMetaMismatch =
      !options?.isRetry &&
      (errMsg.includes('permission') || errMsg.includes('not-found') || errMsg.includes('no document to update'));

    if (isRecoverableMetaMismatch) {
      const refreshed = await loadUserCloudState(user, true);
      let saveToWrite = normalizedActive;
      if (!options?.forceOverwrite && refreshed.activeSave && refreshed.activeSave.slotId === safeActiveId) {
        saveToWrite = reconcileSameSlotSaves(normalizedActive, refreshed.activeSave).merged;
      }
      return await saveUserCloudState(
        user,
        saveToWrite,
        refreshed.slots.length > 0 ? refreshed.slots : boundedSlots,
        regionName,
        refreshed.meta,
        { forceOverwrite: options?.forceOverwrite, isRetry: true },
      );
    }

    const diag: Record<string, unknown> = {
      writeBranch,
      docExists: meta.docExists,
      hasCreatedAt: meta.hasCreatedAt,
      createdAtType: meta.createdAtType,
      hasUid: meta.hasUid,
      existingKeys: meta.existingKeys,
      legacyKeys: meta.legacyFieldNames,
      slotsCount: Object.keys(slotsPayload).length,
      saveDataKeys: Object.keys(activeEmbedded).length,
      activeSlotId: safeActiveId,
      slotNameLen: String(activeEmbedded.slotName ?? '').length,
      regionNameLen: String(activeEmbedded.regionName ?? '').length,
      displayNameLen: String(baseFields.displayName ?? '').length,
      photoURLLen: String(baseFields.photoURL ?? '').length,
    };
    handleFirestoreError(err, OperationType.WRITE, path, diag);
  }
}

/**
 * Fetches the public leaderboard ONCE on demand (limit 25) and caches it in memory
 * for at least 3 minutes so reopening the Leaderboard tab causes ZERO extra reads.
 */
export async function fetchLeaderboardCached(forceRefresh = false): Promise<LeaderboardEntry[]> {
  const now = Date.now();
  if (
    !forceRefresh &&
    leaderboardCache &&
    now - leaderboardCache.fetchedAt < LEADERBOARD_CACHE_TTL_MS
  ) {
    return leaderboardCache.entries;
  }

  const path = 'leaderboard';
  try {
    const colRef = collection(db, 'leaderboard');
    const q = query(colRef, where('isPublic', '==', true), limit(LEADERBOARD_LIMIT));
    const snap = await getDocs(q);
    const list: LeaderboardEntry[] = [];
    snap.forEach((d) => {
      const data = d.data();
      const entry: LeaderboardEntry = {
        uid: String(data.uid ?? d.id),
        displayName: clampString(data.displayName, 'Bunny Explorer', 60),
        accountHandle: clampString(data.accountHandle, '@bunny', 60),
        photoURL: clampString(data.photoURL, '', 500),
        score: Number(data.score ?? 0),
        level: Number(data.level ?? 1),
        levelTitle: clampString(data.levelTitle, 'Meadow Hopper', 40),
        totalClovers: Number(data.totalClovers ?? 0),
        questsCompleted: Number(data.questsCompleted ?? 0),
        trialsCompleted: Number(data.trialsCompleted ?? 0),
        furColor: (data.furColor as FurColorId) ?? 'cream',
        activeSlotName: clampString(data.activeSlotName, 'Main Adventure', 40),
        isOnline: Boolean(data.isOnline),
        updatedAtMs: timestampToMs(data.updatedAt),
      };
      list.push(entry);

      // Opportunistically cache existence/score for this uid to skip future pre-write reads
      const prevMeta = leaderboardUserMetaCache.get(entry.uid);
      leaderboardUserMetaCache.set(entry.uid, {
        exists: true,
        hasCreatedAt: Boolean(data.createdAt ?? prevMeta?.hasCreatedAt ?? true),
        bestScore: Math.max(prevMeta?.bestScore ?? 0, entry.score),
        bestLevel: Math.max(prevMeta?.bestLevel ?? 1, entry.level),
      });
    });

    list.sort((a, b) => b.score - a.score || b.level - a.level);
    leaderboardCache = { entries: list, fetchedAt: now };
    return list;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

/**
 * Updates the player's public leaderboard entry ONLY on major milestones
 * (level up, new fish species, quest completed, or explicit manual sync / slot switch).
 * Uses session-cached metadata so repeated milestone writes incur ZERO extra reads.
 */
export async function syncLeaderboardMilestone(
  user: User,
  save: SaveData,
  isOnline = true,
): Promise<void> {
  const path = `leaderboard/${user.uid}`;
  const docRef = doc(db, 'leaderboard', user.uid);
  const levelInfo = getLevelInfo(save.xp, save.rescuedBabies.length);

  try {
    let meta = leaderboardUserMetaCache.get(user.uid);
    if (!meta) {
      // Check existence at most ONCE per session (and 0 times if leaderboard was already opened)
      const existingSnap = await getDoc(docRef);
      if (existingSnap.exists()) {
        const ex = existingSnap.data();
        meta = {
          exists: true,
          hasCreatedAt: isFirestoreTimestamp(ex?.createdAt),
          bestScore: typeof ex?.score === 'number' ? ex.score : 0,
          bestLevel: typeof ex?.level === 'number' ? ex.level : 1,
        };
      } else {
        meta = { exists: false, hasCreatedAt: false, bestScore: 0, bestLevel: 1 };
      }
      leaderboardUserMetaCache.set(user.uid, meta);
    }

    const bestScore = Math.max(meta.bestScore, Math.round(save.score || 0));
    const bestLevel = Math.max(1, Math.min(100, Math.round(Math.max(meta.bestLevel, levelInfo.level))));
    const displayName = clampString(user.displayName, 'Bunny Explorer', 60);
    const accountHandle = maskEmailHandle(user.email);
    const photoURL = clampString(user.photoURL, '', 1000);
    const activeSlotName = clampString(save.slotName, 'Main Adventure', 40);

    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      accountHandle,
      photoURL,
      isPublic: true,
      score: bestScore,
      level: bestLevel,
      levelTitle: clampString(levelInfo.title, 'Meadow Hopper', 40),
      totalClovers: Math.max(0, Math.round(save.clovers || 0)),
      questsCompleted: save.completedQuests.length,
      trialsCompleted: Math.max(0, Math.round(save.trialsCompleted || 0)),
      furColor: save.appearance.furColor,
      activeSlotName,
      isOnline,
      updatedAt: serverTimestamp(),
    };

    if (!meta.exists || !meta.hasCreatedAt) {
      payload.createdAt = serverTimestamp();
    }

    await setDoc(docRef, payload, { merge: true });

    leaderboardUserMetaCache.set(user.uid, {
      exists: true,
      hasCreatedAt: true,
      bestScore,
      bestLevel,
    });

    // Update cached leaderboard entry in memory immediately so UI stays fresh with 0 reads
    if (leaderboardCache) {
      const updatedEntry: LeaderboardEntry = {
        uid: user.uid,
        displayName,
        accountHandle,
        photoURL,
        score: bestScore,
        level: bestLevel,
        levelTitle: clampString(levelInfo.title, 'Meadow Hopper', 40),
        totalClovers: Math.max(0, Math.round(save.clovers || 0)),
        questsCompleted: save.completedQuests.length,
        trialsCompleted: Math.max(0, Math.round(save.trialsCompleted || 0)),
        furColor: save.appearance.furColor,
        activeSlotName,
        isOnline,
        updatedAtMs: Date.now(),
      };
      const idx = leaderboardCache.entries.findIndex((e) => e.uid === user.uid);
      const nextEntries =
        idx >= 0
          ? leaderboardCache.entries.map((e, i) => (i === idx ? updatedEntry : e))
          : [...leaderboardCache.entries, updatedEntry];
      nextEntries.sort((a, b) => b.score - a.score || b.level - a.level);
      leaderboardCache = {
        entries: nextEntries.slice(0, LEADERBOARD_LIMIT),
        fetchedAt: leaderboardCache.fetchedAt,
      };
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
