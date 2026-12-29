import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Carrot,
  Check,
  ChevronRight,
  Clock,
  Clover,
  Heart,
  Layers,
  Lock,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { RootLootEngine } from '../game/rootLoot/engine';
import {
  ROOT_LOOT_LEVEL_META,
  TOTAL_ROOT_LOOT_LEVELS,
  WORLD_THEME_META,
} from '../game/rootLoot/levelData';
import { loadRootLootBest } from '../game/rootLoot/persistence';
import {
  RL_PHYSICS,
  RootLootHudSnapshot,
  RootLootRewardPayload,
} from '../game/rootLoot/types';
import { BunnyAppearance, GameSettings } from '../game/types';

interface RootLootOverlayProps {
  appearance: BunnyAppearance;
  settings: GameSettings;
  isTouchMode: boolean;
  onRewardEarned: (reward: RootLootRewardPayload) => void;
  onExit: () => void;
  onToggleMute?: () => void;
}

const INITIAL_BEST = loadRootLootBest();

const INITIAL_HUD: RootLootHudSnapshot = {
  phase: 'ready',
  levelIndex: INITIAL_BEST.lastPlayedLevel || 1,
  worldNum: Math.floor(((INITIAL_BEST.lastPlayedLevel || 1) - 1) / 5) + 1,
  stageNum: (((INITIAL_BEST.lastPlayedLevel || 1) - 1) % 5) + 1,
  theme: 'meadow',
  totalLevels: TOTAL_ROOT_LOOT_LEVELS,
  hasNextLevel: (INITIAL_BEST.lastPlayedLevel || 1) < TOTAL_ROOT_LOOT_LEVELS,
  stageCode: 'WORLD 1-1',
  stageName: 'Clover Garden',
  room: 'surface',
  nearBurrow: false,
  hearts: RL_PHYSICS.maxHearts,
  maxHearts: RL_PHYSICS.maxHearts,
  hasRadish: false,
  zoomieTimeLeft: 0,
  carrots: 0,
  clovers: [false, false, false],
  score: 0,
  comboChain: 0,
  elapsedSec: 0,
  secretVaultFound: false,
  bestRecord: INITIAL_BEST,
  summary: null,
  reward: null,
  muted: false,
};

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function RootLootOverlay({
  appearance,
  settings,
  isTouchMode,
  onRewardEarned,
  onExit,
  onToggleMute,
}: RootLootOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<RootLootEngine | null>(null);
  const rewardCallbackRef = useRef(onRewardEarned);
  rewardCallbackRef.current = onRewardEarned;

  const [hud, setHud] = useState<RootLootHudSnapshot>(() => ({
    ...INITIAL_HUD,
    bestRecord: loadRootLootBest(),
    muted: !settings.soundEnabled,
  }));
  const [irisOpen, setIrisOpen] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [diveFlash, setDiveFlash] = useState<'none' | 'burrow_dive' | 'finish'>('none');
  const [showLevelPicker, setShowLevelPicker] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [pickerWorld, setPickerWorld] = useState<number>(() => INITIAL_HUD.worldNum);

  // Mobile tactile control feedback state
  const [dpadDir, setDpadDir] = useState<'left' | 'right' | null>(null);
  const [jumpActive, setJumpActive] = useState(false);
  const [slamActive, setSlamActive] = useState(false);
  const [autoSprint, setAutoSprint] = useState(false);

  // Refs for native non-passive multi-touch handling (simultaneous D-pad + Jump + Slam + Run!)
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const jumpBtnRef = useRef<HTMLDivElement | null>(null);
  const slamBtnRef = useRef<HTMLDivElement | null>(null);
  const runBtnRef = useRef<HTMLButtonElement | null>(null);
  const dpadTouchIdRef = useRef<number | null>(null);
  const jumpTouchIdsRef = useRef<Set<number>>(new Set());
  const slamTouchIdsRef = useRef<Set<number>>(new Set());
  const mouseDpadActiveRef = useRef(false);

  // Responsive viewport detection using visualViewport so iOS Safari toolbar height is exact
  const readViewport = () => {
    if (typeof window === 'undefined') {
      return { w: 1024, h: 768, coarse: false };
    }
    const vv = window.visualViewport;
    return {
      w: Math.round(vv?.width ?? window.innerWidth),
      h: Math.round(vv?.height ?? window.innerHeight),
      coarse:
        window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window,
    };
  };

  const [viewport, setViewport] = useState(readViewport);

  useEffect(() => {
    const onResize = () => setViewport(readViewport());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    window.visualViewport?.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, []);

  const showTouchControls =
    (isTouchMode || viewport.coarse || viewport.w <= 960) && hud.phase === 'running';
  const isShortLandscape = viewport.h <= 500 && viewport.w > viewport.h;

  // Tunnel-dive iris wipe on mount
  useEffect(() => {
    const raf = requestAnimationFrame(() => setIrisOpen(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Sync autoSprint toggle into engine
  useEffect(() => {
    engineRef.current?.setTouchInput({ sprint: autoSprint });
  }, [autoSprint]);

  // Clear stuck touch inputs whenever phase leaves 'running'
  useEffect(() => {
    if (hud.phase !== 'running') {
      dpadTouchIdRef.current = null;
      jumpTouchIdsRef.current.clear();
      slamTouchIdsRef.current.clear();
      mouseDpadActiveRef.current = false;
      setDpadDir(null);
      setJumpActive(false);
      setSlamActive(false);
      engineRef.current?.setTouchInput({
        left: false,
        right: false,
        jump: false,
        slam: false,
        sprint: autoSprint,
      });
    }
  }, [hud.phase, autoSprint]);

  const appearanceRef = useRef(appearance);
  const settingsRef = useRef(settings);
  appearanceRef.current = appearance;
  settingsRef.current = settings;

  // Boot & cleanly dispose standalone platformer engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new RootLootEngine(canvas, appearanceRef.current, settingsRef.current, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onRewardEarned: (reward) => rewardCallbackRef.current(reward),
      onTransitionPulse: (kind) => {
        setDiveFlash(kind);
        window.setTimeout(() => setDiveFlash('none'), kind === 'burrow_dive' ? 320 : 480);
      },
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setMuted(!settings.soundEnabled);
  }, [settings.soundEnabled]);

  const handleExit = () => {
    if (exiting) return;
    setShowExitConfirm(false);
    setExiting(true);
    setIrisOpen(false);
    window.setTimeout(() => {
      onExit();
    }, 340);
  };

  const handleTopExitClick = () => {
    if (hud.phase === 'running') {
      engineRef.current?.togglePause();
      setShowExitConfirm(true);
    } else if (hud.phase === 'paused') {
      setShowExitConfirm(true);
    } else {
      handleExit();
    }
  };

  // Continuous slide D-pad helper (zero dead gap between Left & Right)
  const updateDpadFromClientX = (clientX: number) => {
    const el = dpadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const mid = rect.left + rect.width * 0.5;
    const dir: 'left' | 'right' = clientX < mid ? 'left' : 'right';
    setDpadDir(dir);
    engineRef.current?.setTouchInput({
      left: dir === 'left',
      right: dir === 'right',
    });
  };

  // True independent multi-touch native listeners ({ passive: false }) for 0ms iOS Safari response!
  // Holding Left/Right with one thumb while simultaneously tapping/holding Jump, Slam, or Run works flawlessly.
  useEffect(() => {
    if (!showTouchControls) return;
    const dpadEl = dpadRef.current;
    const jumpEl = jumpBtnRef.current;
    const slamEl = slamBtnRef.current;
    const runEl = runBtnRef.current;

    const findTouchById = (list: TouchList, id: number): Touch | null => {
      for (let i = 0; i < list.length; i++) {
        if (list[i].identifier === id) return list[i];
      }
      return null;
    };

    const syncJump = () => {
      const active = jumpTouchIdsRef.current.size > 0;
      setJumpActive(active);
      engineRef.current?.setTouchInput({ jump: active });
    };

    const syncSlam = () => {
      const active = slamTouchIdsRef.current.size > 0;
      setSlamActive(active);
      engineRef.current?.setTouchInput({ slam: active });
    };

    const onDpadTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const t = e.changedTouches[0];
      if (!t) return;
      dpadTouchIdRef.current = t.identifier;
      updateDpadFromClientX(t.clientX);
    };

    const onDpadTouchMove = (e: TouchEvent) => {
      if (dpadTouchIdRef.current === null) return;
      const t = findTouchById(e.touches, dpadTouchIdRef.current);
      if (!t) return;
      e.preventDefault();
      updateDpadFromClientX(t.clientX);
    };

    const onDpadTouchEnd = (e: TouchEvent) => {
      if (dpadTouchIdRef.current === null) return;
      if (findTouchById(e.changedTouches, dpadTouchIdRef.current)) {
        e.preventDefault();
        dpadTouchIdRef.current = null;
        setDpadDir(null);
        engineRef.current?.setTouchInput({ left: false, right: false });
      }
    };

    const onJumpTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      for (let i = 0; i < e.changedTouches.length; i++) {
        jumpTouchIdsRef.current.add(e.changedTouches[i].identifier);
      }
      syncJump();
    };

    const onJumpTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        jumpTouchIdsRef.current.delete(e.changedTouches[i].identifier);
      }
      syncJump();
    };

    const onSlamTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      for (let i = 0; i < e.changedTouches.length; i++) {
        slamTouchIdsRef.current.add(e.changedTouches[i].identifier);
      }
      syncSlam();
    };

    const onSlamTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      for (let i = 0; i < e.changedTouches.length; i++) {
        slamTouchIdsRef.current.delete(e.changedTouches[i].identifier);
      }
      syncSlam();
    };

    const onRunTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setAutoSprint((prev) => !prev);
    };

    // Global safety net: if iOS cancels or ends any finger outside a button, release cleanly
    const onWindowTouchCleanup = (e: TouchEvent) => {
      const liveIds = new Set<number>();
      for (let i = 0; i < e.touches.length; i++) {
        liveIds.add(e.touches[i].identifier);
      }
      if (dpadTouchIdRef.current !== null && !liveIds.has(dpadTouchIdRef.current)) {
        dpadTouchIdRef.current = null;
        setDpadDir(null);
        engineRef.current?.setTouchInput({ left: false, right: false });
      }
      let jumpChanged = false;
      jumpTouchIdsRef.current.forEach((id) => {
        if (!liveIds.has(id)) {
          jumpTouchIdsRef.current.delete(id);
          jumpChanged = true;
        }
      });
      if (jumpChanged) syncJump();

      let slamChanged = false;
      slamTouchIdsRef.current.forEach((id) => {
        if (!liveIds.has(id)) {
          slamTouchIdsRef.current.delete(id);
          slamChanged = true;
        }
      });
      if (slamChanged) syncSlam();
    };

    const opts: AddEventListenerOptions = { passive: false };
    dpadEl?.addEventListener('touchstart', onDpadTouchStart, opts);
    dpadEl?.addEventListener('touchmove', onDpadTouchMove, opts);
    dpadEl?.addEventListener('touchend', onDpadTouchEnd, opts);
    dpadEl?.addEventListener('touchcancel', onDpadTouchEnd, opts);

    jumpEl?.addEventListener('touchstart', onJumpTouchStart, opts);
    jumpEl?.addEventListener('touchend', onJumpTouchEnd, opts);
    jumpEl?.addEventListener('touchcancel', onJumpTouchEnd, opts);

    slamEl?.addEventListener('touchstart', onSlamTouchStart, opts);
    slamEl?.addEventListener('touchend', onSlamTouchEnd, opts);
    slamEl?.addEventListener('touchcancel', onSlamTouchEnd, opts);

    runEl?.addEventListener('touchstart', onRunTouchStart, opts);

    window.addEventListener('touchend', onWindowTouchCleanup, { passive: true });
    window.addEventListener('touchcancel', onWindowTouchCleanup, { passive: true });

    return () => {
      dpadEl?.removeEventListener('touchstart', onDpadTouchStart);
      dpadEl?.removeEventListener('touchmove', onDpadTouchMove);
      dpadEl?.removeEventListener('touchend', onDpadTouchEnd);
      dpadEl?.removeEventListener('touchcancel', onDpadTouchEnd);

      jumpEl?.removeEventListener('touchstart', onJumpTouchStart);
      jumpEl?.removeEventListener('touchend', onJumpTouchEnd);
      jumpEl?.removeEventListener('touchcancel', onJumpTouchEnd);

      slamEl?.removeEventListener('touchstart', onSlamTouchStart);
      slamEl?.removeEventListener('touchend', onSlamTouchEnd);
      slamEl?.removeEventListener('touchcancel', onSlamTouchEnd);

      runEl?.removeEventListener('touchstart', onRunTouchStart);

      window.removeEventListener('touchend', onWindowTouchCleanup);
      window.removeEventListener('touchcancel', onWindowTouchCleanup);
    };
  }, [showTouchControls, isShortLandscape]);

  // Desktop mouse fallback only (touch is handled directly via non-passive TouchEvents above)
  const handleDpadMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    mouseDpadActiveRef.current = true;
    updateDpadFromClientX(e.clientX);
  };

  const handleDpadMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mouseDpadActiveRef.current) return;
    updateDpadFromClientX(e.clientX);
  };

  const handleDpadMouseUp = () => {
    if (!mouseDpadActiveRef.current) return;
    mouseDpadActiveRef.current = false;
    setDpadDir(null);
    engineRef.current?.setTouchInput({ left: false, right: false });
  };

  const bindActionMouse = (key: 'jump' | 'slam', setActive: (v: boolean) => void) => ({
    onMouseDown: (e: React.MouseEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      setActive(true);
      engineRef.current?.setTouchInput({ [key]: true });
    },
    onMouseUp: () => {
      setActive(false);
      engineRef.current?.setTouchInput({ [key]: false });
    },
    onMouseLeave: () => {
      setActive(false);
      engineRef.current?.setTouchInput({ [key]: false });
    },
  });

  const levelMeta = ROOT_LOOT_LEVEL_META[hud.levelIndex - 1] ?? ROOT_LOOT_LEVEL_META[0];
  const nextLevelMeta =
    hud.levelIndex < TOTAL_ROOT_LOOT_LEVELS
      ? ROOT_LOOT_LEVEL_META[hud.levelIndex]
      : null;
  const levelRec = hud.bestRecord.levelRecords?.[hud.levelIndex];
  const worldStages = ROOT_LOOT_LEVEL_META.filter((m) => m.worldNum === pickerWorld);
  const totalClearedCount = Object.values(hud.bestRecord.levelRecords ?? {}).filter(
    (r) => r.cleared,
  ).length;
  const cloverCount = hud.clovers.filter(Boolean).length;

  return (
    <div
      className="fixed inset-0 z-50 h-dvh w-dvw overflow-hidden select-none touch-none bg-[#18291d]"
      style={{ height: '100dvh', WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
    >
      {/* Main Full-Screen Iris Wipe Container */}
      <div
        className="relative h-full w-full transition-[clip-path] duration-500 ease-out"
        style={{
          clipPath: irisOpen ? 'circle(150% at 50% 50%)' : 'circle(0% at 50% 50%)',
        }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Subtle tunnel-dive / finish flash */}
        {diveFlash === 'burrow_dive' && (
          <div className="pointer-events-none fixed inset-0 bg-[#1a0e07]/75 transition-opacity duration-300" />
        )}
        {diveFlash === 'finish' && (
          <div className="pointer-events-none fixed inset-0 bg-[#fff5b8]/35 transition-opacity duration-500" />
        )}

        {/* Top Minimal HUD (ultra-compact on narrow portrait & short landscape phones so controls never clip!) */}
        <div
          className={`pointer-events-none absolute top-0 left-0 right-0 flex items-start justify-between gap-1 sm:gap-2 ${
            isShortLandscape ? 'px-2.5 pt-1.5' : 'px-2 pt-2.5 sm:p-4'
          }`}
          style={{
            paddingLeft: isShortLandscape ? 'max(10px, env(safe-area-inset-left))' : undefined,
            paddingRight: isShortLandscape ? 'max(10px, env(safe-area-inset-right))' : undefined,
          }}
        >
          {/* Left: Hearts, Radish/Zoomie, Carrots, 3 Golden Clovers */}
          <div className="flex min-w-0 flex-wrap items-center gap-1 sm:gap-1.5">
            <div
              className={`flex items-center gap-0.5 sm:gap-1 rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 shadow-md backdrop-blur-sm ${
                isShortLandscape ? 'px-2 py-1' : 'px-2 py-1 sm:px-3 sm:py-1.5'
              }`}
            >
              {Array.from({ length: hud.maxHearts }).map((_, i) => (
                <Heart
                  key={i}
                  className={`${isShortLandscape ? 'h-3.5 w-3.5' : 'h-3.5 w-3.5 sm:h-4.5 sm:w-4.5'} transition-transform ${
                    i < hud.hearts
                      ? 'fill-[#ef4c68] text-[#b82842] scale-100'
                      : 'fill-[#d9d0be] text-[#b5aa94] scale-90'
                  }`}
                />
              ))}
              {hud.hasRadish && (
                <span className="ml-0.5 text-tiny font-extrabold text-[#c2235c]">
                  RADISH
                </span>
              )}
              {hud.zoomieTimeLeft > 0 && (
                <span className="ml-0.5 flex items-center gap-0.5 rounded-md bg-[#ffd23f] px-1 py-0.5 text-tiny font-extrabold tabular-nums text-[#472d00]">
                  <Zap className="h-3 w-3" />
                  {hud.zoomieTimeLeft.toFixed(1)}s
                </span>
              )}
            </div>

            <div
              className={`flex items-center gap-1.5 sm:gap-2 rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 shadow-md backdrop-blur-sm ${
                isShortLandscape ? 'px-2 py-1' : 'px-2 py-1 sm:px-3 sm:py-1.5'
              }`}
            >
              <span
                className={`flex items-center gap-0.5 sm:gap-1 font-extrabold tabular-nums text-[#c95610] ${
                  isShortLandscape ? 'text-xs' : 'text-xs sm:text-sm'
                }`}
              >
                <Carrot className={isShortLandscape ? 'h-3.5 w-3.5 text-[#ff7a22]' : 'h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#ff7a22]'} />
                {hud.carrots}
              </span>
              <span className="h-3.5 w-px bg-[#d6ccb6]" />
              <div className="flex items-center gap-0.5" title="Golden Clovers">
                {hud.clovers.map((got, idx) => (
                  <Clover
                    key={idx}
                    className={`${isShortLandscape ? 'h-3.5 w-3.5' : 'h-3.5 w-3.5 sm:h-4 sm:w-4'} transition-transform ${
                      got
                        ? 'fill-[#ffd23f] text-[#b87908] scale-110'
                        : 'fill-[#e0d8c7] text-[#b2a896]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {hud.room === 'cellar' && (
              <div className="rounded-xl bg-[#2c1a0e]/90 px-2 py-0.5 text-small font-bold tracking-wide text-[#ffd96b] shadow-md">
                ROOT CELLAR
              </div>
            )}
          </div>

          {/* Right: World/Level, Score, Combo, Timer, Audio, Pause & Exit */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            <div
              className={`flex items-center gap-1.5 sm:gap-2 rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 shadow-md backdrop-blur-sm ${
                isShortLandscape ? 'px-2 py-1' : 'px-2 py-1 sm:px-3 sm:py-1.5'
              }`}
            >
              <div className="text-right leading-none">
                <div className="text-micro font-extrabold uppercase tracking-wider text-[#5b7562]">
                  {hud.stageCode}
                </div>
                <div
                  className={`font-extrabold tabular-nums text-[#1d3526] ${
                    isShortLandscape ? 'text-xs' : 'text-xs sm:text-sm'
                  }`}
                >
                  {hud.score.toLocaleString()}
                </div>
              </div>
              {hud.comboChain >= 2 && (
                <span className="rounded-lg bg-[#22a055] px-1 py-0.5 text-micro sm:text-small font-extrabold text-white">
                  x{hud.comboChain}
                </span>
              )}
              <span className="h-3.5 w-px bg-[#d6ccb6]" />
              <span
                className={`flex items-center gap-0.5 sm:gap-1 font-bold tabular-nums text-[#3f5946] ${
                  isShortLandscape ? 'text-xs' : 'text-xs sm:text-sm'
                }`}
              >
                <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                {formatTime(hud.elapsedSec)}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                if (onToggleMute) onToggleMute();
                else engineRef.current?.setMuted(!hud.muted);
              }}
              className={`pointer-events-auto flex shrink-0 items-center justify-center rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 text-[#1d3526] shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95 ${
                isShortLandscape ? 'h-8 w-8' : 'h-8.5 w-8.5 sm:h-10 sm:w-10'
              }`}
              aria-label="Toggle sound"
            >
              {hud.muted ? (
                <VolumeX className={isShortLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4 sm:h-4.5 sm:w-4.5'} />
              ) : (
                <Volume2 className={isShortLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4 sm:h-4.5 sm:w-4.5'} />
              )}
            </button>

            {(hud.phase === 'running' || hud.phase === 'paused') && (
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowExitConfirm(false);
                  engineRef.current?.togglePause();
                }}
                className={`pointer-events-auto flex shrink-0 items-center justify-center rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 text-[#1d3526] shadow-md transition hover:bg-white active:scale-95 ${
                  isShortLandscape ? 'h-8 w-8' : 'h-8.5 w-8.5 sm:h-10 sm:w-10'
                }`}
                aria-label="Pause"
                title="Pause"
              >
                <Pause className={isShortLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4 sm:h-4.5 sm:w-4.5'} />
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                handleTopExitClick();
              }}
              className={`pointer-events-auto flex shrink-0 items-center justify-center gap-1 rounded-2xl border-2 border-[#c94a3f]/35 bg-[#fff3f1]/95 font-extrabold text-[#a62a21] shadow-md transition hover:bg-white active:scale-95 ${
                isShortLandscape ? 'h-8 px-2 text-xs' : 'h-8.5 px-2 text-xs sm:h-10 sm:px-3 sm:text-sm'
              }`}
              aria-label="Exit Root & Loot"
              title="Exit to Village"
            >
              <LogOut className={isShortLandscape ? 'h-3.5 w-3.5' : 'h-3.5 w-3.5 sm:h-4 sm:w-4'} />
              <span className="hidden xs:inline sm:inline">Exit</span>
            </button>
          </div>
        </div>

        {/* Ready Start Banner (compact on landscape phones + built-in 30-level selector!) */}
        {hud.phase === 'ready' && !showLevelPicker && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center px-3"
            style={{
              paddingBottom: isShortLandscape
                ? 'max(14px, calc(env(safe-area-inset-bottom) + 10px))'
                : 'max(36px, calc(env(safe-area-inset-bottom) + 26px))',
            }}
          >
            <div
              className={`pointer-events-auto w-full rounded-3xl border-2 border-[#2a5c38]/30 bg-[#fdfaf2]/95 text-center shadow-2xl backdrop-blur-md ${
                isShortLandscape ? 'max-w-lg px-4 py-3' : 'max-w-xl p-5'
              }`}
            >
              <div className="text-small font-extrabold uppercase tracking-[0.2em] text-[#22a055]">
                {hud.stageCode} &middot; LEVEL {hud.levelIndex}/{TOTAL_ROOT_LOOT_LEVELS}
              </div>
              <h1
                className={`font-display tracking-tight text-[#1d3526] ${
                  isShortLandscape ? 'text-xl' : 'text-3xl'
                }`}
              >
                {hud.stageName}
              </h1>
              <p className="mt-0.5 text-xs font-semibold text-[#546e5a]">
                {levelMeta.subtitle} &middot; Best{' '}
                {(levelRec?.bestScore ?? hud.bestRecord.bestScore).toLocaleString()} &middot;{' '}
                {levelRec?.bestClovers ?? 0}/3 Clovers
              </p>

              {!isShortLandscape && (
                <div className="mt-2.5 hidden items-center justify-center gap-2 text-small font-semibold text-[#5f7865] sm:flex">
                  <span>A/D or Arrows Move</span>
                  <span>&middot;</span>
                  <span>Space / W Jump</span>
                  <span>&middot;</span>
                  <span>Shift Run</span>
                  <span>&middot;</span>
                  <span>S / &darr; Slam &amp; Burrow</span>
                </div>
              )}

              <div className={`${isShortLandscape ? 'mt-2.5' : 'mt-4'} flex flex-wrap items-center justify-center gap-2`}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.startRun();
                  }}
                  className={`flex items-center gap-2 rounded-2xl bg-[#22a055] font-display text-white shadow-lg shadow-[#22a055]/30 transition hover:bg-[#1b8a47] active:scale-95 ${
                    isShortLandscape ? 'px-5 py-2 text-base' : 'px-7 py-3 text-lg'
                  }`}
                >
                  <Play className="h-4 w-4 fill-current" />
                  {hud.levelIndex > 1 ? `Continue ${hud.stageCode}` : `Play ${hud.stageCode}`}
                </button>
                {(hud.levelIndex > 1 || hud.bestRecord.highestUnlockedLevel > 1) && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.selectLevel(1, true);
                    }}
                    className={`flex items-center gap-1.5 rounded-2xl border-2 border-[#e0b878] bg-[#fff5e2] font-bold text-[#7c4c08] transition hover:bg-[#ffecd0] active:scale-95 ${
                      isShortLandscape ? 'px-3.5 py-2 text-xs' : 'px-4 py-3 text-sm'
                    }`}
                  >
                    <RotateCcw className="h-4 w-4" />
                    Start Fresh (1-1)
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setPickerWorld(hud.worldNum);
                    setShowLevelPicker(true);
                  }}
                  className={`flex items-center gap-1.5 rounded-2xl border-2 border-[#2a5c38]/25 bg-[#eef7f0] font-bold text-[#1d4c2c] transition hover:bg-[#e0f2e4] active:scale-95 ${
                    isShortLandscape ? 'px-3.5 py-2 text-xs' : 'px-4 py-3 text-sm'
                  }`}
                >
                  <Layers className="h-4 w-4" />
                  Levels ({totalClearedCount}/{TOTAL_ROOT_LOOT_LEVELS})
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleExit();
                  }}
                  className={`flex items-center gap-1.5 rounded-2xl border-2 border-[#c8bfaa] bg-white font-bold text-[#3f5946] transition hover:bg-[#f4f0e4] active:scale-95 ${
                    isShortLandscape ? 'px-3.5 py-2 text-xs' : 'px-4 py-3 text-sm'
                  }`}
                >
                  <LogOut className="h-4 w-4" />
                  Return
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 30-Level Mario World Picker Modal (Worlds 1-6, 5 distinct stages each!) */}
        {showLevelPicker && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#122015]/65 p-3 backdrop-blur-sm">
            <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border-2 border-[#2a5c38]/30 bg-[#fdfaf2] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#e5decb] px-4 py-3">
                <div>
                  <div className="text-tiny font-extrabold uppercase tracking-[0.2em] text-[#22a055]">
                    Root &amp; Loot World Map &middot; {totalClearedCount}/{TOTAL_ROOT_LOOT_LEVELS} Cleared
                  </div>
                  <h2 className="font-display text-lg text-[#1d3526]">
                    World {pickerWorld}: {WORLD_THEME_META[pickerWorld - 1]?.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowLevelPicker(false);
                  }}
                  className="rounded-xl border border-[#d6ccb6] bg-white px-3 py-1.5 text-xs font-bold text-[#3f5946] hover:bg-[#f4f0e4]"
                >
                  Close
                </button>
              </div>

              {/* World 1..6 Tabs */}
              <div className="flex gap-1.5 overflow-x-auto border-b border-[#ece6d6] bg-[#f6f2e7] px-3 py-2">
                {WORLD_THEME_META.map((w) => {
                  const firstLevelInWorld = (w.worldNum - 1) * 5 + 1;
                  const unlocked = firstLevelInWorld <= hud.bestRecord.highestUnlockedLevel;
                  const active = pickerWorld === w.worldNum;
                  return (
                    <button
                      key={w.worldNum}
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setPickerWorld(w.worldNum);
                      }}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                        active
                          ? 'bg-[#22a055] text-white shadow-sm'
                          : unlocked
                            ? 'bg-white text-[#294432] hover:bg-[#e8f5ec]'
                            : 'bg-[#ebe5d6] text-[#8d8573]'
                      }`}
                    >
                      W{w.worldNum} {!unlocked && '🔒'}
                    </button>
                  );
                })}
              </div>

              {/* 5 Stages in Selected World */}
              <div className="grid grid-cols-1 gap-2 overflow-y-auto p-3 sm:grid-cols-2">
                {worldStages.map((stage) => {
                  const unlocked = stage.index <= hud.bestRecord.highestUnlockedLevel;
                  const rec = hud.bestRecord.levelRecords?.[stage.index];
                  const isCurrent = stage.index === hud.levelIndex;
                  return (
                    <button
                      key={stage.index}
                      type="button"
                      disabled={!unlocked}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        setShowLevelPicker(false);
                        engineRef.current?.selectLevel(stage.index, true);
                      }}
                      className={`flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 text-left transition ${
                        !unlocked
                          ? 'cursor-not-allowed border-[#e4ddcc] bg-[#f2ede0]/70 opacity-60'
                          : isCurrent
                            ? 'border-[#22a055] bg-[#e9f8ee] shadow-sm'
                            : 'border-[#ded6c3] bg-white hover:border-[#22a055]/60 hover:bg-[#f6fcf8]'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-black text-[#22a055]">
                            {stage.code}
                          </span>
                          {rec?.cleared && (
                            <Check className="h-3.5 w-3.5 text-[#1b8a47]" />
                          )}
                        </div>
                        <div className="truncate text-sm font-extrabold text-[#1d3526]">
                          {stage.name}
                        </div>
                        <div className="truncate text-small font-medium text-[#647a69]">
                          {stage.subtitle}
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        {unlocked ? (
                          <>
                            <div className="flex items-center gap-0.5">
                              {[0, 1, 2].map((ci) => (
                                <Clover
                                  key={ci}
                                  className={`h-3.5 w-3.5 ${
                                    ci < (rec?.bestClovers ?? 0)
                                      ? 'fill-[#ffd23f] text-[#b87908]'
                                      : 'fill-[#e0d8c7] text-[#b5aa94]'
                                  }`}
                                />
                              ))}
                            </div>
                            <span className="text-tiny font-bold tabular-nums text-[#5b7562]">
                              {rec?.bestScore ? rec.bestScore.toLocaleString() : 'Play'}
                            </span>
                          </>
                        ) : (
                          <Lock className="h-4 w-4 text-[#8d8573]" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Quick Exit Confirmation Card (triggered by top-right Exit button during an active run) */}
        {showExitConfirm && !showLevelPicker && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#122015]/58 p-4">
            <div className="w-full max-w-xs rounded-3xl border-2 border-[#c94a3f]/30 bg-[#fdfaf2] p-5 text-center shadow-2xl">
              <h2 className="font-display text-2xl text-[#1d3526]">Leave Root &amp; Loot?</h2>
              <p className="mt-1 text-xs font-semibold text-[#5b7562]">
                Your best scores and unlocked levels are saved. Return to the village?
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleExit();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#c9453a] px-4 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#b0382e] active:scale-95"
                >
                  <LogOut className="h-4 w-4" />
                  Yes, Exit to Village
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowExitConfirm(false);
                    if (hud.phase === 'paused') {
                      engineRef.current?.togglePause();
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#2a5c38]/25 bg-[#eef7f0] px-4 py-2.5 text-sm font-extrabold text-[#1d4c2c] transition hover:bg-[#e0f2e4] active:scale-95"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Keep Playing
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {hud.phase === 'paused' && !showLevelPicker && !showExitConfirm && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#122015]/55 p-4">
            <div className="w-full max-w-xs rounded-3xl border-2 border-[#2a5c38]/25 bg-[#fdfaf2] p-5 text-center shadow-2xl">
              <h2 className="font-display text-2xl text-[#1d3526]">Paused</h2>
              <p className="mt-0.5 text-xs font-semibold text-[#5b7562]">
                {hud.stageCode} &middot; {hud.stageName}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.togglePause();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22a055] px-4 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1b8a47] active:scale-95"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.restart();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#d4cbb8] bg-white px-4 py-2 text-sm font-bold text-[#1d3526] transition hover:bg-[#f5f0e3] active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restart Stage
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setPickerWorld(hud.worldNum);
                    setShowLevelPicker(true);
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#2a5c38]/25 bg-[#eef7f0] px-4 py-2 text-sm font-bold text-[#1d4c2c] transition hover:bg-[#e0f2e4] active:scale-95"
                >
                  <Layers className="h-4 w-4" />
                  Choose Level ({hud.levelIndex}/{TOTAL_ROOT_LOOT_LEVELS})
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleExit();
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#c94a3f]/35 bg-[#fff3f1] px-4 py-2 text-sm font-extrabold text-[#a62a21] transition hover:bg-[#ffe5e1] active:scale-95"
                >
                  <LogOut className="h-4 w-4" />
                  Exit to Village
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage Clear Summary Card (fits cleanly on both desktop & horizontal mobile!) */}
        {hud.phase === 'cleared' && hud.summary && !showLevelPicker && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#122015]/45 p-3 backdrop-blur-[2px]">
            <div
              className={`max-h-[90dvh] w-full overflow-y-auto rounded-3xl border-2 border-[#d89c22]/50 bg-[#fdfaf2]/97 text-center shadow-2xl ${
                isShortLandscape ? 'max-w-xl p-3.5' : 'max-w-md p-5'
              }`}
            >
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#996005]">
                <Sparkles className="mr-1 inline h-3.5 w-3.5" />
                {hud.stageCode} Clear!
                {hud.summary.isNewBestScore && (
                  <span className="ml-2 text-[#22a055]">&middot; New Best!</span>
                )}
              </div>
              <h2
                className={`mt-0.5 font-display text-[#1d3526] ${
                  isShortLandscape ? 'text-xl' : 'text-3xl'
                }`}
              >
                {hud.summary.heightLabel}
              </h2>

              {/* Golden Clovers trio */}
              <div className={`${isShortLandscape ? 'mt-2' : 'mt-3'} flex items-center justify-center gap-2.5`}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-center rounded-2xl border-2 ${
                      isShortLandscape ? 'h-9 w-9' : 'h-11 w-11'
                    } ${
                      hud.clovers[i]
                        ? 'border-[#d89c22] bg-[#fff3bd]'
                        : 'border-[#d8d0bd] bg-[#f1ecde]'
                    }`}
                  >
                    <Clover
                      className={`${isShortLandscape ? 'h-5 w-5' : 'h-6 w-6'} ${
                        hud.clovers[i]
                          ? 'fill-[#ffd23f] text-[#b37406]'
                          : 'fill-[#d9d1c0] text-[#ada38e]'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div
                className={`${isShortLandscape ? 'mt-2.5 grid-cols-3' : 'mt-4 grid-cols-2'} grid gap-1.5 text-left text-xs`}
              >
                <div className="rounded-xl bg-[#f1ece0] px-2.5 py-1.5">
                  <div className="text-tiny font-bold text-[#617565]">Total Score</div>
                  <div className="text-sm font-extrabold tabular-nums text-[#d88f12]">
                    {hud.summary.totalScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f1ece0] px-2.5 py-1.5">
                  <div className="text-tiny font-bold text-[#617565]">Time Bonus</div>
                  <div className="text-sm font-extrabold tabular-nums text-[#1d3526]">
                    +{hud.summary.timeBonus} ({formatTime(hud.summary.elapsedSec)})
                  </div>
                </div>
                <div className="rounded-xl bg-[#f1ece0] px-2.5 py-1.5">
                  <div className="text-tiny font-bold text-[#617565]">Sunflower</div>
                  <div className="text-sm font-extrabold tabular-nums text-[#1d3526]">
                    +{hud.summary.heightBonus}
                  </div>
                </div>
                {!isShortLandscape && (
                  <>
                    <div className="rounded-xl bg-[#f1ece0] px-2.5 py-1.5">
                      <div className="text-tiny font-bold text-[#617565]">Course Score</div>
                      <div className="text-sm font-extrabold tabular-nums text-[#1d3526]">
                        {hud.summary.courseScore.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f1ece0] px-2.5 py-1.5">
                      <div className="text-tiny font-bold text-[#617565]">Best Stomp</div>
                      <div className="text-sm font-extrabold tabular-nums text-[#1d3526]">
                        x{hud.summary.bestStompChain}
                      </div>
                    </div>
                    <div className="rounded-xl bg-[#f1ece0] px-2.5 py-1.5">
                      <div className="text-tiny font-bold text-[#617565]">Secret Vault</div>
                      <div className="text-sm font-extrabold text-[#1d3526]">
                        {hud.summary.secretVaultFound ? 'Found!' : 'Not yet'}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {hud.reward && (
                <div className="mt-2.5 text-xs font-extrabold text-[#2b5e3b]">
                  +{hud.reward.scoreEarned} Score &middot; +{hud.reward.xpEarned} XP &middot; +
                  {hud.reward.carrotsEarned} Carrots
                  {hud.reward.goldenCarrotsEarned > 0
                    ? ` · +${hud.reward.goldenCarrotsEarned} Golden`
                    : ''}
                </div>
              )}

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                {nextLevelMeta && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      engineRef.current?.nextLevel();
                    }}
                    className="flex items-center gap-1.5 rounded-2xl bg-[#22a055] px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1b8a47] active:scale-95"
                  >
                    Next: {nextLevelMeta.code}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    engineRef.current?.restart();
                  }}
                  className="flex items-center gap-1.5 rounded-2xl border-2 border-[#2a5c38]/25 bg-[#eef7f0] px-4 py-2.5 text-sm font-bold text-[#1d4c2c] transition hover:bg-[#e0f2e4] active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setPickerWorld(hud.worldNum);
                    setShowLevelPicker(true);
                  }}
                  className="flex items-center gap-1.5 rounded-2xl border-2 border-[#cfc6b0] bg-white px-3.5 py-2.5 text-sm font-bold text-[#3f5946] transition hover:bg-[#f4f0e4] active:scale-95"
                >
                  <Layers className="h-4 w-4" />
                  Levels
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleExit();
                  }}
                  className="flex items-center gap-1.5 rounded-2xl border-2 border-[#cfc6b0] bg-white px-3.5 py-2.5 text-sm font-bold text-[#3f5946] transition hover:bg-[#f4f0e4] active:scale-95"
                >
                  <LogOut className="h-4 w-4" />
                  Exit
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Ergonomic Multi-Touch Mobile Controls (generous hit halos + translucent clarity!) */}
        {showTouchControls && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between"
            style={{
              paddingLeft: isShortLandscape
                ? 'max(22px, calc(env(safe-area-inset-left) + 12px))'
                : 'max(16px, env(safe-area-inset-left))',
              paddingRight: isShortLandscape
                ? 'max(22px, calc(env(safe-area-inset-right) + 12px))'
                : 'max(16px, env(safe-area-inset-right))',
              paddingBottom: isShortLandscape
                ? 'max(10px, calc(env(safe-area-inset-bottom) + 6px))'
                : 'max(46px, calc(env(safe-area-inset-bottom) + 36px))',
            }}
          >
            {/* Left Thumb: Large Continuous Slide Rocker D-Pad with generous invisible touch halo */}
            <div
              ref={dpadRef}
              onMouseDown={handleDpadMouseDown}
              onMouseMove={handleDpadMouseMove}
              onMouseUp={handleDpadMouseUp}
              onMouseLeave={handleDpadMouseUp}
              role="group"
              aria-label="Slide left or right to move"
              className="pointer-events-auto -ml-3 -mb-3 cursor-pointer p-3 touch-none"
            >
              <div
                className={`grid grid-cols-2 overflow-hidden border-2 border-white/75 bg-[#13261a]/52 shadow-xl ${
                  isShortLandscape ? 'h-16 w-46 rounded-[24px]' : 'h-18 w-46 rounded-[26px]'
                }`}
              >
                <div
                  className={`flex items-center justify-center border-r border-white/25 transition-colors ${
                    dpadDir === 'left' ? 'bg-[#22a055]/90 text-white' : 'text-white/95'
                  }`}
                >
                  <ArrowLeft className={isShortLandscape ? 'h-7.5 w-7.5 stroke-[2.7]' : 'h-8 w-8 stroke-[2.6]'} />
                </div>
                <div
                  className={`flex items-center justify-center transition-colors ${
                    dpadDir === 'right' ? 'bg-[#22a055]/90 text-white' : 'text-white/95'
                  }`}
                >
                  <ArrowRight className={isShortLandscape ? 'h-7.5 w-7.5 stroke-[2.7]' : 'h-8 w-8 stroke-[2.6]'} />
                </div>
              </div>
            </div>

            {/* Right Thumb: Natural Thumb-Arc Multi-Touch Action Cluster */}
            {isShortLandscape ? (
              /* Ergonomic Landscape Arc: Stacked [RUN] over generous [SLAM/ENTER] beside translucent [JUMP] */
              <div className="pointer-events-auto flex items-end gap-2.5 touch-none">
                <div className="flex flex-col items-center gap-1.5">
                  <button
                    ref={runBtnRef}
                    type="button"
                    onMouseDown={(e) => {
                      if (e.button !== 0) return;
                      setAutoSprint((prev) => !prev);
                    }}
                    aria-label="Toggle Run Speed"
                    className={`flex h-9 w-16 items-center justify-center gap-1 rounded-2xl border-2 text-white shadow-md transition active:scale-95 touch-none ${
                      autoSprint
                        ? 'border-[#fff2a6] bg-[#e5940c]/88 shadow-[#e5940c]/35'
                        : 'border-white/60 bg-[#2a2319]/52'
                    }`}
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span className="text-micro font-black leading-none tracking-wide">
                      {autoSprint ? 'RUN' : 'WALK'}
                    </span>
                  </button>

                  {/* Expanded invisible touch halo around SLAM / ENTER button */}
                  <div
                    ref={slamBtnRef}
                    {...bindActionMouse('slam', setSlamActive)}
                    role="button"
                    aria-label="Slam or Enter Burrow"
                    className="-m-1.5 cursor-pointer p-1.5 touch-none"
                  >
                    <div
                      className={`flex h-14 w-16 flex-col items-center justify-center rounded-2xl border-2 text-white shadow-lg transition ${
                        hud.nearBurrow
                          ? 'scale-105 border-[#ffe47a] bg-[#d98a16]/90'
                          : slamActive
                            ? 'scale-92 border-white bg-[#8f5b2e]/90'
                            : 'border-white/70 bg-[#5c3c21]/62'
                      }`}
                    >
                      <ArrowDown className="h-5.5 w-5.5 stroke-[2.7]" />
                      <span className="text-micro font-black leading-none tracking-wide">
                        {hud.nearBurrow ? 'ENTER' : 'SLAM'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expanded invisible touch pad around translucent Jump button for instant 0-miss response */}
                <div
                  ref={jumpBtnRef}
                  {...bindActionMouse('jump', setJumpActive)}
                  role="button"
                  aria-label="Jump"
                  className="-mr-3 -mb-3 flex cursor-pointer items-center justify-center p-3 touch-none"
                >
                  <div
                    className={`flex h-[78px] w-[78px] flex-col items-center justify-center rounded-full border-3 border-white/90 text-white shadow-xl transition-transform duration-75 ${
                      jumpActive
                        ? 'scale-92 bg-[#168542]/95'
                        : 'bg-[#1fa054]/72 shadow-[#1fa054]/30'
                    }`}
                  >
                    <ArrowUp className="h-8.5 w-8.5 stroke-[2.8]" />
                    <span className="text-tiny font-black leading-none tracking-wider">
                      JUMP
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* Portrait Arc: Stacked RUN + SLAM next to Giant JUMP inside the soil zone */
              <div className="pointer-events-auto flex items-end gap-3 touch-none">
                <div className="flex flex-col items-center gap-2">
                  <button
                    ref={runBtnRef}
                    type="button"
                    onMouseDown={(e) => {
                      if (e.button !== 0) return;
                      setAutoSprint((prev) => !prev);
                    }}
                    aria-label="Toggle Run Speed"
                    className={`flex h-12 w-15 flex-col items-center justify-center rounded-2xl border-2 text-white shadow-lg transition active:scale-95 touch-none ${
                      autoSprint
                        ? 'border-[#fff2a6] bg-[#e5940c]/90 shadow-[#e5940c]/40'
                        : 'border-white/60 bg-[#2a2319]/58'
                    }`}
                  >
                    <Zap className="h-4.5 w-4.5" />
                    <span className="text-micro font-black leading-none tracking-wide">
                      {autoSprint ? 'RUN ON' : 'RUN'}
                    </span>
                  </button>

                  <div
                    ref={slamBtnRef}
                    {...bindActionMouse('slam', setSlamActive)}
                    role="button"
                    aria-label="Slam or Enter Burrow"
                    className="-m-1.5 cursor-pointer p-1.5 touch-none"
                  >
                    <div
                      className={`flex h-14 w-15 flex-col items-center justify-center rounded-2xl border-2 text-white shadow-lg transition ${
                        hud.nearBurrow
                          ? 'scale-105 border-[#ffe47a] bg-[#d98a16]/92'
                          : slamActive
                            ? 'scale-92 border-white bg-[#8f5b2e]/92'
                            : 'border-white/65 bg-[#5c3c21]/68'
                      }`}
                    >
                      <ArrowDown className="h-5.5 w-5.5 stroke-[2.6]" />
                      <span className="text-micro font-black leading-none tracking-wide">
                        {hud.nearBurrow ? 'ENTER' : 'SLAM'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Expanded invisible touch pad around giant Jump button for instant 0-miss response */}
                <div
                  ref={jumpBtnRef}
                  {...bindActionMouse('jump', setJumpActive)}
                  role="button"
                  aria-label="Jump"
                  className="-mr-3 -mb-3 flex cursor-pointer items-center justify-center p-3.5 touch-none"
                >
                  <div
                    className={`flex h-24 w-24 flex-col items-center justify-center rounded-full border-3 border-white/90 text-white shadow-2xl transition-transform duration-75 ${
                      jumpActive
                        ? 'scale-92 bg-[#168542]/95'
                        : 'bg-[#22a055]/82 shadow-[#22a055]/35'
                    }`}
                  >
                    <ArrowUp className="h-10 w-10 stroke-[2.8]" />
                    <span className="text-small font-black leading-none tracking-wider">
                      JUMP
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Quiet control hint for desktop during play */}
        {!showTouchControls && hud.phase === 'running' && cloverCount < 3 && (
          <div className="pointer-events-none absolute bottom-2.5 left-1/2 hidden -translate-x-1/2 rounded-full bg-[#1a2e20]/50 px-3.5 py-1 text-small font-semibold text-white/90 backdrop-blur-sm sm:block">
            A/D or Arrows Move &middot; Space / W Jump &middot; Shift Sprint &middot; S / &darr; Slam &amp; Burrow
          </div>
        )}
      </div>
    </div>
  );
}
