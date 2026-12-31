import { LEVEL_COUNT as BRIGADE_LEVEL_COUNT } from './game/brigade/types';
import { User } from 'firebase/auth';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { BottomBar } from './components/BottomBar';
import { CostumeUnlockToast } from './components/CostumeUnlockToast';
import { DecorUnlockToast } from './components/DecorUnlockToast';
import type { LaunchableMiniGameId } from './components/MiniGamesHubModal';
import { MiniMap } from './components/MiniMap';
import { NpcChatCard } from './components/NpcChatCard';
import { ToastFeed } from './components/ToastFeed';
import { TopHud } from './components/TopHud';
import { TouchControls } from './components/TouchControls';
import { useViewportLayout } from './hooks/useViewportLayout';
import { auth, onAuthStateChanged, signInWithGoogle, signOutGoogle } from './firebase';
import {
  INITIAL_USER_DOC_META,
  MAX_CLOUD_SLOTS,
  UserCloudDocMeta,
  clearCloudSyncSessionCache,
  describeSyncError,
  fetchLeaderboardCached,
  getCachedLeaderboard,
  loadUserCloudState,
  reconcileSameSlotSaves,
  saveUserCloudState,
  syncLeaderboardMilestone,
} from './game/cloudSync';
import { HorseScorecardResult } from './game/coursesAndCorn';
import { resolveTouchControlsEnabled, useDeviceInfo } from './game/device';
import { BunnyburrowEngine, SaveMilestoneReason, mountBunnyburrowEngine } from './game/engine';
import type { HopRunRewardPayload } from './game/hopRun/types';
import type { HareVesterRewardPayload } from './game/hareVester/types';
import type { RootLootRewardPayload } from './game/rootLoot/types';
import type { BedtimeResult } from './game/burrowBedtime/progress';
import { isFullSunflowerGarden } from './game/garden';
import {
  SeasonalDecorPreference,
  loadSeasonalDecorPreference,
  resolveEffectiveSeasonTheme,
} from './game/seasonalDecor';
import { createDefaultSave, loadSaveData, saveGameData } from './game/storage';
import {
  ActiveNpcChat,
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatTypeId,
  BrigadeUpgradeKey,
  BunnyAppearance,
  CloudSaveSlotMeta,
  CostumeUnlockEvent,
  CountrysideOrder,
  DecorUnlockEvent,
  FishingBaitId,
  FishingRodId,
  GameSettings,
  GardenSeedId,
  HudSnapshot,
  HudToast,
  LeaderboardEntry,
  SaveData,
  ThemedCarId,
  VillageProjectId,
  WorldEventKind,
  getLevelInfo,
  getMinXpForLevel,
} from './game/types';
import { WORLD_LAYOUT, getRegionAt } from './game/worldData';
import { MerchantTradeOffer } from './game/worldEvents';

const BunnyBrigadeOverlay = lazy(() =>
  import('./components/BunnyBrigadeOverlay').then((m) => ({ default: m.BunnyBrigadeOverlay })),
);
const FishingOverlay = lazy(() =>
  import('./components/FishingOverlay').then((m) => ({ default: m.FishingOverlay })),
);
const HareVesterOverlay = lazy(() =>
  import('./components/HareVesterOverlay').then((m) => ({ default: m.HareVesterOverlay })),
);
const HopRunOverlay = lazy(() =>
  import('./components/HopRunOverlay').then((m) => ({ default: m.HopRunOverlay })),
);
const RootLootOverlay = lazy(() =>
  import('./components/RootLootOverlay').then((m) => ({ default: m.RootLootOverlay })),
);
const BurrowBedtimeOverlay = lazy(() =>
  import('./components/BurrowBedtimeOverlay').then((m) => ({ default: m.BurrowBedtimeOverlay })),
);
const DecorStorePanel = lazy(() =>
  import('./components/DecorStorePanel').then((m) => ({ default: m.DecorStorePanel })),
);
const DecorCollectionModal = lazy(() =>
  import('./components/DecorCollectionModal').then((m) => ({ default: m.DecorCollectionModal })),
);
const CraftStudioModal = lazy(() =>
  import('./components/CraftStudioModal').then((m) => ({ default: m.CraftStudioModal })),
);
const BackpackModal = lazy(() =>
  import('./components/BackpackModal').then((m) => ({ default: m.BackpackModal })),
);
const CustomizeModal = lazy(() =>
  import('./components/CustomizeModal').then((m) => ({ default: m.CustomizeModal })),
);
const GardenModal = lazy(() =>
  import('./components/GardenModal').then((m) => ({ default: m.GardenModal })),
);
const HorseScorecardModal = lazy(() =>
  import('./components/HorseScorecardModal').then((m) => ({ default: m.HorseScorecardModal })),
);
const JournalModal = lazy(() =>
  import('./components/JournalModal').then((m) => ({ default: m.JournalModal })),
);
const MechanicShopModal = lazy(() =>
  import('./components/MechanicShopModal').then((m) => ({ default: m.MechanicShopModal })),
);
const MiniGamesHubModal = lazy(() =>
  import('./components/MiniGamesHubModal').then((m) => ({ default: m.MiniGamesHubModal })),
);
const OrderBoardModal = lazy(() =>
  import('./components/OrderBoardModal').then((m) => ({ default: m.OrderBoardModal })),
);
const PauseModal = lazy(() =>
  import('./components/PauseModal').then((m) => ({ default: m.PauseModal })),
);
const ScoreboardSavesModal = lazy(() =>
  import('./components/ScoreboardSavesModal').then((m) => ({ default: m.ScoreboardSavesModal })),
);
const TackleShopModal = lazy(() =>
  import('./components/TackleShopModal').then((m) => ({ default: m.TackleShopModal })),
);
const UpgradeMapPopupModal = lazy(() =>
  import('./components/UpgradeMapPopupModal').then((m) => ({ default: m.UpgradeMapPopupModal })),
);
const VillageProjectsModal = lazy(() =>
  import('./components/VillageProjectsModal').then((m) => ({ default: m.VillageProjectsModal })),
);
const WorldMapModal = lazy(() =>
  import('./components/WorldMapModal').then((m) => ({ default: m.WorldMapModal })),
);

type ActiveModal =
  | 'none'
  | 'map'
  | 'customize'
  | 'pause'
  | 'backpack'
  | 'board'
  | 'journal'
  | 'orders'
  | 'projects'
  | 'merchant'
  | 'garden'
  | 'seed_shop'
  | 'tackle_shop'
  | 'mechanic_shop'
  | 'minigames_hub'
  | 'upgrade_map'
  | 'decor_collection'
  | 'craft_studio';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BunnyburrowEngine | null>(null);

  const initialSaveRef = useRef(loadSaveData());
  const [appearance, setAppearance] = useState<BunnyAppearance>(
    initialSaveRef.current.appearance,
  );
  const [settings, setSettings] = useState<GameSettings>(initialSaveRef.current.settings);
  const [seasonalPref, setSeasonalPref] = useState<SeasonalDecorPreference>(() =>
    loadSeasonalDecorPreference(),
  );
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [upgradedProjectPopup, setUpgradedProjectPopup] = useState<{
    projectId: VillageProjectId;
    level: number;
  } | null>(null);
  const [selectedGardenPatchId, setSelectedGardenPatchId] = useState<number | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [doorFading, setDoorFading] = useState(false);
  const [activeToast, setActiveToast] = useState<HudToast | null>(null);
  const [activeCostumeUnlock, setActiveCostumeUnlock] = useState<CostumeUnlockEvent | null>(null);
  const [activeDecorUnlock, setActiveDecorUnlock] = useState<DecorUnlockEvent | null>(null);
  const [activeNpcChat, setActiveNpcChat] = useState<ActiveNpcChat | null>(null);
  const [horseScorecard, setHorseScorecard] = useState<HorseScorecardResult | null>(null);
  const [brigadeActive, setBrigadeActive] = useState(false);
  const [hopRunActive, setHopRunActive] = useState(false);
  const [hareVesterActive, setHareVesterActive] = useState(false);
  const [rootLootActive, setRootLootActive] = useState(false);
  const [bedtimeActive, setBedtimeActive] = useState(false);
  const [miniMapMinimized, setMiniMapMinimized] = useState(false);
  const [journalInitialPage, setJournalInitialPage] = useState<
    'bunnies' | 'fish' | 'garden' | 'levels'
  >('bunnies');

  const activeModalRef = useRef<ActiveModal>('none');
  const activeNpcChatRef = useRef<ActiveNpcChat | null>(null);
  useEffect(() => {
    activeModalRef.current = activeModal;
  }, [activeModal]);
  useEffect(() => {
    activeNpcChatRef.current = activeNpcChat;
  }, [activeNpcChat]);

  // Firebase Auth, Single-Document Cloud Save (up to 5 slots), & On-Demand Cached Scoreboard
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudSlots, setCloudSlots] = useState<CloudSaveSlotMeta[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [syncErrorMsg, setSyncErrorMsg] = useState<string | null>(null);

  const userRef = useRef<User | null>(null);
  const userDocMetaRef = useRef<UserCloudDocMeta>({ ...INITIAL_USER_DOC_META });
  const cloudSlotsRef = useRef<CloudSaveSlotMeta[]>([]);
  const hasUnsavedChangesRef = useRef<boolean>(false);
  const autosaveTimerRef = useRef<number | null>(null);
  const flushInFlightRef = useRef<boolean>(false);
  const pullInFlightRef = useRef<Promise<boolean> | null>(null);
  const pendingFlushRef = useRef<{ updateLeaderboard: boolean } | null>(null);
  const lastHiddenAtRef = useRef<number>(0);
  const lastCloudPullAtRef = useRef<number>(0);
  const lastRegionNameRef = useRef<string>(
    getRegionAt(initialSaveRef.current.playerPos.x, initialSaveRef.current.playerPos.z).name,
  );

  const AUTOSAVE_INTERVAL_MS = 3 * 60 * 1000; // 3 minutes
  const TAB_RETURN_MIN_AWAY_MS = 25 * 1000; // Pull latest cloud save when returning after >= 25s away
  const TAB_RETURN_PULL_COOLDOWN_MS = 60 * 1000; // At most 1 background-return read per minute

  const deviceInfo = useDeviceInfo();
  const viewport = useViewportLayout();
  const isTouchMode = resolveTouchControlsEnabled(settings.controlScheme, deviceInfo);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    slotId: initialSaveRef.current.slotId,
    slotName: initialSaveRef.current.slotName,
    playerPos: initialSaveRef.current.playerPos,
    playerYaw: initialSaveRef.current.playerYaw,
    cameraYaw: initialSaveRef.current.cameraYaw,
    region: getRegionAt(initialSaveRef.current.playerPos.x, initialSaveRef.current.playerPos.z).id,
    regionName: getRegionAt(initialSaveRef.current.playerPos.x, initialSaveRef.current.playerPos.z).name,
    currentInteriorId: null,
    currentInteriorName: null,
    score: initialSaveRef.current.score,
    levelInfo: getLevelInfo(
      initialSaveRef.current.xp,
      initialSaveRef.current.rescuedBabies.length,
    ),
    totalXp: initialSaveRef.current.xp,
    carrots: initialSaveRef.current.carrots,
    goldenCarrots: initialSaveRef.current.goldenCarrots,
    clovers: initialSaveRef.current.clovers,
    berries: initialSaveRef.current.berries,
    mushrooms: initialSaveRef.current.mushrooms,
    apples: initialSaveRef.current.apples,
    ordersCompleted: initialSaveRef.current.ordersCompleted,
    trialsCompleted: initialSaveRef.current.trialsCompleted,
    collectedIds: initialSaveRef.current.collectedIds,
    collectedCount: initialSaveRef.current.collectedIds.length,
    totalCollectibles: WORLD_LAYOUT.collectibles.length,
    discoveredLandmarks: initialSaveRef.current.discoveredLandmarks,
    completedQuests: initialSaveRef.current.completedQuests,
    befriendedNpcs: initialSaveRef.current.befriendedNpcs,
    npcPositions: [],
    rescuedBabies: initialSaveRef.current.rescuedBabies,
    babyMapStates: [],
    unlockedCostumes: initialSaveRef.current.unlockedCostumes,
    builtProjects: initialSaveRef.current.builtProjects,
    projectLevels: initialSaveRef.current.projectLevels,
    openedLandChests: initialSaveRef.current.openedLandChests,
    brigadeUpgrades: initialSaveRef.current.brigadeUpgrades,
    garden: initialSaveRef.current.garden,
    boating: initialSaveRef.current.boating,
    fishing: initialSaveRef.current.fishing,
    lodge: initialSaveRef.current.lodge,
    sunflowerBrigadeBonus: isFullSunflowerGarden(initialSaveRef.current.garden, Date.now()),
    hideAndSeekWins: initialSaveRef.current.hideAndSeekWins,
    eventsCompleted: initialSaveRef.current.eventsCompleted,
    brigadeBestScore: initialSaveRef.current.brigadeBestScore,
    brigadeRoadLevel: Math.min(BRIGADE_LEVEL_COUNT, (initialSaveRef.current.brigadeUpgrades.roadCleared ?? 0) + 1),
    bedtime: initialSaveRef.current.bedtime,
    exploredCells: initialSaveRef.current.exploredCells,
    trailPoints: initialSaveRef.current.trailPoints,
    activeOrder: initialSaveRef.current.activeOrder,
    bestTrialTimes: initialSaveRef.current.bestTrialTimes,
    carUpgrades: initialSaveRef.current.carUpgrades,
    activeTrial: null,
    activeFarmMiniGame: null,
    lodgeHuntHud: null,
    activeHideAndSeek: null,
    activeWorldEvent: null,
    activeBoat: null,
    activeMount: null,
    activeRiverRace: null,
    activePieFerry: null,
    activeFishing: null,
    farmHutCount: Math.max(0, initialSaveRef.current.rescuedBabies.length - 20),
    downtownBabyCount: Math.min(20, initialSaveRef.current.rescuedBabies.length),
    fishingHotspots: [],
    canFishHere: false,
    nearWaterLabel: null,
    isSwimming: false,
    nextEventInSec: 90,
    trackedGoal: null,
    nearbyInteractable: null,
    isSprinting: false,
    isAirborne: false,
    isPointerLocked: false,
    decor: initialSaveRef.current.decor,
    activeBurrowRoom: null,
    decorMode: false,
    selectedDecorSpotId: null,
    previewDecorItemId: null,
    decorSelectedPlacement: null,
    decorPreviewPlacement: null,
    decorCanUndo: false,
    lastSavedAt: initialSaveRef.current.lastSavedAt,
  }));

  const updateLocalSlotsPreview = useCallback((save: SaveData, regionName: string) => {
    const levelInfo = getLevelInfo(save.xp, save.rescuedBabies.length);
    const updatedMeta: CloudSaveSlotMeta = {
      slotId: save.slotId,
      slotName: save.slotName,
      score: save.score,
      level: levelInfo.level,
      xp: save.xp,
      regionName,
      carrots: save.carrots,
      clovers: save.clovers,
      completedQuestsCount: save.completedQuests.length,
      furColor: save.appearance.furColor,
      updatedAtMs: save.lastSavedAt || Date.now(),
      saveData: save,
    };
    const nextSlots = [
      updatedMeta,
      ...cloudSlotsRef.current.filter((s) => s.slotId !== save.slotId),
    ].slice(0, MAX_CLOUD_SLOTS);
    cloudSlotsRef.current = nextSlots;
    setCloudSlots(nextSlots);
  }, []);

  const applyCloudSaveLocally = useCallback((nextSave: SaveData) => {
    engineRef.current?.loadSave(nextSave);
    saveGameData(nextSave);
    setAppearance(nextSave.appearance);
    setSettings(nextSave.settings);
  }, []);

  const flushUserDocToCloud = useCallback(
    async (
      u: User,
      save: SaveData,
      regionName: string,
      options?: {
        updateLeaderboard?: boolean;
        slotsOverride?: CloudSaveSlotMeta[];
        forceOverwrite?: boolean;
      },
    ): Promise<{ ok: boolean; queued?: boolean; errorMessage: string | null }> => {
      if (flushInFlightRef.current) {
        // Never drop a milestone/level-up save while another write is in flight — queue it,
        // and return ok: true (queued) so callers never misreport a queued write as a sync error!
        pendingFlushRef.current = {
          updateLeaderboard: Boolean(
            pendingFlushRef.current?.updateLeaderboard || options?.updateLeaderboard,
          ),
        };
        return { ok: true, queued: true, errorMessage: null };
      }

      flushInFlightRef.current = true;
      setSyncStatus('syncing');

      let saveOk = false;
      let errMessage: string | null = null;
      let saveToPersist = save;
      let slotsToUse = options?.slotsOverride ?? cloudSlotsRef.current;

      try {
        // Self-recover if initial cloud load failed earlier so Sync Now / level-ups always work
        if (!userDocMetaRef.current.loaded) {
          const loaded = await loadUserCloudState(u, true);
          userDocMetaRef.current = loaded.meta;
          lastCloudPullAtRef.current = Date.now();
          if (loaded.slots.length > 0 && !options?.slotsOverride) {
            slotsToUse = loaded.slots;
          }
          if (!options?.forceOverwrite && loaded.activeSave && loaded.activeSave.slotId === save.slotId) {
            const reconciled = reconcileSameSlotSaves(save, loaded.activeSave);
            saveToPersist = reconciled.merged;
            if (reconciled.shouldApplyLocally) {
              applyCloudSaveLocally(reconciled.merged);
            }
          }
        }

        const res = await saveUserCloudState(
          u,
          saveToPersist,
          slotsToUse,
          regionName,
          userDocMetaRef.current,
          { forceOverwrite: options?.forceOverwrite },
        );
        userDocMetaRef.current = res.meta;
        cloudSlotsRef.current = res.slots;
        setCloudSlots(res.slots);
        if (
          !options?.forceOverwrite &&
          (res.reconciledSave.xp > saveToPersist.xp || res.reconciledSave.score > saveToPersist.score)
        ) {
          applyCloudSaveLocally(res.reconciledSave);
        }
        hasUnsavedChangesRef.current = false;
        saveOk = true;
      } catch (err) {
        errMessage = describeSyncError(err);
        // Keep local save intact and leave dirty flag set for retry
      }

      if (options?.updateLeaderboard && saveOk) {
        try {
          await syncLeaderboardMilestone(u, saveToPersist, true);
          const cached = getCachedLeaderboard();
          if (cached) {
            setLeaderboard(cached.entries);
          }
        } catch {
          // Logged via handleFirestoreError
        }
      }

      flushInFlightRef.current = false;
      setSyncStatus(saveOk ? 'synced' : 'error');
      setSyncErrorMsg(saveOk ? null : errMessage);

      // Drain any queued milestone save (e.g. rapid back-to-back level-up) immediately
      const queued = pendingFlushRef.current;
      if (queued && userRef.current && userRef.current.uid === u.uid) {
        pendingFlushRef.current = null;
        const latest = engineRef.current?.getSaveData();
        if (latest) {
          void flushUserDocToCloud(u, latest, lastRegionNameRef.current, {
            updateLeaderboard: queued.updateLeaderboard,
          });
        }
      }

      return { ok: saveOk, errorMessage: saveOk ? null : errMessage };
    },
    [applyCloudSaveLocally],
  );

  const resetAutosaveTimer = useCallback(() => {
    if (autosaveTimerRef.current !== null) {
      window.clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }
    if (!userRef.current) return;

    const scheduleNext = () => {
      autosaveTimerRef.current = window.setTimeout(async () => {
        autosaveTimerRef.current = null;
        const u = userRef.current;
        if (!u) return;
        if (hasUnsavedChangesRef.current) {
          const latest = engineRef.current?.getSaveData();
          if (latest) {
            await flushUserDocToCloud(u, latest, lastRegionNameRef.current);
          }
        }
        if (userRef.current) {
          scheduleNext();
        }
      }, AUTOSAVE_INTERVAL_MS);
    };

    scheduleNext();
  }, [AUTOSAVE_INTERVAL_MS, flushUserDocToCloud]);

  // Mount Three.js Engine
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = mountBunnyburrowEngine(mount, initialSaveRef.current, {
      onHudUpdate: (snapshot) => {
        lastRegionNameRef.current = snapshot.regionName;
        setHud(snapshot);
      },
      onToast: (toast) => {
        const isMilestone =
          toast.kind === 'level' ||
          toast.kind === 'discovery' ||
          toast.kind === 'quest' ||
          toast.kind === 'trial' ||
          toast.kind === 'rescue' ||
          Boolean(toast.lines && toast.lines.length > 0);
        setActiveToast((prev) => {
          const prevMilestone =
            prev &&
            (prev.kind === 'level' ||
              prev.kind === 'discovery' ||
              prev.kind === 'quest' ||
              prev.kind === 'trial' ||
              prev.kind === 'rescue');
          if (prevMilestone && !isMilestone) {
            return prev;
          }
          return toast;
        });
      },
      onDismissToast: () => {
        setActiveToast((prev) => (prev?.sticky ? null : prev));
      },
      onShortcut: (action) => {
        if (action === 'pause') {
          if (activeNpcChatRef.current) {
            setActiveNpcChat(null);
            return;
          }
          if (activeModalRef.current !== 'none') {
            setActiveModal('none');
            return;
          }
          setActiveModal('pause');
          return;
        }
        if (action === 'seed_shop') {
          setSelectedGardenPatchId(null);
        }
        if (action === 'brigade') {
          setActiveNpcChat(null);
          setActiveModal('none');
          engineRef.current?.setSuspended(true);
          setBrigadeActive(true);
          return;
        }
        if (action === 'hop_run') {
          setActiveNpcChat(null);
          setActiveModal('none');
          engineRef.current?.setSuspended(true);
          setHopRunActive(true);
          return;
        }
        if (action === 'hare_vester') {
          setActiveNpcChat(null);
          setActiveModal('none');
          engineRef.current?.setSuspended(true);
          setHareVesterActive(true);
          return;
        }
        if (action === 'root_loot') {
          setActiveNpcChat(null);
          setActiveModal('none');
          engineRef.current?.setSuspended(true);
          setRootLootActive(true);
          return;
        }
        if (action === 'burrow_bedtime') {
          setActiveNpcChat(null);
          setActiveModal('none');
          engineRef.current?.setSuspended(true);
          setBedtimeActive(true);
          return;
        }
        setActiveNpcChat(null);
        setActiveModal((current) => (current === action ? 'none' : action));
      },
      onOpenGardenPatch: (patchId) => {
        setSelectedGardenPatchId(patchId);
        setActiveModal('garden');
      },
      onHorseScorecard: (result) => {
        setHorseScorecard(result);
      },
      onContextLost: (lost) => {
        setContextLost(lost);
      },
      onDoorTransition: (fadingOut) => {
        setDoorFading(fadingOut);
      },
      onNpcChat: (chat) => {
        setActiveNpcChat(chat);
      },
      onCostumeUnlock: (event) => {
        setActiveToast(null);
        setActiveDecorUnlock(null);
        setActiveCostumeUnlock(event);
      },
      onDecorUnlock: (event) => {
        setActiveToast(null);
        setActiveCostumeUnlock(null);
        setActiveDecorUnlock(event);
      },
      onSaveChange: (save, regionName, reason: SaveMilestoneReason) => {
        lastRegionNameRef.current = regionName;
        hasUnsavedChangesRef.current = true;
        const currentUser = userRef.current;
        if (!currentUser) return;

        updateLocalSlotsPreview(save, regionName);

        // Immediate Firestore save ONLY on big milestones (level-up, brand-new fish species,
        // side/river/fishing quest completed) or explicit manual Save Now click.
        const isMajorMilestone =
          reason === 'level_up' || reason === 'new_fish' || reason === 'quest_complete';
        if (isMajorMilestone || reason === 'manual') {
          resetAutosaveTimer();
          void flushUserDocToCloud(currentUser, save, regionName, {
            updateLeaderboard: isMajorMilestone,
          });
        }
      },
    });
    engineRef.current = engine;

    return () => {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [flushUserDocToCloud, resetAutosaveTimer, updateLocalSlotsPreview]);

  /**
   * Two-way, anti-downlevel cloud reconciliation (1 Firestore read, 0–1 write).
   * Used on sign-in, when returning to an already-open tab after playing on another device,
   * and when clicking "Sync Now".
   */
  const pullAndReconcileFromCloud = useCallback(
    async (
      u: User,
      options?: {
        forcePush?: boolean;
        updateLeaderboard?: boolean;
        notifyIfPulled?: boolean;
      },
    ): Promise<boolean> => {
      // Deduplicate concurrent pulls so auth init, tab focus, and manual clicks never race into false errors
      if (pullInFlightRef.current) {
        if (!options?.forcePush) {
          return pullInFlightRef.current;
        }
        try {
          await pullInFlightRef.current;
        } catch {
          // Continue with fresh manual sync
        }
      }

      const runPull = async (): Promise<boolean> => {
        setSyncStatus('syncing');

        const localNow = engineRef.current?.getSaveData() ?? initialSaveRef.current;
        const localRegion = getRegionAt(localNow.playerPos.x, localNow.playerPos.z).name;

        let synced = false;
        let errMessage: string | null = null;

        try {
          const loaded = await loadUserCloudState(u, true);
          if (userRef.current?.uid !== u.uid) return true;

          userDocMetaRef.current = loaded.meta;
          cloudSlotsRef.current = loaded.slots;
          setCloudSlots(loaded.slots);
          lastCloudPullAtRef.current = Date.now();

          if (!loaded.activeSave) {
            // Brand-new cloud account: seed single users/{uid} doc once with local progress
            const flushRes = await flushUserDocToCloud(u, localNow, localRegion, {
              updateLeaderboard: options?.updateLeaderboard,
            });
            synced = flushRes.ok;
            if (!flushRes.ok && flushRes.errorMessage) {
              errMessage = flushRes.errorMessage;
            }
          } else {
            // Progress-preserving smart merge: NEVER lets a lower-level device downlevel a higher-level device!
            const reconciled = reconcileSameSlotSaves(localNow, loaded.activeSave);
            const mergedRegion = getRegionAt(
              reconciled.merged.playerPos.x,
              reconciled.merged.playerPos.z,
            ).name;

            if (reconciled.shouldApplyLocally) {
              applyCloudSaveLocally(reconciled.merged);
              updateLocalSlotsPreview(reconciled.merged, mergedRegion);
              if (options?.notifyIfPulled && reconciled.cloudWasAhead) {
                const lvl = getLevelInfo(
                  reconciled.merged.xp,
                  reconciled.merged.rescuedBabies.length,
                ).level;
                setActiveToast({
                  id: `cloud_pull_${Date.now()}`,
                  kind: 'info',
                  title: `Synced from Other Device · Lv.${lvl}`,
                  subtitle: `${reconciled.merged.score.toLocaleString()} pts loaded safely!`,
                  createdAt: Date.now(),
                });
              }
            }

            const needsCloudWrite =
              options?.forcePush || reconciled.shouldPushToCloud || loaded.migratedFromLegacy;

            if (needsCloudWrite) {
              const flushRes = await flushUserDocToCloud(u, reconciled.merged, mergedRegion, {
                slotsOverride: loaded.slots,
                updateLeaderboard: options?.updateLeaderboard,
              });
              synced = flushRes.ok;
              if (!flushRes.ok && flushRes.errorMessage) {
                errMessage = flushRes.errorMessage;
              }
            } else {
              hasUnsavedChangesRef.current = false;
              synced = true;
              if (options?.updateLeaderboard) {
                try {
                  await syncLeaderboardMilestone(u, reconciled.merged, true);
                  const cached = getCachedLeaderboard();
                  if (cached) setLeaderboard(cached.entries);
                } catch {
                  // Logged via handleFirestoreError
                }
              }
            }
          }
        } catch (err) {
          errMessage = describeSyncError(err);
        }

        if (!flushInFlightRef.current) {
          setSyncStatus(synced ? 'synced' : 'error');
          setSyncErrorMsg(
            synced ? null : (errMessage ?? 'Could not reach cloud save — tap Sync Now to retry.'),
          );
        }
        return synced;
      };

      const promise = runPull().finally(() => {
        if (pullInFlightRef.current === promise) {
          pullInFlightRef.current = null;
        }
      });
      pullInFlightRef.current = promise;
      return promise;
    },
    [applyCloudSaveLocally, flushUserDocToCloud, updateLocalSlotsPreview],
  );

  // Firebase Auth: Load single users/{uid} doc ONCE on sign-in & reconcile safely without ever downleveling
  useEffect(() => {
    let cancelled = false;
    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      if (cancelled) return;
      userRef.current = nextUser;
      setUser(nextUser);
      setAuthLoading(false);

      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      userDocMetaRef.current = { ...INITIAL_USER_DOC_META };
      pendingFlushRef.current = null;

      if (!nextUser) {
        cloudSlotsRef.current = [];
        hasUnsavedChangesRef.current = false;
        clearCloudSyncSessionCache();
        setCloudSlots([]);
        setLeaderboard([]);
        setSyncStatus('idle');
        setSyncErrorMsg(null);
        return;
      }

      setSlotsLoading(true);
      try {
        await pullAndReconcileFromCloud(nextUser);
      } finally {
        if (!cancelled) {
          setSlotsLoading(false);
          if (userRef.current) {
            resetAutosaveTimer();
          }
        }
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }
    };
  }, [pullAndReconcileFromCloud, resetAutosaveTimer]);

  // Tab Hide/Close: flush dirty changes. Tab Return (after >= 25s away): pull latest from other device!
  useEffect(() => {
    let lastFlushAttemptAt = 0;
    const flushIfDirty = () => {
      const now = Date.now();
      if (now - lastFlushAttemptAt < 1500) return;
      const u = userRef.current;
      if (!u || !hasUnsavedChangesRef.current || flushInFlightRef.current) return;
      const latest = engineRef.current?.getSaveData();
      if (!latest) return;
      lastFlushAttemptAt = now;
      resetAutosaveTimer();
      void flushUserDocToCloud(u, latest, lastRegionNameRef.current);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        lastHiddenAtRef.current = Date.now();
        flushIfDirty();
      } else if (document.visibilityState === 'visible') {
        const u = userRef.current;
        if (!u) return;
        const now = Date.now();
        const awayMs = lastHiddenAtRef.current > 0 ? now - lastHiddenAtRef.current : 0;
        const sinceLastPull = now - lastCloudPullAtRef.current;
        if (awayMs >= TAB_RETURN_MIN_AWAY_MS && sinceLastPull >= TAB_RETURN_PULL_COOLDOWN_MS) {
          void pullAndReconcileFromCloud(u, { notifyIfPulled: true });
        }
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flushIfDirty);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flushIfDirty);
    };
  }, [
    TAB_RETURN_MIN_AWAY_MS,
    TAB_RETURN_PULL_COOLDOWN_MS,
    flushUserDocToCloud,
    pullAndReconcileFromCloud,
    resetAutosaveTimer,
  ]);

  const reconcileWithOwnLeaderboardEntry = useCallback(
    (entries: LeaderboardEntry[]) => {
      const u = userRef.current;
      if (!u) return;
      const selfEntry = entries.find((e) => e.uid === u.uid);
      if (!selfEntry) return;

      const localNow = engineRef.current?.getSaveData();
      if (!localNow) return;

      const matchesActiveAdventure =
        !selfEntry.activeSlotName ||
        selfEntry.activeSlotName === localNow.slotName ||
        cloudSlotsRef.current.length <= 1;
      if (!matchesActiveAdventure) return;

      const localLvl = getLevelInfo(localNow.xp, localNow.rescuedBabies.length).level;
      if (selfEntry.level <= localLvl && selfEntry.score <= localNow.score) return;

      const nextXp = Math.max(localNow.xp, getMinXpForLevel(selfEntry.level));
      const nextScore = Math.max(localNow.score, selfEntry.score);
      const nextLevel = getLevelInfo(nextXp, localNow.rescuedBabies.length).level;

      const merged: SaveData = {
        ...localNow,
        xp: nextXp,
        level: nextLevel,
        score: nextScore,
        lastSavedAt: Date.now(),
      };
      const regionName = getRegionAt(merged.playerPos.x, merged.playerPos.z).name;
      applyCloudSaveLocally(merged);
      updateLocalSlotsPreview(merged, regionName);
      hasUnsavedChangesRef.current = true;
    },
    [applyCloudSaveLocally, updateLocalSlotsPreview],
  );

  const handleLoadLeaderboard = useCallback(
    async (forceRefresh = false) => {
      if (!userRef.current) return;
      const cached = getCachedLeaderboard();
      if (!forceRefresh && cached) {
        setLeaderboard(cached.entries);
        reconcileWithOwnLeaderboardEntry(cached.entries);
      }
      setLeaderboardLoading(!cached || forceRefresh);
      try {
        const entries = await fetchLeaderboardCached(forceRefresh);
        setLeaderboard(entries);
        reconcileWithOwnLeaderboardEntry(entries);
      } catch {
        // Keep cached entries if network fails
      } finally {
        setLeaderboardLoading(false);
      }
    },
    [reconcileWithOwnLeaderboardEntry],
  );

  const handleManualCloudSync = useCallback(async () => {
    const u = userRef.current;
    if (!u) return;
    resetAutosaveTimer();
    await pullAndReconcileFromCloud(u, {
      forcePush: true,
      updateLeaderboard: true,
      notifyIfPulled: true,
    });
    await handleLoadLeaderboard(true);
  }, [handleLoadLeaderboard, pullAndReconcileFromCloud, resetAutosaveTimer]);

  // Pause movement physics & 3D rendering when any modal or full-screen mini-game is open
  useEffect(() => {
    const anyFullScreen =
      brigadeActive || hopRunActive || hareVesterActive || rootLootActive || bedtimeActive;
    const anyMenuOpen = activeModal !== 'none' || Boolean(horseScorecard);
    engineRef.current?.setPaused(anyMenuOpen || anyFullScreen);
    if (anyMenuOpen || anyFullScreen) {
      setActiveNpcChat(null);
    }
  }, [activeModal, horseScorecard, brigadeActive, hopRunActive, hareVesterActive, rootLootActive, bedtimeActive]);

  // Auto-expire single HUD toast cleanly (sticky hint cards stay open until tapped or walked away)
  useEffect(() => {
    if (!activeToast || activeToast.sticky) return;
    const isMilestone =
      activeToast.kind === 'level' ||
      activeToast.kind === 'discovery' ||
      activeToast.kind === 'quest' ||
      activeToast.kind === 'trial' ||
      activeToast.kind === 'rescue';
    const ttl =
      activeToast.lines && activeToast.lines.length > 0
        ? 6500
        : activeToast.kind === 'rescue'
          ? 3600
          : isMilestone
            ? 3200
            : activeToast.kind === 'fish'
              ? 2700
              : 2100;
    const timer = window.setTimeout(() => {
      setActiveToast(null);
    }, ttl);
    return () => clearTimeout(timer);
  }, [activeToast]);

  // Auto-expire costume unlock celebration banner cleanly
  useEffect(() => {
    if (!activeCostumeUnlock) return;
    const timer = window.setTimeout(() => {
      setActiveCostumeUnlock(null);
    }, 7000);
    return () => clearTimeout(timer);
  }, [activeCostumeUnlock]);

  // Auto-expire furniture/decor unlock celebration popup cleanly
  useEffect(() => {
    if (!activeDecorUnlock) return;
    const timer = window.setTimeout(() => {
      setActiveDecorUnlock(null);
    }, 7500);
    return () => clearTimeout(timer);
  }, [activeDecorUnlock]);

  const handleChangeAppearance = (next: BunnyAppearance) => {
    setAppearance(next);
    engineRef.current?.setAppearance(next);
  };

  const handleWearUnlockedCostume = (next: BunnyAppearance) => {
    handleChangeAppearance(next);
    setActiveCostumeUnlock(null);
  };

  const handlePlaceUnlockedDecor = (itemId: string) => {
    setActiveDecorUnlock(null);
    if (!hud.decorMode) {
      engineRef.current?.setDecorMode(true);
    }
    engineRef.current?.startDecorPreview(itemId);
  };

  const [decorCollectionHighlightId, setDecorCollectionHighlightId] = useState<string | null>(null);

  const handleOpenDecorCollection = () => {
    setDecorCollectionHighlightId(activeDecorUnlock?.itemId ?? null);
    setActiveDecorUnlock(null);
    setActiveModal('decor_collection');
  };

  const handleChangeSettings = (next: GameSettings) => {
    setSettings(next);
    engineRef.current?.setSettings(next);
  };

  const handleSaveNow = () => {
    // engine.saveNow() triggers onSaveChange with reason='manual', which flushes once to cloud
    engineRef.current?.saveNow();
  };

  const handleResetProgress = () => {
    if (!engineRef.current) return;
    const fresh = engineRef.current.resetProgress();
    setAppearance(fresh.appearance);
    setSettings(fresh.settings);
    setActiveToast(null);
    setActiveCostumeUnlock(null);
    setActiveDecorUnlock(null);
    const u = userRef.current;
    if (u) {
      resetAutosaveTimer();
      void flushUserDocToCloud(u, fresh, 'Cloverfield Village', { forceOverwrite: true });
    }
  };

  const handleRegrowHarvest = () => {
    const count = engineRef.current?.regrowCountryside() ?? 0;
    if (count > 0) {
      setActiveToast({
        id: `regrow_${Date.now()}`,
        kind: 'clover',
        title: 'Countryside Harvest Regrown!',
        subtitle: `${count} fresh carrots, berries, mushrooms & clovers sprouted!`,
        createdAt: Date.now(),
      });
    } else {
      setActiveToast({
        id: `regrow_full_${Date.now()}`,
        kind: 'info',
        title: 'Fields Are Already Full!',
        subtitle: 'Explore the 5 regions to gather glowing treasures.',
        createdAt: Date.now(),
      });
    }
  };

  const handleSignIn = async () => {
    await signInWithGoogle();
  };

  const handleSignOut = async () => {
    const u = userRef.current;
    const latest = engineRef.current?.getSaveData();
    if (u && latest) {
      try {
        if (hasUnsavedChangesRef.current) {
          await flushUserDocToCloud(u, latest, lastRegionNameRef.current);
        }
        await syncLeaderboardMilestone(u, latest, false);
      } catch {
        // Ignore network errors during sign-out
      }
    }
    try {
      await signOutGoogle();
    } catch {
      // Ignore transient Safari IndexedDB/network errors during sign-out
    }
  };

  const handleSwitchSlot = async (slotId: string) => {
    const u = userRef.current;
    if (!u) return;
    const current = engineRef.current?.getSaveData();
    if (current) {
      updateLocalSlotsPreview(current, lastRegionNameRef.current);
    }
    const target = cloudSlotsRef.current.find((s) => s.slotId === slotId);
    if (!target) return;

    const targetSave: SaveData = { ...target.saveData, lastSavedAt: Date.now() };
    engineRef.current?.loadSave(targetSave);
    saveGameData(targetSave);
    setAppearance(targetSave.appearance);
    setSettings(targetSave.settings);
    resetAutosaveTimer();
    await flushUserDocToCloud(u, targetSave, target.regionName, {
      updateLeaderboard: true,
      slotsOverride: cloudSlotsRef.current,
    });
  };

  const handleCreateSlot = async (slotName: string) => {
    const u = userRef.current;
    if (!u || cloudSlotsRef.current.length >= MAX_CLOUD_SLOTS) return;
    const current = engineRef.current?.getSaveData();
    if (current) {
      updateLocalSlotsPreview(current, lastRegionNameRef.current);
    }
    const newSlotId = `slot_${Date.now().toString(36)}`;
    const freshSave = createDefaultSave(newSlotId, slotName.trim().slice(0, 40));
    engineRef.current?.loadSave(freshSave);
    saveGameData(freshSave);
    setAppearance(freshSave.appearance);
    setSettings(freshSave.settings);
    resetAutosaveTimer();
    await flushUserDocToCloud(u, freshSave, 'Cloverfield Village', {
      updateLeaderboard: true,
      slotsOverride: cloudSlotsRef.current,
    });
  };

  const handleRenameSlot = async (slotId: string, newName: string) => {
    const u = userRef.current;
    if (!u) return;
    const clean = newName.trim().slice(0, 40);
    if (!clean) return;
    const current = engineRef.current?.getSaveData();
    if (current && current.slotId === slotId) {
      const updated = { ...current, slotName: clean, lastSavedAt: Date.now() };
      engineRef.current?.loadSave(updated);
      saveGameData(updated);
      resetAutosaveTimer();
      await flushUserDocToCloud(u, updated, lastRegionNameRef.current, {
        updateLeaderboard: true,
        slotsOverride: cloudSlotsRef.current,
      });
    } else {
      const updatedSlots = cloudSlotsRef.current.map((s) =>
        s.slotId === slotId
          ? { ...s, slotName: clean, saveData: { ...s.saveData, slotName: clean } }
          : s,
      );
      cloudSlotsRef.current = updatedSlots;
      setCloudSlots(updatedSlots);
      if (current) {
        resetAutosaveTimer();
        await flushUserDocToCloud(u, current, lastRegionNameRef.current, {
          slotsOverride: updatedSlots,
        });
      }
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    const u = userRef.current;
    if (!u || cloudSlotsRef.current.length <= 1) return;
    const remaining = cloudSlotsRef.current.filter((s) => s.slotId !== slotId);
    cloudSlotsRef.current = remaining;
    setCloudSlots(remaining);

    const active = engineRef.current?.getSaveData();
    if (hud.slotId === slotId && remaining.length > 0) {
      const fallback = remaining[0];
      const fallbackSave: SaveData = { ...fallback.saveData, lastSavedAt: Date.now() };
      engineRef.current?.loadSave(fallbackSave);
      saveGameData(fallbackSave);
      setAppearance(fallbackSave.appearance);
      setSettings(fallbackSave.settings);
      resetAutosaveTimer();
      await flushUserDocToCloud(u, fallbackSave, fallback.regionName, {
        updateLeaderboard: true,
        slotsOverride: remaining,
      });
    } else if (active) {
      resetAutosaveTimer();
      await flushUserDocToCloud(u, active, lastRegionNameRef.current, {
        slotsOverride: remaining,
      });
    }
  };

  const handleChangeSeasonalPref = useCallback((next: SeasonalDecorPreference) => {
    setSeasonalPref(next);
    engineRef.current?.setSeasonalDecorPreference(next);
  }, []);

  const handleTouchMove = useCallback((x: number, y: number, sprint: boolean) => {
    engineRef.current?.setVirtualMove(x, y, sprint);
  }, []);

  const handleTouchJump = useCallback(() => {
    engineRef.current?.triggerJump();
  }, []);

  const handleTouchBoost = useCallback((active: boolean) => {
    engineRef.current?.setTouchBoost(active);
  }, []);

  const handleTouchSqueak = useCallback(() => {
    engineRef.current?.triggerSqueak();
  }, []);

  const handleTouchInteract = useCallback(() => {
    engineRef.current?.triggerInteract();
  }, []);

  const handleUnlockBoat = useCallback((boatId: BoatTypeId) => {
    return engineRef.current?.unlockBoat(boatId) ?? false;
  }, []);

  const handleSelectFavoriteBoat = useCallback((boatId: BoatTypeId) => {
    engineRef.current?.selectFavoriteBoat(boatId);
  }, []);

  const handleSetBoatPaint = useCallback((paintId: BoatPaintId) => {
    return engineRef.current?.setBoatPaint(paintId) ?? false;
  }, []);

  const handleSetBoatFlag = useCallback((flagId: BoatFlagId) => {
    return engineRef.current?.setBoatFlag(flagId) ?? false;
  }, []);

  const handleSetBoatDecor = useCallback((decorId: BoatDecorId) => {
    return engineRef.current?.setBoatDecor(decorId) ?? false;
  }, []);

  const handleSummonFavoriteBoat = useCallback(() => {
    return engineRef.current?.spawnFavoriteBoatNearby() ?? false;
  }, []);

  const handleUpgradeCar = useCallback((carId: ThemedCarId) => {
    return engineRef.current?.upgradeCar(carId) ?? { ok: false, reason: 'Garage is still opening.' };
  }, []);

  const handleSummonCar = useCallback((carId: ThemedCarId) => {
    engineRef.current?.summonCarToGarage(carId);
  }, []);

  const handleStartRiverRace = useCallback(() => {
    return engineRef.current?.startRiverRace() ?? false;
  }, []);

  const handleStartPieFerry = useCallback(() => {
    return engineRef.current?.startPieFerry() ?? false;
  }, []);

  const handleStartFishing = useCallback(() => {
    engineRef.current?.enterFishingMode();
  }, []);

  const handleExitFishing = useCallback(() => {
    engineRef.current?.exitFishingMode();
  }, []);

  const handleFishingActionPress = useCallback((pressed: boolean) => {
    engineRef.current?.setFishingActionPressed(pressed);
  }, []);

  const handleResolveFishingCatch = useCallback((action: 'keep' | 'release') => {
    engineRef.current?.resolveFishingCatch(action);
  }, []);

  const handleClaimFreeRod = useCallback(() => {
    return engineRef.current?.claimFreeTwigRod() ?? false;
  }, []);

  const handleBuyFishingRod = useCallback((rodId: FishingRodId) => {
    return engineRef.current?.buyFishingRod(rodId) ?? false;
  }, []);

  const handleEquipFishingRod = useCallback((rodId: FishingRodId) => {
    return engineRef.current?.equipFishingRod(rodId) ?? false;
  }, []);

  const handleBuyFishingBait = useCallback((baitId: FishingBaitId) => {
    return engineRef.current?.buyFishingBait(baitId) ?? false;
  }, []);

  const handleSelectFishingBait = useCallback((baitId: FishingBaitId) => {
    return engineRef.current?.selectFishingBait(baitId) ?? false;
  }, []);

  const handleMarkFishingTutorialSeen = useCallback(() => {
    engineRef.current?.markFishingTutorialSeen();
  }, []);

  const handleOpenFishJournal = useCallback(() => {
    setJournalInitialPage('fish');
    setActiveModal('journal');
  }, []);

  const handleBrigadeWin = useCallback(
    (level: number) => engineRef.current?.recordBrigadeWin(level) ?? null,
    [],
  );

  const handleBuyBrigadeUpgrade = useCallback((key: BrigadeUpgradeKey) => {
    return engineRef.current?.buyBrigadeUpgrade(key) ?? false;
  }, []);

  const handleBuildProject = useCallback((projectId: VillageProjectId) => {
    const ok = engineRef.current?.buildVillageProject(projectId) ?? false;
    if (ok) {
      setUpgradedProjectPopup({ projectId, level: 1 });
      setActiveModal('upgrade_map');
    }
    return ok;
  }, []);

  const handleUpgradeProject = useCallback(
    (projectId: VillageProjectId) => {
      const prevLevel = Math.max(1, hud.projectLevels?.[projectId] ?? 1);
      const ok = engineRef.current?.upgradeVillageProject(projectId) ?? false;
      if (ok) {
        setUpgradedProjectPopup({ projectId, level: prevLevel + 1 });
        setActiveModal('upgrade_map');
      }
      return ok;
    },
    [hud.projectLevels],
  );

  const handlePortalFlyToProject = useCallback((projectId: VillageProjectId) => {
    setActiveModal('none');
    setUpgradedProjectPopup(null);
    window.setTimeout(() => {
      engineRef.current?.portalFlyToProject(projectId);
    }, 60);
  }, []);

  const handleStartHideAndSeek = useCallback(() => {
    return engineRef.current?.startHideAndSeek() ?? false;
  }, []);

  const handleCancelHideAndSeek = useCallback(() => {
    engineRef.current?.cancelHideAndSeek();
  }, []);

  const handleTriggerWorldEvent = useCallback((kind?: WorldEventKind) => {
    engineRef.current?.triggerWorldEvent(kind);
  }, []);

  const handleExecuteMerchantTrade = useCallback((offer: MerchantTradeOffer) => {
    return engineRef.current?.executeMerchantTrade(offer) ?? false;
  }, []);

  const handleDeliverOrder = useCallback((order: CountrysideOrder) => {
    return engineRef.current?.deliverOrder(order) ?? false;
  }, []);

  const handleDeliverAllReady = useCallback(() => {
    return engineRef.current?.deliverAllReadyOrders() ?? { count: 0, xp: 0, score: 0 };
  }, []);

  const handleTrackOrder = useCallback((order: CountrysideOrder) => {
    engineRef.current?.selectActiveOrder(order);
  }, []);

  const handlePlantGardenSeed = useCallback((patchId: number, seedId: GardenSeedId) => {
    return engineRef.current?.plantGardenSeed(patchId, seedId) ?? false;
  }, []);

  const handleBuyGardenSeed = useCallback((seedId: GardenSeedId, qty = 1) => {
    return engineRef.current?.buyGardenSeed(seedId, qty) ?? false;
  }, []);

  const handleUnlockGardenPatches = useCallback(() => {
    return engineRef.current?.unlockGardenPatches() ?? false;
  }, []);

  const handleOpenBrigade = useCallback(() => {
    setActiveNpcChat(null);
    setActiveModal('none');
    engineRef.current?.setSuspended(true);
    setBrigadeActive(true);
  }, []);

  const handleExitBrigade = useCallback(() => {
    setBrigadeActive(false);
    engineRef.current?.setSuspended(false);
  }, []);

  const handleLaunchMiniGame = useCallback((gameId: LaunchableMiniGameId) => {
    if (gameId === 'brigade') {
      handleOpenBrigade();
      return;
    }
    if (gameId === 'hop_run') {
      setActiveNpcChat(null);
      setActiveModal('none');
      engineRef.current?.setSuspended(true);
      setHopRunActive(true);
      return;
    }
    if (gameId === 'hare_vester') {
      setActiveNpcChat(null);
      setActiveModal('none');
      engineRef.current?.setSuspended(true);
      setHareVesterActive(true);
      return;
    }
    if (gameId === 'root_loot') {
      setActiveNpcChat(null);
      setActiveModal('none');
      engineRef.current?.setSuspended(true);
      setRootLootActive(true);
      return;
    }
    if (gameId === 'burrow_bedtime') {
      setActiveNpcChat(null);
      setActiveModal('none');
      engineRef.current?.setSuspended(true);
      setBedtimeActive(true);
      return;
    }
    setActiveModal('none');
    engineRef.current?.launchMiniGame(gameId);
  }, [handleOpenBrigade]);

  const handleHopRunReward = useCallback((reward: HopRunRewardPayload) => {
    engineRef.current?.recordHopRunResult(reward);
  }, []);

  const handleExitHopRun = useCallback(() => {
    setHopRunActive(false);
    engineRef.current?.setSuspended(false);
  }, []);

  const handleHareVesterReward = useCallback((reward: HareVesterRewardPayload) => {
    engineRef.current?.recordHareVesterResult(reward);
  }, []);

  const handleExitHareVester = useCallback(() => {
    setHareVesterActive(false);
    engineRef.current?.setSuspended(false);
  }, []);

  const handleRootLootReward = useCallback((reward: RootLootRewardPayload) => {
    engineRef.current?.recordRootLootResult(reward);
  }, []);

  const handleExitRootLoot = useCallback(() => {
    setRootLootActive(false);
    engineRef.current?.setSuspended(false);
  }, []);

  const handleBedtimeFinished = useCallback(
    (result: BedtimeResult) => engineRef.current?.recordBedtimeResult(result) ?? null,
    [],
  );

  const handleExitBedtime = useCallback(() => {
    setBedtimeActive(false);
    engineRef.current?.setSuspended(false);
  }, []);

  const handleToggleHopRunMute = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      engineRef.current?.setSettings(next);
      return next;
    });
  }, []);

  const fullScreenMiniGame =
    brigadeActive || hopRunActive || hareVesterActive || rootLootActive || bedtimeActive;

  return (
    <main
      className="relative h-dvh w-dvw overflow-hidden bg-[#a7dcf2]"
      style={{ height: '100dvh' }}
    >
      {/* Dedicated isolated WebGL canvas container (cleanly hidden during full-screen mini-games) */}
      <div ref={canvasMountRef} className={`h-full w-full ${fullScreenMiniGame ? 'invisible' : ''}`} />

      {/* Smooth warm dark fade overlay when stepping through cottage/burrow/lodge doors */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-35 bg-[#18120d] transition-opacity duration-150 ${
          doorFading ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Fallback message if WebGL context is temporarily lost */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#e9f7ee] p-6 text-center text-[#1d3526]">
          <div className="max-w-sm rounded-3xl border-2 border-[#8cd4a1] bg-white p-6 shadow-xl">
            <h1 className="font-display text-xl">Restoring Countryside View</h1>
            <p className="mt-2 text-xs text-[#4b6855]">
              Your graphics context was paused by the browser. Bunnyburrow will resume
              automatically in a moment.
            </p>
          </div>
        </div>
      )}

      {/* Semantic HUD Overlay (hidden during active fishing or full-screen mini-games) */}
      {!hud.activeFishing && !fullScreenMiniGame && (
        <TopHud
          hud={hud}
          isTouchMode={isTouchMode}
          user={user}
          onOpenBackpack={() => setActiveModal((m) => (m === 'backpack' ? 'none' : 'backpack'))}
          onOpenJournal={() => {
            setJournalInitialPage('bunnies');
            setActiveModal((m) => (m === 'journal' ? 'none' : 'journal'));
          }}
          onOpenMap={() => setActiveModal((m) => (m === 'map' ? 'none' : 'map'))}
          onOpenProjects={() => setActiveModal((m) => (m === 'projects' ? 'none' : 'projects'))}
          onOpenCustomize={() =>
            setActiveModal((m) => (m === 'customize' ? 'none' : 'customize'))
          }
          onOpenDecorate={() => {
            setActiveModal('none');
            engineRef.current?.setDecorMode(true);
          }}
          onOpenPause={() => setActiveModal((m) => (m === 'pause' ? 'none' : 'pause'))}
          onTrackGoal={(goalId) => engineRef.current?.setTrackedGoal(goalId)}
          onCycleNextGoal={() => engineRef.current?.cycleNextGoal()}
          onCancelFarmMiniGame={() => engineRef.current?.cancelFarmMiniGame()}
        />
      )}

      {/* Dedicated Centered Responsive Alert Layer:
          - Desktop: larger centered banner at top-[76px] (high enough not to block view, low enough to be super noticeable)
          - Horizontal iPhone (compact landscape): slim centered toast tucked cleanly into top-center gap
          - Mobile Portrait: centered below TopHud so it NEVER overlaps top-right buttons */}
      {activeModal === 'none' &&
        !fullScreenMiniGame &&
        (activeCostumeUnlock || activeDecorUnlock || activeToast) && (
          <div
            className={`pointer-events-none fixed inset-x-0 z-35 flex justify-center ${
              viewport.isCompactLandscape
                ? 'top-[max(0.45rem,env(safe-area-inset-top))] px-24'
                : viewport.isDesktop
                  ? 'top-[76px] px-4'
                  : 'top-[106px] px-3'
            }`}
          >
            {activeCostumeUnlock ? (
              <div className="pointer-events-auto max-w-[360px]">
                <CostumeUnlockToast
                  event={activeCostumeUnlock}
                  appearance={appearance}
                  onWearNow={handleWearUnlockedCostume}
                  onDismiss={() => setActiveCostumeUnlock(null)}
                />
              </div>
            ) : activeDecorUnlock ? (
              <div className="pointer-events-auto w-full max-w-[340px] sm:max-w-[456px]">
                <DecorUnlockToast
                  event={activeDecorUnlock}
                  inBurrowMansion={Boolean(hud.activeBurrowRoom)}
                  isCompactLandscape={viewport.isCompactLandscape}
                  onPlaceNow={handlePlaceUnlockedDecor}
                  onOpenCollection={handleOpenDecorCollection}
                  onDismiss={() => setActiveDecorUnlock(null)}
                />
              </div>
            ) : (
              <ToastFeed
                toast={activeToast}
                viewport={viewport}
                onDismiss={() => setActiveToast(null)}
              />
            )}
          </div>
        )}

      {/* Desktop radar & keyboard bar OR Mobile touch thumbstick & buttons (hidden while decorating so the room & swipe bar stay unobstructed) */}
      {!fullScreenMiniGame &&
        !hud.decorMode &&
        (isTouchMode ? (
          activeModal === 'none' && (
            <TouchControls
              hud={hud}
              onMove={handleTouchMove}
              onJump={handleTouchJump}
              onBoostChange={handleTouchBoost}
              onInteract={handleTouchInteract}
              onStartFishing={handleStartFishing}
            />
          )
        ) : (
          <>
            {!hud.currentInteriorId && !hud.activeFishing && (
              <MiniMap
                hud={hud}
                minimized={miniMapMinimized}
                onToggleMinimize={() => setMiniMapMinimized((v) => !v)}
                onOpenFullMap={() => setActiveModal('map')}
              />
            )}
            <BottomBar
              hud={hud}
              miniMapVisible={!hud.currentInteriorId && !miniMapMinimized}
              onSqueak={handleTouchSqueak}
              onInteract={handleTouchInteract}
              onStartFishing={handleStartFishing}
            />
          </>
        ))}

      {/* Home Burrow Decorator — lives strictly inside your Home Burrow */}
      {!fullScreenMiniGame &&
        !hud.activeFishing &&
        hud.decorMode &&
        hud.activeBurrowRoom && (
          <Suspense fallback={null}>
            <DecorStorePanel
              hud={hud}
              activeRoom={hud.activeBurrowRoom}
              selectedPlacement={hud.decorSelectedPlacement}
              previewPlacement={hud.decorPreviewPlacement}
              canUndo={hud.decorCanUndo}
              onStartPreview={(itemId) => engineRef.current?.startDecorPreview(itemId)}
              onBuyPreview={() => engineRef.current?.buyDecorPreview() ?? false}
              onCancelPreview={() => engineRef.current?.cancelDecorPreview()}
              onRotateSelected={(deg) => engineRef.current?.rotateDecorSelected(deg)}
              onScaleSelected={(delta) => engineRef.current?.scaleDecorSelected(delta)}
              onColorSelected={(idx) => engineRef.current?.colorDecorSelected(idx)}
              onDuplicateSelected={() => engineRef.current?.duplicateDecorSelected() ?? false}
              onPutAwaySelected={() => engineRef.current?.putAwayDecorSelected()}
              onSellSelected={() => engineRef.current?.sellDecorSelected()}
              onUpgradeItem={(itemId) => engineRef.current?.upgradeDecorItem(itemId) ?? false}
              onSetItemVariant={(itemId, lv) => engineRef.current?.setDecorItemVariant(itemId, lv)}
              onTriggerSelectedFun={() => engineRef.current?.triggerSelectedDecorFun()}
              onUndo={() => engineRef.current?.undoDecor()}
              onToggleSnap={() => engineRef.current?.toggleDecorSnap()}
              onSetWallpaper={(wallId) => {
                if (hud.activeBurrowRoom) engineRef.current?.setRoomWallpaper(hud.activeBurrowRoom, wallId);
              }}
              onSetFlooring={(floorId) => {
                if (hud.activeBurrowRoom) engineRef.current?.setRoomFlooring(hud.activeBurrowRoom, floorId);
              }}
              onOpenMysteryCrate={() =>
                engineRef.current?.openMysteryCrate() ?? { ok: false, reason: 'Engine not ready' }
              }
              onOrbitRoom={(deg) => engineRef.current?.orbitDecorCamera(deg)}
              onDeselect={() => engineRef.current?.selectDecorUid(null)}
              onClose={() => {
                if (hud.decorMode) engineRef.current?.setDecorMode(false);
              }}
            />
          </Suspense>
        )}

      {/* Active Fishing HUD Overlay & Catch Card */}
      {activeModal === 'none' && !fullScreenMiniGame && hud.activeFishing && (
        <Suspense fallback={null}>
          <FishingOverlay
            hud={hud}
            isTouch={isTouchMode}
            onActionPressChange={handleFishingActionPress}
            onExitFishing={handleExitFishing}
            onResolveCatch={handleResolveFishingCatch}
            onSelectBait={handleSelectFishingBait}
            onMarkTutorialSeen={handleMarkFishingTutorialSeen}
            onOpenFishJournal={handleOpenFishJournal}
          />
        </Suspense>
      )}

      {activeModal === 'none' && !fullScreenMiniGame && activeNpcChat && (
        <NpcChatCard
          chat={activeNpcChat}
          isTouchMode={isTouchMode}
          canPlayHideAndSeek={hud.rescuedBabies.length >= 3 && !hud.activeHideAndSeek}
          onPlayHideAndSeek={() => {
            setActiveNpcChat(null);
            handleStartHideAndSeek();
          }}
          onWaveBack={() => {
            if (activeNpcChat.isBaby) {
              engineRef.current?.triggerSqueak();
              setActiveNpcChat(null);
            } else {
              engineRef.current?.talkToNpc(activeNpcChat.npcId);
            }
          }}
          onClose={() => setActiveNpcChat(null)}
        />
      )}

      {/* Modals (lazy-loaded on demand to keep initial startup bundle lean) */}
      <Suspense fallback={null}>
      {activeModal === 'backpack' && (
        <BackpackModal
          hud={hud}
          onTrackGoal={(goalId) => engineRef.current?.setTrackedGoal(goalId)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'board' && (
        <ScoreboardSavesModal
          user={user}
          authLoading={authLoading}
          syncStatus={syncStatus}
          syncErrorMsg={syncErrorMsg}
          activeSlotId={hud.slotId}
          cloudSlots={cloudSlots}
          slotsLoading={slotsLoading}
          leaderboard={leaderboard}
          leaderboardLoading={leaderboardLoading}
          hud={hud}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onLoadLeaderboard={handleLoadLeaderboard}
          onSyncNow={handleManualCloudSync}
          onSwitchSlot={handleSwitchSlot}
          onCreateSlot={handleCreateSlot}
          onRenameSlot={handleRenameSlot}
          onDeleteSlot={handleDeleteSlot}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'map' && (
        <WorldMapModal
          hud={hud}
          onSelectGoal={(goalId) => engineRef.current?.setTrackedGoal(goalId)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'customize' && (
        <CustomizeModal
          appearance={appearance}
          rescuedCount={hud.rescuedBabies.length}
          unlockedCostumes={hud.unlockedCostumes}
          carrots={hud.carrots}
          goldenCarrots={hud.goldenCarrots}
          ordersCompleted={hud.ordersCompleted}
          level={hud.levelInfo.level}
          onChange={handleChangeAppearance}
          onBuyCostume={(key) => engineRef.current?.buyCostume(key) ?? false}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'journal' && (
        <JournalModal
          levelInfo={hud.levelInfo}
          totalXp={hud.totalXp}
          rescuedBabies={hud.rescuedBabies}
          completedQuests={hud.completedQuests}
          brigadeRoadLevel={hud.brigadeRoadLevel}
          garden={hud.garden}
          fishing={hud.fishing}
          sunflowerBrigadeBonus={hud.sunflowerBrigadeBonus}
          initialPage={journalInitialPage}
          onOpenBrigade={handleOpenBrigade}
          onOpenSeedShop={() => {
            setSelectedGardenPatchId(null);
            setActiveModal('seed_shop');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'garden' && (
        <GardenModal
          patchId={selectedGardenPatchId}
          carrots={hud.carrots}
          garden={hud.garden}
          onPlantSeed={handlePlantGardenSeed}
          onBuySeed={handleBuyGardenSeed}
          onUnlockPatches={handleUnlockGardenPatches}
          onClose={() => setActiveModal('none')}
        />
      )}

      {(activeModal === 'orders' || activeModal === 'seed_shop' || activeModal === 'merchant') && (
        <OrderBoardModal
          hud={hud}
          initialTab={
            activeModal === 'seed_shop'
              ? 'seeds'
              : activeModal === 'merchant'
                ? 'trades'
                : 'orders'
          }
          onDeliverOrder={handleDeliverOrder}
          onDeliverAllReady={handleDeliverAllReady}
          onTrackOrder={handleTrackOrder}
          onBuySeed={handleBuyGardenSeed}
          onUnlockPatches={handleUnlockGardenPatches}
          onExecuteTrade={handleExecuteMerchantTrade}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'projects' && (
        <VillageProjectsModal
          hud={hud}
          onBuildProject={handleBuildProject}
          onUpgradeProject={handleUpgradeProject}
          onStartHideAndSeek={handleStartHideAndSeek}
          onCancelHideAndSeek={handleCancelHideAndSeek}
          onTriggerWorldEvent={handleTriggerWorldEvent}
          onTrackWorldPoint={(goalId) => engineRef.current?.setTrackedGoal(goalId)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'upgrade_map' && upgradedProjectPopup && (
        <UpgradeMapPopupModal
          hud={hud}
          projectId={upgradedProjectPopup.projectId}
          level={upgradedProjectPopup.level}
          onPortalFly={handlePortalFlyToProject}
          onBackToBuilder={() => setActiveModal('projects')}
          onClose={() => {
            setActiveModal('none');
            setUpgradedProjectPopup(null);
          }}
        />
      )}

      {activeModal === 'decor_collection' && (
        <Suspense fallback={null}>
          <DecorCollectionModal
            hud={hud}
            highlightItemId={decorCollectionHighlightId}
            onClose={() => {
              setActiveModal('none');
              setDecorCollectionHighlightId(null);
            }}
          />
        </Suspense>
      )}

      {activeModal === 'craft_studio' && (
        <CraftStudioModal
          ownedDecorIds={hud.decor.ownedItemIds}
          onCraftComplete={(payload) => {
            engineRef.current?.claimCraftStudioReward(payload);
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'tackle_shop' && (
        <TackleShopModal
          hud={hud}
          onUnlockBoat={handleUnlockBoat}
          onSelectFavoriteBoat={handleSelectFavoriteBoat}
          onSetBoatPaint={handleSetBoatPaint}
          onSetBoatFlag={handleSetBoatFlag}
          onSetBoatDecor={handleSetBoatDecor}
          onSummonBoat={handleSummonFavoriteBoat}
          onStartRiverRace={handleStartRiverRace}
          onStartPieFerry={handleStartPieFerry}
          onClaimFreeRod={handleClaimFreeRod}
          onBuyFishingRod={handleBuyFishingRod}
          onEquipFishingRod={handleEquipFishingRod}
          onBuyFishingBait={handleBuyFishingBait}
          onSelectFishingBait={handleSelectFishingBait}
          onOpenFishJournal={handleOpenFishJournal}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'mechanic_shop' && (
        <MechanicShopModal
          hud={hud}
          onUpgradeCar={handleUpgradeCar}
          onSummonCar={handleSummonCar}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'minigames_hub' && (
        <MiniGamesHubModal
          hud={hud}
          onLaunchMiniGame={handleLaunchMiniGame}
          onClose={() => setActiveModal('none')}
        />
      )}

      {horseScorecard && (
        <HorseScorecardModal
          result={horseScorecard}
          onRideAgain={() => {
            setHorseScorecard(null);
            engineRef.current?.launchMiniGame('horse_jumping');
          }}
          onClose={() => setHorseScorecard(null)}
        />
      )}

      {activeModal === 'pause' && (
        <PauseModal
          user={user}
          slotName={hud.slotName}
          score={hud.score}
          rescuedCount={hud.rescuedBabies.length}
          brigadeRoadLevel={hud.brigadeRoadLevel}
          settings={settings}
          seasonalPref={seasonalPref}
          activeSeasonTheme={resolveEffectiveSeasonTheme(seasonalPref)}
          deviceLabel={deviceInfo.label}
          lastSavedAt={hud.lastSavedAt}
          onUpdateSettings={handleChangeSettings}
          onChangeSeasonalPref={handleChangeSeasonalPref}
          onOpenBackpack={() => setActiveModal('backpack')}
          onOpenJournal={() => {
            setJournalInitialPage('bunnies');
            setActiveModal('journal');
          }}
          onOpenBrigade={handleOpenBrigade}
          onOpenBoard={() => setActiveModal('board')}
          onRegrowHarvest={handleRegrowHarvest}
          onSaveNow={handleSaveNow}
          onResetProgress={handleResetProgress}
          onClose={() => setActiveModal('none')}
        />
      )}
      </Suspense>

      {brigadeActive && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex h-dvh w-dvw items-center justify-center bg-[#6ec4f2]">
              <div className="rounded-2xl bg-[#fdfaf2]/95 px-6 py-3 text-sm font-extrabold text-[#183824] shadow-xl">
                Marching to Bunny Brigade...
              </div>
            </div>
          }
        >
          <BunnyBrigadeOverlay
            rescuedBabies={hud.rescuedBabies}
            playerAppearance={appearance}
            bagCarrots={hud.carrots}
            bagGoldenCarrots={hud.goldenCarrots}
            upgrades={hud.brigadeUpgrades}
            sunflowerBonus={hud.sunflowerBrigadeBonus}
            onBuyUpgrade={handleBuyBrigadeUpgrade}
            onWin={handleBrigadeWin}
            onExit={handleExitBrigade}
          />
        </Suspense>
      )}

      {hopRunActive && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex h-dvh w-dvw items-center justify-center bg-[#4aa8eb]">
              <div className="rounded-2xl bg-[#fdfaf2]/95 px-6 py-3 text-sm font-extrabold text-[#183824] shadow-xl">
                Preparing Grand Hop-Run...
              </div>
            </div>
          }
        >
          <HopRunOverlay
            appearance={appearance}
            settings={settings}
            isTouchMode={isTouchMode}
            onRewardEarned={handleHopRunReward}
            onExit={handleExitHopRun}
            onToggleMute={handleToggleHopRunMute}
          />
        </Suspense>
      )}

      {hareVesterActive && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex h-dvh w-dvw items-center justify-center bg-[#58a84f]">
              <div className="rounded-2xl bg-[#fdfaf2]/95 px-6 py-3 text-sm font-extrabold text-[#183824] shadow-xl">
                Starting Hare-vester...
              </div>
            </div>
          }
        >
          <HareVesterOverlay
            appearance={appearance}
            settings={settings}
            isTouchMode={isTouchMode}
            onRewardEarned={handleHareVesterReward}
            onExit={handleExitHareVester}
            onToggleMute={handleToggleHopRunMute}
          />
        </Suspense>
      )}

      {rootLootActive && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex h-dvh w-dvw items-center justify-center bg-[#18291d]">
              <div className="rounded-2xl bg-[#fdfaf2]/95 px-6 py-3 text-sm font-extrabold text-[#183824] shadow-xl">
                Loading Root &amp; Loot...
              </div>
            </div>
          }
        >
          <RootLootOverlay
            appearance={appearance}
            settings={settings}
            isTouchMode={isTouchMode}
            onRewardEarned={handleRootLootReward}
            onExit={handleExitRootLoot}
            onToggleMute={handleToggleHopRunMute}
          />
        </Suspense>
      )}

      {bedtimeActive && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex h-dvh w-dvw items-center justify-center bg-[#0b3a63]">
              <div className="rounded-2xl bg-[#fdfaf2]/95 px-6 py-3 text-sm font-extrabold text-[#183824] shadow-xl">
                Fluffing the clouds...
              </div>
            </div>
          }
        >
          <BurrowBedtimeOverlay
            progress={hud.bedtime}
            settings={settings}
            onLevelFinished={handleBedtimeFinished}
            onExit={handleExitBedtime}
          />
        </Suspense>
      )}
    </main>
  );
}
