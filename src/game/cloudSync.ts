import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Timestamp,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { normalizeBoatingState, normalizeGardenState, normalizeSaveData } from './storage';
import {
  CloudSaveSlotMeta,
  FurColorId,
  LeaderboardEntry,
  SaveData,
  getLevelInfo,
} from './types';

function makeAccountHandle(user: User): string {
  const email = user.email || '';
  if (email.includes('@')) {
    const local = email.split('@')[0] || 'bunny';
    if (local.length <= 3) return `@${local}`;
    return `@${local.slice(0, 14)}${local.length > 14 ? '…' : ''}`;
  }
  const name = (user.displayName || 'BunnyExplorer').replace(/\s+/g, '');
  return `@${name.slice(0, 16)}`;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned.length > 0 ? cleaned : 'slot_1';
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export async function ensureUserProfile(user: User): Promise<string> {
  const profilePath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || '').trim().slice(0, 60) || 'Bunny Explorer';
    const rawEmail = (user.email || '').trim().slice(0, 254);
    const email = rawEmail.length >= 3 ? rawEmail : 'player@bunnyburrow.app';
    const photoURL = (user.photoURL || '').slice(0, 500);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName,
        photoURL,
        activeSlotId: 'slot_1',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return 'slot_1';
    }

    const data = snap.data();
    const activeSlotId =
      typeof data.activeSlotId === 'string' && data.activeSlotId.trim()
        ? sanitizeId(data.activeSlotId)
        : 'slot_1';
    await updateDoc(ref, {
      displayName,
      photoURL,
      email,
      activeSlotId,
      updatedAt: serverTimestamp(),
    });
    return activeSlotId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, profilePath);
  }
}

export async function setActiveCloudSlotId(uid: string, slotId: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      activeSlotId: sanitizeId(slotId),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function listCloudSaveSlots(uid: string): Promise<CloudSaveSlotMeta[]> {
  const path = `users/${uid}/saves`;
  try {
    const q = query(
      collection(db, 'users', uid, 'saves'),
      where('ownerId', '==', uid),
      limit(12),
    );
    const snap = await getDocs(q);
    const slots: CloudSaveSlotMeta[] = [];

    snap.forEach((docSnap) => {
      const d = docSnap.data();
      const saveData = normalizeSaveData({
        version: 2,
        slotId: docSnap.id,
        slotName: typeof d.slotName === 'string' ? d.slotName : 'Adventure',
        score: typeof d.score === 'number' ? d.score : 0,
        level: typeof d.level === 'number' ? d.level : 1,
        xp: typeof d.xp === 'number' ? d.xp : 0,
        carrots: typeof d.carrots === 'number' ? d.carrots : 0,
        goldenCarrots: typeof d.goldenCarrots === 'number' ? d.goldenCarrots : 0,
        clovers: typeof d.clovers === 'number' ? d.clovers : 0,
        berries: typeof d.berries === 'number' ? d.berries : 0,
        mushrooms: typeof d.mushrooms === 'number' ? d.mushrooms : 0,
        apples: typeof d.apples === 'number' ? d.apples : 0,
        ordersCompleted: typeof d.ordersCompleted === 'number' ? d.ordersCompleted : 0,
        trialsCompleted: typeof d.trialsCompleted === 'number' ? d.trialsCompleted : 0,
        playerPos: d.playerPos,
        playerYaw: typeof d.playerYaw === 'number' ? d.playerYaw : Math.PI,
        cameraYaw: typeof d.cameraYaw === 'number' ? d.cameraYaw : 0,
        appearance: d.appearance,
        settings: d.settings,
        collectedIds: Array.isArray(d.collectedIds) ? d.collectedIds : [],
        discoveredLandmarks: Array.isArray(d.discoveredLandmarks) ? d.discoveredLandmarks : ['home_burrow'],
        completedQuests: Array.isArray(d.completedQuests) ? d.completedQuests : [],
        befriendedNpcs: Array.isArray(d.befriendedNpcs) ? d.befriendedNpcs : [],
        rescuedBabies: Array.isArray(d.rescuedBabies) ? d.rescuedBabies : [],
        unlockedCostumes: Array.isArray(d.unlockedCostumes) ? d.unlockedCostumes : [],
        brigadeBestScore: typeof d.brigadeBestScore === 'number' ? d.brigadeBestScore : 0,
        builtProjects: Array.isArray(d.builtProjects) ? d.builtProjects : [],
        brigadeUpgrades:
          d.brigadeUpgrades && typeof d.brigadeUpgrades === 'object'
            ? d.brigadeUpgrades
            : { volley: 0, power: 0, recruits: 0 },
        hideAndSeekWins: typeof d.hideAndSeekWins === 'number' ? d.hideAndSeekWins : 0,
        eventsCompleted: typeof d.eventsCompleted === 'number' ? d.eventsCompleted : 0,
        garden: normalizeGardenState(d.garden),
        boating: normalizeBoatingState(d.boating),
        bouncedMushrooms: Array.isArray(d.bouncedMushrooms) ? d.bouncedMushrooms : [],
        exploredCells: Array.isArray(d.exploredCells) ? d.exploredCells : ['0,0'],
        trailPoints: Array.isArray(d.trailPoints) ? d.trailPoints : [],
        activeOrder: d.activeOrder && Object.keys(d.activeOrder).length > 0 ? d.activeOrder : null,
        bestTrialTimes: d.bestTrialTimes ?? {},
        trackedGoalId: typeof d.trackedGoalId === 'string' && d.trackedGoalId ? d.trackedGoalId : null,
        lastSavedAt: toMs(d.updatedAt),
      });

      slots.push({
        slotId: docSnap.id,
        slotName: saveData.slotName,
        score: saveData.score,
        level: saveData.level,
        xp: saveData.xp,
        regionName: typeof d.regionName === 'string' ? d.regionName : 'Cloverfield Village',
        carrots: saveData.carrots,
        clovers: saveData.clovers,
        completedQuestsCount: saveData.completedQuests.length,
        furColor: (saveData.appearance.furColor || 'cream') as FurColorId,
        updatedAtMs: toMs(d.updatedAt),
        saveData,
      });
    });

    slots.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    return slots;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveSlotToCloud(
  uid: string,
  save: SaveData,
  regionName: string,
): Promise<void> {
  const safeSlotId = sanitizeId(save.slotId);
  const path = `users/${uid}/saves/${safeSlotId}`;
  const docRef = doc(db, 'users', uid, 'saves', safeSlotId);

  const safeInt = (val: unknown, min: number, max: number, fallback = min): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, Math.round(val)));
  };
  const safeNum = (val: unknown, digits = 2, fallback = 0): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Number(val.toFixed(digits));
  };
  const safeStrArr = (arr: unknown, maxLen: number): string[] =>
    Array.isArray(arr)
      ? arr.filter((x): x is string => typeof x === 'string').slice(0, maxLen)
      : [];

  const cleanGarden = normalizeGardenState(save.garden);
  const cleanBoating = normalizeBoatingState(save.boating);

  const cleanAppearance = {
    furColor: String(save.appearance?.furColor ?? 'cream').slice(0, 24),
    earStyle: String(save.appearance?.earStyle ?? 'upright').slice(0, 24),
    scarfColor: String(save.appearance?.scarfColor ?? 'clover').slice(0, 24),
    hatStyle: String(save.appearance?.hatStyle ?? 'none').slice(0, 24),
    earAccessory: String(save.appearance?.earAccessory ?? 'none').slice(0, 24),
    packStyle: String(save.appearance?.packStyle ?? 'explorer').slice(0, 24),
    glasses: String(save.appearance?.glasses ?? 'none').slice(0, 24),
    eyeColor: String(save.appearance?.eyeColor ?? 'espresso').slice(0, 24),
  };

  const cleanSettings = {
    soundEnabled: Boolean(save.settings?.soundEnabled ?? true),
    ambienceEnabled: Boolean(save.settings?.ambienceEnabled ?? true),
    volume: safeNum(save.settings?.volume, 2, 0.7),
    mouseSensitivity: safeNum(save.settings?.mouseSensitivity, 2, 1.0),
    invertY: Boolean(save.settings?.invertY ?? false),
    controlScheme: String(save.settings?.controlScheme ?? 'auto').slice(0, 16),
  };

  const cleanTrailPoints = Array.isArray(save.trailPoints)
    ? save.trailPoints
        .filter(
          (pt): pt is { x: number; z: number } =>
            Boolean(pt) && typeof pt === 'object' && typeof pt.x === 'number' && typeof pt.z === 'number',
        )
        .slice(-85)
        .map((pt) => ({ x: safeNum(pt.x, 2, 0), z: safeNum(pt.z, 2, 0) }))
    : [];

  const cleanActiveOrder =
    save.activeOrder && typeof save.activeOrder === 'object'
      ? {
          id: String(save.activeOrder.id ?? 'order_0').slice(0, 48),
          seedIndex: safeInt(save.activeOrder.seedIndex, 0, 1000000),
          title: String(save.activeOrder.title ?? 'Village Order').slice(0, 80),
          requester: String(save.activeOrder.requester ?? 'Villager').slice(0, 60),
          cost:
            save.activeOrder.cost && typeof save.activeOrder.cost === 'object'
              ? {
                  ...(typeof save.activeOrder.cost.carrots === 'number'
                    ? { carrots: safeInt(save.activeOrder.cost.carrots, 0, 10000) }
                    : {}),
                  ...(typeof save.activeOrder.cost.goldenCarrots === 'number'
                    ? { goldenCarrots: safeInt(save.activeOrder.cost.goldenCarrots, 0, 10000) }
                    : {}),
                  ...(typeof save.activeOrder.cost.clovers === 'number'
                    ? { clovers: safeInt(save.activeOrder.cost.clovers, 0, 10000) }
                    : {}),
                  ...(typeof save.activeOrder.cost.berries === 'number'
                    ? { berries: safeInt(save.activeOrder.cost.berries, 0, 10000) }
                    : {}),
                  ...(typeof save.activeOrder.cost.mushrooms === 'number'
                    ? { mushrooms: safeInt(save.activeOrder.cost.mushrooms, 0, 10000) }
                    : {}),
                }
              : {},
          xpReward: safeInt(save.activeOrder.xpReward, 0, 100000),
          scoreReward: safeInt(save.activeOrder.scoreReward, 0, 100000),
        }
      : {};

  const cleanBestTrialTimes: Record<string, number> = {};
  if (save.bestTrialTimes && typeof save.bestTrialTimes === 'object') {
    for (const [k, v] of Object.entries(save.bestTrialTimes).slice(0, 20)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        cleanBestTrialTimes[k.slice(0, 48)] = safeNum(v, 2, 0);
      }
    }
  }

  const updateFields = {
    slotName: (save.slotName || 'Meadow Adventure').trim().slice(0, 40) || 'Meadow Adventure',
    score: safeInt(save.score, 0, 100000000),
    level: safeInt(save.level, 1, 100, 1),
    xp: safeInt(save.xp, 0, 100000000),
    regionName: (regionName || 'Cloverfield Village').trim().slice(0, 48) || 'Cloverfield Village',
    carrots: safeInt(save.carrots, 0, 1000000),
    goldenCarrots: safeInt(save.goldenCarrots, 0, 1000000),
    clovers: safeInt(save.clovers, 0, 1000000),
    berries: safeInt(save.berries, 0, 1000000),
    mushrooms: safeInt(save.mushrooms, 0, 1000000),
    apples: safeInt(save.apples, 0, 1000000),
    ordersCompleted: safeInt(save.ordersCompleted, 0, 1000000),
    trialsCompleted: safeInt(save.trialsCompleted, 0, 1000000),
    playerPos: {
      x: safeNum(save.playerPos?.x, 2, 0),
      y: safeNum(save.playerPos?.y, 2, 0),
      z: safeNum(save.playerPos?.z, 2, 11.4),
    },
    playerYaw: safeNum(save.playerYaw, 3, Math.PI),
    cameraYaw: safeNum(save.cameraYaw, 3, 0),
    appearance: cleanAppearance,
    settings: cleanSettings,
    collectedIds: safeStrArr(save.collectedIds, 800),
    discoveredLandmarks: safeStrArr(save.discoveredLandmarks, 50),
    completedQuests: safeStrArr(save.completedQuests, 60),
    befriendedNpcs: safeStrArr(save.befriendedNpcs, 30),
    rescuedBabies: safeStrArr(save.rescuedBabies, 30),
    unlockedCostumes: safeStrArr(save.unlockedCostumes, 30),
    brigadeBestScore: safeInt(save.brigadeBestScore, 0, 1000000),
    builtProjects: safeStrArr(save.builtProjects, 20),
    brigadeUpgrades: {
      volley: safeInt(save.brigadeUpgrades?.volley, 0, 5),
      power: safeInt(save.brigadeUpgrades?.power, 0, 5),
      recruits: safeInt(save.brigadeUpgrades?.recruits, 0, 5),
    },
    hideAndSeekWins: safeInt(save.hideAndSeekWins, 0, 100000),
    eventsCompleted: safeInt(save.eventsCompleted, 0, 100000),
    garden: cleanGarden,
    boating: cleanBoating,
    bouncedMushrooms: safeStrArr(save.bouncedMushrooms, 80),
    exploredCells: safeStrArr(save.exploredCells, 1000),
    trailPoints: cleanTrailPoints,
    activeOrder: cleanActiveOrder,
    bestTrialTimes: cleanBestTrialTimes,
    trackedGoalId: (save.trackedGoalId ?? '').slice(0, 64),
    updatedAt: serverTimestamp(),
  };

  const ALLOWED_SAVE_KEYS = new Set([
    'ownerId', 'slotName', 'score', 'level', 'xp', 'regionName',
    'carrots', 'goldenCarrots', 'clovers', 'berries', 'mushrooms', 'apples',
    'ordersCompleted', 'trialsCompleted', 'playerPos', 'playerYaw', 'cameraYaw',
    'appearance', 'settings', 'collectedIds', 'discoveredLandmarks',
    'completedQuests', 'befriendedNpcs', 'rescuedBabies', 'unlockedCostumes', 'brigadeBestScore',
    'builtProjects', 'brigadeUpgrades', 'hideAndSeekWins', 'eventsCompleted', 'garden', 'boating',
    'bouncedMushrooms', 'exploredCells', 'trailPoints',
    'activeOrder', 'bestTrialTimes', 'trackedGoalId', 'createdAt', 'updatedAt',
  ]);

  let existingData: Record<string, unknown> | null = null;
  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      existingData = existingSnap.data() as Record<string, unknown>;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (!existingData) {
    try {
      await setDoc(docRef, {
        ownerId: uid,
        ...updateFields,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  } else {
    const hasValidOwner = existingData.ownerId === uid;
    const hasValidCreatedAt = existingData.createdAt instanceof Timestamp;
    const unknownKeys = Object.keys(existingData).filter((k) => !ALLOWED_SAVE_KEYS.has(k));
    const needsSchemaRepair = !hasValidOwner || !hasValidCreatedAt || unknownKeys.length > 0;

    try {
      if (needsSchemaRepair) {
        await setDoc(docRef, {
          ownerId: uid,
          ...updateFields,
          createdAt: hasValidCreatedAt ? existingData.createdAt : serverTimestamp(),
        });
      } else {
        await updateDoc(docRef, updateFields);
      }
    } catch (err) {
      const baseMsg = err instanceof Error ? err.message : String(err);
      const diag = `[repair=${needsSchemaRepair},owner=${hasValidOwner},ts=${hasValidCreatedAt},unk=${unknownKeys.length},keys=${Object.keys(existingData).length}]`;
      handleFirestoreError(new Error(`${baseMsg} ${diag}`), OperationType.UPDATE, path);
    }
  }
}

export async function deleteCloudSaveSlot(uid: string, slotId: string): Promise<void> {
  const safeId = sanitizeId(slotId);
  const path = `users/${uid}/saves/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'saves', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function syncLeaderboardEntry(
  user: User,
  save: SaveData,
  isOnline = true,
  overrideBestScore?: number,
): Promise<void> {
  const path = `leaderboard/${user.uid}`;
  const docRef = doc(db, 'leaderboard', user.uid);
  const safeInt = (val: unknown, min: number, max: number, fallback = min): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, Math.round(val)));
  };
  const rescuedCount = Array.isArray(save.rescuedBabies) ? save.rescuedBabies.length : 0;
  const lvlInfo = getLevelInfo(safeInt(save.xp, 0, 100000000), rescuedCount);
  const candidateScore = safeInt(
    typeof overrideBestScore === 'number' ? Math.max(save.score, overrideBestScore) : save.score,
    0,
    100000000,
  );

  const payloadBase = {
    uid: user.uid,
    displayName: (user.displayName || '').trim().slice(0, 60) || 'Bunny Explorer',
    accountHandle: makeAccountHandle(user).trim().slice(0, 60) || '@bunny',
    photoURL: (user.photoURL || '').slice(0, 500),
    isPublic: true,
    score: candidateScore,
    level: safeInt(lvlInfo.level, 1, 100, 1),
    levelTitle: (lvlInfo.title || 'Little Sprout').trim().slice(0, 40) || 'Little Sprout',
    totalClovers: safeInt(save.clovers, 0, 1000000),
    questsCompleted: safeInt(
      Array.isArray(save.completedQuests) ? save.completedQuests.length : 0,
      0,
      1000,
    ),
    trialsCompleted: safeInt(save.trialsCompleted, 0, 1000000),
    furColor: (save.appearance?.furColor || 'cream').trim().slice(0, 24) || 'cream',
    activeSlotName: (save.slotName || 'Meadow Adventure').trim().slice(0, 40) || 'Meadow Adventure',
    isOnline: Boolean(isOnline),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(docRef);
    if (!existingSnap.exists()) {
      await setDoc(docRef, {
        ...payloadBase,
        createdAt: serverTimestamp(),
      });
    } else {
      const existingData = existingSnap.data();
      const prevScore =
        typeof existingData.score === 'number' && Number.isFinite(existingData.score)
          ? safeInt(existingData.score, 0, 100000000)
          : 0;
      const bestScore = Math.max(prevScore, payloadBase.score);
      const hasValidCreatedAt = existingData.createdAt instanceof Timestamp;
      const hasValidUid = existingData.uid === user.uid;

      if (!hasValidCreatedAt || !hasValidUid) {
        await setDoc(docRef, {
          ...payloadBase,
          score: bestScore,
          createdAt: hasValidCreatedAt ? existingData.createdAt : serverTimestamp(),
        });
      } else {
        const { uid: _uid, ...mutableFields } = payloadBase;
        void _uid;
        await updateDoc(docRef, {
          ...mutableFields,
          score: bestScore,
        });
      }
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

function mapLeaderboardSnapshot(
  snap: { forEach: (cb: (docSnap: { id: string; data: () => Record<string, unknown> }) => void) => void },
): LeaderboardEntry[] {
  const list: LeaderboardEntry[] = [];
  snap.forEach((docSnap) => {
    const d = docSnap.data();
    list.push({
      uid: docSnap.id,
      displayName: typeof d.displayName === 'string' ? d.displayName : 'Bunny Explorer',
      accountHandle: typeof d.accountHandle === 'string' ? d.accountHandle : '@bunny',
      photoURL: typeof d.photoURL === 'string' ? d.photoURL : '',
      score: typeof d.score === 'number' ? d.score : 0,
      level: typeof d.level === 'number' ? d.level : 1,
      levelTitle: typeof d.levelTitle === 'string' ? d.levelTitle : 'Little Sprout',
      totalClovers: typeof d.totalClovers === 'number' ? d.totalClovers : 0,
      questsCompleted: typeof d.questsCompleted === 'number' ? d.questsCompleted : 0,
      trialsCompleted: typeof d.trialsCompleted === 'number' ? d.trialsCompleted : 0,
      furColor: typeof d.furColor === 'string' ? d.furColor : 'cream',
      activeSlotName: typeof d.activeSlotName === 'string' ? d.activeSlotName : 'Adventure',
      isOnline: Boolean(d.isOnline),
      updatedAtMs: toMs(d.updatedAt),
    });
  });
  list.sort((a, b) => b.score - a.score);
  return list.slice(0, 50);
}

export async function fetchLeaderboardOnce(): Promise<LeaderboardEntry[]> {
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, path),
      where('isPublic', '==', true),
      limit(100),
    );
    const snap = await getDocs(q);
    return mapLeaderboardSnapshot(snap);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export function subscribeLeaderboard(
  onData: (entries: LeaderboardEntry[]) => void,
  onError?: (err: unknown) => void,
): () => void {
  const path = 'leaderboard';
  const q = query(
    collection(db, path),
    where('isPublic', '==', true),
    limit(100),
  );

  return onSnapshot(
    q,
    (snap) => {
      onData(mapLeaderboardSnapshot(snap));
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}
