import { useEffect, useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronRight,
  Clock,
  LogOut,
  Megaphone,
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
import { useDeviceInfo } from '../game/device';
import { HareVesterEngine } from '../game/hareVester/engine';
import { getNextPattern } from '../game/hareVester/fieldGenerator';
import { getRibbonPalette, loadHareVesterBest } from '../game/hareVester/persistence';
import {
  DEFAULT_HARE_VESTER_CONFIG,
  FIELD_PATTERN_ORDER,
  FieldPatternId,
  HARE_VESTER_COURSES,
  HareVesterHudSnapshot,
  HareVesterRewardPayload,
  RibbonTier,
} from '../game/hareVester/types';
import { BunnyAppearance, GameSettings } from '../game/types';

const RIBBON_CARD_CLASSES: Record<
  RibbonTier,
  { card: string; badge: string; text: string }
> = {
  blue: {
    card: 'bg-[#e3f1ff] border-[#1e6fd9]',
    badge: 'bg-[#1e6fd9]',
    text: 'text-[#0f3d7a]',
  },
  gold: {
    card: 'bg-[#fff4cf] border-[#e09a0b]',
    badge: 'bg-[#e09a0b]',
    text: 'text-[#754c00]',
  },
  silver: {
    card: 'bg-[#f1f5f9] border-[#7c8b9e]',
    badge: 'bg-[#7c8b9e]',
    text: 'text-[#334155]',
  },
  bronze: {
    card: 'bg-[#fbeee4] border-[#c9743a]',
    badge: 'bg-[#c9743a]',
    text: 'text-[#6e3712]',
  },
  none: {
    card: 'bg-[#f2ece1] border-[#afa392]',
    badge: 'bg-[#afa392]',
    text: 'text-[#6c6255]',
  },
};

interface HareVesterOverlayProps {
  appearance: BunnyAppearance;
  settings: GameSettings;
  isTouchMode: boolean;
  onRewardEarned: (reward: HareVesterRewardPayload) => void;
  onExit: () => void;
  onToggleMute?: () => void;
}

interface FloatingStickState {
  originX: number;
  originY: number;
  thumbX: number;
  thumbY: number;
}

const INITIAL_COURSE = HARE_VESTER_COURSES.meadow_oval;

const INITIAL_HUD: HareVesterHudSnapshot = {
  phase: 'ready',
  pattern: 'meadow_oval',
  courseLevel: INITIAL_COURSE.level,
  rivalBenchmarkLb: INITIAL_COURSE.rivalBenchmarkLb,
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
    pattern: 'meadow_oval',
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
  revealedRibbons: 0,
  bestRecord: loadHareVesterBest(),
  isNewBest: false,
  reward: null,
  muted: false,
};

function useViewportMetrics() {
  const read = () => {
    if (typeof window === 'undefined') {
      return { vw: 1024, vh: 768 };
    }
    const vv = window.visualViewport;
    return {
      vw: Math.round(vv?.width ?? window.innerWidth),
      vh: Math.round(vv?.height ?? window.innerHeight),
    };
  };
  const [size, setSize] = useState(read);

  useEffect(() => {
    const update = () => setSize(read());
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    window.visualViewport?.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
      window.visualViewport?.removeEventListener('resize', update);
    };
  }, []);

  return {
    ...size,
    isCompactLandscape: size.vw > size.vh && size.vh < 520,
    isMobileWidth: size.vw < 640,
  };
}

export function HareVesterOverlay({
  appearance,
  settings,
  isTouchMode,
  onRewardEarned,
  onExit,
  onToggleMute,
}: HareVesterOverlayProps) {
  const device = useDeviceInfo();
  const viewport = useViewportMetrics();
  const [seenTouchPointer, setSeenTouchPointer] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<HareVesterEngine | null>(null);
  const rewardCallbackRef = useRef(onRewardEarned);
  rewardCallbackRef.current = onRewardEarned;

  const steeringPointerIdRef = useRef<number | null>(null);
  const stickOriginRef = useRef<{ x: number; y: number } | null>(null);
  const [floatingStick, setFloatingStick] = useState<FloatingStickState | null>(null);
  const [hasSteeredThisRun, setHasSteeredThisRun] = useState(false);

  const [hud, setHud] = useState<HareVesterHudSnapshot>(() => ({
    ...INITIAL_HUD,
    bestRecord: loadHareVesterBest(),
    muted: !settings.soundEnabled,
  }));

  const showTouchLayout =
    isTouchMode ||
    seenTouchPointer ||
    device.isTouchDevice ||
    viewport.isMobileWidth ||
    viewport.isCompactLandscape;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new HareVesterEngine(canvas, appearance, settings, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onRewardEarned: (reward) => rewardCallbackRef.current(reward),
    });
    engine.setShowMiniMap(!showTouchLayout);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount once per entry so loops stay stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setShowMiniMap(!showTouchLayout);
  }, [showTouchLayout]);

  useEffect(() => {
    engineRef.current?.setMuted(!settings.soundEnabled, settings.volume);
  }, [settings.soundEnabled, settings.volume]);

  useEffect(() => {
    if (hud.phase === 'countdown') {
      setHasSteeredThisRun(false);
    }
    if (hud.phase !== 'running' && hud.phase !== 'countdown') {
      steeringPointerIdRef.current = null;
      stickOriginRef.current = null;
      setFloatingStick(null);
      engineRef.current?.setVirtualStick(0, 0);
    }
  }, [hud.phase]);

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

  // Edge-safe clamping + dynamic tethered follow so starting near ANY screen bezel NEVER traps steering!
  const clampOriginToSafeArea = (x: number, y: number) => {
    const marginX = viewport.isCompactLandscape ? 84 : 74;
    const marginTop = viewport.isCompactLandscape ? 64 : 78;
    const marginBottom = viewport.isCompactLandscape ? 68 : 96;
    return {
      x: Math.max(marginX, Math.min(viewport.vw - marginX, x)),
      y: Math.max(marginTop, Math.min(viewport.vh - marginBottom, y)),
    };
  };

  const updateFloatingStick = (cx: number, cy: number) => {
    const origin = stickOriginRef.current;
    if (!origin) return;
    // Tighter radius on short landscape phones makes vertical/diagonal turns super crisp and effortless
    const maxR = viewport.isCompactLandscape ? 34 : 42;
    let dx = cx - origin.x;
    let dy = cy - origin.y;
    let dist = Math.hypot(dx, dy);

    // Dynamic tethered follow: if the thumb slides past the ring, pull the ring smoothly behind it
    // (still clamped away from bezels) so reversing direction is always an instant short flick!
    if (dist > maxR) {
      const pull = dist - maxR;
      const nx = dx / dist;
      const ny = dy / dist;
      const nextOrigin = clampOriginToSafeArea(
        origin.x + nx * pull * 0.85,
        origin.y + ny * pull * 0.85,
      );
      origin.x = nextOrigin.x;
      origin.y = nextOrigin.y;
      dx = cx - origin.x;
      dy = cy - origin.y;
      dist = Math.hypot(dx, dy);
    }

    if (dist < 3.5) {
      setFloatingStick({ originX: origin.x, originY: origin.y, thumbX: 0, thumbY: 0 });
      engineRef.current?.setVirtualStick(0, 0);
      return;
    }
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const tx = Math.cos(ang) * clamped;
    const ty = Math.sin(ang) * clamped;
    setFloatingStick({ originX: origin.x, originY: origin.y, thumbX: tx, thumbY: ty });
    engineRef.current?.setVirtualStick(tx / maxR, ty / maxR);
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.pointerType === 'touch') setSeenTouchPointer(true);
    if (hud.phase !== 'running' && hud.phase !== 'countdown') return;
    if (steeringPointerIdRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    steeringPointerIdRef.current = e.pointerId;
    const safeOrigin = clampOriginToSafeArea(e.clientX, e.clientY);
    stickOriginRef.current = safeOrigin;
    setHasSteeredThisRun(true);
    // Immediately reflect any offset if the thumb started near a screen bezel!
    updateFloatingStick(e.clientX, e.clientY);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (steeringPointerIdRef.current !== e.pointerId) return;
    updateFloatingStick(e.clientX, e.clientY);
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (steeringPointerIdRef.current !== e.pointerId) return;
    steeringPointerIdRef.current = null;
    stickOriginRef.current = null;
    setFloatingStick(null);
    engineRef.current?.setVirtualStick(0, 0);
  };

  const activeCourse = HARE_VESTER_COURSES[hud.pattern] ?? INITIAL_COURSE;
  const nextCourse = HARE_VESTER_COURSES[getNextPattern(hud.pattern)];
  const isFinalTen = hud.phase === 'running' && hud.timeLeftSec <= 10;
  const trailerIsFull = hud.trailerPct >= 0.995;
  const trailerIsHigh = hud.trailerPct >= 0.7;
  const hornReady = hud.hornReadyPct >= 0.99;
  const turboReady = hud.turboPct >= 1 && !hud.turboActive;

  return (
    <div
      className="fixed inset-0 z-50 h-[100dvh] w-[100dvw] overflow-hidden bg-[#58a84f] select-none touch-none"
      role="application"
      aria-label="Hare-vester Corn Harvest"
    >
      {/* Full-Viewport Edge-to-Edge 60 FPS Farm Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="block h-full w-full touch-none"
      />

      {/* Subtle Resting Thumb-Zone Anchor Ring on Mobile (guides thumb cleanly away from screen bezel) */}
      {showTouchLayout &&
        !floatingStick &&
        (hud.phase === 'running' || hud.phase === 'countdown') && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-10 flex items-center justify-center rounded-full border-2 border-dashed border-white/45 bg-[#fdfaf2]/12"
            style={{
              width: viewport.isCompactLandscape ? 78 : 88,
              height: viewport.isCompactLandscape ? 78 : 88,
              left: viewport.isCompactLandscape
                ? 'max(54px, calc(env(safe-area-inset-left) + 46px))'
                : 'max(40px, calc(env(safe-area-inset-left) + 32px))',
              bottom: viewport.isCompactLandscape
                ? 'max(22px, calc(env(safe-area-inset-bottom) + 14px))'
                : 'max(46px, calc(env(safe-area-inset-bottom) + 34px))',
            }}
          >
            <div className="h-7 w-7 rounded-full border-2 border-white/60 bg-[#2a964f]/45" />
          </div>
        )}

      {/* Active Edge-Safe Tethered Floating Thumbstick */}
      {floatingStick && (hud.phase === 'running' || hud.phase === 'countdown') && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-10 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/80 bg-[#fdfaf2]/25 backdrop-blur-[2px]"
          style={{
            width: viewport.isCompactLandscape ? 80 : 94,
            height: viewport.isCompactLandscape ? 80 : 94,
            left: floatingStick.originX,
            top: floatingStick.originY,
          }}
        >
          <div
            className="h-10 w-10 rounded-full border-2 border-[#17572d] bg-[#2a964f]/92 shadow-lg"
            style={{ transform: `translate(${floatingStick.thumbX}px, ${floatingStick.thumbY}px)` }}
          />
        </div>
      )}

      {/* Subtle First-Touch Hint on Touch Devices */}
      {hud.phase === 'running' && showTouchLayout && !hasSteeredThisRun && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 z-10 flex justify-center px-4">
          <div className="rounded-xl border border-white/75 bg-[#193b25]/82 px-3.5 py-1.5 text-xs font-bold text-[#fff8e0] shadow-md backdrop-blur-sm">
            Drag anywhere on the field to steer
          </div>
        </div>
      )}

      {/* Streamlined Top HUD (countdown, running, paused) */}
      {(hud.phase === 'countdown' || hud.phase === 'running' || hud.phase === 'paused') && (
        <div
          className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-2.5 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-4"
          style={{
            paddingLeft: viewport.isCompactLandscape
              ? 'max(14px, env(safe-area-inset-left))'
              : undefined,
            paddingRight: viewport.isCompactLandscape
              ? 'max(14px, env(safe-area-inset-right))'
              : undefined,
          }}
        >
          {/* Left: Banked Weight, Field Progress & Course Level */}
          <div className="flex items-center gap-2 rounded-2xl border border-white/85 bg-[#fdfaf2]/92 px-3 py-1.5 shadow-md backdrop-blur-md">
            <Wheat className="h-4 w-4 shrink-0 text-[#d88f12]" />
            <div className="flex items-baseline gap-2 leading-none">
              <span className="font-display text-sm font-extrabold tabular-nums text-[#193b25] sm:text-base">
                {hud.bankedWeightLb.toLocaleString()} lb
              </span>
              <span className="text-[11px] font-bold tabular-nums text-[#4f725b]">
                {Math.round(hud.cleanlinessPct)}%
              </span>
            </div>
          </div>

          {/* Center: Heat Timer */}
          <div
            className={`flex items-center gap-1.5 rounded-2xl border px-3.5 py-1.5 font-display text-base font-extrabold tabular-nums shadow-md backdrop-blur-md transition-colors sm:px-4 sm:text-xl ${
              isFinalTen
                ? 'border-[#ffcf38] bg-[#c9382e]/95 text-[#fff6cf]'
                : 'border-white/85 bg-[#fdfaf2]/92 text-[#193b25]'
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" />
            <span>{Math.ceil(hud.timeLeftSec)}s</span>
          </div>

          {/* Right: Mute & Pause (44px accessible hitboxes) */}
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/85 bg-[#fdfaf2]/92 text-[#1d3e29] shadow-md backdrop-blur-md transition hover:bg-white active:scale-95"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              aria-label={hud.phase === 'paused' ? 'Resume' : 'Pause'}
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/85 bg-[#fdfaf2]/92 text-[#1d3e29] shadow-md backdrop-blur-md transition hover:bg-white active:scale-95"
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

      {/* Subtle Single-Line Event Alert (Golden Corn or Crows) */}
      {hud.phase === 'running' && (hud.activeGoldenTimer > 0 || hud.crowsActive > 0) && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-20 flex justify-center px-3 ${
            viewport.isCompactLandscape ? 'top-[3.1rem]' : 'top-[3.75rem]'
          }`}
        >
          <div className="flex items-center gap-2.5 rounded-xl border border-white/80 bg-[#193b25]/82 px-3 py-1 text-[11px] font-bold text-[#fff8e0] shadow-md backdrop-blur-sm">
            {hud.activeGoldenTimer > 0 && (
              <span className="inline-flex items-center gap-1 tabular-nums text-[#ffd95a]">
                <Sparkles className="h-3 w-3 shrink-0" />
                Golden Corn {Math.ceil(hud.activeGoldenTimer)}s
              </span>
            )}
            {hud.activeGoldenTimer > 0 && hud.crowsActive > 0 && (
              <span className="text-white/40">|</span>
            )}
            {hud.crowsActive > 0 && (
              <span className="tabular-nums">
                Honk to scare {hud.crowsActive} crow{hud.crowsActive === 1 ? '' : 's'}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Bottom HUD & Ergonomic Thumb-Zone Action Buttons (running) */}
      {hud.phase === 'running' && (
        <div
          className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex items-end gap-2 ${
            showTouchLayout ? 'justify-end' : 'justify-between px-4 pb-3'
          }`}
          style={
            showTouchLayout
              ? {
                  paddingLeft: 'max(14px, env(safe-area-inset-left))',
                  paddingRight: viewport.isCompactLandscape
                    ? 'max(22px, calc(env(safe-area-inset-right) + 12px))'
                    : 'max(16px, calc(env(safe-area-inset-right) + 8px))',
                  paddingBottom: viewport.isCompactLandscape
                    ? 'max(18px, calc(env(safe-area-inset-bottom) + 12px))'
                    : 'max(36px, calc(env(safe-area-inset-bottom) + 26px))',
                }
              : undefined
          }
        >
          {/* Desktop-Only Trailer & Turbo Gauges (removed on mobile for uncluttered playfield & zero cutoff!) */}
          {!showTouchLayout && (
            <div className="flex flex-col gap-1.5 rounded-2xl border border-white/85 bg-[#fdfaf2]/92 px-3 py-2 shadow-md backdrop-blur-md">
              <div className="flex items-center gap-2">
                <span className="w-11 text-[10px] font-extrabold uppercase tracking-wide text-[#5a3b1c]">
                  Trailer
                </span>
                <div className="h-2.5 w-28 overflow-hidden rounded-full bg-[#e4dccb]">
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
                  className={`min-w-[2.2rem] text-right font-display text-xs font-extrabold tabular-nums ${
                    hud.loadMultiplier >= 2
                      ? 'text-[#b91c1c]'
                      : hud.loadMultiplier >= 1.5
                        ? 'text-[#c2410c]'
                        : 'text-[#854d0e]'
                  }`}
                >
                  x{hud.loadMultiplier}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="flex w-11 items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide text-[#5a3b1c]">
                  <Zap
                    className={`h-3 w-3 shrink-0 ${
                      hud.turboActive ? 'fill-[#eab308] text-[#b45309]' : 'text-[#8c7b62]'
                    }`}
                  />
                  Turbo
                </span>
                <div className="h-2 w-28 overflow-hidden rounded-full bg-[#e4dccb]">
                  <div
                    className={`h-full rounded-full transition-[width] duration-100 ${
                      hud.turboActive
                        ? 'bg-gradient-to-r from-[#ffe047] to-[#f97316]'
                        : 'bg-gradient-to-r from-[#38bdf8] to-[#facc15]'
                    }`}
                    style={{ width: `${Math.round(Math.min(1, hud.turboPct) * 100)}%` }}
                  />
                </div>
                <span className="min-w-[2.2rem] text-right text-[10px] font-extrabold tabular-nums text-[#5a3b1c]">
                  {hud.turboActive
                    ? `${hud.turboTimeLeft.toFixed(1)}s`
                    : turboReady
                      ? 'GO!'
                      : `${Math.round(Math.min(1, hud.turboPct) * 100)}%`}
                </span>
              </div>
            </div>
          )}

          {/* Bottom-Right: Larger, Easy-to-Hit TURBO & HONK Buttons (never cut off on vertical or horizontal mobile!) */}
          <div
            className={`pointer-events-auto flex items-end touch-none ${
              showTouchLayout ? 'gap-3' : 'gap-2.5'
            }`}
          >
            {turboReady && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  engineRef.current?.triggerTurbo();
                }}
                aria-label="Activate Turbo Overdrive"
                className={`flex items-center justify-center gap-1.5 rounded-2xl border-3 border-[#fff5b8] bg-gradient-to-b from-[#ffd542] to-[#e58e09] font-display font-extrabold whitespace-nowrap text-[#4f2800] shadow-xl transition active:scale-95 touch-none ${
                  showTouchLayout
                    ? viewport.isCompactLandscape
                      ? 'min-h-[62px] min-w-[104px] px-5 text-sm'
                      : 'min-h-[60px] min-w-[100px] px-5 text-sm'
                    : 'min-h-[52px] px-4 text-xs'
                }`}
              >
                <Zap className={showTouchLayout ? 'h-5 w-5 fill-current' : 'h-4 w-4 fill-current'} />
                <span>TURBO</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerHorn();
              }}
              disabled={!hornReady}
              aria-label="Honk tractor horn"
              className={`relative flex items-center justify-center gap-2 overflow-hidden rounded-2xl border-3 font-display font-extrabold whitespace-nowrap shadow-xl transition active:scale-95 touch-none ${
                showTouchLayout
                  ? viewport.isCompactLandscape
                    ? 'min-h-[62px] min-w-[104px] px-5 text-sm'
                    : 'min-h-[60px] min-w-[100px] px-5 text-sm'
                  : 'min-h-[52px] min-w-[82px] px-4 text-xs'
              } ${
                hornReady
                  ? 'border-[#fff2b8] bg-[#e04637] text-white hover:bg-[#c8392b]'
                  : 'border-[#d6cfc0] bg-[#ebe4d7]/92 text-[#7c705e]'
              }`}
            >
              {!hornReady && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#f5b49b]/45"
                  style={{ width: `${Math.round(hud.hornReadyPct * 100)}%` }}
                />
              )}
              <Megaphone className={`relative shrink-0 ${showTouchLayout ? 'h-5 w-5' : 'h-4 w-4'}`} />
              <span className="relative">
                {hornReady ? (showTouchLayout ? 'HONK' : 'HONK (Space)') : 'Ready...'}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Countdown Badge */}
      {hud.phase === 'countdown' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-[#fff9e6]/95 font-display text-6xl font-extrabold tabular-nums text-[#218043] shadow-2xl sm:h-36 sm:w-36 sm:text-7xl">
            {hud.countdownNum > 0 ? hud.countdownNum : 'GO!'}
          </div>
        </div>
      )}

      {/* Ready Phase: Full-Bleed Shaped Cornfield Preview + 8-Course Level Picker */}
      {hud.phase === 'ready' && (
        <div
          className={`pointer-events-none fixed inset-0 z-20 flex pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] ${
            viewport.isCompactLandscape
              ? 'items-center justify-between gap-3'
              : 'flex-col items-center justify-between'
          }`}
        >
          {/* Title & Active Course Benchmark */}
          <div
            className={`flex flex-col ${
              viewport.isCompactLandscape
                ? 'max-w-[38%] items-start text-left pl-2'
                : 'mt-2 items-center text-center sm:mt-4'
            }`}
          >
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#fff8e0]/92 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#8c4f00] shadow-sm">
              <Tractor className="h-3.5 w-3.5 shrink-0" />
              <span>
                Level {activeCourse.level}/8 &middot; {activeCourse.shapeLabel}
              </span>
            </div>
            <h1
              className={`mt-1 font-display font-extrabold tracking-tight text-white drop-shadow-[0_3px_0_rgba(24,58,28,0.8)] ${
                viewport.isCompactLandscape ? 'text-3xl' : 'text-4xl sm:text-5xl'
              }`}
            >
              {activeCourse.name}
            </h1>
            <p className="mt-1 rounded-xl bg-[#184227]/80 px-3 py-1 text-xs font-bold text-[#fef5d6] backdrop-blur-sm">
              Goal{' '}
              <span className="tabular-nums">
                {activeCourse.rivalBenchmarkLb.toLocaleString()} lb
              </span>
              {(hud.bestRecord.courseBestLb?.[activeCourse.id] ?? 0) > 0 && (
                <span className="ml-2 inline-flex items-center gap-1 tabular-nums text-[#ffd55a]">
                  <Award className="h-3.5 w-3.5 shrink-0" />
                  Best {(hud.bestRecord.courseBestLb?.[activeCourse.id] ?? 0).toLocaleString()} lb
                </span>
              )}
            </p>
          </div>

          {/* 8-Course Launch Dock */}
          <div
            className={`pointer-events-auto flex flex-col items-center gap-2 rounded-3xl border-2 border-white/90 bg-[#fdfaf2]/96 p-3 shadow-2xl backdrop-blur-md sm:gap-2.5 sm:p-4 ${
              viewport.isCompactLandscape
                ? 'max-h-full w-full max-w-[460px]'
                : 'w-full max-w-xl'
            }`}
          >
            <div
              className={`grid w-full gap-1.5 ${
                viewport.isCompactLandscape
                  ? 'grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-4'
              }`}
            >
              {FIELD_PATTERN_ORDER.map((pat) => {
                const course = HARE_VESTER_COURSES[pat];
                const best = hud.bestRecord.courseBestLb?.[pat] ?? 0;
                const beaten = best >= course.rivalBenchmarkLb;
                const active = hud.pattern === pat;
                return (
                  <button
                    key={pat}
                    type="button"
                    onClick={() => handleSelectPattern(pat)}
                    className={`flex flex-col items-start justify-between rounded-xl border-2 px-2 py-1.5 text-left transition ${
                      viewport.isCompactLandscape ? 'min-h-[44px]' : 'min-h-[50px]'
                    } ${
                      active
                        ? 'border-[#22964c] bg-[#e6faed] text-[#14522b] shadow-sm'
                        : 'border-[#e0d8c7] bg-white text-[#485f4f] hover:bg-[#faf5e9]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-[9px] font-black uppercase tracking-wider text-[#228547]">
                        L{course.level}
                      </span>
                      {beaten && <Check className="h-3 w-3 shrink-0 text-[#1b8a47]" />}
                    </div>
                    <span className="line-clamp-1 text-[11px] font-extrabold leading-tight">
                      {course.name}
                    </span>
                    <span className="line-clamp-1 text-[9px] font-semibold text-[#687e6e]">
                      {course.shapeLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex w-full flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onExit}
                className="flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border-2 border-[#d9d2c2] bg-white px-4 text-xs font-extrabold whitespace-nowrap text-[#3c5644] shadow-sm transition hover:bg-[#f5f0e5] sm:text-sm"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span>Return</span>
              </button>
              {activeCourse.level > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    engineRef.current?.setPattern('meadow_oval');
                    engineRef.current?.startRun('meadow_oval');
                  }}
                  className="flex min-h-[46px] shrink-0 items-center justify-center gap-1.5 rounded-2xl border-2 border-[#e0b878] bg-[#fff5e2] px-3.5 text-xs font-extrabold whitespace-nowrap text-[#7c4c08] shadow-sm transition hover:bg-[#ffecd0] sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>Start Fresh (L1)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => engineRef.current?.startRun(hud.pattern)}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-[#2bbd68] to-[#1d914e] px-5 font-display text-sm font-extrabold whitespace-nowrap text-white shadow-lg transition hover:brightness-105 active:scale-[0.98] sm:text-base"
              >
                <Play className="h-5 w-5 shrink-0 fill-current" />
                <span>
                  {activeCourse.level > 1
                    ? `Continue L${activeCourse.level}: ${activeCourse.name}`
                    : `Play L${activeCourse.level}: ${activeCourse.name}`}
                </span>
              </button>
            </div>

            {!viewport.isCompactLandscape && (
              <p className="text-center text-[11px] font-semibold text-[#526d5a]">
                {showTouchLayout
                  ? 'Drag anywhere to steer · Bank at the Barn Silo for up to 2x · Tap Honk for crows'
                  : 'WASD / Arrows to drive · Space / E to honk at crows · Shift for Golden Overdrive'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Pause Card */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
          <div className="flex w-full max-w-xs flex-col items-center gap-2.5 rounded-3xl border-2 border-white bg-[#fdfaf2] p-5 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-extrabold text-[#173824]">Harvest Paused</h2>
            <p className="text-xs font-bold tabular-nums text-[#4f6e59]">
              L{activeCourse.level} {activeCourse.name} · {hud.bankedWeightLb.toLocaleString()} lb ·{' '}
              {Math.ceil(hud.timeLeftSec)}s left
            </p>
            <button
              type="button"
              onClick={() => engineRef.current?.togglePause()}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[#22a055] px-4 font-display text-sm font-extrabold text-white shadow-md transition hover:bg-[#1c8a48]"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Resume Harvest</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.startRun(hud.pattern)}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#dce3d4] bg-white px-4 text-sm font-extrabold text-[#244630] transition hover:bg-[#f2f7f3]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart Course</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.startNextCourse()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#cbe5d3] bg-[#edf9f1] px-4 text-sm font-extrabold text-[#195a31] transition hover:bg-[#e1f5e7]"
            >
              <ChevronRight className="h-4 w-4" />
              <span>Next: L{nextCourse.level} {nextCourse.name}</span>
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#e3d7c6] bg-[#faf4e8] px-4 text-sm font-extrabold text-[#5c4832] transition hover:bg-[#f2e8d6]"
            >
              <LogOut className="h-4 w-4" />
              <span>Return to Burrow</span>
            </button>
          </div>
        </div>
      )}

      {/* Responsive Weigh-In Ceremony (Ribbons + Haul Breakdown + Next Course Action) */}
      {hud.phase === 'weigh_in' && (
        <div
          className={`pointer-events-none fixed inset-0 z-20 flex pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] ${
            viewport.isCompactLandscape
              ? 'items-center justify-end'
              : 'flex-col items-center justify-end'
          }`}
        >
          <div
            className={`pointer-events-auto flex flex-col gap-2.5 overflow-y-auto rounded-3xl border-2 border-[#f2c866] bg-[#fdfaf2]/96 p-3.5 shadow-2xl backdrop-blur-md sm:gap-3 sm:p-4 ${
              viewport.isCompactLandscape
                ? 'max-h-full w-[58%] max-w-lg'
                : 'max-h-[58dvh] w-full max-w-2xl'
            }`}
          >
            {/* Header Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8dfc9] pb-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 shrink-0 text-[#d88f12]" />
                <span className="font-display text-base font-extrabold text-[#193824] sm:text-lg">
                  {hud.stats.beatRival
                    ? `L${activeCourse.level} Cleared · ${hud.stats.finalWeightLb.toLocaleString()} lb!`
                    : `L${activeCourse.level} Haul: ${hud.stats.finalWeightLb.toLocaleString()} lb`}
                </span>
              </div>
              {hud.isNewBest && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#ffe699] px-2 py-0.5 text-[11px] font-extrabold text-[#7a4800]">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  New Best
                </span>
              )}
            </div>

            {/* Responsive County Fair Ribbons Grid */}
            {hud.ribbons.length > 0 && (
              <div
                className={`grid gap-2 ${
                  viewport.isCompactLandscape ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'
                }`}
              >
                {hud.ribbons.map((rb, idx) => {
                  const shown = idx < hud.revealedRibbons;
                  const tier = shown ? rb.tier : 'none';
                  const pal = getRibbonPalette(tier);
                  const cls = RIBBON_CARD_CLASSES[tier];
                  return (
                    <div
                      key={rb.id}
                      className={`flex flex-col items-center justify-between rounded-2xl border-2 px-2 py-2 text-center transition-all duration-200 ${cls.card} ${
                        shown ? 'scale-100 opacity-100' : 'scale-95 opacity-50'
                      }`}
                    >
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-white ${cls.badge}`}
                      >
                        {shown ? pal.label : '...'}
                      </span>
                      <span className={`mt-1 text-[11px] font-extrabold leading-tight ${cls.text}`}>
                        {rb.title}
                      </span>
                      <span className={`mt-0.5 font-display text-xs font-extrabold tabular-nums ${cls.text}`}>
                        {shown ? rb.valueText : '—'}
                      </span>
                      {shown && rb.bonusLb > 0 && (
                        <span className="text-[10px] font-bold tabular-nums text-[#526d5a]">
                          +{rb.bonusLb} lb
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Weight Breakdown & Rewards */}
            <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold tabular-nums text-[#496352]">
                  <span>Banked {hud.stats.bankedWeightLb.toLocaleString()} lb</span>
                  {hud.stats.unbankedHalfCreditLb > 0 && (
                    <span>· Trailer ½ +{hud.stats.unbankedHalfCreditLb} lb</span>
                  )}
                  <span>· Ribbons +{hud.stats.ribbonBonusLb} lb</span>
                </div>
                {hud.reward && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs font-extrabold tabular-nums">
                    <span className="text-[#15693a]">+{hud.reward.scoreEarned} pts</span>
                    <span className="text-[#18528a]">+{hud.reward.xpEarned} XP</span>
                    <span className="text-[#9e4f06]">+{hud.reward.carrotsEarned} Carrots</span>
                    {hud.reward.goldenCarrotsEarned > 0 && (
                      <span className="text-[#8f6000]">
                        +{hud.reward.goldenCarrotsEarned} Golden
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-1 flex shrink-0 flex-wrap items-center gap-2 sm:mt-0">
                <button
                  type="button"
                  onClick={onExit}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#d8d0c0] bg-white px-3.5 text-xs font-extrabold whitespace-nowrap text-[#385240] shadow-sm transition hover:bg-[#f5f0e5] sm:text-sm"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Return</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startRun(hud.pattern)}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#cbe5d3] bg-[#edf9f1] px-3.5 text-xs font-extrabold whitespace-nowrap text-[#195a31] shadow-sm transition hover:bg-[#e0f5e7] sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4 shrink-0" />
                  <span>Replay</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.startNextCourse()}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#22a055] px-4 font-display text-xs font-extrabold whitespace-nowrap text-white shadow-md transition hover:bg-[#1b8a47] active:scale-[0.98] sm:flex-initial sm:text-sm"
                >
                  <span>Next: L{nextCourse.level}</span>
                  <ChevronRight className="h-4 w-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
