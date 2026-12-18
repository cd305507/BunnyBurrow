import { User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackpackModal } from './components/BackpackModal';
import { BottomBar } from './components/BottomBar';
import { BunnyBrigadeModal } from './components/BunnyBrigadeModal';
import { CostumeUnlockToast } from './components/CostumeUnlockToast';
import { CustomizeModal } from './components/CustomizeModal';
import { FishingOverlay } from './components/FishingOverlay';
import { GardenModal } from './components/GardenModal';
import { JournalModal } from './components/JournalModal';
import { MerchantCartModal } from './components/MerchantCartModal';
import { MiniMap } from './components/MiniMap';
import { NpcChatCard } from './components/NpcChatCard';
import { OrderBoardModal } from './components/OrderBoardModal';
import { PauseModal } from './components/PauseModal';
import { ScoreboardSavesModal } from './components/ScoreboardSavesModal';
import { TackleShopModal } from './components/TackleShopModal';
import { ToastFeed } from './components/ToastFeed';
import { TopHud } from './components/TopHud';
import { TouchControls } from './components/TouchControls';
import { VillageProjectsModal } from './components/VillageProjectsModal';
import { WorldMapModal } from './components/WorldMapModal';
import { auth, onAuthStateChanged, signInWithGoogle, signOutGoogle } from './firebase';
import {
  deleteCloudSaveSlot,
  ensureUserProfile,
  fetchLeaderboardOnce,
  listCloudSaveSlots,
  saveSlotToCloud,
  setActiveCloudSlotId,
  subscribeLeaderboard,
  syncLeaderboardEntry,
} from './game/cloudSync';
import { resolveTouchControlsEnabled, useDeviceInfo } from './game/device';
import { BunnyburrowEngine, mountBunnyburrowEngine } from './game/engine';
import { isFullSunflowerGarden } from './game/garden';
import { createDefaultSave, loadSaveData, saveGameData } from './game/storage';
import {
  ActiveNpcChat,
  BoatDecorId,
  BoatFlagId,
  BoatPaintId,
  BoatTypeId,
  BrigadeUpgrades,
  BunnyAppearance,
  CloudSaveSlotMeta,
  CostumeUnlockEvent,
  CountrysideOrder,
  FishingBaitId,
  FishingRodId,
  GameSettings,
  GardenSeedId,
  HudSnapshot,
  HudToast,
  LeaderboardEntry,
  SaveData,
  VillageProjectId,
  WorldEventKind,
  getLevelInfo,
} from './game/types';
import { WORLD_LAYOUT, getRegionAt } from './game/worldData';
import { MerchantTradeOffer } from './game/worldEvents';

type ActiveModal =
  | 'none'
  | 'map'
  | 'customize'
  | 'pause'
  | 'backpack'
  | 'board'
  | 'journal'
  | 'brigade'
  | 'orders'
  | 'projects'
  | 'merchant'
  | 'garden'
  | 'seed_shop'
  | 'tackle_shop';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BunnyburrowEngine | null>(null);

  const initialSaveRef = useRef(loadSaveData());
  const [appearance, setAppearance] = useState<BunnyAppearance>(
    initialSaveRef.current.appearance,
  );
  const [settings, setSettings] = useState<GameSettings>(initialSaveRef.current.settings);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [selectedGardenPatchId, setSelectedGardenPatchId] = useState<number | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [doorFading, setDoorFading] = useState(false);
  const [activeToast, setActiveToast] = useState<HudToast | null>(null);
  const [activeCostumeUnlock, setActiveCostumeUnlock] = useState<CostumeUnlockEvent | null>(null);
  const [activeNpcChat, setActiveNpcChat] = useState<ActiveNpcChat | null>(null);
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

  // Firebase Auth, Multi-Save Slots, & Live Scoreboard
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cloudSlots, setCloudSlots] = useState<CloudSaveSlotMeta[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');

  const userRef = useRef<User | null>(null);
  const profileReadyRef = useRef<boolean>(false);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const lastRegionNameRef = useRef<string>(
    getRegionAt(initialSaveRef.current.playerPos.x, initialSaveRef.current.playerPos.z).name,
  );

  const deviceInfo = useDeviceInfo();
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
    sunflowerBrigadeBonus: isFullSunflowerGarden(initialSaveRef.current.garden, Date.now()),
    hideAndSeekWins: initialSaveRef.current.hideAndSeekWins,
    eventsCompleted: initialSaveRef.current.eventsCompleted,
    brigadeBestScore: initialSaveRef.current.brigadeBestScore,
    brigadeStartingSquad:
      2 +
      initialSaveRef.current.rescuedBabies.length +
      initialSaveRef.current.brigadeUpgrades.recruits * 2 +
      (isFullSunflowerGarden(initialSaveRef.current.garden, Date.now()) ? 1 : 0),
    exploredCells: initialSaveRef.current.exploredCells,
    trailPoints: initialSaveRef.current.trailPoints,
    activeOrder: initialSaveRef.current.activeOrder,
    bestTrialTimes: initialSaveRef.current.bestTrialTimes,
    activeTrial: null,
    activeHideAndSeek: null,
    activeWorldEvent: null,
    activeBoat: null,
    activeRiverRace: null,
    activePieFerry: null,
    activeFishing: null,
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
    lastSavedAt: initialSaveRef.current.lastSavedAt,
  }));

  const pushSaveToCloudNow = useCallback(
    async (u: User, save: SaveData, regionName: string, overrideBestScore?: number) => {
      setSyncStatus('syncing');
      let saveOk = false;
      let boardOk = false;

      try {
        if (!profileReadyRef.current) {
          await ensureUserProfile(u);
          profileReadyRef.current = true;
        }
        await saveSlotToCloud(u.uid, save, regionName);
        saveOk = true;
        setCloudSlots((prev) => {
          const exists = prev.some((s) => s.slotId === save.slotId);
          const updatedMeta: CloudSaveSlotMeta = {
            slotId: save.slotId,
            slotName: save.slotName,
            score: save.score,
            level: save.level,
            xp: save.xp,
            regionName,
            carrots: save.carrots,
            clovers: save.clovers,
            completedQuestsCount: save.completedQuests.length,
            furColor: save.appearance.furColor,
            updatedAtMs: Date.now(),
            saveData: save,
          };
          if (!exists) return [updatedMeta, ...prev];
          return prev
            .map((s) => (s.slotId === save.slotId ? updatedMeta : s))
            .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        });
      } catch {
        // Keep local save intact and still sync leaderboard below
      }

      try {
        await syncLeaderboardEntry(u, save, true, overrideBestScore);
        boardOk = true;
      } catch {
        // Logged via handleFirestoreError
      }

      setSyncStatus(saveOk && boardOk ? 'synced' : 'error');
    },
    [],
  );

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
          toast.kind === 'rescue';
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
        setActiveNpcChat(null);
        setActiveModal((current) => (current === action ? 'none' : action));
      },
      onOpenGardenPatch: (patchId) => {
        setSelectedGardenPatchId(patchId);
        setActiveModal('garden');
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
        setActiveCostumeUnlock(event);
      },
      onSaveChange: (save, regionName, immediate) => {
        lastRegionNameRef.current = regionName;
        const currentUser = userRef.current;
        if (!currentUser) return;

        if (immediate) {
          if (cloudSyncTimerRef.current !== null) {
            window.clearTimeout(cloudSyncTimerRef.current);
            cloudSyncTimerRef.current = null;
          }
          void pushSaveToCloudNow(currentUser, save, regionName);
          return;
        }

        if (cloudSyncTimerRef.current === null) {
          cloudSyncTimerRef.current = window.setTimeout(() => {
            cloudSyncTimerRef.current = null;
            const u = userRef.current;
            const latest = engineRef.current?.getSaveData();
            if (u && latest) {
              void pushSaveToCloudNow(u, latest, lastRegionNameRef.current);
            }
          }, 4000);
        }
      },
    });
    engineRef.current = engine;

    return () => {
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [pushSaveToCloudNow]);

  // Firebase Auth & Live Scoreboard Subscription
  useEffect(() => {
    let unsubLeaderboard: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (nextUser) => {
      userRef.current = nextUser;
      profileReadyRef.current = false;
      setUser(nextUser);
      setAuthLoading(false);

      if (unsubLeaderboard) {
        unsubLeaderboard();
        unsubLeaderboard = null;
      }

      if (!nextUser) {
        setCloudSlots([]);
        setLeaderboard([]);
        setSyncStatus('idle');
        return;
      }

      unsubLeaderboard = subscribeLeaderboard(
        (entries) => setLeaderboard(entries),
        () => {},
      );

      setSlotsLoading(true);
      setSyncStatus('syncing');

      const localNow = engineRef.current?.getSaveData() ?? initialSaveRef.current;
      const localRegion = getRegionAt(localNow.playerPos.x, localNow.playerPos.z).name;

      // Publish live scoreboard entry immediately on sign-in so friends appear right away
      let boardSynced = false;
      try {
        await syncLeaderboardEntry(nextUser, localNow, true);
        boardSynced = true;
      } catch {
        // Logged via handleFirestoreError
      }

      let saveSynced = false;
      try {
        const preferredSlotId = await ensureUserProfile(nextUser);
        profileReadyRef.current = true;
        const slots = await listCloudSaveSlots(nextUser.uid);

        if (slots.length === 0) {
          await saveSlotToCloud(nextUser.uid, localNow, localRegion);
          saveSynced = true;
          const refreshed = await listCloudSaveSlots(nextUser.uid);
          setCloudSlots(refreshed);
        } else {
          const preferred =
            slots.find((s) => s.slotId === preferredSlotId) ?? slots[0];
          const bestAcrossSlots = slots.reduce((max, s) => Math.max(max, s.score), localNow.score);
          const sameSlot = localNow.slotId === preferred.slotId;
          const shouldKeepLocal =
            (sameSlot &&
              (localNow.score > preferred.score ||
                localNow.xp > preferred.xp ||
                (localNow.score === preferred.score &&
                  localNow.lastSavedAt > preferred.updatedAtMs + 2000))) ||
            (!sameSlot && localNow.score > bestAcrossSlots);

          if (shouldKeepLocal) {
            const toUpload = sameSlot ? localNow : { ...localNow, slotId: preferred.slotId };
            await saveSlotToCloud(nextUser.uid, toUpload, localRegion);
            saveSynced = true;
            try {
              await syncLeaderboardEntry(nextUser, toUpload, true, bestAcrossSlots);
              boardSynced = true;
            } catch {
              // Logged via handleFirestoreError
            }
            const refreshed = await listCloudSaveSlots(nextUser.uid);
            setCloudSlots(refreshed);
          } else {
            saveSynced = true;
            setCloudSlots(slots);
            engineRef.current?.loadSave(preferred.saveData);
            saveGameData(preferred.saveData);
            setAppearance(preferred.saveData.appearance);
            setSettings(preferred.saveData.settings);
            try {
              await syncLeaderboardEntry(nextUser, preferred.saveData, true, bestAcrossSlots);
              boardSynced = true;
            } catch {
              // Logged via handleFirestoreError
            }
          }
        }
      } catch {
        // Gracefully fall back to local storage if network is temporarily unavailable
      } finally {
        setSlotsLoading(false);
        setSyncStatus(saveSynced && boardSynced ? 'synced' : 'error');
      }
    });

    return () => {
      unsubAuth();
      if (unsubLeaderboard) unsubLeaderboard();
    };
  }, []);

  // Flush pending cloud save & scoreboard update when backgrounding tab / locking phone
  useEffect(() => {
    const flushToCloud = () => {
      const u = userRef.current;
      const latest = engineRef.current?.getSaveData();
      if (!u || !latest) return;
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
        cloudSyncTimerRef.current = null;
      }
      void pushSaveToCloudNow(u, latest, lastRegionNameRef.current);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushToCloud();
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flushToCloud);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flushToCloud);
    };
  }, [pushSaveToCloudNow]);

  const handleManualCloudSync = useCallback(async () => {
    const u = userRef.current;
    const latest = engineRef.current?.getSaveData();
    if (!u || !latest) return;
    await pushSaveToCloudNow(u, latest, lastRegionNameRef.current);
    try {
      const [refreshedSlots, freshBoard] = await Promise.all([
        listCloudSaveSlots(u.uid),
        fetchLeaderboardOnce(),
      ]);
      setCloudSlots(refreshedSlots);
      setLeaderboard(freshBoard);
    } catch {
      // Keep current state if refresh fails
    }
  }, [pushSaveToCloudNow]);

  // Pause movement physics when a modal is open & refresh scoreboard when opening board modal
  useEffect(() => {
    engineRef.current?.setPaused(activeModal !== 'none');
    if (activeModal !== 'none') {
      setActiveNpcChat(null);
    }
    if (activeModal === 'board' && userRef.current) {
      void handleManualCloudSync();
    }
  }, [activeModal, handleManualCloudSync]);

  // Auto-expire single HUD toast cleanly
  useEffect(() => {
    if (!activeToast) return;
    const isMilestone =
      activeToast.kind === 'level' ||
      activeToast.kind === 'discovery' ||
      activeToast.kind === 'quest' ||
      activeToast.kind === 'trial' ||
      activeToast.kind === 'rescue';
    const ttl =
      activeToast.kind === 'rescue'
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

  const handleChangeAppearance = (next: BunnyAppearance) => {
    setAppearance(next);
    engineRef.current?.setAppearance(next);
  };

  const handleWearUnlockedCostume = (next: BunnyAppearance) => {
    handleChangeAppearance(next);
    setActiveCostumeUnlock(null);
  };

  const handleChangeSettings = (next: GameSettings) => {
    setSettings(next);
    engineRef.current?.setSettings(next);
  };

  const handleSaveNow = () => {
    engineRef.current?.saveNow();
    const u = userRef.current;
    const current = engineRef.current?.getSaveData();
    if (u && current) {
      void pushSaveToCloudNow(u, current, lastRegionNameRef.current);
    }
  };

  const handleResetProgress = () => {
    if (!engineRef.current) return;
    const fresh = engineRef.current.resetProgress();
    setAppearance(fresh.appearance);
    setSettings(fresh.settings);
    setActiveToast(null);
    setActiveCostumeUnlock(null);
    const u = userRef.current;
    if (u) {
      void pushSaveToCloudNow(u, fresh, 'Cloverfield Village');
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
        await saveSlotToCloud(u.uid, latest, lastRegionNameRef.current);
        await syncLeaderboardEntry(u, latest, false);
      } catch {
        // Ignore network errors during sign-out
      }
    }
    await signOutGoogle();
  };

  const handleSwitchSlot = async (slotId: string) => {
    const u = userRef.current;
    if (!u) return;
    const current = engineRef.current?.getSaveData();
    if (current) {
      await saveSlotToCloud(u.uid, current, lastRegionNameRef.current);
    }
    const target = cloudSlots.find((s) => s.slotId === slotId);
    if (!target) return;

    await setActiveCloudSlotId(u.uid, slotId);
    engineRef.current?.loadSave(target.saveData);
    saveGameData(target.saveData);
    setAppearance(target.saveData.appearance);
    setSettings(target.saveData.settings);
    await syncLeaderboardEntry(u, target.saveData, true);
    const refreshed = await listCloudSaveSlots(u.uid);
    setCloudSlots(refreshed);
  };

  const handleCreateSlot = async (slotName: string) => {
    const u = userRef.current;
    if (!u) return;
    const current = engineRef.current?.getSaveData();
    if (current) {
      await saveSlotToCloud(u.uid, current, lastRegionNameRef.current);
    }
    const newSlotId = `slot_${Date.now().toString(36)}`;
    const freshSave = createDefaultSave(newSlotId, slotName.trim().slice(0, 40));
    await setActiveCloudSlotId(u.uid, newSlotId);
    await saveSlotToCloud(u.uid, freshSave, 'Cloverfield Village');
    engineRef.current?.loadSave(freshSave);
    saveGameData(freshSave);
    setAppearance(freshSave.appearance);
    setSettings(freshSave.settings);
    await syncLeaderboardEntry(u, freshSave, true);
    const refreshed = await listCloudSaveSlots(u.uid);
    setCloudSlots(refreshed);
  };

  const handleRenameSlot = async (slotId: string, newName: string) => {
    const u = userRef.current;
    if (!u) return;
    const clean = newName.trim().slice(0, 40);
    if (!clean) return;
    const current = engineRef.current?.getSaveData();
    if (current && current.slotId === slotId) {
      const updated = { ...current, slotName: clean };
      engineRef.current?.loadSave(updated);
      saveGameData(updated);
      await saveSlotToCloud(u.uid, updated, lastRegionNameRef.current);
      await syncLeaderboardEntry(u, updated, true);
    } else {
      const target = cloudSlots.find((s) => s.slotId === slotId);
      if (target) {
        const updated = { ...target.saveData, slotName: clean };
        await saveSlotToCloud(u.uid, updated, target.regionName);
      }
    }
    const refreshed = await listCloudSaveSlots(u.uid);
    setCloudSlots(refreshed);
  };

  const handleDeleteSlot = async (slotId: string) => {
    const u = userRef.current;
    if (!u || cloudSlots.length <= 1) return;
    await deleteCloudSaveSlot(u.uid, slotId);
    const remaining = await listCloudSaveSlots(u.uid);
    setCloudSlots(remaining);
    if (hud.slotId === slotId && remaining.length > 0) {
      const fallback = remaining[0];
      await setActiveCloudSlotId(u.uid, fallback.slotId);
      engineRef.current?.loadSave(fallback.saveData);
      saveGameData(fallback.saveData);
      setAppearance(fallback.saveData.appearance);
      setSettings(fallback.saveData.settings);
      await syncLeaderboardEntry(u, fallback.saveData, true);
    }
  };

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

  const handleFinishBrigadeRun = useCallback(
    (scoreEarned: number, xpEarned: number, bonusCarrots: number) => {
      engineRef.current?.recordBrigadeResult(scoreEarned, xpEarned, bonusCarrots);
    },
    [],
  );

  const handleBuyBrigadeUpgrade = useCallback((key: keyof BrigadeUpgrades) => {
    return engineRef.current?.buyBrigadeUpgrade(key) ?? false;
  }, []);

  const handleBuildProject = useCallback((projectId: VillageProjectId) => {
    return engineRef.current?.buildVillageProject(projectId) ?? false;
  }, []);

  const handleUpgradeProject = useCallback((projectId: VillageProjectId) => {
    return engineRef.current?.upgradeVillageProject(projectId) ?? false;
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

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#a7dcf2]">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={canvasMountRef} className="h-full w-full" />

      {/* Smooth warm fade overlay when stepping through cottage/burrow doors */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-35 bg-[#fff8e6] transition-opacity duration-300 ${
          doorFading ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Fallback message if WebGL context is temporarily lost */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#e9f7ee] p-6 text-center text-[#1d3526]">
          <div className="max-w-sm rounded-3xl border-2 border-[#8cd4a1] bg-white p-6 shadow-xl">
            <h1 className="font-display text-xl font-bold">Restoring Countryside View</h1>
            <p className="mt-2 text-xs text-[#4b6855]">
              Your graphics context was paused by the browser. Bunnyburrow will resume
              automatically in a moment.
            </p>
          </div>
        </div>
      )}

      {/* Semantic HUD Overlay + In-Flow Zero-Overlap Alert Slot (hidden during active fishing to reduce clutter) */}
      {!hud.activeFishing ? (
        <TopHud
          hud={hud}
          isTouchMode={isTouchMode}
          user={user}
          alertSlot={
            activeModal === 'none' && activeCostumeUnlock ? (
              <CostumeUnlockToast
                event={activeCostumeUnlock}
                appearance={appearance}
                onWearNow={handleWearUnlockedCostume}
                onDismiss={() => setActiveCostumeUnlock(null)}
              />
            ) : !activeCostumeUnlock && activeToast ? (
              <ToastFeed toast={activeToast} />
            ) : null
          }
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
          onOpenPause={() => setActiveModal((m) => (m === 'pause' ? 'none' : 'pause'))}
          onTrackGoal={(goalId) => engineRef.current?.setTrackedGoal(goalId)}
        />
      ) : (
        activeModal === 'none' && activeToast && (
          <div className="pointer-events-none fixed right-3 top-14 z-35 flex w-[236px] max-w-[calc(100vw-24px)] flex-col items-end sm:right-4 sm:top-16 sm:w-[272px]">
            <ToastFeed toast={activeToast} />
          </div>
        )
      )}

      {/* Desktop radar & keyboard bar OR Mobile touch thumbstick & buttons */}
      {isTouchMode ? (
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
      )}

      {/* Active Fishing HUD Overlay & Catch Card */}
      {activeModal === 'none' && hud.activeFishing && (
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
      )}

      {activeModal === 'none' && activeNpcChat && (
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

      {/* Modals */}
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
          activeSlotId={hud.slotId}
          cloudSlots={cloudSlots}
          slotsLoading={slotsLoading}
          leaderboard={leaderboard}
          hud={hud}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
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
          onChange={handleChangeAppearance}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'journal' && (
        <JournalModal
          levelInfo={hud.levelInfo}
          totalXp={hud.totalXp}
          rescuedBabies={hud.rescuedBabies}
          completedQuests={hud.completedQuests}
          brigadeStartingSquad={hud.brigadeStartingSquad}
          garden={hud.garden}
          fishing={hud.fishing}
          sunflowerBrigadeBonus={hud.sunflowerBrigadeBonus}
          initialPage={journalInitialPage}
          onOpenBrigade={() => setActiveModal('brigade')}
          onOpenSeedShop={() => {
            setSelectedGardenPatchId(null);
            setActiveModal('seed_shop');
          }}
          onClose={() => setActiveModal('none')}
        />
      )}

      {(activeModal === 'garden' || activeModal === 'seed_shop') && (
        <GardenModal
          mode={activeModal === 'garden' ? 'plant' : 'shop'}
          patchId={activeModal === 'garden' ? selectedGardenPatchId : null}
          carrots={hud.carrots}
          garden={hud.garden}
          onPlantSeed={handlePlantGardenSeed}
          onBuySeed={handleBuyGardenSeed}
          onUnlockPatches={handleUnlockGardenPatches}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'brigade' && (
        <BunnyBrigadeModal
          rescuedBabies={hud.rescuedBabies}
          playerAppearance={appearance}
          bestScore={hud.brigadeBestScore}
          bagCarrots={hud.carrots}
          bagGoldenCarrots={hud.goldenCarrots}
          upgrades={hud.brigadeUpgrades}
          sunflowerBonus={hud.sunflowerBrigadeBonus}
          onBuyUpgrade={handleBuyBrigadeUpgrade}
          onFinishRun={handleFinishBrigadeRun}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'orders' && (
        <OrderBoardModal
          hud={hud}
          onDeliverOrder={handleDeliverOrder}
          onDeliverAllReady={handleDeliverAllReady}
          onTrackOrder={handleTrackOrder}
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

      {activeModal === 'merchant' && (
        <MerchantCartModal
          hud={hud}
          onExecuteTrade={handleExecuteMerchantTrade}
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

      {activeModal === 'pause' && (
        <PauseModal
          user={user}
          slotName={hud.slotName}
          score={hud.score}
          rescuedCount={hud.rescuedBabies.length}
          brigadeStartingSquad={hud.brigadeStartingSquad}
          settings={settings}
          deviceLabel={deviceInfo.label}
          lastSavedAt={hud.lastSavedAt}
          onUpdateSettings={handleChangeSettings}
          onOpenBackpack={() => setActiveModal('backpack')}
          onOpenJournal={() => {
            setJournalInitialPage('bunnies');
            setActiveModal('journal');
          }}
          onOpenBrigade={() => setActiveModal('brigade')}
          onOpenBoard={() => setActiveModal('board')}
          onRegrowHarvest={handleRegrowHarvest}
          onSaveNow={handleSaveNow}
          onResetProgress={handleResetProgress}
          onClose={() => setActiveModal('none')}
        />
      )}
    </main>
  );
}
