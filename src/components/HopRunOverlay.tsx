import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Flag,
  Heart,
  Infinity as InfinityIcon,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HopRunEngine } from '../game/hopRun/engine';
import { getMedalMeta, loadHopRunBest } from '../game/hopRun/judges';
import {
  HOP_RUN_CHAMPIONSHIP_DISTANCE,
  HOP_RUN_MAX_HEARTS,
  HopRunHudSnapshot,
  HopRunMode,
  HopRunRewardPayload,
} from '../game/hopRun/types';
import { BunnyAppearance, GameSettings } from '../game/types';

interface HopRunOverlayProps {
  appearance: BunnyAppearance;
  settings: GameSettings;
  isTouchMode: boolean;
  onRewardEarned: (reward: HopRunRewardPayload) => void;
  onExit: () => void;
  onToggleMute?: () => void;
}

const INITIAL_HUD: HopRunHudSnapshot = {
  phase: 'ready',
  mode: 'championship',
  countdownNum: 3,
  distanceM: 0,
  targetDistanceM: HOP_RUN_CHAMPIONSHIP_DISTANCE,
  progress: 0,
  speedMps: 15.5,
  speedPct: 0,
  score: 0,
  combo: 0,
  multiplier: 1,
  hearts: HOP_RUN_MAX_HEARTS,
  maxHearts: HOP_RUN_MAX_HEARTS,
  mudTimer: 0,
  boostTimer: 0,
  biomeId: 'meadow',
  biomeLabel: 'Cloverfield Meadow',
  callouts: [],
  liveReactions: [],
  judgeCards: [],
  revealedJudgeCount: 0,
  averageJudgeScore: 0,
  medalTier: 'bronze',
  stats: {
    distanceM: 0,
    targetDistanceM: HOP_RUN_CHAMPIONSHIP_DISTANCE,
    elapsedSec: 0,
    score: 0,
    basePoints: 0,
    cleanJumpCount: 0,
    cleanJumpPoints: 0,
    closeCallCount: 0,
    closeCallPoints: 0,
    collectiblesCount: 0,
    goldenCarrotsCollected: 0,
    ribbonsCollected: 0,
    collectiblePoints: 0,
    completionBonus: 0,
    timeBonus: 0,
    stumbles: 0,
    mudHits: 0,
    maxCombo: 0,
    comboUptimeSec: 0,
    avgSpeedMps: 0,
    finishedCourse: false,
  },
  bestRecord: loadHopRunBest(),
  isNewBest: false,
  reward: null,
  muted: false,
};

const CALLOUT_TONE_CLASSES: Record<string, string> = {
  gold: 'border-[#f4c653] bg-[#fff8dd]/95 text-[#7a4b00]',
  emerald: 'border-[#63c987] bg-[#e9fbf0]/95 text-[#145830]',
  teal: 'border-[#5cc4c0] bg-[#e6fbfa]/95 text-[#125150]',
  rose: 'border-[#f28ea3] bg-[#fff0f3]/95 text-[#8a1e37]',
  amber: 'border-[#e6a452] bg-[#fff4e5]/95 text-[#7a400a]',
};

const JUDGE_AVATAR_LABELS: Record<string, { initials: string; bg: string }> = {
  willow: { initials: 'W', bg: '#258a54' },
  barnaby: { initials: 'B', bg: '#d47c12' },
  poppy: { initials: 'P', bg: '#cc455c' },
};

export function HopRunOverlay({
  appearance,
  settings,
  isTouchMode,
  onRewardEarned,
  onExit,
  onToggleMute,
}: HopRunOverlayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HopRunEngine | null>(null);
  const rewardCallbackRef = useRef(onRewardEarned);
  rewardCallbackRef.current = onRewardEarned;

  const [hud, setHud] = useState<HopRunHudSnapshot>(() => ({
    ...INITIAL_HUD,
    bestRecord: loadHopRunBest(),
    muted: !settings.soundEnabled,
  }));
  const [selectedMode, setSelectedMode] = useState<HopRunMode>(
    () => loadHopRunBest().lastMode ?? 'championship',
  );
  const [curtainOpen, setCurtainOpen] = useState(false);
  const [exiting, setExiting] = useState(false);
  const leftBtnRef = useRef<HTMLButtonElement | null>(null);
  const rightBtnRef = useRef<HTMLButtonElement | null>(null);
  const jumpBtnRef = useRef<HTMLButtonElement | null>(null);

  const readViewport = () => {
    if (typeof window === 'undefined') return { w: 1024, h: 768, coarse: false };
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

  const showTouchButtons = (isTouchMode || viewport.coarse) && hud.phase === 'running';
  const isShortLandscape = viewport.h <= 500 && viewport.w > viewport.h;

  // Native non-passive touchstart listeners on Hop-Run buttons so taps respond in 0ms,
  // support simultaneous steer + jump, and never double-trigger or leak through to canvas!
  useEffect(() => {
    if (!showTouchButtons) return;
    const leftEl = leftBtnRef.current;
    const rightEl = rightBtnRef.current;
    const jumpEl = jumpBtnRef.current;

    const onLeftTouch = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      engineRef.current?.steer(-1);
    };
    const onRightTouch = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      engineRef.current?.steer(1);
    };
    const onJumpTouch = (e: TouchEvent) => {
      e.preventDefault();
      e.stopPropagation();
      engineRef.current?.requestJump();
    };

    const opts: AddEventListenerOptions = { passive: false };
    leftEl?.addEventListener('touchstart', onLeftTouch, opts);
    rightEl?.addEventListener('touchstart', onRightTouch, opts);
    jumpEl?.addEventListener('touchstart', onJumpTouch, opts);

    return () => {
      leftEl?.removeEventListener('touchstart', onLeftTouch);
      rightEl?.removeEventListener('touchstart', onRightTouch);
      jumpEl?.removeEventListener('touchstart', onJumpTouch);
    };
  }, [showTouchButtons]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setCurtainOpen(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new HopRunEngine(el, appearance, settings, {
      onHudUpdate: (nextHud) => {
        setHud(nextHud);
      },
      onRewardEarned: (reward) => {
        rewardCallbackRef.current(reward);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount runner scene once per entry to keep loop stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setMuted(!settings.soundEnabled);
  }, [settings.soundEnabled]);

  const handleExit = () => {
    if (exiting) return;
    setExiting(true);
    setCurtainOpen(false);
    window.setTimeout(() => {
      onExit();
    }, 240);
  };

  const handleStart = (mode: HopRunMode = selectedMode, startStage: 1 | 2 | 3 = 1) => {
    setSelectedMode(mode);
    engineRef.current?.startRun(mode, startStage);
  };

  const handleToggleMute = () => {
    if (onToggleMute) {
      onToggleMute();
    } else {
      engineRef.current?.setMuted(!hud.muted);
    }
  };

  const medalMeta = getMedalMeta(hud.medalTier);
  const isStreakHot = hud.multiplier >= 3;
  const allJudgesRevealed = hud.revealedJudgeCount >= hud.judgeCards.length && hud.judgeCards.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 h-dvh w-dvw overflow-hidden bg-[#4aa8eb] select-none touch-none"
      style={{ height: '100dvh', WebkitTouchCallout: 'none', WebkitUserSelect: 'none' }}
      role="application"
      aria-label="Grand Hop-Run Championship"
    >
      {/* Dedicated Full-Screen 3D Behind-the-Bunny POV Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle warm golden edge glow only during hot combo streaks (zero white haze) */}
      {hud.phase === 'running' && isStreakHot && hud.speedPct > 0.25 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: Math.min(0.55, hud.speedPct * 0.55),
            boxShadow: 'inset 0 0 84px rgba(255, 196, 46, 0.45)',
          }}
        />
      )}

      {/* Turbo boost cyan-gold edge glow */}
      {hud.phase === 'running' && hud.boostTimer > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 96px rgba(34, 232, 255, 0.55)',
          }}
        />
      )}

      {/* Mud splash screen-edge tint */}
      {hud.phase === 'running' && hud.mudTimer > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: 'inset 0 0 75px rgba(102, 66, 38, 0.45)',
          }}
        />
      )}

      {/* Top HUD Bar (active during countdown, running, paused) */}
      {(hud.phase === 'countdown' || hud.phase === 'running' || hud.phase === 'paused') && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-1.5 p-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-2 sm:p-4">
          {/* Top Row on mobile (Left + Right); Desktop spreads Left / Center / Right */}
          <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:flex-col sm:items-start sm:gap-1.5">
            {/* Left: Hearts + Progress */}
            <div className="flex min-w-0 items-center gap-1.5 rounded-2xl border-2 border-white/80 bg-[#fdfaf2]/90 px-2.5 py-1.5 shadow-lg backdrop-blur-sm sm:gap-2 sm:px-3">
              <div className="flex shrink-0 items-center gap-0.5 sm:gap-1" aria-label={`Stamina ${hud.hearts} of ${hud.maxHearts}`}>
                {Array.from({ length: hud.maxHearts }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`h-3.5 w-3.5 transition-transform sm:h-5 sm:w-5 ${
                      idx < hud.hearts
                        ? 'scale-100 fill-[#f04f75] text-[#d6345d]'
                        : 'scale-90 fill-[#e5ddd2] text-[#c4b8aa]'
                    }`}
                  />
                ))}
              </div>
              <div className="h-3.5 w-px bg-[#dfd6c3] sm:h-4" />
              {hud.mode === 'championship' ? (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <Flag className="h-3.5 w-3.5 shrink-0 text-[#1f8a52]" />
                  <div className="h-2 w-12 overflow-hidden rounded-full bg-[#e6dfd0] sm:h-2.5 sm:w-32">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#29b868] to-[#f4b632] transition-[width] duration-150"
                      style={{ width: `${Math.round(hud.progress * 100)}%` }}
                    />
                  </div>
                  <span className="font-display text-xs font-extrabold text-[#1c3b27] sm:text-sm">
                    {hud.distanceM}m
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-1 font-display text-xs font-extrabold text-[#1c3b27] sm:gap-1.5 sm:text-sm">
                  <InfinityIcon className="h-4 w-4 shrink-0 text-[#1f8a52]" />
                  <span>{hud.distanceM}m</span>
                </div>
              )}
            </div>

            {/* Mobile Right Controls (hidden on sm+, shown on mobile right inside row 1) */}
            <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:hidden">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-white/80 bg-[#fdfaf2]/92 text-[#1e3d29] shadow-md transition hover:bg-white"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                aria-label={hud.phase === 'paused' ? 'Resume run' : 'Pause run'}
                className="flex h-8 w-8 items-center justify-center rounded-xl border-2 border-white/80 bg-[#fdfaf2]/92 text-[#1e3d29] shadow-md transition hover:bg-white"
              >
                {hud.phase === 'paused' ? (
                  <Play className="h-4 w-4 fill-current" />
                ) : (
                  <Pause className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={handleExit}
                aria-label="Exit Hop-Run"
                className="flex h-8 items-center justify-center gap-1 rounded-xl border-2 border-white/85 bg-[#fff0f2]/95 px-2 text-[11px] font-extrabold text-[#9b1c36] shadow-md transition active:scale-95"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                <span>Exit</span>
              </button>
            </div>

            {/* Desktop Biome Zone Pill under Hearts */}
            {hud.phase === 'running' && (
              <div
                className={`hidden w-fit items-center gap-1.5 rounded-full border border-white/80 px-2.5 py-0.5 text-xs font-extrabold tracking-wide shadow-sm backdrop-blur-sm sm:inline-flex ${
                  hud.biomeId === 'orchard'
                    ? 'bg-[#ffe9f2]/92 text-[#9c2356]'
                    : hud.biomeId === 'sunset'
                      ? 'bg-[#fff0da]/92 text-[#8f4408]'
                      : hud.biomeId === 'starlight'
                        ? 'bg-[#1f2c5e]/90 text-[#ffe680]'
                        : 'bg-[#e9fbf0]/92 text-[#146134]'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{hud.biomeLabel}</span>
              </div>
            )}
          </div>

          {/* Center Score & Multiplier (tucked cleanly under row 1 on mobile, centered on desktop) */}
          <div className="flex w-full items-center justify-between sm:w-auto sm:justify-center">
            {hud.phase === 'running' && (
              <div
                className={`inline-flex items-center gap-1 rounded-full border border-white/80 px-2.5 py-0.5 text-[10px] font-extrabold tracking-wide shadow-sm backdrop-blur-sm sm:hidden ${
                  hud.biomeId === 'orchard'
                    ? 'bg-[#ffe9f2]/92 text-[#9c2356]'
                    : hud.biomeId === 'sunset'
                      ? 'bg-[#fff0da]/92 text-[#8f4408]'
                      : hud.biomeId === 'starlight'
                        ? 'bg-[#1f2c5e]/90 text-[#ffe680]'
                        : 'bg-[#e9fbf0]/92 text-[#146134]'
                }`}
              >
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{hud.biomeLabel}</span>
              </div>
            )}
            <div className="ml-auto flex items-center gap-2 rounded-2xl border-2 border-white/85 bg-[#fdfaf2]/92 px-3 py-1 shadow-lg backdrop-blur-sm sm:ml-0 sm:px-3.5 sm:py-1.5">
              <div className="text-center leading-tight">
                <div className="font-display text-sm font-extrabold tracking-tight text-[#163623] sm:text-xl">
                  {hud.score.toLocaleString()}
                </div>
                <div className="text-[9px] font-bold uppercase tracking-wider text-[#4f725c] sm:text-[10px]">
                  pts
                </div>
              </div>
              <div
                className={`flex items-center justify-center rounded-xl border px-2 py-0.5 font-display text-xs font-extrabold transition-all sm:px-2.5 sm:py-1 sm:text-sm ${
                  hud.multiplier >= 5
                    ? 'scale-105 border-[#f2a900] bg-gradient-to-r from-[#ffd44d] to-[#ff9b2e] text-[#5c3000] shadow-md'
                    : hud.multiplier >= 3
                      ? 'border-[#4dc27e] bg-[#dff9ea] text-[#116434] shadow-sm'
                      : hud.multiplier === 2
                        ? 'border-[#7ec3e6] bg-[#e6f5fd] text-[#14557a]'
                        : 'border-[#ddd5c4] bg-[#f4efe4] text-[#5c6f62]'
                }`}
              >
                x{hud.multiplier}
              </div>
            </div>
          </div>

          {/* Desktop Right: Audio, Pause & Always-Visible Exit Controls */}
          <div className="pointer-events-auto hidden shrink-0 items-center gap-1.5 sm:flex">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/80 bg-[#fdfaf2]/90 text-[#1e3d29] shadow-md transition hover:bg-white"
            >
              {hud.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              aria-label={hud.phase === 'paused' ? 'Resume run' : 'Pause run'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-white/80 bg-[#fdfaf2]/90 text-[#1e3d29] shadow-md transition hover:bg-white"
            >
              {hud.phase === 'paused' ? (
                <Play className="h-5 w-5 fill-current" />
              ) : (
                <Pause className="h-5 w-5" />
              )}
            </button>
            <button
              type="button"
              onClick={handleExit}
              aria-label="Exit Hop-Run"
              className="flex h-10 items-center justify-center gap-1 rounded-xl border-2 border-white/85 bg-[#fff0f2]/95 px-3 text-sm font-extrabold text-[#9b1c36] shadow-md transition hover:bg-white active:scale-95"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span>Exit</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Live Judge Reaction Bubbles (top-right under controls) */}
      {hud.phase === 'running' && hud.liveReactions.length > 0 && (
        <div className="pointer-events-none fixed right-2.5 top-16 z-20 flex flex-col items-end gap-1.5 sm:right-4 sm:top-20">
          {hud.liveReactions.slice(-2).map((rx) => {
            const av = JUDGE_AVATAR_LABELS[rx.judgeId] ?? JUDGE_AVATAR_LABELS.willow;
            return (
              <div
                key={`${rx.judgeId}-${rx.createdAt}`}
                className="flex items-center gap-1.5 rounded-full border border-white/90 bg-[#fffdf7]/92 py-1 pl-1.5 pr-3 shadow-md backdrop-blur-sm"
              >
                <span
                  className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: av.bg }}
                >
                  {av.initials}
                </span>
                <span className="text-[11px] font-extrabold text-[#1f3b28] sm:text-xs">
                  {rx.text}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Brief Floating World-Space Action Callouts */}
      {hud.phase === 'running' && hud.callouts.length > 0 && (
        <div className="pointer-events-none fixed inset-x-0 top-[20%] z-20 flex flex-col items-center gap-1.5 px-4">
          {hud.callouts.slice(-2).map((c) => (
            <div
              key={c.id}
              className={`flex items-center gap-2 rounded-full border-2 px-4 py-1 font-display text-sm font-extrabold shadow-lg sm:text-base ${
                CALLOUT_TONE_CLASSES[c.tone] ?? CALLOUT_TONE_CLASSES.emerald
              }`}
            >
              <span>{c.label}</span>
              {c.pointsText && <span className="opacity-90">{c.pointsText}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Countdown Badge */}
      {hud.phase === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-[#fdfaf2]/92 font-display text-6xl font-extrabold text-[#1c7c48] shadow-2xl sm:h-36 sm:w-36 sm:text-7xl">
            {hud.countdownNum > 0 ? hud.countdownNum : 'GO!'}
          </div>
        </div>
      )}

      {/* Ready Phase: Clean title + heat selector over the live 3D POV course */}
      {hud.phase === 'ready' && (
        <div
          className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 pt-4 sm:px-6 sm:pt-6"
          style={{
            paddingBottom: isShortLandscape
              ? 'max(14px, calc(env(safe-area-inset-bottom) + 10px))'
              : 'max(28px, calc(env(safe-area-inset-bottom) + 18px))',
          }}
        >
          {/* Top Title Crest */}
          <div className="mt-1 flex flex-col items-center text-center sm:mt-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f5d277] bg-[#fff8e0]/95 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#905700] shadow-md">
              <Trophy className="h-3.5 w-3.5" />
              Bunnyburrow Arena Event
            </div>
            <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_3px_0_rgba(24,58,36,0.65)] sm:text-5xl">
              Grand Hop-Run Championship
            </h1>
            {hud.bestRecord.bestScore > 0 && (
              <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/80 bg-[#19472c]/70 px-3.5 py-1 text-xs font-bold text-[#fef5d6] backdrop-blur-sm">
                <Award className="h-3.5 w-3.5 text-[#ffd55a]" />
                Best {hud.bestRecord.bestScore.toLocaleString()} pts
                {hud.bestRecord.bestAverageJudge > 0 && (
                  <span>· Judges {hud.bestRecord.bestAverageJudge.toFixed(1)}/10</span>
                )}
              </div>
            )}
          </div>

          {/* Bottom Launch Dock */}
          <div className="pointer-events-auto mb-2 flex w-full max-w-md flex-col items-center gap-3 rounded-[28px] border-2 border-white/90 bg-[#fdfaf2]/92 p-4 shadow-2xl backdrop-blur-md">
            <div className="grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedMode('championship')}
                className={`flex flex-col items-center rounded-2xl border-2 px-3 py-2 text-center transition ${
                  selectedMode === 'championship'
                    ? 'border-[#259b58] bg-[#e8faef] text-[#144f2c] shadow-sm'
                    : 'border-[#e3dac7] bg-white text-[#4f6957] hover:bg-[#faf6ec]'
                }`}
              >
                <span className="flex items-center gap-1 font-display text-sm font-extrabold">
                  <Flag className="h-3.5 w-3.5" />
                  Championship
                </span>
                <span className="text-[11px] font-bold opacity-80">920m · Finish Arch</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedMode('endless')}
                className={`flex flex-col items-center rounded-2xl border-2 px-3 py-2 text-center transition ${
                  selectedMode === 'endless'
                    ? 'border-[#d88918] bg-[#fff5e0] text-[#7a4504] shadow-sm'
                    : 'border-[#e3dac7] bg-white text-[#4f6957] hover:bg-[#faf6ec]'
                }`}
              >
                <span className="flex items-center gap-1 font-display text-sm font-extrabold">
                  <InfinityIcon className="h-3.5 w-3.5" />
                  Endless Heat
                </span>
                <span className="text-[11px] font-bold opacity-80">Run until 3 stumbles</span>
              </button>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExit}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#d9d2c2] bg-white px-4 py-3 text-xs font-extrabold text-[#3c5644] shadow-sm transition hover:bg-[#f5f0e5] sm:text-sm"
              >
                <LogOut className="h-4 w-4" />
                Return
              </button>
              {selectedMode === 'championship' && (hud.bestRecord.lastStage ?? 1) > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleStart('championship', 1)}
                    className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#e0b878] bg-[#fff5e2] px-3.5 py-3 text-xs font-extrabold text-[#7c4c08] shadow-sm transition hover:bg-[#ffecd0] sm:text-sm"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Start Fresh (S1)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleStart('championship', hud.bestRecord.lastStage ?? 2)
                    }
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#2bbd68] to-[#1d914e] px-5 py-3 font-display text-sm font-extrabold text-white shadow-lg transition hover:brightness-105 active:scale-[0.98] sm:text-base"
                  >
                    <Play className="h-5 w-5 fill-current" />
                    Continue Stage {hud.bestRecord.lastStage}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => handleStart(selectedMode, 1)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#2bbd68] to-[#1d914e] px-5 py-3 font-display text-base font-extrabold text-white shadow-lg transition hover:brightness-105 active:scale-[0.98]"
                >
                  <Play className="h-5 w-5 fill-current" />
                  Start Run!
                </button>
              )}
            </div>

            <p className="text-center text-[11px] font-bold text-[#526d5a]">
              {isTouchMode
                ? 'Swipe or tap left/right to switch lanes · Swipe up or tap center to jump'
                : 'A/D or Arrow keys to steer · Space / W / Up Arrow to jump'}
            </p>
          </div>
        </div>
      )}

      {/* Touch-Friendly Lane & Jump Buttons while running on mobile/tablet */}
      {showTouchButtons && (
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between"
          style={{
            paddingLeft: isShortLandscape
              ? 'max(22px, calc(env(safe-area-inset-left) + 12px))'
              : 'max(18px, calc(env(safe-area-inset-left) + 12px))',
            paddingRight: isShortLandscape
              ? 'max(22px, calc(env(safe-area-inset-right) + 12px))'
              : 'max(18px, calc(env(safe-area-inset-right) + 12px))',
            paddingBottom: isShortLandscape
              ? 'max(18px, calc(env(safe-area-inset-bottom) + 12px))'
              : 'max(34px, calc(env(safe-area-inset-bottom) + 24px))',
          }}
        >
          <div className="pointer-events-auto flex items-center gap-3 touch-none">
            <button
              ref={leftBtnRef}
              type="button"
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                engineRef.current?.steer(-1);
              }}
              aria-label="Steer Left"
              className={`flex items-center justify-center rounded-full border-2 border-white/85 bg-[#fdfaf2]/82 text-[#1d3f29] shadow-lg active:scale-95 active:bg-white touch-none ${
                isShortLandscape ? 'h-14 w-14' : 'h-15 w-15'
              }`}
            >
              <ArrowLeft className="h-7 w-7 stroke-[2.6]" />
            </button>
            <button
              ref={rightBtnRef}
              type="button"
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                e.stopPropagation();
                engineRef.current?.steer(1);
              }}
              aria-label="Steer Right"
              className={`flex items-center justify-center rounded-full border-2 border-white/85 bg-[#fdfaf2]/82 text-[#1d3f29] shadow-lg active:scale-95 active:bg-white touch-none ${
                isShortLandscape ? 'h-14 w-14' : 'h-15 w-15'
              }`}
            >
              <ArrowRight className="h-7 w-7 stroke-[2.6]" />
            </button>
          </div>
          <button
            ref={jumpBtnRef}
            type="button"
            onMouseDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              engineRef.current?.requestJump();
            }}
            aria-label="Jump"
            className={`pointer-events-auto flex items-center justify-center rounded-full border-2 border-[#fff3bd] bg-[#22a659]/92 text-white shadow-xl active:scale-95 touch-none ${
              isShortLandscape ? 'h-16 w-16' : 'h-18 w-18'
            }`}
          >
            <ArrowUp className="h-8 w-8 stroke-[2.8]" />
          </button>
        </div>
      )}

      {/* Pause Overlay */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]">
          <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-[28px] border-2 border-white bg-[#fdfaf2] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold text-[#173824]">Course Paused</h2>
            <p className="text-xs font-bold text-[#4f6e59]">
              {hud.distanceM}m · {hud.score.toLocaleString()} pts
            </p>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22a055] px-4 py-3 font-display text-sm font-extrabold text-white shadow-md transition hover:bg-[#1c8a48]"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Run
            </button>
            <button
              type="button"
              onClick={() => handleStart(hud.mode)}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#dce3d4] bg-white px-4 py-2.5 text-sm font-extrabold text-[#244630] transition hover:bg-[#f2f7f3]"
            >
              <RotateCcw className="h-4 w-4" />
              Restart Heat
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#e3d7c6] bg-[#faf4e8] px-4 py-2.5 text-sm font-extrabold text-[#5c4832] transition hover:bg-[#f2e8d6]"
            >
              <LogOut className="h-4 w-4" />
              Return to Arena Stand
            </button>
          </div>
        </div>
      )}

      {/* Ceremony Phase: Keep upper/center open so the live 3D Judges' Stand & raising paddles shine! */}
      {hud.phase === 'ceremony' && (
        <div
          className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-3 pt-3 sm:px-5 sm:pt-5"
          style={{
            paddingBottom: 'max(22px, calc(env(safe-area-inset-bottom) + 14px))',
          }}
        >
          {/* Compact Top Ceremony Banner */}
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border-2 border-white/90 bg-[#fdfaf2]/92 px-4 py-1.5 shadow-xl backdrop-blur-sm">
            <Trophy className="h-4 w-4 text-[#d88f12]" />
            <span className="font-display text-sm font-extrabold text-[#173824] sm:text-base">
              {hud.stats.finishedCourse ? 'Championship Finish!' : 'Run Complete!'}
            </span>
            <span className="text-xs font-extrabold text-[#3c6349]">
              · {hud.stats.distanceM}m · {hud.score.toLocaleString()} pts
            </span>
            {hud.isNewBest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe699] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#7a4800]">
                <Sparkles className="h-3 w-3" />
                New Best!
              </span>
            )}
          </div>

          {/* Bottom Judges' Scorecards & Actions Panel */}
          <div className="pointer-events-auto flex w-full max-w-3xl flex-col gap-2.5 rounded-[26px] border-2 border-white/95 bg-[#fdfaf2]/94 p-3.5 shadow-2xl backdrop-blur-md sm:p-4">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {hud.judgeCards.map((card, idx) => {
                const isShown = idx < hud.revealedJudgeCount;
                return (
                  <div
                    key={card.judge.id}
                    className={`flex flex-col items-center rounded-2xl border-2 p-2 text-center transition-all duration-300 sm:p-3 ${
                      isShown
                        ? 'translate-y-0 scale-100 opacity-100 shadow-sm'
                        : 'translate-y-1 scale-95 opacity-55'
                    }`}
                    style={{
                      borderColor: isShown ? card.judge.accentHex : '#ded5c4',
                      backgroundColor: isShown ? card.judge.badgeBgHex : '#f5efe3',
                    }}
                  >
                    <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#495f50] sm:text-[11px]">
                      {card.judge.role}
                    </span>
                    <span className="font-display text-xs font-extrabold text-[#193824] sm:text-sm">
                      {card.judge.name}
                    </span>
                    <div
                      className="my-1 font-display text-xl font-extrabold sm:text-3xl"
                      style={{ color: isShown ? card.judge.accentHex : '#a39784' }}
                    >
                      {isShown ? card.score.toFixed(1) : '—'}
                    </div>
                    <p className="line-clamp-2 text-[10px] font-semibold leading-snug text-[#3d5243] sm:text-[11px]">
                      {isShown ? card.quip : 'Tallying card...'}
                    </p>
                  </div>
                );
              })}
            </div>

            {allJudgesRevealed && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#e3dac7] bg-white px-3.5 py-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="rounded-xl border-2 px-3 py-1 font-display text-xs font-extrabold sm:text-sm"
                    style={{
                      backgroundColor: medalMeta.bgHex,
                      color: medalMeta.textHex,
                      borderColor: medalMeta.borderHex,
                    }}
                  >
                    {medalMeta.label}
                  </span>
                  <div className="leading-tight">
                    <div className="font-display text-sm font-extrabold text-[#183824]">
                      Judge Avg: {hud.averageJudgeScore.toFixed(1)} / 10
                    </div>
                    <div className="text-[11px] font-bold text-[#52705c]">
                      Clean {hud.stats.cleanJumpCount} · Close Calls {hud.stats.closeCallCount} · Max x
                      {hud.stats.maxCombo >= 14 ? 5 : hud.stats.maxCombo >= 8 ? 3 : hud.stats.maxCombo >= 3 ? 2 : 1}
                    </div>
                  </div>
                </div>

                {hud.reward && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                    <span className="rounded-lg bg-[#e8f8ee] px-2 py-1 text-[#15693a]">
                      +{hud.reward.scoreEarned} pts
                    </span>
                    <span className="rounded-lg bg-[#e8f3ff] px-2 py-1 text-[#18528a]">
                      +{hud.reward.xpEarned} XP
                    </span>
                    <span className="rounded-lg bg-[#fff2e0] px-2 py-1 text-[#9e4f06]">
                      +{hud.reward.carrotsEarned} Carrots
                    </span>
                    {hud.reward.goldenCarrotsEarned > 0 && (
                      <span className="rounded-lg bg-[#fff7d1] px-2 py-1 text-[#8f6000]">
                        +{hud.reward.goldenCarrotsEarned} Golden
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleExit}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#d8d0c0] bg-white px-4 py-2.5 text-xs font-extrabold text-[#385240] shadow-sm transition hover:bg-[#f5f0e5] sm:text-sm"
              >
                <LogOut className="h-4 w-4" />
                Return to Arena Stand
              </button>
              <button
                type="button"
                onClick={() => handleStart(hud.mode)}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#22a055] px-5 py-2.5 font-display text-xs font-extrabold text-white shadow-md transition hover:bg-[#1b8a47] active:scale-[0.98] sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Run Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Smooth Cream Curtain Wipe Transition */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 flex transition-opacity duration-250 ${
          curtainOpen ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className={`h-full w-1/2 bg-[#fff6e3] transition-transform duration-300 ease-out ${
            curtainOpen ? '-translate-x-full' : 'translate-x-0'
          }`}
        />
        <div
          className={`h-full w-1/2 bg-[#fff6e3] transition-transform duration-300 ease-out ${
            curtainOpen ? 'translate-x-full' : 'translate-x-0'
          }`}
        />
      </div>
    </div>
  );
}
