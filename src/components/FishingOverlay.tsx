import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  RotateCcw,
  Waves,
  X,
} from 'lucide-react';
import {
  FISH_BY_ID,
  FISHING_BAITS,
  FISHING_BAIT_ORDER,
  FISHING_RODS,
  RARITY_META,
  WATER_BODY_LABELS,
} from '../game/fishingData';
import { FishingBaitId, HudSnapshot } from '../game/types';
import { useViewportLayout } from '../hooks/useViewportLayout';
import { BaitIllustrationSvg, FishIllustrationSvg, RodIllustrationSvg } from './FishIllustrations';

interface FishingOverlayProps {
  hud: HudSnapshot;
  isTouch: boolean;
  onActionPressChange: (pressed: boolean) => void;
  onExitFishing: () => void;
  onResolveCatch: (action: 'keep' | 'release') => void;
  onSelectBait: (baitId: FishingBaitId) => void;
  onMarkTutorialSeen: () => void;
  onOpenFishJournal: () => void;
}

/** Polar-to-cartesian helper for the curved Bunnyburrow arc gauge (0 = bottom-left, 0.5 = top, 1 = bottom-right) */
function arcPoint(cx: number, cy: number, r: number, t: number): { x: number; y: number } {
  const startDeg = 158;
  const sweepDeg = 224;
  const deg = startDeg + Math.max(0, Math.min(1, t)) * sweepDeg;
  const rad = (deg * Math.PI) / 180;
  return {
    x: cx + Math.cos(rad) * r,
    y: cy + Math.sin(rad) * r,
  };
}

function describeArc(cx: number, cy: number, r: number, t0: number, t1: number): string {
  const clamped0 = Math.max(0, Math.min(1, t0));
  const clamped1 = Math.max(clamped0 + 0.002, Math.min(1, t1));
  const p0 = arcPoint(cx, cy, r, clamped0);
  const p1 = arcPoint(cx, cy, r, clamped1);
  const sweepDeg = (clamped1 - clamped0) * 224;
  const largeArc = sweepDeg > 180 ? 1 : 0;
  return `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`;
}

/** Handcrafted curved "keep it in the green" reeling gauge with 60fps fluid needle & sweet-spot interpolation */
function ReelingArcGauge({
  tension,
  greenMin,
  greenMax,
  inGreen,
  progress,
  thrashing,
  isTouch,
  compact,
}: {
  tension: number;
  greenMin: number;
  greenMax: number;
  inGreen: boolean;
  progress: number;
  thrashing: boolean;
  isTouch: boolean;
  compact: boolean;
}) {
  const targetRef = useRef({ tension, greenMin, greenMax, progress });
  targetRef.current = { tension, greenMin, greenMax, progress };

  const [smooth, setSmooth] = useState({ tension, greenMin, greenMax, progress });

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    const cur = {
      tension: targetRef.current.tension,
      greenMin: targetRef.current.greenMin,
      greenMax: targetRef.current.greenMax,
      progress: targetRef.current.progress,
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = targetRef.current;
      const alphaNeedle = 1 - Math.exp(-22 * dt);
      const alphaZone = 1 - Math.exp(-14 * dt);
      const alphaProg = 1 - Math.exp(-16 * dt);
      cur.tension += (t.tension - cur.tension) * alphaNeedle;
      cur.greenMin += (t.greenMin - cur.greenMin) * alphaZone;
      cur.greenMax += (t.greenMax - cur.greenMax) * alphaZone;
      cur.progress += (t.progress - cur.progress) * alphaProg;
      setSmooth({
        tension: cur.tension,
        greenMin: cur.greenMin,
        greenMax: cur.greenMax,
        progress: cur.progress,
      });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const cx = 130;
  const cy = 114;
  const trackR = 84;
  const progressR = 60;
  const sTension = smooth.tension;
  const sGreenMin = smooth.greenMin;
  const sGreenMax = smooth.greenMax;
  const sProgress = smooth.progress;
  const pointer = arcPoint(cx, cy, trackR, sTension);
  const sparklePos = arcPoint(cx, cy, trackR, Math.min(0.95, sGreenMax + 0.04));
  const isDanger = sTension >= 0.84;
  const isLow = sTension < sGreenMin;
  const progressPct = Math.round(sProgress * 100);

  const guidance = compact
    ? isDanger
      ? 'Release!'
      : inGreen
        ? thrashing
          ? 'Surging · steady!'
          : 'Green · reeling!'
        : isLow
          ? 'Hold · climb to green'
          : 'Ease back to green'
    : isDanger
      ? 'Release — ease out of red!'
      : inGreen
        ? thrashing
          ? 'Fish surging — feather to stay green!'
          : 'In the green — reeling in!'
        : isLow
          ? isTouch
            ? 'Hold Reel · climb into green'
            : 'Hold Space or Reel · keep it green'
          : 'Ease off back into green';

  return (
    <div className="flex flex-col items-center">
      <div
        className={
          compact
            ? 'relative h-[112px] w-[168px]'
            : 'relative h-[146px] w-[220px] sm:h-[164px] sm:w-[248px] lg:h-[178px] lg:w-[268px]'
        }
      >
        <svg viewBox="0 0 260 174" className="h-full w-full overflow-visible" aria-hidden="true">
          <path
            d={describeArc(cx, cy, trackR, 0, 1)}
            fill="none"
            stroke="#faf4e8"
            strokeWidth="30"
            strokeLinecap="round"
            opacity="0.92"
          />
          <path
            d={describeArc(cx, cy, trackR, 0, 1)}
            fill="none"
            stroke="#d4c3a6"
            strokeWidth="23"
            strokeLinecap="round"
          />
          <path
            d={describeArc(cx, cy, trackR, 0, 1)}
            fill="none"
            stroke="#e8f3f5"
            strokeWidth="19"
            strokeLinecap="round"
          />
          <path
            d={describeArc(cx, cy, trackR, 0, 0.16)}
            fill="none"
            stroke="#eab646"
            strokeWidth="19"
            strokeLinecap="round"
          />
          <path
            d={describeArc(cx, cy, trackR, 0.84, 1)}
            fill="none"
            stroke={isDanger ? '#dc4235' : '#e86150'}
            strokeWidth={isDanger ? '21' : '19'}
            strokeLinecap="round"
          />
          <path
            d={describeArc(cx, cy, trackR, sGreenMin, sGreenMax)}
            fill="none"
            stroke={inGreen ? '#35b554' : '#58bd65'}
            strokeWidth={inGreen ? '22' : '20'}
            strokeLinecap="round"
          />
          {inGreen && (
            <path
              d={describeArc(cx, cy, trackR, sGreenMin + 0.02, sGreenMax - 0.02)}
              fill="none"
              stroke="#b7f2bc"
              strokeWidth="5"
              strokeLinecap="round"
              opacity="0.7"
            />
          )}
          <g transform={`translate(${sparklePos.x.toFixed(1)}, ${sparklePos.y.toFixed(1)})`}>
            <path
              d="M0 -5.5 L1.5 -1.5 L5.5 0 L1.5 1.5 L0 5.5 L-1.5 1.5 L-5.5 0 L-1.5 -1.5 Z"
              fill="#fffdf5"
              opacity={inGreen ? '1' : '0.75'}
            />
          </g>

          {/* Inner radial catch-progress ring */}
          <path
            d={describeArc(cx, cy, progressR, 0.08, 0.92)}
            fill="none"
            stroke="#faf4e8"
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.88"
          />
          <path
            d={describeArc(cx, cy, progressR, 0.08, 0.92)}
            fill="none"
            stroke="#dfd2bc"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          {sProgress > 0.01 && (
            <path
              d={describeArc(cx, cy, progressR, 0.08, 0.08 + 0.84 * Math.min(1, sProgress))}
              fill="none"
              stroke="#2a8a52"
              strokeWidth="6.5"
              strokeLinecap="round"
            />
          )}

          {/* Center catch progress readout */}
          <g transform={`translate(${cx}, ${cy - 4})`}>
            <circle cx="0" cy="0" r="31" fill="#faf4e8" fillOpacity="0.93" stroke="#d4c3a6" strokeWidth="2" />
            <path
              d="M-11 -9 C-5 -15, 5 -15, 11 -9 C5 -3, -5 -3, -11 -9 Z M-11 -9 L-16 -13 L-16 -5 Z"
              fill={inGreen ? '#2a8a52' : isDanger ? '#d6453a' : '#1d7889'}
            />
            <text
              x="0"
              y="14"
              textAnchor="middle"
              fill="#2f2013"
              fontSize="16"
              fontWeight="800"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            >
              {progressPct}%
            </text>
          </g>

          {/* Tactile sliding pointer knob */}
          <g transform={`translate(${pointer.x.toFixed(1)}, ${pointer.y.toFixed(1)})`}>
            <circle
              cx="0"
              cy="0"
              r="14.5"
              fill="#faf4e8"
              stroke={inGreen ? '#2a8a52' : isDanger ? '#c9382b' : '#5e3e22'}
              strokeWidth="3"
            />
            <circle
              cx="0"
              cy="0"
              r="9.2"
              fill={inGreen ? '#2a8a52' : isDanger ? '#dc4235' : '#5c3b1e'}
            />
            <circle cx="-2.5" cy="-2.5" r="2.5" fill="#fffaf0" opacity="0.65" />
          </g>
        </svg>
      </div>

      <div
        className={`rounded-2xl border-2 text-center font-extrabold shadow-md ${
          compact ? '-mt-2 px-3 py-1 text-[11px]' : '-mt-3 px-4 py-1.5 text-xs sm:px-5 sm:py-2 sm:text-sm'
        } ${
          isDanger
            ? 'border-[#e05245] bg-[#fff1ee] text-[#a82419]'
            : inGreen
              ? 'border-[#3aa856] bg-[#eefaf1] text-[#1f6b3a]'
              : 'border-[#cbb798] bg-[#faf4e8] text-[#3a2a1c]'
        }`}
      >
        <span>{guidance}</span>
        {!compact && thrashing && !isDanger && (
          <span className="ml-1.5 text-[#c26a12]">· Fish pulling!</span>
        )}
      </div>
    </div>
  );
}

/** Compact handcrafted inline illustrations for the first-time 3-step visual fishing intro */
function IntroStepSvg({ step, compact }: { step: 'cast' | 'bite' | 'reel'; compact?: boolean }) {
  const cls = compact ? 'h-6 w-9 shrink-0' : 'h-9 w-14 shrink-0';
  if (step === 'cast') {
    return (
      <svg viewBox="0 0 64 42" className={cls} aria-hidden="true">
        <path d="M4 34 Q32 30 60 34" fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="12" y1="31" x2="26" y2="11" stroke="#7c5634" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M26 11 Q42 4 50 28" fill="none" stroke="#1d7889" strokeWidth="1.8" strokeDasharray="3 3" />
        <circle cx="50" cy="30" r="4" fill="#ef4444" stroke="#2c241b" strokeWidth="1.4" />
        <path d="M46 30 A4 4 0 0 0 54 30 Z" fill="#fffdf8" />
      </svg>
    );
  }
  if (step === 'bite') {
    return (
      <svg viewBox="0 0 64 42" className={cls} aria-hidden="true">
        <ellipse cx="32" cy="30" rx="18" ry="5" fill="none" stroke="#38bdf8" strokeWidth="2" />
        <ellipse cx="32" cy="30" rx="10" ry="2.8" fill="none" stroke="#0ea5e9" strokeWidth="1.6" />
        <circle cx="32" cy="29" r="4.5" fill="#ef4444" stroke="#2c241b" strokeWidth="1.4" />
        <path d="M23 22 L20 15 M41 22 L44 15 M32 19 L32 10" stroke="#e59a1a" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 42" className={cls} aria-hidden="true">
      <path d="M14 35 A20 20 0 0 1 50 35" fill="none" stroke="#d8e9ee" strokeWidth="6" strokeLinecap="round" />
      <path d="M20 19 A20 20 0 0 1 44 19" fill="none" stroke="#45b858" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M48 26 A20 20 0 0 1 50 35" fill="none" stroke="#e05245" strokeWidth="6" strokeLinecap="round" />
      <circle cx="32" cy="14" r="4.5" fill="#faf4e8" stroke="#2a8a52" strokeWidth="2.2" />
      <circle cx="32" cy="14" r="2.2" fill="#2a8a52" />
    </svg>
  );
}

export const FishingOverlay: React.FC<FishingOverlayProps> = ({
  hud,
  isTouch,
  onActionPressChange,
  onExitFishing,
  onResolveCatch,
  onSelectBait,
  onMarkTutorialSeen,
  onOpenFishJournal,
}) => {
  const viewport = useViewportLayout();
  const active = hud.activeFishing;
  if (!active) return null;

  const { isCompactLandscape, isPhonePortrait, isTablet, isDesktop } = viewport;

  const rodDef = FISHING_RODS[active.equippedRod] ?? FISHING_RODS.twig_rod;
  const selectedBaitDef = FISHING_BAITS[active.selectedBait] ?? FISHING_BAITS.none;
  const caught = active.pendingCatch;
  const caughtSpec = caught ? FISH_BY_ID[caught.speciesId] : null;
  const rarityMeta = caught ? RARITY_META[caught.rarity] : null;

  const handlePressStart = (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }
    onActionPressChange(true);
  };

  const handlePressEnd = (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    onActionPressChange(false);
  };

  const chargePct = Math.round(active.charge * 100);
  const biteFrac =
    active.biteWindow > 0 ? Math.max(0, Math.min(1, active.biteTimeLeft / active.biteWindow)) : 0;
  const isDangerTension = active.reelTension >= 0.84;

  const shortBiggerCue =
    active.biggerFishDirection === 'ahead'
      ? active.biggerFishDistance
        ? `Big ripples ahead · ${active.biggerFishDistance}m`
        : 'Deep water ahead'
      : active.biggerFishDirection === 'left'
        ? active.biggerFishDistance
          ? `Ripples left · ${active.biggerFishDistance}m`
          : 'Deeper water left'
        : active.biggerFishDirection === 'right'
          ? active.biggerFishDistance
            ? `Ripples right · ${active.biggerFishDistance}m`
            : 'Deeper water right'
          : null;

  const dialRingFraction =
    active.phase === 'charging'
      ? Math.max(0.08, active.charge)
      : active.phase === 'bite'
        ? biteFrac
        : active.phase === 'reeling'
          ? active.reelProgress
          : 0;
  const dialCirc = 2 * Math.PI * 46;

  // Responsive action dial sizing tailored per device & orientation
  const dialSizeClass = isCompactLandscape
    ? 'h-[72px] w-[72px]'
    : isPhonePortrait
      ? 'h-[82px] w-[82px]'
      : isTablet
        ? 'h-[92px] w-[92px]'
        : 'h-[104px] w-[104px]';

  /** Reusable sculpted Cast / Hook / Reel circular dial or Recast button */
  const renderActionControl = () => {
    if (active.phase === 'waiting') {
      return (
        <button
          type="button"
          onClick={() => {
            onActionPressChange(true);
            onActionPressChange(false);
          }}
          className={`flex items-center gap-2 rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/95 font-extrabold text-[#4d3823] shadow-md transition-colors hover:bg-[#efe3cd] active:scale-95 cursor-pointer ${
            isCompactLandscape
              ? 'min-h-[44px] px-4 py-2 text-xs'
              : isDesktop
                ? 'min-h-[60px] px-6 py-3 text-base'
                : 'min-h-[52px] px-4 py-2.5 text-sm'
          }`}
        >
          <RotateCcw className={isDesktop ? 'h-5 w-5' : 'h-4 w-4'} />
          <span>Recast</span>
        </button>
      );
    }

    return (
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          onPointerDown={handlePressStart}
          onPointerUp={handlePressEnd}
          onPointerCancel={handlePressEnd}
          disabled={active.phase === 'casting'}
          className={`relative flex items-center justify-center rounded-full border-[3px] text-center shadow-[0_10px_24px_rgba(38,24,12,0.3)] transition-transform active:scale-95 cursor-pointer touch-none ${dialSizeClass} ${
            active.phase === 'bite'
              ? 'border-[#fde68a] bg-[#e09218] text-white hover:bg-[#ce8312]'
              : active.phase === 'reeling'
                ? isDangerTension
                  ? 'border-[#fecaca] bg-[#d6453a] text-white'
                  : active.inGreenZone
                    ? 'border-[#bbf7d0] bg-[#2a8a52] text-white hover:bg-[#237746]'
                    : 'border-[#e8d5b3] bg-[#1d7889] text-white hover:bg-[#176574]'
                : active.phase === 'charging'
                  ? 'border-[#fde68a] bg-[#166675] text-white scale-[0.97]'
                  : active.phase === 'casting'
                    ? 'cursor-default border-[#d6c7ae] bg-[#8b7a65] text-[#faf4e8]'
                    : 'border-[#e8d5b3] bg-[#1d7889] text-white hover:bg-[#176574]'
          }`}
          aria-label={
            active.phase === 'bite'
              ? 'Hook fish'
              : active.phase === 'reeling'
                ? 'Hold to reel'
                : 'Hold to cast'
          }
        >
          {dialRingFraction > 0 && (
            <svg
              viewBox="0 0 100 100"
              className="pointer-events-none absolute -inset-1 h-[calc(100%+8px)] w-[calc(100%+8px)] -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="50"
                cy="50"
                r="46"
                fill="none"
                stroke="#fffdf5"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={dialCirc}
                strokeDashoffset={dialCirc * (1 - dialRingFraction)}
                opacity="0.92"
              />
            </svg>
          )}

          <div className="flex flex-col items-center leading-tight">
            <span
              className={`font-display font-extrabold ${
                isDesktop ? 'text-lg' : isTablet ? 'text-base' : 'text-sm'
              }`}
            >
              {active.phase === 'ready' && 'Cast'}
              {active.phase === 'charging' && 'Release'}
              {active.phase === 'casting' && 'Flying…'}
              {active.phase === 'bite' && 'Hook!'}
              {active.phase === 'reeling' &&
                (isDangerTension ? 'Ease!' : active.isReelingHeld ? 'Reeling' : 'Reel')}
            </span>
            {!isCompactLandscape && (
              <span className="mt-0.5 text-[11px] font-bold opacity-90">
                {active.phase === 'ready' && 'Hold'}
                {active.phase === 'charging' && `${chargePct}%`}
                {active.phase === 'bite' && 'Now!'}
                {active.phase === 'reeling' && (active.inGreenZone ? 'Green!' : 'Hold')}
              </span>
            )}
          </div>
        </button>

        {!isTouch && !isCompactLandscape && (
          <span className="rounded-lg bg-[#faf4e8]/90 px-2.5 py-0.5 text-[11px] font-bold text-[#5e4a35] shadow-sm">
            {active.phase === 'reeling'
              ? 'Hold / release Space'
              : active.phase === 'bite'
                ? 'Space or Click'
                : 'Space or Click water'}
          </span>
        )}
      </div>
    );
  };

  /** Reusable warm-wood bait tray */
  const renderBaitTray = () => {
    if (active.phase !== 'ready' && active.phase !== 'charging') return null;
    const slotCls = isCompactLandscape
      ? 'h-9 w-9'
      : isPhonePortrait
        ? 'h-11 w-11'
        : isTablet
          ? 'h-12 w-12'
          : 'h-14 w-14';
    const iconCls = isCompactLandscape
      ? 'h-7 w-7'
      : isPhonePortrait
        ? 'h-8 w-8'
        : isTablet
          ? 'h-9 w-9'
          : 'h-10 w-10';

    return (
      <div
        className={`rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/95 shadow-md ${
          isCompactLandscape ? 'p-1' : 'p-1.5 sm:p-2'
        }`}
      >
        {!isCompactLandscape && !isPhonePortrait && (
          <div className="mb-1 flex items-center justify-between px-1 text-xs font-bold text-[#614c36]">
            <span>Bait</span>
            <span className="text-[#2f2013]">{selectedBaitDef.shortName}</span>
          </div>
        )}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {FISHING_BAIT_ORDER.map((baitId) => {
            const def = FISHING_BAITS[baitId];
            const qty = baitId === 'none' ? null : hud.fishing.baitCounts[baitId] ?? 0;
            const disabled = baitId !== 'none' && (qty ?? 0) <= 0;
            const selected = active.selectedBait === baitId;
            return (
              <button
                key={baitId}
                type="button"
                disabled={disabled}
                onClick={() => onSelectBait(baitId)}
                title={`${def.name}${qty !== null ? ` (${qty} left)` : ' (always ready)'}`}
                aria-label={`Select ${def.name}`}
                className={`relative flex items-center justify-center rounded-xl transition-all ${slotCls} ${
                  selected
                    ? 'bg-[#e3f2ea] ring-2 ring-[#2a8a52] shadow-sm'
                    : disabled
                      ? 'cursor-not-allowed bg-[#efe5d2]/60 opacity-40'
                      : 'bg-[#f3ead8] hover:bg-[#ebe0cb] cursor-pointer'
                }`}
              >
                <BaitIllustrationSvg baitId={baitId} className={iconCls} />
                {qty !== null && (
                  <span className="absolute -bottom-1 -right-1 rounded-md bg-[#3d2817] px-1 py-0.5 font-mono text-[9.5px] font-bold leading-none text-[#faf4e8] tabular-nums">
                    {qty}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  /** Reusable center prompt for aiming / charging / casting / waiting / bite */
  const renderPhaseCue = () => {
    if (active.phase === 'ready' || active.phase === 'charging') {
      return (
        <div
          className={`w-full rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/95 text-center shadow-md ${
            isCompactLandscape
              ? 'max-w-[270px] px-3 py-1.5'
              : 'max-w-[320px] px-4 py-2 sm:max-w-[360px] sm:px-5 sm:py-2.5'
          }`}
        >
          <div
            className={`flex items-center justify-between gap-2 font-extrabold text-[#2f2013] ${
              isCompactLandscape ? 'text-[11.5px]' : 'text-xs sm:text-sm'
            }`}
          >
            <span className="truncate">
              {active.phase === 'charging'
                ? 'Release to cast!'
                : isTouch
                  ? 'Hold Cast · Drag to aim'
                  : 'Hold Cast, Space, or click water'}
            </span>
            <span
              className={`shrink-0 font-mono font-extrabold tabular-nums ${
                !active.aimInWater
                  ? 'text-[#b9382c]'
                  : active.aimInHotspot
                    ? 'text-[#b86d0a]'
                    : 'text-[#1d7889]'
              }`}
            >
              {!active.aimInWater
                ? 'Shore'
                : active.aimInHotspot
                  ? `Hotspot ${active.aimDistance}m`
                  : `${active.aimDistance}m`}
            </span>
          </div>
          {active.phase === 'charging' && (
            <div className={`w-full overflow-hidden rounded-full bg-[#e5d9c3] ${isCompactLandscape ? 'mt-1 h-2' : 'mt-2 h-2.5'}`}>
              <div
                className="h-full rounded-full transition-all duration-75"
                style={{
                  width: `${Math.max(10, chargePct)}%`,
                  backgroundColor: !active.aimInWater
                    ? '#d6453a'
                    : active.aimInHotspot
                      ? '#e09619'
                      : '#1d7889',
                }}
              />
            </div>
          )}
        </div>
      );
    }

    if (active.phase === 'casting' || active.phase === 'waiting') {
      return (
        <div
          className={`rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/95 font-extrabold text-[#2f2013] shadow-md ${
            isCompactLandscape ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm'
          }`}
        >
          <span>
            {active.phase === 'casting'
              ? 'Casting out…'
              : active.inHotspot
                ? 'Hotspot · Watch the bobber…'
                : 'Watch the bobber for a splash…'}
          </span>
        </div>
      );
    }

    if (active.phase === 'bite') {
      return (
        <button
          type="button"
          onPointerDown={handlePressStart}
          onPointerUp={handlePressEnd}
          onPointerCancel={handlePressEnd}
          className={`w-full rounded-2xl border-2 border-[#e09619] bg-[#fff7dc] text-center shadow-lg transition-transform active:scale-95 cursor-pointer touch-none ${
            isCompactLandscape ? 'max-w-[230px] px-4 py-2' : 'max-w-[290px] px-5 py-3'
          }`}
        >
          <div className={`font-display font-extrabold text-[#9a5700] ${isCompactLandscape ? 'text-sm' : 'text-base sm:text-lg'}`}>
            {isTouch ? 'Tap to hook!' : 'Bite! Click or press Space!'}
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#f3df9e]">
            <div
              className="h-full rounded-full bg-[#e09619] transition-all duration-75"
              style={{ width: `${Math.round(biteFrac * 100)}%` }}
            />
          </div>
        </button>
      );
    }

    return null;
  };

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex select-none flex-col justify-between pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-[max(0.55rem,env(safe-area-inset-top))] ${
        isDesktop ? 'sm:p-5' : isCompactLandscape ? 'py-2' : 'sm:p-4'
      }`}
    >
      {/* TOP BAR — Slim single row on horizontal phones; warm rod-illustrated plaque on tablet & desktop */}
      <div className="flex items-start justify-between gap-2">
        <div
          className={`pointer-events-auto flex items-center gap-2 rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/95 text-[#2f2013] shadow-md ${
            isCompactLandscape
              ? 'px-2.5 py-1'
              : isDesktop || isTablet
                ? 'px-4 py-2.5'
                : 'px-3 py-1.5'
          }`}
        >
          {(isDesktop || isTablet) && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#efe4d0]">
              <RodIllustrationSvg rodId={active.equippedRod} className="h-9 w-9" />
            </div>
          )}
          <div className="min-w-0">
            <div
              className={`flex items-center gap-1.5 font-extrabold ${
                isCompactLandscape ? 'text-[11.5px]' : isDesktop || isTablet ? 'text-sm' : 'text-xs'
              }`}
            >
              <Waves className="h-3.5 w-3.5 shrink-0 text-[#1d7889]" />
              <span className="truncate">{active.waterLabel}</span>
              {!isPhonePortrait && (
                <>
                  <span className="text-[#a49279]">·</span>
                  <span className="truncate font-bold text-[#614c36]">{rodDef.name}</span>
                </>
              )}
              {isCompactLandscape && shortBiggerCue && !caught && (
                <>
                  <span className="text-[#a49279]">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#1d7889]">
                    {active.biggerFishDirection === 'left' && <ArrowLeft className="h-3 w-3" />}
                    {active.biggerFishDirection === 'right' && <ArrowRight className="h-3 w-3" />}
                    {active.biggerFishDirection === 'ahead' && <ArrowUp className="h-3 w-3 text-[#c47a12]" />}
                    {shortBiggerCue}
                  </span>
                </>
              )}
            </div>
            {!isCompactLandscape && shortBiggerCue && !caught && (
              <div className="mt-0.5 flex items-center gap-1 text-[11px] font-bold text-[#69553f] sm:text-xs">
                {active.biggerFishDirection === 'left' && <ArrowLeft className="h-3.5 w-3.5 text-[#1d7889]" />}
                {active.biggerFishDirection === 'right' && <ArrowRight className="h-3.5 w-3.5 text-[#1d7889]" />}
                {active.biggerFishDirection === 'ahead' && <ArrowUp className="h-3.5 w-3.5 text-[#c47a12]" />}
                <span>{shortBiggerCue}</span>
              </div>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenFishJournal}
            className={`flex items-center gap-1.5 rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/95 font-extrabold text-[#2f2013] shadow-md transition-colors hover:bg-[#f0e4ce] cursor-pointer ${
              isCompactLandscape
                ? 'min-h-[34px] px-2.5 py-1 text-xs'
                : isDesktop || isTablet
                  ? 'min-h-[46px] px-4 py-2 text-sm'
                  : 'min-h-[40px] px-3 py-1.5 text-xs'
            }`}
            title="Open Fish Journal"
          >
            <BookOpen className="h-4 w-4 text-[#1d7889]" />
            {!isPhonePortrait && <span>{isCompactLandscape ? 'Journal' : 'Fish Journal'}</span>}
          </button>
          {!caught && (
            <button
              type="button"
              onClick={onExitFishing}
              className={`flex items-center gap-1 rounded-2xl border-2 border-[#d4b6a7] bg-[#faf4e8]/95 font-extrabold text-[#7a3426] shadow-md transition-colors hover:bg-[#f5e3db] cursor-pointer ${
                isCompactLandscape
                  ? 'min-h-[34px] px-2.5 py-1 text-xs'
                  : isDesktop || isTablet
                    ? 'min-h-[46px] px-4 py-2 text-sm'
                    : 'min-h-[40px] px-3 py-1.5 text-xs'
              }`}
              title="Put rod away (Esc)"
            >
              <X className="h-4 w-4" />
              <span>{isTouch || isCompactLandscape ? 'Done' : 'Put Rod Away'}</span>
            </button>
          )}
        </div>
      </div>

      {/* BOTTOM AREA — Tailored distinctly for Phone Landscape, Phone Portrait, Tablet & Desktop */}
      <div className="relative flex w-full flex-col items-center gap-2">
        {/* First-time visual intro: compact single-strip in phone landscape, 3-card grid elsewhere */}
        {!hud.fishing.tutorialSeen && !caught && (
          isCompactLandscape ? (
            <div className="pointer-events-auto flex w-full max-w-xl items-center justify-between gap-2 rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/95 px-3 py-1.5 text-[11px] font-bold text-[#2f2013] shadow-md">
              <div className="flex items-center gap-3 overflow-x-auto">
                <span className="inline-flex shrink-0 items-center gap-1">
                  <IntroStepSvg step="cast" compact /> Hold &amp; release
                </span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <IntroStepSvg step="bite" compact /> Tap splash
                </span>
                <span className="inline-flex shrink-0 items-center gap-1">
                  <IntroStepSvg step="reel" compact /> Keep it green
                </span>
              </div>
              <button
                type="button"
                onClick={onMarkTutorialSeen}
                className="min-h-[30px] shrink-0 rounded-xl bg-[#2a8a52] px-3 text-xs font-bold text-white cursor-pointer"
              >
                Got it
              </button>
            </div>
          ) : (
            <div className="pointer-events-auto w-full max-w-lg rounded-2xl border-2 border-[#cbb798] bg-[#faf4e8]/96 px-4 py-3 text-[#2f2013] shadow-lg">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-[#2f2013] sm:text-base">
                  How to fish
                </span>
                <button
                  type="button"
                  onClick={onMarkTutorialSeen}
                  className="min-h-[34px] rounded-xl bg-[#2a8a52] px-3.5 py-1 text-xs font-bold text-white transition-colors hover:bg-[#227444] cursor-pointer"
                >
                  Got it
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs leading-tight text-[#4c3e2f]">
                <div className="flex flex-col items-center gap-1 rounded-xl bg-[#f2e8d5] p-2">
                  <IntroStepSvg step="cast" />
                  <span className="font-bold text-[#2f2013]">Hold &amp; release</span>
                  <span className="text-[10.5px] text-[#6b5a45]">
                    {isTouch ? 'Drag to aim' : 'A/D or drag'}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl bg-[#f2e8d5] p-2">
                  <IntroStepSvg step="bite" />
                  <span className="font-bold text-[#2f2013]">Watch bobber</span>
                  <span className="text-[10.5px] text-[#6b5a45]">Hook on splash</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl bg-[#f2e8d5] p-2">
                  <IntroStepSvg step="reel" />
                  <span className="font-bold text-[#2f2013]">Keep it green</span>
                  <span className="text-[10.5px] text-[#6b5a45]">Hold &amp; ease</span>
                </div>
              </div>
            </div>
          )
        )}

        {/* IN-WORLD NON-BLOCKING CATCH OVERLAY */}
        {caught && caughtSpec && rarityMeta && (
          isCompactLandscape ? (
            /* Horizontal phone catch strip: slim single-row bottom bar so bunny + 3D fish stay brightly visible above! */
            <div
              className="pointer-events-auto flex w-full max-w-[560px] items-center gap-3 rounded-2xl border-2 bg-[#faf4e8] px-3 py-2 text-[#2f2013] shadow-2xl"
              style={{ borderColor: rarityMeta.borderHex }}
            >
              <div
                className="flex h-14 w-18 shrink-0 items-center justify-center rounded-xl p-1"
                style={{ backgroundColor: rarityMeta.bgHex }}
              >
                <FishIllustrationSvg species={caughtSpec} discovered className="h-full w-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-1.5 text-[11px] font-bold">
                  <span style={{ color: rarityMeta.textHex }}>{rarityMeta.label}</span>
                  {caught.isNewSpecies && <span className="text-[#2a8a52]">· New</span>}
                  {!caught.isNewSpecies && caught.isNewRecord && (
                    <span className="text-[#c47a12]">· Record</span>
                  )}
                </div>
                <h2 className="truncate font-display text-base font-bold leading-tight text-[#231d17]">
                  {caught.name}
                </h2>
                <p className="truncate text-[11px] font-semibold text-[#5e4d3a]">
                  {caught.sizeCm.toFixed(1)} cm · {caught.sizeTier} · +{caught.carrotsEarned} Carrots
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onResolveCatch('release')}
                  className="min-h-[42px] rounded-xl bg-[#1d7889] px-3.5 text-xs font-bold text-white shadow-sm active:scale-95 cursor-pointer"
                >
                  Release
                </button>
                <button
                  type="button"
                  onClick={() => onResolveCatch('keep')}
                  className="min-h-[42px] rounded-xl bg-[#2a8a52] px-4 text-xs font-bold text-white shadow-sm active:scale-95 cursor-pointer"
                >
                  Keep
                </button>
              </div>
            </div>
          ) : (
            <div
              className="pointer-events-auto w-full max-w-[460px] overflow-hidden rounded-3xl border-2 bg-[#faf4e8] text-[#2f2013] shadow-2xl"
              style={{ borderColor: rarityMeta.borderHex }}
            >
              <div className="flex items-center gap-4 px-4 pb-3.5 pt-4 sm:px-5">
                <div
                  className="flex h-22 w-26 shrink-0 items-center justify-center rounded-2xl p-2"
                  style={{ backgroundColor: rarityMeta.bgHex }}
                >
                  <FishIllustrationSvg species={caughtSpec} discovered className="h-full w-full" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-xs font-bold">
                    <span style={{ color: rarityMeta.textHex }}>{rarityMeta.label}</span>
                    {caught.isNewSpecies && <span className="text-[#2a8a52]">· New catch</span>}
                    {!caught.isNewSpecies && caught.isNewRecord && (
                      <span className="text-[#c47a12]">· New record</span>
                    )}
                    {caught.perfectHook && <span className="text-[#1d7889]">· Perfect hook</span>}
                  </div>
                  <h2 className="truncate font-display text-lg font-bold leading-snug text-[#231d17] sm:text-xl">
                    {caught.name}
                  </h2>
                  <p className="text-xs font-semibold text-[#5e4d3a] sm:text-[13px]">
                    {caught.sizeCm.toFixed(1)} cm · {caught.sizeTier} · {WATER_BODY_LABELS[caught.waterBody]}
                  </p>
                  <p className="mt-1 text-[11.5px] font-medium text-[#6b5a45]">
                    Release: +{Math.round(caught.xpEarned * 1.25)} XP
                    {' · '}Keep: +{caught.xpEarned} XP, +{caught.carrotsEarned} Carrots
                    {caught.goldenCarrotsEarned > 0 ? `, +${caught.goldenCarrotsEarned} Golden` : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 border-t border-[#e5d9c3] bg-[#f3ead8] px-4 py-3">
                <button
                  type="button"
                  onClick={() => onResolveCatch('release')}
                  className="min-h-[48px] rounded-xl bg-[#1d7889] px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#166270] active:scale-[0.98] cursor-pointer"
                >
                  Release
                </button>
                <button
                  type="button"
                  onClick={() => onResolveCatch('keep')}
                  className="min-h-[48px] rounded-xl bg-[#2a8a52] px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#227444] active:scale-[0.98] cursor-pointer"
                >
                  Keep
                </button>
              </div>
            </div>
          )
        )}

        {/* ACTIVE FISHING CONTROLS — Intentionally laid out per orientation! */}
        {!caught && (
          isCompactLandscape ? (
            /* PHONE LANDSCAPE (HORIZONTAL): Side-by-side compact gauge + right thumb button; left & center water completely open! */
            <div className="flex w-full items-end justify-between gap-2">
              <div className="pointer-events-auto flex items-end gap-2">
                {renderBaitTray()}
                {active.phase !== 'reeling' && renderPhaseCue()}
              </div>

              <div className="pointer-events-auto flex items-end gap-2.5">
                {active.phase === 'reeling' && (
                  <ReelingArcGauge
                    tension={active.reelTension}
                    greenMin={active.greenZoneMin}
                    greenMax={active.greenZoneMax}
                    inGreen={active.inGreenZone}
                    progress={active.reelProgress}
                    thrashing={active.fishThrashing}
                    isTouch={isTouch}
                    compact
                  />
                )}
                {renderActionControl()}
              </div>
            </div>
          ) : isPhonePortrait ? (
            /* PHONE PORTRAIT: Clean 2-tier thumb layout — gauge/cue cleanly above, bait left & big thumb dial right */
            <div className="flex w-full flex-col items-center gap-2.5">
              <div className="pointer-events-auto flex w-full justify-center">
                {active.phase === 'reeling' ? (
                  <ReelingArcGauge
                    tension={active.reelTension}
                    greenMin={active.greenZoneMin}
                    greenMax={active.greenZoneMax}
                    inGreen={active.inGreenZone}
                    progress={active.reelProgress}
                    thrashing={active.fishThrashing}
                    isTouch={isTouch}
                    compact={false}
                  />
                ) : (
                  renderPhaseCue()
                )}
              </div>

              <div className="flex w-full items-end justify-between gap-2">
                <div className="pointer-events-auto">{renderBaitTray()}</div>
                <div className="pointer-events-auto">{renderActionControl()}</div>
              </div>
            </div>
          ) : (
            /* TABLET & DESKTOP: Spacious 3-zone lower bar with substantial tackle tray, lush arc gauge, & sculpted Cast/Reel dial */
            <div className="flex w-full items-end justify-between gap-4">
              <div className="pointer-events-auto flex min-w-[210px] flex-col items-start lg:min-w-[250px]">
                {renderBaitTray()}
              </div>

              <div className="pointer-events-auto flex flex-1 flex-col items-center">
                {active.phase === 'reeling' ? (
                  <ReelingArcGauge
                    tension={active.reelTension}
                    greenMin={active.greenZoneMin}
                    greenMax={active.greenZoneMax}
                    inGreen={active.inGreenZone}
                    progress={active.reelProgress}
                    thrashing={active.fishThrashing}
                    isTouch={isTouch}
                    compact={false}
                  />
                ) : (
                  renderPhaseCue()
                )}
              </div>

              <div className="pointer-events-auto flex min-w-[210px] flex-col items-end justify-end lg:min-w-[250px]">
                {renderActionControl()}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
};
