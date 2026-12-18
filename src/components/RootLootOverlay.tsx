import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Carrot,
  Clock,
  Clover,
  Heart,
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

const INITIAL_HUD: RootLootHudSnapshot = {
  phase: 'ready',
  stageCode: 'WORLD 1-1',
  stageName: 'Clover Garden',
  room: 'surface',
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
  bestRecord: loadRootLootBest(),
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

  // Tunnel-dive iris wipe on mount
  useEffect(() => {
    const raf = requestAnimationFrame(() => setIrisOpen(true));
    return () => cancelAnimationFrame(raf);
  }, []);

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
    setExiting(true);
    setIrisOpen(false);
    window.setTimeout(() => {
      onExit();
    }, 340);
  };

  const bindTouch = (key: 'left' | 'right' | 'jump' | 'slam' | 'sprint') => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      engineRef.current?.setTouchInput({ [key]: true });
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      engineRef.current?.setTouchInput({ [key]: false });
    },
    onPointerCancel: () => engineRef.current?.setTouchInput({ [key]: false }),
    onPointerLeave: () => engineRef.current?.setTouchInput({ [key]: false }),
  });

  const cloverCount = hud.clovers.filter(Boolean).length;
  const persistentClovers = Math.min(3, hud.bestRecord.collectedCloverIds.length);

  return (
    <div className="fixed inset-0 z-50 h-screen w-screen overflow-hidden select-none touch-none bg-[#18291d]">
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

        {/* Top Minimal HUD */}
        <div className="pointer-events-none absolute top-0 left-0 right-0 flex items-start justify-between gap-2 p-3 sm:p-4">
          {/* Left: Hearts, Radish/Zoomie, Carrots, 3 Golden Clovers */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 px-3 py-1.5 shadow-md backdrop-blur-sm">
              {Array.from({ length: hud.maxHearts }).map((_, i) => (
                <Heart
                  key={i}
                  className={`h-4.5 w-4.5 transition-transform ${
                    i < hud.hearts
                      ? 'fill-[#ef4c68] text-[#b82842] scale-100'
                      : 'fill-[#d9d0be] text-[#b5aa94] scale-90'
                  }`}
                />
              ))}
              {hud.hasRadish && (
                <span className="ml-1.5 rounded-lg bg-[#e83e7c]/15 px-1.5 py-0.5 font-display text-[11px] font-bold text-[#c2235c]">
                  RADISH
                </span>
              )}
              {hud.zoomieTimeLeft > 0 && (
                <span className="ml-1.5 flex items-center gap-0.5 rounded-lg bg-[#ffd23f] px-1.5 py-0.5 font-display text-[11px] font-extrabold text-[#472d00]">
                  <Zap className="h-3 w-3" />
                  {hud.zoomieTimeLeft.toFixed(1)}s
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 px-3 py-1.5 shadow-md backdrop-blur-sm">
              <span className="flex items-center gap-1 font-display text-sm font-extrabold text-[#c95610]">
                <Carrot className="h-4 w-4 text-[#ff7a22]" />
                {hud.carrots}
              </span>
              <span className="h-4 w-px bg-[#d6ccb6]" />
              <div className="flex items-center gap-1" title="Golden Clovers">
                {hud.clovers.map((got, idx) => (
                  <Clover
                    key={idx}
                    className={`h-4 w-4 transition-transform ${
                      got
                        ? 'fill-[#ffd23f] text-[#b87908] scale-110'
                        : 'fill-[#e0d8c7] text-[#b2a896]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {hud.room === 'cellar' && (
              <div className="rounded-xl bg-[#2c1a0e]/90 px-2.5 py-1 font-display text-xs font-bold tracking-wide text-[#ffd96b] shadow-md">
                ROOT CELLAR
              </div>
            )}
          </div>

          {/* Right: Score, Combo, Timer, Audio & Pause */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 px-3 py-1.5 shadow-md backdrop-blur-sm">
              <div className="text-right leading-none">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#5b7562]">
                  {hud.stageCode}
                </div>
                <div className="font-display text-sm font-extrabold text-[#1d3526]">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              {hud.comboChain >= 2 && (
                <span className="rounded-lg bg-[#22a055] px-1.5 py-0.5 font-display text-xs font-extrabold text-white">
                  x{hud.comboChain}
                </span>
              )}
              <span className="h-5 w-px bg-[#d6ccb6]" />
              <span className="flex items-center gap-1 font-display text-sm font-bold text-[#3f5946]">
                <Clock className="h-3.5 w-3.5" />
                {formatTime(hud.elapsedSec)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (onToggleMute) onToggleMute();
                else engineRef.current?.setMuted(!hud.muted);
              }}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 text-[#1d3526] shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95"
              aria-label="Toggle sound"
            >
              {hud.muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
            </button>

            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-2xl border-2 border-[#1f3b28]/20 bg-[#fdfaf2]/92 text-[#1d3526] shadow-md backdrop-blur-sm transition hover:bg-white active:scale-95"
              aria-label="Pause"
            >
              <Pause className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Ready Start Banner (compact, lets world parallax shine!) */}
        {hud.phase === 'ready' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-8 flex flex-col items-center px-4 sm:bottom-12">
            <div className="pointer-events-auto w-full max-w-md rounded-3xl border-2 border-[#2a5c38]/30 bg-[#fdfaf2]/95 p-5 text-center shadow-2xl backdrop-blur-md">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#22a055]">
                {hud.stageCode}
              </div>
              <h1 className="font-display text-3xl font-black tracking-tight text-[#1d3526]">
                Root &amp; Loot
              </h1>
              <p className="mt-0.5 text-sm font-semibold text-[#546e5a]">
                {hud.stageName} &bull; Grab clovers, stomp bugs &amp; reach the Sunflower!
              </p>

              <div className="mt-3 flex items-center justify-center gap-3 text-xs font-bold text-[#4a6350]">
                <span className="flex items-center gap-1 rounded-xl bg-[#eef4e8] px-2.5 py-1">
                  <Trophy className="h-3.5 w-3.5 text-[#d88f12]" />
                  Best {hud.bestRecord.bestScore.toLocaleString()}
                </span>
                <span className="flex items-center gap-1 rounded-xl bg-[#eef4e8] px-2.5 py-1">
                  <Clover className="h-3.5 w-3.5 fill-[#ffd23f] text-[#b87908]" />
                  {persistentClovers}/3 Found
                </span>
              </div>

              <div className="mt-3 hidden flex-wrap items-center justify-center gap-1.5 text-[11px] font-semibold text-[#5f7865] sm:flex">
                <span className="rounded-lg bg-[#e7e2d3] px-2 py-0.5">A/D Move</span>
                <span className="rounded-lg bg-[#e7e2d3] px-2 py-0.5">Space Jump</span>
                <span className="rounded-lg bg-[#e7e2d3] px-2 py-0.5">Shift Run</span>
                <span className="rounded-lg bg-[#e7e2d3] px-2 py-0.5">S/↓ Slam &amp; Burrow</span>
              </div>

              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.startRun()}
                  className="flex items-center gap-2 rounded-2xl bg-[#22a055] px-7 py-3 font-display text-base font-extrabold text-white shadow-lg shadow-[#22a055]/30 transition hover:bg-[#1b8a47] active:scale-95"
                >
                  <Play className="h-4.5 w-4.5 fill-current" />
                  Play!
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  className="flex items-center gap-1.5 rounded-2xl border-2 border-[#c8bfaa] bg-white px-4 py-3 font-display text-sm font-bold text-[#3f5946] transition hover:bg-[#f4f0e4] active:scale-95"
                >
                  <LogOut className="h-4 w-4" />
                  Return
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {hud.phase === 'paused' && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#122015]/55 p-4 backdrop-blur-sm">
            <div className="w-full max-w-xs rounded-3xl border-2 border-[#2a5c38]/25 bg-[#fdfaf2] p-6 text-center shadow-2xl">
              <h2 className="font-display text-2xl font-black text-[#1d3526]">Paused</h2>
              <p className="mt-1 text-xs font-semibold text-[#5b7562]">
                {hud.stageCode} &bull; {hud.stageName}
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22a055] px-4 py-3 font-display text-sm font-extrabold text-white shadow-md transition hover:bg-[#1b8a47] active:scale-95"
                >
                  <Play className="h-4 w-4 fill-current" />
                  Resume
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.restart()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#d4cbb8] bg-white px-4 py-2.5 font-display text-sm font-bold text-[#1d3526] transition hover:bg-[#f5f0e3] active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  Restart Stage
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#d4cbb8] bg-[#f4efe2] px-4 py-2.5 font-display text-sm font-bold text-[#524334] transition hover:bg-[#ebe4d2] active:scale-95"
                >
                  <LogOut className="h-4 w-4" />
                  Return to Burrow Arch
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Stage Clear Summary Card */}
        {hud.phase === 'cleared' && hud.summary && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#122015]/45 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-md rounded-3xl border-2 border-[#d89c22]/50 bg-[#fdfaf2]/97 p-5 text-center shadow-2xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#ffd23f]/30 px-3 py-1 font-display text-xs font-extrabold uppercase tracking-wider text-[#996005]">
                <Sparkles className="h-3.5 w-3.5" />
                Stage Clear!
              </div>
              <h2 className="mt-1 font-display text-3xl font-black text-[#1d3526]">
                {hud.summary.heightLabel}
              </h2>
              {hud.summary.isNewBestScore && (
                <div className="mt-1 text-xs font-extrabold text-[#22a055]">
                  NEW PERSONAL BEST!
                </div>
              )}

              {/* Golden Clovers trio */}
              <div className="mt-3 flex items-center justify-center gap-3">
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border-2 ${
                      hud.clovers[i]
                        ? 'border-[#d89c22] bg-[#fff3bd]'
                        : 'border-[#d8d0bd] bg-[#f1ecde]'
                    }`}
                  >
                    <Clover
                      className={`h-6 w-6 ${
                        hud.clovers[i]
                          ? 'fill-[#ffd23f] text-[#b37406]'
                          : 'fill-[#d9d1c0] text-[#ada38e]'
                      }`}
                    />
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 text-left text-xs">
                <div className="rounded-xl bg-[#f1ece0] px-3 py-2">
                  <div className="font-bold text-[#617565]">Course Score</div>
                  <div className="font-display text-base font-extrabold text-[#1d3526]">
                    {hud.summary.courseScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f1ece0] px-3 py-2">
                  <div className="font-bold text-[#617565]">Total Score</div>
                  <div className="font-display text-base font-extrabold text-[#d88f12]">
                    {hud.summary.totalScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f1ece0] px-3 py-2">
                  <div className="font-bold text-[#617565]">Time Bonus</div>
                  <div className="font-display text-sm font-extrabold text-[#1d3526]">
                    +{hud.summary.timeBonus} ({formatTime(hud.summary.elapsedSec)})
                  </div>
                </div>
                <div className="rounded-xl bg-[#f1ece0] px-3 py-2">
                  <div className="font-bold text-[#617565]">Sunflower Bonus</div>
                  <div className="font-display text-sm font-extrabold text-[#1d3526]">
                    +{hud.summary.heightBonus}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f1ece0] px-3 py-2">
                  <div className="font-bold text-[#617565]">Best Stomp Chain</div>
                  <div className="font-display text-sm font-extrabold text-[#1d3526]">
                    x{hud.summary.bestStompChain}
                  </div>
                </div>
                <div className="rounded-xl bg-[#f1ece0] px-3 py-2">
                  <div className="font-bold text-[#617565]">Secret Vault</div>
                  <div className="font-display text-sm font-extrabold text-[#1d3526]">
                    {hud.summary.secretVaultFound ? 'Found!' : 'Not yet'}
                  </div>
                </div>
              </div>

              {hud.reward && (
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs font-extrabold">
                  <span className="rounded-xl bg-[#e7f7ed] px-2.5 py-1 text-[#1c7d43]">
                    +{hud.reward.scoreEarned} Score
                  </span>
                  <span className="rounded-xl bg-[#fff3cf] px-2.5 py-1 text-[#a86a07]">
                    +{hud.reward.xpEarned} XP
                  </span>
                  <span className="rounded-xl bg-[#ffefe0] px-2.5 py-1 text-[#bf5613]">
                    +{hud.reward.carrotsEarned} Carrots
                  </span>
                  {hud.reward.goldenCarrotsEarned > 0 && (
                    <span className="rounded-xl bg-[#ffe79c] px-2.5 py-1 text-[#8f5b00]">
                      +{hud.reward.goldenCarrotsEarned} Golden
                    </span>
                  )}
                </div>
              )}

              <div className="mt-4 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.restart()}
                  className="flex items-center gap-2 rounded-2xl bg-[#22a055] px-5 py-2.5 font-display text-sm font-extrabold text-white shadow-md transition hover:bg-[#1b8a47] active:scale-95"
                >
                  <RotateCcw className="h-4 w-4" />
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  className="flex items-center gap-1.5 rounded-2xl border-2 border-[#cfc6b0] bg-white px-4 py-2.5 font-display text-sm font-bold text-[#3f5946] transition hover:bg-[#f4f0e4] active:scale-95"
                >
                  <LogOut className="h-4 w-4" />
                  Return to Burrow
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Responsive Touch Controls */}
        {(isTouchMode || typeof window !== 'undefined' && window.innerWidth <= 900) &&
          hud.phase === 'running' && (
            <div className="pointer-events-none absolute inset-x-0 bottom-4 flex items-end justify-between px-4">
              {/* Left / Right D-pad */}
              <div className="pointer-events-auto flex items-center gap-2.5">
                <button
                  type="button"
                  {...bindTouch('left')}
                  aria-label="Move left"
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white/60 bg-[#1d3526]/65 text-white shadow-lg backdrop-blur-sm active:scale-90 active:bg-[#22a055]/85"
                >
                  <ArrowLeft className="h-7 w-7" />
                </button>
                <button
                  type="button"
                  {...bindTouch('right')}
                  aria-label="Move right"
                  className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-white/60 bg-[#1d3526]/65 text-white shadow-lg backdrop-blur-sm active:scale-90 active:bg-[#22a055]/85"
                >
                  <ArrowRight className="h-7 w-7" />
                </button>
              </div>

              {/* Action buttons: Slam/Burrow, Sprint, Jump */}
              <div className="pointer-events-auto flex items-center gap-2.5">
                <button
                  type="button"
                  {...bindTouch('slam')}
                  aria-label="Slam or Enter Burrow"
                  className="flex h-13 w-13 items-center justify-center rounded-2xl border-2 border-white/60 bg-[#6e4626]/75 text-white shadow-lg backdrop-blur-sm active:scale-90"
                >
                  <ArrowDown className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  {...bindTouch('sprint')}
                  aria-label="Sprint"
                  className="flex h-13 w-13 items-center justify-center rounded-2xl border-2 border-white/60 bg-[#d88f12]/80 text-white shadow-lg backdrop-blur-sm active:scale-90"
                >
                  <Zap className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  {...bindTouch('jump')}
                  aria-label="Jump"
                  className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/80 bg-[#22a055]/90 text-white shadow-xl backdrop-blur-sm active:scale-90"
                >
                  <ArrowUp className="h-8 w-8" />
                </button>
              </div>
            </div>
          )}

        {/* Quiet control hint for desktop during play */}
        {!isTouchMode && hud.phase === 'running' && cloverCount < 3 && (
          <div className="pointer-events-none absolute bottom-2.5 left-1/2 hidden -translate-x-1/2 rounded-full bg-[#1a2e20]/50 px-3.5 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-sm sm:block">
            A/D Move &bull; Space Jump &bull; Shift Sprint &bull; S/↓ Thumper Slam &amp; Burrow
          </div>
        )}
      </div>
    </div>
  );
}
