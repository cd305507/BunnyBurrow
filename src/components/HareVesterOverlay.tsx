import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Clock,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Tractor,
  Trophy,
  Volume2,
  VolumeX,
  Wheat,
  Zap,
} from 'lucide-react';
import { HareVesterEngine } from '../game/hareVester/engine';
import { loadHareVesterBest } from '../game/hareVester/persistence';
import {
  DEFAULT_HARE_VESTER_CONFIG,
  FIELD_PATTERN_LABELS,
  FIELD_PATTERN_ORDER,
  FieldPatternId,
  HareVesterHudSnapshot,
  HareVesterRewardPayload,
} from '../game/hareVester/types';
import { BunnyAppearance, GameSettings } from '../game/types';

interface HareVesterOverlayProps {
  appearance: BunnyAppearance;
  settings: GameSettings;
  isTouchMode: boolean;
  onRewardEarned: (reward: HareVesterRewardPayload) => void;
  onExit: () => void;
  onToggleMute?: () => void;
}

const INITIAL_HUD: HareVesterHudSnapshot = {
  phase: 'ready',
  pattern: 'crop_circles',
  countdownNum: 3,
  timeLeftSec: DEFAULT_HARE_VESTER_CONFIG.heatDurationSec,
  heatDurationSec: DEFAULT_HARE_VESTER_CONFIG.heatDurationSec,
  bankedWeightLb: 0,
  trailerFill: 0,
  trailerPct: 0,
  trailerCapacity: DEFAULT_HARE_VESTER_CONFIG.trailerCapacity,
  loadMultiplier: 1,
  cleanlinessPct: 0,
  turboPct: 0,
  turboActive: false,
  turboTimeLeft: 0,
  hornReadyPct: 1,
  dewBuffTimer: 0,
  isDumping: false,
  inMud: false,
  crowsActive: 0,
  activeGoldenTimer: 0,
  stats: {
    pattern: 'crop_circles',
    bankedWeightLb: 0,
    unbankedRawLb: 0,
    unbankedHalfCreditLb: 0,
    ribbonBonusLb: 0,
    finalWeightLb: 0,
    stalksCut: 0,
    totalInitialStalks: 0,
    cleanlinessPct: 0,
    biggestSingleBankLb: 0,
    siloDeposits: 0,
    goldenCobsCollected: 0,
    crowsScattered: 0,
    rockHits: 0,
    turboActivations: 0,
    beatRival: false,
  },
  ribbons: [],
  bestRecord: loadHareVesterBest(),
  isNewBest: false,
  reward: null,
  muted: false,
};

export function HareVesterOverlay({
  appearance,
  settings,
  isTouchMode,
  onRewardEarned,
  onExit,
  onToggleMute,
}: HareVesterOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HareVesterEngine | null>(null);
  const rewardCallbackRef = useRef(onRewardEarned);
  rewardCallbackRef.current = onRewardEarned;

  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [stickThumb, setStickThumb] = useState({ x: 0, y: 0 });
  const [hud, setHud] = useState<HareVesterHudSnapshot>(() => ({
    ...INITIAL_HUD,
    bestRecord: loadHareVesterBest(),
    muted: !settings.soundEnabled,
  }));
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setDoorsOpen(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new HareVesterEngine(canvas, appearance, settings, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onRewardEarned: (reward) => rewardCallbackRef.current(reward),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount once per entry so loops stay stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setMuted(!settings.soundEnabled, settings.volume);
  }, [settings.soundEnabled, settings.volume]);

  const handleExit = () => {
    if (exiting) return;
    setExiting(true);
    setDoorsOpen(false);
    window.setTimeout(() => {
      onExit();
    }, 280);
  };

  const handleToggleMute = () => {
    if (onToggleMute) {
      onToggleMute();
    } else {
      engineRef.current?.setMuted(!hud.muted);
    }
  };

  const handleSelectPattern = (pattern: FieldPatternId) => {
    engineRef.current?.setPattern(pattern);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    stickOriginRef.current = { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.5 };
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!stickOriginRef.current) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = () => {
    stickOriginRef.current = null;
    setStickThumb({ x: 0, y: 0 });
    engineRef.current?.setVirtualStick(0, 0);
  };

  const updateStick = (cx: number, cy: number) => {
    const o = stickOriginRef.current;
    if (!o) return;
    const maxR = 40;
    const dx = cx - o.x;
    const dy = cy - o.y;
    const d = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, d);
    const ang = Math.atan2(dy, dx);
    const tx = d > 1 ? Math.cos(ang) * clamped : 0;
    const ty = d > 1 ? Math.sin(ang) * clamped : 0;
    setStickThumb({ x: tx, y: ty });
    engineRef.current?.setVirtualStick(tx / maxR, ty / maxR);
  };

  const isFinalTen = hud.phase === 'running' && hud.timeLeftSec <= 10;
  const trailerIsFull = hud.trailerPct >= 0.995;
  const trailerIsHigh = hud.trailerPct >= 0.7;

  return (
    <div
      className="fixed inset-0 z-50 h-screen w-screen overflow-hidden bg-[#58a84f] select-none touch-none"
      role="application"
      aria-label="Hare-vester Corn Harvest"
    >
      {/* Full-Viewport 60 FPS Open-Field Canvas */}
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Minimal Top HUD (countdown, running, paused) */}
      {(hud.phase === 'countdown' || hud.phase === 'running' || hud.phase === 'paused') && (
        <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-3.5">
          {/* Left: Banked Weight & Field % */}
          <div className="flex items-center gap-2 rounded-2xl border-2 border-white/85 bg-[#fdfaf2]/92 px-3 py-1.5 shadow-lg backdrop-blur-sm">
            <Wheat className="h-4 w-4 text-[#d88f12] sm:h-5 sm:w-5" />
            <div className="leading-tight">
              <div className="font-display text-sm font-extrabold text-[#193b25] sm:text-lg">
                {hud.bankedWeightLb.toLocaleString()} lb
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#4f725b]">
                {Math.round(hud.cleanlinessPct)}% cleared
              </div>
            </div>
          </div>

          {/* Center: Heat Timer */}
          <div
            className={`flex items-center gap-1.5 rounded-2xl border-2 px-4 py-1.5 font-display text-lg font-extrabold shadow-lg backdrop-blur-sm transition-transform sm:text-2xl ${
              isFinalTen
                ? 'scale-105 border-[#ffcf38] bg-[#c9382e]/95 text-[#fff6cf]'
                : 'border-white/85 bg-[#fdfaf2]/92 text-[#193b25]'
            }`}
          >
            <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
            <span>{Math.ceil(hud.timeLeftSec)}s</span>
          </div>

          {/* Right: Mute & Pause */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-white/85 bg-[#fdfaf2]/92 text-[#1d3e29] shadow-md transition hover:bg-white sm:h-10 sm:w-10"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              aria-label={hud.phase === 'paused' ? 'Resume' : 'Pause'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-white/85 bg-[#fdfaf2]/92 text-[#1d3e29] shadow-md transition hover:bg-white sm:h-10 sm:w-10"
            >
              {hud.phase === 'paused' ? (
                <Play className="h-4 w-4 fill-current" />
              ) : (
                <Pause className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      )}

      {/* Active Event Badges (top-center subtle indicator when Golden Corn or Crows active) */}
      {hud.phase === 'running' && (hud.activeGoldenTimer > 0 || hud.crowsActive > 0) && (
        <div className="pointer-events-none fixed inset-x-0 top-14 z-20 flex justify-center gap-2 px-3 sm:top-16">
          {hud.activeGoldenTimer > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#f2b705] bg-[#fff8d6]/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#7d4e00] shadow-md">
              <Sparkles className="h-3 w-3" />
              Golden Corn {Math.ceil(hud.activeGoldenTimer)}s
            </span>
          )}
          {hud.crowsActive > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#475569] bg-[#eef2f7]/95 px-2.5 py-0.5 text-[11px] font-extrabold text-[#1e293b] shadow-md">
              Honk to scare {hud.crowsActive} crows!
            </span>
          )}
        </div>
      )}

      {/* Compact Bottom Corner Tractor Gauges (running) */}
      {hud.phase === 'running' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 p-2.5 sm:p-4">
          {/* Bottom-Left: Touch Joystick OR Compact Trailer + Turbo Gauges */}
          <div className="flex items-end gap-2.5">
            {isTouchMode && (
              <div
                onPointerDown={handleStickDown}
                onPointerMove={handleStickMove}
                onPointerUp={handleStickUp}
                onPointerCancel={handleStickUp}
                className="pointer-events-auto relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/85 bg-[#fff8e6]/45 shadow-lg"
                style={{ touchAction: 'none' }}
                aria-label="Steer tractor joystick"
              >
                <div
                  className="pointer-events-none h-11 w-11 rounded-full border-2 border-[#1d6b38] bg-[#2a964f] shadow-md"
                  style={{ transform: `translate(${stickThumb.x}px, ${stickThumb.y}px)` }}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5 rounded-2xl border-2 border-white/85 bg-[#fdfaf2]/92 px-3 py-2 shadow-lg backdrop-blur-sm">
              {/* Trailer Fill Gauge + Multiplier */}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#5a3b1c]">
                  Trailer
                </span>
                <div className="h-3 w-24 overflow-hidden rounded-full bg-[#e6dfd0] sm:w-32">
                  <div
                    className={`h-full rounded-full transition-[width] duration-100 ${
                      trailerIsFull
                        ? 'bg-gradient-to-r from-[#ff7a29] to-[#ef4444]'
                        : trailerIsHigh
                          ? 'bg-gradient-to-r from-[#f5c024] to-[#f97316]'
                          : 'bg-gradient-to-r from-[#45b864] to-[#f5c024]'
                    }`}
                    style={{ width: `${Math.round(hud.trailerPct * 100)}%` }}
                  />
                </div>
                <span
                  className={`rounded-lg px-1.5 py-0.5 font-display text-[11px] font-extrabold ${
                    hud.loadMultiplier >= 2
                      ? 'bg-[#fee2e2] text-[#991b1b]'
                      : hud.loadMultiplier >= 1.5
                        ? 'bg-[#ffedd5] text-[#9a3412]'
                        : 'bg-[#fef3c7] text-[#92400e]'
                  }`}
                >
                  x{hud.loadMultiplier}
                </span>
              </div>

              {/* Turbo Overdrive Meter */}
              <div className="flex items-center gap-2">
                <Zap
                  className={`h-3.5 w-3.5 ${
                    hud.turboActive ? 'fill-[#eab308] text-[#b45309]' : 'text-[#8c7b62]'
                  }`}
                />
                <div className="h-2.5 w-24 overflow-hidden rounded-full bg-[#e6dfd0] sm:w-32">
                  <div
                    className={`h-full rounded-full transition-[width] duration-100 ${
                      hud.turboActive
                        ? 'bg-gradient-to-r from-[#ffe047] to-[#f97316]'
                        : 'bg-gradient-to-r from-[#38bdf8] to-[#facc15]'
                    }`}
                    style={{ width: `${Math.round(Math.min(1, hud.turboPct) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-extrabold text-[#5a3b1c]">
                  {hud.turboActive ? `${hud.turboTimeLeft.toFixed(1)}s` : hud.turboPct >= 1 ? 'READY' : 'TURBO'}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom-Right: Horn Button (and Turbo tap trigger when ready) */}
          <div className="pointer-events-auto flex items-end gap-2">
            {hud.turboPct >= 1 && !hud.turboActive && (
              <button
                type="button"
                onPointerDown={() => engineRef.current?.triggerTurbo()}
                className="flex h-12 items-center gap-1 rounded-2xl border-2 border-[#fff2a8] bg-gradient-to-b from-[#ffcf38] to-[#e58e09] px-3.5 font-display text-xs font-extrabold text-[#4f2800] shadow-lg active:scale-95"
              >
                <Zap className="h-4 w-4 fill-current" />
                Turbo!
              </button>
            )}
            <button
              type="button"
              onPointerDown={() => engineRef.current?.triggerHorn()}
              disabled={hud.hornReadyPct < 0.99}
              aria-label="Honk tractor horn"
              className={`flex h-14 flex-col items-center justify-center rounded-2xl border-2 px-4 font-display text-xs font-extrabold shadow-xl transition active:scale-95 sm:h-12 sm:flex-row sm:gap-1.5 ${
                hud.hornReadyPct >= 0.99
                  ? 'border-[#fff2b8] bg-[#e64a3b] text-white hover:bg-[#cf3c2e]'
                  : 'border-[#d6cfc0] bg-[#ebe4d7]/90 text-[#8a7e6c]'
              }`}
            >
              <Tractor className="h-4 w-4" />
              <span>{hud.hornReadyPct >= 0.99 ? 'HONK! (Space)' : '...'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Countdown Badge */}
      {hud.phase === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-[#fff9e6]/95 font-display text-6xl font-extrabold text-[#218043] shadow-2xl sm:h-36 sm:w-36 sm:text-7xl">
            {hud.countdownNum > 0 ? hud.countdownNum : 'GO!'}
          </div>
        </div>
      )}

      {/* Ready Phase: Clean Title + Field Layout Selector over live swaying cornfield */}
      {hud.phase === 'ready' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between p-4 sm:p-6">
          <div className="mt-1 flex flex-col items-center text-center sm:mt-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f5d277] bg-[#fff8e0]/95 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8c4f00] shadow-md">
              <Tractor className="h-3.5 w-3.5" />
              John Hare Tractor Derby
            </div>
            <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_0_rgba(24,58,28,0.75)] sm:text-5xl">
              Hare-vester
            </h1>
            <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/80 bg-[#1a472a]/75 px-3.5 py-1 text-xs font-bold text-[#fef5d6] backdrop-blur-sm">
              <span>Beat {DEFAULT_HARE_VESTER_CONFIG.rivalName}&apos;s {DEFAULT_HARE_VESTER_CONFIG.rivalBenchmarkLb.toLocaleString()} lb haul!</span>
              {hud.bestRecord.bestWeightLb > 0 && (
                <span className="inline-flex items-center gap-1 text-[#ffd55a]">
                  <Award className="h-3.5 w-3.5" />
                  Best {hud.bestRecord.bestWeightLb.toLocaleString()} lb
                </span>
              )}
            </div>
          </div>

          <div className="pointer-events-auto mb-1 flex w-full max-w-lg flex-col items-center gap-3 rounded-[28px] border-2 border-white/90 bg-[#fdfaf2]/94 p-4 shadow-2xl backdrop-blur-md">
            <div className="grid w-full grid-cols-2 gap-1.5 sm:grid-cols-4">
              {FIELD_PATTERN_ORDER.map((pat) => (
                <button
                  key={pat}
                  type="button"
                  onClick={() => handleSelectPattern(pat)}
                  className={`rounded-xl border-2 px-2 py-1.5 text-[11px] font-extrabold leading-tight transition ${
                    hud.pattern === pat
                      ? 'border-[#22964c] bg-[#e6faed] text-[#14522b] shadow-sm'
                      : 'border-[#e0d8c7] bg-white text-[#54695a] hover:bg-[#faf5e9]'
                  }`}
                >
                  {FIELD_PATTERN_LABELS[pat]}
                </button>
              ))}
            </div>

            <div className="flex w-full items-center gap-2">
              <button
                type="button"
                onClick={handleExit}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#d9d2c2] bg-white px-4 py-3 text-xs font-extrabold text-[#3c5644] shadow-sm transition hover:bg-[#f5f0e5] sm:text-sm"
              >
                <LogOut className="h-4 w-4" />
                Return
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.startRun(hud.pattern)}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#2bbd68] to-[#1d914e] px-5 py-3 font-display text-base font-extrabold text-white shadow-lg transition hover:brightness-105 active:scale-[0.98]"
              >
                <Play className="h-5 w-5 fill-current" />
                Start 75s Harvest!
              </button>
            </div>

            <p className="text-center text-[11px] font-bold text-[#526d5a]">
              {isTouchMode
                ? 'Drag joystick to steer · Bank at the Barn Silo for up to 2x! · Tap Honk to scare crows'
                : 'WASD / Arrows to drive · Space / E to honk at crows · Shift for Golden Overdrive'}
            </p>
          </div>
        </div>
      )}

      {/* Pause Card */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-[28px] border-2 border-white bg-[#fdfaf2] p-6 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold text-[#173824]">Harvest Paused</h2>
            <p className="text-xs font-bold text-[#4f6e59]">
              {hud.bankedWeightLb.toLocaleString()} lb banked · {Math.ceil(hud.timeLeftSec)}s left
            </p>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#22a055] px-4 py-3 font-display text-sm font-extrabold text-white shadow-md transition hover:bg-[#1c8a48]"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Harvest
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.restartWithFreshPattern()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#dce3d4] bg-white px-4 py-2.5 text-sm font-extrabold text-[#244630] transition hover:bg-[#f2f7f3]"
            >
              <RotateCcw className="h-4 w-4" />
              Restart Fresh Field
            </button>
            <button
              type="button"
              onClick={handleExit}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#e3d7c6] bg-[#faf4e8] px-4 py-2.5 text-sm font-extrabold text-[#5c4832] transition hover:bg-[#f2e8d6]"
            >
              <LogOut className="h-4 w-4" />
              Return to Burrow
            </button>
          </div>
        </div>
      )}

      {/* Weigh-In Ceremony Action Bar (keeps on-canvas Harvest Scale & Ribbons completely open!) */}
      {hud.phase === 'weigh_in' && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center p-3 sm:p-5">
          <div className="pointer-events-auto flex w-full max-w-2xl flex-col gap-2.5 rounded-[26px] border-2 border-[#f2c866] bg-[#fdfaf2]/95 p-3.5 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:p-4">
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <Trophy className="h-4 w-4 text-[#d88f12]" />
                <span className="font-display text-base font-extrabold text-[#193824]">
                  {hud.stats.beatRival
                    ? `Beat ${DEFAULT_HARE_VESTER_CONFIG.rivalName}!`
                    : `Final Haul: ${hud.stats.finalWeightLb.toLocaleString()} lb`}
                </span>
                {hud.isNewBest && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#ffe699] px-2 py-0.5 text-[10px] font-extrabold uppercase text-[#7a4800]">
                    <Sparkles className="h-3 w-3" />
                    New Personal Best!
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[#496352]">
                <span>Banked {hud.stats.bankedWeightLb} lb</span>
                {hud.stats.unbankedHalfCreditLb > 0 && (
                  <span>· Trailer ½ credit +{hud.stats.unbankedHalfCreditLb} lb</span>
                )}
                <span>· Ribbons +{hud.stats.ribbonBonusLb} lb</span>
              </div>
              {hud.reward && (
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-extrabold">
                  <span className="rounded-lg bg-[#e8f8ee] px-2 py-0.5 text-[#15693a]">
                    +{hud.reward.scoreEarned} pts
                  </span>
                  <span className="rounded-lg bg-[#e8f3ff] px-2 py-0.5 text-[#18528a]">
                    +{hud.reward.xpEarned} XP
                  </span>
                  <span className="rounded-lg bg-[#fff2e0] px-2 py-0.5 text-[#9e4f06]">
                    +{hud.reward.carrotsEarned} Carrots
                  </span>
                  {hud.reward.goldenCarrotsEarned > 0 && (
                    <span className="rounded-lg bg-[#fff7d1] px-2 py-0.5 text-[#8f6000]">
                      +{hud.reward.goldenCarrotsEarned} Golden
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleExit}
                className="flex items-center justify-center gap-1.5 rounded-2xl border-2 border-[#d8d0c0] bg-white px-4 py-2.5 text-xs font-extrabold text-[#385240] shadow-sm transition hover:bg-[#f5f0e5] sm:text-sm"
              >
                <LogOut className="h-4 w-4" />
                Return to Stand
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartWithFreshPattern()}
                className="flex items-center justify-center gap-1.5 rounded-2xl bg-[#22a055] px-5 py-2.5 font-display text-xs font-extrabold text-white shadow-md transition hover:bg-[#1b8a47] active:scale-[0.98] sm:text-sm"
              >
                <RotateCcw className="h-4 w-4" />
                Harvest Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Barn-Door Wipe Transition */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-40 flex transition-opacity duration-300 ${
          doorsOpen ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div
          className={`relative h-full w-1/2 border-r-4 border-[#571915] bg-[#b8372e] transition-transform duration-300 ease-out ${
            doorsOpen ? '-translate-x-full' : 'translate-x-0'
          }`}
        >
          <div className="absolute inset-6 rounded-md border-4 border-[#fff6e0]/90" />
        </div>
        <div
          className={`relative h-full w-1/2 border-l-4 border-[#571915] bg-[#b8372e] transition-transform duration-300 ease-out ${
            doorsOpen ? 'translate-x-full' : 'translate-x-0'
          }`}
        >
          <div className="absolute inset-6 rounded-md border-4 border-[#fff6e0]/90" />
        </div>
      </div>
    </div>
  );
}
